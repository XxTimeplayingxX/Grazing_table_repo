import { useEffect, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { Offer, Order, OrderItem } from '../types';
import { frontendApiClient as api } from '../services/apiClient';
import { Dropdown } from './Picker';
import { OrderDialog, primary } from './OrderDialog';

type Line = Pick<OrderItem, 'offer_id' | 'product_name_snapshot' | 'quantity' | 'unit_price' | 'delivery_at' | 'notes'> &
  Partial<Pick<OrderItem, 'order_item_id' | 'discount_reason' | 'status_id' | 'payment_summary'>>;

const cents = (amount: number) => Math.round(Number(amount) * 100);
const subtotal = (line: Line) => cents(line.unit_price) * line.quantity;

export function EditOrder({ orderId, onClose, onSaved }: {
  orderId: string; onClose: () => void; onSaved: () => void;
}) {
  const [order, setOrder] = useState<Order>();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [warning, setWarning] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let closed = false;
    Promise.all([api.getOrder(orderId), api.getOffers({ is_active: true })]).then(([res, catalog]) => {
      if (closed) return;
      if (!res.success || !catalog.success || !res.data?.order_items?.length || !res.data.updated_at)
        throw new Error('No se pudo cargar el pedido completo.');
      setOrder(res.data);
      setLines(res.data.order_items);
      setOffers(catalog.data);
    }).catch(e => { if (!closed) setError(e.message); });
    return () => { closed = true; };
  }, [orderId]);

  const available = offers.filter(o => !lines.some(line => line.offer_id === o.offer_id));
  const total = lines.reduce((sum, line) => sum + subtotal(line), 0);
  const paid = cents(order?.payment_summary?.amount_paid ?? 0);
  function add(id: string) {
    const original = order?.order_items?.find(line => line.offer_id === id);
    const offer = available.find(o => o.offer_id === id);
    if (!offer) return;
    setLines([...lines, original ?? {
      offer_id: id, product_name_snapshot: offer.product_name, quantity: 1,
      unit_price: offer.unit_price, delivery_at: offer.delivery_at, notes: null,
    }]);
  }

  function change(line: Line, quantity: number) {
    const allocated = cents(line.payment_summary?.amount_paid ?? 0);
    if (allocated > 0 && (!quantity || cents(line.unit_price) * quantity < allocated)) {
      setWarning(line.product_name_snapshot);
      return;
    }
    setLines(quantity ? lines.map(l => l === line ? { ...line, quantity } : l) : lines.filter(l => l !== line));
  }

  async function save() {
    if (!order?.customer_id || !order.payment_method_id || busy || !lines.length || total < paid) return;
    setBusy(true);
    setError('');
    try {
      await api.createOrder({
        order_id: orderId, expected_updated_at: order.updated_at, customer_id: order.customer_id,
        payment_method_id: order.payment_method_id, notes: order.notes,
        change_reason: 'Edición de productos y cantidades desde Pedidos',
        items: lines.map(({ order_item_id, offer_id, quantity, unit_price, delivery_at, notes, discount_reason, status_id }) =>
          ({ order_item_id, offer_id, quantity, unit_price, delivery_at, notes, discount_reason, status_id })),
      });
      onSaved();
    } catch (e: any) {
      if (e.message?.includes('cobros asignados')) setWarning('Este producto');
      else setError(e.message);
    } finally { setBusy(false); }
  }

  if (warning) return <OrderDialog title="Producto con cobros" busy={false} close={() => setWarning('')}>
    <p><strong>{warning}</strong> tiene cobros vigentes. Para quitarlo o reducir su importe por debajo de lo cobrado, primero elimina o corrige el cobro en el historial.</p>
    <button className={primary} onClick={() => setWarning('')}>Volver al pedido</button>
  </OrderDialog>;

  return <OrderDialog title={`Editar pedido ${order?.order_code ?? ''}`} close={onClose} busy={busy}>
    {!order && !error && <div className="h-36 bg-stone-200 rounded-xl motion-safe:animate-pulse" />}
    {order && <fieldset disabled={busy} className="space-y-3 min-w-0">
      {lines.map(line => (
        <div key={line.order_item_id ?? line.offer_id} className="space-y-3 border border-[#EAE3D9] p-3 rounded-xl bg-white">
          <div className="flex gap-3 justify-between font-semibold">
            <span>{line.product_name_snapshot}</span><span>${(subtotal(line) / 100).toFixed(2)}</span>
          </div>
          <div className="flex gap-3 items-center text-xs">
            <button aria-label="Restar unidad" className="p-2 border border-stone-200 rounded-lg cursor-pointer" disabled={line.quantity === 1} onClick={() => change(line, line.quantity - 1)}><Minus size={14} /></button>
            <strong>{line.quantity}</strong>
            <button aria-label="Sumar unidad" className="p-2 border border-stone-200 rounded-lg cursor-pointer" onClick={() => change(line, line.quantity + 1)}><Plus size={14} /></button>
            <span>× ${Number(line.unit_price).toFixed(2)}</span>
            <button className="ml-auto text-red-700 flex gap-1 cursor-pointer" onClick={() => change(line, 0)}><Trash2 size={15} /> Quitar</button>
          </div>
        </div>
      ))}
      {available.length > 0 && <div className="space-y-1 text-xs"><span>Agregar oferta</span>
        <Dropdown label="Agregar oferta" value="" onChange={add}
          options={available.map(o => ({ value: o.offer_id, label: o.product_name + ' · $' + Number(o.unit_price).toFixed(2) }))} />
      </div>}
      <div className="flex justify-between font-semibold"><span>Total del pedido</span><span>${(total / 100).toFixed(2)}</span></div>
      {!lines.length && <p className="text-xs">El pedido debe conservar al menos un producto.</p>}
      {total < paid && <p role="alert" className="text-xs text-red-700">El total no puede ser menor que lo cobrado. Revisa el historial de cobros.</p>}
      <div className="flex items-center justify-end gap-4">
        <button className="text-xs cursor-pointer" onClick={onClose}>Cancelar</button>
        <button className={primary} disabled={!lines.length || total < paid} onClick={save}>Guardar cambios</button>
      </div>
    </fieldset>}
    {error && <p role="alert" className="text-red-700 text-xs">{error}</p>}
  </OrderDialog>;
}
