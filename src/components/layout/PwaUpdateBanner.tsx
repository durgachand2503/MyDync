import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

export function PwaUpdateBanner() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="bg-[var(--primary-soft)] border-b border-[var(--border)] px-4 py-2 flex items-center justify-center gap-3 text-sm">
      <span>A new version of Life Tracker is ready.</span>
      <Button size="sm" onClick={() => void updateServiceWorker(true)}>
        <RefreshCw className="h-3.5 w-3.5" />
        Reload to update
      </Button>
    </div>
  );
}
