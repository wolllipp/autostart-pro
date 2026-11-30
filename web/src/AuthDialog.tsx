import { type FormEvent, type RefObject, useCallback, useState } from 'react';

import { AdminUsers, roles } from './AdminUsers';

type Profile = { displayName: string; email: string; role: 'STUDENT' | 'MANAGER' | 'ADMIN' };


async function request(path: string, method: 'GET' | 'POST', body?: object, token?: string) {
  const response = await fetch('/api/v1/auth/' + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 401) throw new Error('Проверьте email и пароль или войдите снова.');
  if (response.status === 409) throw new Error('Этот email уже зарегистрирован.');
  if (response.status === 400) throw new Error('Проверьте данные. Пароль должен содержать не менее 12 символов при регистрации и занимать не более 72 байт.');
  if (!response.ok) throw new Error('Сервис временно недоступен. Повторите попытку.');
  return response;
}

export function AuthDialog({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const [signup, setSignup] = useState(false);
  const [session, setSession] = useState<{ token: string; profile: Profile }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const endSession = useCallback(() => {
    setSession(undefined);
    setError('Сессия завершена. Войдите снова.');
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const credentials = { email: String(fields.get('email')).trim(), password: String(fields.get('password')) };
    setBusy(true);
    setError('');
    try {
      if (signup) {
        await request('register', 'POST', { ...credentials, displayName: String(fields.get('displayName')).trim() });
        setSignup(false);
      }
      const { accessToken } = await (await request('login', 'POST', credentials)).json();
      const profile: Profile = await (await request('me', 'GET', undefined, accessToken)).json();
      setSession({ token: accessToken, profile });
      form.reset();
    } catch (failure) {
      setError(failure instanceof TypeError || failure instanceof DOMException
        ? 'Не удалось связаться с сервером. Повторите попытку.'
        : (failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (!session || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + session.token },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok && response.status !== 401) throw new Error();
      setSession(undefined);
    } catch {
      setError('Не удалось завершить сессию. Повторите попытку.');
    } finally {
      setBusy(false);
    }
  }

  return <dialog ref={dialogRef} className={session?.profile.role === 'ADMIN' ? 'application-dialog admin-dialog' : 'application-dialog'} aria-labelledby="auth-title">
    <button className="dialog-close" type="button" aria-label="Закрыть" onClick={() => dialogRef.current?.close()}>×</button>
    <h2 id="auth-title">{session ? 'Профиль' : signup ? 'Регистрация' : 'Вход в кабинет'}</h2>
    {session ? <>
      <p className="dialog-copy"><strong>{session.profile.displayName}</strong><br />{session.profile.email}<br />{roles[session.profile.role]}</p>
      <button className="button button-dark" type="button" onClick={logout} disabled={busy}>Выйти</button>
      {session.profile.role === 'ADMIN' && <AdminUsers token={session.token} onSessionEnded={endSession} />}
    </> : <>
      <form className="application-form" onSubmit={submit} style={{ marginTop: 20 }}>
        {signup && <label>Имя<input name="displayName" autoComplete="name" required maxLength={120} /></label>}
        <label>Email<input name="email" type="email" autoComplete="username" spellCheck={false} required maxLength={254} /></label>
        <label>Пароль<input key={String(signup)} name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 12 : undefined} maxLength={72} /></label>
        <button className="button button-primary" disabled={busy}>{busy ? 'Подождите…' : signup ? 'Создать аккаунт' : 'Войти'}</button>
      </form>
      <button className="button" type="button" disabled={busy} onClick={() => { setSignup(!signup); setError(''); }}>
        {signup ? 'Уже есть аккаунт? Войти' : 'Зарегистрироваться'}
      </button>
    </>}
    {error && <p role="alert">{error}</p>}
  </dialog>;
}
