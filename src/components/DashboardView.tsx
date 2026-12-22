/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ActiveTab,
  Order,
  Offer,
  getOrderCustomerName,
  getOrderProductName,
  getOrderStatusCode,
  getOrderStatusName,
} from '../types';
import { useGrazingStore } from '../services/store';
import { frontendApiClient } from '../services/apiClient';
import { StatusBadge } from './StatusBadge';
import { ScreenSkeleton } from './ScreenSkeleton';
import {
  Plus,
  User,
  ChevronRight,
  Clock,
  Calendar,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

interface DashboardMetrics {
  total_orders: number;
  total_quantity: number;
  total_sales: number;
  by_status: {
    PEDIDO: number;
    PREPARACION: number;
    ENVIADO: number;
    ENTREGADO: number;
  };
}

interface DashboardData {
  active_offer: Offer | null;
  metrics: DashboardMetrics;
  latest_orders: Order[];
}

interface DashboardViewProps {
  onNavigate: (tab: ActiveTab) => void;
  onOpenNewOrder: () => void;
  onSelectOrder: (order: Order) => void;
  refreshTrigger?: number;
}

const formatEcuadorDateTime = (isoString?: string): string => {
  if (!isoString) return '—';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;

    const parts = new Intl.DateTimeFormat('es-EC', {
      timeZone: 'America/Guayaquil',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);

    const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
    let hour = get('hour');
    if (hour === '24') hour = '00';
    return `${get('day')}/${get('month')}/${get('year')} ${hour}:${get('minute')}`;
  } catch {
    return isoString;
  }
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onOpenNewOrder,
  onSelectOrder,
  refreshTrigger,
}) => {
  const { currentOperator } = useGrazingStore();

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await frontendApiClient.getDashboard();
      if (response && response.success && response.data) {
        setDashboardData(response.data as DashboardData);
      } else {
        const errorMsg =
          response?.error?.message ||
          'Error al obtener los datos del dashboard desde Supabase.';
        setError(errorMsg);
        setDashboardData(null);
      }
    } catch (err: any) {
      setError(err?.message || 'Error de conexión con el servidor.');
      setDashboardData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData, refreshTrigger]);

  const activeOffer = dashboardData?.active_offer;
  const metrics = dashboardData?.metrics;

  const latestOrders = useMemo(() => {
    if (!dashboardData?.latest_orders) return [];
    const list = [...dashboardData.latest_orders];
    list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return list.slice(0, 5);
  }, [dashboardData]);

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EAE3D9]">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#231F1C]">
            Dashboard
          </h1>
          <p className="text-xs text-[#7A7269] mt-0.5">
            Situación actual de los pedidos y operaciones · Conectado a Supabase
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Botón refrescar */}
          <button
            onClick={() => fetchDashboardData()}
            title="Refrescar dashboard"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-[#EAE3D9] bg-white text-[#524B43] hover:bg-[#FAF8F5] transition-colors cursor-pointer shadow-xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#7A7269] ${loading ? 'animate-spin' : ''}`}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          <div className="flex items-center gap-1.5 text-xs text-[#7A7269] bg-white px-3 py-1.5 rounded-xl border border-[#EAE3D9]">
            <User className="w-3.5 h-3.5 text-[#9C4A28]" />
            <span>
              Usuario: <strong className="font-medium text-[#231F1C]">{currentOperator}</strong>
            </span>
          </div>

          <button
            onClick={onOpenNewOrder}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuevo pedido</span>
          </button>
        </div>
      </div>

      {/* ESTADO 1: CARGANDO */}
      {loading && (
        <ScreenSkeleton type="dashboard" />
      )}

      {/* ESTADO 2: ERROR */}
      {!loading && error && (
        <div className="bg-red-50/70 border border-red-200 rounded-2xl p-6 sm:p-8 text-center space-y-3 shadow-xs animate-in fade-in duration-150">
          <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h3 className="font-serif font-bold text-base text-[#231F1C]">
            Error al cargar el Dashboard
          </h3>
          <p className="text-xs text-red-700 max-w-md mx-auto leading-relaxed">
            {error || 'No se pudo conectar con el servidor de Supabase.'}
          </p>
          <div className="pt-2">
            <button
              onClick={() => fetchDashboardData()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      )}

      {/* ESTADO 3: CARGA EXITOSA */}
      {!loading && !error && dashboardData && (
        <>
          {!activeOffer ? (
            /* CUANDO NO HAY OFERTA ACTIVA: Mensaje claro y sin secciones de métricas u órdenes vacías */
            <div className="bg-white border border-dashed border-[#DDD5C7] rounded-2xl p-10 sm:p-14 text-center space-y-4 shadow-xs animate-in fade-in duration-200">
              <div className="w-12 h-12 rounded-full bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center mx-auto">
                <Clock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-lg sm:text-xl text-[#231F1C]">
                  No hay ofertas activas
                </h3>
                <p className="text-xs text-[#7A7269] max-w-sm mx-auto">
                  No hay una oferta activa en el momento. Para comenzar a recibir pedidos y consultar métricas, activa una oferta del catálogo o crea una nueva.
                </p>
              </div>
              <div className="pt-2 flex items-center justify-center gap-3">
                <button
                  onClick={() => onNavigate('ofertas')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs active:scale-[0.99]"
                >
                  <span>Ir a Ofertas</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* OFERTA ACTIVA */}
              <section className="space-y-3">
                <div className="text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
                  Oferta Activa
                </div>

                <div className="bg-white border border-[#EAE3D9] rounded-2xl p-6 sm:p-8 shadow-xs hover:border-[#DDD5C7] transition-all">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#9C4A28] bg-[#FBF5F0] px-2.5 py-1 rounded-md border border-[#F3E5D8]">
                      Oferta activa
                    </span>
                    <span className="font-mono text-xs text-[#7A7269]">
                      ID: {activeOffer.offer_id}
                    </span>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-4 pt-1">
                    <div>
                      <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#231F1C] text-balance">
                        {activeOffer.product_name}
                      </h2>
                      <div className="mt-2">
                        <span className="font-mono text-3xl font-bold text-[#231F1C] tabular-nums">
                          ${Number(activeOffer.unit_price).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 md:pt-0 text-sm text-[#524B43] border-t md:border-t-0 md:border-l border-[#F2EDE4] md:pl-8">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#9C4A28] shrink-0" />
                        <span>
                          Pedidos hasta:{' '}
                          <strong className="font-mono font-medium text-[#231F1C]">
                            {formatEcuadorDateTime(activeOffer.order_cutoff_at)}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#9C4A28] shrink-0" />
                        <span>
                          Entrega:{' '}
                          <strong className="font-mono font-medium text-[#231F1C]">
                            {formatEcuadorDateTime(activeOffer.delivery_at)}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* RESUMEN OPERATIVO */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                    Resumen Operativo
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FAF5F0] border border-[#F3E5D8] text-[#9C4A28]">
                      <span>
                        {metrics?.total_orders ?? 0}{' '}
                        {(metrics?.total_orders ?? 0) === 1 ? 'pedido total' : 'pedidos totales'}
                      </span>
                      <span>·</span>
                      <span>
                        {metrics?.total_quantity ?? 0}{' '}
                        {(metrics?.total_quantity ?? 0) === 1 ? 'plato' : 'platos'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Métricas Principales */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white border-2 border-[#EAE3D9] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                        PEDIDOS
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full bg-[#524B43]" />
                    </div>
                    <div>
                      <span className="font-mono text-3xl sm:text-4xl font-bold text-[#231F1C] tabular-nums">
                        {metrics?.total_orders ?? 0}
                      </span>
                      <span className="text-xs text-[#7A7269] block mt-1">
                        {(metrics?.total_orders ?? 0) === 1 ? 'pedido registrado' : 'pedidos registrados'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white border-2 border-[#EAE3D9] rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#9C4A28] uppercase tracking-wider">
                        PLATOS
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full bg-[#9C4A28]" />
                    </div>
                    <div>
                      <span className="font-mono text-3xl sm:text-4xl font-bold text-[#9C4A28] tabular-nums">
                        {metrics?.total_quantity ?? 0}
                      </span>
                      <span className="text-xs text-[#7A7269] block mt-1">
                        {(metrics?.total_quantity ?? 0) === 1 ? 'plato solicitado' : 'platos solicitados'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white border-2 border-[#EAE3D9] rounded-2xl p-5 shadow-xs flex flex-col justify-between bg-gradient-to-br from-white to-[#FAF6F0]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#15803D] uppercase tracking-wider">
                        VENTA TOTAL
                      </span>
                      <span className="text-xs text-[#7A7269] font-medium">$ USD</span>
                    </div>
                    <div>
                      <span className="font-mono text-3xl sm:text-4xl font-bold text-[#15803D] tabular-nums">
                        ${Number(metrics?.total_sales ?? 0).toFixed(2)}
                      </span>
                      <span className="text-xs text-[#7A7269] block mt-1">
                        Suma total_amount
                      </span>
                    </div>
                  </div>
                </div>

                {/* Desglose por Estado */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold text-[#B45309] uppercase tracking-wider">
                        PEDIDO
                      </span>
                      <span className="w-2 h-2 rounded-full bg-[#B45309]" />
                    </div>
                    <div className="mt-1">
                      <span className="font-mono text-2xl font-bold text-[#231F1C] tabular-nums">
                        {metrics?.by_status?.PEDIDO ?? 0}
                      </span>
                      <span className="text-[11px] text-[#7A7269] block">en espera</span>
                    </div>
                  </div>

                  <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold text-[#C2410C] uppercase tracking-wider">
                        PREPARACIÓN
                      </span>
                      <span className="w-2 h-2 rounded-full bg-[#C2410C]" />
                    </div>
                    <div className="mt-1">
                      <span className="font-mono text-2xl font-bold text-[#231F1C] tabular-nums">
                        {metrics?.by_status?.PREPARACION ?? 0}
                      </span>
                      <span className="text-[11px] text-[#7A7269] block">en cocina</span>
                    </div>
                  </div>

                  <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold text-[#1D4ED8] uppercase tracking-wider">
                        ENVIADO
                      </span>
                      <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />
                    </div>
                    <div className="mt-1">
                      <span className="font-mono text-2xl font-bold text-[#231F1C] tabular-nums">
                        {metrics?.by_status?.ENVIADO ?? 0}
                      </span>
                      <span className="text-[11px] text-[#7A7269] block">en ruta</span>
                    </div>
                  </div>

                  <div className="bg-white border border-[#EAE3D9] rounded-xl p-4 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold text-[#15803D] uppercase tracking-wider">
                        ENTREGADO
                      </span>
                      <span className="w-2 h-2 rounded-full bg-[#15803D]" />
                    </div>
                    <div className="mt-1">
                      <span className="font-mono text-2xl font-bold text-[#15803D] tabular-nums">
                        {metrics?.by_status?.ENTREGADO ?? 0}
                      </span>
                      <span className="text-[11px] text-[#7A7269] block">finalizados</span>
                    </div>
                  </div>
                </div>
              </section>

              {/* ÚLTIMOS PEDIDOS */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-[#524B43] uppercase tracking-wider">
                      Últimos Pedidos ({latestOrders.length} {latestOrders.length === 1 ? 'pedido' : 'pedidos'})
                    </h3>
                    <p className="text-xs text-[#7A7269]">
                      Hasta 5 pedidos más recientes ordenados por llegada (created_at desc)
                    </p>
                  </div>

                  <button
                    onClick={() => onNavigate('pedidos')}
                    className="text-xs font-semibold text-[#9C4A28] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Ver todos los pedidos</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {latestOrders.length === 0 ? (
                  <div className="bg-white border border-[#EAE3D9] rounded-2xl p-8 text-center text-[#7A7269] text-xs space-y-2 shadow-xs">
                    <p className="font-semibold text-sm text-[#231F1C]">No hay pedidos recientes</p>
                    <p>Actualmente no hay pedidos registrados para mostrar en el Dashboard.</p>
                  </div>
                ) : (
                  <>
                    {/* Tabla Desktop de Últimos Pedidos */}
                    <div className="hidden md:block bg-white border border-[#EAE3D9] rounded-2xl overflow-hidden shadow-xs">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#FAF8F5] border-b border-[#EAE3D9] text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider">
                            <th className="py-3.5 px-5">Ubicación</th>
                            <th className="py-3.5 px-5">Cliente</th>
                            <th className="py-3.5 px-4 text-center">Cant.</th>
                            <th className="py-3.5 px-5">Producto</th>
                            <th className="py-3.5 px-5 text-right">Total</th>
                            <th className="py-3.5 px-5">Estado</th>
                            <th className="py-3.5 px-5">Llegada (UTC-05:00)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F2EDE4] text-xs">
                          {latestOrders.map((order) => {
                            const clientName = getOrderCustomerName(order);
                            const product = getOrderProductName(order);
                            const statusCode = getOrderStatusCode(order);
                            const sector = order.customers?.sector || order.sector || '—';

                            return (
                              <tr
                                key={order.order_id}
                                onClick={() => onSelectOrder(order)}
                                className="hover:bg-[#FAF8F5] transition-colors cursor-pointer group"
                              >
                                <td className="py-4 px-5">
                                  <div className="font-medium text-[#231F1C]">{sector}</div>
                                  <div className="text-[11px] text-[#7A7269]">
                                    Mz. {order.customers?.block || order.block || '—'} · Villa{' '}
                                    {order.customers?.house || order.house || '—'}
                                  </div>
                                </td>
                                <td className="py-4 px-5 font-medium text-[#231F1C]">
                                  {clientName}
                                </td>
                                <td className="py-4 px-4 text-center font-mono font-bold text-[#231F1C]">
                                  {order.quantity}
                                </td>
                                <td className="py-4 px-5 text-[#524B43]">{product}</td>
                                <td className="py-4 px-5 text-right font-mono font-bold text-[#231F1C] tabular-nums">
                                  ${Number(order.total_amount).toFixed(2)}
                                </td>
                                <td className="py-4 px-5">
                                  <StatusBadge status={statusCode} />
                                </td>
                                <td className="py-4 px-5 font-mono text-[#7A7269] text-[11px]">
                                  {formatEcuadorDateTime(order.created_at)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Tarjetas Mobile de Últimos Pedidos */}
                    <div className="md:hidden space-y-3">
                      {latestOrders.map((order) => {
                        const clientName = getOrderCustomerName(order);
                        const product = getOrderProductName(order);
                        const statusCode = getOrderStatusCode(order);
                        const statusName = getOrderStatusName(order);
                        const sector = order.customers?.sector || order.sector || '—';

                        return (
                          <div
                            key={order.order_id}
                            onClick={() => onSelectOrder(order)}
                            className="bg-white border border-[#EAE3D9] rounded-2xl p-4 shadow-xs space-y-3 cursor-pointer hover:border-[#DDD5C7] transition-all"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-sm text-[#231F1C]">
                                {clientName}
                              </span>
                              <span className="text-[11px] font-bold text-[#9C4A28] bg-[#FAF5F0] px-2 py-0.5 rounded-md border border-[#F3E5D8]">
                                {statusName}
                              </span>
                            </div>

                            <div className="text-xs text-[#524B43] bg-[#FAF8F5] p-2.5 rounded-xl border border-[#F2EDE4] space-y-1">
                              <p className="font-medium text-[#231F1C]">
                                {product} · Cant: {order.quantity}
                              </p>
                              <p className="text-[#7A7269]">
                                {sector} · Mz. {order.customers?.block || order.block || '—'} · Villa{' '}
                                {order.customers?.house || order.house || '—'}
                              </p>
                            </div>

                            <div className="flex items-center justify-between pt-1 text-xs">
                              <span className="font-mono text-[#7A7269]">
                                {formatEcuadorDateTime(order.created_at)}
                              </span>
                              <span className="font-mono text-sm font-bold text-[#231F1C] tabular-nums">
                                ${Number(order.total_amount).toFixed(2)}
                              </span>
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
        </>
      )}
    </div>
  );
};
