import { supabase } from '@/lib/supabase';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const arr = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i += 1) {
    arr[i] = raw.charCodeAt(i);
  }
  return arr;
}

export interface WebPushEnableResult {
  enabled: boolean;
  mode: 'web_push' | 'in_app_fallback';
  message: string;
}

/**
 * Explicitly asks for notification permission ONLY when the user clicks to turn reminders ON.
 * Subscribes via Service Worker PushManager when VAPID key is configured, and saves the
 * subscription to Supabase `push_subscriptions`. Gracefully falls back to in-app alerts.
 */
export async function enableWebPushReminders(userId: string): Promise<WebPushEnableResult> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      enabled: false,
      mode: 'in_app_fallback',
      message: 'This browser does not support Web Push — falling back to in-app alerts.',
    };
  }

  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();

  if (permission !== 'granted') {
    return {
      enabled: false,
      mode: 'in_app_fallback',
      message: 'Notification permission not granted — using in-app alerts instead.',
    };
  }

  const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
  if (!vapidPublicKey || !('serviceWorker' in navigator)) {
    return {
      enabled: true,
      mode: 'in_app_fallback',
      message:
        'Local notifications enabled. Add VITE_VAPID_PUBLIC_KEY + deploy `send-push` for closed-app Web Push.',
    };
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      }));

    if (supabase && !userId.startsWith('local-')) {
      const json = subscription.toJSON();
      await supabase.from('push_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: subscription.endpoint,
          keys: json.keys ?? {},
          user_agent: navigator.userAgent.slice(0, 240),
        },
        { onConflict: 'endpoint' },
      );
    }

    return {
      enabled: true,
      mode: 'web_push',
      message: 'Closed-app Web Push reminders are now active!',
    };
  } catch {
    return {
      enabled: true,
      mode: 'in_app_fallback',
      message: 'Push registration unavailable — falling back to in-app & local alerts.',
    };
  }
}

export async function disableWebPushReminders(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.ready;
    const sub = await registration.pushManager.getSubscription();
    if (sub) {
      if (supabase) {
        await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      }
      await sub.unsubscribe();
    }
  } catch {
    // ignore
  }
}
