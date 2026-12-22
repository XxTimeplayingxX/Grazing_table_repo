/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ActiveTab } from '../types';
import { useGrazingStore } from '../services/store';
import { useAuth } from '../contexts/AuthContext';
import { UserCheck, AlertTriangle, LogOut } from 'lucide-react';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onSelectTab }) => {
  const { currentOperator, setCurrentOperator } = useGrazingStore();
  const { user, profile, signOut } = useAuth();
  const [showOperatorModal, setShowOperatorModal] = useState(false);
  const [operatorInput, setOperatorInput] = useState(currentOperator);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Preferir profiles.display_name o user.email
  const displayUser = profile?.display_name || user?.email || currentOperator;

  const navLinks: { id: ActiveTab; label: string }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'pedidos', label: 'Pedidos' },
    { id: 'ofertas', label: 'Ofertas' },
    { id: 'clientes', label: 'Clientes' },
    { id: 'logs', label: 'Logs' },
  ];

  const hasEnteredData = operatorInput.trim() !== currentOperator.trim() && operatorInput.trim() !== '';

  const attemptCloseOperatorModal = () => {
    if (hasEnteredData) {
      setShowExitConfirm(true);
    } else {
      setOperatorInput(currentOperator);
      setShowOperatorModal(false);
    }
  };

  const handleConfirmExit = () => {
    setShowExitConfirm(false);
    setOperatorInput(currentOperator);
    setShowOperatorModal(false);
  };

  const handleCancelExit = () => {
    setShowExitConfirm(false);
  };

  // Escape key handler
  useEffect(() => {
    if (!showOperatorModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showExitConfirm) {
          setShowExitConfirm(false);
        } else {
          attemptCloseOperatorModal();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showOperatorModal, showExitConfirm, hasEnteredData]);

  const handleSaveOperator = (e: React.FormEvent) => {
    e.preventDefault();
    if (operatorInput.trim()) {
      setCurrentOperator(operatorInput.trim());
      setShowOperatorModal(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#EAE3D9] px-4 sm:px-8 py-3.5 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Zone 1: Single element brand wordmark */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => onSelectTab('dashboard')}
            className="text-left group cursor-pointer focus:outline-none"
          >
            <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#231F1C] group-hover:text-[#9C4A28] transition-colors whitespace-nowrap">
              KM
            </span>
          </button>
        </div>

        {/* Zone 2: 4 clean text navigation links (Desktop) */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#7A7269]">
          {navLinks.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                onClick={() => onSelectTab(link.id)}
                className={`transition-colors cursor-pointer py-1 border-b-2 whitespace-nowrap text-sm ${
                  isActive
                    ? 'text-[#231F1C] font-semibold border-[#9C4A28]'
                    : 'border-transparent hover:text-[#231F1C]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Logged-in user indicator & Sign out */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div
            title={`Conectado como: ${user?.email || displayUser}`}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#524B43] bg-[#F2EDE4] border border-[#DDD5C7] rounded-lg whitespace-nowrap shadow-2xs"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#9C4A28] shrink-0" />
            <span className="max-w-[120px] sm:max-w-[200px] truncate font-medium text-[#231F1C]">
              {displayUser}
            </span>
            {profile?.role && (
              <span className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-[#E2D8CC] text-[#524B43] rounded">
                {profile.role}
              </span>
            )}
          </div>

          <button
            onClick={async () => {
              await signOut();
            }}
            title="Cerrar sesión"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#7A7269] hover:text-[#991B1B] bg-white hover:bg-[#FEF2F2] border border-[#DDD5C7] hover:border-[#FECACA] rounded-lg transition-colors cursor-pointer shadow-2xs"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Cerrar sesión</span>
          </button>
        </div>
      </div>

      {/* Operator Modal */}
      {showOperatorModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              attemptCloseOperatorModal();
            }
          }}
        >
          <div
            className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl p-6 w-full max-w-md shadow-xl animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-serif font-bold text-[#231F1C] mb-1">
              Responsable de Operaciones
            </h3>
            <p className="text-xs text-[#7A7269] mb-4">
              Este nombre quedará registrado en el historial (OrderStatusHistory) y logs de cada acción.
            </p>
            <form onSubmit={handleSaveOperator} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#524B43] mb-1.5">
                  Nombre y Rol interno
                </label>
                <input
                  type="text"
                  required
                  value={operatorInput}
                  onChange={(e) => setOperatorInput(e.target.value)}
                  placeholder="Ej. David Sánchez (Interno), Cocina - Carmen"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#DDD5C7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/40"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={attemptCloseOperatorModal}
                  className="flex-1 px-4 py-2 text-xs font-medium text-[#524B43] bg-white border border-[#DDD5C7] rounded-lg hover:bg-[#F2EDE4] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-[#9C4A28] rounded-lg hover:bg-[#853E20] transition-colors cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal when there are entered data */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleCancelExit();
            }
          }}
        >
          <div
            className="bg-[#FAF8F5] border border-[#EAE3D9] rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FAF4ED] text-[#9C4A28] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-base text-[#231F1C]">
                Confirmar salida
              </h3>
            </div>

            <p className="text-sm text-[#524B43] leading-relaxed">
              Hay datos ingresados, ¿De verdad quiere salir?
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleCancelExit}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-[#524B43] bg-white border border-[#DDD5C7] rounded-xl hover:bg-[#F2EDE4] transition-colors cursor-pointer"
              >
                NO
              </button>
              <button
                type="button"
                onClick={handleConfirmExit}
                className="flex-1 py-2.5 px-4 text-xs font-bold text-white bg-[#9C4A28] hover:bg-[#853E20] rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                SI
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
