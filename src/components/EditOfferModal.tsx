/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createPortal } from 'react-dom';
import { OfferImagePicker, OfferImages } from './OfferImages';
import { DatePicker, TimePicker } from './DateTimePicker';
import React, { useState, useEffect } from 'react';
import { Offer, EditOfferFormData } from '../types';
import { X, RefreshCw, AlertCircle, Edit3, Clock, Calendar, DollarSign, UtensilsCrossed } from 'lucide-react';

interface EditOfferModalProps {
  offer: Offer | null;
  open: boolean;
  onClose: () => void;
  onSave: (offerId: string, data: EditOfferFormData, image: File | null) => Promise<boolean>;
}

/**
 * Convierte un ISO 8601 a valores date ('YYYY-MM-DD') y time ('HH:mm')
 * en la zona horaria de Ecuador (America/Guayaquil, UTC-5)
 */
const parseIsoToDateAndTime = (iso?: string) => {
  if (!iso) return { date: '', time: '12:00' };
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return { date: '', time: '12:00' };
    const parts = new Intl.DateTimeFormat('es-EC', {
      timeZone: 'America/Guayaquil',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
    let hour = get('hour');
    if (hour === '24') hour = '00';
    return {
      date: `${get('year')}-${get('month')}-${get('day')}`,
      time: `${hour}:${get('minute')}`,
    };
  } catch {
    return { date: '', time: '12:00' };
  }
};

export const EditOfferModal: React.FC<EditOfferModalProps> = ({
  offer,
  open,
  onClose,
  onSave,
}) => {
  const [description, setDescription] = useState('');
  const [productName, setProductName] = useState('');
  const [unitPrice, setUnitPrice] = useState<number | string>(4.00);
  const [cutoffDate, setCutoffDate] = useState('');
  const [cutoffTime, setCutoffTime] = useState('18:00');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('12:00');

  const [image, setImage] = useState<File | null>(null);
  const [checking, setChecking] = useState(false);
  const [imageError, setImageError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && offer) {
      setImage(null);
      setImageError('');
      setDescription(offer.description ?? '');
      setProductName(offer.product_name || '');
      setUnitPrice(offer.unit_price ?? 4.00);

      const cutoff = parseIsoToDateAndTime(offer.order_cutoff_at);
      setCutoffDate(cutoff.date);
      setCutoffTime(cutoff.time);

      const delivery = parseIsoToDateAndTime(offer.delivery_at);
      setDeliveryDate(delivery.date);
      setDeliveryTime(delivery.time);

      setError(null);
      setSaving(false);
    }
  }, [open, offer]);

  React.useLayoutEffect(() => {
    if (!open) return;
    const root = document.getElementById('root');
    const inert = root?.inert ?? false;
    const previous = document.activeElement;
    const { overflow, paddingRight } = document.body.style;
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    if (gutter > 0) document.body.style.paddingRight = `${gutter + parseFloat(getComputedStyle(document.body).paddingRight)}px`;
    document.body.style.overflow = 'hidden';
    if (root) root.inert = true;
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      if (root) root.inert = inert;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && open && !saving && !checking) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, saving, checking, onClose]);

  if (!open || !offer) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || checking || imageError) return;
    if (!productName.trim()) {
      setError('El nombre del producto es obligatorio.');
      return;
    }
    const priceNum = Number(unitPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setError('El precio unitario debe ser mayor a 0.');
      return;
    }
    if (!cutoffDate || !cutoffTime) {
      setError('Por favor define la fecha y hora límite de pedidos.');
      return;
    }
    if (!deliveryDate || !deliveryTime) {
      setError('Por favor define la fecha y hora de entrega.');
      return;
    }

    setError(null);
    setSaving(true);

    try {
      // Formatear a ISO-8601 con offset local de Ecuador (-05:00)
      const order_cutoff_at = `${cutoffDate}T${cutoffTime}:00-05:00`;
      const delivery_at = `${deliveryDate}T${deliveryTime}:00-05:00`;

      // Campos estrictamente editables: product_name, unit_price, order_cutoff_at, delivery_at
      // Excluye explícitamente: offer_id, created_at, created_by
      const payload: EditOfferFormData = {
        product_name: productName.trim(),
        description: description.trim(),
        unit_price: priceNum,
        order_cutoff_at,
        delivery_at,
      };

      const success = await onSave(offer.offer_id, payload, image);
      if (success) {
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Error al actualizar la oferta en Supabase');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      role="dialog" aria-modal="true" aria-label="Editar oferta"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs overflow-hidden overscroll-none animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !checking) onClose();
      }}
    >
      <div
        className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl w-full max-w-xl max-h-full flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del modal */}
        <div className="px-6 py-4 border-b border-[#EAE3D9] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-[#231F1C]">
                Editar Oferta
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                {offer.offer_code && (
                  <span className="font-mono text-[11px] font-bold text-[#7A7269] bg-[#FAF8F5] px-2 py-0.5 rounded border border-[#EAE3D9]">
                    {offer.offer_code}
                  </span>
                )}
                <span className="text-[11px] text-[#7A7269]">
                  {offer.is_active ? 'Oferta Activa' : 'Oferta Inactiva'}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={saving || checking}
            className="p-1.5 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-lg cursor-pointer transition-colors disabled:opacity-50"
            title="Cerrar modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
          <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:px-6 space-y-3">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Nombre del producto */}
          <div>
            <label className="block text-xs font-semibold text-[#524B43] mb-1">
              Nombre del Producto *
            </label>
            <div className="relative">
              <UtensilsCrossed className="w-4 h-4 text-[#A3998E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Ej. Arroz Moro con Costilla de cerdo a la naranja"
                className="w-full pl-9 pr-3.5 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 shadow-2xs"
              />
            </div>
          </div>

          <label className="block text-xs font-medium text-[#524B43]">
            Descripción (opcional)
            <input type="text" value={description} onChange={e => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#DDD5C7] bg-white px-3 py-2 text-sm focus:outline-[#9C4A28]" />
          </label>

          {/* 2. Precio unitario */}
          <div>
            <label className="block text-xs font-semibold text-[#524B43] mb-1">
              Precio Unitario (USD) *
            </label>
            <div className="relative">
              <DollarSign className="w-4 h-4 text-[#A3998E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                placeholder="4.00"
                className="w-full pl-9 pr-3.5 py-2 text-xs font-mono font-bold bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 shadow-2xs"
              />
            </div>
          </div>

          {/* 3. Límite de pedidos (Cutoff at) */}
          <div className="p-3.5 bg-white border border-[#EAE3D9] rounded-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#524B43]">
              <Clock className="w-3.5 h-3.5 text-[#9C4A28]" />
              <span>Cierre de Pedidos (Cutoff)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#7A7269] mb-1">Fecha</label>
                <DatePicker required label="Fecha de cierre" value={cutoffDate} onChange={setCutoffDate} />
              </div>
              <div>
                <label className="block text-[11px] text-[#7A7269] mb-1">Hora (Ecuador)</label>
                <TimePicker label="Hora de cierre" value={cutoffTime} onChange={setCutoffTime} />
              </div>
            </div>
          </div>

          {/* 4. Fecha de entrega (Delivery at) */}
          <div className="p-3.5 bg-white border border-[#EAE3D9] rounded-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#524B43]">
              <Calendar className="w-3.5 h-3.5 text-[#9C4A28]" />
              <span>Fecha y Hora de Entrega (Delivery)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#7A7269] mb-1">Fecha</label>
                <DatePicker required label="Fecha de entrega" value={deliveryDate} onChange={setDeliveryDate} />
              </div>
              <div>
                <label className="block text-[11px] text-[#7A7269] mb-1">Hora (Ecuador)</label>
                <TimePicker label="Hora de entrega" value={deliveryTime} onChange={setDeliveryTime} />
              </div>
            </div>
          </div>

          {offer.image_path && !image && (
            <div className="flex items-center gap-3 text-xs text-[#74685F]">
              <OfferImages key={offer.image_path} offer={offer} thumbnail />
              <span>Portada actual. Selecciona otra imagen para reemplazarla.</span>
            </div>
          )}
          <OfferImagePicker file={image} onChange={setImage} disabled={saving || checking}
            checking={checking} onChecking={setChecking} error={imageError} setError={setImageError} />

          </div>
          {/* Botones de acción */}
          <div className="shrink-0 border-t border-[#EAE3D9] bg-white px-4 py-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || checking}
              className="px-4 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || checking || !!imageError}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            >
              {saving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <span>Guardar Cambios</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>, document.body
  );
};
