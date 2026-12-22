/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Customer, CustomerFormData } from '../types';
import { frontendApiClient } from '../services/apiClient';
import { AddCustomerModal } from './AddCustomerModal';
import { EditCustomerModal, EditCustomerFormData } from './EditCustomerModal';
import { ConfirmActionModal } from './ConfirmActionModal';
import { ScreenSkeleton } from './ScreenSkeleton';
import {
  Plus,
  Search,
  Filter,
  X,
  RefreshCw,
  AlertCircle,
  Users,
  ChevronDown,
  ChevronUp,
  Edit2,
  UserX,
  CheckCircle2,
} from 'lucide-react';

export const CustomersView: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modal Agregar Cliente
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Modal Editar Cliente
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Modal Desactivar Cliente (ConfirmActionModal)
  const [deactivatingCustomer, setDeactivatingCustomer] = useState<Customer | null>(null);
  const [isDeactivateModalOpen, setIsDeactivateModalOpen] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);

  // Panel de filtros en mobile / tablet desplegable
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Filtros:
  // 1. sector, 2. block, 3. house, 4. customer_phone_normalized, 5. customer_name, 6. customer_last_name
  const [filterSector, setFilterSector] = useState('');
  const [filterBlock, setFilterBlock] = useState('');
  const [filterHouse, setFilterHouse] = useState('');
  const [filterPhoneNormalized, setFilterPhoneNormalized] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterLastName, setFilterLastName] = useState('');

  // Feedback Toast tras acciones
  const [feedbackToast, setFeedbackToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setFeedbackToast({ message, type });
    setTimeout(() => {
      setFeedbackToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  };

  // Cargar clientes de Supabase vía API proxy (solo is_active = true)
  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await frontendApiClient.getCustomers();
      if (res && res.success && Array.isArray(res.data)) {
        setCustomers(res.data);
      } else {
        const msg = res?.error?.message || 'Error al obtener los clientes desde Supabase.';
        setError(msg);
        setCustomers([]);
      }
    } catch (err: any) {
      setError(err?.message || 'Error de conexión con el servidor Supabase.');
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  // Filtrado local en frontend de los 6 campos requeridos
  const filteredCustomers = useMemo(() => {
    return customers.filter((cust) => {
      // 1. sector
      if (filterSector.trim()) {
        const val = (cust.sector || '').toLowerCase();
        if (!val.includes(filterSector.trim().toLowerCase())) return false;
      }
      // 2. block
      if (filterBlock.trim()) {
        const val = (cust.block || '').toLowerCase();
        if (!val.includes(filterBlock.trim().toLowerCase())) return false;
      }
      // 3. house
      if (filterHouse.trim()) {
        const val = (cust.house || '').toLowerCase();
        if (!val.includes(filterHouse.trim().toLowerCase())) return false;
      }
      // 4. customer_phone_normalized
      if (filterPhoneNormalized.trim()) {
        const val = (cust.customer_phone_normalized || '').toLowerCase();
        if (!val.includes(filterPhoneNormalized.trim().toLowerCase())) return false;
      }
      // 5. customer_name
      if (filterName.trim()) {
        const val = (cust.customer_name || '').toLowerCase();
        if (!val.includes(filterName.trim().toLowerCase())) return false;
      }
      // 6. customer_last_name
      if (filterLastName.trim()) {
        const val = (cust.customer_last_name || '').toLowerCase();
        if (!val.includes(filterLastName.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [
    customers,
    filterSector,
    filterBlock,
    filterHouse,
    filterPhoneNormalized,
    filterName,
    filterLastName,
  ]);

  const hasActiveFilters = Boolean(
    filterSector ||
    filterBlock ||
    filterHouse ||
    filterPhoneNormalized ||
    filterName ||
    filterLastName
  );

  const clearFilters = () => {
    setFilterSector('');
    setFilterBlock('');
    setFilterHouse('');
    setFilterPhoneNormalized('');
    setFilterName('');
    setFilterLastName('');
  };

  // 1. Manejo de creación de nuevo cliente
  const handleAddCustomerSubmit = async (formData: CustomerFormData): Promise<boolean> => {
    try {
      const res = await frontendApiClient.createCustomer(formData);
      if (res && res.success && res.data) {
        showToast(`Cliente ${formData.customer_name} ${formData.customer_last_name || ''} agregado exitosamente.`);
        await fetchCustomers();
        return true;
      } else {
        throw new Error(res?.error?.message || 'No se pudo crear el cliente.');
      }
    } catch (err: any) {
      showToast(err?.message || 'Error al agregar cliente.', 'error');
      throw err;
    }
  };

  // 2. Manejo de edición de cliente (PATCH con customer_id)
  const handleOpenEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (customerId: string, data: EditCustomerFormData): Promise<boolean> => {
    try {
      const res = await frontendApiClient.updateCustomer(customerId, data);
      if (res && res.success) {
        showToast(`Cliente ${data.customer_name} ${data.customer_last_name || ''} actualizado correctamente.`);
        await fetchCustomers();
        return true;
      } else {
        showToast(res?.error?.message || 'Error al actualizar el cliente en Supabase.', 'error');
        return false;
      }
    } catch (err: any) {
      showToast(err?.message || 'Error de conexión al actualizar cliente.', 'error');
      return false;
    }
  };

  // 3. Manejo de desactivación de cliente (soft PATCH is_active: false)
  const handleOpenDeactivate = (customer: Customer) => {
    setDeactivatingCustomer(customer);
    setIsDeactivateModalOpen(true);
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivatingCustomer) return;
    setIsDeactivating(true);
    try {
      const res = await frontendApiClient.deactivateCustomer(deactivatingCustomer.customer_id);
      if (res && res.success) {
        showToast(`Cliente ${deactivatingCustomer.customer_name} desactivado correctamente.`);
        setIsDeactivateModalOpen(false);
        setDeactivatingCustomer(null);
        await fetchCustomers();
      } else {
        showToast(res?.error?.message || 'No se pudo desactivar el cliente.', 'error');
      }
    } catch (err: any) {
      showToast(err?.message || 'Error al desactivar cliente.', 'error');
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in duration-200">
      {/* Toast flotante de feedback */}
      {feedbackToast && (
        <div
          className={`fixed top-20 right-4 z-50 flex items-center gap-3 px-4 py-3 text-white text-xs rounded-xl shadow-xl border animate-in fade-in slide-in-from-top-2 duration-200 ${
            feedbackToast.type === 'error'
              ? 'bg-red-950 border-red-700'
              : 'bg-[#231F1C] border-[#3A342F]'
          }`}
        >
          {feedbackToast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{feedbackToast.message}</span>
          <button
            onClick={() => setFeedbackToast(null)}
            className="p-1 hover:bg-white/10 rounded-md transition-colors ml-2 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Encabezado Principal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#231F1C]">
              Clientes
            </h1>
            {!loading && !error && customers.length > 0 && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-[#FAF5F0] border border-[#F3E5D8] text-[#9C4A28] shadow-2xs">
                <Users className="w-3.5 h-3.5" />
                <span>
                  {filteredCustomers.length}{' '}
                  {filteredCustomers.length === 1 ? 'cliente activo' : 'clientes activos'}
                </span>
              </div>
            )}
          </div>
          <p className="text-xs text-[#7A7269] mt-0.5">
            Gestión y directorio de clientes activos de KM en Supabase
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {/* Botón refrescar */}
          <button
            onClick={fetchCustomers}
            disabled={loading}
            title="Actualizar listado de clientes"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-[#EAE3D9] bg-white text-[#524B43] hover:bg-[#FAF8F5] transition-colors cursor-pointer shadow-xs disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#7A7269] ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          {/* Toggle de filtros en Mobile */}
          {!loading && !error && customers.length > 0 && (
            <button
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className={`lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer shadow-xs ${
                showMobileFilters || hasActiveFilters
                  ? 'bg-[#F2EDE4] text-[#231F1C] border-[#DDD5C7]'
                  : 'bg-white text-[#524B43] border-[#EAE3D9] hover:bg-[#FAF8F5]'
              }`}
            >
              <Filter className="w-3.5 h-3.5 text-[#9C4A28]" />
              <span>Filtros</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-[#9C4A28]" title="Filtros activos" />
              )}
              {showMobileFilters ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#7A7269]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#7A7269]" />
              )}
            </button>
          )}

          {/* Botón principal: Agregar Cliente */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-sm active:scale-[0.99] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar Cliente</span>
          </button>
        </div>
      </div>

      {/* ESTADO 1: CARGA (Skeleton) */}
      {loading && <ScreenSkeleton type="customers" />}

      {/* ESTADO 2: ERROR con Reintentar */}
      {!loading && error && (
        <div className="bg-red-50/70 border border-red-200 rounded-2xl p-6 sm:p-8 text-center space-y-3 shadow-xs animate-in fade-in duration-150">
          <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h3 className="font-serif font-bold text-base text-[#231F1C]">
            Error al consultar los clientes
          </h3>
          <p className="text-xs text-red-700 max-w-md mx-auto leading-relaxed">
            {error}
          </p>
          <div className="pt-2">
            <button
              onClick={fetchCustomers}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      )}

      {/* ESTADO 3: VACÍO (0 clientes activos en Supabase) */}
      {!loading && !error && customers.length === 0 && (
        <div className="bg-white border border-[#EAE3D9] rounded-2xl p-12 sm:p-16 text-center space-y-4 shadow-xs animate-in fade-in duration-150">
          <div className="w-12 h-12 rounded-full bg-[#FAF5F0] text-[#9C4A28] border border-[#F3E5D8] flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg sm:text-xl text-[#231F1C]">
              No hay clientes actualmente
            </h3>
            <p className="text-xs text-[#7A7269] max-w-sm mx-auto mt-1">
              Actualmente no existen registros de clientes activos en el sistema. Puedes agregar el primer cliente usando el botón a continuación.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar Cliente</span>
            </button>
          </div>
        </div>
      )}

      {/* ESTADO 4: CON DATOS (Listado normal único con filtros) */}
      {!loading && !error && customers.length > 0 && (
        <div className="space-y-4">
          {/* Barra de Filtros */}
          <div
            className={`bg-white border border-[#EAE3D9] rounded-2xl p-4 shadow-2xs space-y-3 ${
              showMobileFilters ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-[#9C4A28]" />
                <span className="text-xs font-bold text-[#524B43] uppercase tracking-wider">
                  Filtros de Búsqueda
                </span>
                {hasActiveFilters && (
                  <span className="text-[11px] text-[#9C4A28] font-semibold">
                    (Filtros activos)
                  </span>
                )}
              </div>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="text-xs text-[#9C4A28] hover:underline flex items-center gap-1 font-medium cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Limpiar filtros</span>
                </button>
              )}
            </div>

            {/* Cuadrícula de 6 filtros */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
              {/* 1. sector */}
              <div>
                <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                  Sector
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej. Los Prados 3"
                    value={filterSector}
                    onChange={(e) => setFilterSector(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                  />
                  {filterSector && (
                    <button
                      onClick={() => setFilterSector('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7269] hover:text-[#231F1C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* 2. block */}
              <div>
                <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                  Manzana/Bloque
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej. 11"
                    value={filterBlock}
                    onChange={(e) => setFilterBlock(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                  />
                  {filterBlock && (
                    <button
                      onClick={() => setFilterBlock('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7269] hover:text-[#231F1C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* 3. house */}
              <div>
                <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                  Villa/Casa
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej. 6"
                    value={filterHouse}
                    onChange={(e) => setFilterHouse(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                  />
                  {filterHouse && (
                    <button
                      onClick={() => setFilterHouse('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7269] hover:text-[#231F1C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* 4. customer_phone_normalized */}
              <div>
                <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                  Teléfono normalizado
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej. 593958871230"
                    value={filterPhoneNormalized}
                    onChange={(e) => setFilterPhoneNormalized(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C] font-mono"
                  />
                  {filterPhoneNormalized && (
                    <button
                      onClick={() => setFilterPhoneNormalized('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7269] hover:text-[#231F1C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* 5. customer_name */}
              <div>
                <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                  Nombre
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej. Eliana"
                    value={filterName}
                    onChange={(e) => setFilterName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                  />
                  {filterName && (
                    <button
                      onClick={() => setFilterName('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7269] hover:text-[#231F1C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* 6. customer_last_name */}
              <div>
                <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
                  Apellido
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ej. Bazan"
                    value={filterLastName}
                    onChange={(e) => setFilterLastName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 text-[#231F1C]"
                  />
                  {filterLastName && (
                    <button
                      onClick={() => setFilterLastName('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A7269] hover:text-[#231F1C] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tabla de Clientes */}
          {filteredCustomers.length === 0 ? (
            <div className="bg-white border border-[#EAE3D9] rounded-2xl p-12 text-center space-y-3 shadow-xs animate-in fade-in duration-150">
              <div className="w-10 h-10 rounded-full bg-[#FAF5F0] text-[#9C4A28] flex items-center justify-center mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-base text-[#231F1C]">
                No se encontraron clientes con estos filtros
              </h3>
              <p className="text-xs text-[#7A7269] max-w-md mx-auto">
                Ninguno de los registros coincide con los criterios especificados. Puedes limpiar los filtros o registrar un nuevo cliente.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#FAF8F5] cursor-pointer shadow-2xs"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Limpiar filtros</span>
                </button>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] rounded-xl hover:bg-[#853E20] cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar Cliente</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#EAE3D9] rounded-2xl shadow-xs overflow-hidden">
              <div className="overflow-x-auto max-w-full">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b border-[#EAE3D9] text-[#7A7269] text-[11px] font-semibold uppercase tracking-wider">
                      <th className="py-3.5 px-4 sticky left-0 bg-[#FAF8F5] z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                        Cliente
                      </th>
                      <th className="py-3.5 px-4">Correo</th>
                      <th className="py-3.5 px-4">Teléfono</th>
                      <th className="py-3.5 px-4">Tel. Normalizado</th>
                      <th className="py-3.5 px-4">Sector</th>
                      <th className="py-3.5 px-4">Manzana</th>
                      <th className="py-3.5 px-4">Villa / Casa</th>
                      <th className="py-3.5 px-4">Estado</th>
                      <th className="py-3.5 px-4 font-mono text-[10px]">ID Cliente</th>
                      <th className="py-3.5 px-4 text-right sticky right-0 bg-[#FAF8F5] z-10 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE3D9]/60">
                    {filteredCustomers.map((cust) => {
                      const fullName = `${cust.customer_name} ${cust.customer_last_name || ''}`.trim();
                      return (
                        <tr
                          key={cust.customer_id}
                          className="hover:bg-[#FAF8F5]/80 transition-colors group"
                        >
                          {/* 1. Nombre Completo (Sticky left) */}
                          <td className="py-3.5 px-4 sticky left-0 bg-white group-hover:bg-[#FAF8F5] transition-colors z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] whitespace-nowrap">
                            <div className="font-semibold text-sm text-[#231F1C]">
                              {fullName}
                            </div>
                            {cust.customer_code && (
                              <div className="text-[10px] font-mono text-[#7A7269]">
                                {cust.customer_code}
                              </div>
                            )}
                          </td>

                          {/* 2. Correo electrónico */}
                          <td className="py-3.5 px-4 font-mono text-[#524B43] whitespace-nowrap">
                            {cust.customer_email || '—'}
                          </td>

                          {/* 3. Teléfono */}
                          <td className="py-3.5 px-4 font-mono text-[#231F1C] font-medium whitespace-nowrap">
                            {cust.customer_phone || '—'}
                          </td>

                          {/* 4. Teléfono normalizado */}
                          <td className="py-3.5 px-4 font-mono text-[#7A7269] whitespace-nowrap">
                            {cust.customer_phone_normalized || '—'}
                          </td>

                          {/* 5. Sector */}
                          <td className="py-3.5 px-4 text-[#524B43] whitespace-nowrap">
                            {cust.sector || '—'}
                          </td>

                          {/* 6. Manzana / Bloque */}
                          <td className="py-3.5 px-4 font-mono text-[#524B43] whitespace-nowrap">
                            {cust.block || '—'}
                          </td>

                          {/* 7. Villa / Casa */}
                          <td className="py-3.5 px-4 font-mono text-[#524B43] whitespace-nowrap">
                            {cust.house || '—'}
                          </td>

                          {/* 8. Estado */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              <span>Activo</span>
                            </span>
                          </td>

                          {/* 9. ID Técnico */}
                          <td
                            className="py-3.5 px-4 font-mono text-[11px] text-[#A3998E] max-w-[130px] truncate"
                            title={cust.customer_id}
                          >
                            {cust.customer_id.substring(0, 8)}...
                          </td>

                          {/* 10. Acciones: EDITAR y DESACTIVAR (Sticky right) */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap sticky right-0 bg-white group-hover:bg-[#FAF8F5] transition-colors z-10 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(cust)}
                                title="Editar cliente"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#524B43] hover:text-[#9C4A28] bg-white hover:bg-[#FAF8F5] border border-[#DDD5C7] rounded-lg transition-colors cursor-pointer shadow-2xs"
                              >
                                <Edit2 className="w-3 h-3 text-[#9C4A28]" />
                                <span>Editar</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenDeactivate(cust)}
                                title="Desactivar cliente (soft delete)"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:text-red-800 bg-red-50/70 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer shadow-2xs"
                              >
                                <UserX className="w-3 h-3 text-red-600" />
                                <span>Desactivar</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pie de tabla con resumen de registros */}
              <div className="px-4 py-3 bg-[#FAF8F5] border-t border-[#EAE3D9] flex items-center justify-between text-xs text-[#7A7269]">
                <span>
                  Mostrando {filteredCustomers.length} de {customers.length}{' '}
                  {customers.length === 1 ? 'cliente activo' : 'clientes activos'}
                </span>
                <span className="text-[11px] hidden sm:inline text-[#524B43]">
                  Desplaza horizontalmente para ver todos los campos
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Agregar Cliente */}
      <AddCustomerModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddCustomerSubmit}
      />

      {/* Modal Editar Cliente */}
      <EditCustomerModal
        customer={editingCustomer}
        open={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingCustomer(null);
        }}
        onSave={handleSaveEdit}
      />

      {/* Modal Desactivar Cliente (ConfirmActionModal reusable) */}
      <ConfirmActionModal
        open={isDeactivateModalOpen}
        title="Desactivar Cliente"
        message={
          deactivatingCustomer
            ? `¿Estás seguro de que deseas desactivar a ${deactivatingCustomer.customer_name} ${deactivatingCustomer.customer_last_name || ''}? El cliente ya no aparecerá en el listado activo.`
            : ''
        }
        confirmLabel="Desactivar"
        cancelLabel="Cancelar"
        isLoading={isDeactivating}
        variant="danger"
        onConfirm={handleConfirmDeactivate}
        onCancel={() => {
          if (!isDeactivating) {
            setIsDeactivateModalOpen(false);
            setDeactivatingCustomer(null);
          }
        }}
      />
    </div>
  );
};
