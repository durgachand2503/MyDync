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
import { DashboardPage } from '@/pages/DashboardPage';
import { HabitsPage } from '@/pages/HabitsPage';
import { HabitDetailPage } from '@/pages/HabitDetailPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AchievementsPage } from '@/pages/AchievementsPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { PinGate } from '@/components/ui/PinGate';

// Route-based code splitting for heavier modules (charts & TipTap editor — Spec Section 6.10)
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

const queryClient = new QueryClient();

function ThemeManager() {
  const themeWorld = useUIStore((s) => s.themeWorld);
  const setThemeWorld = useUIStore((s) => s.setThemeWorld);
  const { userId, profile } = useAuth();

  const userSettings = useLiveQuery(
    () => (userId ? db.user_settings.where('user_id').equals(userId).first() : undefined),
    [userId],
  );

  // Restore synced world preference from Supabase-backed user_settings when available
  useEffect(() => {
    const syncedWorld = readThemeWorldFromPrefs(userSettings?.notification_prefs);
    if (syncedWorld && syncedWorld !== themeWorld) {
      setThemeWorld(syncedWorld);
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
    const accent = profile?.accent || 'indigo';
    document.documentElement.dataset.accent = accent;
  }, [profile?.accent]);

  return null;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { userId, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--bg)] text-sm text-[var(--text-muted)]">
        Loading MyDync...
      </div>
    );
  }
  if (!userId) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PageFallback() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-44 rounded-[12px] bg-[var(--surface-alt)] animate-pulse" />
      <div className="h-44 w-full rounded-[20px] bg-[var(--surface-alt)] animate-pulse" />
    </div>
  );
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
              <Route index element={<DashboardPage />} />
              <Route
                path="tasks"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <TasksFocusPage />
                  </Suspense>
                }
              />
              <Route path="habits" element={<HabitsPage />} />
              <Route path="habits/:id" element={<HabitDetailPage />} />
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
                path="insights"
                element={
                  <Suspense fallback={<PageFallback />}>
                    <InsightsPage />
                  </Suspense>
                }
              />
              <Route path="achievements" element={<AchievementsPage />} />
              <Route path="settings/*" element={<SettingsPage />} />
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
