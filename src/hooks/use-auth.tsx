import type { Session, User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import { syncAccess } from "@/lib/access.functions";

import { applyTheme, THEME_STORAGE_KEY } from "./use-theme";

interface AuthState {
  session: Session | null;
  user: User | null;
  /** True until the saved session and the server-side permissions are known. */
  loading: boolean;
  isAdmin: boolean;
  isBlocked: boolean;
  fullName: string;
  refreshAccess: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const sync = useServerFn(syncAccess);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [access, setAccess] = useState({ isAdmin: false, isBlocked: false, fullName: "" });
  const syncedFor = useRef<string | null>(null);

  const loadAccess = useCallback(
    async (applySavedTheme: boolean) => {
      try {
        const result = await sync();
        setAccess({ isAdmin: result.isAdmin, isBlocked: result.isBlocked, fullName: result.fullName });
        if (applySavedTheme) {
          let hasLocalTheme = false;
          try {
            hasLocalTheme = Boolean(localStorage.getItem(THEME_STORAGE_KEY));
          } catch {
            hasLocalTheme = false;
          }
          if (!hasLocalTheme) applyTheme(result.theme);
        }
      } catch {
        setAccess({ isAdmin: false, isBlocked: false, fullName: "" });
      }
    },
    [sync],
  );

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (!data.session) setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) {
        syncedFor.current = null;
        setAccess({ isAdmin: false, isBlocked: false, fullName: "" });
        setLoading(false);
        queryClient.clear();
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [queryClient]);

  const userId = session?.user.id ?? null;
  useEffect(() => {
    if (!userId || syncedFor.current === userId) return;
    syncedFor.current = userId;
    loadAccess(true).finally(() => setLoading(false));
  }, [userId, loadAccess]);

  const value = useMemo<AuthState>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      ...access,
      refreshAccess: () => loadAccess(false),
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, loading, access, loadAccess],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
