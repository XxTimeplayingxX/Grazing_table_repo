/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ORDER_STATUS_IDS } from '../types';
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
  onDelivered?: (orderId: string) => void;
  onDashboardChanged?: () => void;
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
  const pending = new Set<string>();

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

    // Realtime no siempre incluye el estado anterior. Solo avisar al pasar de abierto a entregado.
    for (let offset = 0; !isCleanedUp; offset += 500) {
      const { data: rows, error } = await supabase.from('orders').select('order_id')
        .eq('is_active', true).neq('status_id', ORDER_STATUS_IDS.ENTREGADO)
        .order('order_id').range(offset, offset + 499);
      if (error || !rows) break;
      rows.forEach(row => pending.add(row.order_id));
      if (rows.length < 500) break;
    }
    if (isCleanedUp) return;

    channel = supabase
      .channel('orders-realtime-' + Date.now())
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
        },
        (payload: any) => {
          if (isCleanedUp) return;

          const orderId = payload?.new?.order_id;
          if (orderId && processedInsertIds.has(orderId)) {
            return;
          }
          if (orderId) {
            if (payload.new.status_id !== ORDER_STATUS_IDS.ENTREGADO) pending.add(orderId);
            processedInsertIds.add(orderId);
            if (processedInsertIds.size > 200) {
              const first = processedInsertIds.values().next().value;
              if (first) processedInsertIds.delete(first);
            }
          }

          const quantity = payload?.new?.quantity;
          let toastMessage = 'Nuevo pedido recibido';
          if (Number(quantity) > 0) {
            const qtyNum = Number(quantity);
            const dishLabel = qtyNum === 1 ? 'unidad' : 'unidades';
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
          const id = payload.new?.order_id;
          if (isCleanedUp || !id) return;
          if (payload.new.is_active === false) pending.delete(id);
          else if (payload.new.status_id === ORDER_STATUS_IDS.ENTREGADO) {
            if (pending.delete(id)) callbacks.onDelivered?.(id);
          } else if (payload.new.status_id) pending.add(id);
          if (callbacks.onOrderUpdated) {
            try {
              callbacks.onOrderUpdated(payload as OrderUpdatePayload);
            } catch (callbackErr) {
              console.error('[Realtime] Error executing onOrderUpdated callback:', callbackErr);
            }
          }
        }
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_payments' },
        () => callbacks.onDashboardChanged?.())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'offers' },
        () => callbacks.onDashboardChanged?.())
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
