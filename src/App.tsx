import { enableOrderSounds, playOrderCue } from './services/orderSounds';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ActiveTab, Order } from './types';
import { Header } from './components/Header';
import { MobileNav } from './components/MobileNav';
import { DashboardView } from './components/DashboardView';
import { OrdersView } from './components/OrdersView';
import { OffersView } from './components/OffersView';
import { CustomersView } from './components/CustomersView';
import { LogsView } from './components/LogsView';
import { NewOrderModal } from './components/NewOrderModal';
import { OrderDetailDrawer } from './components/OrderDetailDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider, useToast } from './components/Toast';
import { useGrazingStore } from './services/store';
import { subscribeToOrdersRealtime } from './services/orderRealtimeService';
import { frontendApiClient } from './services/apiClient';

function AppContent() {
  const { session, profile, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const showToast = useToast();
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const triggerRefresh = () => setRefreshTrigger((prev) => prev + 1);

  useEffect(enableOrderSounds, []);

  const selectedId = React.useRef<string | undefined>(undefined);
  selectedId.current = selectedOrder?.order_id;

  // Suscripción Realtime global a nivel de aplicación cuando existe sesión autenticada
  useEffect(() => {
    if (!session) return;

    let timer: number;
    const refreshSoon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(triggerRefresh, 300);
    };
    const unsubscribe = subscribeToOrdersRealtime({
      onDashboardChanged: refreshSoon,
      onDelivered: () => {
        showToast('Pedido entregado', 'success');
        playOrderCue('delivered');
      },
      onOrderInserted: (_payload, toastMessage) => {
        showToast(toastMessage, 'info');
        refreshSoon();
        playOrderCue('received');
      },
      onOrderUpdated: (payload) => {
        refreshSoon();
        // Si el drawer tiene abierto el pedido actualizado, sincronizarlo inmediatamente
        const updatedOrderId = payload?.new?.order_id;
        if (updatedOrderId && updatedOrderId === selectedId.current) {
          frontendApiClient.getOrder(updatedOrderId).then((res) => {
            if (res && res.success && res.data) {
              if (selectedId.current === updatedOrderId) setSelectedOrder(res.data);
            }
          }).catch(() => showToast('No se pudo actualizar el detalle del pedido.', 'info'));
        }
      },
    });

    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [session?.user.id, showToast]);

  // Usar selectedOrder directamente sin sobrescribirlo con datos antiguos de localStorage
  const activeSelectedOrder = selectedOrder;

  const handleOrderCreatedSuccess = (orderId: string) => {
    showToast(`Pedido ${orderId} creado con éxito y asignado a la oferta activa.`);
    triggerRefresh();
  };

  // 1. Estado de carga limpio mientras se verifica la sesión en Supabase
  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF8F5] text-[#231F1C]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F2EDE4] border border-[#DDD5C7] flex items-center justify-center shadow-xs">
            <span className="font-serif text-xl font-bold text-[#9C4A28]">KM</span>
          </div>
          <p className="text-xs text-[#7A7269] font-medium tracking-wide animate-pulse">
            Verificando sesión segura...
          </p>
        </div>
      </div>
    );
  }

  // 2. Si no hay sesión válida, mostrar pantalla de Login
  if (!session) {
    return <LoginView />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#231F1C] pb-20 md:pb-12">
      {/* Top Bar Header */}
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Main Viewport Content */}
      <ErrorBoundary fallbackTitle="Error al cargar la vista">
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              onNavigate={setActiveTab}
              onOpenNewOrder={() => setIsNewOrderModalOpen(true)}
              onSelectOrder={(order) => setSelectedOrder(order)}
              refreshTrigger={refreshTrigger}
            />
          )}

          {activeTab === 'pedidos' && (
            <OrdersView
              onOpenNewOrder={() => setIsNewOrderModalOpen(true)}
              onSelectOrder={(order) => setSelectedOrder(order)}
              refreshTrigger={refreshTrigger}
            />
          )}

          {activeTab === 'ofertas' && (
            <OffersView onOfferUpdated={triggerRefresh} canManage={profile?.role === 'ADMIN'} />
          )}

          {activeTab === 'clientes' && (
            <CustomersView />
          )}

          {activeTab === 'logs' && (
            <LogsView onSelectOrder={(order) => setSelectedOrder(order)} />
          )}
        </main>

        {/* New Order Modal (Accessible from Pedidos button) */}
        <NewOrderModal
          isOpen={isNewOrderModalOpen}
          onClose={() => setIsNewOrderModalOpen(false)}
          onSuccess={handleOrderCreatedSuccess}
        />

        {/* Order Detail Drawer (Lateral Panel) */}
        <OrderDetailDrawer
          canManagePayments={profile?.role === 'ADMIN'}
          order={activeSelectedOrder}
          onClose={() => setSelectedOrder(null)}
          onOrderUpdated={triggerRefresh}
        />
      </ErrorBoundary>

      {/* Mobile Ergonomic Bottom Tab Navigation */}
      <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </AuthProvider>
  );
}

