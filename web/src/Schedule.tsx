import { useRef, useState, type FormEvent } from 'react';

import { CabinetDialog, DatePicker, shiftDay } from './CabinetControls';
import { useCabinetData, type Session } from './useCabinetData';
type Status = 'PUBLISHED' | 'COMPLETED' | 'CANCELLED';
type Kind = 'THEORY' | 'PRACTICE';
type Lesson = {
  id: string; startsAt: string; endsAt: string; category: string;
  instructor: string | null; vehicle: string | null; cancelReason: string | null;
};
type Slot = Lesson & {
  kind: Kind; status: Status; capacity: number; booked: number; version: number;
  instructorId: string | null; vehicleId: string | null;
};
type Booking = Lesson & { slotId: string; status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED' };
type SlotDraft = { kind: Kind; category: string; startsAt: string; durationMinutes: number;
  capacity: number; instructorId: FormDataEntryValue | null; vehicleId: FormDataEntryValue | null };
type Calendar = { slots: Slot[]; categories: string[]; resources: { id: string; kind: string; name: string; category: string }[] };
type StudentCalendar = { category: string | null; available: Slot[]; bookings: Booking[] };

const managerPath = '/api/v1/manager/schedule';
const studentPath = '/api/v1/student/schedule';
const kinds = { THEORY: 'Теория', PRACTICE: 'Практика' };
const statuses = { PUBLISHED: 'Опубликовано', ACTIVE: 'Записан', COMPLETED: 'Завершено', CANCELLED: 'Отменено' };
const minsk = 'Europe/Minsk';
const columnDate = new Intl.DateTimeFormat('ru-BY', { day: 'numeric', month: 'short', timeZone: minsk });
const columnWeekday = new Intl.DateTimeFormat('ru-BY', { weekday: 'short', timeZone: minsk });
const lessonCount = new Intl.PluralRules('ru-BY');
const lessonLabels: Record<string, string> = { one: 'занятие', few: 'занятия', many: 'занятий', other: 'занятия' };
const shortTime = new Intl.DateTimeFormat('ru-BY', { hour: '2-digit', minute: '2-digit', timeZone: minsk });
const visibleDate = new Intl.DateTimeFormat('ru-BY', { dateStyle: 'medium', timeStyle: 'short', timeZone: minsk });
const editDate = new Intl.DateTimeFormat('sv-SE', {
  dateStyle: 'short', timeStyle: 'short', timeZone: minsk, hourCycle: 'h23',
});

function localValue(value = new Date()) {
  return editDate.format(value).replace(' ', 'T');
}

function LessonTime({ lesson }: { lesson: Lesson }) {
  return <p><time dateTime={lesson.startsAt}>{visibleDate.formatRange(new Date(lesson.startsAt), new Date(lesson.endsAt))}</time>
    {' · категория '}{lesson.category}
    {lesson.instructor && <> · {lesson.instructor}</>}
    {lesson.vehicle && <> · {lesson.vehicle}</>}
  </p>;
}

function SlotEditor({ calendar, slot, busy, onClose, onSave }: {
  calendar: Calendar; slot?: Slot; busy: boolean; onClose: () => void;
  onSave: (details: SlotDraft) => void;
}) {
  const [kind, setKind] = useState<Kind>(slot?.kind ?? 'PRACTICE');
  const [category, setCategory] = useState(slot?.category ?? calendar.categories[0] ?? '');
  const [initialDay, initialTime] = slot ? localValue(new Date(slot.startsAt)).split('T') : ['', ''];
  const [startDay, setStartDay] = useState(initialDay);
  const [missingDay, setMissingDay] = useState(false);
  const duration = slot ? (Date.parse(slot.endsAt) - Date.parse(slot.startsAt)) / 60000 : 60;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!startDay) {
      setMissingDay(true);
      return;
    }
    const fields = new FormData(event.currentTarget);
    onSave({
      kind, category, startsAt: `${startDay}T${fields.get('startTime')}:00+03:00`,
      durationMinutes: Number(fields.get('duration')), capacity: Number(fields.get('capacity')),
      instructorId: fields.get('INSTRUCTOR'), vehicleId: fields.get('VEHICLE'),
    });
  }

  return <form className="application-form schedule-editor" onSubmit={submit}>
    <div className="schedule-fields">
      <div className="schedule-field"><label htmlFor="slot-kind">Тип занятия</label><select id="slot-kind" value={kind} onChange={event => setKind(event.target.value as Kind)} disabled={busy}>
        {Object.entries(kinds).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select></div>
      <div className="schedule-field"><label htmlFor="slot-category">Категория</label><select id="slot-category" required value={category} onChange={event => setCategory(event.target.value)} disabled={busy}>
        <option value="">Выберите категорию</option>
        {calendar.categories.map(code => <option key={code}>{code}</option>)}
      </select></div>
      {kind === 'PRACTICE' && (['INSTRUCTOR', 'VEHICLE'] as const).map(resourceKind =>
        <div className="schedule-field" key={resourceKind}>
          <label htmlFor={'slot-' + resourceKind}>{resourceKind === 'INSTRUCTOR' ? 'Инструктор' : 'Автомобиль'}</label>
          <select id={'slot-' + resourceKind} key={category} name={resourceKind} required disabled={busy}
            defaultValue={resourceKind === 'INSTRUCTOR' ? slot?.instructorId ?? '' : slot?.vehicleId ?? ''}>
            <option value="">Выберите из справочника</option>
            {calendar.resources.filter(resource => resource.kind === resourceKind && resource.category === category)
              .map(resource => <option key={resource.id} value={resource.id}>{resource.name}</option>)}
          </select>
        </div>)}
      <div className="schedule-timing">
        <DatePicker label="Дата" day={startDay} today={localValue().slice(0, 10)} disabled={busy}
          invalid={missingDay} onChange={date => { setStartDay(date); setMissingDay(false); }} />
        <label>Время (Минск)<input type="time" name="startTime" required disabled={busy} defaultValue={initialTime} /></label>
        <label>Минуты<input type="number" name="duration" min={15} max={480} required defaultValue={duration} disabled={busy} /></label>
        <label>Места<input type="number" name="capacity" min={1} max={100} required defaultValue={slot?.capacity ?? 1} disabled={busy} /></label>
      </div>
    </div>
    {missingDay && <p role="alert">Выберите дату занятия.</p>}
    <div className="admin-actions">
      <button className="button button-primary" type="submit" disabled={busy}>{slot ? 'Сохранить занятие' : 'Опубликовать занятие'}</button>
      <button className="button" type="button" disabled={busy} onClick={onClose}>{slot ? 'Назад к занятию' : 'Закрыть'}</button>
    </div>
  </form>;
}

export function ManagerSchedule(session: Session & { resourcesRevision: number }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<'day' | 'week'>(() => matchMedia('(max-width: 1000px)').matches ? 'day' : 'week');
  const [day, setDay] = useState(() => localValue().slice(0, 10));
  const [selectedId, setSelectedId] = useState<string>();
  const [editor, setEditor] = useState<Slot | 'new'>();
  const [cancel, setCancel] = useState<Slot>();
  const query = new URLSearchParams({ from: day + 'T00:00:00+03:00', to: shiftDay(day, mode === 'day' ? 1 : 7) + 'T00:00:00+03:00' });
  const calendar = useCabinetData<Calendar>(managerPath + '?' + query, session, session.resourcesRevision);
  const disabled = calendar.busy || calendar.pending;
  const today = localValue().slice(0, 10);
  const days = Array.from({ length: mode === "day" ? 1 : 7 }, (_, index) => shiftDay(day, index));
  const slot = calendar.data?.slots.find(slot => slot.id === selectedId);

  function move(day: string) {
    if (!day) return;
    setDay(day);
  }

  async function transition(slot: Slot, status: 'CANCELLED' | 'COMPLETED', reason?: string) {
    const changed = await calendar.change(managerPath + '/' + slot.id, 'PATCH',
      status === 'CANCELLED' ? 'Занятие отменено.' : 'Занятие завершено.',
      'Не удалось изменить статус. Проверьте актуальные данные занятия.', { version: slot.version, status, reason });
    if (changed) setCancel(undefined);
  }

  return <section className="admin-users" aria-labelledby="manager-schedule-title">
    <h1 id="manager-schedule-title">Календарь занятий</h1>
    <div className="admin-actions schedule-toolbar">
      <div className="segmented" role="group" aria-label="Масштаб календаря">
        <button type="button" aria-pressed={mode === 'week'} onClick={() => setMode('week')}>Неделя</button>
        <button type="button" aria-pressed={mode === 'day'} onClick={() => setMode('day')}>День</button>
      </div>
      <DatePicker label={mode === 'day' ? 'Дата' : 'Начало недели'} day={day} today={today} disabled={calendar.busy} onChange={move} />
      <button className="button" type="button" disabled={calendar.busy} onClick={() => move(shiftDay(day, mode === 'day' ? -1 : -7))}>{mode === 'day' ? 'Предыдущий день' : 'Предыдущая неделя'}</button>
      <button className="button" type="button" disabled={calendar.busy} onClick={() => move(shiftDay(day, mode === 'day' ? 1 : 7))}>{mode === 'day' ? 'Следующий день' : 'Следующая неделя'}</button>
      <button className="button" type="button" disabled={disabled} onClick={calendar.reload}>Обновить</button>
      <button className="button button-primary" type="button" disabled={disabled || !calendar.data}
        aria-haspopup="dialog" onClick={() => {
          calendar.clearNotice();
          setSelectedId(undefined);
          setCancel(undefined);
          setEditor('new');
          setDialogOpen(true);
        }}>Добавить занятие</button>
    </div>
    <p role="status">{calendar.notice}</p>
    {calendar.pending && <p role="status">Загружаем занятия…</p>}
    {calendar.loadError && <p role="alert">Не удалось загрузить календарь.</p>}
    {!calendar.pending && !calendar.loadError && <>
      {!calendar.data?.slots.length && <p>На выбранный период занятий нет.</p>}
      <div className="week-scroll" role="region" aria-label="Занятия по дням недели" tabIndex={0}>
        <div className="week-grid" data-mode={mode}>
          {days.map(date => {
            const from = Date.parse(date + 'T00:00:00+03:00');
            const to = Date.parse(shiftDay(date, 1) + 'T00:00:00+03:00');
            const slots = calendar.data?.slots.filter(slot => Date.parse(slot.startsAt) < to && Date.parse(slot.endsAt) > from) ?? [];
            return <section className="week-day" key={date}>
              <header className="week-day-heading">
                <h2><time dateTime={date} aria-current={date === today ? 'date' : undefined}>
                  <span>{columnWeekday.format(from)}{date === today && ' · сегодня'}</span>
                  <strong>{columnDate.format(from)}</strong>
                </time></h2>
                {slots.length > 0 && <span>{slots.length} {lessonLabels[lessonCount.select(slots.length)]}</span>}
              </header>
              {slots.map(slot => <button className="week-slot" type="button" key={slot.id} disabled={disabled}
                data-status={slot.status} aria-haspopup="dialog" onClick={() => {
                  calendar.clearNotice();
                  setSelectedId(slot.id);
                  setCancel(undefined);
                  setEditor(undefined);
                  setDialogOpen(true);
                }}>
                <time dateTime={slot.startsAt}>{shortTime.formatRange(new Date(slot.startsAt), new Date(slot.endsAt))}</time>
                <strong>{kinds[slot.kind]} · {slot.category}</strong>
                {slot.instructor && <span className="week-slot-resource" title={slot.instructor}>{slot.instructor}</span>}
                {slot.vehicle && <span className="week-slot-resource" title={slot.vehicle}>{slot.vehicle}</span>}
                <span className="week-slot-status">{slot.status === 'PUBLISHED'
                  ? slot.booked === slot.capacity ? 'Мест нет' : `Свободно ${slot.capacity - slot.booked} из ${slot.capacity}`
                  : statuses[slot.status]}</span>
              </button>)}
              {slots.length === 0 && <span className="week-empty">Нет занятий</span>}
            </section>;
          })}
        </div>
      </div>
    </>}
    <CabinetDialog open={dialogOpen} busy={calendar.busy} onClose={() => setDialogOpen(false)}
      title={editor === 'new' ? 'Новое занятие' : editor ? 'Редактирование занятия'
        : slot ? `${kinds[slot.kind]} · ${statuses[slot.status]}` : 'Занятие'}>
      {editor && calendar.data && <SlotEditor key={editor === 'new' ? 'new' : editor.id}
      calendar={calendar.data} slot={editor === 'new' ? undefined : editor} busy={disabled}
      onClose={() => {
        if (editor === 'new') setDialogOpen(false);
        else setEditor(undefined);
      }} onSave={async details => {
        const creating = editor === 'new';
        const changed = await calendar.change(creating ? managerPath : managerPath + '/' + editor.id,
          creating ? 'POST' : 'PUT', creating ? 'Занятие опубликовано.' : 'Занятие обновлено.',
          'Не удалось сохранить занятие. Проверьте время, доступность ресурсов и текущие записи.',
          creating ? details : { details, version: editor.version });
        if (changed) {
          const savedDay = details.startsAt.slice(0, 10);
          if (creating || savedDay < days[0] || savedDay > days[days.length - 1]) setDialogOpen(false);
          else setEditor(undefined);
          if (savedDay < days[0] || savedDay > days[days.length - 1]) move(savedDay);
        }
      }} />}
      {!editor && slot && <article className="schedule-detail" key={slot.id}>
        <LessonTime lesson={slot} />
        {slot.status === 'PUBLISHED' && <p>Записано {slot.booked} из {slot.capacity}</p>}
        {slot.cancelReason && <p>Причина отмены: {slot.cancelReason}</p>}
        {slot.status === 'PUBLISHED' && <div className="admin-actions">
          <button className="button" type="button" disabled={disabled || slot.booked > 0 || Date.parse(slot.startsAt) <= Date.now()}
            onClick={() => { setCancel(undefined); setEditor(slot); }}>Редактировать</button>
          <button className="button" type="button" disabled={disabled}
            onClick={() => { setEditor(undefined); setCancel(slot); }}>Отменить занятие</button>
          <button className="button" type="button" disabled={disabled || Date.parse(slot.endsAt) > Date.now()}
            onClick={() => void transition(slot, 'COMPLETED')}>Завершить занятие</button>
        </div>}
        {cancel?.id === slot.id && slot.status === 'PUBLISHED' && <form className="application-form" onSubmit={event => {
          event.preventDefault();
          void transition(cancel, 'CANCELLED', String(new FormData(event.currentTarget).get('reason')).trim());
        }}>
          <label>Причина отмены<input name="reason" maxLength={500} required disabled={disabled} /></label>
          <div className="admin-actions">
            <button className="button" type="submit" disabled={disabled}>Подтвердить отмену</button>
            <button className="button" type="button" disabled={disabled} onClick={() => setCancel(undefined)}>Закрыть форму</button>
          </div>
        </form>}
      </article>}
      <p className="schedule-dialog-notice" role="status">{calendar.notice}</p>
    </CabinetDialog>
  </section>;
}

export function StudentSchedule(session: Session) {
  const schedule = useCabinetData<StudentCalendar>(studentPath, session);
  const [recent, setRecent] = useState<string>();
  const [cancelling, setCancelling] = useState<Booking>();
  const [tab, setTab] = useState<'available' | 'bookings'>('available');
  const pendingRequests = useRef(new Map<string, string>());
  const disabled = schedule.pending || schedule.busy;

  async function book(slot: Slot) {
    const requestId = pendingRequests.current.get(slot.id) ?? crypto.randomUUID();
    pendingRequests.current.set(slot.id, requestId);
    if (await schedule.change(`${studentPath}/${slot.id}/bookings`, 'POST', 'Вы записаны на занятие: ' + visibleDate.format(new Date(slot.startsAt)) + '.',
      'Запись недоступна. Проверьте свободные места, пересечения и лимит минут.', { requestId })) {
      pendingRequests.current.delete(slot.id);
      setRecent(slot.id);
      setTab('bookings');
    }
  }

  async function cancelBooking(booking: Booking) {
    if (await schedule.change(`${studentPath}/bookings/${booking.id}`, 'DELETE', 'Запись отменена.',
      'Запись уже изменилась или занятие началось.')) {
      pendingRequests.current.delete(booking.slotId);
      setRecent(undefined);
      setCancelling(undefined);
    }
  }

  return <section className="admin-users" aria-labelledby="student-schedule-title">
    <h1 id="student-schedule-title">Моё расписание</h1>
    <div className="admin-actions"><button className="button" type="button" disabled={disabled} onClick={schedule.reload}>Обновить</button></div>
    <p role="status">{schedule.notice}</p>
    {schedule.pending && <p role="status">Загружаем занятия…</p>}
    {schedule.loadError && <p role="alert">Не удалось загрузить расписание.</p>}
    <CabinetDialog open={Boolean(cancelling)} title="Отмена записи"
      busy={schedule.busy} onClose={() => setCancelling(undefined)}>
      {cancelling && <div className="schedule-detail">
        <LessonTime lesson={cancelling} />
        {schedule.notice && <p role="status">{schedule.notice}</p>}
        <div className="admin-actions">
          <button className="button button-primary" type="button" disabled={disabled}
            onClick={() => void cancelBooking(cancelling)}>Подтвердить отмену</button>
          <button className="button" type="button" disabled={schedule.busy}
            onClick={() => setCancelling(undefined)}>Сохранить запись</button>
        </div>
      </div>}
    </CabinetDialog>
    {!schedule.loadError && schedule.data && (!schedule.data.category
      ? <p>Практические занятия появятся после зачисления.</p>
      : <>
        <div className="segmented" role="group" aria-label="Вид расписания">
          <button type="button" aria-pressed={tab === 'available'} onClick={() => setTab('available')}>Доступные</button>
          <button type="button" aria-pressed={tab === 'bookings'} onClick={() => setTab('bookings')}>Мои записи</button>
        </div>
        {tab === 'available' ? <>
        <h2>Доступные занятия</h2>
        {!schedule.data.available.length && <p>Свободных занятий пока нет.</p>}
        {schedule.data.available.map(slot => <article className="admin-edit" key={slot.id}>
          <LessonTime lesson={slot} />
          <p>Свободных мест: {slot.capacity - slot.booked}</p>
          <button className="button button-primary" type="button" disabled={disabled} onClick={() => void book(slot)}>Записаться</button>
        </article>)}
        </> : <>
        <h2>Мои записи</h2>
        {!schedule.data.bookings.length && <p>У вас пока нет записей.</p>}
        {schedule.data.bookings.map(booking => <article className="admin-edit student-booking" data-recent={booking.status === 'ACTIVE' && booking.slotId === recent || undefined} key={booking.id}>
          <LessonTime lesson={booking} />
          <p>{booking.slotId === recent && booking.status === 'ACTIVE' ? 'Новая запись · ' : ''}{statuses[booking.status]}</p>
          {booking.cancelReason && <p>Причина отмены: {booking.cancelReason}</p>}
          {booking.status === 'ACTIVE' && Date.parse(booking.startsAt) > Date.now() &&
            <button className="button" type="button" disabled={disabled} aria-haspopup="dialog" onClick={() => {
              schedule.clearNotice();
              setCancelling(booking);
            }}>Отменить запись</button>}
        </article>)}
        </>}
      </>)}
  </section>;
}
