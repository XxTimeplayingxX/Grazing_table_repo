import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X, type LucideIcon } from 'lucide-react';
import './Picker.css';

type PickerProps = {
  label: string;
  text: string;
  icon?: LucideIcon;
  clear?: () => void;
  disabled?: boolean;
  width?: number;
  children: (close: () => void) => ReactNode;
};

export function Picker({ label, text, icon: Icon, clear, disabled, width, children }: PickerProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    const anchor = trigger.current;
    const panel = popup.current;
    if (!open || !anchor || !panel) return;

    const viewport = window.visualViewport;
    function position() {
      if (!anchor || !panel) return;
      const rect = anchor.getBoundingClientRect();
      const screenWidth = document.documentElement.clientWidth;
      const top = viewport?.offsetTop ?? 0;
      const available = viewport?.height ?? window.innerHeight;
      const screenHeight = top + available;
      const above = rect.top - top - 14;
      const below = screenHeight - rect.bottom - 14;
      const w = Math.min(width ?? Math.max(rect.width, 104), screenWidth - 16);
      panel.style.width = w + 'px';
      const height = Math.min(panel.firstElementChild!.scrollHeight + 12, width ? 380 : 280, available - 16);
      const y = below >= height || below >= above ? rect.bottom + 6 : rect.top - height - 6;
      panel.style.left = Math.max(8, Math.min(rect.left, screenWidth - w - 8)) + 'px';
      panel.style.top = Math.max(top + 8, Math.min(y, screenHeight - height - 8)) + 'px';
      panel.style.maxHeight = height + 'px';
    }

    const outside = (event: Event) => {
      const target = event.target as Node;
      if (!panel.contains(target) && !anchor.contains(target)) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
      } else if (event.key === 'Tab' && panel.contains(event.target as Node)) {
        const stops = panel.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), input');
        if (event.target === stops[event.shiftKey ? 0 : stops.length - 1]) close();
      }
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(anchor);
    observer.observe(panel.firstElementChild!);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside, true);
    document.addEventListener('keydown', key, true);
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    const initial = panel.querySelector<HTMLElement>('[data-initial]') ?? panel.querySelector('button');
    initial?.focus({ preventScroll: true });
    if (initial && panel.scrollHeight > panel.clientHeight) initial.scrollIntoView({ block: 'nearest' });
    return () => {
      observer.disconnect();
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside, true);
      document.removeEventListener('keydown', key, true);
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [open, width]);

  return (
    <div className="km-field">
      <button ref={trigger} type="button" className="km-trigger" disabled={disabled}
        aria-label={`${label}: ${text}`} aria-haspopup={Icon ? 'dialog' : 'listbox'}
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
          }
        }}>
        {Icon && <Icon size={15} />}
        <span>{text}</span>
        {!Icon && <ChevronDown size={14} />}
      </button>
      {clear && <button type="button" className="km-clear" aria-label={`Limpiar ${label}`} onClick={clear}><X size={13} /></button>}
      {open && createPortal(
        <div id={id} ref={popup} className="km-popup" role={Icon ? 'dialog' : 'listbox'}
          aria-label={label} onClick={e => e.stopPropagation()}>
          {children(close)}
        </div>, document.body
      )}
    </div>
  );
}

type SelectProps<T extends string | number> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

export function Dropdown<T extends string | number>({ label, value, options, onChange }: SelectProps<T>) {
  const selected = options.find(o => o.value === value);
  const search = useRef({ term: '', time: 0 });
  return (
    <Picker label={label} text={selected?.label ?? 'Seleccionar'} disabled={!options.length}>
      {close => (
        <div className="km-options" role="presentation">
          {options.map((option, i) => (
            <button key={option.value} type="button" role="option"
              aria-selected={option === selected} data-initial={option === selected ? '' : undefined}
              tabIndex={option === (selected ?? options[0]) ? 0 : -1}
              onClick={() => { onChange(option.value); close(); }}
              onKeyDown={e => {
                const count = options.length;
                let next = i;
                if (e.key === 'ArrowDown') next = (i + 1) % count;
                else if (e.key === 'ArrowUp') next = (i + count - 1) % count;
                else if (e.key === 'Home') next = 0;
                else if (e.key === 'End') next = count - 1;
                else if (e.key === 'Tab') { close(); return; }
                else if (e.key.length === 1 && e.key !== ' ') {
                  const term = (e.timeStamp - search.current.time < 650 ? search.current.term : '') + e.key.toLowerCase();
                  search.current = { term, time: e.timeStamp };
                  next = options.findIndex(o => o.label.toLowerCase().startsWith(term));
                } else return;
                e.preventDefault();
                const buttons = e.currentTarget.parentElement?.children;
                (buttons?.[next] as HTMLElement | undefined)?.focus();
              }}>
              <span>{option.label}</span>
              {option === selected && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </Picker>
  );
}
