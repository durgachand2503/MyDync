import * as Sentry from '@sentry/react';

const SENSITIVE_KEY_RE =
  /diary|body_text|body_json|note|email|token|password|secret|sms|amount|balance|merchant|ref_number|authorization|cookie|pin|access_token|refresh_token/i;

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const JWT_RE = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;
const BEARER_RE = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;
const MONEY_RE = /(?:₹|Rs\.?|INR|\$|USD|€|EUR|£|GBP)\s*\d[\d,]*(?:\.\d{1,2})?/gi;

/** Redacts emails, JWTs, bearer tokens, and currency amounts from free text. */
export function scrubSensitiveText(input: string): string {
  return input
    .replace(BEARER_RE, 'Bearer [REDACTED]')
    .replace(JWT_RE, '[JWT_REDACTED]')
    .replace(EMAIL_RE, '[EMAIL_REDACTED]')
    .replace(MONEY_RE, '[AMOUNT_REDACTED]');
}

/** Recursively strips sensitive fields (diary, money, SMS, emails, tokens) from objects. */
export function scrubSensitiveData(value: unknown, depth = 0): unknown {
  if (depth > 5) return '[TRUNCATED]';
  if (typeof value === 'string') return scrubSensitiveText(value);
  if (Array.isArray(value)) return value.map((item) => scrubSensitiveData(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = scrubSensitiveData(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

let initialized = false;

export function initTelemetry() {
  if (initialized) return;
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn || !dsn.trim()) return;
  initialized = true;

  Sentry.init({
    dsn: dsn.trim(),
    tracesSampleRate: 0.05,
    environment: import.meta.env.MODE,
    beforeSend(event) {
      // Drop user identity, cookies, auth headers, and request bodies completely.
      delete event.user;
      if (event.request) {
        delete event.request.cookies;
        delete event.request.headers;
        delete event.request.data;
        if (typeof event.request.url === 'string') {
          event.request.url = scrubSensitiveText(event.request.url.split('?')[0] ?? '');
        }
      }
      if (event.message) {
        event.message = scrubSensitiveText(event.message);
      }
      if (event.exception?.values) {
        event.exception.values = event.exception.values.map((ex) => ({
          ...ex,
          value: ex.value ? scrubSensitiveText(ex.value) : ex.value,
        }));
      }
      if (event.extra) {
        event.extra = scrubSensitiveData(event.extra) as Record<string, unknown>;
      }
      if (event.breadcrumbs) {
        event.breadcrumbs = event.breadcrumbs.map((b) => ({
          ...b,
          message: b.message ? scrubSensitiveText(b.message) : b.message,
          data: b.data ? (scrubSensitiveData(b.data) as Record<string, unknown>) : b.data,
        }));
      }
      return event;
    },
  });
}

export function reportError(error: unknown, context?: Record<string, unknown>) {
  if (!initialized) {
    if (import.meta.env.DEV) {
      console.error('Captured error:', error);
    }
    return;
  }
  Sentry.captureException(error, {
    extra: context ? (scrubSensitiveData(context) as Record<string, unknown>) : undefined,
  });
}
