import { useState } from 'react';
import { Banknote, CreditCard } from 'lucide-react';
import { Dropdown } from './Picker';
import { frontendApiClient } from '../services/apiClient';
import { getOrderPaymentMethodName, type CatalogItem, type Order } from '../types';

const money = (amount?: number | null) => amount == null ? '—' : '$' + Number(amount).toFixed(2);

export function PaymentDetail({ order, onSaved }: { order: Order; onSaved: () => Promise<void> }) {
  const [methods, setMethods] = useState<CatalogItem[]>([]);
  const [method, setMethod] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const summary = order.payment_summary;
  const balance = Number(summary?.balance_due ?? 0);
  const value = Number(amount.replace(',', '.'));

  async function open() {
    setBusy(true);
    setError('');
    try {
      const result = await frontendApiClient.getCatalogItems('fcdd2a7e-fb91-4b11-8dc3-10b9fae2a300');
      if (!result.success || !result.data.length) throw new Error('No hay métodos disponibles.');
      setMethods(result.data);
      setMethod(result.data.find(m => m.catalog_item_id === order.payment_method_id)?.catalog_item_id ?? result.data[0].catalog_item_id);
      setAmount(balance.toFixed(2));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (busy || !method || !(value > 0 && value <= balance)) return;
    setBusy(true);
    setError('');
    try {
      await frontendApiClient.recordPayment(order.order_id, method, value);
      setMethods([]);
      await onSaved();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-3 text-xs text-[#524B43]">
    <div className="flex justify-between font-bold text-base"><span>Total</span>{money(order.total_amount)}</div>
    <div className="flex justify-between"><span>Método previsto</span>{getOrderPaymentMethodName(order)}</div>
    {order.order_payments?.map(payment => {
      const Icon = payment.payment_method.code === 'EFECTIVO' ? Banknote : CreditCard;
      return <div key={payment.payment_id} className="flex items-center gap-2">
        <Icon size={15} />{payment.payment_method.name}<strong className="ml-auto">{money(payment.amount)}</strong>
      </div>;
    })}
    {summary && <div className="rounded-xl bg-[#FAF8F5] p-3 flex flex-wrap justify-between gap-2">
      <span>Cobrado {money(summary.amount_paid)}</span><span>Saldo {money(summary.balance_due)}</span>
      <strong>{summary.payment_status.replaceAll('_', ' ')}</strong>
    </div>}
    {balance > 0 && (methods.length ? <div className="space-y-2">
      <Dropdown label="Método cobrado" value={method} onChange={setMethod}
        options={methods.map(m => ({ value: m.catalog_item_id, label: m.name }))} />
      <label className="block">Importe recibido ($)
        <input className="w-full border border-[#DDD5C7] rounded-lg p-2 mt-1" inputMode="decimal" value={amount}
          onChange={e => { if (/^[0-9]*([.,][0-9]{0,2})?$/.test(e.target.value)) setAmount(e.target.value); }} />
      </label>
      <button type="button" disabled={busy || !(value > 0 && value <= balance)} onClick={save}
        className="bg-[#9C4A28] text-white px-3 py-2 rounded-lg disabled:opacity-50 cursor-pointer">Confirmar cobro</button>
      <button type="button" disabled={busy} className="ml-3 cursor-pointer" onClick={() => { setMethods([]); setError(''); }}>Cancelar</button>
    </div> : <button type="button" disabled={busy} onClick={open} className="text-[#9C4A28] font-bold cursor-pointer">+ Registrar cobro</button>)}
    {error && <p role="alert" className="text-red-700">{error}</p>}
  </div>;
}
