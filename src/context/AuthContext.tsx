import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { UserPreferences } from '@/types/database';

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  preferences: UserPreferences | null;
  needsOnboarding: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  savePreferences: (prefs: { genres: string[]; budget_min: number; budget_max: number; city: string }) => Promise<void>;
  refreshPreferences: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);
const DEMO_USER_KEY = 'neon-pulse-demo-user';
const DEMO_PREFERENCES_KEY = 'neon-pulse-demo-preferences';

function createDemoUser(email: string): User {
  return {
    id: `demo-${email.toLowerCase()}`,
    email,
    aud: 'authenticated',
    role: 'authenticated',
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  } as User;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);

  const loadPreferences = async (uid: string) => {
    if (!supabase) {
      const stored = localStorage.getItem(DEMO_PREFERENCES_KEY);
      setPreferences(stored ? JSON.parse(stored) as UserPreferences : null);
      return;
    }
    const { data } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();
    setPreferences(data as UserPreferences | null);
  };

  useEffect(() => {
    let mounted = true;

    if (!supabase) {
      const email = localStorage.getItem(DEMO_USER_KEY);
      const demoUser = email ? createDemoUser(email) : null;
      setUser(demoUser);
      if (demoUser) {
        void loadPreferences(demoUser.id).finally(() => mounted && setLoading(false));
      } else {
        setLoading(false);
      }
      return () => {
        mounted = false;
      };
    }

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!mounted) return;
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        loadPreferences(s.user.id).finally(() => mounted && setLoading(false));
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      (async () => {
        setSession(s);
        setUser(s?.user ?? null);
        if (s?.user) {
          await loadPreferences(s.user.id);
        } else {
          setPreferences(null);
        }
        setLoading(false);
      })();
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      const demoUser = createDemoUser(email);
      localStorage.setItem(DEMO_USER_KEY, email);
      setUser(demoUser);
      await loadPreferences(demoUser.id);
      return { error: null };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  const signUp = async (email: string, password: string) => {
    if (!supabase) {
      const demoUser = createDemoUser(email);
      localStorage.setItem(DEMO_USER_KEY, email);
      localStorage.removeItem(DEMO_PREFERENCES_KEY);
      setPreferences(null);
      setUser(demoUser);
      return { error: null };
    }
    const { error } = await supabase.auth.signUp({ email, password });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem(DEMO_USER_KEY);
      localStorage.removeItem(DEMO_PREFERENCES_KEY);
      setUser(null);
      setSession(null);
    }
    setPreferences(null);
  };

  const savePreferences = async (prefs: { genres: string[]; budget_min: number; budget_max: number; city: string }) => {
    if (!user) return;
    if (!supabase) {
      const preference: UserPreferences = {
        id: `demo-preferences-${user.id}`,
        user_id: user.id,
        ...prefs,
      };
      localStorage.setItem(DEMO_PREFERENCES_KEY, JSON.stringify(preference));
      setPreferences(preference);
      return;
    }
    const { data, error } = await supabase
      .from('user_preferences')
      .upsert(
        { user_id: user.id, ...prefs },
        { onConflict: 'user_id' }
      )
      .select()
      .maybeSingle();
    if (!error && data) setPreferences(data as UserPreferences);
  };

  const refreshPreferences = async () => {
    if (user) await loadPreferences(user.id);
  };

  const needsOnboarding = !!user && !preferences;

  return (
    <AuthContext.Provider
      value={{ session, user, loading, preferences, needsOnboarding, signIn, signUp, signOut, savePreferences, refreshPreferences }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
