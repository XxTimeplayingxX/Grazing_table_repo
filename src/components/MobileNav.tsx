/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ActiveTab } from '../types';
import { LayoutDashboard, ShoppingBag, Tag, Users, ScrollText } from 'lucide-react';

interface MobileNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ activeTab, onSelectTab }) => {
  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'pedidos', label: 'Pedidos', icon: <ShoppingBag className="w-5 h-5" /> },
    { id: 'ofertas', label: 'Ofertas', icon: <Tag className="w-5 h-5" /> },
    { id: 'clientes', label: 'Clientes', icon: <Users className="w-5 h-5" /> },
    { id: 'logs', label: 'Logs', icon: <ScrollText className="w-5 h-5" /> },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F5]/98 backdrop-blur-md border-t border-[#EAE3D9] h-16 px-2 safe-area-inset-bottom">
      <div className="grid grid-cols-5 h-full items-center">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] min-w-[44px] cursor-pointer transition-colors ${
                isActive ? 'text-[#9C4A28]' : 'text-[#7A7269] hover:text-[#231F1C]'
              }`}
            >
              <div>
                {tab.icon}
              </div>
              <span className={`text-[11px] mt-1 ${isActive ? 'font-semibold text-[#9C4A28]' : 'font-normal'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
