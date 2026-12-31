import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { Card } from '@/components/ui/primitives';

export function TermsPage() {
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
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Terms of Service</h1>
            <p className="text-xs text-[var(--text-muted)]">Last updated: December 31, 2026</p>
          </div>
        </div>

        <Card className="p-6 space-y-5 text-sm leading-relaxed text-[var(--text-muted)]">
          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">1. Eligibility &amp; age</h2>
            <p>
              You must be at least 13 years old (or the minimum age required in your country) to
              create a MyDync account. You are responsible for keeping your login credentials safe.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">2. Your data &amp; privacy</h2>
            <p>
              You retain full ownership of everything you record in MyDync — habits, tasks,
              finance entries, wellness logs, birthdays, and diary entries. See our{' '}
              <Link to="/privacy" className="text-[var(--primary)] hover:underline">
                Privacy Policy
              </Link>{' '}
              for details on local IndexedDB storage, functional storage/cookies, and cloud sync.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">3. Acceptable use</h2>
            <p>
              Do not attempt to bypass access controls, disrupt service availability, or abuse
              public calendar feeds or notification endpoints.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">4. Optional integrations</h2>
            <p>
              Google Calendar sync, Google Contacts birthday import, and public holiday feeds are
              strictly optional. Permissions are requested only when you enable them and can be
              revoked anytime.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text)]">5. Availability &amp; contact</h2>
            <p>
              MyDync is provided free &ldquo;as is&rdquo; without warranties of uninterrupted
              uptime. Export regular backups from Settings. For legal or data questions, contact the
              developer via{' '}
              <a
                href="https://github.com/durgachand2503/MyDync"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--primary)] hover:underline"
              >
                github.com/durgachand2503/MyDync
              </a>{' '}
              (update with your dedicated support email before public launch).
            </p>
          </section>
        </Card>
      </div>
    </div>
  );
}
