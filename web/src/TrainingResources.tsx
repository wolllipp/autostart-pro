import { useEffect, useState, type FormEvent } from 'react';
import { CabinetDialog } from './CabinetControls';
import './directory.css';

const kinds = { INSTRUCTOR: 'Инструкторы', VEHICLE: 'Автомобили' };
type Kind = keyof typeof kinds;
type PublicResource = { id: string; name: string; categories: string[] };
type Resource = PublicResource & { code: string; active: boolean; version: number };
type Directory = { entries: Resource[]; categories: { code: string; active: boolean }[] };

const pageSize = 10;

export function ResourceDirectory({ token, onSessionEnded, onChanged, kind }: {
  token: string;
  onSessionEnded: () => void;
  onChanged: () => void;
  kind: Kind;
}) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [reload, setReload] = useState(0);
  const [directory, setDirectory] = useState<Directory>();
  const [editor, setEditor] = useState<{ item?: Resource; categories: Directory['categories'] }>();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorRevision, setEditorRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [editorError, setEditorError] = useState('');
  const endpoint = '/api/v1/manager/resources/' + kind;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setLoadError(false);
      const params = new URLSearchParams({ search, offset: String(offset), limit: String(pageSize + 1) });
      try {
        const response = await fetch(`${endpoint}?${params}`, {
          headers: { Authorization: 'Bearer ' + token },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) return onSessionEnded();
        if (!response.ok) throw new Error();
        const result: Directory = await response.json();
        if (!controller.signal.aborted) setDirectory(result);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, offset, reload, search, token, onSessionEnded]);

  function refresh() {
    setEditorOpen(false);
    setReload(current => current + 1);
  }

  async function mutate(method: 'POST' | 'PUT' | 'PATCH', body: object, id?: string) {
    if (busy) return;
    setBusy(true);
    setFeedback('');
    setEditorError('');
    const reportError = method === 'PATCH' ? setFeedback : setEditorError;
    try {
      const response = await fetch(id ? `${endpoint}/${id}` : endpoint, {
        method,
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 401) return onSessionEnded();
      if (response.status === 409 || response.status === 404) {
        reportError('Номер уже используется или карточка изменилась. Сверьте данные в списке.');
        if (method === 'PATCH') refresh();
        return;
      }
      if (response.status === 422) {
        reportError('Проверьте, что выбранные категории действуют. Обновите список, чтобы увидеть изменения.');
        return;
      }
      if (!response.ok) throw new Error();
      refresh();
      onChanged();
      setFeedback('Справочник обновлён.');
    } catch {
      reportError('Не удалось подтвердить сохранение. Обновите список перед повтором.');
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const details = { code: fields.get('code'), name: fields.get('name'), categories: fields.getAll('category') };
    if (!details.categories.length) {
      setEditorError('Выберите хотя бы одну категорию.');
      return;
    }
    if (!editorOpen) return;
    if (!editor?.item) void mutate('POST', details);
    else void mutate('PUT', { details, version: editor.item.version }, editor.item.id);
  }

  const item = editor?.item;
  function openEditor(item?: Resource) {
    if (!directory || loading) return;
    setFeedback('');
    setEditorError('');
    setEditor({ item, categories: directory.categories });
    setEditorRevision(previous => previous + 1);
    setEditorOpen(true);
  }
  const codeLabel = kind === 'INSTRUCTOR' ? 'Табельный номер' : 'Регистрационный номер';
  const nameLabel = kind === 'INSTRUCTOR' ? 'Имя инструктора' : 'Марка и модель';

  return <section className="admin-users" aria-labelledby="resource-directory-title">
    <h1 id="resource-directory-title">{kinds[kind]}</h1>
    <form className="admin-actions admin-search directory-toolbar" onSubmit={event => {
      event.preventDefault();
      setDirectory(undefined);
      setSearch(String(new FormData(event.currentTarget).get('search')).trim());
      setOffset(0);
      refresh();
    }}>
      <label>Имя или номер<input name="search" type="search" maxLength={120} /></label>
      <button className="button" disabled={busy}>Найти</button>
      <button className="button" type="button" disabled={busy} onClick={refresh}>Обновить</button>
      <button className="button button-primary" type="button" disabled={busy || loading || !directory}
        aria-haspopup="dialog" onClick={() => openEditor()}>Добавить</button>
    </form>
    <p role="status">{feedback}</p>
    {loadError && <p role="alert">Не удалось загрузить справочник.</p>}
    {loading && !loadError && <p role="status">Загружаем справочник…</p>}
    <CabinetDialog open={editorOpen} title={item ? 'Редактировать карточку' : 'Новая карточка'}
      busy={busy} onClose={() => setEditorOpen(false)}>
      {editor && <form key={editorRevision} className="application-form directory-editor" onSubmit={save}>
        <div className="directory-editor-fields">
          <label>{codeLabel}<input name="code" maxLength={32} required defaultValue={item?.code} disabled={busy} /></label>
          <label>{nameLabel}<input name="name" maxLength={120} required defaultValue={item?.name} disabled={busy} /></label>
        </div>
        <fieldset className="resource-categories directory-categories" disabled={busy}>
          <legend>Категории</legend>
          {editor.categories.filter(category => category.active || item?.categories.includes(category.code)).map(category =>
            <label key={category.code}>
              <input type="checkbox" name="category" value={category.code} defaultChecked={item?.categories.includes(category.code)} />
              {category.code}{!category.active && ' · в архиве'}
            </label>)}
        </fieldset>
        {editorError && <p role="alert">{editorError}</p>}
        <div className="admin-actions">
          <button className="button button-primary" type="submit" disabled={busy}>Сохранить</button>
          <button className="button" type="button" disabled={busy} onClick={() => setEditorOpen(false)}>Отмена</button>
        </div>
      </form>}
    </CabinetDialog>
    {directory && <>
      {!directory.entries.length ? <p>На этой странице нет записей.</p> :
        <div className="account-table directory-table" role="region" aria-label={kinds[kind]} tabIndex={0}>
          <table>
            <thead><tr><th scope="col">{kind === 'INSTRUCTOR' ? 'Инструктор' : 'Автомобиль'}</th>
              <th scope="col">Категории</th><th scope="col">Статус</th><th scope="col">Действия</th></tr></thead>
            <tbody>{directory.entries.slice(0, pageSize).map(entry => <tr key={entry.id}>
              <th scope="row">{entry.name}<small className="directory-secondary">{entry.code}</small></th>
              <td>{entry.categories.join(', ')}</td>
              <td><span className="status-tag" data-directory-state={entry.active ? 'active' : 'inactive'}>
                {entry.active ? 'Доступен' : 'В архиве'}
              </span></td>
              <td><div className="admin-actions">
                <button className="button" type="button" aria-haspopup="dialog" disabled={busy || loading}
                  onClick={() => openEditor(entry)}>Редактировать</button>
                <button className="button" type="button" disabled={busy || loading} onClick={() => {
                  void mutate('PATCH', { active: !entry.active, version: entry.version }, entry.id);
                }}>{entry.active ? 'Архивировать' : 'Восстановить'}</button>
              </div></td>
            </tr>)}</tbody>
          </table>
        </div>}
      {(offset > 0 || directory.entries.length > pageSize) && <div className="admin-actions">
        <button className="button" type="button" disabled={busy || loading || offset === 0} onClick={() => {
          setDirectory(undefined);
          setEditorOpen(false);
          setOffset(offset - pageSize);
        }}>Назад</button>
        <button className="button" type="button" disabled={busy || loading || directory.entries.length <= pageSize} onClick={() => {
          setDirectory(undefined);
          setEditorOpen(false);
          setOffset(offset + pageSize);
        }}>Далее</button>
      </div>}
    </>}
  </section>;
}
