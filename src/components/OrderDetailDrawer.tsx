/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  Order,
  OrderStatus,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_IDS,
  ORDER_STATUS_ID_TO_CODE,
  getOrderCustomerName,
  getOrderSector,
  getOrderBlock,
  getOrderHouse,
  getOrderPhone,
  getOrderEmail,
  getOrderProductName,
  getOrderPaymentMethodName,
  getOrderStatusCode,
  getOrderCodeDisplay,
} from '../types';
import { useGrazingStore } from '../services/store';
import { frontendApiClient, ENABLE_MOCKS } from '../services/apiClient';
import { StatusBadge } from './StatusBadge';
import {
  X,
  Phone,
  Mail,
  MapPin,
  Clock,
  User,
  CheckCircle2,
  Circle,
  ArrowRight,
  Receipt,
  FileText,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react';

interface OrderDetailDrawerProps {
  order: Order | null;
  onClose: () => void;
  onOrderUpdated?: () => void;
}

export const OrderDetailDrawer: React.FC<OrderDetailDrawerProps> = ({
  order,
  onClose,
  onOrderUpdated,
}) => {
  const { updateOrderStatus, currentOperator } = useGrazingStore();

  const [liveOrder, setLiveOrder] = useState<Order | null>(order);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [loadingTimeline, setLoadingTimeline] = useState<boolean>(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Responsive width listener
  const [windowWidth, setWindowWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );

  // Consulta en vivo del pedido y su historial real desde public.order_status_history
  const refreshLiveOrderAndTimeline = useCallback(async (orderId: string) => {
    if (!orderId) return;
    setLoadingTimeline(true);
    setStatusError(null);

    try {
      const [freshOrderRes, freshTimelineRes] = await Promise.all([
        frontendApiClient.getOrder(orderId),
        frontendApiClient.getOrderTimeline(orderId),
      ]);

      if (freshOrderRes && freshOrderRes.success && freshOrderRes.data) {
        setLiveOrder(freshOrderRes.data);
      }
      if (freshTimelineRes && freshTimelineRes.success && Array.isArray(freshTimelineRes.data)) {
        setTimeline(freshTimelineRes.data);
      }
    } catch (err: any) {
      console.warn('[OrderDetailDrawer] Error refrescando orden e historial:', err?.message);
    } finally {
      setLoadingTimeline(false);
    }
  }, []);

  // Sincronizar cuando cambia la orden seleccionada o sus propiedades
  useEffect(() => {
    setStatusError(null);
    setIsUpdatingStatus(false);
    setLiveOrder(order);

    if (order?.order_id) {
      refreshLiveOrderAndTimeline(order.order_id);
    }
  }, [order?.order_id, order?.status_id, refreshLiveOrderAndTimeline]);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Escape key listener to close drawer
  useEffect(() => {
    if (!order) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  // Orden activa: prioriza los datos frescos en vivo de Supabase
  const activeOrder = liveOrder || order;

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    try {
      const d = new Date(isoString);
      const parts = new Intl.DateTimeFormat('es-EC', {
        timeZone: 'America/Guayaquil',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(d);
      const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
      let hour = get('hour');
      if (hour === '24') hour = '00';
      return `${get('day')}/${get('month')}/${get('year')} ${hour}:${get('minute')}`;
    } catch {
      return isoString;
    }
  };

  const currentStatus = getOrderStatusCode(activeOrder);
  const currentStepIndex = ORDER_STATUS_FLOW.indexOf(currentStatus);

  // Status Action Handlers according to state
  const handleAction = async () => {
    if (!activeOrder?.order_id) return;

    setStatusError(null);
    setIsUpdatingStatus(true);

    try {
      // 1. Re-consultar el estado en vivo de Supabase antes de avanzar para garantizar concordancia entre dispositivos
      let freshCurrentStatus = currentStatus;
      if (!ENABLE_MOCKS) {
        try {
          const checkRes = await frontendApiClient.getOrder(activeOrder.order_id);
          if (checkRes && checkRes.success && checkRes.data) {
            setLiveOrder(checkRes.data);
            freshCurrentStatus = getOrderStatusCode(checkRes.data);
          }
        } catch {
          // Si falla la verificación previa, se continúa con el currentStatus actual
        }
      }

      let nextStatus: OrderStatus | null = null;
      let nextStatusId: string | null = null;

      if (freshCurrentStatus === 'PEDIDO') {
        nextStatus = 'PREPARACION';
        nextStatusId = ORDER_STATUS_IDS.PREPARACION;
      } else if (freshCurrentStatus === 'PREPARACION') {
        nextStatus = 'ENVIADO';
        nextStatusId = ORDER_STATUS_IDS.ENVIADO;
      } else if (freshCurrentStatus === 'ENVIADO') {
        nextStatus = 'ENTREGADO';
        nextStatusId = ORDER_STATUS_IDS.ENTREGADO;
      }

      if (!nextStatus || !nextStatusId) {
        setIsUpdatingStatus(false);
        return;
      }

      if (!ENABLE_MOCKS) {
        const res = await frontendApiClient.changeOrderStatus(
          activeOrder.order_id,
          nextStatusId,
          currentOperator || 'INTERNAL_APP'
        );

        if (!res || !res.success) {
          setStatusError(
            res?.error?.message || 'Error al actualizar el estado del pedido en Supabase.'
          );
          setIsUpdatingStatus(false);
          return;
        }

        // Re-consultar estado en vivo y timeline actualizado de Supabase
        await refreshLiveOrderAndTimeline(activeOrder.order_id);

        updateOrderStatus(activeOrder.order_id, nextStatus, currentOperator);
        if (onOrderUpdated) {
          onOrderUpdated();
        }
      } else {
        updateOrderStatus(activeOrder.order_id, nextStatus, currentOperator);
        if (onOrderUpdated) {
          onOrderUpdated();
        }
      }
    } catch (err: any) {
      setStatusError(err?.message || 'Error de conexión al cambiar el estado.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Helper para buscar evento de cambio en timeline de Supabase (order_status_history)
  const getTimelineEntryForStatus = (status: OrderStatus) => {
    const found = [...timeline].reverse().find((item) => {
      const code =
        item.new_status?.code?.toUpperCase() ||
        (item.new_status_id ? ORDER_STATUS_ID_TO_CODE[item.new_status_id] : null) ||
        (typeof item.new_status === 'string' ? item.new_status.toUpperCase() : null);
      return code === status;
    });

    if (found) {
      return {
        changed_at: found.changed_at,
        changed_by: found.changed_by || 'Sistema',
        history_id: found.history_id,
      };
    }

    // Para el estado inicial PEDIDO, si no hay fila explícita en order_status_history, tomar la fecha de creación del pedido
    if (status === 'PEDIDO' && activeOrder.created_at) {
      return {
        changed_at: activeOrder.created_at,
        changed_by: 'Sistema (Creación)',
        history_id: 'INICIO',
      };
    }

    return null;
  };

  const isMobile = windowWidth < 768;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        style={{ width: isMobile ? '100%' : '50%' }}
        className="bg-[#FAF8F5] border-l border-[#EAE3D9] h-full flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-right duration-250 transition-all"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Panel Lateral */}
        <div className="p-5 sm:p-6 bg-white border-b border-[#EAE3D9] flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider">
                Código de pedido
              </span>
              <span className="text-[10px] text-[#A3998E] font-mono">
                ({isMobile ? 'Móvil' : 'Pantalla 50%'})
              </span>
            </div>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <h2 className="font-mono text-2xl sm:text-3xl font-bold text-[#231F1C] tracking-tight">
                {getOrderCodeDisplay(activeOrder)}
              </h2>
              <span className="text-[11px] font-mono text-[#8C827A]" title={`UUID interno: ${activeOrder.order_id}`}>
                (ID: {activeOrder.order_id ? activeOrder.order_id.slice(0, 8) + '...' : '—'})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => activeOrder.order_id && refreshLiveOrderAndTimeline(activeOrder.order_id)}
              disabled={loadingTimeline}
              className="p-2 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              title="Refrescar datos e historial en vivo desde Supabase"
            >
              <RefreshCw className={`w-4 h-4 ${loadingTimeline ? 'animate-spin text-[#9C4A28]' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-xl transition-colors cursor-pointer"
              title="Cerrar panel (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenido con scroll */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Estado actual & Botón de Acción según estado */}
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#7A7269] uppercase tracking-wider block mb-1">
                  Estado actual
                </span>
                <StatusBadge status={currentStatus} size="md" />
              </div>
              <span className="text-[11px] font-mono text-[#7A7269]">
                Paso {currentStepIndex + 1} de 4
              </span>
            </div>

            {/* Error feedback if update fails */}
            {statusError && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl flex items-center gap-2 text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{statusError}</span>
              </div>
            )}

            {/* Botones de avance de estado */}
            <div className="pt-2">
              {currentStatus === 'PEDIDO' && (
                <button
                  onClick={handleAction}
                  disabled={isUpdatingStatus}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#A83709] rounded-xl transition-colors cursor-pointer shadow-xs active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isUpdatingStatus ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Actualizando...</span>
                    </>
                  ) : (
                    <>
                      <span>Iniciar preparación</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}

              {currentStatus === 'PREPARACION' && (
                <button
                  onClick={handleAction}
                  disabled={isUpdatingStatus}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-xl transition-colors cursor-pointer shadow-xs active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isUpdatingStatus ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Actualizando...</span>
                    </>
                  ) : (
                    <>
                      <span>Marcar como enviado</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}

              {currentStatus === 'ENVIADO' && (
                <button
                  onClick={handleAction}
                  disabled={isUpdatingStatus}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl transition-colors cursor-pointer shadow-xs active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isUpdatingStatus ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Actualizando...</span>
                    </>
                  ) : (
                    <>
                      <span>Marcar como entregado</span>
                      <CheckCircle2 className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}

              {currentStatus === 'ENTREGADO' && (
                <div className="w-full py-2.5 px-3 bg-[#F0FDF4] border border-[#DCFCE7] rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-[#15803D]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Pedido entregado — Operación finalizada</span>
                </div>
              )}
            </div>
          </div>

          {/* Cliente */}
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
              <User className="w-3.5 h-3.5" />
              <span>Cliente</span>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-base sm:text-lg text-[#231F1C]">
                {getOrderCustomerName(activeOrder)}
              </p>

              <div className="space-y-1 text-xs text-[#524B43]">
                {getOrderPhone(activeOrder) !== '—' && (
                  <a
                    href={`tel:${getOrderPhone(activeOrder)}`}
                    className="flex items-center gap-2 hover:text-[#9C4A28] transition-colors py-0.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#7A7269]" />
                    <span className="font-mono text-sm">{getOrderPhone(activeOrder)}</span>
                  </a>
                )}

                {getOrderEmail(activeOrder) !== '—' && (
                  <a
                    href={`mailto:${getOrderEmail(activeOrder)}`}
                    className="flex items-center gap-2 hover:text-[#9C4A28] transition-colors py-0.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#7A7269]" />
                    <span>{getOrderEmail(activeOrder)}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Ubicación */}
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5" />
              <span>Ubicación</span>
            </div>

            <div className="space-y-1.5 text-xs text-[#524B43]">
              <div className="text-sm font-semibold text-[#231F1C]">
                {getOrderSector(activeOrder)}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-[#FAF8F5] p-2.5 rounded-xl border border-[#F2EDE4]">
                  <span className="text-[11px] text-[#7A7269] block">Manzana (block)</span>
                  <span className="font-medium text-sm text-[#231F1C]">{getOrderBlock(activeOrder)}</span>
                </div>
                <div className="bg-[#FAF8F5] p-2.5 rounded-xl border border-[#F2EDE4]">
                  <span className="text-[11px] text-[#7A7269] block">Villa / Casa (house)</span>
                  <span className="font-medium text-sm text-[#231F1C]">{getOrderHouse(activeOrder)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Detalle del Pedido */}
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
              <Receipt className="w-3.5 h-3.5" />
              <span>Detalle</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3 pb-2 border-b border-[#F2EDE4]">
                <div>
                  <p className="font-medium text-sm text-[#231F1C]">{getOrderProductName(activeOrder)}</p>
                  <p className="text-xs text-[#7A7269] mt-0.5">
                    {activeOrder.quantity} {activeOrder.quantity === 1 ? 'unidad' : 'unidades'} × ${Number(activeOrder.unit_price || 0).toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xl font-bold text-[#231F1C] tabular-nums">
                    ${Number(activeOrder.total_amount || 0).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="text-xs text-[#524B43] pt-1 flex items-center justify-between">
                <span className="text-[#7A7269]">Método de pago:</span>
                <span className="font-medium text-[#231F1C]">{getOrderPaymentMethodName(activeOrder)}</span>
              </div>

              {activeOrder.notes && (
                <div className="mt-2 p-3 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl text-xs space-y-1">
                  <span className="font-semibold text-[#9C4A28] flex items-center gap-1.5">
                    <FileText className="w-3 h-3" />
                    Notas:
                  </span>
                  <p className="text-[#524B43] italic">{activeOrder.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Línea de Tiempo utilizando public.order_status_history */}
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#231F1C] uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 text-[#9C4A28]" />
                <span>Línea de tiempo (order_status_history)</span>
              </div>
              {loadingTimeline && (
                <span className="flex items-center gap-1.5 text-[11px] text-[#7A7269]">
                  <Loader2 className="w-3 h-3 animate-spin text-[#9C4A28]" />
                  <span>Cargando...</span>
                </span>
              )}
            </div>

            {/* Diagrama de 4 etapas del flujo */}
            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#EAE3D9]">
              {ORDER_STATUS_FLOW.map((status, index) => {
                const historyEntry = getTimelineEntryForStatus(status);
                const isCompleted = index <= currentStepIndex;
                const isCurrent = status === currentStatus;

                return (
                  <div key={status} className="relative">
                    <div
                      className={`absolute -left-[27px] top-0.5 w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                        isCompleted
                          ? 'bg-[#231F1C] text-white ring-4 ring-[#FAF8F5]'
                          : 'bg-white border-2 border-[#DDD5C7] ring-4 ring-[#FAF8F5]'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-3 h-3 text-white" />
                      ) : (
                        <Circle className="w-2 h-2 text-[#DDD5C7]" />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs font-bold uppercase tracking-wider ${
                            isCurrent
                              ? 'text-[#9C4A28]'
                              : isCompleted
                              ? 'text-[#231F1C]'
                              : 'text-[#A3998E]'
                          }`}
                        >
                          {status}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-semibold text-[#9C4A28] bg-[#FBF5F0] px-2 py-0.5 rounded-md border border-[#F3E5D8]">
                            Actual
                          </span>
                        )}
                      </div>

                      {historyEntry ? (
                        <div className="mt-1 text-xs text-[#7A7269] space-y-0.5">
                          <p className="font-mono text-[11px] text-[#524B43]">
                            {formatDateTime(historyEntry.changed_at)}
                          </p>
                          <p className="text-[11px]">
                            Por: <strong className="font-medium text-[#231F1C]">{historyEntry.changed_by}</strong>
                          </p>
                        </div>
                      ) : (
                        <p className="mt-0.5 text-[11px] text-[#A3998E]">Pendiente</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Historial detallado de transiciones de Supabase */}
            {timeline.length > 0 && (
              <div className="pt-4 border-t border-[#F2EDE4] space-y-2.5">
                <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider block">
                  Registro cronológico ({timeline.length} transiciones)
                </span>
                <div className="space-y-2">
                  {timeline.map((entry, idx) => {
                    const prevCode =
                      entry.previous_status?.code ||
                      (entry.previous_status_id ? ORDER_STATUS_ID_TO_CODE[entry.previous_status_id] : null);
                    const newCode =
                      entry.new_status?.code ||
                      (entry.new_status_id ? ORDER_STATUS_ID_TO_CODE[entry.new_status_id] : null) ||
                      'Estado';

                    return (
                      <div
                        key={entry.history_id || idx}
                        className="p-2.5 bg-[#FAF8F5] border border-[#F2EDE4] rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-[#231F1C]">
                            {prevCode ? (
                              <>
                                <span className="text-[#7A7269]">{prevCode}</span>
                                <ArrowRight className="w-3 h-3 text-[#A3998E]" />
                                <span className="font-bold text-[#9C4A28]">{newCode}</span>
                              </>
                            ) : (
                              <span>
                                Creación: <strong className="text-[#9C4A28]">{newCode}</strong>
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#7A7269] mt-0.5">
                            Por: <strong className="text-[#524B43]">{entry.changed_by || 'Sistema'}</strong>
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-[#7A7269] sm:text-right shrink-0">
                          {formatDateTime(entry.changed_at)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer del Panel */}
        <div className="p-4 bg-[#FAF8F5] border-t border-[#EAE3D9] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#7A7269]">
            Operador: <strong className="font-medium text-[#231F1C]">{currentOperator}</strong>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
