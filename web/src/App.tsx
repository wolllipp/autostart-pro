import { FormEvent, useEffect, useRef, useState } from 'react';
import { AuthDialog } from './AuthDialog';

type ApiState = 'loading' | 'online' | 'error';
const categories = [
  { code: 'B', title: 'Легковой автомобиль', note: 'Обучение на механике или автомате.' },
  { code: 'A', title: 'Мотоцикл', note: 'Теория и практика на закрытой площадке.' },
  { code: 'C', title: 'Грузовой автомобиль', note: 'Подготовка к вождению грузового автомобиля.' },
] as const;

function App() {
  const [api, setApi] = useState<ApiState>('loading');
  const [category, setCategory] = useState('B');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const authDialogRef = useRef<HTMLDialogElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  async function checkApi() {
    setApi('loading');
    try {
      const response = await fetch('/api/v1/status', { signal: AbortSignal.timeout(4500) });
      if (!response.ok) throw new Error('API response error');
      const result = await response.json() as { status?: string };
      setApi(result.status === 'ok' ? 'online' : 'error');
    } catch { setApi('error'); }
  }

  useEffect(() => { void checkApi(); }, []);

  function openApplication(code = category) {
    setCategory(code);
    setSubmitted(false);
    dialogRef.current?.showModal();
  }

  function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    // Application submission remains a local demo until the manager queue is implemented.
    window.setTimeout(() => { setBusy(false); setSubmitted(true); }, 450);
  }

  return <>
    <a className="skip-link" href="#top">К содержанию</a>
    <header className="site-header">
      <div className="nav-wrap">
        <a className="brand" href="#top">АвтоСтарт Про</a>
        <nav id="primary-nav" className={mobileMenuOpen ? 'site-nav is-open' : 'site-nav'} aria-label="Основная навигация">
          <a href="#categories" onClick={() => setMobileMenuOpen(false)}>Категории</a>
          <a href="#path" onClick={() => setMobileMenuOpen(false)}>Как поступить</a>
          <a href="#student-demo" onClick={() => setMobileMenuOpen(false)}>О кабинете</a>
        </nav>
        <button className="menu-toggle" type="button" aria-controls="primary-nav" aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(open => !open)}>{mobileMenuOpen ? 'Закрыть' : 'Разделы'}</button>
        <button className="button button-primary header-login" type="button" onClick={() => {
          setMobileMenuOpen(false);
          authDialogRef.current?.showModal();
        }}>Кабинет</button>
      </div>
    </header>

    <main id="top">
      <section className="hero wrap" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title" className="intro-title">Уверенно за рулём.</h1>
          <p className="hero-intro">Автошкола в Минске. Теория и практика с инструктором, от первого занятия до экзамена.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#categories">Выбрать категорию</a>
            <a className="text-link" href="#path">Как поступить</a>
          </div>
        </div>
        <div className="hero-stage">
          <figure className="stage-photo">
            <img src="/training-car.webp" srcSet="/training-car-small.webp 640w, /training-car.webp 1600w"
              sizes="(max-width: 640px) calc(100vw - 48px), (max-width: 1080px) 90vw, 1040px"
              width={1600} height={1067} fetchPriority="high" alt="Автомобиль на учебной дороге" />
          </figure>
        </div>
      </section>

      <section id="categories" className="categories section-band" aria-labelledby="categories-title">
        <div className="wrap">
          <div className="section-heading reveal">
            <h2 id="categories-title">Категории обучения.</h2>
          </div>
          <div className="category-grid reveal">
            {categories.map((item) => <article className={item.code === 'B' ? 'category-card category-featured' : 'category-card'} key={item.code}>
              <span className="category-code" aria-label={'Категория ' + item.code}>{item.code}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.note}</p>
                <button className="text-link" type="button" onClick={() => openApplication(item.code)}
                  aria-label={`Подать заявку на категорию ${item.code}: ${item.title}`}>Подать заявку</button>
              </div>
            </article>)}
          </div>
        </div>
      </section>

      <section id="path" className="path-section section-band" aria-labelledby="path-title">
        <div className="wrap path-inner">
          <div className="section-heading reveal"><h2 id="path-title">Как поступить.</h2></div>
          <ol className="steps reveal">
            <li><div><h3>Оставьте заявку</h3><p>Выберите категорию и оставьте контакты для связи.</p></div></li>
            <li><div><h3>Пройдите обучение</h3><p>Изучайте теорию и практикуйтесь с инструктором.</p></div></li>
            <li><div><h3>Подготовьтесь к экзамену</h3><p>Закрепите навыки перед самостоятельными поездками.</p></div></li>
          </ol>
          <button type="button" className="button button-primary" onClick={() => openApplication()}>Оставить заявку</button>
        </div>
      </section>

      <section id="student-demo" className="student-section section-band" aria-labelledby="student-title">
        <div className="wrap student-layout">
          <div className="section-heading reveal">
            <h2 id="student-title">Кабинет курсанта.</h2>
            <p>Профиль, расписание и прогресс обучения.</p>
            <button type="button" className="button button-primary" onClick={() => authDialogRef.current?.showModal()}>Открыть кабинет</button>
          </div>
          <article className="student-preview reveal" aria-label="Демонстрация расписания">
            <small className="demo-label">Пример расписания</small>
            <h3>Ближайшее занятие</h3>
            <dl>
              <div><dt>Занятие</dt><dd>Вождение · категория B</dd></div>
              <div><dt>Дата и время</dt><dd>4 декабря, 17:30–18:30</dd></div>
              <div><dt>Инструктор</dt><dd>Андрей</dd></div>
              <div><dt>Автомобиль</dt><dd>Hyundai Solaris</dd></div>
            </dl>
          </article>
        </div>
      </section>
    </main>

    <footer id="school" className="site-footer">
      <div className="wrap footer-inner">
        <span>© 2026 АвтоСтарт Про</span>
        <div className={`api-pill api-${api}`} role="status">
          <span className="api-dot" aria-hidden="true" />
          <span>{api === 'loading' ? 'Связь с API…' : api === 'online' ? 'Система онлайн' : 'API недоступен'}</span>
          {api === 'error' && <button className="api-retry" type="button" onClick={() => void checkApi()} aria-label="Повторить проверку API">Повторить</button>}
        </div>
      </div>
    </footer>

    <AuthDialog dialogRef={authDialogRef} />
    <dialog ref={dialogRef} className="application-dialog" aria-labelledby="dialog-title" onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current?.close(); }}>
      <button className="dialog-close" type="button" aria-label="Закрыть" onClick={() => dialogRef.current?.close()}>×</button>
      {submitted ? <div className="success-state"><span className="success-mark">✓</span><p className="eyebrow">ЗАЯВКА ПОДГОТОВЛЕНА</p><h2 id="dialog-title">Отличное начало.</h2><p>Это демонстрация: заявка не отправлена в систему. Отправка заявок появится после подключения очереди менеджера.</p><button className="button button-primary" onClick={() => dialogRef.current?.close()}>Понятно</button></div> : <>
        <p className="eyebrow">ЗАПИСЬ НА ОБУЧЕНИЕ · ДЕМО</p><h2 id="dialog-title">Начнём с простого.</h2><p className="dialog-copy">Оставь контакты — покажем, как выглядит заявка. Данные останутся только в этой демонстрации.</p>
        <form className="application-form" onSubmit={submitApplication}>
          <label>Категория<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="A">A · Мотоцикл</option><option value="B">B · Легковой</option><option value="C">C · Грузовой</option></select></label>
          <label>Имя<input name="name" autoComplete="name" placeholder="Например, Анна" required minLength={2} maxLength={80} /></label>
          <label>Телефон<input name="phone" type="tel" autoComplete="tel" placeholder="+375 (__) ___-__-__" required minLength={7} maxLength={24} /></label>
          <label>Email <span className="optional">необязательно</span><input name="email" type="email" autoComplete="email" placeholder="you@example.com" /></label>
          <button className="button button-primary submit-button" type="submit" disabled={busy}>{busy ? 'Готовим заявку…' : 'Показать подтверждение'} <span aria-hidden="true">↗</span></button>
          <p className="form-privacy">Нажимая кнопку, вы соглашаетесь на обработку данных в рамках демо-сценария.</p>
        </form>
      </>}
    </dialog>
  </>;
}

export default App;
