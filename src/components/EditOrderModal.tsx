/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Order,
  getOrderCustomerFirstName,
  getOrderCustomerLastName,
  getOrderPhone,
  getOrderEmail,
  getOrderSector,
  getOrderBlock,
  getOrderHouse,
  getOrderPaymentMethodName,
} from '../types';
import { X, Check, Edit3, AlertTriangle } from 'lucide-react';

interface EditOrderModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    orderId: string,
    updates: {
      customer_name: string;
      customer_last_name: string;
      customer_phone: string;
      customer_email: string;
      sector: string;
      block: string;
      house: string;
      quantity: number;
      payment_method: string;
      notes: string;
    }
  ) => void;
}

export const EditOrderModal: React.FC<EditOrderModalProps> = ({
  order,
  isOpen,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_last_name: '',
    customer_phone: '',
    customer_email: '',
    sector: '',
    block: '',
    house: '',
    quantity: 1,
    payment_method: 'Transferencia',
    notes: '',
  });

  const [initialData, setInitialData] = useState<typeof formData | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (order) {
      const data = {
        customer_name: getOrderCustomerFirstName(order) === '—' ? '' : getOrderCustomerFirstName(order),
        customer_last_name: getOrderCustomerLastName(order) === '—' ? '' : getOrderCustomerLastName(order),
        customer_phone: getOrderPhone(order) === '—' ? '' : getOrderPhone(order),
        customer_email: getOrderEmail(order) === '—' ? '' : getOrderEmail(order),
        sector: getOrderSector(order) === '—' ? '' : getOrderSector(order),
        block: getOrderBlock(order) === '—' ? '' : getOrderBlock(order),
        house: getOrderHouse(order) === '—' ? '' : getOrderHouse(order),
        quantity: order.quantity || 1,
        payment_method: getOrderPaymentMethodName(order) === '—' ? 'Transferencia' : getOrderPaymentMethodName(order),
        notes: order.notes || '',
      };
      setFormData(data);
      setInitialData(data);
      setError(null);
      setShowExitConfirm(false);
    }
  }, [order, isOpen]);

  // Check if data was changed from original order
  const hasModifiedData = Boolean(
    initialData &&
      (formData.customer_name !== initialData.customer_name ||
        formData.customer_last_name !== initialData.customer_last_name ||
        formData.customer_phone !== initialData.customer_phone ||
        formData.customer_email !== initialData.customer_email ||
        formData.sector !== initialData.sector ||
        formData.block !== initialData.block ||
        formData.house !== initialData.house ||
        formData.quantity !== initialData.quantity ||
        formData.payment_method !== initialData.payment_method ||
        formData.notes !== initialData.notes)
  );

  const attemptClose = () => {
    if (hasModifiedData) {
      setShowExitConfirm(true);
    } else {
      onClose();
    }
  };

  const handleConfirmExit = () => {
    setShowExitConfirm(false);
    onClose();
  };

  const handleCancelExit = () => {
    setShowExitConfirm(false);
  };

  // Escape key listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showExitConfirm) {
          setShowExitConfirm(false);
        } else {
          attemptClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hasModifiedData, showExitConfirm]);

  if (!isOpen || !order) return null;

  const calculatedTotal = Math.round(formData.quantity * order.unit_price * 100) / 100;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.customer_name.trim() || !formData.customer_last_name.trim()) {
      setError('Por favor ingresa nombre y apellido del cliente.');
      return;
    }
    if (!formData.customer_phone.trim()) {
      setError('Por favor ingresa el teléfono de contacto.');
      return;
    }
    if (!formData.sector.trim() || !formData.block.trim() || !formData.house.trim()) {
      setError('Por favor completa todos los datos de dirección.');
      return;
    }
    if (formData.quantity < 1) {
      setError('La cantidad mínima es 1.');
      return;
    }

    onSave(order.order_id, {
      ...formData,
      customer_name: formData.customer_name.trim(),
      customer_last_name: formData.customer_last_name.trim(),
      customer_phone: formData.customer_phone.trim(),
      customer_email: formData.customer_email.trim(),
      sector: formData.sector.trim(),
      block: formData.block.trim(),
      house: formData.house.trim(),
      notes: formData.notes.trim(),
    });
    onClose();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            attemptClose();
          }
        }}
      >
        <div
          className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl w-full max-w-xl shadow-2xl my-auto overflow-hidden animate-in fade-in duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-[#EAE3D9] flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center">
                <Edit3 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif font-bold text-lg text-[#231F1C]">
                  Editar Pedido ({order.order_id})
                </h2>
                <p className="text-xs text-[#7A7269]">
                  Edición habilitada únicamente para pedidos de la fecha actual
                </p>
              </div>
            </div>
            <button
              onClick={attemptClose}
              className="p-1.5 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-lg transition-colors cursor-pointer"
              title="Cerrar modal (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                {error}
              </div>
            )}

            {/* Datos del Cliente */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                Datos del Cliente
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Nombre *</label>
                  <input
                    type="text"
                    required
                    value={formData.customer_name}
                    onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Apellido *</label>
                  <input
                    type="text"
                    required
                    value={formData.customer_last_name}
                    onChange={(e) => setFormData({ ...formData, customer_last_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Teléfono / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={formData.customer_phone}
                    onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    value={formData.customer_email}
                    onChange={(e) => setFormData({ ...formData, customer_email: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                </div>
              </div>
            </div>

            {/* Dirección */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                Dirección de Entrega
              </h4>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Sector *</label>
                  <input
                    type="text"
                    required
                    value={formData.sector}
                    onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                </div>
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Manzana *</label>
                  <input
                    type="text"
                    required
                    value={formData.block}
                    onChange={(e) => setFormData({ ...formData, block: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                </div>
                <div className="col-span-3 sm:col-span-1">
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Villa / Casa *</label>
                  <input
                    type="text"
                    required
                    value={formData.house}
                    onChange={(e) => setFormData({ ...formData, house: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                </div>
              </div>
            </div>

            {/* Cantidad y Método de Pago */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                Cantidad y Método de Pago
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Cantidad *</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, quantity: Math.max(1, formData.quantity - 1) })}
                      className="w-9 h-9 flex items-center justify-center bg-white border border-[#DDD5C7] rounded-lg text-sm font-bold text-[#524B43] hover:bg-[#F2EDE4]"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      required
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                      className="w-16 px-2 py-2 text-center text-sm font-mono font-bold bg-white border border-[#DDD5C7] rounded-lg tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, quantity: formData.quantity + 1 })}
                      className="w-9 h-9 flex items-center justify-center bg-white border border-[#DDD5C7] rounded-lg text-sm font-bold text-[#524B43] hover:bg-[#F2EDE4]"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">Método de Pago</label>
                  <select
                    value={formData.payment_method}
                    onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  >
                    <option value="Transferencia">Transferencia</option>
                    <option value="Efectivo">Efectivo</option>
                  </select>
                </div>
              </div>

              {/* Total Summary */}
              <div className="p-3 bg-[#F4EFE6] border border-[#E3DACB] rounded-xl flex items-center justify-between">
                <span className="text-xs text-[#524B43]">
                  Total recalculado ({formData.quantity} × ${order.unit_price.toFixed(2)}):
                </span>
                <span className="font-mono text-xl font-bold text-[#231F1C] tabular-nums">
                  ${calculatedTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Notas */}
            <div>
              <label className="block text-xs font-medium text-[#524B43] mb-1">
                Notas especiales (alergias, garita, entrega)
              </label>
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
              />
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-[#EAE3D9] flex items-center gap-3">
              <button
                type="button"
                onClick={attemptClose}
                className="flex-1 px-4 py-2.5 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-lg hover:bg-[#F2EDE4] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] rounded-lg hover:bg-[#853E20] transition-colors cursor-pointer shadow-xs"
              >
                <Check className="w-4 h-4" />
                <span>Guardar Cambios</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Confirmation Modal when there are unsaved modified data */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleCancelExit();
            }
          }}
        >
          <div
            className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-base text-[#231F1C]">
                Confirmar salida
              </h3>
            </div>

            <p className="text-sm text-[#524B43] leading-relaxed">
              Hay datos ingresados, ¿De verdad quiere salir?
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleCancelExit}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors cursor-pointer"
              >
                NO
              </button>
              <button
                type="button"
                onClick={handleConfirmExit}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                SI
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
