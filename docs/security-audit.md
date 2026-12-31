# MyDync Security Audit Summary

## Implemented Hardening
- **Row Level Security (RLS):** Enabled on every user table (`auth.uid() = user_id` / `auth.uid() = id`). Migration `20261231000002_security_hardening.sql` added explicit `TO authenticated` per-operation policies, XP bounds + server trigger (`guard_profile_xp_columns`), and immutable `audit_logs`.
- **On-Device SMS Privacy:** Raw SMS text is processed strictly in RAM, never logged, stored, or uploaded. OTPs, PINs, failed payments, balance alerts, and personal messages are ignored immediately.
- **Lock-Screen Privacy:** Finance amounts and private diary content are excluded from lock-screen widgets and marked `VISIBILITY_PRIVATE`.
- **Auth & Offline Safety:** `onAuthStateChange` ignores empty `INITIAL_SESSION` events so Guest Mode Dexie data is never wiped on reload. `mergeServerRow` always protects pending local outbox edits.
- **Headers & CORS:** `vercel.json` defines security headers; Edge Functions share `_shared/cors.ts` and `_shared/auth.ts`.

## Ongoing Actions Before Public Launch
- Apply `20261231000001`, `20261231000002`, and `20261231000003` migrations on production Supabase.
- Deploy all Edge Functions with explicit `ALLOWED_ORIGIN` (no wildcard in production).
- Add CAPTCHA (e.g. Cloudflare Turnstile) and dedicated support email before public launch.
