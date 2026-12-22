/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import dotenv from 'dotenv';
dotenv.config();

export interface BackendResponse<T = any> {
  success: boolean;
  data: T;
  error: { message: string } | null;
}

/**
 * Cliente de conexión directa desde el servidor Node hacia la Web App de Google Apps Script.
 * Usa la variable de entorno APPS_SCRIPT_API_URL.
 * El frontend NUNCA debe invocar directamente a Google Apps Script;
 * el servidor Node actúa como proxy seguro y centralizado.
 */
export class NodeAppsScriptApiClient {
  private apiUrl: string | undefined;

  constructor() {
    this.apiUrl = process.env.APPS_SCRIPT_API_URL?.trim();
  }

  /**
   * Refresca la URL desde el entorno en caso de cambio dinámico.
   */
  public getApiUrl(): string | undefined {
    return process.env.APPS_SCRIPT_API_URL?.trim() || this.apiUrl;
  }

  /**
   * Ejecuta una petición HTTP hacia la Web App de Google Apps Script.
   * Maneja redirecciones 302 automáticas (doGet/doPost de Apps Script).
   */
  private async request<T = any>(
    operation: string,
    options: {
      method?: 'GET' | 'POST';
      query?: Record<string, string | number | boolean | undefined>;
      body?: any;
    } = {}
  ): Promise<BackendResponse<T>> {
    const urlString = this.getApiUrl();

    if (!urlString) {
      const msg = 'APPS_SCRIPT_API_URL no está configurada en las variables de entorno del servidor.';
      console.warn(`[NodeApiClient] ${msg}`);
      return {
        success: false,
        data: null as any,
        error: { message: msg },
      };
    }

    try {
      const method = options.method || 'GET';
      const targetUrl = new URL(urlString);

      // Agregar la operación y query params
      targetUrl.searchParams.set('action', operation);
      if (options.query) {
        for (const [key, value] of Object.entries(options.query)) {
          if (value !== undefined && value !== null) {
            targetUrl.searchParams.set(key, String(value));
          }
        }
      }

      const fetchOptions: RequestInit = {
        method,
        headers: {
          'Accept': 'application/json',
          ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
        },
        redirect: 'follow',
      };

      if (method === 'POST') {
        let postBody: any;
        if (options.body && typeof options.body === 'object' && 'payload' in options.body) {
          postBody = {
            action: operation,
            payload: options.body.payload,
          };
        } else {
          postBody = {
            action: operation,
            payload: options.body || {},
          };
        }
        fetchOptions.body = JSON.stringify(postBody);
      }

      console.log(`[NodeApiClient] -> [${method}] ${operation} -> ${targetUrl.origin}${targetUrl.pathname}`);
      const response = await fetch(targetUrl.toString(), fetchOptions);

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        const errorMsg = `Error HTTP ${response.status} de Apps Script: ${errorText || response.statusText}`;
        console.error(`[NodeApiClient] Error en ${operation}:`, errorMsg);
        return {
          success: false,
          data: null as any,
          error: { message: errorMsg },
        };
      }

      const text = await response.text();
      let parsed: any;
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        let hint = '';
        if (
          text.includes('Sign in - Google Accounts') ||
          text.includes('accounts.google.com') ||
          text.includes('AccountChooser')
        ) {
          hint = ' La Web App de Apps Script requiere autenticación de Google. Para integraciones backend desatendidas, configúrala en Apps Script como: "Ejecutar como: Yo" y "Quién tiene acceso: Cualquier persona" (Execute as: Me, Who has access: Anyone).';
        }
        const errorMsg = `La respuesta de Google Apps Script no es un JSON válido.${hint}`;
        console.warn(`[NodeApiClient] ${errorMsg}`);
        return {
          success: false,
          data: null as any,
          error: {
            message: errorMsg,
          },
        };
      }

      // Estandarizar la respuesta: { success: boolean, data: any, error: { message: string } | null }
      if (typeof parsed === 'object' && parsed !== null && 'success' in parsed) {
        return {
          success: Boolean(parsed.success),
          data: parsed.data !== undefined ? parsed.data : null,
          error: parsed.error ? (typeof parsed.error === 'string' ? { message: parsed.error } : parsed.error) : null,
        };
      }

      // Si el script devolvió directamente el payload sin envoltura
      return {
        success: true,
        data: parsed,
        error: null,
      };
    } catch (error: any) {
      const errorMsg = error?.message || 'Error de conexión con Google Apps Script';
      console.error(`[NodeApiClient] Fallo de red en ${operation}:`, errorMsg);
      return {
        success: false,
        data: null as any,
        error: { message: errorMsg },
      };
    }
  }

  // ==========================================
  // OPERACIONES REQUERIDAS
  // ==========================================

  /**
   * 1. GET dashboard.get
   * Obtiene métricas y datos generales del dashboard (oferta activa, totales, etc.)
   */
  public async getDashboard(query?: { date?: string; offer_id?: string }): Promise<BackendResponse> {
    return this.request('dashboard.get', {
      method: 'GET',
      query,
    });
  }

  /**
   * 2. GET orders.list
   * Obtiene la lista de pedidos con filtros opcionales (status, date, search, offer_id)
   */
  public async getOrders(query?: {
    status?: string;
    date?: string;
    search?: string;
    offer_id?: string;
    limit?: number;
  }): Promise<BackendResponse> {
    return this.request('orders.list', {
      method: 'GET',
      query,
    });
  }

  /**
   * 3. GET orders.get
   * Obtiene el detalle de un pedido por su order_id
   */
  public async getOrder(orderId: string): Promise<BackendResponse> {
    return this.request('orders.get', {
      method: 'GET',
      query: { order_id: orderId, id: orderId },
    });
  }

  /**
   * 4. POST orders.create
   * Crea un nuevo pedido en Google Apps Script enviando:
   * { "action": "orders.create", "payload": { ... } }
   */
  public async createOrder(orderPayload: {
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
  }): Promise<BackendResponse> {
    return this.request('orders.create', {
      method: 'POST',
      body: {
        payload: orderPayload,
      },
    });
  }

  /**
   * 5. POST orders.changeStatus
   * Cambia el estado de un pedido enviando:
   * { "action": "orders.changeStatus", "payload": { order_id, new_status, changed_by } }
   */
  public async changeOrderStatus(
    orderId: string,
    newStatus: string,
    changedBy: string = 'INTERNAL_APP'
  ): Promise<BackendResponse> {
    return this.request('orders.changeStatus', {
      method: 'POST',
      body: {
        payload: {
          order_id: orderId,
          new_status: newStatus,
          changed_by: changedBy,
        },
      },
    });
  }

  /**
   * 6. GET offers.list
   * Obtiene la lista de ofertas con soporte para ?date=YYYY-MM-DD
   */
  public async getOffers(query?: { date?: string }): Promise<BackendResponse> {
    return this.request('offers.list', {
      method: 'GET',
      query,
    });
  }

  /**
   * 7. POST offers.create
   * Crea una nueva oferta enviando { "action": "offers.create", "payload": { ... } }
   */
  public async createOffer(offerPayload: {
    product_name: string;
    unit_price: number;
    order_cutoff_at: string;
    delivery_at: string;
    activate_immediately?: boolean;
  }): Promise<BackendResponse> {
    return this.request('offers.create', {
      method: 'POST',
      body: {
        payload: offerPayload,
      },
    });
  }

  /**
   * 8. POST offers.activate
   * Activa una oferta enviando { "action": "offers.activate", "payload": { "offer_id": "..." } }
   */
  public async activateOffer(offerId: string): Promise<BackendResponse> {
    return this.request('offers.activate', {
      method: 'POST',
      body: {
        payload: {
          offer_id: offerId,
        },
      },
    });
  }
}

export const nodeAppsScriptClient = new NodeAppsScriptApiClient();
