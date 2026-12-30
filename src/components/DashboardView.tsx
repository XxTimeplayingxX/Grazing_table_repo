import { useEffect, useState } from 'react';
import { ArrowRight, Banknote, ChevronDown, Clock, CreditCard, Eye, Plus, RefreshCw, ShoppingBag, Tag, TrendingUp, Truck, Wallet } from 'lucide-react';
import { frontendApiClient as api } from '../services/apiClient';
import { getOrderCustomerName, getOrderProductName, type ActiveTab, type Offer, type Order } from '../types';
import { DatePicker } from './DateTimePicker';
import { OfferImages } from './OfferImages';
import { ScreenSkeleton } from './ScreenSkeleton';

type Props = {
  onNavigate: (tab: ActiveTab) => void;
  onOpenNewOrder: () => void;
  onSelectOrder: (order: Order) => void;
  refreshTrigger?: number;
};
type Operation = {
  id: string; order_id: string; code: string; name: string; customer: string;
  quantity: number; status: string; due: string | null;
};
type Dashboard = {
  metrics: { total_orders: number; total_quantity: number; total_sales: number; collected: number;
    pending: number; unknown: number; preparing: number; by_status: Record<string, number> };
  ranking: { offer_id: string; name: string; units: number; orders: number; sales: number; statuses: Record<string, number> }[];
  distribution: { method: string; amount: number }[];
  active_offers: Offer[]; latest_orders: Order[]; operations: Operation[];
};

const money = (n: number) => '$' + n.toFixed(2);
const stamp = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const when = (s?: string | null) => s ? stamp.format(new Date(s)) : 'Sin horario';
const today = () => new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);
const stages = [
  ['PEDIDO', 'En espera', 'bg-[#9C4A28]'], ['PREPARACION', 'En cocina', 'bg-orange-500'],
  ['ENVIADO', 'En ruta', 'bg-yellow-600'], ['ENTREGADO', 'Finalizados', 'bg-emerald-600'],
];
const panel = 'bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 shadow-xs min-w-0';
const heading = 'font-serif font-bold text-lg text-[#231F1C]';
const button = 'inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold cursor-pointer border border-[#DDD5C7] bg-white hover:bg-[#F2EDE4]';
const percent = (n: number, total: number) => total ? (n * 100 / total).toFixed(1) + '%' : '0%';

function Queue({ title, rows, color, view }: {
  title: string; rows: Operation[]; color: string; view: (id: string) => void;
}) {
  return <section className={panel}>
    <h3 className={`flex items-center justify-between gap-2 font-semibold ${color}`}>
      {title}<span>{rows.length}</span>
    </h3>
    {!rows.length && <p className="mt-3 text-xs text-stone-500">Sin productos en esta sección</p>}
    <div className="mt-2 divide-y divide-[#F2EDE4] max-h-64 overflow-auto">
      {rows.map(line => <button key={line.id} onClick={() => view(line.order_id)}
        className="w-full py-3 text-left text-xs space-y-1 hover:bg-[#FAF8F5] cursor-pointer">
        <span className="flex gap-2 justify-between"><strong className="wrap-anywhere">{line.quantity} × {line.name}</strong>
          <span className={`shrink-0 ${color}`}>{when(line.due)}</span></span>
        <span className="block text-stone-500">{line.code} · {line.customer}</span>
      </button>)}
    </div>
  </section>;
}

export function DashboardView({ onNavigate, onOpenNewOrder, onSelectOrder, refreshTrigger }: Props) {
  const [date, setDate] = useState(today);
  const [reload, setReload] = useState(0);
  const [snapshot, setSnapshot] = useState<{ date: string; data: Dashboard }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now);
  const [detailError, setDetailError] = useState('');
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api.getDashboard({ date }).then(res => {
      if (!res.success || !res.data) throw new Error('No se pudo cargar el dashboard.');
      if (!cancelled) { setSnapshot({ date, data: res.data }); setNow(Date.now()); }
    }).catch(e => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [date, reload, refreshTrigger]);

  async function view(id: string) {
    setDetailError('');
    try {
      const response = await api.getOrder(id);
      if (!response.data) throw new Error('Pedido no disponible.');
      onSelectOrder(response.data);
    } catch (e: any) { setDetailError(e.message); }
  }

  const data = snapshot?.date === date ? snapshot.data : undefined;
  const metrics = data?.metrics;
  const queue = [...(data?.operations ?? [])].sort((a, b) =>
    (a.due ? Date.parse(a.due) : Infinity) - (b.due ? Date.parse(b.due) : Infinity));
  const products = new Map<string, { name: string; units: number }>();
  for (const row of data?.ranking ?? []) {
    const key = row.name.trim().toLocaleLowerCase('es');
    const product = products.get(key) ?? { name: row.name, units: 0 };
    product.units += row.units;
    products.set(key, product);
  }
  const top = [...products.values()].sort((a, b) => b.units - a.units);
  const active = data?.active_offers ?? [];
  const catalog = new Map(active.map(offer => [offer.offer_id, offer]));
  const sold = new Set(data?.ranking.map(p => p.offer_id));
  const ranking = [...(data?.ranking ?? []), ...active.filter(o => !sold.has(o.offer_id)).map(o => ({
    offer_id: o.offer_id, name: o.product_name, units: 0, orders: 0, sales: 0, statuses: {} as Record<string, number>,
  }))];
  return <div className="space-y-6 text-[#231F1C]">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE3D9] pb-4">
      <div><h1 className="font-serif font-bold text-3xl">Dashboard</h1>
        <p className="text-xs text-stone-500 mt-1">Pedidos, cobros y avance de las entregas</p></div>
      <div className="flex flex-wrap gap-2 items-center">
        <div className="w-40"><DatePicker label="Fecha del pedido" value={date} onChange={setDate} /></div>
        <button className={button} onClick={() => setDate(date ? '' : today())}>{date ? 'Todas las fechas' : 'Hoy'}</button>
        <button className={button} onClick={() => setReload(n => n + 1)}><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Actualizar</button>
        <button className="inline-flex items-center gap-2 rounded-xl text-xs font-semibold bg-[#9C4A28] text-white px-4 py-2.5 cursor-pointer hover:bg-[#853E20]" onClick={onOpenNewOrder}><Plus size={15} />Nuevo pedido</button>
      </div>
    </header>
    {error && <div role="alert" className="text-red-700 text-sm">{error} <button className={button} onClick={() => setReload(n => n + 1)}>Reintentar</button></div>}
    {!data && loading && <ScreenSkeleton type="dashboard" />}
    {data && metrics && <>
      <section>
        <div className="flex flex-wrap gap-2 justify-between text-xs mb-3">
          <h2 className="text-[#9C4A28] uppercase font-semibold tracking-wide">Resumen operativo</h2>
          <span className="text-stone-500">{date ? 'Pedidos creados el ' + date.split('-').reverse().join('/') : 'Todas las fechas'} · Cobros acumulados de esos pedidos</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {[
            { name: 'Pedidos', value: metrics.total_orders, icon: ShoppingBag },
            { name: 'Unidades vendidas', value: metrics.total_quantity, icon: Truck, note: metrics.preparing + ' por preparar o en cocina' },
            { name: 'Ventas registradas', value: money(metrics.total_sales), icon: TrendingUp },
            { name: 'Dinero cobrado', value: money(metrics.collected), icon: Wallet, color: 'text-emerald-700' },
            { name: 'Saldo pendiente', value: money(metrics.pending), icon: Clock, color: 'text-orange-700' },
            { name: 'Ofertas activas', value: active.length, icon: Tag, note: 'Actualmente' },
          ].map(({ name, value, icon: Icon, color, note }) => <div key={name} className={panel}>
            <div className="flex items-center justify-between gap-1 text-xs font-medium">{name}<Icon size={16} className="text-[#9C4A28] shrink-0" /></div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 items-baseline mt-3">
              <strong className={`text-xl sm:text-2xl tabular-nums wrap-anywhere ${color ?? ''}`}>{value}</strong>
              {note && <small className="text-stone-500">{note}</small>}
            </div>
          </div>)}
        </div>
        {!!metrics.unknown && <p className="text-xs text-amber-800 mt-2">{metrics.unknown} pedidos con cobros históricos sin verificar.</p>}
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={heading}>Avance por oferta</h2>
          <button onClick={() => onNavigate('ofertas')} className="flex gap-2 items-center text-xs text-[#9C4A28] font-semibold cursor-pointer">{active.length} ofertas activas <ArrowRight size={14} /></button>
        </div>
        {!ranking.length && <p className="text-sm text-stone-500">No hay ofertas activas ni ventas para esta fecha.</p>}
        <div className="grid gap-3">
          {ranking.map(p => {
            const offer = catalog.get(p.offer_id);
            const share = percent(p.sales, metrics.total_sales);
            return <details className={`group ${panel}`} key={p.offer_id}>
              <summary className="list-none cursor-pointer space-y-3">
                <div className="flex items-start justify-between gap-3">
                  {(offer?.image_path || offer?.image_url || offer?.image_urls?.length) && <span className="shrink-0"><OfferImages offer={offer} thumbnail /></span>}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="font-serif text-lg wrap-anywhere">{p.name}</strong>
                      {offer && <span className="text-[10px] bg-green-50 text-green-800 px-2 rounded-full">ACTIVA</span>}
                      {p.units > 0 && p.units === ranking[0].units && <span className="text-[11px] rounded-full bg-orange-50 text-[#9C4A28] px-2">Más vendida</span>}
                    </div>
                    {offer && <p className="text-xs text-stone-500 mt-1">{money(Number(offer.unit_price))} c/u · Cierre {when(offer.order_cutoff_at)} · Entrega {when(offer.delivery_at)}</p>}
                  </div>
                  <div className="text-right"><strong className="text-lg">{money(p.sales)}</strong><div className="text-xs text-[#9C4A28]">{share} de ventas</div></div>
                </div>
                <div className="h-2 rounded-full bg-[#F3EEE6] overflow-hidden"><div className="h-full rounded-full bg-[#9C4A28] transition-all duration-500" style={{ width: share }} /></div>
                <div className="flex justify-between gap-2 items-center text-xs">
                  <span><strong>{p.units} unidades</strong> · {p.orders} pedidos
                    <span className="hidden sm:inline text-stone-500">　{stages.filter(([code]) => p.statuses[code]).map(([code, name]) => name + ' ' + p.statuses[code]).join(' · ')}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#9C4A28]">Ver detalle <ChevronDown size={14} className="group-open:rotate-180" /></span>
                </div>
              </summary>
              <div className="mt-4 border-t border-[#EAE3D9] pt-3 flex items-center gap-4">

                <div className="text-xs space-y-1">
                  {offer?.description && <p>{offer.description}</p>}
                  <p>Unidades por estado · {stages.map(([code, name]) => name + ' ' + (p.statuses[code] ?? 0)).join(' · ')}</p>
                </div>
              </div>
            </details>;
          })}
        </div>
      </section>
      <div className="grid lg:grid-cols-[2fr_1fr] gap-4">
        <section className={panel}>
          <h2 className={heading}>Ranking de productos</h2>
          {!top.length && <p className="text-xs text-stone-500 mt-3">Sin ventas registradas.</p>}
          <ol className="max-h-48 overflow-y-auto">
            {top.map((product, i) => <li key={product.name} className="mt-3 flex items-center gap-3 text-xs">
              <span className="text-[#9C4A28] font-semibold">{i + 1}</span>
              <span className="w-2/5 wrap-anywhere">{product.name}</span>
              <div className="bg-[#F3EEE6] h-2 rounded-full flex-1 overflow-hidden">
                <div className="bg-[#9C4A28] h-full rounded-full" style={{ width: percent(product.units, top[0].units) }} />
              </div>
              <strong>{product.units} uds.</strong>
            </li>)}
          </ol>
        </section>
        <section className={panel}>
          <h2 className={heading}>Distribución de cobros</h2>
          {data.distribution.map(({ method, amount }) => <div key={method} className="mt-3 flex items-center gap-2 text-xs">
            {method === 'EFECTIVO' ? <Banknote size={16} /> : <CreditCard size={16} />}
            {method === 'EFECTIVO' ? 'Efectivo' : method === 'TRANSFERENCIA' ? 'Transferencia' : method}
            <strong className="ml-auto">{money(amount)}</strong>
          </div>)}
        </section>
      </div>
        <section className={panel}>
          <h2 className={heading}>Estado de los pedidos</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            {stages.map(([code, name, color]) => <div key={code} className="border-l border-[#EAE3D9] pl-3">
              <p className="flex items-center gap-2 text-xs"><span className={`size-2 rounded-full ${color}`} />{name}</p>
              <strong className="block text-2xl mt-2">{metrics.by_status[code]}</strong>
            </div>)}
          </div>
        </section>
      <section className="space-y-3">
        <h2 className={heading}>Entregas en vivo</h2>
        <p className="text-xs text-stone-500">Todos los pedidos abiertos · Hora de Ecuador</p>
        {detailError && <p role="alert" className="text-red-700 text-xs">{detailError}</p>}
        <div className="grid md:grid-cols-3 gap-3">
          <Queue title="En camino" color="text-blue-700" rows={queue.filter(l => l.status === 'ENVIADO')} view={view} />
          <Queue title="Próximos 60 minutos" color="text-orange-700" rows={queue.filter(l => l.due && Date.parse(l.due) >= now && Date.parse(l.due) <= now + 3600000)} view={view} />
          <Queue title="Atrasados" color="text-red-700" rows={queue.filter(l => l.due && Date.parse(l.due) < now)} view={view} />
        </div>
      </section>
      <section className={panel}>
        <div className="flex justify-between items-center mb-3"><h2 className={heading}>Últimos pedidos</h2>
          <button className="text-xs cursor-pointer text-[#9C4A28]" onClick={() => onNavigate('pedidos')}>Ver pedidos →</button>
        </div>
        {!data.latest_orders.length && <p className="text-sm text-stone-500">No hay pedidos en el período seleccionado.</p>}
        {data.latest_orders.map(order => <button key={order.order_id} onClick={() => onSelectOrder(order)}
          className="w-full border-t border-[#F2EDE4] py-3 flex gap-3 items-center text-left text-xs cursor-pointer hover:bg-[#FAF8F5]">
          <span className="flex-1"><strong>{getOrderCustomerName(order)}</strong><span className="block text-stone-500">{getOrderProductName(order)}</span></span>
          {order.quantity} uds. <strong>{money(Number(order.total_amount))}</strong><Eye size={15} />
        </button>)}
      </section>
    </>}
  </div>;
}
