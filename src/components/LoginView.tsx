/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Lock, Mail, AlertCircle, Loader2 } from 'lucide-react';

export const LoginView: React.FC = () => {
  const { signInWithPassword, error: contextError, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = localError || contextError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setLocalError('Por favor completa todos los campos.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signInWithPassword(trimmedEmail, password);
      if (!result.success && result.error) {
        setLocalError(result.error);
      }
    } catch (err: any) {
      setLocalError(err?.message || 'Error al iniciar sesión.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-[#231F1C] px-4 py-12 selection:bg-[#E2D8CC] selection:text-[#1F1B18]">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#F2EDE4] border border-[#DDD5C7] shadow-xs mb-4">
            <span className="font-serif text-2xl font-bold text-[#9C4A28] tracking-tight">KM</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#231F1C]">
            GRAZING TABLE
          </h1>
          <p className="text-xs sm:text-sm text-[#7A7269] mt-1.5 font-medium">
            Acceso seguro a operaciones y gestión de pedidos
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white/80 backdrop-blur-xs border border-[#EAE3D9] rounded-2xl p-6 sm:p-8 shadow-sm">
          {displayError && (
            <div className="mb-6 p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex items-start gap-2.5 text-xs text-[#991B1B] animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626] mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{displayError}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#524B43] uppercase tracking-wider mb-1.5">
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7A7269] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  disabled={isSubmitting}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="usuario@ejemplo.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/30 focus:border-[#9C4A28] transition-all text-[#231F1C] placeholder:text-[#A89F91]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#524B43] uppercase tracking-wider mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7A7269] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-[#DDD5C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#9C4A28]/30 focus:border-[#9C4A28] transition-all text-[#231F1C] placeholder:text-[#A89F91]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#231F1C] hover:bg-[#3A342F] text-white text-sm font-medium rounded-xl transition-all shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white/80" />
                    <span>Iniciando sesión...</span>
                  </>
                ) : (
                  <span>Ingresar a la Plataforma</span>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-[#F2EDE4] text-center">
            <p className="text-[11px] text-[#A89F91]">
              Autenticado de forma segura con Supabase Auth & RLS.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
