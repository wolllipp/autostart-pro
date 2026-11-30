import { FormEvent, useEffect, useRef, useState } from 'react';
import { AuthDialog } from './AuthDialog';

type ApiState = 'loading' | 'online' | 'error';
type Category = { code: string; title: string; detail: string; note: string };

const categories: Category[] = [
  { code: 'A', title: 'Мотоцикл', detail: 'Свобода начинается с баланса', note: 'Теория и практика на закрытой площадке' },
  { code: 'B', title: 'Легковой', detail: 'Самый востребованный маршрут', note: 'Обучение на механике или автомате' },
  { code: 'C', title: 'Грузовой', detail: 'Новый уровень за рулём', note: 'Подготовка на грузовом автомобиле' },
];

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
    <header className="site-header">
      <a className="brand" href="#top" aria-label="АвтоСтарт Про — на главную">
        <span className="brand-mark" aria-hidden="true"><span /></span>
        <span>автостарт<span className="brand-light">.про</span></span>
      </a>
      <nav id="primary-nav" className={`desktop-nav ${mobileMenuOpen ? 'is-open' : ''}`} aria-label="Основная навигация">
        <a href="#categories" onClick={() => setMobileMenuOpen(false)}>Категории</a><a href="#path" onClick={() => setMobileMenuOpen(false)}>Как поступить</a><a href="#school" onClick={() => setMobileMenuOpen(false)}>О школе</a><button type="button" className="mobile-only-link menu-toggle" onClick={() => { authDialogRef.current?.showModal(); setMobileMenuOpen(false); }}>Кабинет</button>
      </nav>
      <button className="menu-toggle" type="button" aria-controls="primary-nav" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}>{mobileMenuOpen ? 'Закрыть' : 'Разделы'} <span aria-hidden="true">{mobileMenuOpen ? '×' : '＋'}</span></button>
      <div className="header-actions">
        <div className={`api-pill api-${api}`} aria-live="polite">
          <span className="api-dot" /><span>{api === 'loading' ? 'Связь с API…' : api === 'online' ? 'Система онлайн' : 'API недоступен'}</span>
          {api === 'error' && <button className="api-retry" type="button" onClick={() => void checkApi()} aria-label="Повторить проверку API">Повторить</button>}
        </div>
        <button className="button button-dark header-login" onClick={() => authDialogRef.current?.showModal()}>Кабинет</button>
      </div>
    </header>

    <main id="top">
      <section className="hero section-wrap">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-line" />АВТОШКОЛА · МИНСК</p>
          <h1>Уверенно<br />за <span>рулём.</span></h1>
          <p className="hero-intro">Спокойно учимся, много практикуемся и готовимся к дороге вместе с инструктором.</p>
          <div className="hero-actions"><button className="button button-primary" onClick={() => openApplication('B')}>Выбрать категорию <span aria-hidden="true">↗</span></button><a className="text-link" href="#categories">Узнать условия <span aria-hidden="true">↓</span></a></div>
          <div className="hero-meta"><span className="avatars" aria-hidden="true"><i>А</i><i>М</i><i>И</i></span><span>Инструктор рядом<br /><strong>на каждом этапе</strong></span></div>
        </div>
        <div className="hero-art" aria-label="Иллюстрация автомобиля на дороге" role="img">
          <div className="art-sun" /><div className="art-label">ТВОЙ МАРШРУТ<br /><strong>НАЧИНАЕТСЯ ЗДЕСЬ</strong></div>
          <div className="road-lines"><span /><span /><span /></div>
          <div className="car"><div className="car-window" /><div className="car-light" /><i className="wheel wheel-front" /><i className="wheel wheel-back" /></div>
          <div className="art-number">01 <span>— 03</span></div>
          <div className="art-stamp"><span>А</span><small>ПЕРВЫЙ<br />ШАГ</small></div>
        </div>
        <div className="hero-foot"><span>01 / 03</span><span>ОБУЧЕНИЕ · ПРАКТИКА · УВЕРЕННОСТЬ</span><span>↓ ЛИСТАЙТЕ</span></div>
      </section>

      <section id="categories" className="categories section-wrap">
        <div className="section-heading"><div><p className="eyebrow">НАЧНИ СВОЙ ПУТЬ</p><h2>Выбери категорию</h2></div><p>Подберём программу, которая подходит<br className="desktop-only" /> твоим планам и ритму.</p></div>
        <div className="category-grid">
          {categories.map((item, index) => <article className={`category-card ${item.code === 'B' ? 'category-featured' : ''}`} key={item.code}>
            <div className="category-top"><span className="category-code">{item.code}</span><span className="category-index">0{index + 1} / 03</span></div>
            <div><h3>{item.title}</h3><p className="category-detail">{item.detail}</p></div>
            <p className="category-note">{item.note}</p>
            <button className="category-action" onClick={() => openApplication(item.code)} aria-label={`Условия обучения: категория ${item.code}, ${item.title}`}>Условия <span aria-hidden="true">↗</span></button>
          </article>)}
        </div>
      </section>

      <section id="path" className="path-section">
        <div className="section-wrap path-inner"><div><p className="eyebrow">ПОНЯТНО С ПЕРВОГО ДНЯ</p><h2>Три шага.<br /><span>И ты в пути.</span></h2></div>
          <div className="steps"><article><span>01</span><div><h3>Оставь заявку</h3><p>Расскажем про программу и поможем с документами.</p></div></article><article><span>02</span><div><h3>Учись в своём темпе</h3><p>Теория и занятия с инструктором по удобному расписанию.</p></div></article><article><span>03</span><div><h3>Забирай права</h3><p>Подготовим к экзамену и первым самостоятельным поездкам.</p></div></article></div>
        </div>
      </section>

      <section id="student-demo" className="student-cta section-wrap"><div><p className="eyebrow">КАБИНЕТ КУРСАНТА</p><h2>Всё обучение<br />под рукой.</h2><p>Ближайшее занятие, расписание и прогресс — в личном кабинете.</p></div><div className="phone-preview" aria-label="Пример мобильного кабинета курсанта"><span className="phone-kicker">ПЯТНИЦА · 4 ДЕКАБРЯ</span><strong>Твоё первое<br />вождение</strong><span>17:30 – 18:30 · Категория B</span><div className="phone-route">↗ <span>Инструктор Андрей<br /><b>Hyundai Solaris</b></span></div><div className="phone-button">Открыть занятие <span>↗</span></div></div></section>
    </main>

    <footer id="school" className="site-footer section-wrap"><a className="brand" href="#top"><span className="brand-mark" aria-hidden="true"><span /></span><span>автостарт<span className="brand-light">.про</span></span></a><span>Уверенность приходит с практикой.</span><span>© 2026 АвтоСтарт Про</span></footer>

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
