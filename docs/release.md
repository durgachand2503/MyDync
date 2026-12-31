# MyDync Release Checklist

## Web / PWA
- Verify `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass cleanly in CI.
- Confirm `.env` and signing keys are never committed.
- Confirm `vercel.json` security headers (CSP, HSTS, X-Content-Type-Options, Referrer-Policy) remain active.

## Supabase
- Apply migrations in `supabase/migrations/` in chronological order (`20261226000001` through `20261231000003`).
- Deploy Edge Functions (`calendar-connect`, `calendar-sync`, `delete-account`, `google-contacts-birthdays`, `ics-feed`, `public-holidays`, `send-push`).
- Configure Edge secrets (`ALLOWED_ORIGIN`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`, Google OAuth keys).
- Run `supabase/tests/rls.sql` against staging to verify Row Level Security isolation.

## Android APK
- See [Play SMS Declaration & iOS Guide](./release/play-sms-and-ios.md) for Play Store SMS declaration text, iOS Shortcuts setup, Jetpack Glance / WidgetKit wiring, and OnePlus 15R testing notes.
- Trigger `.github/workflows/build-android-apk.yml` to build and download `MyDync-debug-apk`.
