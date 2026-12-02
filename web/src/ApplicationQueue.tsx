import { useEffect, useState, type FormEvent } from 'react';
import { CabinetDialog } from './CabinetControls';
import './directory.css';

const statusLabels = {
  NEW: 'Новая',
  IN_REVIEW: 'В работе',
  APPROVED: 'Одобрена',
  REJECTED: 'Отклонена',
};

type ApplicationStatus = keyof typeof statusLabels;

type Application = {
  id: string;
  category: string;
  name: string;
  phone: string;
  email: string | null;
  submittedAt: string;
  status: ApplicationStatus;
  managerComment: string | null;
  processedBy: string | null;
  processedAt: string | null;
  version: number;
  enrollmentNumber: number | null;
  allowedStatuses: ApplicationStatus[];
};

const pageSize = 25;
const narrowQueue = '(max-width: 899px)';
const submittedDate = new Intl.DateTimeFormat('ru-BY', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Minsk',
});

export function ApplicationQueue({ token, onSessionEnded }: { token: string; onSessionEnded: () => void }) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedId, setSelectedId] = useState<string>();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [narrow, setNarrow] = useState(() => window.matchMedia(narrowQueue).matches);
  const [filter, setFilter] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [offset, setOffset] = useState(0);
  const [reload, setReload] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const query = window.matchMedia(narrowQueue);
    const resize = () => {
      setNarrow(query.matches);
      setDetailsOpen(false);
    };
    query.addEventListener('change', resize);
    return () => query.removeEventListener('change', resize);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setStatus('loading');
      try {
        const params = new URLSearchParams({ offset: String(offset), limit: String(pageSize + 1) });
        if (filter) params.set('status', filter);
        const response = await fetch(`/api/v1/manager/applications?${params}`, {
          headers: { Authorization: 'Bearer ' + token },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
          cache: 'no-store',
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          onSessionEnded();
          return;
        }
        if (!response.ok) throw new Error();
        const entries: Application[] = await response.json();
        if (controller.signal.aborted) return;
        setApplications(entries);
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }
    void load();
    return () => controller.abort();
  }, [filter, offset, reload, token, onSessionEnded]);

  async function process(event: FormEvent<HTMLFormElement>, item: Application) {
    event.preventDefault();
    if (saving || status === 'loading') return;
    const data = new FormData(event.currentTarget);
    const enrolling = data.has('email');
    setSaving(true);
    setFeedback('');
    try {
      const response = await fetch(`/api/v1/manager/applications/${item.id}${enrolling ? '/enrollment' : ''}`, {
        method: enrolling ? 'POST' : 'PATCH',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(enrolling ? { email: data.get('email') } : {
          version: item.version, status: data.get('status'), comment: data.get('comment'),
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 401) {
        onSessionEnded();
        return;
      }
      if (enrolling && response.status === 422) {
        setFeedback('Активная учётная запись курсанта с таким email не найдена.');
        return;
      }
      if (!response.ok && response.status !== 409) throw new Error();
      if (enrolling) {
        setFeedback(response.ok ? 'Курсант зачислен.' : 'Проверьте email и статус заявки. У курсанта может быть учебная карточка.');
      } else {
        setFeedback(response.ok ? 'Заявка обновлена.' : 'Заявка уже изменилась. Обновляем очередь.');
      }
      setReload(current => current + 1);
    } catch {
      setFeedback('Не удалось сохранить заявку. Обновите список и проверьте её статус.');
    } finally {
      setSaving(false);
    }
  }

  const visible = applications.slice(0, pageSize);
  const selected = visible.find(entry => entry.id === selectedId);
  const item = narrow ? selected : selected ?? visible[0];
  const waiting = saving || status === 'loading';
  const details = item && <article className={narrow ? 'queue-detail queue-detail-mobile' : 'admin-edit queue-detail'} key={item.id}>
    <h2 id={`application-${item.id}`} hidden={narrow}>{item.name}</h2>
    <p>Категория {item.category} · <time dateTime={item.submittedAt}>{submittedDate.format(new Date(item.submittedAt))}</time></p>
    <p>{item.phone}{item.email && <> · {item.email}</>}</p>
    <p>{statusLabels[item.status]}{item.processedBy && <> · {item.processedBy}</>}
      {item.processedAt && <> · <time dateTime={item.processedAt}>{submittedDate.format(new Date(item.processedAt))}</time></>}
    </p>
    {item.allowedStatuses.length > 0 ? <form className="application-form" aria-labelledby={`application-${item.id}`} onSubmit={event => void process(event, item)}>
      <fieldset className="queue-form queue-fields" disabled={waiting}>
        <label htmlFor={`status-${item.id}`}>Новый статус</label>
        <select id={`status-${item.id}`} name="status" required defaultValue={item.allowedStatuses[0]}>
          {item.allowedStatuses.map(value => <option key={value} value={value}>{statusLabels[value]}</option>)}
        </select>
        <label htmlFor={`comment-${item.id}`}>Комментарий</label>
        <textarea id={`comment-${item.id}`} name="comment" rows={2} maxLength={1000} defaultValue={item.managerComment ?? ''} />
        <button className="button button-primary" type="submit">{item.status === 'NEW' ? 'Взять в работу' : 'Сохранить статус'}</button>
      </fieldset>
    </form> : item.managerComment && <p>{item.managerComment}</p>}
    {item.enrollmentNumber !== null && <p>Учебная карточка № {item.enrollmentNumber}</p>}
    {item.status === 'APPROVED' && item.enrollmentNumber === null && <form className="application-form"
      aria-labelledby={`application-${item.id}`} onSubmit={event => void process(event, item)}>
      <label>Email учётной записи курсанта
        <input name="email" type="email" required maxLength={254} defaultValue={item.email ?? ''} disabled={waiting} />
      </label>
      <button className="button button-primary" type="submit" disabled={waiting}>Зачислить курсанта</button>
    </form>}
    </article>;

  return <section className="admin-users" aria-labelledby="application-queue-title">
    <h1 id="application-queue-title">Заявки на обучение</h1>
    <div className="admin-actions">
      <label htmlFor="application-status-filter">Статус заявки</label>
      <select id="application-status-filter" value={filter} disabled={saving} onChange={event => {
        setApplications([]);
        setSelectedId(undefined);
        setDetailsOpen(false);
        setFilter(event.target.value);
        setOffset(0);
        setFeedback('');
      }}>
        <option value="">Все статусы</option>
        {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button className="button" type="button" disabled={saving || status === 'loading'} onClick={() => {
        setReload(current => current + 1);
      }}>Обновить</button>
    </div>
    {(!narrow || !detailsOpen || !selected) && <p role="status">{feedback}</p>}
    {status === 'loading' && <p role="status">Загружаем заявки…</p>}
    {status === 'error' && <p role="alert">Не удалось загрузить заявки.</p>}
    {(status === 'ready' || applications.length > 0) && <>
      {!applications.length && <p>На этой странице пока нет заявок.</p>}
      {visible.length > 0 && <div className="queue-workspace queue-responsive">
        <div className="account-table queue-table directory-table" role="region" aria-label="Очередь заявок" tabIndex={0}><table>
          <thead><tr><th scope="col">Заявитель</th><th scope="col">Категория</th><th scope="col">Статус</th></tr></thead>
          <tbody>{visible.map(entry => <tr key={entry.id} data-selected={entry.id === item?.id || undefined}>
            <th scope="row"><button className="table-select" type="button" disabled={waiting}
              aria-pressed={narrow ? undefined : entry.id === item?.id} aria-haspopup={narrow ? 'dialog' : undefined}
              onClick={() => {
                setSelectedId(entry.id);
                setFeedback('');
                if (narrow) setDetailsOpen(true);
              }}>{entry.name}</button></th>
            <td>{entry.category}</td><td><span className="status-tag" data-status={entry.status}>{statusLabels[entry.status]}</span></td>
          </tr>)}</tbody>
        </table></div>
        {!narrow && details}
      </div>}
      {(offset > 0 || applications.length > pageSize) && <div className="admin-actions">
        <button className="button" type="button" disabled={waiting || offset === 0} onClick={() => {
          setApplications([]);
          setSelectedId(undefined);
          setOffset(offset - pageSize);
        }}>Назад</button>
        <button className="button" type="button" disabled={waiting || applications.length <= pageSize} onClick={() => {
          setApplications([]);
          setSelectedId(undefined);
          setOffset(offset + pageSize);
        }}>Далее</button>
      </div>}
    </>}
    <CabinetDialog open={narrow && detailsOpen && Boolean(selected)} className="queue-panel" title={selected?.name ?? 'Заявка'}
      busy={saving} onClose={() => setDetailsOpen(false)}>
      {narrow && details}
      {narrow && feedback && <p className="queue-response" role="status">{feedback}</p>}
      {narrow && status === 'error' && <p className="queue-response" role="alert">Не удалось обновить заявку.</p>}
    </CabinetDialog>
  </section>;
}
