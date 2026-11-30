import { type FormEvent, useEffect, useState } from 'react';

export const roles = { STUDENT: 'Курсант', MANAGER: 'Менеджер', ADMIN: 'Администратор' };
type Role = keyof typeof roles;
type Account = { id: string; email: string; displayName: string; role: Role; blocked: boolean };
const pageSize = 25;

export function AdminUsers({ token, onSessionEnded }: { token: string; onSessionEnded: () => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [query, setQuery] = useState({ search: '', offset: 0 });
  const [totalOnPage, setTotalOnPage] = useState(0);
  const [selected, setSelected] = useState<Account>();
  const [draft, setDraft] = useState<{ role: Role; blocked: boolean }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({ search: query.search, offset: String(query.offset), limit: String(pageSize + 1) });
        const response = await fetch('/api/v1/admin/users?' + params, {
          headers: { Authorization: 'Bearer ' + token },
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
        });
        if (response.status === 401 || response.status === 403) {
          onSessionEnded();
          return;
        }
        if (!response.ok) throw new Error();
        const users: Account[] = await response.json();
        if (controller.signal.aborted) return;
        setAccounts(users.slice(0, pageSize));
        setTotalOnPage(users.length);
      } catch {
        if (!controller.signal.aborted) setError('Не удалось загрузить пользователей.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [token, query, refresh, onSessionEnded]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const search = String(new FormData(event.currentTarget).get('search')).trim();
    setNotice('');
    setSelected(undefined);
    setQuery({ search, offset: 0 });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !draft || saving) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/v1/admin/users/' + selected.id + '/access', {
        method: 'PATCH',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 401 || response.status === 403) {
        onSessionEnded();
        return;
      }
      if (response.status === 409) {
        setError('В системе должен остаться хотя бы один активный администратор.');
        return;
      }
      if (!response.ok) throw new Error();
      const updated: Account = await response.json();
      setAccounts(previous => previous.map(account => account.id === updated.id ? updated : account));
      setSelected(undefined);
      setNotice('Доступ обновлён.');
    } catch {
      setError('Не удалось подтвердить изменение доступа. Обновите список перед повтором.');
    } finally {
      setSaving(false);
    }
  }

  return <section className="admin-users" aria-labelledby="accounts-title">
    <h3 id="accounts-title">Пользователи</h3>
    <form className="application-form" onSubmit={search}>
      <label>Имя или email<input name="search" type="search" maxLength={254} /></label>
      <button className="button button-dark" disabled={saving}>Найти</button>
    </form>
    {loading && <p role="status">Загружаем пользователей…</p>}
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {!loading && error && <button className="button" type="button" disabled={saving} onClick={() => setRefresh(previous => previous + 1)}>Обновить список</button>}
    {!loading && !error && accounts.length === 0 && <p>Пользователи не найдены.</p>}
    {!loading && accounts.length > 0 && <div className="account-table" role="region" aria-label="Список пользователей" tabIndex={0}>
      <table>
        <thead><tr><th scope="col">Пользователь</th><th scope="col">Роль</th><th scope="col">Статус</th><th scope="col">Действие</th></tr></thead>
        <tbody>{accounts.map(account => <tr key={account.id}>
          <th scope="row">{account.displayName}<br /><small>{account.email}</small></th>
          <td>{roles[account.role]}</td>
          <td>{account.blocked ? 'Заблокирован' : 'Активен'}</td>
          <td><button className="button" type="button" disabled={saving} aria-label={'Изменить доступ: ' + account.email} onClick={() => {
            setSelected(account);
            setDraft({ role: account.role, blocked: account.blocked });
            setNotice('');
            setError('');
          }}>Изменить</button></td>
        </tr>)}</tbody>
      </table>
    </div>}
    {(query.offset > 0 || totalOnPage > pageSize) && <div className="admin-actions">
      <button className="button" disabled={!query.offset || loading || saving} onClick={() => {
        setSelected(undefined);
        setQuery({ ...query, offset: query.offset - pageSize });
      }}>Назад</button>
      <button className="button" disabled={totalOnPage <= pageSize || loading || saving} onClick={() => {
        setSelected(undefined);
        setQuery({ ...query, offset: query.offset + pageSize });
      }}>Далее</button>
    </div>}
    {selected && draft && <form className="application-form admin-edit" onSubmit={save}>
      <h4>Доступ для {selected.email}</h4>
      <div><label htmlFor="access-role">Роль</label><select id="access-role" value={draft.role} disabled={saving} onChange={event => setDraft({ ...draft, role: event.target.value as Role })}>
        {Object.entries(roles).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
      </select></div>
      <div><label htmlFor="access-status">Статус</label><select id="access-status" value={String(draft.blocked)} disabled={saving} onChange={event => setDraft({ ...draft, blocked: event.target.value === 'true' })}>
        <option value="false">Активен</option><option value="true">Заблокирован</option>
      </select></div>
      <p>После изменения доступа пользователь должен войти снова.</p>
      <div className="admin-actions">
        <button className="button button-primary" disabled={saving || (selected.role === draft.role && selected.blocked === draft.blocked)}>{saving ? 'Сохраняем…' : 'Сохранить доступ'}</button>
        <button className="button" type="button" disabled={saving} onClick={() => setSelected(undefined)}>Отмена</button>
      </div>
    </form>}
  </section>;
}
