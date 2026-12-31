import { Dropdown } from './Picker';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft } from 'lucide-react';

const sizes = [10, 20, 50, 100];

export function usePagination<T>(rows: T[], filterKey: string) {
  const [size, setSize] = useState(50);
  const [current, setCurrent] = useState(1);
  const startRef = useRef<HTMLDivElement>(null);
  const total = rows.length;
  const last = Math.max(1, Math.ceil(total / size));
  const page = Math.min(current, last);
  const offset = (page - 1) * size;

  useEffect(() => setCurrent(1), [filterKey]);
  useEffect(() => setCurrent(previous => Math.min(previous, last)), [last]);

  function goTo(next: number) {
    setCurrent(next);
    const start = startRef.current;
    if (start && start.getBoundingClientRect().top < 0) {
      start.scrollIntoView({ block: 'start' });
    }
  }

  return {
    startRef,
    rows: rows.slice(offset, offset + size),
    controls: { page, last, size, total, offset, goTo, resize: (value: number) => {
      setSize(value);
      goTo(1);
    } },
  };
}

type Props = ReturnType<typeof usePagination>['controls'];

export function Pagination({ page, last, size, total, offset, goTo, resize }: Props) {
  if (!total) return null;
  const button = 'inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 font-semibold transition-colors';
  const normal = button + ' cursor-pointer hover:bg-[#F2EDE4] hover:text-[#9C4A28] disabled:opacity-35 disabled:cursor-default disabled:hover:bg-transparent';
  const number = (n: number) => (
    <button type="button" aria-label={`Página ${n}`} aria-current={n === page ? 'page' : undefined}
      className={n === page ? button + ' bg-[#9C4A28] text-white' : normal}
      onClick={() => goTo(n)}>{n}</button>
  );

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-2 rounded-xl border border-[#EAE3D9] bg-[#FAF8F5] px-3 py-2.5 text-xs text-[#524B43] tabular-nums">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <span aria-live="polite"><strong>{offset + 1}–{Math.min(offset + size, total)}</strong> de {total}</span>
        <div className="flex items-center gap-2">
          <Dropdown label="Registros por página" value={size} onChange={resize}
            options={sizes.map(n => ({ value: n, label: String(n) }))} />
          por página
        </div>
      </div>
      <div className="flex items-center gap-0.5">
        <button type="button" aria-label="Primera página" className={normal} disabled={page === 1} onClick={() => goTo(1)}><ChevronsLeft size={15} /></button>
        <button type="button" aria-label="Página anterior" className={normal} disabled={page === 1} onClick={() => goTo(page - 1)}><ChevronLeft size={15} /></button>
        {number(page)}
        {page < last && number(page + 1)}
        {page + 2 < last && <span aria-hidden="true" className="px-1">…</span>}
        {page + 1 < last && number(last)}
        <button type="button" aria-label="Página siguiente" className={normal} disabled={page === last} onClick={() => goTo(page + 1)}><ChevronRight size={15} /></button>
      </div>
    </nav>
  );
}
