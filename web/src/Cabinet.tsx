import { StudentOverview } from './StudentOverview';
import { ManagerDashboard, StudentPayments } from './Payments';
import { ManagerProgress, StudentProgress } from './LearningProgress';
import { type FormEvent, useCallback, useEffect, useState } from 'react';

import { ManagerSchedule, StudentSchedule } from './Schedule';
import { ApplicationQueue } from './ApplicationQueue';
import { ResourceDirectory } from './TrainingResources';
import { AdminUsers, roles } from './AdminUsers';
import './public-flow.css';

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

const studentSections = [
  { id: 'overview', label: 'Обзор' }, { id: 'schedule', label: 'Расписание' },
  { id: 'progress', label: 'Прогресс' }, { id: 'payments', label: 'Оплата' },
];
const managerSections = [
  { id: 'applications', label: 'Заявки' }, { id: 'calendar', label: 'Расписание' },
  { id: 'students', label: 'Курсанты' }, { id: 'instructors', label: 'Инструкторы' },
  { id: 'vehicles', label: 'Автомобили' }, { id: 'analytics', label: 'Аналитика' },
];
const adminSections = [{ id: 'users', label: 'Пользователи' }, ...managerSections];

function sectionsForRole(role: Profile['role']) {
  if (role === 'STUDENT') return studentSections;
  return role === 'ADMIN' ? adminSections : managerSections;
}

export function Cabinet() {
  const [directoryRevision, setDirectoryRevision] = useState(0);
  const [hash, setHash] = useState(() => window.location.hash.slice(1));
  const [signup, setSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [session, setSession] = useState<{ token: string; profile: Profile }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const endSession = useCallback(() => {
    setSession(undefined);
    setShowPassword(false);
    setError('Сессия завершена. Войдите снова.');
  }, []);

  useEffect(() => {
    function navigate() {
      setHash(window.location.hash.slice(1));
      window.scrollTo(0, 0);
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const credentials = { email: String(fields.get('email')).trim(), password: String(fields.get('password')) };
    if (new TextEncoder().encode(credentials.password).length > 72) {
      setError('Пароль должен занимать не более 72 байт.');
      form.querySelector<HTMLInputElement>('input[name="password"]')?.focus();
      return;
    }
    const displayName = String(fields.get('displayName') ?? '').trim();
    if (signup && !displayName) {
      setError('Введите имя.');
      form.querySelector<HTMLInputElement>('input[name="displayName"]')?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (signup) {
        await request('register', 'POST', { ...credentials, displayName });
        setSignup(false);
      }
      const { accessToken } = await (await request('login', 'POST', credentials)).json();
      const profile: Profile = await (await request('me', 'GET', undefined, accessToken)).json();
      const roleSections = sectionsForRole(profile.role);
      if (!roleSections.some(section => section.id === hash)) {
        const section = roleSections[0].id;
        window.history.replaceState(null, '', '#' + section);
        setHash(section);
      }
      setShowPassword(false);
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

  if (!session) return <div className="theme-dark auth-screen">
    <header className="site-header"><div className="nav-wrap">
      <a className="brand" href="/">АвтоСтарт Про</a>
      <a className="button header-login" href="/">На главную</a>
    </div></header>
    <main className="wrap signin-layout">
      <section className="signin-card auth-card" aria-labelledby="auth-title">
        <h1 id="auth-title">{signup ? 'Регистрация' : 'Вход в кабинет'}</h1>
        <p>{signup
          ? 'После зачисления здесь появятся учебная карточка, расписание и история оплат.'
          : 'Расписание, прогресс и история оплат'}</p>
        <form className="application-form auth-form" onSubmit={submit} aria-busy={busy}>
          {signup && <label>Имя<input name="displayName" autoComplete="name" required maxLength={120} /></label>}
          <label>Email<input name="email" type="email" autoComplete="username" spellCheck={false} required maxLength={254} /></label>
          <div className="auth-password">
            <label htmlFor="cabinet-password">Пароль</label>
            <div className="auth-password-control">
              <input id="cabinet-password" key={String(signup)} name="password" type={showPassword ? 'text' : 'password'}
                autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 12 : undefined}
                maxLength={72} aria-describedby={signup ? 'cabinet-password-help' : undefined} />
              <button className="button" type="button" aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                onClick={() => setShowPassword(value => !value)}>
                {showPassword ? 'Скрыть' : 'Показать'}
              </button>
            </div>
            {signup && <p id="cabinet-password-help" className="auth-field-help">Не менее 12 символов, до 72 байт.</p>}
          </div>
          {error && <p className="auth-feedback" role="alert">{error}</p>}
          <button className="button button-primary" type="submit" disabled={busy}>{busy
            ? signup ? 'Создаём аккаунт…' : 'Входим…'
            : signup ? 'Создать аккаунт' : 'Войти'}</button>
        </form>
        <button className="text-link" type="button" disabled={busy} onClick={() => {
          setSignup(!signup);
          setShowPassword(false);
          setError('');
        }}>
          {signup ? 'Уже есть аккаунт? Войти' : 'Зарегистрироваться'}
        </button>
      </section>
    </main>
  </div>;

  const profile = session.profile;
  const sections = sectionsForRole(profile.role);
  const current = sections.find(item => item.id === hash) ?? sections[0];
  const connection = { token: session.token, onSessionEnded: endSession };

  return <div className="cabinet-shell theme-dark">
    <a className="skip-link" href="#cabinet-content" onClick={event => {
      event.preventDefault();
      document.getElementById('cabinet-content')?.focus();
    }}>К содержанию</a>
    <aside className="cabinet-sidebar">
      <a className="brand" href="/">АвтоСтарт Про</a>
      <p className="cabinet-role">{roles[profile.role]}</p>
      <nav aria-label="Разделы кабинета">
        {sections.map(item => <a key={item.id} href={'#' + item.id}
          aria-current={current.id === item.id ? 'page' : undefined}>{item.label}</a>)}
      </nav>
    </aside>
    <div className="cabinet-workspace">
      <header className="cabinet-bar">
        <span>Личный кабинет</span>
        <div><strong>{profile.displayName}</strong><button className="button" type="button" onClick={logout} disabled={busy}>Выйти</button></div>
      </header>
      <main className="cabinet-content" id="cabinet-content" tabIndex={-1} aria-label={current.label}>
        {error && <p role="alert">{error}</p>}
        {current.id === 'overview' && <StudentOverview {...connection} />}
        {current.id === 'schedule' && <StudentSchedule {...connection} />}
        {current.id === 'progress' && <StudentProgress {...connection} />}
        {current.id === 'payments' && <StudentPayments {...connection} />}
        {current.id === 'applications' && <ApplicationQueue {...connection} />}
        {current.id === 'calendar' && <ManagerSchedule {...connection} resourcesRevision={directoryRevision} />}
        {current.id === 'students' && <ManagerProgress {...connection} />}
        {(current.id === 'instructors' || current.id === 'vehicles') && <ResourceDirectory key={current.id} {...connection}
          kind={current.id === 'instructors' ? 'INSTRUCTOR' : 'VEHICLE'} onChanged={() => setDirectoryRevision(revision => revision + 1)} />}
        {current.id === 'analytics' && <ManagerDashboard {...connection} />}
        {current.id === 'users' && <AdminUsers {...connection} />}
      </main>
    </div>
  </div>;
}
