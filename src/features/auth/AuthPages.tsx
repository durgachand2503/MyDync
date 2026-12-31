import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Button, Card, Input, Label } from '@/components/ui/primitives';
import { MyDyncLogo } from '@/components/ui/MyDyncLogo';

function AuthCardLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-svh flex items-center justify-center px-4 py-10 bg-[var(--bg)]">
      <div className="w-full max-w-[420px] space-y-5">
        <div className="flex flex-col items-center text-center gap-2.5">
          <MyDyncLogo size={48} />
          <h1 className="font-display text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="text-sm text-[var(--text-muted)]">{subtitle}</p>
        </div>
        <Card className="p-6 space-y-4">{children}</Card>
          <p className="text-center text-xs text-[var(--text-muted)] space-x-3">
            <Link to="/privacy" className="hover:underline">Privacy policy</Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms" className="hover:underline">Terms of service</Link>
          </p>
      </div>
    </div>
  );
}

function GoogleButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <Button
      variant="outline"
      className="w-full"
      onClick={onClick}
      disabled={disabled}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      Continue with Google
    </Button>
  );
}

export function LoginPage() {
  const { userId, signInWithEmail, signInWithGoogle, enterLocalPreview } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (userId) navigate('/', { replace: true });
  }, [userId, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signInWithEmail(email, password);
    setSubmitting(false);
    if (res.error) setError(res.error);
    else navigate('/');
  };

  return (
    <AuthCardLayout
      title="Welcome back"
      subtitle="Sign in to your private MyDync workspace."
    >
      {!isSupabaseConfigured && (
        <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-alt)] p-3.5 text-xs space-y-2">
          <p className="font-medium text-[var(--text)]">Supabase not connected yet</p>
          <p className="text-[var(--text-muted)]">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
            <code>.env</code> to enable cloud sync and Google sign-in. You can also explore everything
            locally right now.
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="w-full"
            onClick={() => void enterLocalPreview().then(() => navigate('/'))}
          >
            Continue offline (local preview)
          </Button>
        </div>
      )}

      <GoogleButton
        onClick={() => void signInWithGoogle()}
        disabled={!isSupabaseConfigured}
      />

      <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
        <div className="flex-1 h-px bg-[var(--border)]" />
        <span>or email</span>
        <div className="flex-1 h-px bg-[var(--border)]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <Label htmlFor="login-password" className="mb-0">Password</Label>
            <Link to="/forgot-password" className="text-xs text-[var(--primary)] hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            required
            minLength={8}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
        </div>
        {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
        <Button type="submit" className="w-full" disabled={submitting || !isSupabaseConfigured}>
          {submitting ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <Button
        variant="secondary"
        className="w-full"
        onClick={() => void enterLocalPreview().then(() => navigate('/'))}
      >
        <User className="h-4 w-4" />
        Continue as Guest
      </Button>
      <p className="text-center text-[11px] text-[var(--text-muted)] -mt-1.5">
        Explores instantly on this device. No account needed.
      </p>

      <p className="text-center text-xs text-[var(--text-muted)]">
        New here?{' '}
        <Link to="/signup" className="text-[var(--primary)] font-medium hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCardLayout>
  );
}

export function SignupPage() {
  const { userId, signUpWithEmail, signInWithGoogle, enterLocalPreview } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (userId) navigate('/', { replace: true });
  }, [userId, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!consentChecked) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    setSubmitting(true);
    const res = await signUpWithEmail(name, email, password);
    setSubmitting(false);
    if (res.error) setError(res.error);
    else if (res.needsVerification) setSent(true);
    else navigate('/onboarding');
  };

  return (
    <AuthCardLayout
      title="Create your account"
      subtitle="Private by default. Offline ready. Free to start."
    >
      {sent ? (
        <div className="space-y-3 text-center">
          <p className="text-sm font-medium">Check your email</p>
          <p className="text-xs text-[var(--text-muted)]">
            We sent a verification link to <strong>{email}</strong>. Open it to finish setting up your
            account.
          </p>
          <Link to="/login" className="inline-block text-sm text-[var(--primary)] hover:underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <>
          <GoogleButton onClick={() => void signInWithGoogle()} disabled={!isSupabaseConfigured} />
          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <div className="flex-1 h-px bg-[var(--border)]" />
            <span>or email</span>
            <div className="flex-1 h-px bg-[var(--border)]" />
          </div>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <Label htmlFor="su-name">Display name</Label>
              <Input
                id="su-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div>
              <Label htmlFor="su-email">Email</Label>
              <Input
                id="su-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <Label htmlFor="su-password">Password</Label>
              <Input
                id="su-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>
            <label className="flex items-start gap-2.5 text-xs text-[var(--text-muted)] cursor-pointer leading-relaxed">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--primary)] shrink-0"
              />
              <span>
                I am at least 13 years old and agree to the{' '}
                <Link to="/terms" className="text-[var(--primary)] hover:underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="text-[var(--primary)] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
            <Button type="submit" className="w-full" disabled={submitting || !isSupabaseConfigured}>
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => void enterLocalPreview().then(() => navigate('/'))}
          >
            <User className="h-4 w-4" />
            Continue as Guest
          </Button>
          <p className="text-center text-xs text-[var(--text-muted)]">
            Already have an account?{' '}
            <Link to="/login" className="text-[var(--primary)] font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </>
      )}
    </AuthCardLayout>
  );
}

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    const res = await sendPasswordReset(email);
    setSending(false);
    if (res.error) setError(res.error);
    else setSent(true);
  };

  return (
    <AuthCardLayout
      title="Reset password"
      subtitle="We'll email you a secure link to set a new password."
    >
      {sent ? (
        <div className="text-center space-y-3">
          <p className="text-sm font-medium">Check your inbox</p>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            If an account exists for <strong>{email.trim()}</strong>, a password reset link has been
            sent. Check your Spam/Junk folder if you don&apos;t see it within a minute.
          </p>
          <div className="flex flex-col gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={() => setSent(false)}>
              Send again
            </Button>
            <Link to="/login" className="text-sm text-[var(--primary)] hover:underline">
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <Label htmlFor="fp-email">Email</Label>
            <Input
              id="fp-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
          <Button type="submit" className="w-full" disabled={sending || !isSupabaseConfigured}>
            {sending ? 'Sending link...' : 'Send reset link'}
          </Button>
          <div className="text-center">
            <Link to="/login" className="text-xs text-[var(--primary)] hover:underline">
              Back to sign in
            </Link>
          </div>
        </form>
      )}
    </AuthCardLayout>
  );
}

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    const res = await updatePassword(password);
    if (res.error) setError(res.error);
    else navigate('/');
  };

  return (
    <AuthCardLayout title="Set a new password" subtitle="Choose a strong password (min 8 characters).">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <Label htmlFor="rp-new">New password</Label>
          <Input
            id="rp-new"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="rp-confirm">Confirm password</Label>
          <Input
            id="rp-confirm"
            type="password"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
        <Button type="submit" className="w-full">
          Update password
        </Button>
      </form>
    </AuthCardLayout>
  );
}

export function AuthCallbackPage() {
  const { userId, loading, profile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (userId) {
      navigate(profile?.onboarding_done ? '/' : '/onboarding', { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  }, [loading, userId, profile, navigate]);

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg)] text-sm text-[var(--text-muted)]">
      Completing sign-in...
    </div>
  );
}
