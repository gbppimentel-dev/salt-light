import { DEMO_USER, isDemo } from "./demo";
import { queryClientInstance } from "./query-client";
import { isSupabaseConfigured, supabase } from "./supabase";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (isDemo() ? DEMO_USER : null));
  const [loading, setLoading] = useState(!isDemo() && isSupabaseConfigured);
  const previousUser = useRef(null);
  const [authEvent, setAuthEvent] = useState(null);

  useEffect(() => {
    if (isDemo() || !isSupabaseConfigured) return;
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active || isDemo()) return;
      if (previousUser.current !== (session?.user?.id || null)) queryClientInstance.clear();
      previousUser.current = session?.user?.id || null;
      setAuthEvent(event);
      setUser(session?.user ?? null);
      setLoading(false);
    });
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active && !isDemo()) {
          setUser(data.session?.user ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      authEvent,
      isPasswordRecovery: authEvent === "PASSWORD_RECOVERY",
      isAuthenticated: Boolean(user),
      startPreview() {
        queryClientInstance.clear();
        localStorage.setItem("salt-light-mode", "preview");
        setUser(DEMO_USER);
        setLoading(false);
      },
      async signOut() {
        if (!isDemo()) {
          const { error } = await supabase.auth.signOut();
          if (error) throw error;
        }
        localStorage.removeItem("salt-light-mode");
        queryClientInstance.clear();
        setUser(null);
      },
      async finishAccountDeletion() {
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
        for (const key of Object.keys(localStorage))
          if (key.startsWith("salt-light-") && key.includes(user?.id)) localStorage.removeItem(key);
        queryClientInstance.clear();
        setUser(null);
      },
      signInWithGoogle: () => {
        if (!isSupabaseConfigured)
          return Promise.resolve({
            error: new Error("Sign-in is not configured yet. Please try again later."),
          });
        return supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: `${window.location.origin}/login` },
        });
      },
    }),
    [user, loading, authEvent],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
