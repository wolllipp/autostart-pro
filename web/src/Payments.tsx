import { useRef, useState, type FormEvent } from 'react';
import { CabinetDialog, DatePicker } from './CabinetControls';
import { useCabinetData, type Session } from './useCabinetData';

type Payment = { id: string; amountMinor: number; receivedOn: string; recordedBy: string | null };
type Ledger = { tuitionMinor: number | null; paidMinor: number; balanceMinor: number | null; entries: Payment[] };
type Dashboard = {
  revenueMinor: number;
  categories: { category: string; count: number }[];
  instructors: { id: string; instructor: string; minutes: number; lessons: number }[];
  exams: { kind: 'INTERNAL_EXAM' | 'FINAL_EXAM'; attempts: number; passed: number }[];
};

const money = new Intl.NumberFormat('ru-BY', { style: 'currency', currency: 'BYN' });
const minskDay = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Europe/Minsk' });
const examTitles = { INTERNAL_EXAM: 'Внутренний экзамен', FINAL_EXAM: 'Итоговый экзамен' };

function byn(minor: number) {
  return money.format(minor / 100);
}

function amountMinor(value: FormDataEntryValue | null) {
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(String(value).trim());
  return match ? Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0')) : NaN;
}

function PaymentLedger({ ledger }: { ledger: Ledger }) {
  return <>
    <dl className="progress-summary">
      <div><dt>Стоимость обучения</dt><dd>{ledger.tuitionMinor === null ? 'Не установлена' : byn(ledger.tuitionMinor)}</dd></div>
      <div><dt>Оплачено</dt><dd>{byn(ledger.paidMinor)}</dd></div>
      <div><dt>Остаток к оплате</dt><dd>{ledger.balanceMinor === null ? 'Стоимость не установлена' : byn(ledger.balanceMinor)}</dd></div>
    </dl>
    <h3>История оплат</h3>
    {ledger.entries.length ? <ul className="payment-history">
      {[...ledger.entries].sort((a, b) => b.receivedOn.localeCompare(a.receivedOn)).map(entry => <li key={entry.id}>
        <time dateTime={entry.receivedOn}>{entry.receivedOn.split('-').reverse().join('.')}</time>
        <strong>{byn(entry.amountMinor)}</strong>{entry.recordedBy && <span>{entry.recordedBy}</span>}
      </li>)}
    </ul> : <p>Поступления пока не зарегистрированы.</p>}
  </>;
}

export function StudentPayments(session: Session) {
  const view = useCabinetData<Ledger>('/api/v1/student/payments', session);
  return <section className="admin-users" aria-labelledby="student-payments-title">
    <h1 id="student-payments-title">Оплата обучения</h1>
    <div><button className="button" type="button" disabled={view.pending} onClick={view.reload}>Обновить оплаты</button></div>
    {view.pending && <p role="status">Загружаем оплаты…</p>}
    {view.loadError && <p role="alert">Не удалось загрузить оплаты.</p>}
    {!view.pending && !view.loadError && (view.data
      ? <PaymentLedger ledger={view.data} /> : <p>История оплат появится после зачисления.</p>)}
  </section>;
}

export function ManagerPayments({ number, session }: { number: number; session: Session }) {
  const path = '/api/v1/manager/payments/' + number;
  const view = useCabinetData<Ledger>(path, session);
  const [form, setForm] = useState<'tuition' | 'payment'>();
  const [receivedDay, setReceivedDay] = useState('');
  const [formError, setFormError] = useState('');
  const attempt = useRef<{ key: string; id: string } | undefined>(undefined);
  const disabled = view.busy || view.pending;
  const ledger = view.data;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ledger || disabled) return;
    const fields = new FormData(event.currentTarget);
    const amount = amountMinor(fields.get('amount'));
    if (!Number.isFinite(amount) || amount > 100000000 || (form === 'payment' && amount < 1)) {
      setFormError('Укажите сумму в BYN с точностью до двух знаков после запятой.');
      return;
    }
    setFormError('');
    let saved: boolean;
    if (form === 'tuition') {
      saved = await view.change(path + '/tuition', 'PUT', 'Стоимость сохранена.',
        'Не удалось сохранить стоимость. Проверьте сумму уже учтённых оплат и актуальность карточки.',
        { amountMinor: amount, previousMinor: ledger.tuitionMinor });
    } else {
      const receivedOn = receivedDay;
      const key = amount + ':' + receivedOn;
      if (attempt.current?.key !== key) attempt.current = { key, id: crypto.randomUUID() };
      saved = await view.change(path, 'POST', 'Оплата зарегистрирована.',
        'Не удалось зарегистрировать оплату. Проверьте остаток и дату поступления.',
        { amountMinor: amount, receivedOn, requestId: attempt.current.id });
      if (saved) attempt.current = undefined;
    }
    if (saved) setForm(undefined);
  }

  return <section className="admin-users" aria-labelledby="manager-payments-title">
    <h4 id="manager-payments-title">Журнал оплат</h4>
    <div className="admin-actions">
      <button className="button" type="button" onClick={view.reload} disabled={disabled}>Обновить оплаты</button>
      <button className="button" type="button" disabled={disabled || !ledger}
        onClick={() => {
          view.clearNotice();
          setFormError('');
          setForm('tuition');
        }}>Установить стоимость</button>
      <button className="button button-primary" type="button" disabled={disabled || !ledger?.balanceMinor}
        onClick={() => {
          view.clearNotice();
          setFormError('');
          setReceivedDay(minskDay.format(new Date()));
          setForm('payment');
        }}>Зарегистрировать оплату</button>
    </div>
    <p role="status">{view.notice}</p>
    {view.pending && <p role="status">Загружаем журнал оплат…</p>}
    {view.loadError && <p role="alert">Не удалось загрузить журнал оплат.</p>}
    <CabinetDialog open={Boolean(form)} title={form === 'tuition' ? 'Стоимость обучения' : 'Полученная оплата'}
      busy={view.busy} onClose={() => setForm(undefined)}>
      {form && ledger && <form key={form} onSubmit={submit} className="application-form">
        {view.notice && <p role="status">{view.notice}</p>}
        <label>{form === 'tuition' ? 'Стоимость, BYN' : 'Сумма оплаты, BYN'}
          <input required inputMode="decimal" name="amount" maxLength={10} disabled={disabled}
            defaultValue={form === 'tuition' && ledger.tuitionMinor !== null ? (ledger.tuitionMinor / 100).toFixed(2) : ''} />
        </label>
        {form === 'payment' && <DatePicker label="Дата поступления" day={receivedDay} today={minskDay.format(new Date())}
          max={minskDay.format(new Date())} disabled={disabled} onChange={setReceivedDay} />}
        {formError && <p role="alert">{formError}</p>}
        <div className="admin-actions">
          <button className="button button-primary" type="submit" disabled={disabled}>
            {form === 'tuition' ? 'Сохранить стоимость' : 'Сохранить оплату'}
          </button>
          <button className="button" type="button" disabled={disabled} onClick={() => setForm(undefined)}>Закрыть форму</button>
        </div>
      </form>}
    </CabinetDialog>
    {!view.loadError && ledger && <PaymentLedger ledger={ledger} />}
  </section>;
}

export function ManagerDashboard(session: Session) {
  const [range, setRange] = useState(() => {
    const to = minskDay.format(new Date());
    return { from: to.slice(0, 7) + '-01', to };
  });
  const [draft, setDraft] = useState(range);
  const [rangeError, setRangeError] = useState('');
  const view = useCabinetData<Dashboard>('/api/v1/manager/dashboard?' + new URLSearchParams(range), session);

  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { from, to } = draft;
    if (from > to) {
      setRangeError('Начало периода не может быть позже его окончания.');
      return;
    }
    if (Date.parse(to) - Date.parse(from) > 365 * 86400000) {
      setRangeError('Выберите период не длиннее 366 календарных дней.');
      return;
    }
    setRangeError('');
    setRange({ from, to });
    view.reload();
  }

  return <section className="admin-users" aria-labelledby="dashboard-title">
    <h1 id="dashboard-title">Дашборд менеджера</h1>
    <form className="admin-actions schedule-toolbar" onSubmit={filter}>
      <DatePicker label="Начало периода" day={draft.from} today={minskDay.format(new Date())}
        onChange={from => setDraft(value => ({ ...value, from }))} />
      <DatePicker label="Конец периода" day={draft.to} today={minskDay.format(new Date())}
        onChange={to => setDraft(value => ({ ...value, to }))} />
      <button className="button button-primary" type="submit" disabled={view.pending}>Показать показатели</button>
    </form>
    {rangeError && <p role="alert">{rangeError}</p>}
    {view.pending && <p role="status">Считаем показатели…</p>}
    {view.loadError && <p role="alert">Не удалось загрузить показатели.{view.data && ' Показаны данные последней успешной загрузки.'}</p>}
    {view.data && <div className="dashboard-grid" aria-busy={view.pending}>
      <section className="admin-edit"><h3>Поступления</h3><p className="dashboard-value">{byn(view.data.revenueMinor)}</p></section>
      <section className="admin-edit"><h3>Зачисления по категориям</h3>
        {view.data.categories.length ? <DashboardBars unit="" items={view.data.categories.map(item =>
          ({ id: item.category, label: 'Категория ' + item.category, value: item.count }))} />
          : <p>Зачислений за период нет.</p>}
      </section>
      <section className="admin-edit"><h3>Проведённая практика</h3>
        {view.data.instructors.length ? <DashboardBars unit=" мин" items={view.data.instructors.map(item =>
          ({ id: item.id, label: item.instructor, value: item.minutes, hint: `${item.lessons} занятий` }))} />
          : <p>Завершённых практических занятий за период нет.</p>}
      </section>
      <section className="admin-edit"><h3>Сдача экзаменов</h3>
        {view.data.exams.length ? <ul>{view.data.exams.map(item =>
          <li key={item.kind}>{examTitles[item.kind]} · {item.passed} из {item.attempts} ({Math.round(item.passed / item.attempts * 100)} %)</li>)}</ul>
          : <p>Экзаменационных попыток за период нет.</p>}
      </section>
    </div>}
  </section>;
}


function DashboardBars({ items, unit }: { items: { id: string; label: string; value: number; hint?: string }[]; unit: string }) {
  const max = Math.max(1, ...items.map(item => item.value));
  return <ul className="dashboard-chart">{items.map(item => <li key={item.id}>
    <div><span>{item.label}{item.hint && ' · ' + item.hint}</span><strong>{item.value}{unit}</strong></div>
    <meter min={0} max={max} value={item.value} aria-label={item.label} />
  </li>)}</ul>;
}
