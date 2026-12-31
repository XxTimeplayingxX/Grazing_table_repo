import { PaymentStatus } from './OrderIndicators';
import { Note } from './OrderIndicators';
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
  getOrderCodeDisplay,
} from '../types';
import { useGrazingStore } from '../services/store';
import { frontendApiClient } from '../services/apiClient';
import './OrderDetailDrawer.css';
import { PaymentDetail } from './PaymentDetail';
import {
  X,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  User,
  CheckCircle2,
  Receipt,
  FileText,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface OrderDetailDrawerProps {
  canManagePayments?: boolean;
  order: Order | null;
  onClose: () => void;
  onOrderUpdated?: () => void;
}

export const OrderDetailDrawer: React.FC<OrderDetailDrawerProps> = ({
  order,
  onClose,
  onOrderUpdated,
  canManagePayments,
}) => {
  const { currentOperator } = useGrazingStore();

  const [liveOrder, setLiveOrder] = useState<Order | null>(order);
  const request = React.useRef(0);
  const [stale, setStale] = useState(true);
  const [loadingTimeline, setLoadingTimeline] = useState<boolean>(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const refreshLiveOrderAndTimeline = useCallback(async (orderId: string) => {
    if (!orderId) return;
    setLoadingTimeline(true);
    setStatusError(null);

    const version = ++request.current;
    try {
      const freshOrderRes = await frontendApiClient.getOrder(orderId);
      if (version !== request.current) return;
      if (freshOrderRes && freshOrderRes.success && freshOrderRes.data) {
        setLiveOrder(freshOrderRes.data);
        setStale(false);
      } else {
        throw new Error("No se encontró el pedido");
      }
    } catch (err) {
      if (version !== request.current) return;
      setStale(true);
      setStatusError(err instanceof Error && err.message.includes('sesión') ? err.message : 'No se pudo actualizar el detalle. Recarga antes de continuar.');

    } finally {
      if (version === request.current) setLoadingTimeline(false);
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
    return () => { request.current++; };
  }, [order?.order_id, order?.status_id, order?.updated_at, refreshLiveOrderAndTimeline]);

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
  const activeOrder = liveOrder && liveOrder.order_id === order?.order_id ? liveOrder : order;

  const items = activeOrder.order_items ?? [];
  const delivered = items.filter(item => item.status?.code === 'ENTREGADO').length;
  const labels = { PEDIDO: 'Pedido recibido', PREPARACION: 'En preparación', ENVIADO: 'Enviado', ENTREGADO: 'Entregado' };
  const time = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

  const handleAction = async (itemId: string, next: OrderStatus) => {
    if (isUpdatingStatus || !activeOrder.order_items?.length || !activeOrder.updated_at ||
        !activeOrder.customer_id || !activeOrder.payment_method_id) return;
    setStatusError(null);
    setIsUpdatingStatus(true);
    try {
      await frontendApiClient.createOrder({
        order_id: activeOrder.order_id,
        expected_updated_at: activeOrder.updated_at,
        customer_id: activeOrder.customer_id,
        payment_method_id: activeOrder.payment_method_id,
        notes: activeOrder.notes,
        change_reason: `Avance de estado a ${next} para el detalle ${itemId}`,
        items: activeOrder.order_items.map(({ order_item_id, offer_id, quantity, unit_price,
          discount_reason, status_id, notes, delivery_at }) => ({
          order_item_id, offer_id, quantity, unit_price, discount_reason, notes, delivery_at,
          status_id: order_item_id === itemId ? ORDER_STATUS_IDS[next] : status_id,
        })),
      });
      await refreshLiveOrderAndTimeline(activeOrder.order_id);
      onOrderUpdated?.();
    } catch (err: any) {
      setStatusError(err.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };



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
        className="bg-[#FAF8F5] border-l border-[#EAE3D9] h-full flex flex-col shadow-2xl overflow-hidden order-sidebar w-full md:w-[clamp(36rem,50vw,54rem)]"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera del Panel Lateral */}
        <div className="p-5 sm:p-6 bg-white border-b border-[#EAE3D9] flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider">
                Detalle del pedido
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <h2 className="font-mono text-lg sm:text-2xl font-bold text-[#231F1C] tracking-tight">
                {getOrderCodeDisplay(activeOrder)}
              </h2>
              <span className="rounded-full bg-orange-50 px-2 py-1 text-xs text-[#9C4A28]">
                {delivered}/{items.length} entregas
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
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-4">
          <div className="space-y-3" aria-busy={loadingTimeline}>
            {items.map((item, index) => {
              const code = item.status?.code ?? ORDER_STATUS_ID_TO_CODE[item.status_id];
              const next = code && ORDER_STATUS_FLOW[ORDER_STATUS_FLOW.indexOf(code) + 1];
              const events = item.history?.filter(h => h.new_status && h.new_status !== h.previous_status) ?? [];
              return (
                <details key={item.order_item_id} open={index === 0}
                  className="group rounded-2xl border border-[#EAE3D9] bg-white px-4 text-xs">
                  <summary className="flex flex-wrap list-none items-center gap-2 cursor-pointer py-4">
                    <ChevronRight size={15} className="group-open:rotate-90 transition-transform shrink-0" />
                    <span className="flex-1 min-w-0 wrap-anywhere">
                      <strong className="block text-sm">{item.product_name_snapshot}</strong>
                      {item.delivery_at && <span className="text-[#74685F]">Entrega programada: {time.format(new Date(item.delivery_at))}</span>}
                    </span>
                    <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${code === 'ENTREGADO' ? 'bg-green-100 text-green-800' : code === 'PEDIDO' ? 'bg-stone-100' : 'bg-orange-100 text-orange-800'}`}>{code}</span>
                  </summary>
                  <div className="space-y-3 border-t border-[#EAE3D9] py-3">
                    {loadingTimeline ? <div className="h-16 bg-[#F2EDE4] rounded-lg motion-safe:animate-pulse" /> :
                      events.length ? <ol>{events.map((h, i) => (
                        <li key={h.history_id} style={{ animationDelay: `${Math.min(i, 8) * 110}ms` }} className="order-event relative flex gap-2 items-center py-2 before:absolute before:left-[7px] before:top-6 before:h-4 before:border-l before:border-[#DDD5C7] last:before:hidden">
                          <CheckCircle2 size={15} className="text-green-700" />
                          <time dateTime={h.changed_at} title={new Date(h.changed_at).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' })}>{time.format(new Date(h.changed_at))}</time>
                          · {labels[ORDER_STATUS_ID_TO_CODE[h.new_status!]] ?? 'Estado actualizado'}
                        </li>
                      ))}</ol> : <p className="text-[#74685F]">Sin historial registrado.</p>}
                    <Note text={item.notes} />
                    <div className="flex justify-between items-center">
                      {item.subtotal != null && <strong>{item.quantity} × ${Number(item.unit_price).toFixed(2)} = ${Number(item.subtotal).toFixed(2)}</strong>}
                      {next && item.history && <button disabled={isUpdatingStatus || loadingTimeline || stale} onClick={() => handleAction(item.order_item_id, next)}
                        className="rounded-lg bg-[#9C4A28] text-white px-3 py-2 disabled:opacity-50 cursor-pointer">
                        {next === 'PREPARACION' ? 'Iniciar preparación' : next === 'ENVIADO' ? 'Marcar enviado' : 'Marcar entregado'}
                      </button>}
                    </div>
                  </div>
                </details>
              );
            })}
            {/* Error feedback if update fails */}
            {statusError && (
              <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl flex items-center gap-2 text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{statusError}</span>
              </div>
            )}

          </div>

          <div className="order-contact-grid">
          {/* Cliente */}
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-3 sm:p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
              <User className="w-3.5 h-3.5" />
              <span>Cliente</span>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-base text-[#231F1C]">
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
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-3 sm:p-4 space-y-3">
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
                  <span className="text-[11px] text-[#7A7269] block">Manzana</span>
                  <span className="font-medium text-sm text-[#231F1C]">{getOrderBlock(activeOrder)}</span>
                </div>
                <div className="bg-[#FAF8F5] p-2.5 rounded-xl border border-[#F2EDE4]">
                  <span className="text-[11px] text-[#7A7269] block">Villa / Casa</span>
                  <span className="font-medium text-sm text-[#231F1C]">{getOrderHouse(activeOrder)}</span>
                </div>
              </div>
            </div>
          </div>

          </div>

          {/* Detalle del Pedido */}
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-3 sm:p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
              <Receipt className="w-3.5 h-3.5" />
              <span className="flex-1">Información de pago</span>
              <PaymentStatus summary={activeOrder.payment_summary} />
            </div>

            <div className="space-y-2">
              <PaymentDetail canManage={canManagePayments} disabled={loadingTimeline || stale || isUpdatingStatus} key={activeOrder.order_id} order={activeOrder} onSaved={async () => {
                await refreshLiveOrderAndTimeline(activeOrder.order_id);
                onOrderUpdated?.();
              }} />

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
