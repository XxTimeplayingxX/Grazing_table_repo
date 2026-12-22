/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from './supabaseBrowserClient';

export interface OrderInsertPayload {
  commit_timestamp: string;
  eventType: 'INSERT';
  new: {
    order_id: string;
    order_code?: string | null;
    offer_id?: string;
    customer_id?: string;
    quantity?: number;
    unit_price?: number;
    total_amount?: number;
    payment_method_id?: string;
    status_id?: string;
    notes?: string | null;
    created_at?: string;
    [key: string]: any;
  };
  old: Record<string, any> | null;
  schema: string;
  table: string;
}

export interface OrderUpdatePayload {
  commit_timestamp: string;
  eventType: 'UPDATE';
  new: Record<string, any>;
  old: Record<string, any>;
  schema: string;
  table: string;
}

export interface OrderRealtimeCallbacks {
  onOrderInserted?: (payload: OrderInsertPayload, message: string) => void;
  onOrderUpdated?: (payload: OrderUpdatePayload) => void;
}

// Conjunto para evitar mostrar toasts duplicados por el mismo ID de pedido en reconexiones
const processedInsertIds = new Set<string>();

/**
 * Suscripción reutilizable a eventos Realtime de la tabla public.orders en Supabase.
 * - Escucha eventos INSERT (y deja preparado UPDATE).
 * - Genera el mensaje descriptivo del toast.
 * - Maneja limpieza y evita suscripciones duplicadas.
 */
export function subscribeToOrdersRealtime(callbacks: OrderRealtimeCallbacks): () => void {
  const supabase = getSupabaseBrowserClient();
  let channel: RealtimeChannel | null = null;
  let isCleanedUp = false;

  async function initAuthenticatedRealtime() {
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      console.warn('[Realtime] Error consultando sesión:', sessionError.message);
    }

    // No iniciar suscripción Realtime mientras session === null
    if (!session || !session.user) {
      console.log('[Realtime] No hay sesión activa. No se inicia suscripción Realtime.');
      return;
    }

    if (isCleanedUp) return;

    // Garantizar que no existan dos channels simultáneos para orders
    const existingChannels = supabase.getChannels();
    for (const ch of existingChannels) {
      if (ch.topic.includes('orders')) {
        supabase.removeChannel(ch);
      }
    }

    console.log('[Realtime] Subscribing to orders for:', session.user.email);

    channel = supabase
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
        },
        (payload: any) => {
          console.log('[Realtime] INSERT received:', payload.new?.order_id);

          const orderId = payload?.new?.order_id;
          if (orderId && processedInsertIds.has(orderId)) {
            return;
          }
          if (orderId) {
            processedInsertIds.add(orderId);
            if (processedInsertIds.size > 200) {
              const first = processedInsertIds.values().next().value;
              if (first) processedInsertIds.delete(first);
            }
          }

          const quantity = payload?.new?.quantity;
          let toastMessage = 'Nuevo pedido recibido';
          if (quantity !== undefined && quantity !== null) {
            const qtyNum = Number(quantity);
            const dishLabel = qtyNum === 1 ? 'plato' : 'platos';
            toastMessage = `Nuevo pedido recibido · ${qtyNum} ${dishLabel}`;
          }

          if (callbacks.onOrderInserted) {
            try {
              callbacks.onOrderInserted(payload as OrderInsertPayload, toastMessage);
            } catch (callbackErr) {
              console.error('[Realtime] Error executing onOrderInserted callback:', callbackErr);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
        },
        (payload: any) => {
          console.log('[Realtime] UPDATE received:', payload.new?.order_id);
          if (callbacks.onOrderUpdated) {
            try {
              callbacks.onOrderUpdated(payload as OrderUpdatePayload);
            } catch (callbackErr) {
              console.error('[Realtime] Error executing onOrderUpdated callback:', callbackErr);
            }
          }
        }
      )
      .subscribe((status, error) => {
        console.log('[Realtime] status:', status);
        if (error) {
          console.error('[Realtime] Subscription error:', error);
        }
      });
  }

  initAuthenticatedRealtime();

  // Función de limpieza
  return () => {
    isCleanedUp = true;
    if (channel) {
      supabase.removeChannel(channel);
    }
  };
}
