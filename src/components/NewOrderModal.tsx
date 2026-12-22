/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Offer, Customer, CatalogItem } from '../types';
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

const DEFAULT_STATUS_ID = '553b3ecf-5dce-4abc-a586-f90dbe11426d'; // PEDIDO -> Pedido recibido

export const NewOrderModalContent: React.FC<NewOrderModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  // 1. OFERTAS ACTIVAS (Sección 8)
  const [activeOffers, setActiveOffers] = useState<Offer[]>([]);
  const [selectedOfferId, setSelectedOfferId] = useState<string>('');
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
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');

  // 4. MÉTODOS DE PAGO Y CATÁLOGO (Sección 11)
  const [paymentMethods, setPaymentMethods] = useState<CatalogItem[]>([]);
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>('f87358d3-5cb9-4b6f-af76-a1acb684a178'); // Efectivo por defecto

  // 5. CONSENTIMIENTO (Sección 13: Comienza desmarcada en false)
  const [marketingOptIn, setMarketingOptIn] = useState<boolean>(false);

  // ESTADO DE ENVÍO Y CONFIRMACIÓN (Sección 14)
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);

  // Carga inicial de ofertas activas y catálogos de pago al abrir el modal
  const loadInitialData = useCallback(async () => {
    setLoadingOffers(true);
    setOffersError(null);

    try {
      // 1. Cargar ofertas activas (GET /offers?is_active=eq.true)
      const offersRes = await frontendApiClient.getOffers({ is_active: true });
      if (offersRes && offersRes.success && Array.isArray(offersRes.data) && offersRes.data.length > 0) {
        setActiveOffers(offersRes.data);
        setSelectedOfferId(offersRes.data[0].offer_id);
      } else {
        // Fallback directo al endpoint /api/offers/active
        const activeRes = await frontendApiClient.getActiveOffer();
        if (activeRes && activeRes.success && activeRes.data) {
          setActiveOffers([activeRes.data]);
          setSelectedOfferId(activeRes.data.offer_id);
        } else {
          setActiveOffers([]);
        }
      }

      // 2. Cargar métodos de pago (catalog_type_id: fcdd2a7e-fb91-4b11-8dc3-10b9fae2a300)
      const paymentsRes = await frontendApiClient.getCatalogItems('fcdd2a7e-fb91-4b11-8dc3-10b9fae2a300');
      if (paymentsRes && paymentsRes.success && Array.isArray(paymentsRes.data) && paymentsRes.data.length > 0) {
        setPaymentMethods(paymentsRes.data);
        setSelectedPaymentMethodId(paymentsRes.data[0].catalog_item_id);
      }
    } catch (err: any) {
      setOffersError(err?.message || 'Error de conexión al cargar datos iniciales.');
    } finally {
      setLoadingOffers(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadInitialData();
    }
  }, [isOpen, loadInitialData]);

  // Oferta actualmente seleccionada
  const selectedOffer = useMemo(() => {
    return activeOffers.find((o) => o.offer_id === selectedOfferId) || activeOffers[0] || null;
  }, [activeOffers, selectedOfferId]);

  // Precio unitario y total calculados según oferta seleccionada
  const unitPrice = selectedOffer ? Number(selectedOffer.unit_price || 0) : 0;
  const totalAmount = Math.round(quantity * unitPrice * 100) / 100;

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
    notes.trim() ||
    quantity !== 1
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
    setQuantity(1);
    setNotes('');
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
    if (!selectedOffer) {
      setSubmitError('No hay una oferta activa seleccionada.');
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

        // 2. Después búscalo por el número de teléfono
        const searchAfterCreateRes = await frontendApiClient.searchCustomerByPhone(phoneToUse);

        // 3. Al encontrarlo obtienes el customer_id
        if (
          searchAfterCreateRes &&
          searchAfterCreateRes.success &&
          Array.isArray(searchAfterCreateRes.data) &&
          searchAfterCreateRes.data.length > 0
        ) {
          finalCustomerId = searchAfterCreateRes.data[0].customer_id;
        } else if (createCustRes.data?.customer_id) {
          finalCustomerId = createCustRes.data.customer_id;
        } else {
          setSubmitError('No se pudo encontrar el cliente recién creado por su número de teléfono.');
          setSubmitting(false);
          return;
        }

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

    // Validación 3: Cantidad
    if (quantity < 1) {
      setSubmitError('La cantidad mínima es 1.');
      return;
    }

    // Estructura oficial del payload según sección 7
    const payload = {
      offer_id: selectedOffer.offer_id,
      customer_id: finalCustomerId,
      quantity: quantity,
      unit_price: unitPrice,
      total_amount: totalAmount,
      payment_method_id: selectedPaymentMethodId,
      status_id: DEFAULT_STATUS_ID,
      notes: notes.trim(),
      marketing_opt_in: marketingOptIn,
    };

    setSubmitting(true);

    try {
      const response = await frontendApiClient.createOrder(payload);

      if (!response || !response.success || !response.data || !response.data.order_id) {
        setSubmitError(
          response?.error?.message ||
          'No se pudo registrar el pedido en la base de datos. Verifica los datos e intenta nuevamente.'
        );
        setSubmitting(false);
        return;
      }

      // Éxito confirmado por el servidor y registrado en la base de datos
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
                <span className="text-[11px] text-[#7A7269]">
                  Integración directa con Supabase · Estado inicial: Pedido recibido
                </span>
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
          <form onSubmit={handleSubmitOrder} className="p-6 space-y-6 max-h-[76vh] overflow-y-auto">
            {submitError && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <strong>No se pudo crear el pedido:</strong> {submitError}
                </div>
              </div>
            )}

            {/* =========================================================================
                BLOQUE 1: OFERTA (Sección 8)
                GET /offers?select=offer_id,offer_code,product_name,unit_price,order_cutoff_at,delivery_at,is_active,created_at&is_active=eq.true
               ========================================================================= */}
            <div className="p-4 bg-white border border-[#EAE3D9] rounded-2xl space-y-3 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#9C4A28] uppercase tracking-wider">
                  1. Oferta del Pedido
                </span>
                {activeOffers.length > 0 && (
                  <span className="text-[11px] text-[#7A7269]">
                    {activeOffers.length} {activeOffers.length === 1 ? 'oferta activa' : 'ofertas activas'}
                  </span>
                )}
              </div>

              {loadingOffers ? (
                <div className="py-4 text-center text-xs text-[#7A7269] flex items-center justify-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Trayendo ofertas activas...</span>
                </div>
              ) : activeOffers.length === 0 ? (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>No hay ofertas activas disponibles. El envío del pedido está bloqueado.</span>
                </div>
              ) : activeOffers.length === 1 ? (
                // Si hay una sola oferta activa, mostrarla seleccionada
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl">
                  <div>
                    <h4 className="font-semibold text-sm text-[#231F1C]">
                      {selectedOffer?.product_name}
                    </h4>
                    <p className="text-xs text-[#7A7269]">
                      {selectedOffer?.offer_code ? `Código: ${selectedOffer.offer_code} · ` : ''}
                      ID: {selectedOffer?.offer_id}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-lg font-bold text-[#231F1C] tabular-nums">
                      ${unitPrice.toFixed(2)}
                    </span>
                    <span className="text-[11px] text-[#7A7269] block">Precio unitario fijo</span>
                  </div>
                </div>
              ) : (
                // Si hay varias ofertas activas, permitir elegir entre las recibidas
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#524B43]">
                    Selecciona una oferta activa:
                  </label>
                  <select
                    value={selectedOfferId}
                    onChange={(e) => setSelectedOfferId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 cursor-pointer"
                  >
                    {activeOffers.map((off) => (
                      <option key={off.offer_id} value={off.offer_id}>
                        {off.product_name} — ${Number(off.unit_price).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1.5">
                    Cantidad (quantity) *
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="w-9 h-9 flex items-center justify-center bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-sm font-bold text-[#524B43] hover:bg-[#F2EDE4] cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-20 px-2 py-2 text-center text-sm font-mono font-bold bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity(quantity + 1)}
                      className="w-9 h-9 flex items-center justify-center bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-sm font-bold text-[#524B43] hover:bg-[#F2EDE4] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Resumen de precio y total (valores de lectura) */}
                <div className="p-3 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl space-y-1">
                  <div className="flex justify-between text-xs text-[#7A7269]">
                    <span>Precio unitario:</span>
                    <span className="font-mono text-[#231F1C] tabular-nums">${unitPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-baseline pt-1 border-t border-[#F2EDE4]">
                    <span className="text-xs font-semibold text-[#231F1C]">
                      Total ({quantity} × ${unitPrice.toFixed(2)}):
                    </span>
                    <span className="font-mono text-xl font-bold text-[#9C4A28] tabular-nums">
                      ${totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Observaciones (notes) */}
              <div>
                <label className="block text-xs font-medium text-[#524B43] mb-1">
                  Observaciones (notes)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ej. 12 en punto, dejar en garita..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                />
              </div>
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
                    Método de Pago (payment_method_id) *
                  </label>
                  <select
                    value={selectedPaymentMethodId}
                    onChange={(e) => setSelectedPaymentMethodId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 cursor-pointer"
                  >
                    {paymentMethods.map((pm) => (
                      <option key={pm.catalog_item_id} value={pm.catalog_item_id}>
                        {pm.name} ({pm.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Estado inicial de lectura (Sección 12) */}
                <div>
                  <label className="block text-xs font-medium text-[#524B43] mb-1">
                    Estado Inicial del Pedido (status_id)
                  </label>
                  <div className="px-3 py-2 text-xs bg-[#F2EDE4]/50 border border-[#DDD5C7] rounded-xl text-[#231F1C] font-semibold flex items-center justify-between">
                    <span>Pedido recibido</span>
                    <span className="text-[10px] font-mono text-[#7A7269]">
                      553b3ecf...
                    </span>
                  </div>
                  <span className="text-[10px] text-[#7A7269] block mt-0.5">
                    Valor fijo según especificación técnica.
                  </span>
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
                disabled={submitting || activeOffers.length === 0}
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
      <NewOrderModalContent {...props} />
    </ErrorBoundary>
  );
};
