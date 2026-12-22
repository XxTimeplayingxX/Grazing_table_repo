/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '../services/supabaseBrowserClient';

export interface UserProfile {
  user_id: string;
  display_name: string;
  role: string;
  is_active: boolean;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  signInWithPassword: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = getSupabaseBrowserClient();

  const loadProfile = useCallback(async (userId: string): Promise<UserProfile | null> => {
    try {
      const { data, error: profileErr } = await supabase
        .from('profiles')
        .select('user_id, display_name, role, is_active')
        .eq('user_id', userId)
        .maybeSingle();

      if (profileErr) {
        console.warn('[AuthContext] Error cargando profile:', profileErr.message);
        return null;
      }
      return data as UserProfile | null;
    } catch (e: any) {
      console.warn('[AuthContext] Excepción al cargar profile:', e?.message);
      return null;
    }
  }, [supabase]);

  // Montaje inicial: getSession() y suscripción a onAuthStateChange
  useEffect(() => {
    let isMounted = true;

    async function initializeAuth() {
      try {
        const { data: { session: initialSession }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          console.warn('[AuthContext] Error en getSession inicial:', sessionError.message);
        }

        if (!isMounted) return;

        if (initialSession) {
          // Verificar perfil y estado is_active
          const userProfile = await loadProfile(initialSession.user.id);
          if (!isMounted) return;

          if (userProfile && userProfile.is_active === false) {
            console.warn('[AuthContext] Usuario desactivado (is_active === false). Cerrando sesión.');
            await supabase.auth.signOut();
            setSession(null);
            setUser(null);
            setProfile(null);
            setError('Acceso denegado: tu cuenta está desactivada.');
            setLoading(false);
            return;
          }

          setSession(initialSession);
          setUser(initialSession.user);
          setProfile(userProfile);
        } else {
          setSession(null);
          setUser(null);
          setProfile(null);
        }
      } catch (err: any) {
        console.error('[AuthContext] Error inesperado en inicialización:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    initializeAuth();

    // Mantener onAuthStateChange activo
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      console.log(`[AuthContext] onAuthStateChange event: ${event}`);

      if (!isMounted) return;

      if (newSession) {
        const userProfile = await loadProfile(newSession.user.id);
        if (!isMounted) return;

        if (userProfile && userProfile.is_active === false) {
          console.warn('[AuthContext] Usuario desactivado en cambio de estado. Cerrando sesión.');
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          setError('Acceso denegado: tu cuenta está desactivada.');
          return;
        }

        setSession(newSession);
        setUser(newSession.user);
        setProfile(userProfile);
      } else {
        setSession(null);
        setUser(null);
        setProfile(null);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadProfile]);

  const signInWithPassword = useCallback(async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setError(null);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        const errorMsg = signInError.message === 'Invalid login credentials'
          ? 'Correo electrónico o contraseña incorrectos.'
          : signInError.message;
        setError(errorMsg);
        return { success: false, error: errorMsg };
      }

      if (data.session) {
        // Validación de is_active
        const userProfile = await loadProfile(data.session.user.id);
        if (userProfile && userProfile.is_active === false) {
          await supabase.auth.signOut();
          setSession(null);
          setUser(null);
          setProfile(null);
          const inactiveMsg = 'Acceso denegado: tu cuenta ha sido desactivada por el administrador.';
          setError(inactiveMsg);
          return { success: false, error: inactiveMsg };
        }

        setSession(data.session);
        setUser(data.session.user);
        setProfile(userProfile);
        return { success: true };
      }

      return { success: true };
    } catch (err: any) {
      const errMsg = err?.message || 'Error inesperado durante el inicio de sesión.';
      setError(errMsg);
      return { success: false, error: errMsg };
    }
  }, [supabase, loadProfile]);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('[AuthContext] Error durante signOut:', err);
    } finally {
      setSession(null);
      setUser(null);
      setProfile(null);
      setError(null);
    }
  }, [supabase]);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo(() => ({
    session,
    user,
    profile,
    loading,
    error,
    signInWithPassword,
    signOut,
    clearError,
  }), [session, user, profile, loading, error, signInWithPassword, signOut, clearError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
}
