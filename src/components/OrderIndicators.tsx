import { Clock } from 'lucide-react';
import type { PaymentSummary } from '../types';

const colors = {
  PAGADO: 'bg-green-100 text-green-800',
  PARCIAL: 'bg-orange-100 text-orange-800',
  PENDIENTE: 'bg-red-50 text-red-800',
  SIN_ASIGNAR: 'bg-amber-100 text-amber-900',
  SIN_VERIFICAR: 'bg-stone-100 text-stone-600',
};

export function PaymentStatus({ summary }: { summary?: PaymentSummary }) {
  const status = summary?.payment_status ?? 'SIN_VERIFICAR';
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold ${colors[status]}`}>
    {status.replaceAll('_', ' ')}
  </span>;
}

const zone = 'America/Guayaquil';
export function DeliveryTime({ value }: { value?: string | null }) {
  if (!value) return null;
  const date = new Date(value);
  return <time dateTime={value} title={date.toLocaleDateString('es-EC', { timeZone: zone })}
    className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] text-[#74685F]">
    <Clock size={12} />{date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: zone }).toLowerCase()}
  </time>;
}

export function Note({ text }: { text?: string | null }) {
  return text?.trim() ? <span className="inline-block bg-orange-50 text-orange-800 rounded-md px-2 py-1 wrap-anywhere">{text}</span> : null;
}
