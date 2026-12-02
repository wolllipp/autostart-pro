import { FormEvent, useEffect, useRef, useState } from 'react';
import { Cabinet } from './Cabinet';
import { CabinetDialog } from './CabinetControls';
import './landing.css';

type ApiState = 'loading' | 'online' | 'error';
type Category = { code: string; title: string; note: string };

const landingLinks = [
  { href: '#categories', label: 'Категории' },
  { href: '#programs', label: 'Теория' },
  { href: '#path', label: 'Поступление' },
  { href: '#faq', label: 'Вопросы' },
];

const categoryDetails: Partial<Record<string, string>> = {
  A: 'Повороты, торможение и баланс на закрытой площадке.',
  B: 'Механика или автомат. Парковка и вождение в городе.',
  C: 'Габариты, работа с зеркалами и маневрирование.',
};

const categoryIllustrations: Partial<Record<string, string>> = {
  A: '/category-vehicles/a.webp',
  B: '/category-vehicles/b.webp',
  C: '/category-vehicles/c.webp',
};

function Landing() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [catalogStatus, setCatalogStatus] = useState<ApiState>('loading');
  const [category, setCategory] = useState('');
  const [applicationError, setApplicationError] = useState('');
  const lastRequest = useRef<{ body: string; id: string }>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  const [applicationOpen, setApplicationOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [invalidField, setInvalidField] = useState<'category' | 'name' | 'phone'>();
  const successHeading = useRef<HTMLParagraphElement>(null);
  const [busy, setBusy] = useState(false);

  async function loadCategories() {
    setCatalogStatus('loading');
    try {
      const response = await fetch('/api/v1/categories', { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error();
      const items: Category[] = await response.json();
      setCategories(items);
      setCategory(current => items.some(item => item.code === current) ? current : items[0]?.code ?? '');
      setCatalogStatus('online');
    } catch {
      setCatalogStatus('error');
    }
  }

  useEffect(() => { void loadCategories(); }, []);
  useEffect(() => {
    if (submitted) successHeading.current?.focus();
  }, [submitted]);

  function openApplication(code = category) {
    if (!code || busy) return;
    setCategory(code);
    setSubmitted(false);
    setApplicationError('');
    setInvalidField(undefined);
    setApplicationOpen(true);
  }

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !category) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const input = {
      category,
      name: String(fields.get('name')).trim(),
      phone: String(fields.get('phone')).trim(),
      email: String(fields.get('email')).trim() || null,
    };
    setInvalidField(undefined);
    const invalid = input.name.length < 2 ? 'name'
      : !/^\+?[0-9]{7,15}$/.test(input.phone.replace(/[ ()-]/g, '')) ? 'phone' : undefined;
    if (invalid) {
      setInvalidField(invalid);
      setApplicationError(invalid === 'name' ? 'Введите имя из двух или более символов.' : 'Укажите телефон с кодом и номером.');
      form.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }
    setBusy(true);
    setApplicationError('');
    try {
      const body = JSON.stringify(input);
      if (lastRequest.current?.body !== body) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        bytes[6] = (bytes[6] & 15) | 64;
        bytes[8] = (bytes[8] & 63) | 128;
        const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
        const id = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
        lastRequest.current = { body, id };
      }
      const response = await fetch('/api/v1/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, requestId: lastRequest.current.id }),
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 422) {
        setInvalidField('category');
        setApplicationError('Эта категория больше недоступна. Выберите другую.');
        await loadCategories();
        return;
      }
      if (response.status === 400) {
        setApplicationError('Проверьте имя, телефон и email.');
        return;
      }
      if (!response.ok) throw new Error();
      form.reset();
      setSubmitted(true);
    } catch {
      setApplicationError('Не удалось подтвердить отправку. Повторите попытку.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="public-landing">
    <a className="landing-button skip" href="#top">К содержанию</a>
    <header className="landing-header"><div className="landing-wrap header-inner">
      <a className="landing-brand" href="#top"><span className="mark" aria-hidden="true"></span>АвтоСтарт Про</a>
      <nav className="public-nav" aria-label="Разделы">
        {landingLinks.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
      </nav>
      <button className="menu-toggle" type="button" aria-controls="landing-menu" aria-haspopup="dialog"
        onClick={() => menuRef.current?.showModal()}>Разделы</button>
      <a className="landing-button secondary" href="/cabinet">
        Кабинет
        <svg className="profile-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" aria-hidden="true" focusable="false">
          <circle cx="12" cy="7.5" r="3.2" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      </a>
    </div></header>

    <dialog ref={menuRef} id="landing-menu" className="landing-drawer" aria-label="Разделы лендинга"
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
          event.currentTarget.close();
        }
      }}>
      <div className="drawer-heading"><strong>Разделы</strong>
        <button className="button" type="button" onClick={() => menuRef.current?.close()}>Закрыть</button>
      </div>
      <nav aria-label="Разделы лендинга">
        {landingLinks.map(link => <a key={link.href} href={link.href}
          onClick={() => menuRef.current?.close()}>{link.label}</a>)}
      </nav>
    </dialog>

    <main id="top">
      <section className="landing-hero" aria-labelledby="hero-title"><div className="landing-wrap">
        <h1 id="hero-title">Автошкола <span>в Минске</span></h1>
        <p className="hero-lead">Теория ПДД и вождение с инструктором. Обучение на категории A, B и C.</p>
        <div className="hero-actions"><a className="landing-button" href="#categories">Выбрать категорию</a><a className="quiet" href="#path">Как поступить</a></div>
      </div>
      </section>

      <section className="section" id="categories" aria-labelledby="category-title"><div className="landing-wrap">
        <div className="section-top"><h2 id="category-title">Категории обучения</h2></div>
        {catalogStatus === 'loading' && <p role="status">Загружаем категории…</p>}
        {catalogStatus === 'error' && <p role="status">Не удалось загрузить категории. <button className="link" type="button" onClick={loadCategories}>Повторить</button></p>}
        {catalogStatus === 'online' && !categories.length && <p>Сейчас нет открытых категорий.</p>}
        {catalogStatus === 'online' && categories.length > 0 && <div className="category-list">
          {[...categories].sort((a, b) => a.code.localeCompare(b.code)).map(item => (
            <article className={item.code === 'B' ? 'category featured' : 'category'} key={item.code}>
              <div className="category-illustration">
                {categoryIllustrations[item.code] && <img className="category-art" src={categoryIllustrations[item.code]} alt="" loading="lazy" decoding="async" />}
              </div>
              <div><small className="category-label">Категория {item.code}</small><h3>{item.title}</h3></div>
              <p>{categoryDetails[item.code] ?? item.note}</p>
              <button type="button" className="link" aria-haspopup="dialog" onClick={() => openApplication(item.code)}
                aria-label={`Подать заявку на категорию ${item.code}: ${item.title}`}>
                Подать заявку <span aria-hidden="true">↗</span>
              </button>
            </article>
          ))}
        </div>}
      </div></section>

      <section className="section theory" id="programs" aria-labelledby="theory-title"><div className="landing-wrap">
        <div className="section-top"><h2 id="theory-title">Теория ПДД</h2><p>Две программы для изучения правил и подготовки к экзамену.</p></div>
        <div className="theory-grid">
          <article><h3>Адрайв</h3><p>Правила по главам, тематические тесты и разбор ошибок.</p><a className="link" href="https://adrive.by/">О программе <span aria-hidden="true">↗</span></a></article>
          <article><h3>Новый поворот</h3><p>Тренажёр экзаменационных билетов с дорожными задачами.</p><a className="link" href="https://pdd.by/">О программе <span aria-hidden="true">↗</span></a></article>
        </div>
      </div></section>

      <section className="section" id="path" aria-labelledby="enrollment-title"><div className="landing-wrap">
        <h2 id="enrollment-title">Как поступить</h2>
        <ol className="landing-steps">
          <li><h3>Оставьте заявку</h3><p>Выберите категорию и укажите телефон. Менеджер свяжется с вами.</p></li>
          <li><h3>Пройдите обучение</h3><p>Изучайте теорию и выбирайте время практики в кабинете.</p></li>
          <li><h3>Подготовьтесь к экзамену</h3><p>Решайте билеты и отрабатывайте манёвры с инструктором.</p></li>
        </ol>
        <button type="button" className="landing-button apply" aria-haspopup="dialog" onClick={() => openApplication()} disabled={!category || catalogStatus !== 'online'}>Оставить заявку <span aria-hidden="true">↗</span></button>
      </div></section>

      <section className="section faq" id="faq" aria-labelledby="faq-title"><div className="landing-wrap faq-inner">
        <h2 id="faq-title">Частые вопросы</h2>
        <div>
          <details name="questions"><summary>Как выбрать категорию?</summary><p>A — мотоцикл, B — легковой автомобиль, C — грузовой.</p></details>
          <details name="questions"><summary>Нужен ли аккаунт для заявки?</summary><p>Достаточно имени и телефона. Электронную почту можно указать по желанию.</p></details>
          <details name="questions"><summary>Что происходит после заявки?</summary><p>Менеджер свяжется с вами по указанным контактам и обсудит обучение.</p></details>
          <details name="questions"><summary>Когда можно записаться на практику?</summary><p>После зачисления свободные занятия появятся в личном кабинете.</p></details>
        </div>
      </div></section>
    </main>
    <footer id="school"><div className="landing-wrap header-inner"><span>© 2026 АвтоСтарт Про</span><a href="#top">Наверх ↑</a></div></footer>

    <CabinetDialog open={applicationOpen} title={submitted ? 'Заявка отправлена' : 'Заявка на обучение'} busy={busy}
      onClose={() => setApplicationOpen(false)} dismissOnBackdrop className="public-request-dialog">
      {submitted ? <div className="success-state">
        <p ref={successHeading} tabIndex={-1} role="status">Менеджер свяжется с вами по указанным контактам.</p>
        <button className="button button-primary" type="button" onClick={() => setApplicationOpen(false)}>Готово</button>
      </div> : <>
        <p className="public-request-copy">Оставьте контакты, чтобы менеджер мог с вами связаться.</p>
        <form className="application-form public-request-form" method="post" action="/api/v1/applications"
          aria-label="Заявка на обучение" aria-busy={busy} onSubmit={submitApplication}>
          <div className="schedule-fields public-request-category">
            <label>Категория<select name="category" autoFocus required value={category}
              aria-invalid={invalidField === 'category'} aria-describedby={invalidField === 'category' ? 'application-error' : undefined}
              onChange={event => {
                setCategory(event.target.value);
                if (invalidField === 'category') {
                  setInvalidField(undefined);
                  setApplicationError('');
                }
              }}>
              {!category && <option value="">Выберите категорию</option>}
              {categories.map(item => <option key={item.code} value={item.code}>{item.code} · {item.title}</option>)}
            </select></label>
          </div>
          <label>Имя<input name="name" autoComplete="name" placeholder="Например, Анна" required minLength={2} maxLength={80}
            aria-invalid={invalidField === 'name'} aria-describedby={invalidField === 'name' ? 'application-error' : undefined} /></label>
          <label>Телефон<input name="phone" type="tel" autoComplete="tel" placeholder="+375 (__) ___-__-__" required minLength={7} maxLength={24}
            aria-invalid={invalidField === 'phone'} aria-describedby={invalidField === 'phone' ? 'application-error' : undefined} /></label>
          <label><span>Email <span className="optional">необязательно</span></span><input name="email" type="email"
            autoComplete="email" placeholder="you@example.com" spellCheck={false} maxLength={254} /></label>
          {applicationError && <p id="application-error" className="auth-feedback" role="alert">{applicationError}</p>}
          {catalogStatus === 'error' && <button className="text-link" type="button" onClick={loadCategories}>Обновить категории</button>}
          <button className="button button-primary" type="submit" disabled={busy || !category || catalogStatus !== 'online'}>
            {busy ? 'Отправляем…' : 'Отправить заявку'}
          </button>
        </form>
      </>}
    </CabinetDialog>
  </div>;
}

export default function App() {
  return /^\/cabinet\/?$/.test(window.location.pathname) ? <Cabinet /> : <Landing />;
}
