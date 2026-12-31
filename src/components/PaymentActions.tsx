import { useEffect, useRef, useState } from 'react';
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import type { CatalogItem, Order, OrderPayment } from '../types';
import { frontendApiClient as api } from '../services/apiClient';
import { Dropdown } from './Picker';
import { OrderDialog, primary } from './OrderDialog';

type Props = { order: Order; payment: OrderPayment; disabled: boolean; saved: () => Promise<void> };
const cents = (amount: number) => Math.round(amount * 100);

export function PaymentActions(props: Props) {
  const [menu, setMenu] = useState(false);
  const [mode, setMode] = useState<'edit' | 'void'>();
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    function outside(e: Event) {
      if (!container.current?.contains(e.target as Node)) setMenu(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [menu]);
  return <div ref={container} className="relative" onKeyDown={e => {
    if (menu && e.key === 'Escape') { e.stopPropagation(); setMenu(false); }
  }}>
    <button aria-label="Opciones de cobro" aria-expanded={menu} disabled={props.disabled}
      className="payment-options rounded-lg p-1 hover:bg-stone-100 cursor-pointer"
      onClick={() => setMenu(!menu)}><Ellipsis size={18} /></button>
    {menu && <div className="absolute right-0 bottom-full z-20 bg-white rounded-xl border border-[#DDD5C7] shadow-lg p-1 text-xs">
      <button className="flex gap-2 p-2 w-full rounded-lg hover:bg-stone-100 cursor-pointer" onClick={() => { setMenu(false); setMode('edit'); }}><Pencil size={14} /> Editar</button>
      <button className="flex gap-2 p-2 w-full rounded-lg text-red-700 hover:bg-red-50 cursor-pointer" onClick={() => { setMenu(false); setMode('void'); }}><Trash2 size={14} /> Eliminar</button>
    </div>}
    {mode && <PaymentDialog {...props} edit={mode === 'edit'} close={() => setMode(undefined)} />}
  </div>;
}

function PaymentDialog({ order, payment, saved, disabled, edit, close }: Props & { edit: boolean; close: () => void }) {
  const [methods, setMethods] = useState<CatalogItem[]>([]);
  const [itemId, setItemId] = useState(payment.allocations.length === 1 ? payment.allocations[0].order_item_id : '');
  const [methodId, setMethodId] = useState(payment.payment_method_id);
  const [amount, setAmount] = useState(Number(payment.amount).toFixed(2));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const items = order.order_items ?? [];
  const item = items.find(i => i.order_item_id === itemId);
  const previous = payment.allocations.find(a => a.order_item_id === itemId);
  const limit = Math.min(
    cents(order.payment_summary?.balance_due ?? 0) + cents(payment.amount),
    cents(item?.payment_summary?.balance_due ?? 0) + cents(previous?.amount ?? 0)
  );
  const value = cents(Number(amount.replace(',', '.')));
  const valid = !edit || (item && methods.some(m => m.catalog_item_id === methodId) && value > 0 && value <= limit);
  useEffect(() => {
    if (!edit) return;
    let closed = false;
    api.getCatalogItems('fcdd2a7e-fb91-4b11-8dc3-10b9fae2a300').then(res => {
      if (!res.success || !res.data.length) throw new Error('No hay métodos de pago disponibles.');
      if (!closed) setMethods(res.data);
    }).catch(e => { if (!closed) setError(e.message); });
    return () => { closed = true; };
  }, [edit]);

  async function confirm() {
    if (!valid || busy || disabled) return;
    setBusy(true);
    setError('');
    try {
      await api.revisePayment(order.order_id, payment.payment_id, edit ? { itemId, methodId, amount: value / 100 } : null);
      await saved();
      close();
    } catch (e: any) {
      setError(e.message);
    } finally { setBusy(false); }
  }

  return <OrderDialog title={edit ? 'Editar cobro' : 'Eliminar cobro'} busy={busy} close={close}>
    {edit ? <>
      <div>Oferta
        <Dropdown label="Oferta del cobro" value={itemId} onChange={setItemId} options={items.map((line, index) => ({
          value: line.order_item_id, label: `${index + 1}. ${line.product_name_snapshot}`,
        }))} />
      </div>
      {payment.allocations.length > 1 && <p className="text-orange-800">El importe completo pasará a la oferta elegida.</p>}
      <div>Método de pago
        <Dropdown label="Método de pago" value={methodId} onChange={setMethodId}
          options={methods.map(m => ({ value: m.catalog_item_id, label: m.name }))} />
      </div>
      <label className="block">Importe recibido
        <input value={amount} inputMode="decimal" className="mt-1 p-2 w-full bg-white border border-[#DDD5C7] rounded-xl"
          onChange={e => { if (/^[0-9]*([.,][0-9]{0,2})?$/.test(e.target.value)) setAmount(e.target.value); }} />
      </label>
      {item && !(value > 0 && value <= limit) && <p className="text-red-700">El importe debe ser positivo y no superar ${(limit / 100).toFixed(2)}.</p>}
    </> : <p>¿Eliminar el cobro de <strong>${Number(payment.amount).toFixed(2)}</strong> por {payment.payment_method.name}? Se descontará del total cobrado y quedará marcado como anulado en el historial.</p>}
    {error && <p role="alert" className="text-red-700 text-xs">{error}</p>}
    <div className="flex justify-end gap-4 items-center">
      <button className="cursor-pointer text-xs" disabled={busy} onClick={close}>Cancelar</button>
      <button className={primary} disabled={busy || disabled || !valid} onClick={confirm}>
        {edit ? 'Guardar cambios' : 'Eliminar cobro'}
      </button>
    </div>
  </OrderDialog>;
}
