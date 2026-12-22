/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Offer, EditOfferFormData } from '../types';
import { useGrazingStore } from '../services/store';
import { frontendApiClient } from '../services/apiClient';
import { ScreenSkeleton } from './ScreenSkeleton';
import { ConfirmActionModal } from './ConfirmActionModal';
import { EditOfferModal } from './EditOfferModal';
import {
  Plus,
  Clock,
  Calendar,
  CheckCircle2,
  Eye,
  X,
  Check,
  AlertCircle,
  ShoppingBag,
  DollarSign,
  UtensilsCrossed,
  AlertTriangle,
  RefreshCw,
  PowerOff,
  Edit2,
} from 'lucide-react';

interface OffersViewProps {
  onOfferUpdated?: () => void;
}

/**
 * Formatea fechas a hora local de Ecuador (America/Guayaquil, UTC-5)
 * en formato legible dd/MM/yyyy HH:mm
 */
const formatEcuadorDateTime = (isoString?: string): string => {
  if (!isoString) return '-';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;

    const parts = new Intl.DateTimeFormat('es-EC', {
      timeZone: 'America/Guayaquil',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(d);

    const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
    let hour = get('hour');
    if (hour === '24') hour = '00';
    return `${get('day')}/${get('month')}/${get('year')} ${hour}:${get('minute')}`;
  } catch {
    return isoString;
  }
};

export const OffersView: React.FC<OffersViewProps> = ({ onOfferUpdated }) => {
  const { currentOperator } = useGrazingStore();

  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fecha actual (YYYY-MM-DD en hora local de Ecuador / sistema)
  const todayStr = useMemo(() => {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('es-EC', {
      timeZone: 'America/Guayaquil',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  }, []);

  const [dateFilter, setDateFilter] = useState<string>(todayStr);

  const [showNewOfferModal, setShowNewOfferModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal Editar Oferta
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [offerToActivate, setOfferToActivate] = useState<Offer | null>(null);
  const [activating, setActivating] = useState(false);
  const [activationError, setActivationError] = useState<string | null>(null);

  // Modal Desactivar Oferta (ConfirmActionModal)
  const [offerToDeactivate, setOfferToDeactivate] = useState<Offer | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const [deactivationError, setDeactivationError] = useState<string | null>(null);

  const [viewingOffer, setViewingOffer] = useState<Offer | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  const initialOfferForm = {
    offer_code: '',
    product_name: '',
    unit_price: 4.00,
    order_cutoff_date: '',
    order_cutoff_time: '18:00',
    delivery_date: '',
    delivery_time: '12:00',
    activate_immediately: true,
  };

  const [formData, setFormData] = useState(initialOfferForm);

  const hasEnteredOfferData = Boolean(
    formData.offer_code.trim() ||
    formData.product_name.trim() ||
    formData.order_cutoff_date ||
    formData.delivery_date
  );

  const resetOfferForm = () => {
    setFormData(initialOfferForm);
    setFormError(null);
    setShowExitConfirm(false);
    setCreating(false);
  };

  const attemptCloseNewOffer = () => {
    if (hasEnteredOfferData) {
      setShowExitConfirm(true);
    } else {
      resetOfferForm();
      setShowNewOfferModal(false);
    }
  };

  const handleConfirmExit = () => {
    setShowExitConfirm(false);
    resetOfferForm();
    setShowNewOfferModal(false);
  };

  const handleCancelExit = () => {
    setShowExitConfirm(false);
  };

  // Carga desde endpoint real GET /api/offers?date=YYYY-MM-DD
  const fetchOffers = useCallback(async (targetDate?: string) => {
    setLoading(true);
    setError(null);
    const dateParam = targetDate !== undefined ? targetDate : dateFilter;

    try {
      const offersRes = await frontendApiClient.getOffers({
        date: dateParam ? dateParam.trim() : undefined,
      });

      if (offersRes && offersRes.success && Array.isArray(offersRes.data)) {
        setOffers(offersRes.data);
      } else {
        const msg = offersRes?.error?.message || 'Error al obtener el catálogo de ofertas.';
        setError(msg);
        setOffers([]);
      }
    } catch (err: any) {
      const msg = err?.message || 'Error de conexión al cargar ofertas.';
      setError(msg);
      setOffers([]);
    } finally {
      setLoading(false);
    }
  }, [dateFilter]);

  useEffect(() => {
    fetchOffers(dateFilter);
  }, [dateFilter, fetchOffers]);

  // Escape key handling for all modals in OffersView
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showExitConfirm) {
          setShowExitConfirm(false);
        } else if (showNewOfferModal) {
          attemptCloseNewOffer();
        } else if (isEditModalOpen) {
          setIsEditModalOpen(false);
          setEditingOffer(null);
        } else if (offerToActivate) {
          setOfferToActivate(null);
        } else if (offerToDeactivate) {
          setOfferToDeactivate(null);
        } else if (viewingOffer) {
          setViewingOffer(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showExitConfirm, showNewOfferModal, isEditModalOpen, offerToActivate, offerToDeactivate, viewingOffer, hasEnteredOfferData]);

  // Identificar oferta activa del backend (is_active === true)
  const activeOffer = useMemo(() => {
    return offers.find((o) => Boolean(o.is_active)) || null;
  }, [offers]);

  // Logging para verificación de fuente en consola (DevTools)
  useEffect(() => {
    if (!loading && !error) {
      console.log('[Offers] source: SUPABASE');
      console.log('[Offers] activeOffer:', activeOffer);
      console.log('[Offers] offers:', offers);
    }
  }, [loading, error, activeOffer, offers]);

  // 1. POST /api/offers - Creación de nueva oferta (contrato PostgREST/Supabase)
  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.product_name.trim()) {
      setFormError('Por favor ingresa el nombre del producto.');
      return;
    }
    const price = Number(formData.unit_price);
    if (isNaN(price) || price <= 0) {
      setFormError('El precio unitario debe ser mayor a 0.');
      return;
    }
    if (!formData.order_cutoff_date || !formData.delivery_date) {
      setFormError('Por favor selecciona las fechas límite de pedidos y entrega.');
      return;
    }

    setCreating(true);

    try {
      // Las fechas se convierten estrictamente a ISO-8601 con offset local de Ecuador (-05:00)
      const order_cutoff_at = `${formData.order_cutoff_date}T${formData.order_cutoff_time}:00-05:00`;
      const delivery_at = `${formData.delivery_date}T${formData.delivery_time}:00-05:00`;

      const response = await frontendApiClient.createOffer({
        offer_code: formData.offer_code.trim() || undefined,
        product_name: formData.product_name.trim(),
        unit_price: price,
        order_cutoff_at,
        delivery_at,
        is_active: formData.activate_immediately,
      });

      if (!response || !response.success || !response.data?.offer_id) {
        setFormError(response?.error?.message || 'Error al crear la nueva oferta en la base de datos.');
        setCreating(false);
        return;
      }

      // Éxito: cerrar modal, limpiar formulario y recargar ofertas y dashboard
      setShowNewOfferModal(false);
      resetOfferForm();
      await fetchOffers(dateFilter);
      onOfferUpdated?.();

      const createdCode = response.data?.offer_code || response.data?.offer_id || '';
      setFeedbackToast(
        `Oferta ${createdCode} creada exitosamente.`
      );
      setTimeout(() => setFeedbackToast(null), 4500);
    } catch (err: any) {
      setFormError(err?.message || 'Error de conexión al crear la oferta.');
    } finally {
      setCreating(false);
    }
  };

  // 2. PATCH /api/offers/:id - Edición de oferta existente
  const handleSaveEditOffer = async (
    offerId: string,
    data: EditOfferFormData
  ): Promise<boolean> => {
    try {
      const response = await frontendApiClient.updateOffer(offerId, data);
      if (response && response.success) {
        setFeedbackToast(`Oferta "${data.product_name}" actualizada exitosamente.`);
        setTimeout(() => setFeedbackToast(null), 4500);
        await fetchOffers(dateFilter);
        onOfferUpdated?.();
        return true;
      } else {
        const msg = response?.error?.message || 'Error al actualizar la oferta en Supabase.';
        setFeedbackToast(msg);
        setTimeout(() => setFeedbackToast(null), 4500);
        return false;
      }
    } catch (err: any) {
      setFeedbackToast(err?.message || 'Error de conexión al actualizar oferta.');
      setTimeout(() => setFeedbackToast(null), 4500);
      return false;
    }
  };

  // 3. POST /api/offers/:id/activate - Activación de oferta
  const confirmActivation = async () => {
    if (!offerToActivate) return;
    setActivating(true);
    setActivationError(null);

    try {
      const response = await frontendApiClient.activateOffer(offerToActivate.offer_id);

      if (!response || !response.success) {
        setActivationError(
          response?.error?.message || 'Error al activar la oferta en el servidor.'
        );
        setActivating(false);
        return;
      }

      const activatedCode = offerToActivate.offer_code || offerToActivate.offer_id;
      setOfferToActivate(null);
      await fetchOffers(dateFilter);
      onOfferUpdated?.();

      setFeedbackToast(`Oferta ${activatedCode} activada exitosamente.`);
      setTimeout(() => setFeedbackToast(null), 4500);
    } catch (err: any) {
      setActivationError(err?.message || 'Error de conexión al activar la oferta.');
    } finally {
      setActivating(false);
    }
  };

  // 4. PATCH /api/offers/:id (o /offers?offer_id=eq.<UUID>) con is_active: false - Desactivación de oferta
  const confirmDeactivation = async () => {
    if (!offerToDeactivate) return;
    setDeactivating(true);
    setDeactivationError(null);

    try {
      const response = await frontendApiClient.deactivateOffer(offerToDeactivate.offer_id);

      if (!response || !response.success) {
        setDeactivationError(
          response?.error?.message || 'Error al desactivar la oferta en el servidor.'
        );
        setDeactivating(false);
        return;
      }

      const deactivatedName = offerToDeactivate.product_name || offerToDeactivate.offer_code || 'Oferta';
      setOfferToDeactivate(null);
      await fetchOffers(dateFilter);
      onOfferUpdated?.();

      setFeedbackToast(`Oferta "${deactivatedName}" desactivada exitosamente.`);
      setTimeout(() => setFeedbackToast(null), 4500);
    } catch (err: any) {
      setDeactivationError(err?.message || 'Error de conexión al desactivar la oferta.');
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* Toast de confirmación de operación */}
      {feedbackToast && (
        <div className="fixed top-18 right-4 z-50 flex items-center gap-3 px-4 py-3 bg-[#231F1C] text-white text-xs rounded-xl shadow-xl border border-[#3A342F] animate-in fade-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
          <span>{feedbackToast}</span>
          <button
            onClick={() => setFeedbackToast(null)}
            className="p-1 hover:bg-white/10 rounded-md transition-colors ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#231F1C]">
            Ofertas
          </h1>
          <p className="text-xs text-[#7A7269] mt-0.5">
            Administración del catálogo, programación de entregas y selección de oferta activa
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Selector de fecha */}
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-[#A3998E] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="pl-7 pr-6 py-1.5 text-xs bg-white border border-[#EAE3D9] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 font-mono shadow-xs"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                title="Ver todas las ofertas (limpiar fecha)"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#7A7269] hover:text-[#231F1C] p-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Botón refrescar */}
          <button
            onClick={() => fetchOffers(dateFilter)}
            title="Refrescar ofertas"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[#EAE3D9] bg-white text-[#524B43] hover:bg-[#FAF8F5] transition-colors cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#7A7269] ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          {/* Botón: Nueva oferta */}
          <button
            onClick={() => {
              setFormError(null);
              setShowNewOfferModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-sm active:scale-[0.99] whitespace-nowrap"
          >
            <span>Nueva oferta</span>
          </button>
        </div>
      </div>

      {/* ESTADO DE CARGA: Skeleton con texto exacto “Trayendo datos del servidor” */}
      {loading && (
        <ScreenSkeleton type="offers" />
      )}

      {/* ESTADO VISIBLE DE ERROR */}
      {!loading && error && (
        <div className="bg-red-50/70 border border-red-200 rounded-2xl p-6 sm:p-8 text-center space-y-3 shadow-xs">
          <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h3 className="font-serif font-bold text-base text-[#231F1C]">
            Error al cargar las ofertas
          </h3>
          <p className="text-xs text-red-700 max-w-md mx-auto leading-relaxed">
            {error}
          </p>
          <div className="pt-2">
            <button
              onClick={() => fetchOffers(dateFilter)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      )}

      {/* CONTENIDO PRINCIPAL */}
      {!loading && !error && (
        <>
          {/* SECCIÓN A: OFERTA ACTIVA */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
                Oferta Activa en el Sistema
              </span>
            </div>

            {activeOffer ? (
              <div className="bg-white border-2 border-[#9C4A28] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6 relative overflow-hidden">
                {/* Cabecera con badge OFERTA ACTIVA y offer_code */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#9C4A28] text-white shadow-xs">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      OFERTA ACTIVA
                    </span>
                    {/* Acciones de la oferta activa */}
                    <div className="flex items-center gap-2">
                      {activeOffer.offer_code && (
                        <span className="font-mono text-xs font-bold text-[#7A7269] bg-[#FAF8F5] px-2.5 py-1 rounded-md border border-[#EAE3D9]">
                          {activeOffer.offer_code}
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setEditingOffer(activeOffer);
                          setIsEditModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-[#524B43] bg-white hover:bg-[#FAF8F5] border border-[#DDD5C7] rounded-md transition-colors cursor-pointer shadow-2xs"
                        title="Editar campos de esta oferta"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-[#7A7269]" />
                        <span>Editar</span>
                      </button>
                      <button
                        onClick={() => {
                          setDeactivationError(null);
                          setOfferToDeactivate(activeOffer);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-[#B91C1C] bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors cursor-pointer"
                        title="Desactivar esta oferta"
                      >
                        <PowerOff className="w-3.5 h-3.5" />
                        <span>Desactivar</span>
                      </button>
                    </div>
                  </div>

                  <span className="text-xs text-[#7A7269] font-mono">
                    Creada el: {formatEcuadorDateTime(activeOffer.created_at)}
                  </span>
                </div>

                {/* Nombre del producto y precio unitario */}
                <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#231F1C] text-balance">
                      {activeOffer.product_name}
                    </h2>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="font-mono text-3xl font-bold text-[#231F1C] tabular-nums">
                        ${Number(activeOffer.unit_price).toFixed(2)}
                      </span>
                      <span className="text-xs text-[#7A7269]">por porción / unidad</span>
                    </div>
                  </div>

                  {/* Fechas de corte y entrega */}
                  <div className="space-y-2 text-xs sm:text-sm text-[#524B43] bg-[#FAF8F5] p-4 rounded-xl border border-[#EAE3D9] shrink-0 min-w-[280px]">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#9C4A28] shrink-0" />
                      <span>
                        Pedidos hasta (cutoff):{' '}
                        <strong className="font-mono font-medium text-[#231F1C]">
                          {formatEcuadorDateTime(activeOffer.order_cutoff_at)}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#9C4A28] shrink-0" />
                      <span>
                        Entrega (delivery):{' '}
                        <strong className="font-mono font-medium text-[#231F1C]">
                          {formatEcuadorDateTime(activeOffer.delivery_at)}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Métricas si existen */}
                {activeOffer.metrics && (
                  <div className="pt-4 border-t border-[#F2EDE4]">
                    <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider block mb-2">
                      Métricas de la oferta
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-white border border-[#EAE3D9] flex items-center justify-center text-[#9C4A28] shrink-0">
                          <ShoppingBag className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[11px] text-[#7A7269] block">Pedidos asociados</span>
                          <span className="font-mono text-xl font-bold text-[#231F1C] tabular-nums">
                            {activeOffer.metrics.total_orders ?? 0}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-white border border-[#EAE3D9] flex items-center justify-center text-[#9C4A28] shrink-0">
                          <UtensilsCrossed className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[11px] text-[#7A7269] block">Platos solicitados</span>
                          <span className="font-mono text-xl font-bold text-[#231F1C] tabular-nums">
                            {activeOffer.metrics.total_quantity ?? 0}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-white border border-[#EAE3D9] flex items-center justify-center text-[#15803D] shrink-0">
                          <DollarSign className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[11px] text-[#7A7269] block">Venta total</span>
                          <span className="font-mono text-xl font-bold text-[#231F1C] tabular-nums">
                            ${Number(activeOffer.metrics.total_sales ?? 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Empty state cuando no hay oferta activa */
              <div className="bg-white border border-dashed border-[#DDD5C7] rounded-2xl p-8 sm:p-10 text-center space-y-4 shadow-xs">
                <div className="w-12 h-12 rounded-full bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center mx-auto">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-base sm:text-lg text-[#231F1C]">
                    No hay ofertas activas en el momento
                  </h3>
                  <p className="text-xs text-[#7A7269] max-w-sm mx-auto">
                    Para comenzar a recibir pedidos, crea una nueva oferta o activa una existente del catálogo.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    onClick={() => {
                      setFormError(null);
                      setShowNewOfferModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs active:scale-[0.99]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Crear oferta</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* SECCIÓN B: LISTADO HISTÓRICO DE OFERTAS */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-[#231F1C]">
                Listado de Ofertas
              </h3>
              <span className="text-xs text-[#7A7269]">
                {offers.length} {offers.length === 1 ? 'oferta en catálogo' : 'ofertas en catálogo'}
              </span>
            </div>

            {offers.length === 0 ? (
              <div className="bg-white border border-[#EAE3D9] rounded-2xl p-8 text-center text-[#7A7269] text-xs">
                No hay ofertas registradas en el catálogo.
              </div>
            ) : (
              <>
                {/* Tabla Desktop */}
                <div className="hidden md:block bg-white border border-[#EAE3D9] rounded-2xl overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF8F5] border-b border-[#EAE3D9] text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider">
                        <th className="py-3.5 px-4">Código</th>
                        <th className="py-3.5 px-4">Producto</th>
                        <th className="py-3.5 px-3 text-right">Precio unit.</th>
                        <th className="py-3.5 px-4">Pedidos hasta</th>
                        <th className="py-3.5 px-4">Entrega</th>
                        <th className="py-3.5 px-3 text-center">Estado</th>
                        <th className="py-3.5 px-4">Creada</th>
                        <th className="py-3.5 px-4 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2EDE4] text-xs">
                      {offers.map((offer) => {
                        const isActive = Boolean(offer.is_active);

                        return (
                          <tr
                            key={offer.offer_id}
                            className={`transition-colors hover:bg-[#FAF8F5] ${
                              isActive ? 'bg-[#FAF6F0]/60' : ''
                            }`}
                          >
                            {/* offer_code */}
                            <td className="py-4 px-4 font-mono font-bold text-[#231F1C] whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span>{offer.offer_code || '—'}</span>
                                {isActive && (
                                  <span
                                    className="w-2 h-2 rounded-full bg-[#9C4A28]"
                                    title="Oferta activa actual"
                                  />
                                )}
                              </div>
                            </td>

                            {/* product_name */}
                            <td className="py-4 px-4 font-medium text-[#231F1C]">
                              {offer.product_name}
                            </td>

                            {/* unit_price */}
                            <td className="py-4 px-3 text-right font-mono font-bold text-[#231F1C] tabular-nums whitespace-nowrap">
                              ${Number(offer.unit_price).toFixed(2)}
                            </td>

                            {/* order_cutoff_at */}
                            <td className="py-4 px-4 font-mono text-[#524B43] text-[11px] whitespace-nowrap">
                              {formatEcuadorDateTime(offer.order_cutoff_at)}
                            </td>

                            {/* delivery_at */}
                            <td className="py-4 px-4 font-mono text-[#524B43] text-[11px] whitespace-nowrap">
                              {formatEcuadorDateTime(offer.delivery_at)}
                            </td>

                            {/* is_active */}
                            <td className="py-4 px-3 text-center whitespace-nowrap">
                              {isActive ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF4ED] text-[#9C4A28] border border-[#F3E5D8]">
                                  Activa
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium text-[#7A7269] bg-[#FAF8F5] border border-[#EAE3D9]">
                                  Inactiva
                                </span>
                              )}
                            </td>

                            {/* created_at */}
                            <td className="py-4 px-4 font-mono text-[#7A7269] text-[11px] whitespace-nowrap">
                              {formatEcuadorDateTime(offer.created_at)}
                            </td>

                            {/* Acciones */}
                            <td className="py-4 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                {/* Botón Ver */}
                                <button
                                  onClick={() => setViewingOffer(offer)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-lg hover:bg-[#F2EDE4] transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#7A7269]" />
                                  <span>Ver</span>
                                </button>

                                {/* Botón Editar */}
                                <button
                                  onClick={() => {
                                    setEditingOffer(offer);
                                    setIsEditModalOpen(true);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-lg hover:bg-[#F2EDE4] transition-colors cursor-pointer"
                                  title="Editar campos de la oferta"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-[#7A7269]" />
                                  <span>Editar</span>
                                </button>

                                {/* Botón Activar / Desactivar */}
                                {isActive ? (
                                  <button
                                    onClick={() => {
                                      setDeactivationError(null);
                                      setOfferToDeactivate(offer);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer"
                                    title="Desactivar esta oferta"
                                  >
                                    <PowerOff className="w-3.5 h-3.5" />
                                    <span>Desactivar</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setActivationError(null);
                                      setOfferToActivate(offer);
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#231F1C] hover:bg-[#9C4A28] rounded-lg transition-colors cursor-pointer shadow-xs"
                                  >
                                    <span>Activar</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Tarjetas Mobile */}
                <div className="md:hidden space-y-3">
                  {offers.map((offer) => {
                    const isActive = Boolean(offer.is_active);

                    return (
                      <div
                        key={offer.offer_id}
                        className={`bg-white border rounded-2xl p-4 shadow-xs space-y-3 transition-colors ${
                          isActive
                            ? 'border-[#9C4A28] ring-1 ring-[#9C4A28]/20'
                            : 'border-[#EAE3D9]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs text-[#231F1C]">
                              {offer.offer_code || '—'}
                            </span>
                            {isActive ? (
                              <span className="text-[10px] font-bold text-[#9C4A28] bg-[#FBF5F0] px-2 py-0.5 rounded-full border border-[#F3E5D8]">
                                ACTIVA
                              </span>
                            ) : (
                              <span className="text-[10px] font-medium text-[#7A7269] bg-[#FAF8F5] px-2 py-0.5 rounded-full border border-[#EAE3D9]">
                                INACTIVA
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-base font-bold text-[#231F1C] tabular-nums">
                            ${Number(offer.unit_price).toFixed(2)}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-semibold text-sm text-[#231F1C]">
                            {offer.product_name}
                          </h4>
                        </div>

                        <div className="text-xs text-[#524B43] bg-[#FAF8F5] p-2.5 rounded-xl border border-[#F2EDE4] space-y-1">
                          <p>
                            <span className="text-[#7A7269]">Cierre (cutoff):</span>{' '}
                            <strong className="font-mono font-medium text-[#231F1C]">
                              {formatEcuadorDateTime(offer.order_cutoff_at)}
                            </strong>
                          </p>
                          <p>
                            <span className="text-[#7A7269]">Entrega:</span>{' '}
                            <strong className="font-mono font-medium text-[#231F1C]">
                              {formatEcuadorDateTime(offer.delivery_at)}
                            </strong>
                          </p>
                          <p>
                            <span className="text-[#7A7269]">Creada:</span>{' '}
                            <strong className="font-mono font-medium text-[#524B43]">
                              {formatEcuadorDateTime(offer.created_at)}
                            </strong>
                          </p>
                        </div>

                        {/* Acciones */}
                        <div className="pt-2 border-t border-[#F2EDE4] flex items-center justify-between gap-2">
                          <button
                            onClick={() => setViewingOffer(offer)}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#7A7269]" />
                            <span>Ver</span>
                          </button>

                          <button
                            onClick={() => {
                              setEditingOffer(offer);
                              setIsEditModalOpen(true);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors"
                            title="Editar oferta"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-[#7A7269]" />
                            <span>Editar</span>
                          </button>

                          {isActive ? (
                            <button
                              onClick={() => {
                                setDeactivationError(null);
                                setOfferToDeactivate(offer);
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#B91C1C] bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-colors cursor-pointer"
                            >
                              <PowerOff className="w-3.5 h-3.5" />
                              <span>Desactivar</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setActivationError(null);
                                setOfferToActivate(offer);
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1 py-2 text-xs font-semibold text-white bg-[#231F1C] hover:bg-[#9C4A28] rounded-xl transition-colors shadow-xs"
                            >
                              <span>Activar</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </>
      )}

      {/* MODAL: NUEVA OFERTA */}
      {showNewOfferModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              attemptCloseNewOffer();
            }
          }}
        >
          <div
            className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl w-full max-w-lg shadow-2xl my-auto overflow-hidden animate-in fade-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#EAE3D9] flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-bold text-lg text-[#231F1C]">
                  Nueva Oferta
                </h3>
              </div>
              <button
                onClick={attemptCloseNewOffer}
                className="p-1.5 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-lg cursor-pointer"
                title="Cerrar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOffer} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* 0. offer_code (formato OFFER-YYYYMM-###) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#524B43]">
                    Código de Oferta (offer_code)
                  </label>
                  <span className="text-[11px] font-mono text-[#7A7269]">
                    Formato: OFFER-YYYYMM-###
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="Ej. OFFER-202607-001 (opcional)"
                  value={formData.offer_code}
                  onChange={(e) =>
                    setFormData({ ...formData, offer_code: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                />
              </div>

              {/* 1. product_name */}
              <div>
                <label className="block text-xs font-medium text-[#524B43] mb-1">
                  Nombre del Producto (product_name) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Seco de Pollo Criollo, Tabla Degustación..."
                  value={formData.product_name}
                  onChange={(e) =>
                    setFormData({ ...formData, product_name: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                />
              </div>

              {/* 2. unit_price */}
              <div>
                <label className="block text-xs font-medium text-[#524B43] mb-1">
                  Precio Unitario (unit_price en USD) *
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0.50"
                  required
                  value={formData.unit_price}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      unit_price: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 tabular-nums"
                />
              </div>

              {/* 3. order_cutoff_at */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#524B43]">
                  Límite de Pedidos (order_cutoff_at) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="date"
                    required
                    value={formData.order_cutoff_date}
                    onChange={(e) =>
                      setFormData({ ...formData, order_cutoff_date: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                  <input
                    type="time"
                    required
                    value={formData.order_cutoff_time}
                    onChange={(e) =>
                      setFormData({ ...formData, order_cutoff_time: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 font-mono"
                  />
                </div>
              </div>

              {/* 4. delivery_at */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#524B43]">
                  Fecha y Hora de Entrega (delivery_at) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="date"
                    required
                    value={formData.delivery_date}
                    onChange={(e) =>
                      setFormData({ ...formData, delivery_date: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                  />
                  <input
                    type="time"
                    required
                    value={formData.delivery_time}
                    onChange={(e) =>
                      setFormData({ ...formData, delivery_time: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 font-mono"
                  />
                </div>
              </div>

              {/* 5. activar inmediatamente */}
              <div className="pt-2 flex items-center gap-2.5">
                <input
                  type="checkbox"
                  id="activate_immediately"
                  checked={formData.activate_immediately}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      activate_immediately: e.target.checked,
                    })
                  }
                  className="w-4 h-4 text-[#9C4A28] rounded border-[#DDD5C7] focus:ring-[#9C4A28] cursor-pointer"
                />
                <label
                  htmlFor="activate_immediately"
                  className="text-xs font-medium text-[#231F1C] cursor-pointer select-none"
                >
                  Activar inmediatamente como la oferta activa en el sistema
                </label>
              </div>

              {/* Acciones del Formulario */}
              <div className="pt-3 border-t border-[#EAE3D9] flex items-center gap-3">
                <button
                  type="button"
                  onClick={attemptCloseNewOffer}
                  disabled={creating}
                  className="flex-1 px-4 py-2.5 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-lg hover:bg-[#F2EDE4] cursor-pointer disabled:opacity-60"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] rounded-lg hover:bg-[#853E20] cursor-pointer shadow-xs disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  <span>{creating ? 'Guardando...' : 'Crear Oferta'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal when there are entered data in New Offer */}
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

      {/* MODAL DE CONFIRMACIÓN: ACTIVAR OFERTA
          Mensaje requerido: “¿Deseas establecer esta oferta como la oferta activa?” */}
      {offerToActivate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !activating) {
              setOfferToActivate(null);
            }
          }}
        >
          <div
            className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-in fade-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-base text-[#231F1C]">
                  Activar Oferta
                </h3>
                <span className="text-xs text-[#7A7269]">
                  Operador: {currentOperator}
                </span>
              </div>
            </div>

            {activationError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{activationError}</span>
              </div>
            )}

            <div className="p-3.5 bg-white border border-[#EAE3D9] rounded-xl text-xs space-y-1">
              <p className="font-medium text-[#231F1C] text-sm">{offerToActivate.product_name}</p>
              <div className="flex items-center gap-2 text-[#7A7269]">
                <span className="font-mono">{offerToActivate.offer_code || 'Oferta'}</span>
                <span>·</span>
                <span className="font-mono font-bold text-[#231F1C]">
                  ${Number(offerToActivate.unit_price).toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#524B43]">
              ¿Deseas establecer esta oferta como la oferta activa?
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setOfferToActivate(null)}
                disabled={activating}
                className="flex-1 px-4 py-2.5 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] cursor-pointer disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmActivation}
                disabled={activating}
                className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs disabled:opacity-60"
              >
                {activating ? 'Activando...' : 'Sí, activar oferta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL REUSABLE DE CONFIRMACIÓN: DESACTIVAR OFERTA */}
      <ConfirmActionModal
        open={Boolean(offerToDeactivate)}
        title="Desactivar Oferta"
        message={`¿Estás seguro de que deseas desactivar la oferta "${offerToDeactivate?.product_name || 'seleccionada'}"? Los clientes no podrán seleccionarla hasta que vuelva a ser activada.`}
        confirmLabel="Sí, desactivar"
        cancelLabel="Cancelar"
        isLoading={deactivating}
        variant="danger"
        onConfirm={confirmDeactivation}
        onCancel={() => {
          if (!deactivating) {
            setOfferToDeactivate(null);
            setDeactivationError(null);
          }
        }}
      />

      {/* MODAL: EDITAR OFERTA */}
      <EditOfferModal
        offer={editingOffer}
        open={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingOffer(null);
        }}
        onSave={handleSaveEditOffer}
      />

      {/* MODAL: VER DETALLE DE UNA OFERTA */}
      {viewingOffer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setViewingOffer(null);
            }
          }}
        >
          <div
            className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl w-full max-w-lg shadow-2xl my-auto overflow-hidden animate-in fade-in duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#EAE3D9] flex items-center justify-between bg-white">
              <div>
                <span className="text-[11px] font-mono font-bold text-[#7A7269]">
                  {viewingOffer.offer_code || 'Oferta'}
                </span>
                <h3 className="font-serif font-bold text-lg text-[#231F1C]">
                  {viewingOffer.product_name}
                </h3>
              </div>
              <button
                onClick={() => setViewingOffer(null)}
                className="p-1.5 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between p-3 bg-white border border-[#EAE3D9] rounded-xl">
                <span className="text-[#7A7269]">Precio unitario:</span>
                <span className="font-mono text-lg font-bold text-[#231F1C]">
                  ${Number(viewingOffer.unit_price).toFixed(2)}
                </span>
              </div>

              <div className="space-y-2 p-3 bg-white border border-[#EAE3D9] rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7269]">Cierre de pedidos (cutoff):</span>
                  <span className="font-mono font-medium text-[#231F1C]">
                    {formatEcuadorDateTime(viewingOffer.order_cutoff_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7269]">Fecha de entrega:</span>
                  <span className="font-mono font-medium text-[#231F1C]">
                    {formatEcuadorDateTime(viewingOffer.delivery_at)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7269]">Registrada en sistema:</span>
                  <span className="font-mono text-[#524B43]">
                    {formatEcuadorDateTime(viewingOffer.created_at)}
                  </span>
                </div>
              </div>

              {/* Métricas de la oferta */}
              <div className="p-3 bg-white border border-[#EAE3D9] rounded-xl space-y-2">
                <span className="font-semibold text-[#524B43] uppercase tracking-wider block">
                  Métricas de la oferta
                </span>
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="p-2 bg-[#FAF8F5] rounded-lg">
                    <span className="text-[#7A7269] block text-[10px]">Pedidos</span>
                    <span className="font-mono font-bold text-sm text-[#231F1C]">
                      {viewingOffer.metrics?.total_orders ?? 0}
                    </span>
                  </div>
                  <div className="p-2 bg-[#FAF8F5] rounded-lg">
                    <span className="text-[#7A7269] block text-[10px]">Platos</span>
                    <span className="font-mono font-bold text-sm text-[#9C4A28]">
                      {viewingOffer.metrics?.total_quantity ?? 0}
                    </span>
                  </div>
                  <div className="p-2 bg-[#FAF8F5] rounded-lg">
                    <span className="text-[#7A7269] block text-[10px]">Venta Total</span>
                    <span className="font-mono font-bold text-sm text-[#15803D]">
                      ${Number(viewingOffer.metrics?.total_sales ?? 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  onClick={() => setViewingOffer(null)}
                  className="px-4 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  onClick={() => {
                    const off = viewingOffer;
                    setViewingOffer(null);
                    setEditingOffer(off);
                    setIsEditModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5 text-[#7A7269]" />
                  <span>Editar</span>
                </button>
                {!(viewingOffer as any).is_active && (
                  <button
                    onClick={() => {
                      const off = viewingOffer;
                      setViewingOffer(null);
                      setOfferToActivate(off);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] rounded-xl hover:bg-[#853E20] cursor-pointer"
                  >
                    Activar esta oferta
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
