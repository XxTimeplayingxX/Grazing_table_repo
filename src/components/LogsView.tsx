/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { SystemLogItem, Order } from '../types';
import { useGrazingStore } from '../services/store';
import {
  Search,
  Filter,
  Calendar,
  X,
  ArrowRight,
  Clock,
  Layers,
  FileCode2,
} from 'lucide-react';

interface LogsViewProps {
  onSelectOrder?: (order: Order) => void;
}

export const LogsView: React.FC<LogsViewProps> = ({ onSelectOrder }) => {
  const { logs, orders } = useGrazingStore();

  const [selectedLog, setSelectedLog] = useState<SystemLogItem | null>(null);

  // Escape key handler for log drawer
  useEffect(() => {
    if (!selectedLog) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedLog(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedLog]);

  // Filtros: nivel, módulo, fecha, reference_id
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'INFO' | 'WARNING' | 'ERROR'>('ALL');
  const [moduleFilter, setModuleFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchReferenceId, setSearchReferenceId] = useState<string>('');

  // Normalización de nivel para cálculo y badges
  const normalizeLevel = (lvl: string): 'INFO' | 'WARNING' | 'ERROR' => {
    if (lvl === 'WARN' || lvl === 'WARNING') return 'WARNING';
    if (lvl === 'ERROR') return 'ERROR';
    return 'INFO';
  };

  // RESUMEN: Tres cards simples (INFO, WARNING, ERROR)
  const countInfo = logs.filter((l) => normalizeLevel(l.level) === 'INFO').length;
  const countWarning = logs.filter((l) => normalizeLevel(l.level) === 'WARNING').length;
  const countError = logs.filter((l) => normalizeLevel(l.level) === 'ERROR').length;

  // Lista dinámica de módulos existentes
  const modules = useMemo(() => {
    const set = new Set(logs.map((l) => l.module));
    return Array.from(set).sort();
  }, [logs]);

  // Filtrado de logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const normalized = normalizeLevel(log.level);

      // 1. Filtro por nivel
      if (levelFilter !== 'ALL' && normalized !== levelFilter) {
        return false;
      }

      // 2. Filtro por módulo
      if (moduleFilter !== 'ALL' && log.module !== moduleFilter) {
        return false;
      }

      // 3. Filtro por fecha (created_at YYYY-MM-DD)
      if (dateFilter) {
        try {
          const logDate = new Date(log.created_at).toISOString().split('T')[0];
          if (logDate !== dateFilter) {
            return false;
          }
        } catch {
          // If parse fails
        }
      }

      // 4. Filtro por reference_id
      if (searchReferenceId.trim()) {
        const queryRef = searchReferenceId.trim().toLowerCase();
        if (!log.reference_id.toLowerCase().includes(queryRef)) {
          return false;
        }
      }

      return true;
    });
  }, [logs, levelFilter, moduleFilter, dateFilter, searchReferenceId]);

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '-';
    try {
      const d = new Date(isoString);
      const pad = (n: number) => String(n).padStart(2, '0');
      const day = pad(d.getDate());
      const month = pad(d.getMonth() + 1);
      const year = d.getFullYear();
      const hours = pad(d.getHours());
      const minutes = pad(d.getMinutes());
      const seconds = pad(d.getSeconds());
      return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
    } catch {
      return isoString;
    }
  };

  // Renderizado de badges según especificación:
  // INFO: badge neutro
  // WARNING: badge de advertencia
  // ERROR: badge destacado
  const renderLevelBadge = (level: string) => {
    const normalized = normalizeLevel(level);
    switch (normalized) {
      case 'ERROR':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]">
            ERROR
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wider bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
            WARNING
          </span>
        );
      case 'INFO':
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium uppercase tracking-wider bg-[#F2EDE4] text-[#524B43] border border-[#DDD5C7]">
            INFO
          </span>
        );
    }
  };

  // Check if reference_id matches an existing order_id
  const matchingOrder = selectedLog
    ? orders.find((o) => o.order_id === selectedLog.reference_id)
    : null;

  const hasActiveFilters =
    levelFilter !== 'ALL' ||
    moduleFilter !== 'ALL' ||
    Boolean(dateFilter) ||
    Boolean(searchReferenceId);

  const clearFilters = () => {
    setLevelFilter('ALL');
    setModuleFilter('ALL');
    setDateFilter('');
    setSearchReferenceId('');
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* ENCABEZADO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EAE3D9]">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#231F1C]">
            Logs del sistema
          </h1>
          <p className="text-xs text-[#7A7269] mt-0.5">
            Registro de eventos y errores generados por las automatizaciones de GRAZING TABLE.
          </p>
        </div>
      </div>

      {/* RESUMEN: Tres cards simples (INFO, WARNING, ERROR) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card INFO */}
        <div
          onClick={() => setLevelFilter(levelFilter === 'INFO' ? 'ALL' : 'INFO')}
          className={`bg-white border rounded-2xl p-5 shadow-xs transition-all cursor-pointer ${
            levelFilter === 'INFO'
              ? 'border-[#524B43] ring-2 ring-[#524B43]/15'
              : 'border-[#EAE3D9] hover:border-[#DDD5C7]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#524B43]">
              INFO
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#7A7269]" />
          </div>
          <div>
            <span className="font-mono text-3xl sm:text-4xl font-bold text-[#231F1C] tabular-nums">
              {countInfo}
            </span>
            <span className="text-xs text-[#7A7269] block mt-1">
              {countInfo === 1 ? 'registro INFO' : 'registros INFO'}
            </span>
          </div>
        </div>

        {/* Card WARNING */}
        <div
          onClick={() => setLevelFilter(levelFilter === 'WARNING' ? 'ALL' : 'WARNING')}
          className={`bg-white border rounded-2xl p-5 shadow-xs transition-all cursor-pointer ${
            levelFilter === 'WARNING'
              ? 'border-[#D97706] ring-2 ring-[#D97706]/15'
              : 'border-[#EAE3D9] hover:border-[#DDD5C7]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              WARNING
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
          </div>
          <div>
            <span className="font-mono text-3xl sm:text-4xl font-bold text-[#B45309] tabular-nums">
              {countWarning}
            </span>
            <span className="text-xs text-[#7A7269] block mt-1">
              {countWarning === 1 ? 'registro WARNING' : 'registros WARNING'}
            </span>
          </div>
        </div>

        {/* Card ERROR */}
        <div
          onClick={() => setLevelFilter(levelFilter === 'ERROR' ? 'ALL' : 'ERROR')}
          className={`bg-white border rounded-2xl p-5 shadow-xs transition-all cursor-pointer ${
            levelFilter === 'ERROR'
              ? 'border-[#DC2626] ring-2 ring-[#DC2626]/15'
              : 'border-[#EAE3D9] hover:border-[#DDD5C7]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
              ERROR
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
          </div>
          <div>
            <span className="font-mono text-3xl sm:text-4xl font-bold text-[#DC2626] tabular-nums">
              {countError}
            </span>
            <span className="text-xs text-[#7A7269] block mt-1">
              {countError === 1 ? 'registro ERROR' : 'registros ERROR'}
            </span>
          </div>
        </div>
      </section>

      {/* FILTROS: nivel, módulo, fecha, reference_id */}
      <section className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#524B43] uppercase tracking-wider flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#9C4A28]" />
            Filtros de Búsqueda
          </span>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs text-[#9C4A28] hover:underline cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Limpiar filtros</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Nivel */}
          <div>
            <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
              Nivel
            </label>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as any)}
              className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
            >
              <option value="ALL">Todos los niveles</option>
              <option value="INFO">INFO</option>
              <option value="WARNING">WARNING</option>
              <option value="ERROR">ERROR</option>
            </select>
          </div>

          {/* 2. Módulo */}
          <div>
            <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
              Módulo
            </label>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
            >
              <option value="ALL">Todos los módulos</option>
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Fecha */}
          <div>
            <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
              Fecha
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-[#A3998E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl text-[#231F1C] focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
              />
            </div>
          </div>

          {/* 4. Reference_id */}
          <div>
            <label className="block text-[11px] font-medium text-[#7A7269] mb-1">
              reference_id
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#A3998E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Ej. ORD-1004, OFF-..."
                value={searchReferenceId}
                onChange={(e) => setSearchReferenceId(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40 font-mono"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-[#F2EDE4] flex items-center justify-between text-xs text-[#7A7269]">
          <span>
            {filteredLogs.length} {filteredLogs.length === 1 ? 'registro mostrado' : 'registros mostrados'}
          </span>
          <span className="text-[11px] italic">
            Haz clic en cualquier registro para abrir su panel lateral de detalle
          </span>
        </div>
      </section>

      {/* TABLA DE LOGS:
          Columnas:
          - Fecha y hora
          - Nivel
          - Módulo
          - Referencia
          - Mensaje */}
      <section className="space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-[#231F1C]">
              No se encontraron registros de logs
            </p>
            <p className="text-xs text-[#7A7269]">
              Ningún evento coincide con los filtros aplicados.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#EAE3D9] rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#EAE3D9] text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider">
                    <th className="py-3.5 px-4 whitespace-nowrap">Fecha y hora</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Nivel</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Módulo</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Referencia</th>
                    <th className="py-3.5 px-4">Mensaje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EDE4] text-xs">
                  {filteredLogs.map((log, index) => (
                    <tr
                      key={index}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-[#FAF8F5] transition-colors cursor-pointer group"
                    >
                      {/* Fecha y hora */}
                      <td className="py-3.5 px-4 font-mono text-[#524B43] text-[11px] whitespace-nowrap">
                        {formatDateTime(log.created_at)}
                      </td>

                      {/* Nivel */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderLevelBadge(log.level)}
                      </td>

                      {/* Módulo */}
                      <td className="py-3.5 px-4 font-medium text-[#231F1C] whitespace-nowrap">
                        {log.module}
                      </td>

                      {/* Referencia */}
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#231F1C] group-hover:text-[#9C4A28] transition-colors whitespace-nowrap">
                        {log.reference_id || '-'}
                      </td>

                      {/* Mensaje */}
                      <td className="py-3.5 px-4 text-[#231F1C] max-w-md truncate" title={log.message}>
                        {log.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* PANEL LATERAL DE DETALLE (DRAWER)
          Mostrar únicamente:
          - created_at
          - level
          - module
          - reference_id
          - message
          Si reference_id corresponde a un order_id, mostrar un botón: “Ver pedido”
          No generar JSON ficticio ni información técnica inexistente. */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedLog(null);
            }
          }}
        >
          <div
            className="w-full max-w-md bg-[#FAF8F5] border-l border-[#EAE3D9] h-full flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-right duration-250"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del Panel */}
            <div className="p-5 sm:p-6 bg-white border-b border-[#EAE3D9] flex items-center justify-between shrink-0">
              <div>
                <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider block">
                  Detalle del Log
                </span>
                <div className="mt-1">
                  {renderLevelBadge(selectedLog.level)}
                </div>
              </div>

              <button
                onClick={() => setSelectedLog(null)}
                className="p-2 text-[#7A7269] hover:text-[#231F1C] hover:bg-[#F2EDE4] rounded-xl transition-colors cursor-pointer"
                title="Cerrar panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contenido: Únicamente los 5 campos solicitados */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
              {/* created_at */}
              <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 space-y-1">
                <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#9C4A28]" />
                  created_at (Fecha y hora)
                </span>
                <p className="font-mono text-sm font-medium text-[#231F1C] pt-1">
                  {formatDateTime(selectedLog.created_at)}
                </p>
                <p className="font-mono text-[11px] text-[#A3998E]">
                  ISO: {selectedLog.created_at}
                </p>
              </div>

              {/* level */}
              <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 space-y-1">
                <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider block">
                  level (Nivel)
                </span>
                <div className="pt-1">
                  {renderLevelBadge(selectedLog.level)}
                </div>
              </div>

              {/* module */}
              <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 space-y-1">
                <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#9C4A28]" />
                  module (Módulo)
                </span>
                <p className="font-semibold text-sm text-[#231F1C] pt-1">
                  {selectedLog.module}
                </p>
              </div>

              {/* reference_id */}
              <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 space-y-2">
                <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5 text-[#9C4A28]" />
                  reference_id (Referencia)
                </span>
                <p className="font-mono text-base font-bold text-[#231F1C]">
                  {selectedLog.reference_id || 'Sin referencia'}
                </p>

                {/* Si reference_id corresponde a un order_id, mostrar un botón: “Ver pedido” */}
                {matchingOrder && onSelectOrder && (
                  <div className="pt-2 border-t border-[#F2EDE4]">
                    <button
                      onClick={() => {
                        const target = matchingOrder;
                        setSelectedLog(null);
                        onSelectOrder(target);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs active:scale-[0.99]"
                    >
                      <span>Ver pedido</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* message */}
              <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 space-y-1.5">
                <span className="text-[11px] font-semibold text-[#7A7269] uppercase tracking-wider block">
                  message (Mensaje)
                </span>
                <p className="text-sm text-[#231F1C] leading-relaxed pt-1 bg-[#FAF8F5] p-3 rounded-xl border border-[#F2EDE4]">
                  {selectedLog.message}
                </p>
              </div>
            </div>

            {/* Footer del panel */}
            <div className="p-4 bg-[#FAF8F5] border-t border-[#EAE3D9] flex items-center justify-end shrink-0">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
