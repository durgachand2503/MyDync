import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';
import { Card } from '@/components/ui/primitives';

export function PrivacyPage() {
  return (
    <div className="min-h-svh bg-[var(--bg)] text-[var(--text)] px-4 py-10">
      <div className="max-w-[720px] mx-auto space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to MyDync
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
              MyDync stores your habits, tasks, focus sessions, personal finance entries,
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
            <h2 className="text-base font-semibold text-[var(--text)]">6. Export &amp; deletion</h2>
            <p>
              You can export all of your data as JSON (or CSV for finance) and permanently delete
              your account and all associated server and local data anytime from Settings.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">7. Cookies &amp; functional storage</h2>
            <p>
              MyDync uses no advertising cookies or third-party analytics trackers. We only use
              essential browser storage (<code>localStorage</code>, <code>sessionStorage</code>,
              and <code>IndexedDB</code>) to remember your theme, session, offline queue, birthday
              reminders, and dismissed greetings.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">8. On-device SMS detection &amp; widgets</h2>
            <p>
              SMS transaction detection (optional, Android) and SMS paste/Shortcuts import
              (iPhone &amp; Web) run strictly on your device in memory. Raw SMS message bodies are{' '}
              <strong>never logged, stored, or uploaded</strong> to any server. OTPs, verification
              codes, PIN alerts, failed payments, balance-only alerts, and personal messages are
              ignored immediately. Only extracted transaction fields (amount, type, merchant, date,
              and reference number) are queued locally for your explicit review (Add, Edit, or
              Ignore) — nothing is ever added automatically. Lock-screen widgets and ongoing task
              notifications strictly hide money amounts and private diary content.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">9. Crash reporting &amp; diagnostics</h2>
            <p>
              When crash reporting (Sentry) is enabled for a build, unexpected app errors are sent
              anonymously to help diagnose and fix crashes quickly. Before anything leaves your
              device, we automatically scrub and strip all private fields — including{' '}
              <strong>
                diary entries, financial amounts and merchants, SMS text, email addresses,
                authentication tokens, cookies, and PIN data
              </strong>
              . No advertising profiles or session recordings are collected.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">10. Contact &amp; data requests</h2>
            <p>
              For privacy inquiries, data access, or deletion assistance, reach out via{' '}
              <a
                href="https://github.com/durgachand2503/MyDync"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--primary)] hover:underline"
              >
                github.com/durgachand2503/MyDync
              </a>{' '}
              (add a dedicated support email before public launch). Read our{' '}
              <Link to="/terms" className="text-[var(--primary)] hover:underline">
                Terms of Service
              </Link>
              .
            </p>
          </section>
        </Card>
      </div>
    </div>
  );
}
