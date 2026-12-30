import { EditOrder } from './EditOrder';
import { Pencil } from 'lucide-react';
import { DeliveryTime, Note, PaymentStatus } from './OrderIndicators';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Dropdown } from './Picker';
import { DatePicker } from './DateTimePicker';
import { Pagination, usePagination } from './Pagination';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Order,
  getOrderCustomerName,
  getOrderSector,
  getOrderBlock,
  getOrderHouse,
  getOrderPhone,
  getOrderProductName,
  getOrderPaymentMethodName,
  getOrderStatusCode,
} from '../types';
import { frontendApiClient } from '../services/apiClient';
import { Banknote, ChevronRight } from 'lucide-react';
import { ScreenSkeleton } from './ScreenSkeleton';
import {
  Plus,
  Search,
  Filter,
  Eye,
  X,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
  MapPin,
  CreditCard,
} from 'lucide-react';

function delivery(order: Order) {
  const items = order.order_items ?? [];
  const delivered = items.filter(i => i.status?.code === 'ENTREGADO').length;
  const code = delivered && delivered < items.length ? 'PARCIAL' : getOrderStatusCode(order);
  return { code, delivered, count: items.length };
}

function DeliveryStatus({ order }: { order: Order }) {
  const { code, delivered, count } = delivery(order);
  const color = code === 'ENTREGADO' ? 'text-green-700' : code === 'PARCIAL' ? 'text-amber-700' :
    code === 'PEDIDO' ? 'text-orange-700' : 'text-blue-700';
  return <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${color}`}>
    <span className="size-1.5 rounded-full bg-current" />{code}
    {code === 'PARCIAL' && <span className="rounded bg-amber-50 px-1 ring-1 ring-amber-200">{delivered}/{count}</span>}
  </span>;
}

function Payment({ order }: { order: Order }) {
  const label = getOrderPaymentMethodName(order);
  const Icon = label.toUpperCase() === 'EFECTIVO' ? Banknote : CreditCard;
  return <span className="inline-flex items-center gap-1.5"><Icon size={15} className="text-[#74685F]" />{label}</span>;
}

function ExpandedItems({ detail, failed, mobile = false }: { detail: Order | null; failed: boolean; mobile?: boolean }) {
  const items = detail?.order_items;
  if (!detail || !items?.length) {
    const content = failed || detail ? <p role="alert">No se pudo cargar el detalle. Vuelve a desplegarlo.</p> :
      <div role="status" aria-label="Cargando productos" className="space-y-3 motion-safe:animate-pulse">
        {[0, 1].map(n => <div key={n} className="h-5 rounded-md bg-[#EAE3D9]" />)}
      </div>;
    return mobile ? content : <tr><td colSpan={10} className="p-3">{content}</td></tr>;
  }
  return <>{items.map((item, i) => {
    const label = <span className="inline-flex flex-wrap gap-1 items-center">Pedido {i + 1} de {items.length} · <DeliveryTime value={item.delivery_at} /></span>;
    const code = item.status.code;
    const badge = <strong className={code === 'ENTREGADO' ? 'text-green-700' : 'text-orange-700'}>● {code}</strong>;
    return mobile ? (
      <div key={item.order_item_id} className="bg-[#FAF8F5] rounded-lg p-3 text-xs space-y-1">
        <div className="flex justify-between">{label}{badge}</div>
        <strong>{item.quantity} × {item.product_name_snapshot}</strong>
        <div><PaymentStatus summary={item.payment_summary} /> <Note text={item.notes} /></div>
      </div>
    ) : (
      <tr key={item.order_item_id} className="bg-[#FAF8F5] text-[11px] [&>td]:px-3 [&>td]:py-2.5">
        <td><span className="ml-6 border-l border-[#DDD5C7] pl-3 text-[#74685F]">{label}</span></td>
        <td>{getOrderPaymentMethodName(detail)}</td><td><PaymentStatus summary={item.payment_summary} /></td><td>{badge}</td>
        <td className="max-w-44 wrap-anywhere">{item.notes ? <Note text={item.notes} /> : '—'}</td><td>—</td><td>—</td>
        <td><b className="rounded bg-[#F2EDE4] px-2 py-1">{item.quantity}</b></td>
        <td className="max-w-44 wrap-anywhere">{item.product_name_snapshot}</td><td />
      </tr>
    );
  })}</>;
}

interface OrdersViewProps {
  onOpenNewOrder: () => void;
  onSelectOrder: (order: Order) => void;
  refreshTrigger?: number;
  onOpenDesignSheet?: () => void;
}

/**
 * Formatea fechas a la hora local de Ecuador (America/Guayaquil, UTC-05:00)
 * en el formato: dd/MM/yyyy HH:mm
 */
export const formatEcuadorDateTime = (isoString?: string): string => {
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

export const OrdersView: React.FC<OrdersViewProps> = ({
  onOpenNewOrder,
  onSelectOrder,
  refreshTrigger,
  onOpenDesignSheet,
}) => {
  const [editing, setEditing] = useState<string | null>(null);
  const editButton = (order: Order) => (
    <button type="button" onClick={event => { event.stopPropagation(); setEditing(order.order_id); }}
      className="inline-flex items-center justify-center gap-1 mr-1.5 px-2 py-1.5 text-xs font-medium text-[#9C4A28] bg-white border border-[#DDD5C7] rounded-lg hover:bg-orange-50 cursor-pointer">
      <Pencil size={13} /> Editar
    </button>
  );
  // Estados de datos remotos desde Supabase (/api/orders)
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros toggleables (visibles al dar clic en "Filtros")
  const [showFilters, setShowFilters] = useState<boolean>(false);

  // Filtros especificados en la sección 5:
  // - Desde (fecha y hora de llegada created_at)
  // - Hasta (fecha y hora de llegada created_at)
  // - Ordenar por llegada: "recent_first" (Más recientes primero) | "oldest_first" (Más antiguos primero)
  // - Búsqueda por cliente o sector
  const [filterDateFrom, setFilterDateFrom] = useState<string>('');
  const [filterDateTo, setFilterDateTo] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'recent_first' | 'oldest_first'>('recent_first');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [offerScope, setOfferScope] = useState<'active' | 'all'>('active');

  // Carga de pedidos desde Supabase vía proxy /api/orders
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await frontendApiClient.getOrders({
        active_offer_only: offerScope === 'active',
      });
      if (response && response.success && Array.isArray(response.data)) {
        setOrders(response.data);
      } else {
        const errorMsg =
          response?.error?.message ||
          'Error al obtener los pedidos desde Supabase.';
        setError(errorMsg);
        setOrders([]);
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Error de conexión con el servidor Supabase.';
      setError(errorMsg);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [offerScope]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders, refreshTrigger]);

  // Los pedidos se sincronizan en vivo automáticamente a través del canal Realtime global en App.tsx (refreshTrigger)

  // Filtrado y ordenamiento local en el frontend (Sección 5)
  const filteredOrders = useMemo(() => {
    let result = orders.filter((order) => {
      // 1. Filtro por fecha de llegada: Desde (created_at)
      if (filterDateFrom) {
        try {
          const orderTime = new Date(order.created_at).getTime();
          // filterDateFrom es un string YYYY-MM-DD o YYYY-MM-DDTHH:mm
          // Considerar hora de inicio del día en UTC-05:00
          const fromTime = new Date(`${filterDateFrom}T00:00:00-05:00`).getTime();
          if (orderTime < fromTime) {
            return false;
          }
        } catch {
          // ignore parsing error
        }
      }

      // 2. Filtro por fecha de llegada: Hasta (created_at)
      if (filterDateTo) {
        try {
          const orderTime = new Date(order.created_at).getTime();
          // Fin del día en UTC-05:00
          const toTime = new Date(`${filterDateTo}T23:59:59-05:00`).getTime();
          if (orderTime > toTime) {
            return false;
          }
        } catch {
          // ignore parsing error
        }
      }

      // 3. Filtro por Estado
      if (statusFilter !== 'ALL') {
        const statusCode = delivery(order).code;
        if (statusCode !== statusFilter) {
          return false;
        }
      }

      // 4. Búsqueda por texto (Cliente, Sector, Producto)
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const clientName = getOrderCustomerName(order).toLowerCase();
        const sector = getOrderSector(order).toLowerCase();
        const phone = getOrderPhone(order).toLowerCase();
        const product = getOrderProductName(order).toLowerCase();
        const notes = [order.notes, ...(order.order_items ?? []).map(i => i.notes)].join(' ').toLowerCase();

        if (
          !clientName.includes(q) &&
          !sector.includes(q) &&
          !phone.includes(q) &&
          !product.includes(q) &&
          !notes.includes(q)
        ) {
          return false;
        }
      }

      return true;
    });

    // Ordenamiento por llegada utilizando created_at
    result.sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      return sortOrder === 'recent_first' ? timeB - timeA : timeA - timeB;
    });

    return result;
  }, [orders, filterDateFrom, filterDateTo, sortOrder, statusFilter, searchQuery]);

  const [expanded, setExpanded] = useState<string | null>(null);
  const [detail, setDetail] = useState<Order | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    let cancelled = false;
    setDetail(null);
    setFailed(false);
    frontendApiClient.getOrder(expanded).then(result => {
      if (cancelled) return;
      if (result.success && result.data) setDetail(result.data);
      else setFailed(true);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [expanded, orders]);

  function expander(order: Order, mobile = false) {
    if ((order.order_items?.length ?? 0) < 2) return null;
    const open = expanded === order.order_id;
    return <button type="button" aria-expanded={open} aria-label={`${open ? 'Ocultar' : 'Mostrar'} productos de ${getOrderCustomerName(order)}`}
      className="inline-flex items-center gap-1 rounded-lg p-1.5 text-[#9C4A28] hover:bg-orange-50 cursor-pointer"
      onClick={e => {
        e.stopPropagation();
        setDetail(null);
        setFailed(false);
        setExpanded(open ? null : order.order_id);
      }}>
      <ChevronRight size={15} className={open ? 'rotate-90' : ''} />
      {mobile && (open ? 'Ocultar productos' : 'Mostrar productos')}
    </button>;
  }

  const pagination = usePagination(filteredOrders, JSON.stringify([offerScope, filterDateFrom, filterDateTo, sortOrder, statusFilter, searchQuery]));

  // Los totales abarcan el resultado filtrado completo.
  const totalUnits = useMemo(() => {
    return filteredOrders.reduce((sum, o) => sum + (Number(o.quantity) || 0), 0);
  }, [filteredOrders]);

  const hasActiveFilters = Boolean(
    filterDateFrom ||
    filterDateTo ||
    searchQuery ||
    statusFilter !== 'ALL' ||
    sortOrder !== 'recent_first'
  );

  const clearFilters = () => {
    setFilterDateFrom('');
    setFilterDateTo('');
    setSearchQuery('');
    setStatusFilter('ALL');
    setSortOrder('recent_first');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in duration-200">
      {editing && <EditOrder orderId={editing} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); fetchOrders(); }} />}
      {/* CABECERA PRINCIPAL */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#231F1C]">
              Pedidos
            </h1>
            {/* Resumen: X pedidos · Y unidades */}
            {!loading && !error && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-[#FAF5F0] border border-[#F3E5D8] text-[#9C4A28] shadow-2xs">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>
                  {filteredOrders.length}{' '}
                  {filteredOrders.length === 1 ? 'pedido' : 'pedidos'} · {totalUnits}{' '}
                  {totalUnits === 1 ? 'unidad' : 'unidades'}
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-1.5">
            <p className="text-xs text-[#7A7269]">
              Gestión operativa con fuente de datos en Supabase (prioridad operativa de ubicación, pago y estado)
            </p>
            {/* Selector de ámbito de oferta: Oferta activa (por defecto) vs Todos los pedidos */}
            <div className="inline-flex rounded-xl bg-[#FAF8F5] border border-[#DDD5C7] p-0.5 shadow-2xs">
              <button
                onClick={() => setOfferScope('active')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  offerScope === 'active'
                    ? 'bg-[#9C4A28] text-white shadow-2xs'
                    : 'text-[#524B43] hover:text-[#231F1C]'
                }`}
              >
                Ofertas activas
              </button>
              <button
                onClick={() => setOfferScope('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  offerScope === 'all'
                    ? 'bg-[#9C4A28] text-white shadow-2xs'
                    : 'text-[#524B43] hover:text-[#231F1C]'
                }`}
              >
                Todos los pedidos
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* Botón refrescar */}
          <button
            onClick={() => fetchOrders()}
            title="Refrescar pedidos desde Supabase"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[#EAE3D9] bg-white text-[#524B43] hover:bg-[#FAF8F5] transition-colors cursor-pointer shadow-xs"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#7A7269] ${
                loading ? 'animate-spin' : ''
              }`}
            />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          {/* Botón Filtros */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer shadow-xs ${
              showFilters || hasActiveFilters
                ? 'bg-[#F2EDE4] text-[#231F1C] border-[#DDD5C7]'
                : 'bg-white text-[#524B43] border-[#EAE3D9] hover:bg-[#FAF8F5]'
            }`}
          >
            <Filter className="w-3.5 h-3.5 text-[#9C4A28]" />
            <span>Filtros</span>
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-[#9C4A28]" title="Filtros activos" />
            )}
          </button>

          {/* Botón principal: Nuevo Pedido */}
          <button
            onClick={onOpenNewOrder}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-sm active:scale-[0.99] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Pedido</span>
          </button>
        </div>
      </div>

      {/* SECCIÓN DE FILTROS (Sección 5):
          - Desde (created_at)
          - Hasta (created_at)
          - Limpiar filtros
          - Ordenar por llegada: Más recientes primero / Más antiguos primero
          - Búsqueda y estado
      */}
      {showFilters && (
        <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-[#F2EDE4]">
            <span className="text-xs font-bold text-[#231F1C] uppercase tracking-wider flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-[#9C4A28]" />
              Filtros de Pedidos (Frontend Local)
            </span>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9C4A28] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* 1. Fecha Desde (created_at) */}
            <div>
              <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                Llegada: Desde
              </label>
              <DatePicker label="Llegada desde" value={filterDateFrom} onChange={setFilterDateFrom} />
            </div>

            {/* 2. Fecha Hasta (created_at) */}
            <div>
              <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                Llegada: Hasta
              </label>
              <DatePicker label="Llegada hasta" value={filterDateTo} onChange={setFilterDateTo} />
            </div>

            {/* 3. Orden por llegada */}
            <div>
              <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                Ordenar por llegada
              </label>
              <Dropdown<typeof sortOrder> label="Ordenar por llegada" value={sortOrder} onChange={setSortOrder}
                options={[
                  { value: 'recent_first', label: 'Más recientes primero' },
                  { value: 'oldest_first', label: 'Más antiguos primero' },
                ]} />
            </div>

            {/* 4. Estado */}
            <div>
              <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                Estado
              </label>
              <Dropdown label="Estado del pedido" value={statusFilter} onChange={setStatusFilter}
                options={[
                  { value: 'ALL', label: 'Todos los estados' },
                  { value: 'PEDIDO', label: 'Pedido recibido' },
                  { value: 'PREPARACION', label: 'En preparación' },
                  { value: 'ENVIADO', label: 'Enviado' },
                  { value: 'PARCIAL', label: 'Entrega parcial' },
                  { value: 'ENTREGADO', label: 'Entregado' },
                ]} />
            </div>

            {/* 5. Búsqueda libre */}
            <div>
              <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                Buscar (Cliente, Sector)
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#A3998E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Ej. Javier, Los Prados..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[#F2EDE4] flex items-center justify-between text-xs text-[#7A7269]">
            <span className="font-medium text-[#231F1C]">
              {filteredOrders.length} {filteredOrders.length === 1 ? 'pedido filtrado' : 'pedidos filtrados'} · Horario UTC-05:00
            </span>
            <span className="text-[11px]">
              Filtro y orden aplicados sobre created_at (sin usar notes como fecha).
            </span>
          </div>
        </div>
      )}

      {/* =========================================================================
          ESTADO 1: CARGANDO
         ========================================================================= */}
      {loading && (
        <ScreenSkeleton type="orders" />
      )}

      {/* =========================================================================
          ESTADO 2: ERROR (Mensaje claro + acción “Reintentar”)
         ========================================================================= */}
      {!loading && error && (
        <div className="bg-red-50/70 border border-red-200 rounded-2xl p-6 sm:p-8 text-center space-y-3 shadow-xs animate-in fade-in duration-150">
          <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h3 className="font-serif font-bold text-base text-[#231F1C]">
            Error al consultar los pedidos
          </h3>
          <p className="text-xs text-red-700 max-w-md mx-auto leading-relaxed">
            {error || 'No se pudo conectar con el servidor de datos de Supabase.'}
          </p>
          <div className="pt-2">
            <button
              onClick={() => fetchOrders()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          ESTADO 3: CARGA EXITOSA (Con datos o vacíos)
         ========================================================================= */}
      {!loading && !error && (
        <>
          {/* A. Si el arreglo del servidor es [] -> “Aún no hay pedidos” (Sección 6) */}
          {orders.length === 0 ? (
            <div className="bg-white border border-[#EAE3D9] rounded-2xl p-12 text-center space-y-4 shadow-xs animate-in fade-in duration-150">
              <div className="w-12 h-12 rounded-full bg-[#FAF5F0] text-[#9C4A28] border border-[#F3E5D8] flex items-center justify-center mx-auto">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif font-bold text-lg text-[#231F1C]">
                  Aún no hay pedidos
                </h3>
                <p className="text-xs text-[#7A7269] max-w-sm mx-auto">
                  No se registran pedidos en la base de datos de Supabase. Puedes crear el primer pedido con el botón siguiente.
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={onOpenNewOrder}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] rounded-xl hover:bg-[#853E20] cursor-pointer shadow-xs active:scale-[0.99]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Crear pedido</span>
                </button>
              </div>
            </div>
          ) : filteredOrders.length === 0 ? (
            /* B. Si los filtros no tienen coincidencias -> “No se encontraron pedidos con estos filtros” (Sección 5) */
            <div className="bg-white border border-[#EAE3D9] rounded-2xl p-12 text-center space-y-3 shadow-xs animate-in fade-in duration-150">
              <div className="w-10 h-10 rounded-full bg-[#FAF5F0] text-[#9C4A28] flex items-center justify-center mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-base text-[#231F1C]">
                No se encontraron pedidos con estos filtros
              </h3>
              <p className="text-xs text-[#7A7269] max-w-sm mx-auto">
                Ningún pedido coincide con las fechas o criterios seleccionados. Puedes limpiar los filtros para ver todos los registros.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#FAF8F5] cursor-pointer shadow-2xs"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Limpiar filtros</span>
                </button>
                <button
                  onClick={onOpenNewOrder}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] rounded-xl hover:bg-[#853E20] cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear pedido</span>
                </button>
              </div>
            </div>
          ) : (
            /* C. TABLA Y LISTADO CON DATOS (Desktop y Mobile) */
            <div ref={pagination.startRef} className="scroll-mt-24 space-y-4">
              <div className="hidden lg:block bg-white border border-[#EAE3D9] rounded-2xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto max-w-full">
                  <table className="w-full text-left min-w-[975px]">
                    <thead className="bg-[#FAF8F5] text-[11px] text-[#7A7269] uppercase tracking-wide">
                      <tr>{['Ubicación','Método de pago','Cobro','Estado','Observaciones','Cliente','Teléfono','Unidades','Producto','Acción'].map(title =>
                        <th key={title} className="px-3 py-4 font-semibold">{title}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2EDE4] text-xs">
                      {pagination.rows.map(order => {
                        const items = order.order_items ?? [];
                        return (
                          <React.Fragment key={order.order_id}>
                          <tr onClick={() => onSelectOrder(order)}
                            className="hover:bg-[#FAF8F5] group cursor-pointer [&>td]:px-3 [&>td]:py-4">
                            <td className="font-medium"><div className="flex gap-1 items-center">
                              {expander(order)}
                              <MapPin size={14} className="text-[#9C4A28] shrink-0" />
                              <div>{getOrderSector(order)} · Mz. {getOrderBlock(order)} · V. {getOrderHouse(order)}
                                {items.length === 1 && <div><DeliveryTime value={items[0].delivery_at} /></div>}
                              </div>
                            </div></td>
                            <td><Payment order={order} /></td>
                            <td><PaymentStatus summary={order.payment_summary} /></td>
                            <td><DeliveryStatus order={order} /></td>
                            <td className="max-w-44 wrap-anywhere">{items.length > 1
                              ? <span className="text-[#8C827A]">Ver detalle</span>
                              : <Note text={order.notes || items[0]?.notes} />}</td>
                            <td>{getOrderCustomerName(order)}</td>
                            <td>{getOrderPhone(order)}</td>
                            <td><span className="bg-[#F2EDE4] font-semibold rounded px-2 py-1">{order.quantity}</span></td>
                            <td className="max-w-44 wrap-anywhere" title={getOrderProductName(order)}>
                              {items[0]?.product_name_snapshot ?? getOrderProductName(order)}{' '}
                              {items.length > 1 && <span className="inline-block rounded bg-[#F2EDE4] px-1 text-[11px]">+{items.length - 1} más</span>}
                            </td>
                            {/* Acciones */}
                            <td className="py-3.5 px-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-[#FAF8F5] transition-colors shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.04)]">
                              {editButton(order)}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectOrder(order);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-lg hover:bg-[#F2EDE4] transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#7A7269]" />
                                <span>Ver</span>
                              </button>
                            </td>
                          </tr>
                          {expanded === order.order_id && <ExpandedItems detail={detail} failed={failed} />}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* =========================================================================
                  TARJETAS MOBILE (Sección 3):
                  Primer bloque visible de cada pedido contiene la INFORMACIÓN OPERATIVA:
                  - Ubicación (customers.sector)
                  - Manzana (customers.block)
                  - Villa (customers.house)
                  - Método de pago (payment_method.name)
                  - Estado (status.name)
                  - Observaciones (notes)
                  Manteniendo las etiquetas claras.
                 ========================================================================= */}
              <div className="lg:hidden space-y-3">
                {pagination.rows.map((order) => {
                  const clientName = getOrderCustomerName(order);
                  const sector = getOrderSector(order);
                  const block = getOrderBlock(order);
                  const house = getOrderHouse(order);
                  const phone = getOrderPhone(order);
                  const product = getOrderProductName(order);
                  const items = order.order_items ?? [];

                  return (
                    <div
                      key={order.order_id}
                      onClick={() => onSelectOrder(order)}
                      className="bg-white border border-[#EAE3D9] rounded-2xl p-4 shadow-xs space-y-3 transition-colors hover:border-[#DDD5C7] cursor-pointer"
                    >
                      {/* PRIMER BLOQUE VISIBLE: INFORMACIÓN OPERATIVA PRIORITARIA */}
                      <div className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#231F1C]">
                            <MapPin className="w-3.5 h-3.5 text-[#9C4A28] shrink-0" />
                            <span>Ubicación: {sector}</span>
                          </div>
                          <DeliveryStatus order={order} />
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-[#F2EDE4]">
                          <div>
                            <span className="text-[#7A7269]">Manzana:</span>{' '}
                            <strong className="font-mono text-[#231F1C]">{block}</strong>
                          </div>
                          <div>
                            <span className="text-[#7A7269]">Villa:</span>{' '}
                            <strong className="font-mono text-[#231F1C]">{house}</strong>
                          </div>
                        </div>

                        <div className="text-xs pt-1 border-t border-[#F2EDE4] flex items-center justify-between">
                          <div>
                            <span className="text-[#7A7269]">Método de pago:</span>{' '}
                            <Payment order={order} />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 items-center text-xs">
                          <PaymentStatus summary={order.payment_summary} />
                          {items.length > 1 ? <span className="text-stone-500">Ver detalle</span> :
                            <><DeliveryTime value={items[0]?.delivery_at} /><Note text={order.notes || items[0]?.notes} /></>}
                        </div>
                      </div>

                      {/* SEGUNDO BLOQUE: CLIENTE Y DETALLES DEL PEDIDO */}
                      <div className="space-y-1">
                        <div className="flex items-baseline justify-between">
                          <h4 className="font-semibold text-sm text-[#231F1C]">
                            {clientName}
                          </h4>
                          <span className="font-mono text-xs text-[#7A7269]">{phone}</span>
                        </div>
                        <p className="text-xs text-[#7A7269]">
                          {order.quantity} {order.quantity === 1 ? 'unidad' : 'unidades'} · {product}
                        </p>
                      </div>

                      {/* TERCER BLOQUE: TOTAL Y HORA DE LLEGADA */}
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[#F2EDE4]">
                        <span className="font-mono text-[11px] text-[#7A7269]">
                          Llegada: {formatEcuadorDateTime(order.created_at)}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-[#231F1C] tabular-nums">
                            ${Number(order.total_amount || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {expander(order, true)}
                      {expanded === order.order_id && <ExpandedItems mobile detail={detail} failed={failed} />}
                      {/* Botón Ver Detalle */}
                      <div className="pt-2 border-t border-[#F2EDE4] flex justify-end">
                        {editButton(order)}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectOrder(order);
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors cursor-pointer shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#7A7269]" />
                          <span>Ver detalle de pedido</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Pagination {...pagination.controls} />
            </div>
          )}
        </>
      )}
    </div>
  );
};
