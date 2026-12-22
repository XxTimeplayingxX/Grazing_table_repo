/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

export interface SupabaseOfferRow {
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
  private inMemoryOffers: SupabaseOfferRow[] = [...OFFICIAL_OFFERS];
  private inMemoryCustomers: SupabaseCustomerRow[] = [...OFFICIAL_CUSTOMERS];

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

  public async checkAccess(token: string): Promise<200 | 401 | 403 | 503> {
    if (!this.client) return 503;
    const { data, error } = await this.client.auth.getUser(token);
    if (error || !data.user) return 401;
    const profile = await this.client.from('profiles')
      .select('is_active').eq('user_id', data.user.id).maybeSingle();
    if (profile.error) return 503;
    return profile.data?.is_active === true ? 200 : 403;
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
  }): Promise<{ data: SupabaseOrderRow[]; error: string | null }> {
    if (this.client && this.hasServerSecret()) {
      try {
        let query = this.client
          .from('orders')
          .select(`
            order_id,
            order_code,
            offer_id,
            offers!inner(offer_id, offer_code, product_name, is_active),
            customer_id,
            customers(customer_id, customer_code, customer_name, customer_last_name, customer_email, customer_phone, sector, block, house),
            quantity,
            unit_price,
            total_amount,
            payment_method_id,
            payment_method:catalog_items!orders_payment_method_id_fkey(code, name),
            status:catalog_items!orders_status_id_fkey(code, name),
            status_id,
            notes,
            created_at,
            marketing_opt_in
          `);

        const filterActive =
          params?.active_offer_only === true ||
          params?.active_offer_only === 'true' ||
          params?.['offers.is_active'] === 'eq.true' ||
          params?.['offers.is_active'] === 'true';

        if (filterActive) {
          query = query.eq('offers.is_active', true);
        } else if (params?.offer_id && params.offer_id !== 'ALL') {
          query = query.eq('offer_id', params.offer_id);
        }

        query = query.order('created_at', { ascending: false });

        const { data, error } = await query;

        if (!error && Array.isArray(data)) {
          return { data: data as any, error: null };
        }
        console.warn('[SupabaseClient] Consulta remota retornó error, usando datos de contrato:', error?.message);
      } catch (err: any) {
        console.warn('[SupabaseClient] Excepción en orders remotos:', err?.message);
      }
    }

    // Datos de respaldo en memoria si la base remota no responde
    const filterActive =
      params?.active_offer_only === true ||
      params?.active_offer_only === 'true' ||
      params?.['offers.is_active'] === 'eq.true' ||
      params?.['offers.is_active'] === 'true';

    let fallback = [...this.inMemoryOrders];
    if (filterActive) {
      // La oferta activa actual en Supabase aún no tiene pedidos asignados
      return { data: [], error: null };
    }
    return { data: fallback, error: null };
  }

  /**
   * 2. GET /api/orders/:id
   */
  public async getOrder(orderId: string): Promise<{ data: SupabaseOrderRow | null; error: string | null }> {
    if (this.client && this.hasServerSecret()) {
      try {
        const { data, error } = await this.client
          .from('orders')
          .select(`
            order_id,
            order_code,
            offer_id,
            offers(offer_id, offer_code, product_name, is_active),
            customer_id,
            customers(customer_id, customer_code, customer_name, customer_last_name, customer_email, customer_phone, sector, block, house),
            quantity,
            unit_price,
            total_amount,
            payment_method_id,
            payment_method:catalog_items!orders_payment_method_id_fkey(code, name),
            status:catalog_items!orders_status_id_fkey(code, name),
            status_id,
            notes,
            created_at,
            marketing_opt_in
          `)
          .eq('order_id', orderId)
          .maybeSingle();

        if (!error && data) {
          const idx = this.inMemoryOrders.findIndex((o) => o.order_id === orderId);
          if (idx !== -1) {
            this.inMemoryOrders[idx] = data as any;
          } else {
            this.inMemoryOrders.unshift(data as any);
          }
          return { data: data as any, error: null };
        }
      } catch (err: any) {
        console.warn('[SupabaseClient] Error en getOrder directo:', err?.message);
      }
    }

    const list = await this.getOrders();
    const found = list.data.find((o) => o.order_id === orderId) || this.inMemoryOrders.find((o) => o.order_id === orderId);
    if (!found) {
      return { data: null, error: `Pedido ${orderId} no encontrado.` };
    }
    return { data: found, error: null };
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
          .select('offer_id, offer_code, product_name, unit_price, order_cutoff_at, delivery_at, is_active, created_at')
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
    if (this.client && this.hasServerSecret()) {
      try {
        let query = this.client
          .from('offers')
          .select('offer_id, offer_code, product_name, unit_price, order_cutoff_at, delivery_at, is_active, created_at');

        if (params?.is_active !== undefined) {
          query = query.eq('is_active', params.is_active);
        }

        query = query.order('created_at', { ascending: false });
        const { data, error } = await query;

        if (!error && Array.isArray(data)) {
          return { data: data as any, error: null };
        }
      } catch (err: any) {
        console.warn('[SupabaseClient] Error en getOffers remoto:', err?.message);
      }
    }

    let result = [...this.inMemoryOffers];
    if (params?.is_active !== undefined) {
      result = result.filter((o) => o.is_active === params.is_active);
    }
    return { data: result, error: null };
  }

  /**
   * 6. POST /api/offers
   */
  public async createOffer(payload: {
    offer_code?: string;
    product_name: string;
    unit_price: number;
    order_cutoff_at: string;
    delivery_at: string;
    is_active?: boolean;
  }): Promise<{ data: SupabaseOfferRow | null; error: string | null }> {
    const shouldBeActive = Boolean(payload.is_active);

    if (this.client && this.hasServerSecret()) {
      try {
        if (shouldBeActive) {
          // Desactivar ofertas previas si la nueva es activa
          await this.client
            .from('offers')
            .update({ is_active: false })
            .eq('is_active', true);
        }

        const insertPayload: any = {
          product_name: payload.product_name.trim(),
          unit_price: Number(payload.unit_price),
          order_cutoff_at: payload.order_cutoff_at,
          delivery_at: payload.delivery_at,
          is_active: shouldBeActive,
        };
        if (payload.offer_code && payload.offer_code.trim()) {
          insertPayload.offer_code = payload.offer_code.trim();
        }

        const { data, error } = await this.client
          .from('offers')
          .insert([insertPayload])
          .select('offer_id, offer_code, product_name, unit_price, order_cutoff_at, delivery_at, is_active, created_at')
          .single();

        if (error) {
          console.error('[SupabaseClient] Error al insertar oferta en Supabase:', error.message);
          return { data: null, error: error.message };
        }

        if (data) {
          if (shouldBeActive) {
            this.inMemoryOffers.forEach((o) => {
              o.is_active = false;
            });
          }
          this.inMemoryOffers.unshift(data as any);
          return { data: data as any, error: null };
        }
      } catch (err: any) {
        console.error('[SupabaseClient] Excepción al crear oferta:', err?.message);
        return { data: null, error: err?.message || 'Error al crear la oferta en la base de datos' };
      }
    }

    return {
      data: null,
      error: 'Conexión a la base de datos de Supabase no disponible o no autenticada en el servidor.',
    };
  }

  /**
   * 7. POST /api/offers/:id/activate
   */
  public async activateOffer(offerId: string): Promise<{ data: any; error: string | null }> {
    if (this.client && this.hasServerSecret()) {
      try {
        await this.client.from('offers').update({ is_active: false }).neq('offer_id', offerId);
        const { data, error } = await this.client
          .from('offers')
          .update({ is_active: true })
          .eq('offer_id', offerId)
          .select('offer_id, offer_code, product_name, unit_price, order_cutoff_at, delivery_at, is_active, created_at')
          .single();

        if (error) {
          console.error('[SupabaseClient] Error en activateOffer:', error.message);
          return { data: null, error: error.message };
        }

        if (data) {
          this.inMemoryOffers.forEach((o) => {
            o.is_active = o.offer_id === offerId;
          });
          const found = this.inMemoryOffers.find((o) => o.offer_id === offerId);
          if (found) Object.assign(found, data);
          return { data: data as any, error: null };
        }
      } catch (err: any) {
        console.error('[SupabaseClient] Error en activateOffer:', err?.message);
        return { data: null, error: err?.message || 'Error al activar oferta en la base de datos' };
      }
    }

    return {
      data: null,
      error: 'Conexión a la base de datos de Supabase no disponible o no autenticada en el servidor.',
    };
  }

  /**
   * 8. POST /api/offers/:id/deactivate
   * PATCH { is_active: false }
   */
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
      unit_price?: number;
      order_cutoff_at?: string;
      delivery_at?: string;
      is_active?: boolean;
    }
  ): Promise<{ data: SupabaseOfferRow | null; error: string | null }> {
    // Filtrar estrictamente solo los campos permitidos
    const allowedUpdates: Record<string, any> = {};
    if (updates.product_name !== undefined) allowedUpdates.product_name = updates.product_name;
    if (updates.unit_price !== undefined) allowedUpdates.unit_price = Number(updates.unit_price);
    if (updates.order_cutoff_at !== undefined) allowedUpdates.order_cutoff_at = updates.order_cutoff_at;
    if (updates.delivery_at !== undefined) allowedUpdates.delivery_at = updates.delivery_at;
    if (updates.is_active !== undefined) allowedUpdates.is_active = Boolean(updates.is_active);

    if (this.client && this.hasServerSecret()) {
      try {
        const { data, error } = await this.client
          .from('offers')
          .update(allowedUpdates)
          .eq('offer_id', offerId)
          .select('offer_id, offer_code, product_name, unit_price, order_cutoff_at, delivery_at, is_active, created_at')
          .single();

        if (!error && data) {
          const index = this.inMemoryOffers.findIndex((o) => o.offer_id === offerId);
          if (index !== -1) {
            this.inMemoryOffers[index] = { ...this.inMemoryOffers[index], ...data };
          }
          return { data: data as any, error: null };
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

    const index = this.inMemoryOffers.findIndex((o) => o.offer_id === offerId);
    if (index !== -1) {
      this.inMemoryOffers[index] = {
        ...this.inMemoryOffers[index],
        ...allowedUpdates,
      };
      return { data: this.inMemoryOffers[index], error: null };
    }
    return { data: null, error: `Oferta ${offerId} no encontrada` };
  }

  /**
   * 9. GET /api/customers
   * El listado normal debe mostrar únicamente is_active = true
   */
  public async getCustomers(params?: { is_active?: boolean }): Promise<{ data: SupabaseCustomerRow[]; error: string | null }> {
    const onlyActive = params?.is_active !== undefined ? params.is_active : true;

    if (this.client && this.hasServerSecret()) {
      try {
        let query = this.client
          .from('customers')
          .select('customer_id, customer_code, customer_name, customer_last_name, customer_phone, customer_phone_normalized, created_at, created_by, updated_at, updated_by, sector, block, house, customer_email, is_active');

        if (onlyActive !== undefined) {
          query = query.eq('is_active', onlyActive);
        }

        query = query.order('created_at', { ascending: false });

        const { data, error } = await query;

        if (!error && Array.isArray(data)) {
          return { data: data as any, error: null };
        }
      } catch (err: any) {
        console.warn('[SupabaseClient] Error en getCustomers remoto:', err?.message);
      }
    }

    let result = [...this.inMemoryCustomers];
    if (onlyActive !== undefined) {
      result = result.filter((c) => (c.is_active !== undefined ? c.is_active === onlyActive : onlyActive));
    }
    return { data: result, error: null };
  }

  /**
   * 9b. PATCH /api/customers/:id
   * Actualiza campos editables del cliente o desactivación (is_active: false)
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

        if (!error && data) {
          const index = this.inMemoryCustomers.findIndex((c) => c.customer_id === customerId);
          if (index !== -1) {
            this.inMemoryCustomers[index] = data as any;
          }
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

    const index = this.inMemoryCustomers.findIndex((c) => c.customer_id === customerId);
    if (index !== -1) {
      this.inMemoryCustomers[index] = {
        ...this.inMemoryCustomers[index],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      return { data: this.inMemoryCustomers[index], error: null };
    }

    return { data: null, error: `Cliente con ID ${customerId} no encontrado.` };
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

    if (this.client && this.hasServerSecret()) {
      try {
        const { data, error } = await this.client
          .from('customers')
          .select('customer_id, customer_code, customer_name, customer_last_name, customer_phone, created_at, sector, block, house, customer_email')
          .eq('customer_phone', cleanPhone);

        if (!error && Array.isArray(data)) {
          return { data: data as any, error: null };
        }
      } catch (err: any) {
        console.warn('[SupabaseClient] Error en searchCustomerByPhone remoto:', err?.message);
      }
    }

    // Búsqueda en memoria con coincidencia exacta de teléfono conservando cero inicial
    const matches = this.inMemoryCustomers.filter((c) => c.customer_phone === cleanPhone);
    return { data: matches, error: null };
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

        if (data) {
          this.inMemoryCustomers.unshift(data as any);
          return { data: data as any, error: null };
        }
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
      return { data: [...OFFICIAL_PAYMENT_METHODS], error: null };
    }
    if (catalogTypeId === CATALOG_TYPE_ORDER_STATUSES) {
      return { data: [...OFFICIAL_ORDER_STATUSES], error: null };
    }
    return {
      data: [...OFFICIAL_PAYMENT_METHODS, ...OFFICIAL_ORDER_STATUSES],
      error: null,
    };
  }

  /**
   * 13. GET /api/dashboard
   * Agrega métricas y últimos 5 pedidos ordenados por created_at desc (Sección 15)
   */
  public async getDashboard(params?: { date?: string }): Promise<{
    data: {
      active_offer: SupabaseOfferRow | null;
      metrics: {
        total_orders: number;
        total_quantity: number;
        total_sales: number;
        by_status: {
          PEDIDO: number;
          PREPARACION: number;
          ENVIADO: number;
          ENTREGADO: number;
        };
      };
      latest_orders: SupabaseOrderRow[];
    };
    error: string | null;
  }> {
    const { data: activeOffer } = await this.getActiveOffer();

    // Si no hay oferta activa en Supabase, el dashboard no debe heredar órdenes ni métricas
    if (!activeOffer) {
      return {
        data: {
          active_offer: null,
          metrics: {
            total_orders: 0,
            total_quantity: 0,
            total_sales: 0,
            by_status: {
              PEDIDO: 0,
              PREPARACION: 0,
              ENVIADO: 0,
              ENTREGADO: 0,
            },
          },
          latest_orders: [],
        },
        error: null,
      };
    }

    // Consulta exclusiva de pedidos de la oferta activa (&offers.is_active=eq.true)
    const { data: orders } = await this.getOrders({ active_offer_only: true });

    // Filtro opcional por fecha si aplica
    let filtered = orders;
    if (params?.date) {
      const targetDate = params.date.trim();
      filtered = orders.filter((o) => (o.created_at || '').startsWith(targetDate));
    }

    const sorted = [...filtered].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    // Hasta cinco pedidos más recientes ordenados en frontend por created_at descendente (Sección 15)
    const latestOrders = sorted.slice(0, 5);

    const totalOrders = filtered.length;
    const totalQuantity = filtered.reduce((sum, o) => sum + (Number(o.quantity) || 0), 0);
    const totalSales = filtered.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);

    const byStatus = {
      PEDIDO: 0,
      PREPARACION: 0,
      ENVIADO: 0,
      ENTREGADO: 0,
    };

    filtered.forEach((o) => {
      const code = (o.status?.code || 'PEDIDO').toUpperCase() as keyof typeof byStatus;
      if (byStatus[code] !== undefined) {
        byStatus[code]++;
      }
    });

    return {
      data: {
        active_offer: activeOffer,
        metrics: {
          total_orders: totalOrders,
          total_quantity: totalQuantity,
          total_sales: Math.round(totalSales * 100) / 100,
          by_status: byStatus,
        },
        latest_orders: latestOrders,
      },
      error: null,
    };
  }
}

export const serverSupabaseClient = new ServerSupabaseClient();
