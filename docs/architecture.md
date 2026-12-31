# MyDync Architecture

MyDync (My Daily Sync) is an offline-first, privacy-first personal life tracker built with React 19, TypeScript, Vite, Tailwind CSS v4, Dexie (IndexedDB), Supabase (Postgres + Auth + Edge Functions), and Capacitor (Android).

## Directory Structure
- `src/app/` — Root `App.tsx`, router, `AuthContext` provider, `useUserData` hook, and app-wide stores (`store/index.ts`, `store/notifications.ts`).
- `src/features/` — Self-contained domain modules (`auth`, `home`, `tasks`, `habits`, `finance`, `wellness`, `diary`, `calendar`, `themes`, `settings`), each exposing a public `index.ts` barrel. Cross-feature deep imports are blocked by ESLint.
- `src/components/` — Shared `ui/` primitives (including `ui/charts/`) and `layout/` shell components.
- `src/db/`, `src/sync/` — Dexie schema, transactional `putAndQueue` / `softDeleteAndQueue` actions, and offline-first outbox sync engine with exponential backoff and LWW merging that always protects pending local mutations.
- `public/` — Static icons (`icons/`), ambient sound assets (`sounds/`), theme/character assets (`themes/`, `characters/`), push service worker (`sw-push.js`), and OG preview (`og-preview.svg`).
- `android/` — Capacitor Android project (`com.mydync.app`), with new receivers/widgets grouped under `sms/`, `reminders/`, and `widgets/` while keeping `MainActivity` and `MyDyncWidgetProvider` in the root package so placed widgets remain intact.
- `supabase/` — Unchanged SQL migrations, Edge Functions with shared `_shared/cors.ts` and `_shared/auth.ts`, and RLS test SQL (`tests/rls.sql`).
