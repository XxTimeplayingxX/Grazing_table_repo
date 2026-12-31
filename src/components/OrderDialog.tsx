import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export function OrderDialog({ title, busy, close, children }: {
  title: string; busy: boolean; close: () => void; children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    const inert = root?.inert ?? false;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    if (root) root.inert = true;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    return () => {
      if (root) root.inert = inert;
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[180] bg-black/45 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={e => { e.stopPropagation(); if (!busy && e.target === e.currentTarget) close(); }}
      onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); if (!busy) close(); } }}>
      <div role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={panel}
        className="max-h-full overflow-y-auto overscroll-contain w-full max-w-lg bg-[#FAF8F5] rounded-2xl shadow-xl text-[#231F1C] text-sm outline-none">
        <header className="sticky top-0 z-10 bg-white border-b border-[#EAE3D9] px-5 py-4 flex items-center justify-between">
          <h2 className="font-serif font-bold text-lg">{title}</h2>
          <button type="button" disabled={busy} onClick={close} aria-label="Cerrar" className="cursor-pointer p-1"><X size={18} /></button>
        </header>
        <div className="space-y-4 p-5">{children}</div>
      </div>
    </div>, document.body
  );
}

export const primary = 'rounded-lg bg-[#9C4A28] text-white font-semibold px-4 py-2.5 text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
