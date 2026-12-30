/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Order, OrderStatus, Offer, Customer, CatalogItem } from '../types';

import { readApiResponse, readCustomerResponse } from './readApiResponse';
import { getSupabaseBrowserClient } from './supabaseBrowserClient';

function offerBody(offerData: object, image?: File | null) {
  let body: FormData | string;
  const headers = new Headers({ Accept: 'application/json' });
  if (image) {
    const form = new FormData();
    for (const [key, value] of Object.entries(offerData)) {
      if (value !== undefined) form.append(key, String(value));
    }
    form.append('image', image);
    body = form;
  } else {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(offerData);
  }
  return { headers, body };
}

async function apiFetch(path: string, options: RequestInit) {
  const headers = new Headers(options.headers);
  if (path !== '/api/health') {
    const { data: { session } } = await getSupabaseBrowserClient().auth.getSession();
    if (session) headers.set('Authorization', 'Bearer ' + session.access_token);
  }
  const response = await fetch(path, { ...options, headers });
  if (response.status === 401 && path.startsWith('/api/orders/')) throw new Error('No se pudo validar la sesión. Vuelve a iniciar sesión si el problema continúa.');
  return response;
}

export const ENABLE_MOCKS = false;

export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  error: { message: string } | null;
}

/**
 * Cliente API del Frontend para KM con fuente de datos en Supabase.
 * Las operaciones de pedidos v2 y cobros usan la sesión del operador en Supabase.
 * Las demás llamadas se realizan mediante el servidor de la aplicación.
 */
export const frontendApiClient = {
  /**
   * Health check y verificación de conectividad a Supabase
   */
  async getHealth(): Promise<ApiResponse> {
    const res = await apiFetch('/api/health', {
      headers: { 'Accept': 'application/json' },
    });
    return readApiResponse(res);
  },

  /**
   * GET /api/dashboard
   */
  async getDashboard(params?: { date?: string; offer_id?: string }): Promise<ApiResponse> {
    const query = new URLSearchParams();
    if (params?.date) query.set('date', params.date);
    if (params?.offer_id) query.set('offer_id', params.offer_id);

    const queryString = query.toString() ? `?${query.toString()}` : '';
    const res = await apiFetch(`/api/dashboard${queryString}`, {
      cache: 'no-store',
      headers: { 'Accept': 'application/json' },
    });
    return readApiResponse(res);
  },

  /**
   * GET /api/orders - Listado de pedidos según contrato de Supabase
   */
  async getOrders(params?: {
    status?: string;
    date?: string;
    search?: string;
    offer_id?: string;
    active_offer_only?: boolean;
  }): Promise<ApiResponse<Order[]>> {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') query.set('status', params.status);
    if (params?.date) query.set('date', params.date);
    if (params?.search) query.set('search', params.search);
    if (params?.offer_id && params.offer_id !== 'ALL') query.set('offer_id', params.offer_id);
    if (params?.active_offer_only) query.set('active_offer_only', 'true');

    const queryString = query.toString() ? `?${query.toString()}` : '';
    const res = await apiFetch(`/api/orders${queryString}`, {
      cache: 'no-store',
      headers: { 'Accept': 'application/json' },
    });
    return readApiResponse(res);
  },

  /**
   * GET /api/orders/:id
   */
  async getOrder(orderId: string): Promise<ApiResponse<Order>> {
    const res = await apiFetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      cache: 'no-store',
      headers: { 'Accept': 'application/json' },
    });
    return readApiResponse(res);
  },

  async revisePayment(orderId: string, paymentId: string,
    change: { itemId: string; methodId: string; amount: number } | null) {
    const { data, error } = await getSupabaseBrowserClient().rpc('revise_order_payment', {
      p_order_id: orderId, p_payment_id: paymentId, p_action: change ? 'replace' : 'void',
      p_order_item_id: change?.itemId ?? null, p_payment_method_id: change?.methodId ?? null,
      p_amount: change?.amount ?? null,
    });
    if (error || !data) throw new Error(error?.message || 'No se pudo confirmar el cambio del cobro.');
    return data;
  },

  async recordItemPayment(orderId: string, itemId: string, methodId: string, amount: number) {
    const { data, error } = await getSupabaseBrowserClient().rpc('record_order_item_payment', {
      p_order_id: orderId,
      p_order_item_id: itemId,
      p_payment_method_id: methodId,
      p_amount: amount,
    });
    if (error || !data) throw new Error(error?.message || 'No se pudo confirmar el cobro. Actualiza antes de reintentar.');
    return data;
  },

  // La RPC necesita el JWT del operador para aplicar permisos y auditoría.
  async createOrder(p_order: {
    customer_id: string;
    payment_method_id: string;
    notes: string | null;
    marketing_opt_in?: boolean;
    order_id?: string;
    expected_updated_at?: string;
    change_reason?: string;
    items: Array<{
      offer_id: string; quantity: number; unit_price: number; discount_reason?: string | null;
      order_item_id?: string; status_id?: string; notes?: string | null; delivery_at?: string | null;
    }>;
  }) {
    const { data, error } = await getSupabaseBrowserClient().rpc('save_order_v2', { p_order });
    if (error || !data?.order_id) throw new Error(error?.message || 'No se pudo confirmar el pedido.');
    return { success: true, data, error };
  },

  /**
   * PATCH /api/orders/:id
   * Cambia el estado del pedido persistiendo status_id UUID.
   */
  async changeOrderStatus(
    orderId: string,
    statusId: string,
    changedBy?: string
  ): Promise<ApiResponse<any>> {
    const STATUS_MAP: Record<string, string> = {
      PEDIDO: '553b3ecf-5dce-4abc-a586-f90dbe11426d',
      PREPARACION: '7372c615-2c27-42f0-b93f-a022e081dea7',
      'PREPARACIÓN': '7372c615-2c27-42f0-b93f-a022e081dea7',
      ENVIADO: '5de005ec-04bc-4c7e-9c9f-5d4971cfc20b',
      ENTREGADO: '7803211a-de23-4991-a539-513c079c4c5d',
    };
    const clean = (statusId || '').trim();
    const resolvedStatusId = STATUS_MAP[clean.toUpperCase()] || clean;

    const res = await apiFetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        status_id: resolvedStatusId,
        changed_by: changedBy || 'INTERNAL_APP',
      }),
    });
    return readApiResponse(res);
  },

  /**
   * GET /api/orders/:id/timeline
   * Consulta el historial desde public.order_status_history
   */
  async getOrderTimeline(orderId: string): Promise<ApiResponse<any[]>> {
    const res = await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/timeline`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    return readApiResponse(res);
  },

  /**
   * GET /api/offers/active
   */
  async getActiveOffer(): Promise<ApiResponse<Offer | null>> {
    const res = await apiFetch('/api/offers/active', {
      cache: 'no-store',
      headers: { 'Accept': 'application/json' },
    });
    return readApiResponse(res);
  },

  /**
   * GET /api/offers
   */
  async getOffers(params?: { date?: string; is_active?: boolean }): Promise<ApiResponse<Offer[]>> {
    const query = new URLSearchParams();
    if (params?.date) query.set('date', params.date);
    if (params?.is_active !== undefined) query.set('is_active', String(params.is_active));
    const queryString = query.toString() ? `?${query.toString()}` : '';
    const res = await apiFetch(`/api/offers${queryString}`, {
      headers: { 'Accept': 'application/json' },
    });
    return readApiResponse(res);
  },

  /**
   * POST /api/offers
   */
  async createOffer(offerData: {
    offer_code?: string;
    product_name: string;
    description?: string;
    unit_price: number;
    order_cutoff_at: string;
    delivery_at: string;
    is_active?: boolean;
  }, image?: File | null): Promise<ApiResponse<Offer>> {
    const { headers, body } = offerBody(offerData, image);
    const res = await apiFetch(image ? '/api/offers/with-image' : '/api/offers', { method: 'POST', headers, body });
    const result = await readApiResponse<Offer>(res);
    if (!result.data?.offer_id || (image && !result.data.image_path)) {
      throw new Error('No se pudo confirmar la oferta y su portada. Revisa el catálogo antes de reintentar.');
    }
    return result;
  },

  async getOfferImage(offerId: string) {
    const res = await apiFetch(`/api/offers/${encodeURIComponent(offerId)}/image`, { cache: 'no-store' });
    return readApiResponse<{ image_url: string; expires_in: number }>(res);
  },

  /**
   * PATCH /api/offers/:id
   * Campos editables: product_name, unit_price, order_cutoff_at, delivery_at, is_active
   */
  async updateOffer(
    offerId: string,
    data: {
      product_name?: string;
      description?: string;
      unit_price?: number;
      order_cutoff_at?: string;
      delivery_at?: string;
      is_active?: boolean;
    },
    image?: File | null
  ): Promise<ApiResponse<Offer>> {
    const res = await apiFetch(`/api/offers/${encodeURIComponent(offerId)}`, {
      method: 'PATCH', ...offerBody(data, image),
    });
    const result = await readApiResponse<Offer>(res);
    if (result.data?.offer_id !== offerId || (image && !result.data.image_path)) {
      throw new Error('No se pudo confirmar la actualización de la oferta.');
    }
    return result;
  },

  /**
   * PATCH /api/offers/:id con { is_active: false }
   */
  async deactivateOffer(offerId: string): Promise<ApiResponse<Offer>> {
    const res = await apiFetch(`/api/offers/${encodeURIComponent(offerId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ is_active: false }),
    });
    return readApiResponse(res);
  },

  /**
   * POST /api/offers/:id/activate
   */
  async activateOffer(offerId: string): Promise<ApiResponse<Offer>> {
    const res = await apiFetch(`/api/offers/${encodeURIComponent(offerId)}/activate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
    return readApiResponse(res);
  },

  /**
   * GET /api/customers
   */
  async getCustomers(): Promise<ApiResponse<Customer[]>> {
    const res = await apiFetch('/api/customers?include_inactive=true', {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return readApiResponse(res);
  },

  /**
   * GET /api/customers/search?customer_phone=...
   * GET /customers?select=customer_id,customer_code,customer_name,customer_last_name,customer_phone,created_at,sector,block,house,customer_email&customer_phone=eq.<TELEFONO_INGRESADO>
   */
  async searchCustomerByPhone(phone: string): Promise<ApiResponse<Customer[]>> {
    const query = new URLSearchParams({ customer_phone: phone.trim() });
    const res = await apiFetch(`/api/customers/search?${query.toString()}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return readApiResponse(res);
  },

  /**
   * POST /api/customers
   */
  async createCustomer(customerData: any): Promise<ApiResponse<Customer>> {
    const res = await apiFetch('/api/customers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(customerData),
    });
    return readCustomerResponse(res);
  },

  /**
   * PATCH /api/customers/:id
   */
  async updateCustomer(customerId: string, data: Partial<Customer> | any): Promise<ApiResponse<Customer>> {
    const res = await apiFetch(`/api/customers/${encodeURIComponent(customerId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(data),
    });
    const result = await readCustomerResponse(res, customerId);
    if (data.is_active !== undefined && result.data.is_active !== data.is_active) {
      throw new Error('El servidor no confirmó el cambio de estado del cliente.');
    }
    return result;
  },

  /**
   * Desactivar cliente (PATCH is_active: false)
   */
  async deactivateCustomer(customerId: string): Promise<ApiResponse<Customer>> {
    return this.updateCustomer(customerId, { is_active: false });
  },

  async reactivateCustomer(customerId: string): Promise<ApiResponse<Customer>> {
    return this.updateCustomer(customerId, { is_active: true });
  },

  /**
   * GET /api/catalog_items?catalog_type_id=...
   * Consulta catálogos de métodos de pago y estados
   */
  async getCatalogItems(catalogTypeId?: string): Promise<ApiResponse<CatalogItem[]>> {
    const query = catalogTypeId ? `?catalog_type_id=${encodeURIComponent(catalogTypeId)}` : '';
    const res = await apiFetch(`/api/catalog_items${query}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });
    return readApiResponse(res);
  },
};
