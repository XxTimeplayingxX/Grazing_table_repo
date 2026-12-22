/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Customer } from '../types';

interface CustomerSheetProps {
  onBackToApp: () => void;
  sampleCustomer: Customer;
}

export const CustomerSheet: React.FC<CustomerSheetProps> = ({
  onBackToApp,
  sampleCustomer,
}) => {
  return (
    <div className="space-y-10 py-6 max-w-7xl mx-auto animate-in fade-in duration-200">
      {/* Barra superior con volver */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white border border-[#EAE3D9] rounded-2xl shadow-xs">
        <div>
          <span className="text-xs font-semibold text-[#9C4A28] uppercase tracking-wider block">
            Guía de Diseño & Design System
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#231F1C]">
            Lámina de Componentes Reutilizables — Módulo Clientes
          </h1>
          <p className="text-xs text-[#7A7269] mt-1">
            Catálogo exhaustivo de componentes, especificaciones de estilo, estados (normal, hover, foco, deshabilitado) y tokens visuales de KM.
          </p>
        </div>
        <button
          onClick={onBackToApp}
          className="self-start sm:self-auto px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs"
        >
          Volver a la vista Clientes
        </button>
      </div>

      {/* 1. Tokens y estilos compartidos */}
      <section className="bg-white border border-[#EAE3D9] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="font-serif text-lg font-bold text-[#231F1C] border-b border-[#F2EDE4] pb-2">
          1. Tokens de Estilo y Sistema Visual (KM)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-xl border border-[#EAE3D9] bg-[#FAF8F5]">
            <span className="text-[11px] font-semibold text-[#7A7269] uppercase block mb-1">
              Fondo Principal
            </span>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#FAF8F5] border border-[#DDD5C7]" />
              <code className="font-mono text-[#231F1C]">#FAF8F5</code>
            </div>
            <p className="text-[11px] text-[#7A7269] mt-1">Superficie cálida crema de la aplicación</p>
          </div>

          <div className="p-3.5 rounded-xl border border-[#EAE3D9] bg-white">
            <span className="text-[11px] font-semibold text-[#7A7269] uppercase block mb-1">
              Color Primario (Acento)
            </span>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#9C4A28]" />
              <code className="font-mono text-[#231F1C]">#9C4A28</code>
            </div>
            <p className="text-[11px] text-[#7A7269] mt-1">Terracota gastronómica para CTAs y selecciones</p>
          </div>

          <div className="p-3.5 rounded-xl border border-[#EAE3D9] bg-white">
            <span className="text-[11px] font-semibold text-[#7A7269] uppercase block mb-1">
              Texto Principal
            </span>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#231F1C]" />
              <code className="font-mono text-[#231F1C]">#231F1C</code>
            </div>
            <p className="text-[11px] text-[#7A7269] mt-1">Carbón profundo con máxima legibilidad</p>
          </div>

          <div className="p-3.5 rounded-xl border border-[#EAE3D9] bg-white">
            <span className="text-[11px] font-semibold text-[#7A7269] uppercase block mb-1">
              Estado Activo / Éxito
            </span>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#15803D]" />
              <code className="font-mono text-[#231F1C]">#15803D</code>
            </div>
            <p className="text-[11px] text-[#7A7269] mt-1">Verde esmeralda para clientes activos</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
          <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE3D9]">
            <strong className="block text-[#231F1C] mb-1">Tipografía:</strong>
            <p className="text-[#524B43]">
              • Títulos / Brand: <code>Playfair Display (Serif)</code><br />
              • Texto UI / Tablas: <code>Plus Jakarta Sans (Sans-serif)</code><br />
              • Códigos / Teléfonos: <code>monospace (JetBrains / Roboto Mono)</code>
            </p>
          </div>
          <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE3D9]">
            <strong className="block text-[#231F1C] mb-1">Bordes y Radios:</strong>
            <p className="text-[#524B43]">
              • Tarjetas y Paneles: <code>rounded-2xl (16px)</code><br />
              • Botones e Inputs: <code>rounded-xl (12px)</code><br />
              • Badges e Indicadores: <code>rounded-full (9999px)</code>
            </p>
          </div>
          <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#EAE3D9]">
            <strong className="block text-[#231F1C] mb-1">Sombras:</strong>
            <p className="text-[#524B43]">
              • Tarjetas: <code>shadow-xs (0 1px 2px rgba(0,0,0,0.05))</code><br />
              • Modales: <code>shadow-2xl</code> con backdrop blur<br />
              • Columnas sticky: <code>shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.04)]</code>
            </p>
          </div>
        </div>
      </section>

      {/* 2. Botones y Variantes de Estado */}
      <section className="bg-white border border-[#EAE3D9] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="font-serif text-lg font-bold text-[#231F1C] border-b border-[#F2EDE4] pb-2">
          2. Botones Primarios y Secundarios (Estados: Normal, Hover, Focus, Deshabilitado)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAE3D9] text-[#7A7269] uppercase text-[11px]">
                <th className="py-2 px-3">Variante</th>
                <th className="py-2 px-3">Estado Normal</th>
                <th className="py-2 px-3">Estado Hover (Simulado)</th>
                <th className="py-2 px-3">Estado Foco (Ring visible)</th>
                <th className="py-2 px-3">Estado Deshabilitado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EDE4]">
              <tr>
                <td className="py-3 px-3 font-semibold text-[#231F1C]">Botón Primario ("Agregar Cliente")</td>
                <td className="py-3 px-3">
                  <button className="px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] rounded-xl shadow-sm">
                    Agregar Cliente
                  </button>
                </td>
                <td className="py-3 px-3">
                  <button className="px-4 py-2 text-xs font-semibold text-white bg-[#853E20] rounded-xl shadow-sm">
                    Agregar Cliente
                  </button>
                </td>
                <td className="py-3 px-3">
                  <button className="px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] rounded-xl ring-2 ring-[#9C4A28]/40 ring-offset-1">
                    Agregar Cliente
                  </button>
                </td>
                <td className="py-3 px-3">
                  <button disabled className="px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] rounded-xl opacity-50 cursor-not-allowed">
                    Agregar Cliente
                  </button>
                </td>
              </tr>
              <tr>
                <td className="py-3 px-3 font-semibold text-[#231F1C]">Botón Secundario ("Cancelar" / "Filtros")</td>
                <td className="py-3 px-3">
                  <button className="px-3.5 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#EAE3D9] rounded-xl shadow-xs">
                    Cancelar
                  </button>
                </td>
                <td className="py-3 px-3">
                  <button className="px-3.5 py-2 text-xs font-medium text-[#231F1C] bg-[#FAF8F5] border border-[#DDD5C7] rounded-xl shadow-xs">
                    Cancelar
                  </button>
                </td>
                <td className="py-3 px-3">
                  <button className="px-3.5 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl ring-2 ring-[#9C4A28]/40 ring-offset-1">
                    Cancelar
                  </button>
                </td>
                <td className="py-3 px-3">
                  <button disabled className="px-3.5 py-2 text-xs font-medium text-[#A3998E] bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl opacity-50 cursor-not-allowed">
                    Cancelar
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Indicador de Cliente Activo / Inactivo */}
      <section className="bg-white border border-[#EAE3D9] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="font-serif text-lg font-bold text-[#231F1C] border-b border-[#F2EDE4] pb-2">
          3. Badges e Indicadores de Estado de Cliente
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="p-4 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl flex items-center justify-between">
            <div>
              <strong className="block text-[#231F1C]">is_active: true</strong>
              <span className="text-[11px] text-[#7A7269]">Badge de tabla</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span>Activo</span>
            </span>
          </div>

          <div className="p-4 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl flex items-center justify-between">
            <div>
              <strong className="block text-[#231F1C]">is_active: false</strong>
              <span className="text-[11px] text-[#7A7269]">Badge de tabla</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-100 text-neutral-600 border border-neutral-200">
              <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
              <span>Inactivo</span>
            </span>
          </div>

          <div className="p-4 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl flex items-center justify-between">
            <div>
              <strong className="block text-[#231F1C]">Interruptor On</strong>
              <span className="text-[11px] text-[#7A7269]">En modal</span>
            </div>
            <span className="relative inline-flex h-6 w-11 rounded-full border-2 border-transparent bg-[#15803D]">
              <span className="inline-block h-5 w-5 transform translate-x-5 rounded-full bg-white shadow" />
            </span>
          </div>

          <div className="p-4 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl flex items-center justify-between">
            <div>
              <strong className="block text-[#231F1C]">Interruptor Off</strong>
              <span className="text-[11px] text-[#7A7269]">En modal</span>
            </div>
            <span className="relative inline-flex h-6 w-11 rounded-full border-2 border-transparent bg-[#DDD5C7]">
              <span className="inline-block h-5 w-5 transform translate-x-0 rounded-full bg-white shadow" />
            </span>
          </div>
        </div>
      </section>

      {/* 4. Acciones de Fila Deshabilitadas */}
      <section className="bg-white border border-[#EAE3D9] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="font-serif text-lg font-bold text-[#231F1C] border-b border-[#F2EDE4] pb-2">
          4. Acciones de Fila Deshabilitadas (Editar y Eliminar)
        </h2>
        <p className="text-xs text-[#524B43]">
          Por especificación del brief, las opciones <strong>Editar</strong> y <strong>Eliminar</strong> están deshabilitadas para clientes por el momento.
          Se comunican con apariencia deshabilitada y tooltip/ayuda contextual accesible <code>Disponible próximamente</code>.
        </p>

        <div className="p-4 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl flex flex-wrap items-center gap-4">
          <div className="relative group inline-flex">
            <button
              disabled
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#A3998E] bg-[#F2EDE4]/70 border border-[#DDD5C7]/60 cursor-not-allowed opacity-60"
            >
              <span>Editar</span>
            </button>
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-white bg-[#231F1C] rounded shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              Disponible próximamente
            </span>
          </div>

          <div className="relative group inline-flex">
            <button
              disabled
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-red-300 bg-red-50/50 border border-red-100 cursor-not-allowed opacity-60"
            >
              <span>Eliminar</span>
            </button>
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 text-[10px] font-medium text-white bg-[#231F1C] rounded shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              Disponible próximamente
            </span>
          </div>
        </div>
      </section>

      {/* 5. Celdas y Formato de Tabla */}
      <section className="bg-white border border-[#EAE3D9] rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="font-serif text-lg font-bold text-[#231F1C] border-b border-[#F2EDE4] pb-2">
          5. Jerarquía de Columnas en Tabla (Prioritarias vs Técnicas/Auditoría)
        </h2>
        <div className="overflow-x-auto border border-[#EAE3D9] rounded-xl">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-[#FAF8F5] border-b border-[#EAE3D9] text-[#7A7269] text-[11px]">
              <tr>
                <th className="py-3 px-3 bg-[#FAF8F5] sticky left-0 font-bold text-[#231F1C]">Nombre (Sticky)</th>
                <th className="py-3 px-3">Apellido</th>
                <th className="py-3 px-3">Correo</th>
                <th className="py-3 px-3">Teléfono</th>
                <th className="py-3 px-3">Teléfono normalizado</th>
                <th className="py-3 px-3">Sector</th>
                <th className="py-3 px-3">Mz/Bloque</th>
                <th className="py-3 px-3">Villa/Casa</th>
                <th className="py-3 px-3">Estado</th>
                <th className="py-3 px-3 text-[#A3998E]">customer_id (Técnico)</th>
                <th className="py-3 px-3 text-[#A3998E]">customer_code</th>
                <th className="py-3 px-3 text-[#A3998E]">created_at</th>
                <th className="py-3 px-3 text-[#A3998E]">created_by</th>
                <th className="py-3 px-3 text-[#A3998E]">updated_at</th>
                <th className="py-3 px-3 text-[#A3998E]">updated_by</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-3 px-3 font-semibold text-[#231F1C] bg-white sticky left-0 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.05)]">
                  {sampleCustomer.customer_name}
                </td>
                <td className="py-3 px-3 text-[#231F1C]">{sampleCustomer.customer_last_name}</td>
                <td className="py-3 px-3 font-mono text-[#524B43]">{sampleCustomer.customer_email}</td>
                <td className="py-3 px-3 font-mono text-[#524B43]">{sampleCustomer.customer_phone}</td>
                <td className="py-3 px-3 font-mono text-[#524B43]">{sampleCustomer.customer_phone_normalized}</td>
                <td className="py-3 px-3 text-[#524B43]">{sampleCustomer.sector}</td>
                <td className="py-3 px-3 font-mono text-[#524B43]">{sampleCustomer.block}</td>
                <td className="py-3 px-3 font-mono text-[#524B43]">{sampleCustomer.house}</td>
                <td className="py-3 px-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <span className="w-1 h-1 rounded-full bg-emerald-600" />
                    <span>Activo</span>
                  </span>
                </td>
                <td className="py-3 px-3 font-mono text-[11px] text-[#A3998E]">{sampleCustomer.customer_id}</td>
                <td className="py-3 px-3 text-center text-[#A3998E]">—</td>
                <td className="py-3 px-3 font-mono text-[11px] text-[#A3998E]">{sampleCustomer.created_at}</td>
                <td className="py-3 px-3 text-center text-[#A3998E]">—</td>
                <td className="py-3 px-3 font-mono text-[11px] text-[#A3998E]">{sampleCustomer.updated_at}</td>
                <td className="py-3 px-3 text-center text-[#A3998E]">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
