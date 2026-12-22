/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { CustomerFormData } from '../types';
import { X, UserPlus, AlertTriangle } from 'lucide-react';

interface AddCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: CustomerFormData) => Promise<boolean>;
  initialData?: CustomerFormData;
}

export const INITIAL_CUSTOMER_FORM: CustomerFormData = {
  customer_name: '',
  customer_last_name: '',
  customer_email: '',
  customer_phone: '',
  customer_phone_normalized: '',
  sector: '',
  block: '',
  house: '',
  is_active: true,
};

export const AddCustomerModal: React.FC<AddCustomerModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const [formData, setFormData] = useState<CustomerFormData>(initialData || INITIAL_CUSTOMER_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData(initialData || INITIAL_CUSTOMER_FORM);
      setError(null);
      setShowExitConfirm(false);
      setIsSubmitting(false);
    }
  }, [isOpen, initialData]);

  const hasEnteredData = Boolean(
    formData.customer_name.trim() ||
    formData.customer_last_name.trim() ||
    formData.customer_email.trim() ||
    formData.customer_phone.trim() ||
    formData.customer_phone_normalized.trim() ||
    formData.sector.trim() ||
    formData.block.trim() ||
    formData.house.trim()
  );

  const attemptClose = () => {
    if (hasEnteredData && !initialData) {
      setShowExitConfirm(true);
    } else {
      onClose();
    }
  };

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
  }, [isOpen, showExitConfirm, hasEnteredData, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const ok = await onSubmit(formData);
      if (ok) {
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Error al guardar el cliente');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            attemptClose();
          }
        }}
      >
        <div
          className="bg-[#FAF8F5] sm:border sm:border-[#EAE3D9] w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 sm:px-6 py-4 border-b border-[#EAE3D9] flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center">
                <UserPlus className="w-4 h-4" />
              </div>
              <h2 className="font-serif font-bold text-lg text-[#231F1C]">Agregar Cliente</h2>
            </div>
            <button
              type="button"
              onClick={attemptClose}
              className="p-1.5 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-lg transition-colors cursor-pointer"
              title="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                  {error}
                </div>
              )}

              {/* Grupo 1: Datos personales */}
              <div className="space-y-3 bg-white p-4 rounded-xl border border-[#EAE3D9]">
                <h3 className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                  Datos personales
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#524B43] mb-1">
                      Nombre
                    </label>
                    <input
                      type="text"
                      value={formData.customer_name}
                      onChange={(e) =>
                        setFormData({ ...formData, customer_name: e.target.value })
                      }
                      placeholder="Ej. Eliana"
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#524B43] mb-1">
                      Apellido
                    </label>
                    <input
                      type="text"
                      value={formData.customer_last_name}
                      onChange={(e) =>
                        setFormData({ ...formData, customer_last_name: e.target.value })
                      }
                      placeholder="Ej. Bazan"
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                    />
                  </div>
                </div>
              </div>

              {/* Grupo 2: Contacto */}
              <div className="space-y-3 bg-white p-4 rounded-xl border border-[#EAE3D9]">
                <h3 className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                  Contacto
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#524B43] mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      value={formData.customer_email}
                      onChange={(e) =>
                        setFormData({ ...formData, customer_email: e.target.value })
                      }
                      placeholder="ejemplo@correo.com"
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#524B43] mb-1">
                        Teléfono
                      </label>
                      <input
                        type="tel"
                        value={formData.customer_phone}
                        onChange={(e) =>
                          setFormData({ ...formData, customer_phone: e.target.value })
                        }
                        placeholder="Ej. 0958871230"
                        className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#524B43] mb-1">
                        Teléfono normalizado
                      </label>
                      <input
                        type="tel"
                        value={formData.customer_phone_normalized}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            customer_phone_normalized: e.target.value,
                          })
                        }
                        placeholder="Ej. 593958871230"
                        className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C] font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Grupo 3: Ubicación */}
              <div className="space-y-3 bg-white p-4 rounded-xl border border-[#EAE3D9]">
                <h3 className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                  Ubicación
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#524B43] mb-1">
                      Sector
                    </label>
                    <input
                      type="text"
                      value={formData.sector}
                      onChange={(e) => setFormData({ ...formData, sector: e.target.value })}
                      placeholder="Ej. Los Prados 3"
                      className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#524B43] mb-1">
                        Manzana/Bloque
                      </label>
                      <input
                        type="text"
                        value={formData.block}
                        onChange={(e) => setFormData({ ...formData, block: e.target.value })}
                        placeholder="Ej. 11"
                        className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#524B43] mb-1">
                        Villa/Casa
                      </label>
                      <input
                        type="text"
                        value={formData.house}
                        onChange={(e) => setFormData({ ...formData, house: e.target.value })}
                        placeholder="Ej. 6"
                        className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Interruptor: Cliente activo */}
              <div className="bg-white p-4 rounded-xl border border-[#EAE3D9] flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-[#231F1C] block">
                    Cliente activo
                  </span>
                  <span className="text-[11px] text-[#7A7269]">
                    {formData.is_active
                      ? 'El cliente puede recibir pedidos y promociones'
                      : 'El cliente se encuentra temporalmente inactivo'}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={formData.is_active}
                  onClick={() => setFormData({ ...formData, is_active: !formData.is_active })}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 ${
                    formData.is_active ? 'bg-[#15803D]' : 'bg-[#DDD5C7]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formData.is_active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Footer de Acciones */}
            <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-[#EAE3D9] flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={attemptClose}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-sm disabled:opacity-50 active:scale-[0.99]"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <span>Agregar Cliente</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Diálogo de confirmación para no perder datos si empezó a escribir */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setShowExitConfirm(false)}
        >
          <div
            className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-[#B45309] mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-serif font-bold text-base text-[#231F1C]">
                ¿Descartar cambios?
              </h3>
            </div>
            <p className="text-xs text-[#7A7269] mb-5 leading-relaxed">
              Has introducido información en el formulario. Si sales ahora, se perderán los datos sin guardar.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#FAF8F5] cursor-pointer"
              >
                Continuar editando
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  onClose();
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-xl cursor-pointer shadow-xs"
              >
                Descartar y salir
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
