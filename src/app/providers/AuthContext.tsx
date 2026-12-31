import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { db, requestPersistentStorage, wipeLocalDatabase } from '@/db';
import { dedupeCategoriesAndSubjects } from '@/db/actions';
import { ensureUserDefaults } from '@/db/seed';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { getBrowserCurrency, getBrowserTimezone, uuid } from '@/lib/utils';
import { runSyncNow, startSyncLifecycle, SYNC_TABLES } from '@/sync/engine';
import { useUIStore } from '@/app/store';
import type { Profile, SyncTableName } from '@/types';

const GUEST_MIGRATE_TABLES: SyncTableName[] = [
  'subjects',
  'habits',
  'habit_logs',
  'tasks',
  'focus_sessions',
  'transaction_categories',
  'savings_goals',
  'transactions',
  'budgets',
  'budget_items',
  'water_logs',
  'sleep_logs',
  'mood_logs',
  'diary_entries',
];

async function migrateGuestDataToAccount(guestUid: string, targetUid: string): Promise<number> {
  if (!guestUid || !guestUid.startsWith('local-') || guestUid === targetUid) return 0;
  const now = new Date().toISOString();
  let migratedCount = 0;

  for (const tableName of GUEST_MIGRATE_TABLES) {
    const table = db.table(tableName);
    const rows = (await table
      .where('user_id')
      .equals(guestUid)
      .filter((r: { deleted_at?: string | null }) => !r.deleted_at)
      .toArray()) as Array<Record<string, unknown> & { id: string }>;

    if (rows.length === 0) continue;

    // Skip untouched default categories/subjects unless the user added real data
    const stamped = rows.map((row) => ({
      ...row,
      user_id: targetUid,
      updated_at: now,
    }));

    await table.bulkPut(stamped as never[]);
    if (SYNC_TABLES.includes(tableName)) {
      await db.outbox.bulkAdd(
        stamped.map((row) => ({
          operation: 'upsert' as const,
          table: tableName,
          row_id: row.id,
          payload: row,
          attempt_count: 0,
          created_at: now,
        })),
      );
    }

    // Count meaningful user rows (exclude seeded default category/subject rows from toast count)
    if (tableName === 'transaction_categories' || tableName === 'subjects') {
      migratedCount += rows.filter((r) => !r.is_default).length;
    } else {
      migratedCount += rows.length;
    }
  }

  return migratedCount;
}

interface AuthContextValue {
  userId: string | null;
  email: string | null;
  isLocalPreview: boolean;
  loading: boolean;
  profile: Profile | null;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpWithEmail: (displayName: string, email: string, password: string) => Promise<{ error?: string; needsVerification?: boolean }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  updatePassword: (password: string) => Promise<{ error?: string }>;
  enterLocalPreview: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LAST_SESSION_KEY = 'mydync-last-session';

interface CachedSession {
  userId: string;
  email: string | null;
  isLocalPreview: boolean;
}

function readCachedSession(): CachedSession | null {
  try {
    const raw = localStorage.getItem(LAST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedSession>;
    if (typeof parsed.userId === 'string' && parsed.userId.length > 0) {
      return {
        userId: parsed.userId,
        email: typeof parsed.email === 'string' ? parsed.email : null,
        isLocalPreview: Boolean(parsed.isLocalPreview),
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedSession(session: CachedSession) {
  try {
    localStorage.setItem(LAST_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

function clearCachedSession() {
  try {
    localStorage.removeItem(LAST_SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

async function ensureLocalProfile(userId: string, displayName: string): Promise<Profile> {
  const existing = await db.profiles.get(userId);
  if (existing) return existing;
  const now = new Date().toISOString();
  const profile: Profile = {
    id: userId,
    display_name: displayName || 'Friend',
    avatar_url: null,
    timezone: getBrowserTimezone(),
    currency: getBrowserCurrency(),
    week_start: 1,
    theme: 'system',
    accent: 'default',
    units: 'ml',
    xp: 0,
    level: 1,
    onboarding_done: false,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };
  await db.profiles.put(profile);
  return profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [isLocalPreview, setIsLocalPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  const loadUserWorkspace = useCallback(async (uid: string, fallbackName: string, localMode: boolean) => {
    let p = await ensureLocalProfile(uid, fallbackName);
    // Show cached local workspace immediately before waiting on remote sync calls
    setUserId(uid);
    setProfile(p);
    setIsLocalPreview(localMode);
    useUIStore.getState().setTheme(p.theme);

    let canSeedDefaults = true;
    if (!localMode && isSupabaseConfigured && supabase) {
      const { data: remoteProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .maybeSingle();
      if (remoteProfile) {
        p = remoteProfile as Profile;
        if (!p.onboarding_done && p.created_at === p.updated_at) {
          const detectedCurrency = getBrowserCurrency();
          const detectedTz = getBrowserTimezone();
          if (p.currency !== detectedCurrency || p.timezone !== detectedTz) {
            const { data: patched } = await supabase
              .from('profiles')
              .update({ currency: detectedCurrency, timezone: detectedTz })
              .eq('id', uid)
              .select('*')
              .maybeSingle();
            if (patched) p = patched as Profile;
          }
        }
        await db.profiles.put(p);
        setProfile(p);
        useUIStore.getState().setTheme(p.theme);
      }

      // Pull server defaults FIRST so a second device (e.g., mobile) reuses the exact
      // same categories, subjects, and settings UUIDs instead of creating duplicates.
      const [remoteCats, remoteSubjects, remoteSettings] = await Promise.all([
        supabase.from('transaction_categories').select('*').eq('user_id', uid),
        supabase.from('subjects').select('*').eq('user_id', uid),
        supabase.from('user_settings').select('*').eq('user_id', uid),
      ]);
      if (remoteCats.error || remoteSubjects.error || remoteSettings.error) {
        // Avoid minting duplicate default UUIDs while offline / unreachable
        canSeedDefaults = false;
      }
      if (remoteCats.data && remoteCats.data.length > 0) {
        await db.transaction_categories.bulkPut(remoteCats.data as never[]);
      }
      if (remoteSubjects.data && remoteSubjects.data.length > 0) {
        await db.subjects.bulkPut(remoteSubjects.data as never[]);
      }
      if (remoteSettings.data && remoteSettings.data.length > 0) {
        await db.user_settings.bulkPut(remoteSettings.data as never[]);
      }
    }
    if (canSeedDefaults) {
      await ensureUserDefaults(uid, !localMode && isSupabaseConfigured);
    }
    await dedupeCategoriesAndSubjects(uid);
    void requestPersistentStorage();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!userId) return;
    const p = await db.profiles.get(userId);
    if (p) setProfile(p);
  }, [userId]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      // Hydrate immediately from cached Dexie data so Android cold start never blocks on network
      const cached = readCachedSession();
      const savedLocalQuick = localStorage.getItem('lt-local-user-id');
      const instantUid = cached?.userId || savedLocalQuick;
      if (instantUid) {
        const localProfile = await db.profiles.get(instantUid);
        if (mounted && localProfile) {
          setUserId(instantUid);
          setEmail(cached?.email ?? (savedLocalQuick ? 'Guest mode (this device)' : null));
          setProfile(localProfile);
          setIsLocalPreview(cached?.isLocalPreview ?? Boolean(savedLocalQuick));
          useUIStore.getState().setTheme(localProfile.theme);
          setLoading(false);
        }
      }

      if (isSupabaseConfigured && supabase) {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!mounted) return;
        if (session?.user) {
          const guestUid = localStorage.getItem('lt-local-user-id');
          localStorage.removeItem('lt-local-user-id');
          let importedCount = 0;
          if (guestUid && guestUid.startsWith('local-')) {
            importedCount = await migrateGuestDataToAccount(guestUid, session.user.id);
          }
          const userEmail = session.user.email ?? null;
          setEmail(userEmail);
          writeCachedSession({ userId: session.user.id, email: userEmail, isLocalPreview: false });
          const name =
            (session.user.user_metadata?.full_name as string | undefined) ||
            session.user.email?.split('@')[0] ||
            'Friend';
          setLoading(false);
          void loadUserWorkspace(session.user.id, name, false);
          if (importedCount > 0) {
            useUIStore.getState().pushToast({
              title: `Imported ${importedCount} guest item${importedCount === 1 ? '' : 's'}`,
              description: 'Your guest progress is now synced to your account.',
              variant: 'success',
            });
          }
        } else {
          // Restore active guest session across refreshes even when Supabase is configured
          const savedLocal = localStorage.getItem('lt-local-user-id');
          if (savedLocal) {
            setEmail('Guest mode (this device)');
            writeCachedSession({
              userId: savedLocal,
              email: 'Guest mode (this device)',
              isLocalPreview: true,
            });
            setLoading(false);
            void loadUserWorkspace(savedLocal, 'Guest', true);
          } else {
            // No valid Supabase or guest session — clear any stale cache
            clearCachedSession();
            setUserId(null);
            setEmail(null);
            setProfile(null);
            setIsLocalPreview(false);
            setLoading(false);
          }
        }

        let activeUid: string | null = session?.user?.id ?? null;

        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
          if (!mounted) return;
          // Ignore empty INITIAL_SESSION events (e.g., Guest mode reload or unauthenticated boot)
          // so local IndexedDB data and guest sessions are NEVER wiped unexpectedly.
          if (event === 'INITIAL_SESSION' && !nextSession?.user) {
            return;
          }
          if (event === 'SIGNED_OUT') {
            // Only wipe local data when an actual Supabase session signs out (never during guest mode).
            const hasGuestSession = Boolean(localStorage.getItem('lt-local-user-id'));
            if (activeUid !== null && !hasGuestSession) {
              activeUid = null;
              clearCachedSession();
              setUserId(null);
              setEmail(null);
              setProfile(null);
              setIsLocalPreview(false);
              await wipeLocalDatabase();
            }
            return;
          }
          if (!nextSession?.user) {
            return;
          }
          // Avoid tearing down and re-seeding the workspace on routine token refreshes
          if (event === 'TOKEN_REFRESHED' || activeUid === nextSession.user.id) {
            void runSyncNow(nextSession.user.id);
            return;
          }
          activeUid = nextSession.user.id;
          const guestUid = localStorage.getItem('lt-local-user-id');
          localStorage.removeItem('lt-local-user-id');
          let importedCount = 0;
          if (guestUid && guestUid.startsWith('local-')) {
            importedCount = await migrateGuestDataToAccount(guestUid, nextSession.user.id);
          }
          const nextEmail = nextSession.user.email ?? null;
          setEmail(nextEmail);
          writeCachedSession({ userId: nextSession.user.id, email: nextEmail, isLocalPreview: false });
          const name =
            (nextSession.user.user_metadata?.full_name as string | undefined) ||
            nextSession.user.email?.split('@')[0] ||
            'Friend';
          void loadUserWorkspace(nextSession.user.id, name, false);
          if (importedCount > 0) {
            useUIStore.getState().pushToast({
              title: `Imported ${importedCount} guest item${importedCount === 1 ? '' : 's'}`,
              description: 'Your guest progress is now synced to your account.',
              variant: 'success',
            });
          }
        });

        return () => subscription.unsubscribe();
      } else {
        // Supabase env vars not yet configured — check for existing local preview session
        const savedLocal = localStorage.getItem('lt-local-user-id');
        if (savedLocal) {
          setEmail('local@offline.device');
          writeCachedSession({
            userId: savedLocal,
            email: 'local@offline.device',
            isLocalPreview: true,
          });
          setLoading(false);
          void loadUserWorkspace(savedLocal, 'Local User', true);
        } else {
          clearCachedSession();
          if (mounted) setLoading(false);
        }
      }
      return undefined;
    }

    const cleanupPromise = init();
    return () => {
      mounted = false;
      void cleanupPromise.then((fn) => fn?.());
    };
  }, [loadUserWorkspace]);

  // Handle Google OAuth deep-link callback returned inside the Android APK
  useEffect(() => {
    const onDeepLink = (ev: Event) => {
      const urlStr = (ev as CustomEvent<string>).detail;
      if (!urlStr || !supabase) return;
      void (async () => {
        try {
          const parsed = new URL(urlStr);
          const code = parsed.searchParams.get('code');
          if (code) {
            const { error } = await supabase!.auth.exchangeCodeForSession(code);
            if (error) {
              useUIStore.getState().pushToast({
                title: 'Google sign-in failed',
                description: error.message,
                variant: 'danger',
              });
            }
            return;
          }
          const hash = parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash;
          const hashParams = new URLSearchParams(hash);
          const accessToken = hashParams.get('access_token');
          const refreshToken = hashParams.get('refresh_token');
          if (accessToken && refreshToken) {
            const { error } = await supabase!.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (error) {
              useUIStore.getState().pushToast({
                title: 'Google sign-in failed',
                description: error.message,
                variant: 'danger',
              });
            }
          }
        } catch {
          // ignore malformed deep link
        }
      })();
    };

    window.addEventListener('mydync-oauth-callback', onDeepLink);
    return () => window.removeEventListener('mydync-oauth-callback', onDeepLink);
  }, []);

  // Start offline sync lifecycle when signed in to a Supabase account
  useEffect(() => {
    if (!userId || isLocalPreview) return;
    return startSyncLifecycle(() => userId);
  }, [userId, isLocalPreview]);

  const signInWithEmail = useCallback(async (addr: string, password: string) => {
    if (!supabase) return { error: 'Supabase is not configured yet. Add .env keys or use Local Preview.' };
    const { error } = await supabase.auth.signInWithPassword({ email: addr, password });
    // Generic error message so account existence isn't leaked (Spec Section 3.5)
    if (error) return { error: 'Invalid email or password.' };
    return {};
  }, []);

  const signUpWithEmail = useCallback(async (displayName: string, addr: string, password: string) => {
    if (!supabase) return { error: 'Supabase is not configured yet. Add .env keys or use Local Preview.' };
    const { data, error } = await supabase.auth.signUp({
      email: addr,
      password,
      options: { data: { full_name: displayName.trim() } },
    });
    if (error) return { error: 'Could not create account. Please check your details and try again.' };
    if (data.user && !data.session) {
      return { needsVerification: true };
    }
    return {};
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return { error: 'Supabase is not configured yet.' };
    const native = (
      window as unknown as {
        MyDyncNative?: { openExternal?: (url: string) => void };
      }
    ).MyDyncNative;

    if (native?.openExternal) {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'com.mydync.app://auth/callback',
          skipBrowserRedirect: true,
        },
      });
      if (error || !data?.url) return { error: 'Could not start Google sign-in.' };
      native.openExternal(data.url);
      return {};
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) return { error: 'Could not start Google sign-in.' };
    return {};
  }, []);

  const sendPasswordReset = useCallback(async (addr: string) => {
    if (!supabase) return { error: 'Supabase is not configured yet.' };
    const cleanEmail = addr.trim().toLowerCase();
    if (!cleanEmail) return { error: 'Please enter a valid email address.' };

    // On native Capacitor WebView (`https://localhost`), omit `redirectTo` so Supabase
    // automatically uses the production Site URL configured in Authentication settings.
    const envOrigin = (import.meta.env.VITE_APP_URL as string | undefined)?.replace(/\/+$/, '');
    const isLocalhostOrigin =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const isNativeCapacitor = Boolean(
      (window as unknown as { MyDyncNative?: unknown }).MyDyncNative,
    );
    const redirectOrigin = envOrigin || (!isNativeCapacitor && !isLocalhostOrigin ? window.location.origin : '');

    const { error } = await supabase.auth.resetPasswordForEmail(
      cleanEmail,
      redirectOrigin ? { redirectTo: `${redirectOrigin}/reset-password` } : undefined,
    );
    if (error) {
      const msg = error.message || '';
      if (/rate limit/i.test(msg)) {
        return { error: 'Too many requests — please wait a minute before trying again.' };
      }
      return { error: msg || 'Could not send reset email right now.' };
    }
    return {};
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    if (!supabase) return { error: 'Supabase is not configured yet.' };
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: 'Could not update password.' };
    return {};
  }, []);

  const enterLocalPreview = useCallback(async () => {
    let uid = localStorage.getItem('lt-local-user-id');
    if (!uid) {
      uid = `local-${uuid()}`;
      localStorage.setItem('lt-local-user-id', uid);
    }
    setEmail('Guest mode (this device)');
    writeCachedSession({
      userId: uid,
      email: 'Guest mode (this device)',
      isLocalPreview: true,
    });
    await loadUserWorkspace(uid, 'Guest', true);
  }, [loadUserWorkspace]);

  const signOut = useCallback(async () => {
    clearCachedSession();
    if (isSupabaseConfigured && supabase && !isLocalPreview) {
      await supabase.auth.signOut();
    }
    await wipeLocalDatabase();
    setUserId(null);
    setEmail(null);
    setProfile(null);
    setIsLocalPreview(false);
  }, [isLocalPreview]);

  return (
    <AuthContext.Provider
      value={{
        userId,
        email,
        isLocalPreview,
        loading,
        profile,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        updatePassword,
        enterLocalPreview,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
