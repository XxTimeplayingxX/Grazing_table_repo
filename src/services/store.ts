/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import {
  ConfigItem,
  FormResponseItem,
  Offer,
  Order,
  OrderStatus,
  OrderStatusHistoryItem,
  SystemLogItem,
  getOrderStatusCode,
} from '../types';
import {
  INITIAL_CONFIG,
  INITIAL_FORM_RESPONSES,
  INITIAL_OFFERS,
  INITIAL_ORDERS,
  INITIAL_ORDER_STATUS_HISTORY,
  INITIAL_SYSTEM_LOGS,
} from '../mockData';
import { frontendApiClient, ENABLE_MOCKS } from './apiClient';

const STORAGE_KEYS = {
  OFFERS: 'grazing_table_offers_v1',
  ORDERS: 'grazing_table_orders_v1',
  HISTORY: 'grazing_table_history_v1',
  CONFIG: 'grazing_table_config_v1',
  LOGS: 'grazing_table_logs_v1',
  FORM_RESPONSES: 'grazing_table_form_responses_v1',
  OPERATOR: 'grazing_table_current_operator_v1',
};

class GrazingStore {
  private offers: Offer[] = [];
  private orders: Order[] = [];
  private history: OrderStatusHistoryItem[] = [];
  private config: ConfigItem[] = [];
  private logs: SystemLogItem[] = [];
  private formResponses: FormResponseItem[] = [];
  private listeners: Set<() => void> = new Set();
  private currentOperator: string = 'David Sánchez (Interno)';
  private isSyncing: boolean = false;

  constructor() {
    this.loadFromStorage();
    if (!ENABLE_MOCKS) {
      this.syncWithBackend().catch((err) => {
        console.warn('[GrazingStore] Fallback temporal activo (Backend inicial no disponible):', err?.message);
      });
    }
  }

  /**
   * Sincronización con el backend real en Google Apps Script a través del proxy Node (/api/*).
   * Si ENABLE_MOCKS es true o si el backend falla, se mantienen los mocks como fallback temporal.
   */
  public async syncWithBackend(): Promise<void> {
    if (ENABLE_MOCKS || this.isSyncing) return;
    this.isSyncing = true;

    try {
      console.log('[GrazingStore] Consultando backend proxy (/api/orders)...');
      const res = await frontendApiClient.getOrders();

      if (res && res.success && Array.isArray(res.data)) {
        console.log(`[GrazingStore] ${res.data.length} pedidos cargados exitosamente.`);
        this.orders = res.data;
        this.persist();
      }
    } catch (e: any) {
      console.warn('[GrazingStore] Fallo al consultar proxy Node:', e?.message);
    } finally {
      this.isSyncing = false;
    }
  }

  private loadFromStorage() {
    try {
      localStorage.removeItem(STORAGE_KEYS.OFFERS);
      this.offers = [];

      const savedOrders = localStorage.getItem(STORAGE_KEYS.ORDERS);
      this.orders = savedOrders ? JSON.parse(savedOrders) : (ENABLE_MOCKS ? [...INITIAL_ORDERS] : []);

      const savedHistory = localStorage.getItem(STORAGE_KEYS.HISTORY);
      this.history = savedHistory ? JSON.parse(savedHistory) : (ENABLE_MOCKS ? [...INITIAL_ORDER_STATUS_HISTORY] : []);

      const savedConfig = localStorage.getItem(STORAGE_KEYS.CONFIG);
      this.config = savedConfig ? JSON.parse(savedConfig) : [...INITIAL_CONFIG];

      const savedLogs = localStorage.getItem(STORAGE_KEYS.LOGS);
      this.logs = savedLogs ? JSON.parse(savedLogs) : (ENABLE_MOCKS ? [...INITIAL_SYSTEM_LOGS] : []);

      const savedFormResponses = localStorage.getItem(STORAGE_KEYS.FORM_RESPONSES);
      this.formResponses = savedFormResponses ? JSON.parse(savedFormResponses) : (ENABLE_MOCKS ? [...INITIAL_FORM_RESPONSES] : []);

      const savedOperator = localStorage.getItem(STORAGE_KEYS.OPERATOR);
      if (savedOperator) {
        this.currentOperator = savedOperator;
      }
    } catch (e) {
      console.error('Error loading grazing store from localStorage:', e);
      this.offers = ENABLE_MOCKS ? [...INITIAL_OFFERS] : [];
      this.orders = ENABLE_MOCKS ? [...INITIAL_ORDERS] : [];
      this.history = ENABLE_MOCKS ? [...INITIAL_ORDER_STATUS_HISTORY] : [];
      this.config = [...INITIAL_CONFIG];
      this.logs = ENABLE_MOCKS ? [...INITIAL_SYSTEM_LOGS] : [];
      this.formResponses = ENABLE_MOCKS ? [...INITIAL_FORM_RESPONSES] : [];
    }
  }

  private persist() {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(this.orders));
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
      localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(this.config));
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(this.logs));
      localStorage.setItem(STORAGE_KEYS.FORM_RESPONSES, JSON.stringify(this.formResponses));
      localStorage.setItem(STORAGE_KEYS.OPERATOR, this.currentOperator);
    } catch (e) {
      console.error('Error persisting grazing store to localStorage:', e);
    }
    this.notify();
  }

  private notify() {
    for (const listener of this.listeners) {
      listener();
    }
  }

  public subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // Getters
  public getOffers(): Offer[] {
    return [...this.offers];
  }

  public getOrders(): Order[] {
    return [...this.orders];
  }

  public getHistory(): OrderStatusHistoryItem[] {
    return [...this.history];
  }

  public getConfig(): ConfigItem[] {
    return [...this.config];
  }

  public getLogs(): SystemLogItem[] {
    return [...this.logs];
  }

  public getFormResponses(): FormResponseItem[] {
    return [...this.formResponses];
  }

  public getCurrentOperator(): string {
    return this.currentOperator;
  }

  public setCurrentOperator(operator: string) {
    this.currentOperator = operator;
    this.persist();
  }

  public getCurrentOfferId(): string {
    const configItem = this.config.find((c) => c.key === 'CURRENT_OFFER_ID');
    return configItem ? configItem.value : (this.offers[0]?.offer_id || '');
  }

  public getCurrentOffer(): Offer | undefined {
    const currentId = this.getCurrentOfferId();
    return this.offers.find((o) => o.offer_id === currentId) || this.offers[0];
  }

  public getOrderHistory(orderId: string): OrderStatusHistoryItem[] {
    return this.history
      .filter((h) => h.order_id === orderId)
      .sort((a, b) => new Date(a.changed_at).getTime() - new Date(b.changed_at).getTime());
  }

  // Business Actions
  public setCurrentOfferId(offerId: string, updatedBy?: string) {
    const offer = this.offers.find((o) => o.offer_id === offerId);
    if (!offer) return;

    const now = new Date().toISOString();
    const existingIndex = this.config.findIndex((c) => c.key === 'CURRENT_OFFER_ID');
    if (existingIndex >= 0) {
      this.config[existingIndex] = {
        key: 'CURRENT_OFFER_ID',
        value: offerId,
        updated_at: now,
      };
    } else {
      this.config.push({
        key: 'CURRENT_OFFER_ID',
        value: offerId,
        updated_at: now,
      });
    }

    this.addLogInternal({
      created_at: now,
      level: 'INFO',
      module: 'Offers',
      reference_id: offerId,
      message: `CURRENT_OFFER_ID actualizado a ${offerId} (${offer.product_name}) por ${updatedBy || this.currentOperator}.`,
    });

    this.persist();
  }

  public createManualOrder(data: {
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
  }): Order {
    const activeOffer = this.getCurrentOffer();
    if (!activeOffer) {
      throw new Error('No existe una oferta activa configurada.');
    }

    // Backend auto-generates order_id
    const maxNum = this.orders.reduce((max, order) => {
      const match = order.order_id.match(/ORD-(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        return num > max ? num : max;
      }
      return max;
    }, 1000);
    const order_id = `ORD-${maxNum + 1}`;

    const now = new Date().toISOString();
    const unit_price = activeOffer.unit_price;
    const total_amount = Math.round(data.quantity * unit_price * 100) / 100;

    const newOrder: Order = {
      order_id,
      offer_id: activeOffer.offer_id,
      created_at: now,
      customer_name: data.customer_name.trim(),
      customer_last_name: data.customer_last_name.trim(),
      customer_email: data.customer_email.trim(),
      customer_phone: data.customer_phone.trim(),
      sector: data.sector.trim(),
      block: data.block.trim(),
      house: data.house.trim(),
      product_name: activeOffer.product_name,
      quantity: data.quantity,
      unit_price,
      total_amount,
      payment_method: data.payment_method.trim(),
      status: 'PEDIDO', // Initial status always PEDIDO
      notes: data.notes.trim(),
      marketing_opt_in: data.marketing_opt_in,
      source_response_row: 'MANUAL',
    };

    this.orders.unshift(newOrder);

    // Register initial record in OrderStatusHistory
    const historyItem: OrderStatusHistoryItem = {
      history_id: `HIST-${String(this.history.length + 1).padStart(3, '0')}`,
      order_id,
      previous_status: null,
      new_status: 'PEDIDO',
      changed_at: now,
      changed_by: this.currentOperator,
    };
    this.history.push(historyItem);

    // Register in SystemLog
    this.addLogInternal({
      created_at: now,
      level: 'INFO',
      module: 'Orders',
      reference_id: order_id,
      message: `Pedido registrado manualmente por ${this.currentOperator}. Asignado a oferta activa ${activeOffer.offer_id}.`,
    });

    this.persist();

    return newOrder;
  }

  public updateOrderStatus(orderId: string, newStatus: OrderStatus, changedBy?: string): boolean {
    const orderIndex = this.orders.findIndex((o) => o.order_id === orderId);
    if (orderIndex === -1) return false;

    const currentOrder = this.orders[orderIndex];
    if (getOrderStatusCode(currentOrder) === newStatus) return true;

    const previousStatus: OrderStatus = getOrderStatusCode(currentOrder);
    const operator = changedBy || this.currentOperator;
    const now = new Date().toISOString();

    // Update order
    this.orders[orderIndex] = {
      ...currentOrder,
      status: newStatus,
    };

    // Append to OrderStatusHistory
    const historyItem: OrderStatusHistoryItem = {
      history_id: `HIST-${String(this.history.length + 1).padStart(3, '0')}`,
      order_id: orderId,
      previous_status: previousStatus,
      new_status: newStatus,
      changed_at: now,
      changed_by: operator,
    };
    this.history.push(historyItem);

    // Append to SystemLog
    this.addLogInternal({
      created_at: now,
      level: 'INFO',
      module: 'OrderStatus',
      reference_id: orderId,
      message: `Cambio de estado: ${previousStatus} -> ${newStatus} por ${operator}.`,
    });

    this.persist();

    return true;
  }

  public updateOrder(
    orderId: string,
    updates: {
      customer_name?: string;
      customer_last_name?: string;
      customer_phone?: string;
      customer_email?: string;
      sector?: string;
      block?: string;
      house?: string;
      quantity?: number;
      payment_method?: string;
      notes?: string;
    }
  ): boolean {
    const orderIndex = this.orders.findIndex((o) => o.order_id === orderId);
    if (orderIndex === -1) return false;

    const currentOrder = this.orders[orderIndex];
    const newQuantity = updates.quantity !== undefined ? updates.quantity : currentOrder.quantity;
    const newTotal = Math.round(newQuantity * currentOrder.unit_price * 100) / 100;

    this.orders[orderIndex] = {
      ...currentOrder,
      ...updates,
      quantity: newQuantity,
      total_amount: newTotal,
    };

    const now = new Date().toISOString();
    this.addLogInternal({
      created_at: now,
      level: 'INFO',
      module: 'Orders',
      reference_id: orderId,
      message: `Pedido ${orderId} editado/corregido en fecha actual por ${this.currentOperator}.`,
    });

    this.persist();
    return true;
  }

  public createOffer(data: {
    product_name: string;
    unit_price: number;
    order_cutoff_at: string;
    delivery_at: string;
  }): Offer {
    const now = new Date();
    const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const countMatches = this.offers.filter((off) => off.offer_id.includes(yyyymm)).length;
    const offer_id = `OFFER-${yyyymm}-${String(countMatches + 1).padStart(3, '0')}`;
    const createdAtIso = now.toISOString();

    const newOffer: Offer = {
      offer_id,
      product_name: data.product_name.trim(),
      unit_price: data.unit_price,
      order_cutoff_at: data.order_cutoff_at,
      delivery_at: data.delivery_at,
      created_at: createdAtIso,
    };

    this.offers.unshift(newOffer);

    this.addLogInternal({
      created_at: createdAtIso,
      level: 'INFO',
      module: 'Offers',
      reference_id: offer_id,
      message: `Nueva oferta creada: ${offer_id} (${newOffer.product_name}) a $${newOffer.unit_price.toFixed(2)}.`,
    });

    this.persist();
    return newOffer;
  }

  private addLogInternal(log: SystemLogItem) {
    this.logs.unshift(log);
  }

  public resetToDefaults() {
    this.offers = [...INITIAL_OFFERS];
    this.orders = [...INITIAL_ORDERS];
    this.history = [...INITIAL_ORDER_STATUS_HISTORY];
    this.config = [...INITIAL_CONFIG];
    this.logs = [...INITIAL_SYSTEM_LOGS];
    this.formResponses = [...INITIAL_FORM_RESPONSES];
    this.persist();
  }
}

export const store = new GrazingStore();

export function useGrazingStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsubscribe = store.subscribe(() => {
      setTick((t) => t + 1);
    });
    return unsubscribe;
  }, []);

  return {
    offers: store.getOffers(),
    orders: store.getOrders(),
    history: store.getHistory(),
    config: store.getConfig(),
    logs: store.getLogs(),
    formResponses: store.getFormResponses(),
    currentOperator: store.getCurrentOperator(),
    currentOfferId: store.getCurrentOfferId(),
    currentOffer: store.getCurrentOffer(),
    setCurrentOperator: (op: string) => store.setCurrentOperator(op),
    setCurrentOfferId: (id: string, updatedBy?: string) => store.setCurrentOfferId(id, updatedBy),
    createManualOrder: (data: Parameters<typeof store.createManualOrder>[0]) => store.createManualOrder(data),
    updateOrderStatus: (orderId: string, newStatus: OrderStatus, changedBy?: string) => store.updateOrderStatus(orderId, newStatus, changedBy),
    createOffer: (data: Parameters<typeof store.createOffer>[0]) => store.createOffer(data),
    updateOrder: (orderId: string, updates: Parameters<typeof store.updateOrder>[1]) => store.updateOrder(orderId, updates),
    getOrderHistory: (orderId: string) => store.getOrderHistory(orderId),
    syncWithBackend: () => store.syncWithBackend(),
    enableMocks: ENABLE_MOCKS,
    resetToDefaults: () => store.resetToDefaults(),
  };
}

export { ENABLE_MOCKS };
