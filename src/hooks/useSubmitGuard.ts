import { useCallback, useRef, useState } from 'react';

/**
 * Prevents duplicate submissions from rapid double-taps / Enter mashing.
 * Uses a synchronous ref lock (guards clicks arriving before React re-renders)
 * plus a reactive `saving` boolean to disable Save buttons while writing.
 */
export function useSubmitGuard() {
  const lockRef = useRef(false);
  const [saving, setSaving] = useState(false);

  const run = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    if (lockRef.current) return undefined;
    lockRef.current = true;
    setSaving(true);
    try {
      return await fn();
    } finally {
      lockRef.current = false;
      setSaving(false);
    }
  }, []);

  return { saving, run, isLocked: () => lockRef.current };
}
