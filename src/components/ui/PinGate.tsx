import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useUserData } from '@/app/useUserData';
import { sha256Hex } from '@/lib/utils';
import { Button, Card, Input } from '@/components/ui/primitives';

export const PIN_HASH_KEY = 'lt-local-pin-hash';
const PIN_SESSION_KEY = 'lt-pin-unlocked';

export function hasConfiguredPin(): boolean {
  try {
    return Boolean(localStorage.getItem(PIN_HASH_KEY));
  } catch {
    return false;
  }
}

export function isPinSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(PIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearPinSession() {
  try {
    sessionStorage.removeItem(PIN_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function PinGate({
  moduleName,
  children,
}: {
  moduleName: string;
  children: React.ReactNode;
}) {
  const { settings } = useUserData();
  const [unlocked, setUnlocked] = useState(isPinSessionUnlocked);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const locked = Boolean(settings?.pin_lock_enabled) && hasConfiguredPin() && !unlocked;
  if (!locked) return <>{children}</>;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const savedHash = localStorage.getItem(PIN_HASH_KEY);
    const inputHash = await sha256Hex(pin.trim());
    if (savedHash && inputHash === savedHash) {
      sessionStorage.setItem(PIN_SESSION_KEY, '1');
      setPin('');
      setUnlocked(true);
    } else {
      setError('Incorrect PIN. Please try again.');
    }
  };

  return (
    <div className="flex items-center justify-center py-12">
      <Card className="w-full max-w-[360px] p-6 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)]">
          <Lock className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{moduleName} is locked</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Enter your PIN to unlock private modules for this session.
          </p>
        </div>
        <form onSubmit={handleUnlock} className="space-y-3">
          <Input
            type="password"
            inputMode="numeric"
            autoFocus
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            className="text-center tracking-[0.5em] text-lg font-semibold"
          />
          {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
          <Button type="submit" className="w-full">
            Unlock
          </Button>
        </form>
      </Card>
    </div>
  );
}
