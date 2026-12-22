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
import { CheckCircle2, X } from 'lucide-react';
import { useGrazingStore } from './services/store';
import { subscribeToOrdersRealtime } from './services/orderRealtimeService';
import { frontendApiClient } from './services/apiClient';

function AppContent() {
  const { session, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const triggerRefresh = () => setRefreshTrigger((prev) => prev + 1);

  // Suscripción Realtime global a nivel de aplicación cuando existe sesión autenticada
  useEffect(() => {
    if (!session) return;

    const unsubscribe = subscribeToOrdersRealtime({
      onOrderInserted: (_payload, toastMessage) => {
        setFeedbackToast(toastMessage);
        triggerRefresh();
        setTimeout(() => {
          setFeedbackToast((curr) => (curr === toastMessage ? null : curr));
        }, 4500);
      },
      onOrderUpdated: (payload) => {
        triggerRefresh();
        // Si el drawer tiene abierto el pedido actualizado, sincronizarlo inmediatamente
        const updatedOrderId = payload?.new?.order_id;
        if (selectedOrder && updatedOrderId === selectedOrder.order_id) {
          frontendApiClient.getOrder(updatedOrderId).then((res) => {
            if (res && res.success && res.data) {
              setSelectedOrder(res.data);
            }
          });
        }
      },
    });

    return () => {
      unsubscribe();
    };
  }, [session, selectedOrder?.order_id]);

  // Usar selectedOrder directamente sin sobrescribirlo con datos antiguos de localStorage
  const activeSelectedOrder = selectedOrder;

  const handleOrderCreatedSuccess = (orderId: string) => {
    setFeedbackToast(`Pedido ${orderId} creado con éxito y asignado a la oferta activa.`);
    triggerRefresh();
    setTimeout(() => {
      setFeedbackToast(null);
    }, 4500);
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

      {/* Floating Success Feedback Toast */}
      {feedbackToast && (
        <div className="fixed top-18 right-4 z-50 flex items-center gap-3 px-4 py-3 bg-[#231F1C] text-white text-xs rounded-xl shadow-xl border border-[#3A342F] animate-in fade-in slide-in-from-top-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
          <span>{feedbackToast}</span>
          <button
            onClick={() => setFeedbackToast(null)}
            className="p-1 hover:bg-white/10 rounded-md transition-colors ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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
              onShowToast={(msg) => {
                setFeedbackToast(msg);
                setTimeout(() => setFeedbackToast(null), 4500);
              }}
            />
          )}

          {activeTab === 'ofertas' && (
            <OffersView onOfferUpdated={triggerRefresh} />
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
      <AppContent />
    </AuthProvider>
  );
}

