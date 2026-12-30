/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type OrderStatus = 'PEDIDO' | 'PREPARACION' | 'ENVIADO' | 'ENTREGADO';

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'PEDIDO',
  'PREPARACION',
  'ENVIADO',
  'ENTREGADO',
];

export const ORDER_STATUS_IDS: Record<OrderStatus, string> = {
  PEDIDO: '553b3ecf-5dce-4abc-a586-f90dbe11426d',
  PREPARACION: '7372c615-2c27-42f0-b93f-a022e081dea7',
  ENVIADO: '5de005ec-04bc-4c7e-9c9f-5d4971cfc20b',
  ENTREGADO: '7803211a-de23-4991-a539-513c079c4c5d',
};

export const ORDER_STATUS_ORDER: Record<OrderStatus, number> = {
  PEDIDO: 1,
  PREPARACION: 2,
  ENVIADO: 3,
  ENTREGADO: 4,
};

export const ORDER_STATUS_ID_TO_CODE: Record<string, OrderStatus> = {
  '553b3ecf-5dce-4abc-a586-f90dbe11426d': 'PEDIDO',
  '7372c615-2c27-42f0-b93f-a022e081dea7': 'PREPARACION',
  '5de005ec-04bc-4c7e-9c9f-5d4971cfc20b': 'ENVIADO',
  '7803211a-de23-4991-a539-513c079c4c5d': 'ENTREGADO',
};

export interface OfferMetrics {
  total_orders?: number;
  total_quantity?: number;
  total_sales?: number;
}

/**
 * Ofertas (Supabase table offers)
 */
export interface Offer {
  offer_id: string;
  description?: string | null;
  image_path?: string | null;
  image_url?: string | null;
  image_urls?: string[] | null;
  offer_code?: string | null;
  product_name: string;
  unit_price: number;
  order_cutoff_at: string; // ISO 8601 string
  delivery_at: string;     // ISO 8601 string
  created_at: string;      // ISO 8601 string
  is_active?: boolean;
  metrics?: OfferMetrics;
}

export interface EditOfferFormData {
  description?: string;
  product_name: string;
  unit_price: number;
  order_cutoff_at: string;
  delivery_at: string;
}

/**
 * Catálogo de items (Supabase table catalog_items)
 * - Métodos de pago (type: fcdd2a7e-fb91-4b11-8dc3-10b9fae2a300)
 * - Estados de pedido (type: bb89ca10-6cb2-4504-bffb-6ae73cf8cf6f)
 */
export interface CatalogItem {
  catalog_item_id: string;
  catalog_type_id: string;
  code: string;
  name: string;
  is_active: boolean;
}

/**
 * Estructura de relación de oferta para lectura de pedidos
 */
export interface OrderOfferRef {
  offer_id: string;
  offer_code: string | null;
  product_name: string;
}

/**
 * Estructura de relación de cliente para lectura de pedidos
 */
export interface OrderCustomerRef {
  customer_id: string;
  customer_code: string | null;
  customer_name: string;
  customer_last_name: string;
  customer_email: string | null;
  customer_phone: string;
  customer_phone_normalized?: string | null;
  sector: string;
  block: string;
  house: string;
}

/**
 * Estructura de relación de método de pago
 */
export interface OrderPaymentMethodRef {
  code: string;
  name: string;
}

/**
 * Estructura de relación de estado
 */
export interface OrderStatusRef {
  code: string;
  name: string;
}

/**
 * Contrato oficial de lectura de pedidos (Supabase Orders con relaciones)
 * Conforme a la sección 4 de la especificación técnica.
 */
export interface PaymentSummary {
  amount_paid: number | null;
  balance_due: number | null;
  payment_status: 'PAGADO' | 'PARCIAL' | 'PENDIENTE' | 'SIN_ASIGNAR' | 'SIN_VERIFICAR';
}

export interface OrderItem {
  offers?: { image_path?: string | null };
  payment_summary?: PaymentSummary & { unallocated_order_amount: number };
  history?: { history_id: string; changed_at: string; previous_status: string | null; new_status: string | null }[];
  order_item_id: string;
  offer_id: string;
  product_name_snapshot: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  discount_reason: string | null;
  status_id: string;
  status: { code: OrderStatus };
  notes: string | null;
  delivery_at: string | null;
}

export interface OrderPayment {
  payment_id: string;
  payment_method_id: string;
  payment_method: OrderPaymentMethodRef;
  amount: number;
  paid_at: string;
  voided_at: string | null;
  void_reason: string | null;
  allocations: { order_item_id: string; amount: number; order_items?: { product_name_snapshot: string } }[];
}

export interface Order {
  updated_at?: string;
  order_items?: OrderItem[];
  order_payments?: OrderPayment[];
  payment_summary?: PaymentSummary;
  order_id: string;
  order_code?: string | null;
  offer_id: string;
  customer_id?: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_method_id?: string;
  status_id?: string;
  notes: string | null;
  created_at: string;
  marketing_opt_in?: boolean;

  // Relaciones devueltas por Supabase
  offers?: OrderOfferRef | null;
  customers?: OrderCustomerRef | null;
  payment_method?: OrderPaymentMethodRef | string | null;
  status?: OrderStatusRef | OrderStatus | null;

  // Campos planos mantenidos para compatibilidad
  customer_name?: string;
  customer_last_name?: string;
  customer_email?: string;
  customer_phone?: string;
  sector?: string;
  block?: string;
  house?: string;
  product_name?: string;
  source_response_row?: number | string;
}

/**
 * Payload oficial para creación de pedidos en Supabase
 * Conforme a la sección 7 de la especificación técnica.
 */
export interface CreateOrderPayload {
  offer_id: string;
  customer_id: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_method_id: string;
  status_id: string;
  notes: string;
  marketing_opt_in: boolean;
}

/**
 * Helpers para extracción segura de campos según contrato de pedidos
 */
export function getOrderCustomerName(order: Order): string {
  const first = order.customers?.customer_name ?? order.customer_name ?? '';
  const last = order.customers?.customer_last_name ?? order.customer_last_name ?? '';
  return `${first} ${last}`.trim() || '—';
}

export function getOrderCustomerFirstName(order: Order): string {
  return order.customers?.customer_name ?? order.customer_name ?? '—';
}

export function getOrderCustomerLastName(order: Order): string {
  return order.customers?.customer_last_name ?? order.customer_last_name ?? '—';
}

export function getOrderPhone(order: Order): string {
  return order.customers?.customer_phone ?? order.customer_phone ?? '—';
}

export function getOrderEmail(order: Order): string {
  return order.customers?.customer_email ?? order.customer_email ?? '—';
}

export function getOrderSector(order: Order): string {
  return order.customers?.sector ?? order.sector ?? '—';
}

export function getOrderBlock(order: Order): string {
  return order.customers?.block ?? order.block ?? '—';
}

export function getOrderHouse(order: Order): string {
  return order.customers?.house ?? order.house ?? '—';
}

export function getOrderProductName(order: Order): string {
  if (order.order_items?.length) return order.order_items.map(i => i.product_name_snapshot).join(", ");
  return order.offers?.product_name ?? order.product_name ?? '—';
}

export function getOrderPaymentMethodName(order: Order): string {
  if (order.payment_method && typeof order.payment_method === 'object') {
    return order.payment_method.name;
  }
  return typeof order.payment_method === 'string' ? order.payment_method : '—';
}

export function getOrderStatusName(order: Order): string {
  if (order.status && typeof order.status === 'object' && order.status.name) {
    return order.status.name;
  }
  const code = getOrderStatusCode(order);
  switch (code) {
    case 'PEDIDO':
      return 'Pedido recibido';
    case 'PREPARACION':
      return 'En preparación';
    case 'ENVIADO':
      return 'Enviado';
    case 'ENTREGADO':
      return 'Entregado';
    default:
      return '—';
  }
}

export function getOrderStatusCode(order: Order): OrderStatus {
  if (!order) return 'PEDIDO';

  // 1. Verificar si status_id coincide con el catálogo oficial
  if (order.status_id) {
    const rawId = String(order.status_id).trim();
    if (ORDER_STATUS_ID_TO_CODE[rawId]) {
      return ORDER_STATUS_ID_TO_CODE[rawId];
    }
    const upperId = rawId.toUpperCase();
    if (upperId === 'PEDIDO' || upperId === 'PREPARACION' || upperId === 'ENVIADO' || upperId === 'ENTREGADO') {
      return upperId as OrderStatus;
    }
  }

  // 2. Verificar si status es un objeto con código
  if (order.status && typeof order.status === 'object') {
    const code = String((order.status as any).code || '').trim().toUpperCase();
    if (code === 'PEDIDO' || code === 'PREPARACION' || code === 'ENVIADO' || code === 'ENTREGADO') {
      return code as OrderStatus;
    }
  }

  // 3. Verificar si status es un string
  if (typeof order.status === 'string') {
    const s = order.status.trim().toUpperCase();
    if (s === 'PEDIDO' || s === 'PREPARACION' || s === 'ENVIADO' || s === 'ENTREGADO') {
      return s as OrderStatus;
    }
    if (ORDER_STATUS_ID_TO_CODE[order.status.trim()]) {
      return ORDER_STATUS_ID_TO_CODE[order.status.trim()];
    }
  }

  return 'PEDIDO';
}

export function getOrderCodeDisplay(order: Order): string {
  if (order.order_code !== undefined && order.order_code !== null && String(order.order_code).trim() !== '') {
    return String(order.order_code).trim();
  }
  return '—';
}

/**
 * OrderStatusHistory
 */
export interface OrderStatusHistoryItem {
  history_id: string;
  order_id: string;
  previous_status: OrderStatus | null;
  new_status: OrderStatus;
  changed_at: string;
  changed_by: string;
}

/**
 * Config
 */
export interface ConfigItem {
  key: string;
  value: string;
  updated_at: string;
}

/**
 * SystemLog
 */
export interface SystemLogItem {
  created_at: string;
  level: 'INFO' | 'WARN' | 'WARNING' | 'ERROR';
  module: string;
  reference_id: string;
  message: string;
}

/**
 * Form_Responses (Google Forms histórico)
 */
export interface FormResponseItem {
  row_id: number;
  timestamp: string;
  customer_name: string;
  customer_last_name: string;
  customer_email: string;
  customer_phone: string;
  sector: string;
  block: string;
  house: string;
  quantity: number;
  payment_method: string;
  notes: string;
  marketing_opt_in: boolean;
}

/**
 * Cliente (Supabase table customers)
 */
export interface Customer {
  customer_id: string;
  customer_code: string | null;
  customer_name: string;
  customer_last_name: string;
  customer_email: string | null;
  customer_phone: string;
  customer_phone_normalized: string | null;
  sector: string;
  block: string;
  house: string;
  created_at: string;
  created_by?: string | null;
  updated_at?: string;
  updated_by?: string | null;
  is_active: boolean;
}

export interface CustomerFormData {
  customer_name: string;
  customer_last_name: string;
  customer_email: string;
  customer_phone: string;
  customer_phone_normalized: string;
  sector: string;
  block: string;
  house: string;
  is_active: boolean;
}

export type ActiveTab = 'dashboard' | 'pedidos' | 'ofertas' | 'clientes' | 'logs';
