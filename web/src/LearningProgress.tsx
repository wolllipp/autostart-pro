import { useRef, useState, type FormEvent } from 'react';
import { CabinetDialog, DatePicker } from './CabinetControls';
import { ManagerPayments } from './Payments';
import { useCabinetData, type Session } from './useCabinetData';

const kinds = {
  THEORY: 'Теория', PRACTICE: 'Практика', INTERNAL_EXAM: 'Внутренний экзамен', FINAL_EXAM: 'Итоговый экзамен',
};
type Kind = keyof typeof kinds;
type Details = { occurredOn: string; passed: boolean; note: string };
type Result = Details & { id: string; kind: Kind; version: number };
type Revision = Details & { version: number; author: string; recordedAt: string };
type Student = { number: number; name: string; email: string; category: string };
type Progress = { category: string; practiceLimitMinutes: number; completedMinutes: number; plannedMinutes: number; results: Result[] };

const managerPath = '/api/v1/manager/progress';
const date = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Europe/Minsk' });
const revisionDate = new Intl.DateTimeFormat('ru-BY', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Minsk' });
const pageSize = 10;

function PracticeSummary({ data }: { data: Progress }) {
  return <dl className="progress-summary">
    <div><dt>Зачтено</dt><dd>{data.completedMinutes} мин</dd></div>
    <div><dt>Запланировано</dt><dd>{data.plannedMinutes} мин</dd></div>
    <div><dt>Лимит</dt><dd>{data.practiceLimitMinutes} мин</dd></div>
  </dl>;
}

function ResultDetails({ item }: { item: Details }) {
  return <>
    <p><time dateTime={item.occurredOn}>{item.occurredOn.split('-').reverse().join('.')}</time>
      {' · '}{item.passed ? 'Зачёт' : 'Незачёт'}</p>
    {item.note && <p>{item.note}</p>}
  </>;
}

export function StudentProgress(session: Session) {
  const view = useCabinetData<Progress>('/api/v1/student/progress', session);
  return <section className="admin-users" aria-labelledby="student-progress-title">
    <h1 id="student-progress-title">Учебный прогресс</h1>
    <div className="admin-actions"><button className="button" type="button" onClick={view.reload} disabled={view.pending}>Обновить прогресс</button></div>
    {view.pending && <p role="status">Загружаем прогресс…</p>}
    {view.loadError && <p role="alert">Не удалось загрузить прогресс.</p>}
    {!view.pending && !view.loadError && (view.data ? <>
      <PracticeSummary data={view.data} />
      <h2>Результаты обучения</h2>
      {!view.data.results.length &&
        <p>Результаты пока не внесены.</p>}
      {view.data.results.map(result => <article className="record-row" key={result.id}>
        <h3>{kinds[result.kind]}</h3><ResultDetails item={result} />
      </article>)}
    </> : <p>Прогресс появится после зачисления.</p>)}
  </section>;
}

export function ManagerProgress(session: Session) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [student, setStudent] = useState<Student>();
  const [detailOpen, setDetailOpen] = useState(false);
  const rosterButton = useRef<HTMLButtonElement>(null);
  const rosterScroll = useRef(0);
  const backButton = useRef<HTMLButtonElement>(null);
  const params = new URLSearchParams({ search, offset: String(offset), limit: String(pageSize + 1) });
  const roster = useCabinetData<Student[]>(managerPath + '?' + params, session);

  return <section className="admin-users" aria-labelledby="manager-progress-title">
    <h1 id="manager-progress-title">Учебный журнал</h1>
    <div className="student-workspace" data-detail={detailOpen}>
      <div className="student-roster">
        <form className="application-form" onSubmit={event => {
          event.preventDefault();
          setSearch(String(new FormData(event.currentTarget).get('student')).trim());
          setOffset(0);
          roster.reload();
        }}>
          <label htmlFor="progress-student-search">Email или номер карточки</label>
          <div className="admin-actions">
            <input id="progress-student-search" type="search" name="student" maxLength={254} />
            <button className="button" type="submit">Найти</button>
          </div>
        </form>
        {roster.pending && <p role="status">Загружаем карточки…</p>}
        {roster.loadError && <p role="alert">Не удалось загрузить карточки.</p>}
        {!roster.pending && !roster.loadError && !roster.data?.length && <p>Учебных карточек не найдено.</p>}
        <ul className="student-roster-list" aria-busy={roster.pending}>
          {roster.data?.slice(0, pageSize).map(item => <li key={item.number}>
            <button type="button" aria-pressed={student?.number === item.number} onClick={event => {
              rosterButton.current = event.currentTarget;
              rosterScroll.current = window.scrollY;
              setStudent(item);
              setDetailOpen(true);
              if (matchMedia('(max-width: 1000px)').matches) {
                requestAnimationFrame(() => backButton.current?.focus());
              }
            }}>
              <strong>{item.name}</strong><span>№ {item.number} · категория {item.category}</span>
            </button>
          </li>)}
        </ul>
        {(offset > 0 || (roster.data?.length ?? 0) > pageSize) && <div className="admin-actions">
          <button className="button" type="button" disabled={roster.pending || offset === 0} onClick={() => setOffset(offset - pageSize)}>Назад</button>
          <button className="button" type="button" disabled={roster.pending || (roster.data?.length ?? 0) <= pageSize}
            onClick={() => setOffset(offset + pageSize)}>Далее</button>
        </div>}
      </div>
      <div className="student-workspace-detail">
        {student ? <>
          <button ref={backButton} className="button student-back" type="button" onClick={() => {
            setDetailOpen(false);
            requestAnimationFrame(() => {
              rosterButton.current?.focus({ preventScroll: true });
              window.scrollTo({ top: rosterScroll.current, behavior: 'instant' });
            });
          }}>К списку курсантов</button>
          <StudentJournal key={student.number} student={student} session={session} />
        </> : <p>Выберите курсанта, чтобы открыть карточку.</p>}
      </div>
    </div>
  </section>;
}

function StudentJournal({ student, session }: { student: Student; session: Session }) {
  const path = managerPath + '/' + student.number;
  const journal = useCabinetData<Progress>(path, session);
  const [editor, setEditor] = useState<Result | 'new'>();
  const [tab, setTab] = useState<'progress' | 'payments'>('progress');
  const [visitedPayments, setVisitedPayments] = useState(false);
  const [resultDay, setResultDay] = useState('');
  const [history, setHistory] = useState<Result>();
  const [requestRevision, setRequestRevision] = useState(0);
  const attempt = useRef<{ payload: string; id: string } | undefined>(undefined);
  const disabled = journal.busy || journal.pending;
  const editing = editor && editor !== 'new' ? editor : undefined;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const details = { occurredOn: resultDay, passed: fields.get('grade') === 'pass', note: String(fields.get('note')) };
    const kind = fields.get('kind');
    const payload = JSON.stringify({ kind, details });
    if (!editing && attempt.current?.payload !== payload) attempt.current = { payload, id: crypto.randomUUID() };
    const saved = await journal.change(
      path + '/results' + (editing ? '/' + editing.id : ''), editing ? 'PUT' : 'POST',
      'Результат сохранён.', 'Не удалось сохранить результат. Проверьте дату и откройте актуальную версию записи.',
      editing ? { version: editing.version, details } : { requestId: attempt.current?.id, kind, details },
    );
    if (saved) {
      attempt.current = undefined;
      setEditor(undefined);
      setRequestRevision(value => value + 1);
    }
  }

  return <section className="admin-users" aria-labelledby="student-journal-title">
    <h3 id="student-journal-title">{student.name} · № {student.number}</h3>
    <p>{student.email} · категория {student.category}</p>
    <div className="segmented" role="group" aria-label="Раздел карточки курсанта">
      <button type="button" aria-pressed={tab === 'progress'} onClick={() => setTab('progress')}>Прогресс</button>
      <button type="button" aria-pressed={tab === 'payments'} onClick={() => {
        setVisitedPayments(true);
        setTab('payments');
      }}>Оплаты</button>
    </div>
    {visitedPayments && <div hidden={tab !== 'payments'}><ManagerPayments number={student.number} session={session} /></div>}
    <div className="student-journal-pane" hidden={tab !== 'progress'}>
      <div className="admin-actions"><button className="button button-primary" type="button" disabled={disabled || !journal.data}
        onClick={() => {
          journal.clearNotice();
          attempt.current = undefined;
          setResultDay(date.format(new Date()));
          setEditor('new');
        }}>Добавить результат</button>
        <button className="button" type="button" disabled={disabled} onClick={journal.reload}>Обновить журнал</button></div>
      <p role="status">{journal.notice}</p>
      {journal.pending && <p role="status">Загружаем журнал…</p>}
      {journal.loadError && <p role="alert">Не удалось загрузить журнал.</p>}
      <CabinetDialog open={Boolean(editor)} title={editing ? 'Исправление результата' : 'Новый результат'}
        busy={journal.busy} onClose={() => setEditor(undefined)}>
        {editor && <form key={editing?.id ?? 'new'} onSubmit={save} className="application-form schedule-fields">
        {journal.notice && <p role="status">{journal.notice}</p>}
        {!editing && <div className="schedule-field">
          <label htmlFor="learning-kind">Тип результата</label>
          <select id="learning-kind" name="kind" disabled={disabled}>
            {Object.entries(kinds).map(([key, title]) => <option value={key} key={key}>{title}</option>)}
          </select>
        </div>}
        <DatePicker label="Дата результата" day={resultDay} today={date.format(new Date())}
          max={date.format(new Date())} onChange={setResultDay} disabled={disabled} />
        <div className="schedule-field">
          <label htmlFor="learning-grade">Оценка</label>
          <select id="learning-grade" name="grade" required disabled={disabled}
            defaultValue={editing ? (editing.passed ? 'pass' : 'fail') : ''}>
            <option value="">Выберите оценку</option><option value="pass">Зачёт</option><option value="fail">Незачёт</option>
          </select>
        </div>
        <label>Комментарий<input name="note" maxLength={500} defaultValue={editing?.note} disabled={disabled} /></label>
        <div className="admin-actions">
          <button className="button button-primary" type="submit" disabled={disabled}>Сохранить результат</button>
          <button className="button" type="button" disabled={disabled} onClick={() => setEditor(undefined)}>Закрыть форму</button>
        </div>
      </form>}
      </CabinetDialog>
      {!journal.loadError && journal.data && <>
        <PracticeSummary data={journal.data} />
        {!journal.data.results.length && <p>Результатов пока нет.</p>}
        {journal.data.results.map(result => <article className="admin-edit" key={result.id}>
          <h4>{kinds[result.kind]}</h4><ResultDetails item={result} />
          <div className="admin-actions">
            <button className="button" type="button" disabled={disabled} onClick={() => {
                journal.clearNotice();
                setResultDay(result.occurredOn);
                setEditor(result);
              }}>Исправить</button>
            <button className="button" type="button" aria-expanded={result.id === history?.id}
              onClick={() => setHistory(result.id === history?.id ? undefined : result)}>История</button>
          </div>
          {history?.id === result.id && <ResultHistory path={path + '/results/' + result.id} session={session} revision={requestRevision} />}
        </article>)}
      </>}
    </div>
  </section>;
}

function ResultHistory({ path, session, revision }: { path: string; session: Session; revision: number }) {
  const history = useCabinetData<Revision[]>(path, session, revision);
  if (history.pending) return <p role="status">Загружаем историю…</p>;
  if (history.loadError) return <p role="alert">Не удалось загрузить историю.</p>;
  return <ol>{history.data?.map(item => <li key={item.version}>
    <strong>Версия {item.version} · {item.author}</strong>
    <p><time dateTime={item.recordedAt}>{revisionDate.format(new Date(item.recordedAt))}</time></p>
    <ResultDetails item={item} />
  </li>)}</ol>;
}
