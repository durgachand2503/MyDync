import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Calendar, Check, Clock, MapPin, Smartphone } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';

interface NativeBridge {
  getPermissionStatuses?: () => string;
  requestPermissionByType?: (type: 'notifications' | 'calendar' | 'location') => void;
}

function getBridge(): NativeBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { MyDyncNative?: NativeBridge }).MyDyncNative ?? null;
}

export function DevicePermissionsCard() {
  const native = getBridge();
  const [statuses, setStatuses] = useState<{
    notifications: boolean;
    calendar: boolean;
    location: boolean;
  }>({ notifications: false, calendar: false, location: false });

  const refresh = () => {
    const b = getBridge();
    if (!b?.getPermissionStatuses) return;
    try {
      const parsed = JSON.parse(b.getPermissionStatuses()) as Partial<typeof statuses>;
      setStatuses({
        notifications: Boolean(parsed.notifications),
        calendar: Boolean(parsed.calendar),
        location: Boolean(parsed.location),
      });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    refresh();
    window.addEventListener('mydync-app-resume', refresh);
    return () => window.removeEventListener('mydync-app-resume', refresh);
  }, []);

  if (!native?.getPermissionStatuses) return null;

  const rows: Array<{
    key: 'notifications' | 'calendar' | 'location';
    label: string;
    desc: string;
    icon: typeof Bell;
  }> = [
    {
      key: 'notifications',
      label: 'Notifications & Live Alerts',
      desc: 'Reminders for all modules + ongoing Focus / Pomodoro countdown (OnePlus Live Alerts)',
      icon: Bell,
    },
    {
      key: 'calendar',
      label: 'Calendar',
      desc: 'Permission ready for native device calendar sync & events',
      icon: Calendar,
    },
    {
      key: 'location',
      label: 'Location',
      desc: 'Local context for timezone, currency, and regional defaults',
      icon: MapPin,
    },
  ];

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-[var(--primary)]" />
          <h2 className="text-base font-semibold">Android app permissions</h2>
        </div>
        <Link
          to="/settings?tab=notifications"
          className="text-xs font-semibold text-[var(--primary)] hover:underline inline-flex items-center gap-1"
        >
          <Clock className="h-3.5 w-3.5" /> Sleep schedule
        </Link>
      </div>

      <div className="divide-y divide-[var(--border)]">
        {rows.map(({ key, label, desc, icon: Icon }) => {
          const granted = statuses[key];
          return (
            <div key={key} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Icon className="h-4 w-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="text-xs text-[var(--text-muted)]">{desc}</p>
                </div>
              </div>
              {granted ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--accent-habits)_16%,transparent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-habits)] shrink-0">
                  <Check className="h-3 w-3" /> Allowed
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    getBridge()?.requestPermissionByType?.(key);
                    window.setTimeout(refresh, 1200);
                  }}
                >
                  Allow
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
