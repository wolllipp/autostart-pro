import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export function CabinetDialog({ open, title, busy, onClose, children, className, dismissOnBackdrop }: {
  open: boolean; title: string; busy?: boolean; onClose: () => void; children: ReactNode; className?: string; dismissOnBackdrop?: boolean;
}) {
  const titleId = useId();
  const nativeDialog = useRef<HTMLDialogElement>(null);
  const pointerOnBackdrop = useRef(false);

  useEffect(() => {
    const dialog = nativeDialog.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    else if (!open && dialog?.open) dialog.close();
  }, [open]);

  return <dialog ref={nativeDialog} className={className ? 'schedule-dialog ' + className : 'schedule-dialog'}
    aria-labelledby={titleId} onCancel={event => {
      event.preventDefault();
      if (!busy) onClose();
    }} onPointerDown={event => {
      const bounds = event.currentTarget.getBoundingClientRect();
      pointerOnBackdrop.current = event.target === event.currentTarget &&
        (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom);
    }} onClick={event => {
      if (dismissOnBackdrop && !busy && pointerOnBackdrop.current && event.target === event.currentTarget) onClose();
      pointerOnBackdrop.current = false;
    }}>
    <header className="schedule-dialog-header">
      <h2 id={titleId}>{title}</h2>
      <button className="button schedule-dialog-close" type="button" aria-label="Закрыть окно"
        disabled={busy} onClick={onClose}>×</button>
    </header>
    {children}
  </dialog>;
}

export function shiftDay(day: string, days: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const pickerMonth = new Intl.DateTimeFormat('ru-BY', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const pickerDay = new Intl.DateTimeFormat('ru-BY', { dateStyle: 'full', timeZone: 'UTC' });
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function DatePicker({ label, day, today, disabled, invalid, min, max, onChange }: {
  label: string; day: string; today: string; disabled?: boolean; invalid?: boolean; min?: string; max?: string; onChange: (day: string) => void;
}) {
  const id = useId();
  const defaultMonth = (day || today).slice(0, 7);
  const [month, setMonth] = useState(defaultMonth);
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const firstDay = new Date(month + '-01T00:00:00Z');
  const firstColumn = (firstDay.getUTCDay() + 6) % 7;
  const nextMonth = new Date(firstDay);
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const lastDay = new Date(nextMonth.getTime() - 86400000).getUTCDate();

  function browse(offset: number) {
    const target = new Date(firstDay);
    target.setUTCMonth(target.getUTCMonth() + offset);
    setMonth(target.toISOString().slice(0, 7));
  }

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !picker.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  return <div className="week-date" ref={picker} onKeyDown={event => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
    trigger.current?.focus();
  }}>
    <div className="week-date-control">
      <span id={id + "-label"}>{label}</span>
      <button className="button week-date-trigger" type="button" disabled={disabled}
        ref={trigger} aria-controls={id + "-picker"} aria-expanded={open} aria-invalid={invalid}
        aria-labelledby={id + "-label " + id + "-value"}
        onClick={() => {
          if (!open) setMonth(defaultMonth);
          setOpen(!open);
        }}>
        <span id={id + "-value"}>{day ? <time dateTime={day}>{day.split('-').reverse().join('.')}</time> : 'Выбрать'}</span>
        <span className="week-date-icon" aria-hidden="true" />
      </button>
    </div>
    <div className="week-date-picker" id={id + "-picker"} hidden={!open}
      role="group" aria-labelledby={id + "-label"}>
      <div className="week-date-month">
        <button className="button" type="button" aria-label="Предыдущий месяц" onClick={() => browse(-1)}>‹</button>
        <strong aria-live="polite">{pickerMonth.format(firstDay)}</strong>
        <button className="button" type="button" aria-label="Следующий месяц" onClick={() => browse(1)}>›</button>
      </div>
      <div className="week-date-days">
        {weekdays.map(label => <span key={label} aria-hidden="true">{label}</span>)}
        {Array.from({ length: lastDay }, (_, index) => {
          const date = shiftDay(month + '-01', index);
          return <button className="week-date-day" type="button" key={date}
            style={index === 0 ? { gridColumnStart: firstColumn + 1 } : undefined}
            aria-label={pickerDay.format(new Date(date + 'T00:00:00Z'))}
            disabled={disabled || (min !== undefined && date < min) || (max !== undefined && date > max)}
            aria-pressed={date === day} aria-current={date === today ? 'date' : undefined}
            onClick={() => {
              setOpen(false);
              trigger.current?.focus();
              onChange(date);
            }}>{index + 1}</button>;
        })}
      </div>
    </div>
  </div>;
}
