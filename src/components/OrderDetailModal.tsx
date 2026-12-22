/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Order,
  OrderStatus,
  ORDER_STATUS_IDS,
  ORDER_STATUS_ID_TO_CODE,
  getOrderStatusCode,
  getOrderPaymentMethodName,
} from '../types';
import { useGrazingStore } from '../services/store';
import { frontendApiClient, ENABLE_MOCKS } from '../services/apiClient';
import { StatusBadge, NextStatusButton, getStatusConfig } from './StatusBadge';
import {
  X,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CreditCard,
  FileSpreadsheet,
  Clock,
  User,
  AlertCircle,
} from 'lucide-react';

interface OrderDetailModalProps {
  order: Order | null;
  onClose: () => void;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({ order, onClose }) => {
  const { updateOrderStatus, currentOperator } = useGrazingStore();
  const [timeline, setTimeline] = useState<any[]>([]);

  useEffect(() => {
    if (order?.order_id) {
      frontendApiClient.getOrderTimeline(order.order_id).then((res) => {
        if (res && res.success && Array.isArray(res.data)) {
          setTimeline(res.data);
        }
      });
    }
  }, [order?.order_id]);

  if (!order) return null;

  const currentStatus = getOrderStatusCode(order);
  const statusConfig = getStatusConfig(currentStatus);

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleString('es-EC', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return isoString;
    }
  };

  const handleAdvance = async () => {
    if (statusConfig.next) {
      const nextStatusCode = statusConfig.next;
      const nextStatusId = ORDER_STATUS_IDS[nextStatusCode];
      if (!ENABLE_MOCKS && nextStatusId) {
        try {
          await frontendApiClient.changeOrderStatus(order.order_id, nextStatusId, currentOperator);
        } catch (e) {
          console.error('[OrderDetailModal] Error updating order status:', e);
        }
      }
      updateOrderStatus(order.order_id, nextStatusCode, currentOperator);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
      <div className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl w-full max-w-2xl shadow-2xl my-auto overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAE3D9] flex items-center justify-between bg-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-lg text-[#231F1C] tracking-tight">
                {order.order_id}
              </span>
              <span className="text-[#A3998E]" aria-hidden="true">·</span>
              <span className="text-xs text-[#7A7269]">
                Oferta {order.offer_id}
              </span>
            </div>
            <p className="text-xs text-[#7A7269] mt-0.5">
              Registrado el {formatDate(order.created_at)}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-1.5 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Status & Quick Action Banner */}
          <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="block text-xs font-medium text-[#7A7269] mb-1">
                Estado actual del pedido:
              </span>
              <StatusBadge status={currentStatus} size="md" />
            </div>

            {statusConfig.next && (
              <div className="pt-2 sm:pt-0 border-t sm:border-t-0 border-[#F2EDE4]">
                <NextStatusButton
                  currentStatus={currentStatus}
                  onAdvance={handleAdvance}
                />
              </div>
            )}
          </div>

          {/* Customer & Delivery Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Box */}
            <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
                <User className="w-3.5 h-3.5" />
                <span>Datos del Cliente</span>
              </div>
              <div>
                <p className="font-medium text-base text-[#231F1C]">
                  {order.customer_name} {order.customer_last_name}
                </p>
                <div className="mt-2 space-y-1.5 text-xs text-[#524B43]">
                  <a
                    href={`tel:${order.customer_phone}`}
                    className="flex items-center gap-2 hover:text-[#9C4A28] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#7A7269]" />
                    <span className="font-mono">{order.customer_phone}</span>
                  </a>
                  <a
                    href={`mailto:${order.customer_email}`}
                    className="flex items-center gap-2 hover:text-[#9C4A28] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#7A7269]" />
                    <span>{order.customer_email}</span>
                  </a>
                </div>
              </div>
              <div className="pt-2 border-t border-[#F2EDE4] text-xs text-[#7A7269]">
                Marketing opt-in: {order.marketing_opt_in ? (
                  <span className="text-[#15803D] font-medium">Sí (Aceptó recibir novedades)</span>
                ) : (
                  <span className="text-[#7A7269]">No</span>
                )}
              </div>
            </div>

            {/* Delivery Box */}
            <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" />
                <span>Ubicación de Entrega</span>
              </div>
              <div className="text-sm text-[#231F1C] space-y-1">
                <p className="font-semibold">{order.sector}</p>
                <div className="flex items-center gap-2 text-xs text-[#524B43]">
                  <span>Manzana: <strong className="font-medium text-[#231F1C]">{order.block}</strong></span>
                  <span className="text-[#DDD5C7]" aria-hidden="true">·</span>
                  <span>Villa/Casa: <strong className="font-medium text-[#231F1C]">{order.house}</strong></span>
                </div>
              </div>
              <div className="pt-2 border-t border-[#F2EDE4] text-xs text-[#7A7269] flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#7A7269]" />
                <span>
                  Origen:{' '}
                  {order.source_response_row === 'MANUAL'
                    ? 'Registro Manual Interno'
                    : `Google Forms (Fila #${order.source_response_row})`}
                </span>
              </div>
            </div>
          </div>

          {/* Product & Payment */}
          <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
                Detalle del Pedido
              </span>
              <span className="text-xs text-[#7A7269]">
                Oferta: {order.offer_id}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-y border-[#F2EDE4]">
              <div>
                <p className="text-sm font-medium text-[#231F1C]">{order.product_name}</p>
                <p className="text-xs text-[#7A7269]">
                  {order.quantity} {order.quantity === 1 ? 'unidad' : 'unidades'} × ${order.unit_price.toFixed(2)}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#7A7269] block">Total a cobrar</span>
                <span className="font-mono text-xl font-bold text-[#231F1C] tabular-nums">
                  ${order.total_amount.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#524B43] pt-1">
              <div className="flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-[#7A7269]" />
                <span>Método de pago: <strong className="font-medium text-[#231F1C]">{getOrderPaymentMethodName(order)}</strong></span>
              </div>
            </div>

            {order.notes && (
              <div className="mt-2 p-3 bg-[#FAF8F5] border border-[#EAE3D9] rounded-lg">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#9C4A28] mb-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Notas del cliente:</span>
                </div>
                <p className="text-xs text-[#524B43] italic">{order.notes}</p>
              </div>
            )}
          </div>

          {/* Order Status History (public.order_status_history) */}
          <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#231F1C] uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#9C4A28]" />
                Historial de Estados (order_status_history)
              </span>
              <span className="text-xs text-[#7A7269]">
                {timeline.length} {timeline.length === 1 ? 'registro' : 'registros'}
              </span>
            </div>

            {timeline.length === 0 ? (
              <p className="text-xs text-[#7A7269] py-2">No hay transiciones registradas.</p>
            ) : (
              <div className="divide-y divide-[#F2EDE4] text-xs">
                {timeline.map((item, index) => {
                  const prevCode =
                    item.previous_status?.code ||
                    (item.previous_status_id ? ORDER_STATUS_ID_TO_CODE[item.previous_status_id] : null);
                  const newCode =
                    item.new_status?.code ||
                    (item.new_status_id ? ORDER_STATUS_ID_TO_CODE[item.new_status_id] : null) ||
                    'Estado';
                  return (
                    <div key={item.history_id || index} className="py-2.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[#7A7269] text-[11px]">{item.history_id ? item.history_id.slice(0, 8) + '...' : index + 1}</span>
                        <span className="text-[#DDD5C7]" aria-hidden="true">·</span>
                        <span className="font-semibold text-[#231F1C]">
                          {prevCode ? `${prevCode} → ${newCode}` : `Creación: ${newCode}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[#7A7269] text-[11px]">
                        <span>{item.changed_by || 'Sistema'}</span>
                        <span className="text-[#DDD5C7]" aria-hidden="true">·</span>
                        <span className="font-mono">{formatDate(item.changed_at)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#FAF8F5] border-t border-[#EAE3D9] flex items-center justify-between">
          <span className="text-xs text-[#7A7269]">
            Actualizado por: <strong className="font-medium text-[#231F1C]">{currentOperator}</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-lg hover:bg-[#F2EDE4] transition-colors cursor-pointer"
          >
            Cerrar ficha
          </button>
        </div>
      </div>
    </div>
  );
};
