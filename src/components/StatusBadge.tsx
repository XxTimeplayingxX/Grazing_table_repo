/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { OrderStatus } from '../types';
import { Clock, ChefHat, Truck, CheckCircle2, ChevronRight } from 'lucide-react';

interface StatusBadgeProps {
  status: OrderStatus;
  size?: 'sm' | 'md';
}

export const getStatusConfig = (status: OrderStatus) => {
  switch (status) {
    case 'PEDIDO':
      return {
        label: 'Pedido recibido',
        code: 'PEDIDO',
        colorClass: 'text-[#B45309]', // Warm Amber
        dotClass: 'bg-[#B45309]',
        icon: Clock,
        next: 'PREPARACION' as OrderStatus,
        nextActionText: 'Pasar a Preparación',
      };
    case 'PREPARACION':
      return {
        label: 'En preparación',
        code: 'PREPARACION',
        colorClass: 'text-[#C2410C]', // Terracotta / Rust
        dotClass: 'bg-[#C2410C]',
        icon: ChefHat,
        next: 'ENVIADO' as OrderStatus,
        nextActionText: 'Marcar como Enviado',
      };
    case 'ENVIADO':
      return {
        label: 'En camino / Enviado',
        code: 'ENVIADO',
        colorClass: 'text-[#1D4ED8]', // Slate / Indigo
        dotClass: 'bg-[#1D4ED8]',
        icon: Truck,
        next: 'ENTREGADO' as OrderStatus,
        nextActionText: 'Confirmar Entregado',
      };
    case 'ENTREGADO':
      return {
        label: 'Entregado con éxito',
        code: 'ENTREGADO',
        colorClass: 'text-[#15803D]', // Forest Green
        dotClass: 'bg-[#15803D]',
        icon: CheckCircle2,
        next: null,
        nextActionText: null,
      };
  }
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <div className={`inline-flex items-center gap-1.5 font-medium ${config.colorClass} ${size === 'sm' ? 'text-xs' : 'text-sm'}`}>
      <span className={`w-2 h-2 rounded-full ${config.dotClass} shrink-0`} aria-hidden="true" />
      <span className="font-semibold">{config.code}</span>
      <span className="text-[#8C8479] font-normal hidden sm:inline">({config.label})</span>
    </div>
  );
};

interface NextStatusButtonProps {
  currentStatus: OrderStatus;
  onAdvance: () => void;
  disabled?: boolean;
}

export const NextStatusButton: React.FC<NextStatusButtonProps> = ({
  currentStatus,
  onAdvance,
  disabled = false,
}) => {
  const config = getStatusConfig(currentStatus);

  if (!config.next || !config.nextActionText) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-[#15803D] font-medium py-1 px-2">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Completado
      </span>
    );
  }

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onAdvance();
      }}
      disabled={disabled}
      title={`Cambiar estado a ${config.next}`}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#231F1C] hover:bg-[#9C4A28] rounded-lg transition-colors cursor-pointer shadow-xs disabled:opacity-50 whitespace-nowrap"
    >
      <span>{config.nextActionText}</span>
      <ChevronRight className="w-3.5 h-3.5" />
    </button>
  );
};
