import { useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock3 } from 'lucide-react';
import { Picker } from './Picker';

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
};

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (date: Date) => [String(date.getFullYear()).padStart(4, '0'), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
const monthName = new Intl.DateTimeFormat('es-EC', { month: 'long' });
const longDate = new Intl.DateTimeFormat('es-EC', { dateStyle: 'full' });

function Calendar({ value, onChange }: Pick<FieldProps, 'value' | 'onChange'>) {
  const today = new Date();
  const [cursor, setCursor] = useState(() => value ? new Date(value + 'T12:00:00') : today);
  const grid = useRef<HTMLDivElement>(null);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const start = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();

  function move(months: number, focus = false) {
    const day = Math.min(cursor.getDate(), new Date(year, month + months + 1, 0).getDate());
    setCursor(new Date(year, month + months, day));
    if (focus) focusDay();
  }
  function focusDay() {
    requestAnimationFrame(() => grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus());
  }

  return (
    <div className="km-calendar">
      <div className="km-month">
        <button type="button" aria-label="Mes anterior" onClick={() => move(-1)}><ChevronLeft size={16} /></button>
        <strong aria-live="polite">{monthName.format(cursor)} {year}</strong>
        <button type="button" aria-label="Mes siguiente" onClick={() => move(1)}><ChevronRight size={16} /></button>
      </div>
      <div className="km-days" ref={grid}>
        {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(day => <span key={day}>{day}</span>)}
        {Array.from({ length: days }, (_, i) => {
          const date = new Date(year, month, i + 1);
          const key = iso(date);
          const focused = i + 1 === cursor.getDate();
          return (
            <button key={i} type="button" aria-label={longDate.format(date)}
              style={i === 0 ? { gridColumnStart: start + 1 } : undefined}
              tabIndex={focused ? 0 : -1} data-initial={focused ? '' : undefined}
              aria-current={key === iso(today) ? 'date' : undefined} aria-pressed={key === value}
              onClick={() => onChange(key)}
              onKeyDown={e => {
                const shifts: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
                if (e.key in shifts) {
                  e.preventDefault();
                  setCursor(new Date(year, month, i + 1 + shifts[e.key]));
                  focusDay();
                } else if (e.key === 'PageUp' || e.key === 'PageDown') {
                  e.preventDefault();
                  move((e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1), true);
                }
              }}>{i + 1}</button>
          );
        })}
      </div>
      <div className="km-footer">
        <button type="button" aria-label="Año anterior" onClick={() => move(-12)}>‹ {year - 1}</button>
        <button type="button" onClick={() => onChange(iso(today))}>Hoy</button>
        <button type="button" aria-label="Año siguiente" onClick={() => move(12)}>{year + 1} ›</button>
      </div>
    </div>
  );
}

export function DatePicker({ label, value, onChange, required }: FieldProps) {
  return (
    <Picker label={label} icon={CalendarDays} width={294}
      text={value ? value.split('-').reverse().join('/') : 'dd/mm/aaaa'}
      clear={!required && value ? () => onChange('') : undefined}>
      {close => <Calendar value={value} onChange={date => { onChange(date); close(); }} />}
    </Picker>
  );
}

function TimePanel({ value, onChange }: Pick<FieldProps, 'value' | 'onChange'>) {
  const [parts, setParts] = useState(() => (value || '00:00').split(':'));
  function change(index: number, next: string) {
    setParts(prev => prev.map((part, i) => index === i ? next : part));
  }
  function confirm() {
    if (parts.every(Boolean)) onChange(parts.map(part => pad(Number(part))).join(':'));
  }

  return (
    <div className="km-time">
      <div className="km-dials">
        {['Horas', 'Minutos'].map((label, i) => {
          const limit = i ? 60 : 24;
          const step = (amount: number) => change(i, pad((Number(parts[i]) + amount + limit) % limit));
          return (
            <div key={label}>
              <span>{label}</span>
              <button type="button" aria-label={`Aumentar ${label.toLowerCase()}`} onClick={() => step(1)}><ChevronUp size={17} /></button>
              <input aria-label={label} inputMode="numeric" autoComplete="off" maxLength={2}
                data-initial={i === 0 ? '' : undefined} value={parts[i]}
                onFocus={e => e.currentTarget.select()}
                onClick={e => e.currentTarget.select()}
                onChange={e => {
                  const next = e.target.value;
                  if (/^\d{0,2}$/.test(next) && Number(next) < limit) change(i, next);
                }}
                onBlur={() => change(i, pad(Number(parts[i])))}
                onKeyDown={e => {
                  if (e.key === 'Enter') { e.preventDefault(); confirm(); }
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    step(e.key === 'ArrowUp' ? 1 : -1);
                  }
                }} />
              <button type="button" aria-label={`Disminuir ${label.toLowerCase()}`} onClick={() => step(-1)}><ChevronDown size={17} /></button>
            </div>
          );
        })}
      </div>
      <div className="km-footer">
        <span>Formato 24 h</span>
        <button type="button" className="km-apply" onClick={confirm}>Listo</button>
      </div>
    </div>
  );
}

export function TimePicker({ label, value, onChange }: FieldProps) {
  return (
    <Picker label={label} icon={Clock3} width={210} text={value || 'hh:mm'}>
      {close => <TimePanel value={value} onChange={time => { onChange(time); close(); }} />}
    </Picker>
  );
}
