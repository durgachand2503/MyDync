import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { AuthProvider, useAuth } from '@/app/AuthContext';
import { db } from '@/db';
import { useUIStore } from '@/store';
import {
  applyThemeWorldToDom,
  getTimeOfDay,
  readAmbientFromPrefs,
  readThemeWorldFromPrefs,
} from '@/themes/themes';
import { AppShell } from '@/components/layout/AppShell';
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
} from '@/pages/AuthPages';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { TermsPage } from '@/pages/TermsPage';
import { PinGate } from '@/components/ui/PinGate';

// Route-based code splitting across all feature modules for faster mobile startup
const DashboardPage = lazy(() =>
  import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const HabitsPage = lazy(() =>
  import('@/pages/HabitsPage').then((m) => ({ default: m.HabitsPage })),
);
const HabitDetailPage = lazy(() =>
  import('@/pages/HabitDetailPage').then((m) => ({ default: m.HabitDetailPage })),
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const AchievementsPage = lazy(() =>
  import('@/pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage })),
);
const TasksFocusPage = lazy(() =>
  import('@/pages/TasksFocusPage').then((m) => ({ default: m.TasksFocusPage })),
);
const FinancePage = lazy(() =>
  import('@/pages/FinancePage').then((m) => ({ default: m.FinancePage })),
);
const WellnessPage = lazy(() =>
  import('@/pages/WellnessPage').then((m) => ({ default: m.WellnessPage })),
);
const DiaryPage = lazy(() =>
  import('@/pages/DiaryPage').then((m) => ({ default: m.DiaryPage })),
);
const InsightsPage = lazy(() =>
  import('@/pages/InsightsPage').then((m) => ({ default: m.InsightsPage })),
);
const CalendarPage = lazy(() =>
  import('@/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
);
const SchedulePage = lazy(() =>
  import('@/pages/SchedulePage').then((m) => ({ default: m.SchedulePage })),
);

const queryClient = new QueryClient();

function ThemeManager() {
  const themeWorld = useUIStore((s) => s.themeWorld);
  const setThemeWorld = useUIStore((s) => s.setThemeWorld);
  const setAmbientOverride = useUIStore((s) => s.setAmbientOverride);
  const { userId, profile } = useAuth();

  const userSettings = useLiveQuery(
    () => (userId ? db.user_settings.where('user_id').equals(userId).first() : undefined),
    [userId],
  );

  // Restore synced world & ambient sound preference from Supabase-backed user_settings
  useEffect(() => {
    const syncedWorld = readThemeWorldFromPrefs(userSettings?.notification_prefs);
    if (syncedWorld && syncedWorld !== themeWorld) {
      setThemeWorld(syncedWorld);
    }
    const syncedAmbient = readAmbientFromPrefs(userSettings?.notification_prefs);
    if (syncedAmbient) {
      setAmbientOverride(syncedAmbient);
    }
    // Intentionally react only when userSettings changes to avoid fighting local switches
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userSettings?.updated_at]);

  // Apply data-world, data-tod, and Tailwind .dark class cohesively + catch time-of-day shifts
  useEffect(() => {
    const apply = () => applyThemeWorldToDom(themeWorld, getTimeOfDay());
    apply();
    const id = window.setInterval(apply, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [themeWorld]);

  useEffect(() => {
    const accent = profile?.accent;
    if (accent && accent !== 'default' && accent !== 'theme') {
      document.documentElement.dataset.accent = accent;
    } else {
      delete document.documentElement.dataset.accent;
    }
  }, [profile?.accent]);

  return null;
}

function HomeSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading workspace">
      {/* Living banner skeleton */}
      <div className="rounded-[28px] border border-[var(--border)] bg-[var(--surface)] px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-3 flex-1 min-w-0">
            <div className="h-8 w-48 max-w-[80%] rounded-[12px] bg-[var(--surface-alt)] animate-pulse" />
            <div className="h-5 w-40 max-w-[70%] rounded-[10px] bg-[var(--surface-alt)]/80 animate-pulse" />
          </div>
          <div className="h-[84px] w-[84px] sm:h-[120px] sm:w-[120px] rounded-full bg-[var(--surface-alt)]/70 animate-pulse shrink-0" />
        </div>
        <div className="mt-5 h-9 w-full sm:w-80 rounded-full bg-[var(--surface-alt)]/75 animate-pulse" />
      </div>

      {/* Daily briefing strip skeleton */}
      <div className="h-20 w-full rounded-[22px] border border-[var(--border)] bg-[var(--surface)] animate-pulse" />

      {/* Balance rings + agenda skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-12 lg:col-span-8 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-3.5 w-32 rounded-full bg-[var(--surface-alt)] animate-pulse" />
              <div className="h-3 w-48 rounded-full bg-[var(--surface-alt)]/70 animate-pulse" />
            </div>
            <div className="h-7 w-20 rounded-full bg-[var(--surface-alt)] animate-pulse" />
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="h-[188px] w-[188px] rounded-full border-[14px] border-[var(--surface-alt)] animate-pulse shrink-0" />
            <div className="w-full space-y-2.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-8 w-full rounded-[12px] bg-[var(--surface-alt)]/75 animate-pulse" />
              ))}
            </div>
          </div>
        </div>
        <div className="md:col-span-12 lg:col-span-4 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <div className="h-3.5 w-28 rounded-full bg-[var(--surface-alt)] animate-pulse" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 w-full rounded-[14px] bg-[var(--surface-alt)]/70 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}

function AppShellSkeleton() {
  return (
    <div className="min-h-svh bg-[var(--bg)] text-[var(--text)] flex flex-col">
      <header className="fixed top-0 inset-x-0 z-40 h-[calc(60px+env(safe-area-inset-top))] md:h-[calc(72px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-[var(--glass)] border-b border-[var(--border)]">
        <div className="h-[60px] md:h-[72px] max-w-[1280px] mx-auto px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-[10px] bg-[var(--surface-alt)] animate-pulse" />
            <div className="h-5 w-16 rounded-full bg-[var(--surface-alt)] animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-8 w-8 rounded-full bg-[var(--surface-alt)]/80 animate-pulse" />
            ))}
          </div>
        </div>
      </header>
      <div className="h-[calc(60px+env(safe-area-inset-top))] md:h-[calc(72px+env(safe-area-inset-top))] shrink-0" />
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 md:px-6 pt-4 md:pt-7 pb-24 md:pb-14">
        <HomeSkeleton />
      </main>
      <nav
        aria-hidden="true"
        className="md:hidden fixed inset-x-2.5 bottom-[max(0.6rem,env(safe-area-inset-bottom))] z-30 h-[62px] rounded-[22px] border border-[var(--border)] bg-[var(--glass-strong)] animate-pulse"
      />
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { userId, loading } = useAuth();
  if (loading) {
    return <AppShellSkeleton />;
  }
  if (!userId) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PageFallback() {
  return <HomeSkeleton />;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeManager />
          <BrowserRouter>
          <Routes>
            {/* Auth routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />

            {/* Onboarding */}
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />

            {/* Main app shell */}
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route
                index
                element={
                  <Suspense fallback={<PageFallback />}>
                    <DashboardPage />
                  </Suspense>
                }
              />
              <Route
                path="tasks"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <TasksFocusPage />
                  </Suspense>
                }
              />
              <Route
                path="habits"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <HabitsPage />
                  </Suspense>
                }
              />
              <Route
                path="habits/:id"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <HabitDetailPage />
                  </Suspense>
                }
              />
              <Route
                path="finance"
                element={
                  <PinGate moduleName="Finance">
                    <Suspense fallback={<PageFallback />}>
                      <FinancePage />
                    </Suspense>
                  </PinGate>
                }
              />
              <Route
                path="wellness"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <WellnessPage />
                  </Suspense>
                }
              />
              <Route
                path="diary"
                element={
                  <PinGate moduleName="Diary">
                    <Suspense fallback={<PageFallback />}>
                      <DiaryPage />
                    </Suspense>
                  </PinGate>
                }
              />
              <Route
                path="diary/:date"
                element={
                  <PinGate moduleName="Diary">
                    <Suspense fallback={<PageFallback />}>
                      <DiaryPage />
                    </Suspense>
                  </PinGate>
                }
              />
              <Route
                path="calendar"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <CalendarPage />
                  </Suspense>
                }
              />
              <Route
                path="schedule"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <SchedulePage />
                  </Suspense>
                }
              />
              <Route
                path="insights"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <InsightsPage />
                  </Suspense>
                }
              />
              <Route
                path="achievements"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <AchievementsPage />
                  </Suspense>
                }
              />
              <Route
                path="settings/*"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <SettingsPage />
                  </Suspense>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
