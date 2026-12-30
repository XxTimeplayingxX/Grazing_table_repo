/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

interface ScreenSkeletonProps {
  type: 'orders' | 'dashboard' | 'offers' | 'customers';
}

export const ScreenSkeleton: React.FC<ScreenSkeletonProps> = ({ type }) => {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-live="polite">
      {type !== 'customers' ? (
        <span className="sr-only">{type === 'offers' ? 'Cargando ofertas' : type === 'dashboard' ? 'Cargando dashboard' : 'Cargando pedidos'}</span>
      ) : (
      <div className="flex items-center justify-center gap-2.5 py-3.5 px-4 bg-white border border-[#EAE3D9] rounded-2xl shadow-2xs">
        <Loader2 className="w-4 h-4 text-[#9C4A28] animate-spin" />
        <span className="text-xs font-semibold text-[#524B43] tracking-wide">
          Trayendo datos del servidor
        </span>
      </div>
      )}

      {type === 'orders' && (
        <div className="space-y-4">
          {/* Skeleton de filtros */}
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="h-4 bg-[#F2EDE4] rounded-md w-32" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="h-9 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl" />
              <div className="h-9 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl" />
              <div className="h-9 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl" />
              <div className="h-9 bg-[#FAF8F5] border border-[#EAE3D9] rounded-xl" />
            </div>
          </div>

          {/* Skeleton de tabla desktop */}
          <div className="hidden lg:block bg-white border border-[#EAE3D9] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 bg-[#FAF8F5] border-b border-[#EAE3D9] flex justify-between">
              <div className="h-3.5 bg-[#EAE3D9] rounded w-24" />
              <div className="h-3.5 bg-[#EAE3D9] rounded w-32" />
              <div className="h-3.5 bg-[#EAE3D9] rounded w-20" />
              <div className="h-3.5 bg-[#EAE3D9] rounded w-28" />
              <div className="h-3.5 bg-[#EAE3D9] rounded w-24" />
            </div>
            <div className="divide-y divide-[#F2EDE4]">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="p-4 flex items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 bg-[#F2EDE4] rounded w-28" />
                    <div className="h-3 bg-[#FAF8F5] rounded w-44" />
                  </div>
                  <div className="h-3.5 bg-[#F2EDE4] rounded w-20" />
                  <div className="h-3.5 bg-[#F2EDE4] rounded w-32" />
                  <div className="h-5 bg-[#F2EDE4] rounded-full w-24" />
                  <div className="h-8 bg-[#FAF8F5] border border-[#EAE3D9] rounded-lg w-16" />
                </div>
              ))}
            </div>
          </div>

          {/* Skeleton de tarjetas mobile */}
          <div className="lg:hidden space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-[#EAE3D9] rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex justify-between items-center">
                  <div className="h-4 bg-[#F2EDE4] rounded w-24" />
                  <div className="h-4 bg-[#F2EDE4] rounded-full w-20" />
                </div>
                <div className="space-y-1.5">
                  <div className="h-3.5 bg-[#F2EDE4] rounded w-40" />
                  <div className="h-3 bg-[#FAF8F5] rounded w-32" />
                </div>
                <div className="pt-2 border-t border-[#F2EDE4] flex justify-between">
                  <div className="h-3 bg-[#F2EDE4] rounded w-24" />
                  <div className="h-4 bg-[#F2EDE4] rounded w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {type === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="rounded-2xl border border-[#EAE3D9] bg-white p-5 space-y-4">
              <div className="w-2/3 h-3 bg-[#F2EDE4] rounded" />
              <div className="w-1/3 h-6 bg-[#F2EDE4] rounded" />
            </div>)}
          </div>
          {[1, 2, 3].map(i => <div key={i} className="bg-white p-5 rounded-2xl border border-[#EAE3D9] space-y-4">
            <div className="w-1/3 h-5 bg-[#F2EDE4] rounded" />
            <div className="h-2 bg-[#F2EDE4] rounded" />
            <div className="w-1/2 h-3 bg-[#F2EDE4] rounded" />
          </div>)}
        </div>
      )}

      {type === 'offers' && (
        <div className="space-y-6">
          <div className="bg-white border-2 border-[#EAE3D9] rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="h-4 bg-[#F2EDE4] rounded w-32" />
            <div className="h-6 bg-[#F2EDE4] rounded w-56" />
            <div className="h-8 bg-[#F2EDE4] rounded w-20" />
          </div>
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-5 space-y-3">
            <div className="h-4 bg-[#F2EDE4] rounded w-40" />
            <div className="h-12 bg-[#FAF8F5] rounded-xl" />
            <div className="h-12 bg-[#FAF8F5] rounded-xl" />
          </div>
        </div>
      )}

      {type === 'customers' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 sm:p-5">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-8 bg-[#FAF8F5] rounded-xl" />
              ))}
            </div>
          </div>
          <div className="bg-white border border-[#EAE3D9] rounded-2xl p-4 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-[#FAF8F5] rounded-xl" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
