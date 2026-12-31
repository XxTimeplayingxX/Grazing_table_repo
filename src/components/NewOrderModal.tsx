import { DatePicker, TimePicker } from './DateTimePicker';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Dropdown } from './Picker';
import { OrderProducts, ProductSkeleton, priceCents, validLine, needsReason, type OrderLine } from './OrderProducts';
import React, { useState, useEffect } from 'react';
import { Customer, CatalogItem } from '../types';
import { frontendApiClient } from '../services/apiClient';
import {
  X,
  Check,
  ShoppingBag,
  AlertTriangle,
  Search,
  UserCheck,
  UserPlus,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { ErrorBoundary } from './ErrorBoundary';

interface NewOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (orderId: string) => void;
}

export const NewOrderModalContent: React.FC<NewOrderModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  // 1. OFERTAS ACTIVAS (Sección 8)
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [retry, setRetry] = useState(0);
  const [loadingOffers, setLoadingOffers] = useState<boolean>(true);
  const [offersError, setOffersError] = useState<string | null>(null);

  // 2. BÚSQUEDA DE CLIENTE POR TELÉFONO (Sección 9)
  const [phoneSearchInput, setPhoneSearchInput] = useState<string>('');
  const [searchingCustomer, setSearchingCustomer] = useState<boolean>(false);
  const [customerSearchError, setCustomerSearchError] = useState<string | null>(null);
  const [foundCustomer, setFoundCustomer] = useState<Customer | null>(null);
  const [customerNotFoundState, setCustomerNotFoundState] = useState<boolean>(false);
  const [multipleCustomersFound, setMultipleCustomersFound] = useState<Customer[] | null>(null);
  // Número de teléfono guardado en memoria cuando no se encuentran datos
  const [searchedPhoneInMemory, setSearchedPhoneInMemory] = useState<string>('');

  // Formulario de nuevo cliente cuando no fue encontrado ([] de Supabase)
  const [newCustomerData, setNewCustomerData] = useState({
    customer_name: '',
    customer_last_name: '',
    customer_email: '',
    customer_phone: '',
    customer_phone_normalized: '',
    sector: '',
    block: '',
    house: '',
    is_active: true,
  });

  // 3. DETALLES DEL PEDIDO (Sección 10)
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});

  // 4. MÉTODOS DE PAGO Y CATÁLOGO (Sección 11)
  const [paymentMethods, setPaymentMethods] = useState<CatalogItem[]>([]);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>('');

  // 5. CONSENTIMIENTO (Sección 13: Comienza desmarcada en false)
  const [marketingOptIn, setMarketingOptIn] = useState<boolean>(false);

  // ESTADO DE ENVÍO Y CONFIRMACIÓN (Sección 14)
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);

  // Carga inicial de ofertas activas y catálogos de pago al abrir el modal
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingOffers(true);
    setOffersError(null);
    Promise.all([
      frontendApiClient.getOffers({ is_active: true }),
      frontendApiClient.getCatalogItems('fcdd2a7e-fb91-4b11-8dc3-10b9fae2a300'),
    ]).then(([offers, payments]) => {
      if (cancelled) return;
      if (!offers.success || !payments.success || !payments.data.length) throw new Error();
      setLines(offers.data.map(offer => {
        const instant = Date.parse(offer.delivery_at);
        const local = Number.isFinite(instant) ? new Date(instant - 5 * 3600000).toISOString() : '';
        return {
          date: local.slice(0, 10), time: local.slice(11, 16),
          offer, quantity: offers.data.length === 1 ? 1 : 0, price: Number(offer.unit_price).toFixed(2),
        };
      }));
      setPaymentMethods(payments.data);
      if (payments.data.length) setSelectedPaymentMethodId(payments.data[0].catalog_item_id);
    }).catch(() => {
      if (!cancelled) setOffersError('No se pudieron cargar los datos del pedido.');
    }).finally(() => {
      if (!cancelled) setLoadingOffers(false);
    });
    return () => { cancelled = true; };
  }, [isOpen, retry]);

  const selected = lines.filter(line => line.quantity > 0);
  const canSave = !loadingOffers && !offersError && !!selectedPaymentMethodId &&
    selected.length > 0 && selected.every(line => validLine(line) && line.date && line.time);

  // Manejo de búsqueda de cliente por teléfono (Sección 9)
  const handleSearchCustomer = async (phoneToSearch?: string) => {
    const targetPhone = (phoneToSearch !== undefined ? phoneToSearch : phoneSearchInput).trim();
    if (!targetPhone) {
      setCustomerSearchError('Por favor ingresa un número de teléfono.');
      return;
    }

    setSearchingCustomer(true);
    setCustomerSearchError(null);
    setFoundCustomer(null);
    setCustomerNotFoundState(false);
    setMultipleCustomersFound(null);
    setSearchedPhoneInMemory('');
    setNewCustomerData({
      customer_name: '',
      customer_last_name: '',
      customer_email: '',
      customer_phone: '',
      customer_phone_normalized: '',
      sector: '',
      block: '',
      house: '',
      is_active: true,
    });

    try {
      const response = await frontendApiClient.searchCustomerByPhone(targetPhone);
      if (response && response.success && Array.isArray(response.data)) {
        if (response.data.length === 1) {
          // Cliente encontrado con éxito
          const client = response.data[0];
          setFoundCustomer(client);
          setCustomerNotFoundState(false);
          setMultipleCustomersFound(null);
          setSearchedPhoneInMemory('');
        } else if (response.data.length === 0) {
          // Cliente no encontrado: respuesta []
          // Guarda en memoria el número de teléfono
          setSearchedPhoneInMemory(targetPhone);
          setCustomerNotFoundState(true);
          setFoundCustomer(null);
          setMultipleCustomersFound(null);
          // Inicializar formulario completamente LIMPIO conservando ÚNICAMENTE el teléfono buscado
          setNewCustomerData({
            customer_name: '',
            customer_last_name: '',
            customer_email: '',
            customer_phone: targetPhone,
            customer_phone_normalized: targetPhone.startsWith('0')
              ? `593${targetPhone.slice(1)}`
              : targetPhone,
            sector: '',
            block: '',
            house: '',
            is_active: true,
          });
        } else {
          // Ambigüedad: varios clientes devueltos
          setMultipleCustomersFound(response.data);
          setFoundCustomer(null);
          setCustomerNotFoundState(false);
        }
      } else {
        setCustomerSearchError(response?.error?.message || 'Error al buscar el cliente.');
      }
    } catch (err: any) {
      setCustomerSearchError(err?.message || 'Error de conexión durante la búsqueda.');
    } finally {
      setSearchingCustomer(false);
    }
  };

  // Volver a la búsqueda de cliente
  const handleResetCustomerSearch = () => {
    setPhoneSearchInput('');
    setFoundCustomer(null);
    setCustomerNotFoundState(false);
    setMultipleCustomersFound(null);
    setCustomerSearchError(null);
    setSearchedPhoneInMemory('');
    setNewCustomerData({
      customer_name: '',
      customer_last_name: '',
      customer_email: '',
      customer_phone: '',
      customer_phone_normalized: '',
      sector: '',
      block: '',
      house: '',
      is_active: true,
    });
  };

  // Validación de cierre si hay datos ingresados
  const hasEnteredData = Boolean(
    phoneSearchInput.trim() ||
    foundCustomer ||
    customerNotFoundState ||
    Object.values(itemNotes).some(note => note.trim()) ||
    lines.some(line => line.quantity !== (lines.length === 1 ? 1 : 0) || line.price !== Number(line.offer.unit_price).toFixed(2))
  );

  const attemptClose = () => {
    if (hasEnteredData) {
      setShowExitConfirm(true);
    } else {
      resetForm();
      onClose();
    }
  };

  const resetForm = () => {
    setPhoneSearchInput('');
    setSearchedPhoneInMemory('');
    setFoundCustomer(null);
    setCustomerNotFoundState(false);
    setMultipleCustomersFound(null);
    setCustomerSearchError(null);
    setNewCustomerData({
      customer_name: '',
      customer_last_name: '',
      customer_email: '',
      customer_phone: '',
      customer_phone_normalized: '',
      sector: '',
      block: '',
      house: '',
      is_active: true,
    });
    setLines([]);
    setItemNotes({});
    setMarketingOptIn(false);
    setSubmitError(null);
    setSubmitting(false);
    setShowExitConfirm(false);
  };

  // Escuchar tecla Escape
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
  }, [isOpen, showExitConfirm, hasEnteredData]);

  // Envío del pedido (Sección 14)
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // Validación 1: Oferta activa
    if (!canSave || submitting) {
      setSubmitError('Revisa los productos, sus precios y el método previsto.');
      return;
    }

    // Validación 2: Cliente
    let finalCustomerId: string | null = null;

    if (foundCustomer) {
      finalCustomerId = foundCustomer.customer_id;
    } else if (customerNotFoundState) {
      // Validar datos de cliente nuevo
      if (!newCustomerData.customer_name.trim() || !newCustomerData.customer_last_name.trim()) {
        setSubmitError('Por favor ingresa nombre y apellido del cliente.');
        return;
      }
      if (!newCustomerData.sector.trim() || !newCustomerData.block.trim() || !newCustomerData.house.trim()) {
        setSubmitError('Por favor completa todos los campos de ubicación (Sector, Manzana y Villa).');
        return;
      }

      setSubmitting(true);
      try {
        const phoneToUse = (newCustomerData.customer_phone || searchedPhoneInMemory || phoneSearchInput).trim();

        // 1. Primero crea al cliente en Supabase
        const createCustRes = await frontendApiClient.createCustomer({
          ...newCustomerData,
          customer_phone: phoneToUse,
          customer_phone_normalized: phoneToUse.startsWith('0')
            ? `593${phoneToUse.slice(1)}`
            : phoneToUse,
        });

        if (!createCustRes || !createCustRes.success) {
          setSubmitError(
            createCustRes?.error?.message ||
            'No se pudo registrar el nuevo cliente en Supabase.'
          );
          setSubmitting(false);
          return;
        }

        // Usar el ID confirmado por el alta, incluso si otro cliente comparte el teléfono.
        finalCustomerId = createCustRes.data.customer_id;

        // Limpieza de la variable en memoria donde se guardaba el teléfono para evitar conflictos
        setSearchedPhoneInMemory('');
        setPhoneSearchInput('');
      } catch (err: any) {
        setSubmitError(err?.message || 'Error al guardar nuevo cliente.');
        setSubmitting(false);
        return;
      }
    } else {
      setSubmitError('Debes buscar y asociar un cliente antes de crear el pedido.');
      return;
    }

    if (!finalCustomerId) {
      setSubmitError('No se pudo resolver el customer_id del cliente.');
      return;
    }

    const payload = {
      customer_id: finalCustomerId,
      payment_method_id: selectedPaymentMethodId,
      items: selected.map(line => ({
        offer_id: line.offer.offer_id,
        quantity: line.quantity,
        delivery_at: `${line.date}T${line.time}:00-05:00`,
        ...(selected.length > 1 ? { notes: itemNotes[line.offer.offer_id]?.trim() || null } : {}),
        unit_price: priceCents(line) / 100,
        ...(needsReason(line) ? { discount_reason: line.reason?.trim() } : {}),
      })),
      notes: selected.length === 1 ? itemNotes[selected[0].offer.offer_id]?.trim() || null : null,
      marketing_opt_in: marketingOptIn,
    };

    setSubmitting(true);

    try {
      const response = await frontendApiClient.createOrder(payload);

      const createdOrderId = response.data.order_id;
      resetForm();
      onSuccess(createdOrderId);
      onClose();
    } catch (err: any) {
      setSubmitError(err?.message || 'Error de conexión al crear el pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) attemptClose();
        }}
      >
        <div
          className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl w-full max-w-2xl shadow-2xl my-auto overflow-hidden animate-in fade-in duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabecera del modal */}
          <div className="px-6 py-4 border-b border-[#EAE3D9] flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif font-bold text-lg text-[#231F1C]">
                  Crear Pedido
                </h2>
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

          {/* Formulario organizado en 4 bloques (Sección 7) */}
          <form onSubmit={handleSubmitOrder} className="p-3 sm:p-5 space-y-5 max-h-[76vh] overflow-y-auto">
            {submitError && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <strong>No se pudo crear el pedido:</strong> {submitError}
                </div>
              </div>
            )}

            <section aria-busy={loadingOffers} className="p-3 sm:p-4 bg-white border border-[#EAE3D9] rounded-2xl space-y-3 shadow-2xs">
              <h3 className="text-xs font-bold text-[#9C4A28] uppercase tracking-wider">1. Productos del pedido</h3>
              {loadingOffers ? <ProductSkeleton /> : offersError ? (
                <div role="alert" className="text-xs text-red-700">
                  {offersError}{' '}
                  <button type="button" className="underline cursor-pointer" onClick={() => setRetry(n => n + 1)}>Reintentar</button>
                </div>
              ) : lines.length ? (
                <OrderProducts lines={lines} onChange={setLines} disabled={submitting} />
              ) : <p className="text-sm text-[#74685F]">No hay ofertas activas para crear un pedido.</p>}
            </section>

            {/* =========================================================================
                BLOQUE 2: BÚSQUEDA Y DATOS DEL CLIENTE (Sección 9)
               ========================================================================= */}
            <div className="p-4 bg-white border border-[#EAE3D9] rounded-2xl space-y-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#524B43] uppercase tracking-wider">
                  2. Búsqueda y Datos del Cliente
                </span>
                {(foundCustomer || customerNotFoundState) && (
                  <button
                    type="button"
                    onClick={handleResetCustomerSearch}
                    className="inline-flex items-center gap-1 text-xs text-[#9C4A28] hover:underline cursor-pointer font-medium"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Cambiar cliente / Nueva búsqueda</span>
                  </button>
                )}
              </div>

              {/* A. CONTROL INICIAL DE BÚSQUEDA POR TELÉFONO */}
              {!foundCustomer && !customerNotFoundState && (
                <div className="space-y-3">
                  <label className="block text-xs font-medium text-[#524B43]">
                    Teléfono del cliente *
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-[#A3998E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        placeholder="Ej. 0982286558"
                        value={phoneSearchInput}
                        onChange={(e) => setPhoneSearchInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSearchCustomer();
                          }
                        }}
                        className="w-full pl-8 pr-3 py-2 text-xs font-mono bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={searchingCustomer}
                      onClick={() => handleSearchCustomer()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#231F1C] hover:bg-[#9C4A28] rounded-xl transition-colors cursor-pointer shadow-xs disabled:opacity-60 whitespace-nowrap"
                    >
                      {searchingCustomer ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Buscando...</span>
                        </>
                      ) : (
                        <>
                          <Search className="w-3.5 h-3.5" />
                          <span>Buscar cliente</span>
                        </>
                      )}
                    </button>
                  </div>

                  {customerSearchError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between gap-2">
                      <span>{customerSearchError}</span>
                      <button
                        type="button"
                        onClick={() => handleSearchCustomer()}
                        className="font-bold underline cursor-pointer text-xs"
                      >
                        Reintentar
                      </button>
                    </div>
                  )}

                  {/* Advertencia de ambigüedad si la consulta devuelve varios clientes */}
                  {multipleCustomersFound && (
                    <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-2">
                      <div className="flex items-center gap-2 font-bold text-amber-800">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
                        <span>Se encontraron múltiples clientes con el mismo teléfono</span>
                      </div>
                      <p>
                        No se puede seleccionar uno automáticamente para evitar ambigüedades. Por favor selecciona el cliente correspondiente:
                      </p>
                      <div className="space-y-1.5 pt-1">
                        {multipleCustomersFound.map((cust) => (
                          <div
                            key={cust.customer_id}
                            onClick={() => {
                              setFoundCustomer(cust);
                              setMultipleCustomersFound(null);
                            }}
                            className="p-2 bg-white rounded-lg border border-amber-200 hover:border-[#9C4A28] cursor-pointer flex justify-between items-center"
                          >
                            <span className="font-semibold text-[#231F1C]">
                              {cust.customer_name} {cust.customer_last_name}
                            </span>
                            <span className="text-[#7A7269]">
                              {cust.sector} · Mz {cust.block} Villa {cust.house}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* B. CLIENTE ENCONTRADO (Sección 9) */}
              {foundCustomer && (
                <div className="space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="font-bold">Cliente existente encontrado</span>
                    </div>
                    <span className="font-mono text-[11px] text-emerald-700">
                      ID: {foundCustomer.customer_id.substring(0, 13)}...
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#FAF8F5] p-3.5 rounded-xl border border-[#EAE3D9]">
                    <div>
                      <span className="text-[#7A7269] block">Nombre completo:</span>
                      <strong className="text-[#231F1C] text-sm">
                        {foundCustomer.customer_name} {foundCustomer.customer_last_name}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#7A7269] block">Teléfono / WhatsApp:</span>
                      <strong className="font-mono text-[#231F1C]">
                        {foundCustomer.customer_phone}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#7A7269] block">Correo electrónico:</span>
                      <span className="text-[#231F1C]">
                        {foundCustomer.customer_email || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#7A7269] block">Ubicación de entrega:</span>
                      <span className="text-[#231F1C] font-medium">
                        {foundCustomer.sector} (Mz: {foundCustomer.block}, Villa: {foundCustomer.house})
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* C. CLIENTE NO ENCONTRADO (Respuesta [] -> Formulario de nuevo cliente) */}
              {customerNotFoundState && (
                <div className="space-y-3.5 animate-in fade-in duration-150">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-amber-700 shrink-0" />
                      <span>
                        Cliente no registrado. Completa los datos para registrarlo junto al pedido.
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#524B43] mb-1">Nombre *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Eliana"
                        value={newCustomerData.customer_name}
                        onChange={(e) =>
                          setNewCustomerData({ ...newCustomerData, customer_name: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#524B43] mb-1">Apellido *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Bazan"
                        value={newCustomerData.customer_last_name}
                        onChange={(e) =>
                          setNewCustomerData({ ...newCustomerData, customer_last_name: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#524B43] mb-1">
                        Teléfono (conserva el valor buscado) *
                      </label>
                      <input
                        type="tel"
                        required
                        value={newCustomerData.customer_phone}
                        onChange={(e) =>
                          setNewCustomerData({ ...newCustomerData, customer_phone: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#524B43] mb-1">
                        Teléfono normalizado
                      </label>
                      <input
                        type="tel"
                        value={newCustomerData.customer_phone_normalized}
                        onChange={(e) =>
                          setNewCustomerData({
                            ...newCustomerData,
                            customer_phone_normalized: e.target.value,
                          })
                        }
                        placeholder="Ej. 593958871230"
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#524B43] mb-1">Correo electrónico</label>
                    <input
                      type="email"
                      placeholder="cliente@ejemplo.com"
                      value={newCustomerData.customer_email}
                      onChange={(e) =>
                        setNewCustomerData({ ...newCustomerData, customer_email: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-3 sm:col-span-1">
                      <label className="block text-[11px] font-medium text-[#524B43] mb-1">Sector *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. Los Prados 3"
                        value={newCustomerData.sector}
                        onChange={(e) =>
                          setNewCustomerData({ ...newCustomerData, sector: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-1">
                      <label className="block text-[11px] font-medium text-[#524B43] mb-1">Manzana (block) *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. 11"
                        value={newCustomerData.block}
                        onChange={(e) =>
                          setNewCustomerData({ ...newCustomerData, block: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-1">
                      <label className="block text-[11px] font-medium text-[#524B43] mb-1">Villa / Casa (house) *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ej. 6"
                        value={newCustomerData.house}
                        onChange={(e) =>
                          setNewCustomerData({ ...newCustomerData, house: e.target.value })
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* =========================================================================
                BLOQUE 3: DETALLES DEL PEDIDO (Sección 10)
               ========================================================================= */}
            <div className="p-4 bg-white border border-[#EAE3D9] rounded-2xl space-y-4 shadow-2xs">
              <span className="text-xs font-bold text-[#524B43] uppercase tracking-wider block">
                3. Detalles del Pedido
              </span>

              {selected.length === 0 && <p className="text-xs text-[#74685F]">Selecciona un producto para agregar observaciones.</p>}
              {selected.map(({ offer, date, time, quantity }, index) => (
                <div key={offer.offer_id} className="space-y-3 border-t border-[#EAE3D9] pt-3 text-xs">
                  <div className="flex justify-between gap-2"><strong>{offer.product_name}</strong><span>Detalle {index + 1}</span></div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>Fecha de entrega
                      <DatePicker required label={`Fecha de entrega de ${offer.product_name}`} value={date}
                        onChange={date => setLines(prev => prev.map(l => l.offer === offer ? { ...l, date } : l))} />
                    </div>
                    <div>Hora de entrega
                      <TimePicker label={`Hora de entrega de ${offer.product_name}`} value={time}
                        onChange={time => setLines(prev => prev.map(l => l.offer === offer ? { ...l, time } : l))} />
                    </div>
                  </div>
                  <label className="block font-medium text-[#524B43]">Observaciones
                  <textarea rows={2} placeholder="Ej. 12 en punto, dejar en garita..."
                    value={itemNotes[offer.offer_id] ?? ''}
                    onChange={e => setItemNotes({ ...itemNotes, [offer.offer_id]: e.target.value })}
                    className="mt-1 w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40" />
                  </label>
                  <div className="flex justify-between text-[#74685F]">
                    <span>{quantity} × ${(priceCents(selected[index]) / 100).toFixed(2)}</span>
                    <strong>Subtotal ${(quantity * priceCents(selected[index]) / 100).toFixed(2)}</strong>
                  </div>
                </div>
              ))}
            </div>

            {/* =========================================================================
                BLOQUE 4: PAGO Y CONSENTIMIENTO (Secciones 11, 12, 13)
               ========================================================================= */}
            <div className="p-4 bg-white border border-[#EAE3D9] rounded-2xl space-y-4 shadow-2xs">
              <span className="text-xs font-bold text-[#524B43] uppercase tracking-wider block">
                4. Pago y Consentimiento
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Método de pago */}
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">
                    Método de pago previsto *
                  </label>
                  {loadingOffers ? <div className="h-10 rounded-lg bg-[#EAE3D9] motion-safe:animate-pulse" /> :
                  <Dropdown label="Método de pago" value={selectedPaymentMethodId} onChange={setSelectedPaymentMethodId}
                    options={paymentMethods.map(pm => ({ value: pm.catalog_item_id, label: pm.name }))} />}
                </div>

                {/* Estado inicial de lectura (Sección 12) */}
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">
                    Estado inicial por producto
                  </label>
                  <div className="px-3 py-2 text-xs bg-[#F2EDE4]/50 border border-[#DDD5C7] rounded-xl text-[#231F1C] font-semibold flex items-center justify-between">
                    <span>PEDIDO</span>
                  </div>
                </div>
              </div>

              {/* Casilla vinculada a marketing_opt_in (Sección 13) */}
              <div className="pt-2 border-t border-[#F2EDE4]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={marketingOptIn}
                    onChange={(e) => setMarketingOptIn(e.target.checked)}
                    className="w-4 h-4 mt-0.5 text-[#9C4A28] rounded border-[#DDD5C7] focus:ring-[#9C4A28]"
                  />
                  <span className="text-xs text-[#524B43] leading-relaxed">
                    Desea recibir comunicaciones de marketing
                  </span>
                </label>
              </div>
            </div>

            {/* BOTONES DE ACCIÓN (Sección 14) */}
            <div className="pt-3 border-t border-[#EAE3D9] flex items-center gap-3">
              <button
                type="button"
                onClick={attemptClose}
                disabled={submitting}
                className="flex-1 px-4 py-2.5 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting || !canSave}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] rounded-xl hover:bg-[#853E20] transition-colors cursor-pointer shadow-xs disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Creando pedido en Supabase...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Crear pedido</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Modal de confirmación al salir con datos ingresados */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowExitConfirm(false);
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
              Hay datos ingresados en el formulario, ¿De verdad quiere salir?
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors cursor-pointer"
              >
                NO
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  resetForm();
                  onClose();
                }}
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

export const NewOrderModal: React.FC<NewOrderModalProps> = (props) => {
  return (
    <ErrorBoundary fallbackTitle="Error en el modal de Nuevo Pedido">
      {props.isOpen && <NewOrderModalContent {...props} />}
    </ErrorBoundary>
  );
};
