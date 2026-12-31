import { Minus, Plus } from 'lucide-react';
import type { Offer } from '../types';
import { OfferImages } from './OfferImages';

export type OrderLine = { offer: Offer; quantity: number; price: string; date: string; time: string; reason?: string };

export function priceCents(line: OrderLine) {
  return Math.round(Number(line.price.replace(',', '.')) * 100) || 0;
}

export function needsReason(line: OrderLine) {
  return priceCents(line) * 2 <= Math.round(Number(line.offer.unit_price) * 100);
}

export function validLine(line: OrderLine) {
  return line.quantity <= 2147483647 && /[0-9]/.test(line.price) &&
    priceCents(line) <= Math.round(Number(line.offer.unit_price) * 100) &&
    (!needsReason(line) || !!line.reason?.trim());
}

const money = (cents: number) => '$' + (cents / 100).toFixed(2);
const row = 'grid grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[auto_minmax(0,1fr)_6.25rem_minmax(5.75rem,auto)] items-center gap-3 rounded-xl border border-[#E4D9CB] bg-[#FCFBF8] p-3 sm:p-3.5';
const footer = 'flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-[#EAE3D9] text-xs';
const step = 'size-8 sm:size-7 rounded-lg grid place-items-center bg-white border border-[#DDD5C7] text-[#9C4A28] hover:bg-[#F6EFE6] disabled:opacity-50 cursor-pointer disabled:cursor-default';

export function ProductSkeleton() {
  return (
    <div role="status" aria-label="Cargando productos" className="space-y-3 motion-safe:animate-pulse">
      {[0, 1, 2].map(i => (
        <div key={i} className={row}>
          <div className="size-14 rounded-lg bg-[#EAE3D9]" />
          <div className="col-span-2 sm:col-span-1 space-y-2">
            <div className="h-3.5 w-4/5 rounded bg-[#EAE3D9]" />
            <div className="h-2.5 w-1/2 rounded bg-[#EAE3D9]" />
            <div className="h-8 sm:h-7 w-24 rounded-lg bg-[#EAE3D9]" />
          </div>
          <div className="col-span-2 sm:col-span-1 w-25 space-y-1">
            <div className="h-3 w-4/5 rounded bg-[#EAE3D9]" />
            <div className="h-8 rounded-lg bg-[#EAE3D9]" />
          </div>
          <div className="h-5 w-16 justify-self-end rounded bg-[#EAE3D9]" />
        </div>
      ))}
      <div className={footer}>
        <div className="h-3 w-28 bg-[#EAE3D9] rounded" />
        <div className="h-6 w-36 bg-[#EAE3D9] rounded" />
      </div>
    </div>
  );
}

export function OrderProducts({ lines, onChange, disabled }: {
  lines: OrderLine[];
  onChange: (lines: OrderLine[]) => void;
  disabled: boolean;
}) {
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.quantity * priceCents(line), 0);

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 text-[#231F1C]">
      {lines.map(line => {
        const { offer, quantity, price } = line;
        const name = offer.product_name;
        const cents = priceCents(line);
        const update = (patch: Partial<Pick<OrderLine, 'quantity' | 'price' | 'reason'>>) =>
          onChange(lines.map(item => item === line ? { ...item, ...patch } : item));
        return (
          <div key={offer.offer_id} className={row}>
            <OfferImages offer={offer} thumbnail />
            <div className="col-span-2 sm:col-span-1 min-w-0">
              <p className="text-sm font-semibold wrap-anywhere">{name}</p>
              <p className="text-[11px] text-[#74685F]">Precio original: ${Number(offer.unit_price).toFixed(2)}</p>
              <div className="mt-2 flex items-center">
                <button type="button" className={step} aria-label={`Restar una unidad de ${name}`}
                  disabled={!quantity} onClick={() => update({ quantity: quantity - 1 })}><Minus size={14} /></button>
                <input aria-label={`Cantidad de ${name}`} inputMode="numeric" value={quantity}
                  onFocus={e => e.target.select()}
                  onChange={e => {
                    if (/^\d*$/.test(e.target.value) && Number.isSafeInteger(Number(e.target.value)))
                      update({ quantity: Number(e.target.value) });
                  }}
                  className="w-10 text-center text-sm font-semibold tabular-nums" />
                <button type="button" className={step} aria-label={`Sumar una unidad de ${name}`}
                  disabled={quantity >= Number.MAX_SAFE_INTEGER} onClick={() => update({ quantity: quantity + 1 })}><Plus size={14} /></button>
              </div>
            </div>
            <label className="col-span-2 sm:col-span-1 w-25 text-[11px] sm:text-right text-[#74685F]">
              Precio aplicado
              <span className="mt-1 flex items-center px-2 h-8 bg-white border border-[#DDD5C7] rounded-lg focus-within:border-[#9C4A28] text-xs">
                $
                <input aria-label={`Precio aplicado de ${name}`} inputMode="decimal" value={price}
                  className="min-w-0 w-full text-right tabular-nums text-[#231F1C] outline-none"
                  onFocus={e => e.target.select()}
                  onChange={e => {
                    if (/^\d{0,8}([.,]\d{0,2})?$/.test(e.target.value)) update({ price: e.target.value });
                  }}
                  onBlur={() => update({ price: (cents / 100).toFixed(2) })} />
              </span>
            </label>
            <strong className={`text-right text-lg tabular-nums ${quantity ? 'text-[#9C4A28]' : ''}`}>
              {money(cents * quantity)}
            </strong>
            {quantity > 0 && needsReason(line) && (
              <label className="col-span-full text-xs">Motivo del descuento de 50 % o más
                <input required className="block w-full mt-1 rounded-lg border border-[#DDD5C7] bg-white p-2"
                  value={line.reason ?? ''} onChange={e => update({ reason: e.target.value })} />
              </label>
            )}
            {quantity > 0 && cents > Math.round(Number(offer.unit_price) * 100) &&
              <p className="col-span-full text-xs text-red-700">El precio aplicado supera el original.</p>}
          </div>
        );
      })}
      <div className={footer} aria-live="polite">
        <span>Unidades solicitadas: <b>{units}</b></span>
        <span className="flex items-center gap-2 font-semibold">Total del pedido:
          <strong className="text-xl tabular-nums text-[#9C4A28]">{money(total)}</strong>
        </span>
      </div>
    </fieldset>
  );
}
