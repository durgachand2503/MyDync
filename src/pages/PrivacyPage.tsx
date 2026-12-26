import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { Card } from '@/components/ui/primitives';

export function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] px-4 py-10">
      <div className="max-w-[720px] mx-auto space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Life Tracker
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--primary-soft)] text-[var(--primary)]">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
            <p className="text-xs text-[var(--text-muted)]">Last updated: December 26, 2026</p>
          </div>
        </div>

        <Card className="p-6 space-y-5 text-sm leading-relaxed text-[var(--text-muted)]">
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">1. Private by default</h2>
            <p>
              Life Tracker stores your habits, tasks, focus sessions, personal finance entries,
              wellness logs, and diary entries in your own isolated account. Row Level Security in
              Supabase ensures no other user can read or modify your records.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">2. What we collect</h2>
            <p>
              When you sign up with email or Google, we only request your basic profile name and
              email address for authentication. All tracking data you enter is stored solely to
              provide the app&apos;s features, analytics, and offline sync across your devices.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">3. Local offline storage</h2>
            <p>
              For offline support, a copy of your data is cached locally in your browser&apos;s
              IndexedDB. Signing out clears your session, wipes the local database, and clears app
              caches so another person using the same device cannot view your data.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">4. Calendar integration</h2>
            <p>
              The optional private calendar feed (<code>.ics</code>) uses a random revocable token
              (only its SHA-256 hash is stored). Any future Google Calendar integration is strictly
              opt-in and uses the narrowest event-level scope (<code>calendar.events</code>).
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">5. Third-party sharing</h2>
            <p>
              We do not sell your data or share your diary or finance content with third parties.
              We do not show ads or run cross-site tracking.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">6. Export & deletion</h2>
            <p>
              You can export all of your data as JSON (or CSV for finance) and permanently delete
              your account and all associated server and local data anytime from Settings.
            </p>
          </section>
        </Card>
      </div>
    </div>
  );
}
