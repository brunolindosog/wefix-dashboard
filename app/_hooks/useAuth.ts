"use client";

import { useState, useEffect, useMemo } from 'react';
import { createClient } from '@/app/_lib/supabase';
import { User } from '@supabase/supabase-js';

const DEV_BYPASS = process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === 'true';

const DEV_USER = {
  id: 'dev-bypass-user',
  email: 'dev@wefix.local',
  name: 'Dev Admin',
  image: undefined,
  isActive: true,
};

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  image?: string;
  isActive?: boolean;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(DEV_BYPASS ? DEV_USER : null);
  const [loading, setLoading] = useState(!DEV_BYPASS);

  // All hooks must be called unconditionally — bypass logic lives inside them
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    if (DEV_BYPASS) return;

    let mounted = true;

    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (!mounted) return;
        if (error) {
          console.error('Erro ao obter sessão:', error);
          setUser(null);
        } else if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email!,
            name: session.user.user_metadata?.full_name || session.user.email!.split('@')[0],
            image: session.user.user_metadata?.avatar_url,
            isActive: true,
          });
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error('Erro ao obter sessão inicial:', error);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    getInitialSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event: any, session: any) => {
        if (!mounted) return;
        if (event === 'SIGNED_IN' && session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email!,
            name: session.user.user_metadata?.full_name || session.user.email!.split('@')[0],
            image: session.user.user_metadata?.avatar_url,
            isActive: true,
          });
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (DEV_BYPASS) return { success: true, error: null };
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { success: false, error: error.message };
      if (data.user) {
        setUser({
          id: data.user.id,
          email: data.user.email!,
          name: data.user.user_metadata?.full_name || data.user.email!.split('@')[0],
          image: data.user.user_metadata?.avatar_url,
          isActive: true,
        });
      }
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const signUp = async (email: string, password: string, metadata?: { name?: string }) => {
    if (DEV_BYPASS) return { success: true, error: null };
    try {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: metadata || {} } });
      if (error) throw error;
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const signOut = async () => {
    if (DEV_BYPASS) return { success: true, error: null };
    try {
      const { error } = await supabase.auth.signOut();
      if (error) return { success: false, error: error.message };
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const resetPassword = async (email: string) => {
    if (DEV_BYPASS) return { success: true, error: null };
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (error) throw error;
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const sendMagicLink = async (email: string) => {
    if (DEV_BYPASS) return { success: true, error: null };
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  return {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    sendMagicLink,
    isAuthenticated: !!user,
  };
}
