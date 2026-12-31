import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Bell, Check, CircleAlert, X } from 'lucide-react';

const variants = {
  success: { Icon: Check, title: 'Cambios guardados', color: '#397053', background: '#E9F3EB' },
  error: { Icon: CircleAlert, title: 'No se pudo guardar', color: '#A5372B', background: '#FCECE7' },
  warning: { Icon: CircleAlert, title: 'Registro por confirmar', color: '#915214', background: '#F9EAD0' },
  info: { Icon: Bell, title: 'Pedidos', color: '#9C4A28', background: '#FAEDE1' },
};

type Kind = keyof typeof variants;
type Notice = { id: number; message: string; kind: Kind };
const ToastContext = createContext<(message: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

function Toast({ notice, dismiss }: { notice: Notice; dismiss: (id: number) => void }) {
  const { Icon, title, color, background } = variants[notice.kind];
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timeout = window.setTimeout(() => dismiss(notice.id), notice.kind === 'error' ? 7000 : 4500);
    return () => window.clearTimeout(timeout);
  }, [notice, dismiss, paused]);

  return (
    <div role={notice.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      className="app-toast pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#E4D9CB] bg-[#FFFCF7] p-4 shadow-[0_8px_28px_#4525101a]">
      <span style={{ color, background }} className="grid size-9 shrink-0 place-items-center rounded-full">
        <Icon size={19} strokeWidth={2.3} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-serif text-base font-bold leading-5 text-[#231F1C]">{title}</p>
        <p className="mt-1 text-xs leading-5 text-[#605449] [overflow-wrap:anywhere]">{notice.message}</p>
      </div>
      <button type="button" aria-label="Cerrar aviso" onClick={() => dismiss(notice.id)}
        className="rounded-lg p-1 text-[#7A7269] hover:bg-[#F2EDE4] hover:text-[#9C4A28] cursor-pointer">
        <X size={16} />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const counter = useRef(0);
  const dismiss = useCallback((id: number) => setNotices(items => items.filter(n => n.id !== id)), []);
  const show = useCallback((message: string, kind: Kind = 'success') => {
    const notice = { id: ++counter.current, message, kind };
    setNotices(items => [notice, ...items.filter(n => n.message !== message)].slice(0, 3));
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 top-4 z-[200] grid gap-2 sm:left-auto sm:right-6 sm:top-20 sm:w-96">
        {notices.map(n => <Toast key={n.id} notice={n} dismiss={dismiss} />)}
      </div>
    </ToastContext.Provider>
  );
}
