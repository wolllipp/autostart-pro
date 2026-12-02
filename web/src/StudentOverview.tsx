import { useCabinetData, type Session } from './useCabinetData';

type OverviewEnrollment = { number: number; category: string };
type OverviewSchedule = { bookings: { id: string; status: string; startsAt: string; endsAt: string; instructor: string | null; vehicle: string | null }[] };
type OverviewProgress = { completedMinutes: number; practiceLimitMinutes: number; results: { id: string; kind: string; passed: boolean; occurredOn: string }[] };
type OverviewPayments = { balanceMinor: number | null; paidMinor: number };

const minsk = 'Europe/Minsk';
const dayTime = new Intl.DateTimeFormat('ru-BY', { day: 'numeric', month: 'long', weekday: 'short',
  hour: '2-digit', minute: '2-digit', timeZone: minsk });
const day = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: minsk });
const time = new Intl.DateTimeFormat('ru-BY', { hour: '2-digit', minute: '2-digit', timeZone: minsk });
const resultDate = new Intl.DateTimeFormat('ru-BY', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const decimal = new Intl.NumberFormat('ru-BY', { maximumFractionDigits: 1 });
const money = new Intl.NumberFormat('ru-BY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const results: Record<string, string> = { THEORY: 'Теория', PRACTICE: 'Практика', INTERNAL_EXAM: 'Внутренний экзамен', FINAL_EXAM: 'Итоговый экзамен' };

export function StudentOverview(session: Session) {
  const enrollment = useCabinetData<OverviewEnrollment>('/api/v1/student/enrollment', session);
  const schedule = useCabinetData<OverviewSchedule>('/api/v1/student/schedule', session);
  const progress = useCabinetData<OverviewProgress>('/api/v1/student/progress', session);
  const payments = useCabinetData<OverviewPayments>('/api/v1/student/payments', session);
  const now = new Date();
  const next = schedule.data?.bookings.filter(item => item.status === 'ACTIVE' && Date.parse(item.startsAt) > now.getTime())
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];

  return <>
    <div className="student-heading">
      <h1>Моё обучение</h1>
      {enrollment.data && <p>Учебная карточка № {enrollment.data.number} · категория {enrollment.data.category}</p>}
    </div>
    {enrollment.pending && <p role="status">Загружаем учебную карточку…</p>}
    {!enrollment.pending && enrollment.loadError && <div className="overview-next overview-student-status">
      <p role="alert">Не удалось загрузить учебную карточку.</p>
      <button className="button" type="button" onClick={enrollment.reload}>Повторить</button>
    </div>}
    {!enrollment.pending && !enrollment.loadError && !enrollment.data && <section className="overview-next overview-student-status" aria-labelledby="enrollment-waiting">
      <h2 id="enrollment-waiting">Ожидается зачисление</h2>
      <p>Менеджер свяжется с вами после заявки. После зачисления здесь появятся учебная карточка и доступные занятия.</p>
      <a className="button button-primary" href="/#categories">Перейти к заявке</a>
    </section>}
    {!enrollment.pending && !enrollment.loadError && enrollment.data && <>
      <div className="overview-grid">
        <section className="overview-next" aria-labelledby="upcoming-title">
          <h2 id="upcoming-title">Ближайшее занятие</h2>
          {next ? <>
            <time className="overview-value" dateTime={next.startsAt}>{day.format(new Date(next.startsAt)) === day.format(now)
              ? 'Сегодня, ' + time.format(new Date(next.startsAt)) : dayTime.format(new Date(next.startsAt))}</time>
            <p>Практика · {Math.round((Date.parse(next.endsAt) - Date.parse(next.startsAt)) / 60000)} мин</p>
            {(next.instructor || next.vehicle) && <p>{[next.instructor, next.vehicle].filter(Boolean).join(' · ')}</p>}
          </> : <>
            <strong className="overview-empty">{schedule.pending ? 'Загружаем расписание…'
              : schedule.loadError ? 'Расписание временно недоступно' : 'Вы пока не записаны'}</strong>
            {!schedule.pending && !schedule.loadError && <p>Выберите удобное занятие в расписании.</p>}
          </>}
          {schedule.loadError
            ? <button className="button" type="button" onClick={schedule.reload}>Повторить</button>
            : <a className="button button-primary" href="#schedule">{next || schedule.pending ? 'Открыть расписание' : 'Найти занятие'}</a>}
        </section>
        <a className="overview-stat" href="#progress">
          <h2>Практика</h2>
          {progress.data ? <>
            <strong>{decimal.format(progress.data.completedMinutes / 60)} из {decimal.format(progress.data.practiceLimitMinutes / 60)} ч</strong>
            <span>Зачтённые часы</span>
          </> : <span>{progress.pending ? 'Загружаем прогресс…' : progress.loadError ? 'Прогресс пока недоступен' : 'Данных о практике пока нет'}</span>}
        </a>
        <a className="overview-stat" href="#payments">
          <h2>Остаток к оплате</h2>
          {payments.data?.balanceMinor != null ? <>
            <strong>{money.format(payments.data.balanceMinor / 100)} BYN</strong>
            <span>Оплачено {money.format(payments.data.paidMinor / 100)} BYN</span>
          </> : <span>{payments.pending ? 'Загружаем оплаты…'
            : payments.loadError ? 'История оплат пока недоступна' : 'Стоимость обучения ещё не установлена'}</span>}
        </a>
      </div>
      <section className="overview-results">
        <div className="section-title-row"><h2>Последние результаты</h2><a className="text-link" href="#progress">Весь прогресс</a></div>
        {progress.data?.results.length ? <ul>
          {progress.data.results.slice(0, 3).map(item => <li key={item.id}>
            <span>{results[item.kind]} <time dateTime={item.occurredOn}>{resultDate.format(new Date(item.occurredOn + 'T00:00:00Z'))}</time></span>
            <strong className="status-tag" data-status={item.passed ? 'APPROVED' : 'REJECTED'}>{item.passed ? 'Зачёт' : 'Незачёт'}</strong>
          </li>)}
        </ul> : <p>{progress.pending ? 'Загружаем результаты…' : progress.loadError ? 'Не удалось загрузить результаты.' : 'Результаты пока не внесены.'}</p>}
      </section>
    </>}
  </>;
}
