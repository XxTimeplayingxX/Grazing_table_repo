/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Customer } from '../types';
import { X, RefreshCw, UserCheck, AlertCircle } from 'lucide-react';

export interface EditCustomerFormData {
  customer_name: string;
  customer_last_name: string | null;
  customer_email: string | null;
  customer_phone: string;
  sector: string | null;
  block: string | null;
  house: string | null;
}

interface EditCustomerModalProps {
  customer: Customer | null;
  open: boolean;
  onClose: () => void;
  onSave: (customerId: string, data: EditCustomerFormData) => Promise<boolean>;
}

export const EditCustomerModal: React.FC<EditCustomerModalProps> = ({
  customer,
  open,
  onClose,
  onSave,
}) => {
  const [formData, setFormData] = useState<EditCustomerFormData>({
    customer_name: '',
    customer_last_name: '',
    customer_email: '',
    customer_phone: '',
    sector: '',
    block: '',
    house: '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && customer) {
      setFormData({
        customer_name: customer.customer_name || '',
        customer_last_name: customer.customer_last_name || '',
        customer_email: customer.customer_email || '',
        customer_phone: customer.customer_phone || '',
        sector: customer.sector || '',
        block: customer.block || '',
        house: customer.house || '',
      });
      setError(null);
      setSaving(false);
    }
  }, [open, customer]);

  if (!open || !customer) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customer_name.trim()) {
      setError('El nombre del cliente es obligatorio.');
      return;
    }
    if (!formData.customer_phone.trim()) {
      setError('El teléfono del cliente es obligatorio.');
      return;
    }

    setError(null);
    setSaving(true);

    try {
      const payload: EditCustomerFormData = {
        customer_name: formData.customer_name.trim(),
        customer_last_name: formData.customer_last_name?.trim() || null,
        customer_email: formData.customer_email?.trim() || null,
        customer_phone: formData.customer_phone.trim(),
        sector: formData.sector?.trim() || null,
        block: formData.block?.trim() || null,
        house: formData.house?.trim() || null,
      };

      const success = await onSave(customer.customer_id, payload);
      if (success) {
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Error al actualizar el cliente');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAE3D9] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-base text-[#231F1C]">
                Editar Cliente
              </h2>
              <span className="text-[11px] text-[#7A7269] font-mono">
                ID: {customer.customer_id}
              </span>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#524B43] mb-1">
                Nombre *
              </label>
              <input
                type="text"
                required
                value={formData.customer_name}
                onChange={(e) =>
                  setFormData({ ...formData, customer_name: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524B43] mb-1">
                Apellido
              </label>
              <input
                type="text"
                value={formData.customer_last_name || ''}
                onChange={(e) =>
                  setFormData({ ...formData, customer_last_name: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[#524B43] mb-1">
                Teléfono / WhatsApp *
              </label>
              <input
                type="tel"
                required
                value={formData.customer_phone}
                onChange={(e) =>
                  setFormData({ ...formData, customer_phone: e.target.value })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#524B43] mb-1">
                Correo electrónico
              </label>
              <input
                type="email"
                value={formData.customer_email || ''}
                onChange={(e) =>
                  setFormData({ ...formData, customer_email: e.target.value })
                }
                placeholder="cliente@ejemplo.com"
                className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#EAE3D9]">
            <span className="text-[11px] font-bold text-[#9C4A28] uppercase tracking-wider block mb-2.5">
              Dirección de Entrega
            </span>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-3 sm:col-span-1">
                <label className="block text-xs font-medium text-[#524B43] mb-1">
                  Sector
                </label>
                <input
                  type="text"
                  value={formData.sector || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, sector: e.target.value })
                  }
                  placeholder="Ej. Los Prados 1"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                />
              </div>
              <div className="col-span-3 sm:col-span-1">
                <label className="block text-xs font-medium text-[#524B43] mb-1">
                  Manzana (block)
                </label>
                <input
                  type="text"
                  value={formData.block || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, block: e.target.value })
                  }
                  placeholder="Ej. 3"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                />
              </div>
              <div className="col-span-3 sm:col-span-1">
                <label className="block text-xs font-medium text-[#524B43] mb-1">
                  Villa / Casa (house)
                </label>
                <input
                  type="text"
                  value={formData.house || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, house: e.target.value })
                  }
                  placeholder="Ej. 26"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#EAE3D9]">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#524B43] bg-white hover:bg-[#F2EDE4] border border-[#DDD5C7] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#231F1C] hover:bg-[#9C4A28] rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs disabled:opacity-60"
            >
              {saving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>{saving ? 'Guardando...' : 'Guardar Cambios'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
