import { PaymentActions } from './PaymentActions';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Banknote, CreditCard, Plus } from 'lucide-react';
import { Dropdown } from './Picker';
import { PaymentStatus, DeliveryTime } from './OrderIndicators';
import { frontendApiClient } from '../services/apiClient';
import type { CatalogItem, Order } from '../types';

const money = (amount?: number | null) => amount == null ? '—' : '$' + Number(amount).toFixed(2);
const cents = (value?: number | null) => Math.round(Number(value ?? 0) * 100);
const timestamp = new Intl.DateTimeFormat('es-EC', {
  timeZone: 'America/Guayaquil', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function RollingMoney({ amount, ready }: { amount?: number | null; ready: boolean }) {
  const text = money(amount);
  return <>
    <span className="sr-only">{text}</span>
    <span aria-hidden className="inline-flex h-[1.5em] overflow-hidden align-top">
      {[...text].map((digit, index) => /[0-9]/.test(digit) ?
        <span key={index} className="flex flex-col motion-safe:transition-transform duration-700 ease-out"
          style={{ transform: `translateY(-${ready ? Number(digit) * 100 : 0}%)` }}>
          {[...'0123456789'].map(n => <span key={n} className="h-full shrink-0 leading-[1.5]">{n}</span>)}
        </span> : <span key={index}>{digit}</span>)}
    </span>
  </>;
}

type Props = { canManage?: boolean; order: Order; onSaved: () => Promise<void>; disabled: boolean };

export function PaymentDetail({ order, onSaved, disabled, canManage }: Props) {
  const metrics = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setReady(true);
        observer.disconnect();
      }
    });
    if (metrics.current) observer.observe(metrics.current);
    return () => observer.disconnect();
  }, []);
  const [selected, setSelected] = useState('');
  const [methods, setMethods] = useState<CatalogItem[]>([]);
  const [method, setMethod] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const summary = order.payment_summary;
  const total = Number(order.total_amount);
  const progress = summary?.amount_paid != null && total > 0
    ? Math.min(100, 100 * summary.amount_paid / total) : null;
  const items = order.order_items ?? [];
  const payments = order.order_payments ?? [];
  const unassigned = items[0]?.payment_summary?.unallocated_order_amount ?? 0;
  const item = items.find(i => i.order_item_id === selected);
  const limit = Math.min(cents(summary?.balance_due), cents(item?.payment_summary?.balance_due));
  const value = cents(Number(amount.replace(',', '.')));
  const valid = value > 0 && value <= limit && methods.some(m => m.catalog_item_id === method);

  useEffect(() => {
    if (!selected) return;
    form.current?.scrollIntoView({
      block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
    if (methods.length) return;
    let cancelled = false;
    frontendApiClient.getCatalogItems('fcdd2a7e-fb91-4b11-8dc3-10b9fae2a300').then(result => {
      if (cancelled) return;
      if (!result.success || !result.data.length) throw new Error('No hay métodos disponibles.');
      setMethods(result.data);
    }).catch(err => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [selected, methods.length]);

  function open(id: string) {
    setSelected(id);
    setAmount('');
    setMethod('');
    setError('');
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || !item || busy || disabled) return;
    setBusy(true);
    setError('');
    try {
      await frontendApiClient.recordItemPayment(order.order_id, item.order_item_id, method, value / 100);
      open('');
      await onSaved();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-4 text-xs text-[#524B43]">
    <div ref={metrics} className="grid grid-cols-3 gap-2">
      {['Total', 'Cobrado', 'Pendiente'].map((label, i) => (
        <div key={label} className="rounded-xl bg-[#FAF8F5] p-2.5 border border-[#EAE3D9]">
          {label}
          <strong className={`block mt-1 text-base tabular-nums wrap-anywhere ${['text-stone-900','text-green-700','text-orange-700'][i]}`}>
            <RollingMoney ready={ready} amount={[total, summary?.amount_paid, summary?.balance_due][i]} />
          </strong>
        </div>
      ))}
    </div>
    {progress != null && <div role="progressbar" aria-label="Progreso del cobro" aria-valuenow={progress}
      className="h-2 rounded-full overflow-hidden bg-[#EAE3D9]">
      <div className="h-full bg-emerald-600 motion-safe:transition-[width] duration-700 ease-out" style={{ width: (ready ? progress : 0) + '%' }} />
    </div>}

    <section className="border-t border-[#EAE3D9] pt-4 space-y-2">
      <h3 className="font-semibold text-sm text-stone-900">Detalles del pedido</h3>
      {items.map(line => {
        const id = line.order_item_id;
        const info = line.payment_summary;
        const payable = cents(info?.balance_due) > 0 && cents(summary?.balance_due) > 0;
        return <article key={id} className="rounded-xl border border-[#EAE3D9] p-3 space-y-2">
          <div className="flex justify-between gap-2 text-stone-900 font-semibold">
            <span className="wrap-anywhere">{line.product_name_snapshot}</span>
            <span>{money(line.subtotal)}</span>
          </div>
          <div>{line.quantity} uds. · <DeliveryTime value={line.delivery_at} /></div>
          <div className="flex flex-wrap justify-between gap-1 items-center">
            <span>Cobrado {money(info?.amount_paid)} · Pendiente {money(info?.balance_due)}</span>
            <PaymentStatus summary={info} />
          </div>
          {selected === id ? (
            <form ref={form} onSubmit={save} className="payment-form scroll-my-4 border-t border-[#EAE3D9] pt-3">
              <fieldset disabled={busy || disabled} className="space-y-3 min-w-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span>Método de pago</span>
                    <Dropdown label="Método de pago del cobro" value={method} onChange={setMethod}
                      options={methods.map(m => ({ value: m.catalog_item_id, label: m.name }))} />
                  </div>
                  <label>Importe · Máx. {money(limit / 100)}
                    <input inputMode="decimal" placeholder="$ 0.00" value={amount}
                      className="block mt-1 h-10 w-full rounded-xl border border-[#DDD5C7] px-3 focus:outline-[#9C4A28]"
                      onChange={e => {
                        if (/^[0-9]*([.,][0-9]{0,2})?$/.test(e.target.value)) setAmount(e.target.value);
                      }} />
                  </label>
                </div>
                {amount && !(value > 0 && value <= limit) &&
                  <p role="alert" className="text-red-700">Ingresa un valor mayor que cero y hasta {money(limit / 100)}.</p>}
                <div className="flex justify-end items-center gap-3">
                  <button type="button" className="cursor-pointer" onClick={() => open('')}>Cancelar</button>
                  <button disabled={!valid} className="rounded-lg px-3 py-2 bg-[#9C4A28] text-white disabled:opacity-50 cursor-pointer">
                    {busy ? 'Guardando…' : 'Confirmar cobro'}
                  </button>
                </div>
              </fieldset>
              {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
            </form>
          ) : <button type="button" disabled={!payable || busy || disabled} onClick={() => open(id)}
            className="flex w-full items-center justify-center gap-1 py-2 rounded-lg border border-[#DDD5C7] text-[#9C4A28] font-semibold cursor-pointer enabled:hover:bg-orange-50 disabled:opacity-40 disabled:cursor-not-allowed">
            <Plus size={13} /> Registrar cobro
          </button>}
        </article>;
      })}
      {Number(unassigned) > 0 && <div className="flex items-center gap-2 rounded-xl bg-orange-50 p-3 text-orange-900">
        <AlertCircle size={16} /><span><strong>{money(unassigned)} sin asignar</strong><br />Ya se incluye en el total cobrado.</span>
      </div>}
    </section>

    <section className="border-t border-[#EAE3D9] pt-4">
      <h3 className="font-semibold text-sm text-stone-900 mb-2">Historial de cobros</h3>
      {!order.order_payments ? <div className="h-12 bg-stone-100 rounded-lg motion-safe:animate-pulse" /> :
        !payments.length ? <p>Sin cobros registrados.</p> : <ol>
          {payments.map((payment, index) => {
            const remaining = cents(payment.amount) - payment.allocations.reduce((sum, a) => sum + cents(a.amount), 0);
            const Icon = payment.payment_method.code === 'EFECTIVO' ? Banknote : CreditCard;
            const voided = !!payment.voided_at;
            return <li data-voided={voided} key={payment.payment_id} style={{ animationDelay: `${Math.min(index, 6) * 90}ms` }}
              className="payment-entry relative pl-7 py-2 before:absolute before:left-2 before:top-6 before:bottom-[-8px] before:border-l before:border-[#DDD5C7] last:before:hidden">
              <Icon size={17} className={`absolute left-0 top-2 ${remaining > 0 ? 'text-stone-500' : 'text-green-700'}`} />
              <div className="flex justify-between gap-2 font-semibold">
                <span>{payment.payment_method.name}</span>
                <span className="ml-auto text-green-700">{voided ? <s>{money(payment.amount)}</s> : '+' + money(payment.amount)}</span>
                {canManage && !voided && <PaymentActions order={order} payment={payment} saved={onSaved} disabled={busy || disabled} />}

              </div>
              <time dateTime={payment.paid_at} className="text-[#74685F]">
                {payment.paid_at ? timestamp.format(new Date(payment.paid_at)) : 'Hora no disponible'}
              </time>
              {voided && <div className="font-semibold">{payment.void_reason === 'Corrección de cobro' ? 'Anulado por corrección' : 'Anulado'}</div>}
              {payment.allocations.map(a => <div key={a.order_item_id}>
                {a.order_items?.product_name_snapshot ?? items.find(i => i.order_item_id === a.order_item_id)?.product_name_snapshot ?? 'Producto anterior'} · {money(a.amount)}
              </div>)}
              {!voided && remaining > 0 && <p className="text-orange-800">Sin distribuir · {money(remaining / 100)}</p>}
            </li>;
          })}
        </ol>}
    </section>
  </div>;
}
