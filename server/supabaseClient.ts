/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { readAll } from './readAll.js';
import { hasCustomerId } from '../src/customerResponse.js';
import { randomUUID } from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const offerFields = 'offer_id, offer_code, product_name, description, image_path, unit_price, order_cutoff_at, delivery_at, is_active, created_at';

export interface SupabaseOfferRow {
  image_path?: string | null;
  description?: string | null;
  offer_id: string;
  offer_code: string | null;
  product_name: string;
  unit_price: number;
  order_cutoff_at: string;
  delivery_at: string;
  is_active: boolean;
  created_at: string;
}

export interface SupabaseCustomerRow {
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

export interface SupabaseCatalogItemRow {
  catalog_item_id: string;
  catalog_type_id: string;
  code: string;
  name: string;
  is_active: boolean;
}

export interface SupabaseOrderRow {
  payment_summary?: { amount_paid: number | null; balance_due: number | null; payment_status: string };
  order_items?: { product_name_snapshot: string; subtotal: number; delivery_at: string | null; status: { code: string }; order_item_id: string; quantity: number; offer_id: string; offers: { is_active: boolean } }[];
  order_id: string;
  order_code: string | null;
  offer_id: string;
  customer_id: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  payment_method_id: string;
  status_id: string;
  notes: string | null;
  created_at: string;
  marketing_opt_in?: boolean;
  offers: {
    offer_id: string;
    offer_code: string | null;
    product_name: string;
  } | null;
  customers: {
    block: string;
    house: string;
    sector: string;
    customer_id: string;
    customer_code: string | null;
    customer_name: string;
    customer_email: string | null;
    customer_phone: string;
    customer_last_name: string;
  } | null;
  payment_method: {
    code: string;
    name: string;
  } | null;
  status: {
    code: string;
    name: string;
  } | null;
}

// Catálogos oficiales según las especificaciones
export const CATALOG_TYPE_PAYMENT_METHODS = 'fcdd2a7e-fb91-4b11-8dc3-10b9fae2a300';
export const CATALOG_TYPE_ORDER_STATUSES = 'bb89ca10-6cb2-4504-bffb-6ae73cf8cf6f';

export const OFFICIAL_PAYMENT_METHODS: SupabaseCatalogItemRow[] = [
  {
    catalog_item_id: 'f87358d3-5cb9-4b6f-af76-a1acb684a178',
    catalog_type_id: CATALOG_TYPE_PAYMENT_METHODS,
    code: 'EFECTIVO',
    name: 'Efectivo',
    is_active: true,
  },
  {
    catalog_item_id: '375453db-636e-4fc2-8113-1f1308f83417',
    catalog_type_id: CATALOG_TYPE_PAYMENT_METHODS,
    code: 'TRANSFERENCIA',
    name: 'Transferencia',
    is_active: true,
  },
];

export const OFFICIAL_ORDER_STATUSES: SupabaseCatalogItemRow[] = [
  {
    catalog_item_id: '553b3ecf-5dce-4abc-a586-f90dbe11426d',
    catalog_type_id: CATALOG_TYPE_ORDER_STATUSES,
    code: 'PEDIDO',
    name: 'Pedido recibido',
    is_active: true,
  },
  {
    catalog_item_id: '7372c615-2c27-42f0-b93f-a022e081dea7',
    catalog_type_id: CATALOG_TYPE_ORDER_STATUSES,
    code: 'PREPARACION',
    name: 'En preparación',
    is_active: true,
  },
  {
    catalog_item_id: '5de005ec-04bc-4c7e-9c9f-5d4971cfc20b',
    catalog_type_id: CATALOG_TYPE_ORDER_STATUSES,
    code: 'ENVIADO',
    name: 'Enviado',
    is_active: true,
  },
  {
    catalog_item_id: '7803211a-de23-4991-a539-513c079c4c5d',
    catalog_type_id: CATALOG_TYPE_ORDER_STATUSES,
    code: 'ENTREGADO',
    name: 'Entregado',
    is_active: true,
  },
];

// Datos oficiales de contrato de lectura de pedidos (Sección 4)
export const OFFICIAL_CONTRACT_ORDERS: SupabaseOrderRow[] = [
  {
    order_id: '23b871da-03a9-40dd-bf29-4a7be471250a',
    order_code: null,
    offer_id: 'b526a892-0cca-4886-9220-28d842e3e22b',
    customer_id: 'ba029b6d-30c2-4034-9e38-3e88c1a005e6',
    quantity: 1,
    unit_price: 4.00,
    total_amount: 4.00,
    payment_method_id: 'f87358d3-5cb9-4b6f-af76-a1acb684a178',
    status_id: '7803211a-de23-4991-a539-513c079c4c5d',
    notes: '12 en punto',
    created_at: '2026-10-10T12:24:41.956903+00:00',
    marketing_opt_in: false,
    offers: {
      offer_id: 'b526a892-0cca-4886-9220-28d842e3e22b',
      offer_code: 'OFFER-202607-001',
      product_name: 'Guatita',
    },
    customers: {
      block: '3',
      house: '26',
      sector: 'Los Prados 1',
      customer_id: 'ba029b6d-30c2-4034-9e38-3e88c1a005e6',
      customer_code: null,
      customer_name: 'Javier',
      customer_email: 'daviquesan@gmail.com',
      customer_phone: '0982286558',
      customer_last_name: 'Maldonado Pendiente',
    },
    payment_method: {
      code: 'EFECTIVO',
      name: 'Efectivo',
    },
    status: {
      code: 'ENTREGADO',
      name: 'Entregado',
    },
  },
  {
    order_id: '06564251-f26d-477b-9e02-b28202fea5a2',
    order_code: null,
    offer_id: 'b526a892-0cca-4886-9220-28d842e3e22b',
    customer_id: 'fd11e8cc-4fe9-4b91-b404-03cc185b3253',
    quantity: 1,
    unit_price: 4.00,
    total_amount: 4.00,
    payment_method_id: '375453db-636e-4fc2-8113-1f1308f83417',
    status_id: '553b3ecf-5dce-4abc-a586-f90dbe11426d',
    notes: 'Después de las 12 y media',
    created_at: '2026-10-10T12:03:25.035066+00:00',
    marketing_opt_in: false,
    offers: {
      offer_id: 'b526a892-0cca-4886-9220-28d842e3e22b',
      offer_code: 'OFFER-202607-001',
      product_name: 'Guatita',
    },
    customers: {
      block: '11',
      house: '6',
      sector: 'Los Prados 3',
      customer_id: 'fd11e8cc-4fe9-4b91-b404-03cc185b3253',
      customer_code: null,
      customer_name: 'Eliana',
      customer_email: 'daviquesan@gmail.com',
      customer_phone: '0958871230',
      customer_last_name: 'Bazan',
    },
    payment_method: {
      code: 'TRANSFERENCIA',
      name: 'Transferencia',
    },
    status: {
      code: 'PEDIDO',
      name: 'Pedido recibido',
    },
  },
];

// Ofertas oficiales (Sección 8)
export const OFFICIAL_OFFERS: SupabaseOfferRow[] = [
  {
    offer_id: '0564e8d1-9a01-4b67-a704-6daed7b64c83',
    offer_code: null,
    product_name: 'Arroz Moro con Costilla de cerdo a la naranja',
    unit_price: 4.00,
    order_cutoff_at: '2026-10-10T23:00:00+00:00',
    delivery_at: '2026-10-11T17:00:00+00:00',
    is_active: true,
    created_at: '2026-10-10T15:50:53.652449+00:00',
  },
  {
    offer_id: 'b526a892-0cca-4886-9220-28d842e3e22b',
    offer_code: 'OFFER-202607-001',
    product_name: 'Guatita',
    unit_price: 4.00,
    order_cutoff_at: '2026-10-09T23:00:00+00:00',
    delivery_at: '2026-10-10T12:00:00+00:00',
    is_active: false,
    created_at: '2026-10-08T10:00:00+00:00',
  },
];

// Clientes oficiales (Sección 9)
export const OFFICIAL_CUSTOMERS: SupabaseCustomerRow[] = [
  {
    customer_id: 'ba029b6d-30c2-4034-9e38-3e88c1a005e6',
    customer_code: null,
    customer_name: 'Javier',
    customer_last_name: 'Maldonado Pendiente',
    customer_email: 'daviquesan@gmail.com',
    customer_phone: '0982286558',
    customer_phone_normalized: '593982286558',
    sector: 'Los Prados 1',
    block: '3',
    house: '26',
    created_at: '2026-10-06T14:10:33.708667+00:00',
    is_active: true,
  },
  {
    customer_id: 'fd11e8cc-4fe9-4b91-b404-03cc185b3253',
    customer_code: null,
    customer_name: 'Eliana',
    customer_last_name: 'Bazan',
    customer_email: 'daviquesan@gmail.com',
    customer_phone: '0958871230',
    customer_phone_normalized: '593958871230',
    sector: 'Los Prados 3',
    block: '11',
    house: '6',
    created_at: '2026-10-10T01:16:07.989691+00:00',
    is_active: true,
  },
];

export class ServerSupabaseClient {
  private client: SupabaseClient | null = null;
  private url: string = 'https://gwmrgdbdrsvugtpwqhdu.supabase.co';
  private key: string | undefined;
  private inMemoryOrders: SupabaseOrderRow[] = [...OFFICIAL_CONTRACT_ORDERS];

  constructor() {
    this.init();
  }

  private init() {
    const rawUrl = (
      process.env.SUPABASE_URL ||
      process.env.VITE_SUPABASE_URL ||
      'https://gwmrgdbdrsvugtpwqhdu.supabase.co'
    )?.trim();

    if (rawUrl) {
      this.url = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
    }

    this.key = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVER_SECRET?.trim();

    if (this.url && this.key && this.key !== '<SUPABASE_SERVER_SECRET>') {
      try {
        this.client = createClient(this.url, this.key, {
          auth: {
            persistSession: false,
            autoRefreshToken: true,
          },
        });
        console.log(`[SupabaseClient] Inicializado con URL: ${this.url}`);
      } catch (e: any) {
        console.warn(`[SupabaseClient] Advertencia al inicializar SDK: ${e?.message}`);
      }
    } else {
      console.log(`[SupabaseClient] Credencial <SUPABASE_SERVER_SECRET> pendiente en el servidor. URL configurada: ${this.url}`);
    }
  }

  public isConfigured(): boolean {
    return Boolean(this.client);
  }

  public async checkAccess(token: string, requireAdmin = false): Promise<200 | 401 | 403 | 503> {
    if (!this.client) return 503;
    const { data, error } = await this.client.auth.getUser(token);
    if (error && (!error.status || error.status >= 500 || error.status === 429)) return 503;
    if (error || !data.user) return 401;
    const profile = await this.client.from('profiles')
      .select('is_active, role').eq('user_id', data.user.id).maybeSingle();
    if (profile.error) return 503;
    return profile.data?.is_active === true && (!requireAdmin || profile.data.role === 'ADMIN') ? 200 : 403;
  }

  public hasServerSecret(): boolean {
    return Boolean(this.key && this.key !== '<SUPABASE_SERVER_SECRET>');
  }

  public getConfigurationStatus() {
    return {
      baseUrl: `${this.url}/rest/v1`,
      isConfigured: this.isConfigured(),
      hasServerSecret: this.hasServerSecret(),
      missingRequirement: this.hasServerSecret()
        ? null
        : 'Falta configurar credencial <SUPABASE_SERVER_SECRET> en el entorno del servidor para consultas autenticadas en vivo con RLS.',
    };
  }

  /**
   * 1. GET /api/orders
   * Estructura oficial según sección 4.
   */
  public async getOrders(params?: {
    date?: string;
    status?: string;
    search?: string;
    offer_id?: string;
    active_offer_only?: boolean | string;
    'offers.is_active'?: string;
  }, orderId?: string): Promise<{ data: SupabaseOrderRow[]; error: string | null }> {
    const client = this.client;
    if (!client || !this.hasServerSecret()) throw new Error('Supabase no está disponible.');
    const { data } = await readAll<SupabaseOrderRow>((from, to) => {
      let query = client.from('orders').select(`
        order_id,order_code,offer_id,customer_id,quantity,unit_price,total_amount,
        payment_method_id,status_id,notes,created_at,updated_at,marketing_opt_in,
        customers(customer_id,customer_code,customer_name,customer_last_name,customer_email,customer_phone,sector,block,house),
        payment_method:catalog_items!orders_payment_method_id_fkey(code,name),
        status:catalog_items!orders_status_id_fkey(code,name),
        order_items(order_item_id,offer_id,product_name_snapshot,quantity,status_id,delivery_at,notes,subtotal,
          status:catalog_items!status_id(code),offers(is_active,image_path)
          ${orderId ? `,unit_price,discount_reason,
            history:order_item_history(history_id,changed_at,previous_status:previous_data->>status_id,new_status:new_data->>status_id)` : ''})
        ${orderId ? ',order_payments(payment_id,paid_at,amount,payment_method_id,voided_at,void_reason,payment_method:catalog_items!payment_method_id(code,name),allocations:order_payment_allocations(order_item_id,amount,order_items(product_name_snapshot)))' : ''}
      `, { count: 'exact' }).eq('is_active', true)
        .eq('order_items.is_active', true)
        .order('created_at', { referencedTable: 'order_items' })
        .order('order_item_id', { referencedTable: 'order_items' });
      if (orderId) query = query.eq('order_id', orderId)
        .order('paid_at', { referencedTable: 'order_payments', ascending: false })
        .order('created_at', { referencedTable: 'order_payments', ascending: false })
        .order('changed_at', { referencedTable: 'order_items.history' });
      return query.order('created_at', { ascending: false })
        .order('order_id', { ascending: false }).range(from, to)
        .overrideTypes<SupabaseOrderRow[], { merge: false }>();
    });
    const active = String(params?.active_offer_only) === 'true' ||
      ['true', 'eq.true'].includes(params?.['offers.is_active'] ?? '');
    // Filtrar pedidos completos sin descartar otras líneas del mismo pedido.
    const rows = data.filter(row => {
      if (active) return row.order_items?.some(item => item.offers?.is_active);
      if (params?.offer_id && params.offer_id !== 'ALL')
        return row.order_items?.some(item => item.offer_id === params.offer_id);
      return true;
    });
    for (const row of rows) {
      if (row.order_items?.length) row.quantity = row.order_items.reduce((sum, item) => sum + item.quantity, 0);
    }
    // Consultar los dos niveles por lotes para evitar una petición por fila.
    const summaries = new Map();
    const details = new Map();
    for (let offset = 0; offset < rows.length; offset += 100) {
      const ids = rows.slice(offset, offset + 100).map(row => row.order_id);
      const [headers, lines] = await Promise.all([
        readAll((from, to) => client.from('order_payment_summary')
          .select('order_id,amount_paid,balance_due,payment_status', { count: 'exact' })
          .in('order_id', ids).order('order_id').range(from, to)),
        readAll((from, to) => client.from('order_item_payment_summary')
          .select('order_item_id,amount_paid,balance_due,payment_status,unallocated_order_amount', { count: 'exact' })
          .in('order_id', ids).order('order_item_id').range(from, to)),
      ]);
      headers.data.forEach(header => summaries.set(header.order_id, header));
      lines.data.forEach(line => details.set(line.order_item_id, line));
    }
    return { data: rows.map(row => ({
      ...row, payment_summary: summaries.get(row.order_id),
      order_items: row.order_items?.map(item => ({ ...item, payment_summary: details.get(item.order_item_id) })),
    })), error: null };
  }

  public async getOrder(orderId: string) {
    const orders = await this.getOrders(undefined, orderId);
    return { data: orders.data[0] ?? null, error: null };
  }

  /**
   * 3. POST /api/orders
   * Payload según sección 7
   */
  public async createOrder(payload: {
    offer_id: string;
    customer_id: string;
    quantity: number;
    unit_price: number;
    total_amount: number;
    payment_method_id: string;
    status_id: string;
    notes: string;
    marketing_opt_in?: boolean;
  }): Promise<{ data: SupabaseOrderRow | null; error: string | null }> {
    if (this.client && this.hasServerSecret()) {
      try {
        const { data, error } = await this.client
          .from('orders')
          .insert([payload])
          .select(`
            order_id,
            order_code,
            offer_id,
            customer_id,
            quantity,
            unit_price,
            total_amount,
            payment_method_id,
            status_id,
            notes,
            created_at,
            marketing_opt_in,
            offers(offer_id, offer_code, product_name),
            customers(customer_id, customer_code, customer_name, customer_last_name, customer_email, customer_phone, sector, block, house),
            payment_method:catalog_items!orders_payment_method_id_fkey(code, name),
            status:catalog_items!orders_status_id_fkey(code, name)
          `)
          .single();

        if (error) {
          console.error('[SupabaseClient] Error en insert remoto orders:', error.message);
          return { data: null, error: error.message };
        }

        if (data) {
          this.inMemoryOrders.unshift(data as any);
          return { data: data as any, error: null };
        }
      } catch (e: any) {
        console.error('[SupabaseClient] Excepción al insertar orden en base de datos:', e?.message);
        return { data: null, error: e?.message || 'Error al registrar pedido en la base de datos' };
      }
    }

    return {
      data: null,
      error: 'Conexión a la base de datos de Supabase no disponible o no autenticada en el servidor.',
    };
  }

  /**
   * 3b. PATCH /orders?order_id=eq.<UUID>
   * Cambia el estado del pedido persistiendo status_id UUID.
   * El trigger existente de Supabase se encarga de insertar en order_status_history.
   */
  public async updateOrderStatus(
    orderId: string,
    statusId: string,
    changedBy?: string
  ): Promise<{ data: any; error: string | null }> {
    const statusMap: Record<string, string> = {
      PEDIDO: '553b3ecf-5dce-4abc-a586-f90dbe11426d',
      PREPARACION: '7372c615-2c27-42f0-b93f-a022e081dea7',
      'PREPARACIÓN': '7372c615-2c27-42f0-b93f-a022e081dea7',
      ENVIADO: '5de005ec-04bc-4c7e-9c9f-5d4971cfc20b',
      ENTREGADO: '7803211a-de23-4991-a539-513c079c4c5d',
    };
    const cleanInput = (statusId || '').trim();
    const resolvedStatusId = statusMap[cleanInput.toUpperCase()] || cleanInput;

    if (this.client && this.hasServerSecret()) {
      try {
        const updatePayload: Record<string, any> = {
          status_id: resolvedStatusId,
          updated_at: new Date().toISOString(),
        };
        const isUUID = (str: string) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str.trim());
        if (changedBy && isUUID(changedBy)) {
          updatePayload.updated_by = changedBy.trim();
        }

        const { data, error } = await this.client
          .from('orders')
          .update(updatePayload)
          .eq('order_id', orderId)
          .select(`
            order_id,
            order_code,
            offer_id,
            customer_id,
            quantity,
            unit_price,
            total_amount,
            payment_method_id,
            status_id,
            notes,
            created_at,
            marketing_opt_in,
            offers(offer_id, offer_code, product_name),
            customers(customer_id, customer_code, customer_name, customer_last_name, customer_email, customer_phone, sector, block, house),
            payment_method:catalog_items!orders_payment_method_id_fkey(code, name),
            status:catalog_items!orders_status_id_fkey(code, name)
          `)
          .single();

        if (!error && data) {
          const index = this.inMemoryOrders.findIndex((o) => o.order_id === orderId);
          if (index !== -1) {
            this.inMemoryOrders[index] = data as any;
          }
          return { data, error: null };
        }
        if (error) {
          console.warn('[SupabaseClient] Error al actualizar status en Supabase:', error.message);
          return { data: null, error: error.message };
        }
      } catch (err: any) {
        console.warn('[SupabaseClient] Excepción en updateOrderStatus:', err?.message);
        return { data: null, error: err?.message || 'Error al cambiar estado' };
      }
    }

    const found = this.inMemoryOrders.find((o) => o.order_id === orderId);
    if (found) {
      found.status_id = resolvedStatusId;
      const statusObj = OFFICIAL_ORDER_STATUSES.find((s) => s.catalog_item_id === resolvedStatusId);
      if (statusObj) {
        found.status = { code: statusObj.code, name: statusObj.name };
      }
      return { data: found, error: null };
    }
    return { data: null, error: `Pedido ${orderId} no encontrado` };
  }

  /**
   * 3c. GET /order_status_history?order_id=eq.<UUID>
   * Consulta el historial real de cambios de estado desde public.order_status_history
   * ordenado por changed_at ASC con joins a catalog_items para previous_status y new_status.
   */
  public async getOrderHistory(orderId: string): Promise<{ data: any[]; error: string | null }> {
    const cleanId = (orderId || '').trim();
    if (!cleanId) return { data: [], error: null };

    if (this.client && this.hasServerSecret()) {
      try {
        const { data, error } = await this.client
          .from('order_status_history')
          .select(`
            history_id,
            order_id,
            previous_status_id,
            new_status_id,
            changed_at,
            changed_by,
            previous_status:catalog_items!order_status_history_previous_status_id_fkey(code, name),
            new_status:catalog_items!order_status_history_new_status_id_fkey(code, name)
          `)
          .eq('order_id', cleanId)
          .order('changed_at', { ascending: true });

        if (!error && Array.isArray(data)) {
          return { data, error: null };
        }
        if (error) {
          console.warn('[SupabaseClient] Error con joins en order_status_history, reintentando consulta plana:', error.message);
          // Fallback a consulta simple sin joins mapeando códigos con OFFICIAL_ORDER_STATUSES
          const fallbackRes = await this.client
            .from('order_status_history')
            .select('*')
            .eq('order_id', cleanId)
            .order('changed_at', { ascending: true });

          if (!fallbackRes.error && Array.isArray(fallbackRes.data)) {
            const mapped = fallbackRes.data.map((item: any) => {
              const prev = OFFICIAL_ORDER_STATUSES.find((s) => s.catalog_item_id === item.previous_status_id);
              const next = OFFICIAL_ORDER_STATUSES.find((s) => s.catalog_item_id === item.new_status_id);
              return {
                ...item,
                previous_status: prev ? { code: prev.code, name: prev.name } : null,
                new_status: next ? { code: next.code, name: next.name } : null,
              };
            });
            return { data: mapped, error: null };
          }
        }
      } catch (err: any) {
        console.warn('[SupabaseClient] Excepción en order_status_history:', err?.message);
      }
    }

    return { data: [], error: null };
  }

  /**
   * 4. GET /api/offers/active
   * Consulta según sección 8:
   * GET /offers?select=offer_id,offer_code,product_name,unit_price,order_cutoff_at,delivery_at,is_active,created_at&is_active=eq.true
   */
  public async getActiveOffer(): Promise<{ data: SupabaseOfferRow | null; error: string | null }> {
    if (this.client && this.hasServerSecret()) {
      try {
        const { data, error } = await this.client
          .from('offers')
          .select(offerFields)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (!error) {
          // Si Supabase responde exitosamente (incluso con null), esa es la fuente de verdad
          return { data: (data as any) || null, error: null };
        }
        console.warn('[SupabaseClient] Error al consultar oferta activa remota:', error?.message);
      } catch (err: any) {
        console.warn('[SupabaseClient] Error al consultar oferta activa remota:', err?.message);
      }
    }

    return { data: null, error: null };
  }

  /**
   * 5. GET /api/offers
   */
  public async getOffers(params?: { is_active?: boolean; date?: string }): Promise<{
    data: SupabaseOfferRow[];
    error: string | null;
  }> {
    const client = this.client;
    if (!client || !this.hasServerSecret()) throw new Error('Supabase no está disponible.');
    return readAll<SupabaseOfferRow>((from, to) => {
      let query = client
        .from('offers')
        .select(offerFields, { count: 'exact' });

      if (params?.is_active !== undefined) {
        query = query.eq('is_active', params.is_active);
      }
      return query.order('created_at', { ascending: false })
        .order('offer_id', { ascending: false }).range(from, to);
    });
  }

  /**
   * 6. POST /api/offers
   */
  public async createOffer(payload: {
    offer_code?: string;
    product_name: string;
    description?: string;
    unit_price: number;
    order_cutoff_at: string;
    delivery_at: string;
    is_active: boolean;
  }, image?: Buffer): Promise<{ data: SupabaseOfferRow | null; error: string | null }> {
    const client = this.client;
    if (!client || !this.hasServerSecret()) throw new Error('Supabase no está disponible.');
    const offer_id = randomUUID();
    const image_path = image ? `offers/${offer_id}/cover.jpg` : null;
    if (image && image_path) {
      const uploaded = await client.storage.from('images').upload(image_path, image, {
        contentType: 'image/jpeg', upsert: false,
      });
      if (uploaded.error || uploaded.data?.path !== image_path) {
        return { data: null, error: 'No se pudo subir la portada. La oferta no se creó.' };
      }
    }

    const { data, error, status } = await client.from('offers')
      .insert({ ...payload, offer_id, image_path, description: payload.description || null })
      .select(offerFields).single();
    if (error || data?.offer_id !== offer_id || data.image_path !== image_path) {
      // Un fallo de red puede ocultar un INSERT confirmado. Solo retirar la
      // portada recién subida cuando PostgREST rechaza explícitamente el INSERT.
      if (image_path && error && status >= 400 && status < 500 && status !== 406) {
        const cleanup = await client.storage.from('images').remove([image_path]);
        if (cleanup.error) console.warn('No se pudo retirar la portada sin asociar', offer_id);
      }
      return { data: null, error: error?.message || 'No se pudo confirmar la oferta. Revisa el catálogo antes de reintentar.' };
    }
    return { data, error: null };
  }

  public async getOfferImage(offerId: string) {
    if (!this.client || !this.hasServerSecret()) throw new Error('Supabase no está disponible.');
    const { data, error } = await this.client.from('offers').select('image_path')
      .eq('offer_id', offerId).maybeSingle();
    if (error) throw new Error('No se pudo consultar la portada.');
    const path = data?.image_path;
    if (!path) return null;
    if (!path.startsWith(`offers/${offerId}/`) || /(?:^|\/)\.{1,2}(?:\/|$)|[\\%?#]/.test(path)) {
      throw new Error('Ruta de imagen no válida.');
    }
    const signed = await this.client.storage.from('images').createSignedUrl(path, 300);
    if (signed.error || !signed.data?.signedUrl) throw new Error('No se pudo obtener la portada.');
    return { image_url: signed.data.signedUrl, expires_in: 300 };
  }

  public async activateOffer(offerId: string) {
    return this.updateOffer(offerId, { is_active: true });
  }

  public async deactivateOffer(offerId: string): Promise<{ data: any; error: string | null }> {
    return this.updateOffer(offerId, { is_active: false });
  }

  /**
   * 8b. PATCH /api/offers/:id
   * Campos editables:
   * product_name, unit_price, order_cutoff_at, delivery_at, is_active
   * No editar: offer_id, created_at, created_by
   */
  public async updateOffer(
    offerId: string,
    updates: {
      product_name?: string;
      description?: string | null;
      unit_price?: number;
      order_cutoff_at?: string;
      delivery_at?: string;
      is_active?: boolean;
    },
    image?: Buffer
  ): Promise<{ data: SupabaseOfferRow | null; error: string | null }> {
    // Filtrar estrictamente solo los campos permitidos
    const allowedUpdates: Record<string, any> = {};
    if (updates.description !== undefined) allowedUpdates.description = updates.description || null;
    if (updates.product_name !== undefined) allowedUpdates.product_name = updates.product_name;
    if (updates.unit_price !== undefined) allowedUpdates.unit_price = Number(updates.unit_price);
    if (updates.order_cutoff_at !== undefined) allowedUpdates.order_cutoff_at = updates.order_cutoff_at;
    if (updates.delivery_at !== undefined) allowedUpdates.delivery_at = updates.delivery_at;
    if (updates.is_active !== undefined) allowedUpdates.is_active = Boolean(updates.is_active);

    if (this.client && this.hasServerSecret()) {
      try {
        if (image) {
          if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(offerId)) {
            throw new Error('Identificador de oferta inválido.');
          }
          const path = `offers/${offerId}/${randomUUID()}.jpg`;
          const uploaded = await this.client.storage.from('images').upload(path, image, {
            contentType: 'image/jpeg', upsert: false,
          });
          if (uploaded.error || uploaded.data?.path !== path) throw new Error('No se pudo subir la portada.');
          allowedUpdates.image_path = path;
        }
        const { data, error, status } = await this.client
          .from('offers')
          .update(allowedUpdates)
          .eq('offer_id', offerId)
          .select(offerFields)
          .single();

        if (error && allowedUpdates.image_path && status >= 400 && status < 500 && status !== 406) {
          await this.client.storage.from('images').remove([allowedUpdates.image_path]);
        }
        if (!error && data?.offer_id === offerId &&
            (!image || data.image_path === allowedUpdates.image_path) &&
            (updates.is_active === undefined || data.is_active === updates.is_active)) {
          return { data, error: null };
        }
        if (error) {
          console.warn('[SupabaseClient] Error al actualizar oferta en Supabase:', error.message);
          return { data: null, error: error.message };
        }
      } catch (err: any) {
        console.warn('[SupabaseClient] Excepción al actualizar oferta:', err?.message);
        return { data: null, error: err?.message || 'Error al actualizar oferta' };
      }
    }

    return { data: null, error: 'No se pudo confirmar la actualización de la oferta.' };
  }

  /**
   * 9. GET /api/customers
   */
  public async getCustomers(params?: { is_active?: boolean }): Promise<{ data: SupabaseCustomerRow[]; error: string | null }> {
    const activeFilter = params?.is_active;

    const client = this.client;
    if (!client || !this.hasServerSecret()) throw new Error('Supabase no está disponible.');
    return readAll<SupabaseCustomerRow>((from, to) => {
      let query = client
        .from('customers')
        .select('customer_id, customer_code, customer_name, customer_last_name, customer_phone, customer_phone_normalized, created_at, created_by, updated_at, updated_by, sector, block, house, customer_email, is_active', { count: 'exact' });

      if (activeFilter !== undefined) {
        query = query.eq('is_active', activeFilter);
      }
      return query.order('created_at', { ascending: false })
        .order('customer_id', { ascending: false }).range(from, to);
    });
  }

  /**
   * 9b. PATCH /api/customers/:id
   * Actualiza los datos del cliente o su estado de activación.
   */
  public async updateCustomer(
    customerId: string,
    updates: Partial<SupabaseCustomerRow>
  ): Promise<{ data: SupabaseCustomerRow | null; error: string | null }> {
    if (this.client && this.hasServerSecret()) {
      try {
        const { data, error } = await this.client
          .from('customers')
          .update(updates)
          .eq('customer_id', customerId)
          .select('customer_id, customer_code, customer_name, customer_last_name, customer_phone, customer_phone_normalized, created_at, created_by, updated_at, updated_by, sector, block, house, customer_email, is_active')
          .single();

        if (!error && hasCustomerId(data) && data.customer_id === customerId &&
            (updates.is_active === undefined || data.is_active === updates.is_active)) {
          return { data: data as any, error: null };
        }
        if (error) {
          console.warn('[SupabaseClient] Error al actualizar cliente en Supabase:', error.message);
          return { data: null, error: error.message };
        }
      } catch (err: any) {
        console.warn('[SupabaseClient] Excepción al actualizar cliente:', err?.message);
        return { data: null, error: err?.message || 'Error al actualizar cliente' };
      }
    }

    return { data: null, error: 'No se pudo confirmar la actualización del cliente.' };
  }

  /**
   * 10. GET /api/customers/search?customer_phone=...
   * Consulta según sección 9:
   * GET /customers?select=customer_id,customer_code,customer_name,customer_last_name,customer_phone,created_at,sector,block,house,customer_email&customer_phone=eq.<TELEFONO_INGRESADO>
   */
  public async searchCustomerByPhone(phone: string): Promise<{ data: SupabaseCustomerRow[]; error: string | null }> {
    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      return { data: [], error: null };
    }

    if (!this.client || !this.hasServerSecret()) throw new Error('Supabase no está disponible.');
    const { data, error } = await this.client
      .from('customers')
      .select('customer_id, customer_code, customer_name, customer_last_name, customer_phone, customer_phone_normalized, created_at, sector, block, house, customer_email, is_active')
      .eq('customer_phone', cleanPhone)
      .eq('is_active', true);
    if (error) return { data: [], error: error.message };
    return { data, error: null };
  }

  /**
   * 11. POST /api/customers
   */
  public async createCustomer(customer: {
    customer_name: string;
    customer_last_name: string;
    customer_email: string;
    customer_phone: string;
    customer_phone_normalized: string;
    sector: string;
    block: string;
    house: string;
    is_active: boolean;
  }): Promise<{ data: SupabaseCustomerRow | null; error: string | null }> {
    const phone = customer.customer_phone.trim();
    const phoneNormalized =
      customer.customer_phone_normalized?.trim() ||
      (phone.startsWith('0') ? `593${phone.slice(1)}` : phone);

    const payloadToInsert = {
      customer_name: customer.customer_name.trim(),
      customer_last_name: customer.customer_last_name.trim(),
      customer_email: customer.customer_email?.trim() || null,
      customer_phone: phone,
      customer_phone_normalized: phoneNormalized,
      sector: customer.sector.trim(),
      block: customer.block.trim(),
      house: customer.house.trim(),
      is_active: customer.is_active !== undefined ? customer.is_active : true,
    };

    if (this.client && this.hasServerSecret()) {
      try {
        const { data, error } = await this.client
          .from('customers')
          .insert([payloadToInsert])
          .select('customer_id, customer_code, customer_name, customer_last_name, customer_phone, customer_phone_normalized, created_at, sector, block, house, customer_email, is_active')
          .single();

        if (error) {
          console.error('[SupabaseClient] Error al insertar cliente en Supabase remoto:', error.message);
          return { data: null, error: error.message };
        }

        if (!hasCustomerId(data)) {
          return { data: null, error: 'No se pudo confirmar el ID del cliente creado. Comprueba el directorio antes de reintentar.' };
        }
        return { data, error: null };
      } catch (err: any) {
        console.error('[SupabaseClient] Excepción al crear cliente en Supabase:', err?.message);
        return { data: null, error: err?.message || 'Error al crear cliente en la base de datos' };
      }
    }

    return {
      data: null,
      error: 'Conexión a la base de datos de Supabase no disponible o no autenticada en el servidor.',
    };
  }

  /**
   * 12. GET /api/catalog_items?catalog_type_id=...
   * Catálogos oficiales según secciones 11 y 12
   */
  public async getCatalogItems(catalogTypeId?: string): Promise<{ data: SupabaseCatalogItemRow[]; error: string | null }> {
    if (catalogTypeId === CATALOG_TYPE_PAYMENT_METHODS) {
      const { data, error } = await this.client!.from('catalog_items')
        .select('catalog_item_id,catalog_type_id,code,name,is_active')
        .eq('catalog_type_id', catalogTypeId).eq('is_active', true).order('sort_order');
      if (error) throw new Error(error.message);
      return { data: data ?? [], error: null };
    }
    if (catalogTypeId === CATALOG_TYPE_ORDER_STATUSES) {
      return { data: [...OFFICIAL_ORDER_STATUSES], error: null };
    }
    return {
      data: [...OFFICIAL_PAYMENT_METHODS, ...OFFICIAL_ORDER_STATUSES],
      error: null,
    };
  }

  private async dashboardReceipts(orders: { order_id: string; mixed: boolean; order_items: { order_item_id: string }[] }[]) {
    const client = this.client!;
    const result = new Map<string, { paid: number; unallocated: number; methods: Record<string, number> }>();
    for (let offset = 0; offset < orders.length; offset += 100) {
      const scope = new Map(orders.slice(offset, offset + 100).map(o => [
        o.order_id, o.mixed ? new Set(o.order_items.map(line => line.order_item_id)) : null,
      ]));
      const payments = await readAll((from, to) => client.from('order_payments')
        .select(`payment_id,order_id,amount,payment_method:catalog_items!payment_method_id(code),
          allocations:order_payment_allocations(order_item_id,amount)`, { count: 'exact' })
        .in('order_id', [...scope.keys()]).is('voided_at', null).order('payment_id').range(from, to)
        .overrideTypes<{ order_id: string; amount: number; payment_method: { code: string };
          allocations: { order_item_id: string; amount: number }[] }[], { merge: false }>());
      for (const payment of payments.data) {
        const ids = scope.get(payment.order_id);
        if (ids === undefined) continue;
        const receipt = result.get(payment.order_id) ?? { paid: 0, unallocated: 0, methods: {} };
        const method = payment.payment_method?.code ?? 'OTRO';
        const amount = Math.round(payment.amount * 100);
        let included = amount;
        if (ids) {
          included = 0;
          let allocated = 0;
          for (const allocation of payment.allocations) {
            const value = Math.round(allocation.amount * 100);
            allocated += value;
            if (ids.has(allocation.order_item_id)) included += value;
          }
          receipt.unallocated += Math.max(0, amount - allocated);
        }
        receipt.paid += included;
        receipt.methods[method] = (receipt.methods[method] ?? 0) + included;
        result.set(payment.order_id, receipt);
      }
    }
    return result;
  }

  public async getDashboard() {
    const client = this.client;
    if (!client || !this.hasServerSecret()) throw new Error('Supabase no está disponible.');
    const [offers, orders] = await Promise.all([
      this.getOffers({ is_active: true }),
      this.getOrders({ active_offer_only: true }),
    ]);
    const active = new Set(offers.data.map(offer => offer.offer_id));
    const selected = orders.data.flatMap(order => {
      const all = order.order_items ?? [];
      const lines = all.filter(line => line.offers?.is_active && active.has(line.offer_id));
      if (!lines.length) return [];
      return [{
        ...order, mixed: lines.length !== all.length, order_items: lines,
        quantity: lines.reduce((sum, line) => sum + line.quantity, 0),
        total_amount: lines.reduce((sum, line) => sum + Math.round(line.subtotal * 100), 0) / 100,
      }];
    });

    // En pedidos mixtos solo se atribuye a la oferta lo asignado a sus líneas.
    const receipts = await this.dashboardReceipts(selected);
    const distribution: Record<string, number> = { EFECTIVO: 0, TRANSFERENCIA: 0 };
    let mixedUnallocated = 0;
    for (const order of selected) {
      const amounts = receipts.get(order.order_id);
      for (const [method, amount] of Object.entries(amounts?.methods ?? {})) {
        distribution[method] = (distribution[method] ?? 0) + amount;
      }
      mixedUnallocated += amounts?.unallocated ?? 0;
    }
    const emptyCounts: Record<string, number> = { PEDIDO: 0, PREPARACION: 0, ENVIADO: 0, ENTREGADO: 0 };
    const statuses = { ...emptyCounts };
    const ranking = new Map<string, { offer_id: string; name: string; units: number; sales: number;
      orders: Set<string>; statuses: Record<string, number> }>();
    let sales = 0, collected = 0, pending = 0, unknown = 0, units = 0, preparing = 0;
    for (const order of selected) {
      const stage = Object.keys(emptyCounts).find(code => order.order_items.some(line => line.status.code === code));
      if (stage) statuses[stage]++;
      const subtotal = Math.round(order.total_amount * 100);
      const paid = receipts.get(order.order_id)?.paid ?? 0;
      sales += subtotal;
      collected += paid;
      pending += Math.max(0, subtotal - paid);
      if (order.payment_summary?.payment_status === 'SIN_VERIFICAR') unknown++;
      for (const line of order.order_items) {
        const status = line.status.code;
        units += line.quantity;
        if (status === 'PEDIDO' || status === 'PREPARACION') preparing += line.quantity;
        const product = ranking.get(line.offer_id) ?? { offer_id: line.offer_id, name: line.product_name_snapshot,
          units: 0, sales: 0, orders: new Set<string>(), statuses: { ...emptyCounts } };
        product.units += line.quantity;
        product.sales += Math.round(Number(line.subtotal) * 100);
        product.orders.add(order.order_id);
        product.statuses[status] = (product.statuses[status] ?? 0) + line.quantity;
        ranking.set(line.offer_id, product);
      }
    }
    const operations = selected.flatMap(order => order.order_items
      .filter(line => line.status.code !== 'ENTREGADO')
      .map(line => ({ order_id: order.order_id, code: order.order_code,
        customer: [order.customers?.customer_name, order.customers?.customer_last_name].filter(Boolean).join(' '),
        name: line.product_name_snapshot, quantity: line.quantity, status: line.status.code,
        id: line.order_item_id, due: line.delivery_at })));
    return {
      data: {
        active_offer: offers.data[0] ?? null, active_offers: offers.data,
        metrics: { total_orders: selected.length, total_details: selected.reduce((sum, o) => sum + o.order_items.length, 0),
          total_quantity: units, preparing, mixed_unallocated: mixedUnallocated / 100,
          total_sales: sales / 100, collected: collected / 100, pending: pending / 100, unknown, by_status: statuses },
        ranking: [...ranking.values()].map(p => ({ ...p, sales: p.sales / 100, orders: p.orders.size }))
          .sort((a, b) => b.units - a.units || b.sales - a.sales),
        distribution: Object.entries(distribution).map(([method, amount]) => ({ method, amount: amount / 100 })),
        operations, latest_orders: selected.slice(0, 5),
      }, error: null,
    };
  }
}

export const serverSupabaseClient = new ServerSupabaseClient();
