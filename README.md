<div align="center">

<img src="public/pwa-192.png" alt="MyDync logo" width="84" height="84" />

# MyDync — **My Daily Sync**

**Your calm, offline-first personal life tracker for habits, daily scheduling, tasks, focus, finance, wellness, and journaling.**

[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_Sync-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_First-4F46E5?style=flat-square)](https://web.dev/progressive-web-apps/)

</div>

---

## About **MyDync**

**MyDync** stands for **My Daily Sync** — a private, fast, installable Progressive Web App (PWA) designed to bring your entire daily rhythm into one cohesive workspace across phone, tablet, laptop, and desktop.

Every action saves instantly to local **IndexedDB (Dexie)** so the app feels instantaneous and works completely offline. When you sign in with Google or Email, changes sync seamlessly to **Supabase** across all your devices. You can also jump right in with **Continue as Guest** and seamlessly import your guest progress if you create an account later.

---

## Screenshots

### Dashboard — *Observatory Theme (Dark)*
> Living parallax hero banner, concentric Life Balance Rings, Today's Agenda, and floating centered navigation capsule.

![MyDync Dashboard in Observatory theme](docs/screenshots/dashboard-observatory.jpg)

### Theme Studio & Living Worlds
> Switch effortlessly between 19 handcrafted themes with dynamic logos, animated characters, typography, and matched ambient soundscapes.

<p align="center">
  <img src="docs/screenshots/theme-studio.jpg" alt="MyDync Theme Studio" width="49%" />
  <img src="docs/screenshots/banner-sakura.jpg" alt="MyDync Sakura Theme Banner" width="49%" />
</p>

### Redesigned Box Breathing Widget
> Concentric mindfulness orb with connected phase track (`Inhale · Hold · Exhale · Rest`), `Box (4-4-4-4)` and `Calm (4-7-8)` modes.

<p align="center">
  <img src="docs/screenshots/box-breathing.png" alt="MyDync Box Breathing Widget" width="68%" />
</p>

---

## Key Features

### Dashboard (`/`)
- **Living Time-Reactive Header** with dynamic greeting (`Good night / morning / afternoon / evening`), live clock & date, theme pill, and animated mascot character.
- **Smart Daily Briefing / Evening Wind-Down** card (dismissible per day): summarizes yesterday's habit %, overdue tasks, and top priorities during the day, then switches to a wind-down checklist at night.
- **Concentric Life Balance Rings** tracking Habits, Hydration, Sleep, Focus, and Tasks with hover/tap pillar inspection.
- **Today's Agenda** with quick task completion and direct links to **Schedule**, **Calendar**, **Tasks**, and **Diary**.
- **Today's Habits** quick check-off tiles with animated `All / To do / Done` filter pills.
- **Hydration Card** with a real **0%–100% liquid wave fill** animation and `+250 ml` quick button.
- **Sleep & Mood Cards** with custom duotone SVG mood faces and segmented energy bars.
- **Compact Study & Focus + Money Snapshot** alongside the **Box / Calm Breathing** orb.
- **Customizable Dashboard Visibility** — toggle any card on or off in **Settings → General → Dashboard cards**.

### Daily Scheduler (`/schedule` & `Tasks & Focus → Schedule`)
- Interactive **hourly timeline** (`5:00 AM` → `11:00 PM`) with a **live current-time indicator line**.
- **Drag-and-drop everywhere**:
  - Drag **unscheduled tasks** from the queue straight onto any hour row.
  - Drag **scheduled tasks** vertically to reschedule `due_at` in **15-minute steps**.
  - Drag **time blocks** vertically to move them or grab their **bottom handle** to resize duration.
- **Categories** (`Deep Focus`, `Work`, `Study`, `Fitness`, `Personal`, `Break`) and recurring templates (`Just this day`, `Every day`, `Weekdays`).
- **Auto-plan**, **Copy yesterday**, **1-tap Focus launch**, and smart mobile start-hour collapsing.
- Dedicated **Timeline / Unscheduled** tab switcher on mobile and tablet for clean, zero-overflow ergonomics.

### Tasks & Focus (`/tasks`)
- Single-line responsive segmented switcher: **`Tasks | Schedule | Calendar | Focus | Stats`**.
- **Natural-language quick add** (e.g., `"Submit report tomorrow 5pm !high"`).
- **Recurring tasks** (`Daily`, `Weekdays`, `Weekly`, `Monthly`) that automatically spawn the next occurrence upon completion (and reset subtasks).
- **Subtasks checklist**, drag-and-drop sorting, subject tags, snooze-to-tomorrow, `.ics` export, and **focus minutes logged badge** on each task row.
- **Pomodoro & Stopwatch Focus Timer** with radial progress ring, cycle tracking, completion chimes, and live browser tab countdown.
- **Study Stats** breakdown charts powered by Recharts.

### Habits (`/habits` & `/habits/:id`)
- Routine grouping (**Morning / Afternoon / Evening / Anytime**) with drag-and-drop reordering.
- Build & Quit habit types with **Daily, Weekdays, Times/Week, or Interval** schedules.
- **List view & 7-Day Weekly Grid Matrix** toggle for fast bulk check-offs and backfilling.
- **Streak protection** with Freeze balance, consistency threshold, and detailed history per habit.

### Finance (`/finance`)
- **Multi-currency support** (`INR ₹`, `USD $`, `EUR €`, `GBP £`, `AED`, `SGD`, `CAD`, `AUD`, `NZD`, `CHF`, `JPY`, etc.) auto-detected by browser locale.
- **Custom expense & savings categories** editable inside Settings with automatic **duplicate cleanup** tool.
- **Monthly budgets & per-category limits** with **80% warning & 100% exceeded** alerts and safe-to-spend/day calculation.
- **Income & Monthly Cash Flow** tracker (`Income`, `Expenses`, `Saved`, `Net flow`, `Net rate %`) + Recharts bar comparison chart.
- **Likely recurring bills & subscriptions** detector showing repeating expenses and estimated monthly total.
- **Savings goals** with deadlines and quick deposit actions, plus **CSV export**.

### Wellness (`/wellness`)
- Interactive **Hydration gauge** with quick `+150 ml / +250 ml / +500 ml` actions.
- **Sleep logging modal** (bedtime/wake timestamps with midnight rollover handling + quality rating).
- **Mood & Energy check-ins** with tags, notes, and dated check-in history.

### Diary (`/diary` & `/diary/:date`)
- Distraction-free **TipTap rich-text editor** with floating/sticky formatting toolbar, Focus Mode, word count, mood selector, tags, and Print/PDF support.
- **Daily YouTube Vlog embed** — attach a YouTube video/short link to any day's entry.
- **1-tap Reflection Templates**: *Gratitude*, *Wins & Lessons*, *Evening Reset*, and *Stoic Check-in*.
- **Interactive calendar** highlighting journaled dates and vlog entries, plus journaling streak tracker.

### Calendar (`/calendar`)
- Unified monthly & agenda view combining tasks, habits, and diary entries.
- Full **`.ics` export** and **private revocable calendar subscription feed** (`ics-feed` Supabase Edge Function) for Google Calendar, Apple Calendar, and Outlook.

### Insights & Weekly Review (`/insights`)
- **Life Score Breakdown** with automatic rescaling when categories aren't logged yet.
- **Actionable Highlights** (sleep vs. habit completion delta, peak focus hour window, top spending category this month).
- **Plain-language correlation insights** (once 14+ logged days exist).
- **Guided 4-Step Weekly Review** (wins → carry over overdue tasks → blockers → top 3 priorities) saved directly to Diary tagged `weekly-review`.
- **Shareable Weekly Report Card PNG** generated client-side on HTML5 `<canvas>`, automatically styled with your active theme palette.

### Achievements (`/achievements`)
- XP progression, levels, unlockable milestone badges, and a **Next badge** spotlight showing progress toward your closest achievement.

### Notifications & Quiet Hours
- **Offline-first Notification Center** in the header (unread badge, `All / Unread` filters, **Snooze 1h**, **Mark all read**, **Clear all**, click-to-open routes).
- **Smart Background Scheduler** evaluating overdue/due-soon tasks, remaining habits, spaced hydration nudges, daily mood check-in, budget warnings (`80%` / `100%`), and Sunday weekly reviews.
- **Service Worker notification support** (`registration.showNotification`) for better PWA reliability on mobile and desktop.
- **4 alert sound styles**: `Soft Chime`, `Warm Bell`, `Double Pulse`, and `Silent` with preview.
- **Quiet Hours** support and **Read → Edit → Save / Cancel** cards in **Settings → Notifications**.

### Global Search & Command Palette (`Ctrl K` / `⌘K`)
- Device-aware shortcut label (`⌘K` on Apple devices, `Ctrl K` on Windows/Linux/Android).
- Live search across **pages, settings tabs, tasks, habits, diary entries, and transactions**.
- Instant actions: `+250 ml water`, `Start 25m focus`, `Toggle ambient sound`, `Switch theme world`, and `Quick add`.

### Privacy, Security & Data Ownership
- **Guest Mode** (`Continue as Guest`) with automatic **Guest → Account data migration** when signing in later.
- **PIN Lock** (4–6 digit, stored locally as SHA-256 hash) gating **Diary** and **Finance** on shared devices.
- **Full JSON Backup & Restore Preview Modal** showing record counts before importing, plus a **30-day backup reminder**.
- **Complete local wipe on Sign Out** and one-click **Delete Account** support.

---

## 19 Living Themes & Animated Mascots

Every theme transforms **colors, surfaces, typography, parallax header scenes, animated vector mascot characters, top logo colors, and default ambient soundscape** across the entire app:

| Category | Theme | Mode | Tagline | Default Sound |
| --- | --- | --- | --- | --- |
| **Aesthetic** | Sanctuary | Light | Living Editorial & Time-Reactive | Forest Stream |
| **Aesthetic** | Solstice | Light | Coastal Ceramic & Sunlit Glass | Ocean Waves |
| **Aesthetic** | Nordic | Light | Alpine Frost & Pine Slate | Cozy Fireplace |
| **Aesthetic** | Observatory | Dark | OLED Night Telemetry | Deep Focus Noise |
| **Aesthetic** | Atelier | Dark | Tactile Swiss Bento & Brass Glass | Rain on Window |
| **Aesthetic** | Sakura | Dark | Twilight Plum & Rose Quartz | Temple Chimes |
| **Machines** | Formula 1 | Dark | Carbon Asphalt & Racing Crimson | Lo-fi Chill |
| **Machines** | Supercars | Dark | Graphite Metallic & Sunset Turbo | Lo-fi Chill |
| **Machines** | Moto & Bikes | Dark | Titanium Slate & Volt Lime | Deep Focus Noise |
| **Nature** | Wildflowers | Light | Blush Cream & Meadow Blooms | Felt Piano |
| **Nature** | Botanical Garden | Light | Lush Emerald & Golden Sun | Pine Breeze |
| **Animals** | Bamboo Panda | Light | Ink Charcoal & Fresh Bamboo | Pine Breeze |
| **Animals** | Golden Paws | Light | Warm Biscuit & Sunny Amber | Cozy Fireplace |
| **Animals** | Velvet Cats | Dark | Cozy Dusk & Ginger Peach | Felt Piano |
| **Animals** | Savanna Wild | Light | Warm Sand & Terracotta Dusk | Forest Stream |
| **Animals** | Sunny Farm | Light | Wheat Gold & Barn Red | Forest Stream |
| **Space & Heroes** | Deep Space | Dark | Cosmic Void & Nebula Cyan | Deep Focus Noise |
| **Space & Heroes** | Marvel Hero | Dark | Stark Crimson & Arc Cyan | Lo-fi Chill |
| **Space & Heroes** | DC Gotham | Dark | Rainy Noir & Signal Gold | Rain & Thunder |

### Studio Offline Ambient Audio Engine
Built with **Web Audio API**, true **stereo noise buffers**, **2.8s convolution reverb**, and a **safety dynamics compressor** — 100% offline with zero external downloads:

> `Felt Piano` · `Lo-fi Chill` · `Soft Rain` · `Ocean Waves` · `Rain & Thunder` · `Forest Stream` · `Pine Breeze` · `Cozy Fireplace` · `Rain on Window` · `Temple Chimes` · `Deep Focus Noise` · `Singing Bowl` · `Silent`

Control audio from either the **Header Sound Popover** (mute/on, volume, quick chips) or **Settings → Themes**. To substitute recorded `.mp3`/`.ogg` tracks later, drop loops in `public/audio/` and map them inside `AmbientAudioEngine.AUDIO_FILE_URLS` in `src/lib/ambientAudio.ts`.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl K` / `⌘K` | Open Global Search & Command Palette |
| `/` | Open Global Search |
| `Q` | Open Quick Add modal |
| `Space` | Start / pause Focus timer (when on `/tasks`) |
| `Esc` | Close active modal or popover |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8 (Rolldown code-splitting), Tailwind CSS v4
- **UI & Motion:** Radix UI primitives, Framer Motion, Lucide React, `@dnd-kit`
- **Data Viz & Editor:** Recharts, TipTap rich-text editor
- **State & Local DB:** Zustand (persisted stores), Dexie (IndexedDB offline-first DB), TanStack Query
- **Backend & Sync:** Supabase (Auth, Postgres with RLS, Edge Functions), custom outbox + Last-Write-Wins sync engine
- **PWA:** `vite-plugin-pwa` (Workbox SW, install/update prompts, app icon shortcuts)
- **Testing:** Vitest, Testing Library, Playwright, Axe

---

## Getting Started

### 1. Clone & install
```bash
git clone https://github.com/durgachand2503/MyDync.git
cd MyDync
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and add your **public Supabase client keys** (never commit `.env` or add service-role secrets):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-anon-or-publishable-key>
```

> **Tip:** MyDync also runs completely without Supabase configured via **Continue as Guest** mode (local IndexedDB).

### 3. Apply Supabase SQL migrations *(for cloud sync)*
Run the SQL files in `supabase/migrations/` inside your Supabase **SQL Editor** in order:
1. `20261226000001_initial_schema.sql`
2. `20261226000002_sync_hardening.sql`
3. `20261227000001_planner_tables.sql` *(optional planner tables)*

Enable **Email/Password** and/or **Google OAuth** in **Supabase → Authentication → Providers**, and add your local/deployed URLs (`http://localhost:5173/auth/callback`, `https://<your-domain>/auth/callback`) to **Redirect URLs**.

### 4. Run locally
```bash
npm run dev
```

### 5. Scripts
| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite dev server |
| `npm run typecheck` | Run TypeScript type check |
| `npm run test` | Run Vitest unit tests |
| `npm run build` | Type-check, build production bundle & generate PWA service worker |
| `npm run preview` | Preview the production build locally |

---

## Project Structure

```text
src/
├── app/              # AuthContext (Supabase + Guest migration), workspace hooks
├── components/
│   ├── cards/        # BreatheWidget, DailyBriefingCard, WeeklyReportModal, WeeklyReviewModal
│   ├── charts/       # BalanceRings, ProgressRing, GlassTooltip
│   ├── layout/       # AppShell, CommandPalette, NotificationCenter, QuickAddModal
│   ├── scene/        # LivingSceneBanner, ThemeBackdrop, ThemeCharacter (19), WorldScenes
│   ├── settings/     # ThemesSettingsTab, NotificationsSettingsTab
│   └── ui/           # MyDyncLogo, PinGate, MoodFace, WaterFillBackground, primitives
├── db/               # Dexie schema, CRUD actions, default seeding, dedupe repair
├── hooks/            # useNotificationScheduler
├── lib/              # ambientAudio, analytics, calendar, dates, notifications, tasks, utils
├── pages/            # Lazy-loaded routes for every module
├── store/            # Zustand stores (UI, timer, notifications, schedule, financeExtras)
├── styles/           # tokens.css, globals.css, themeWorlds.css
├── sync/             # Outbox queue & LWW Supabase sync engine
├── tests/            # Vitest unit tests
├── themes/           # 19 theme definitions & preference helpers
└── types/            # Domain TypeScript types
supabase/
├── functions/        # Edge functions (ics-feed, delete-account, calendar-sync, send-push)
└── migrations/       # Postgres schema, RLS policies, and sync hardening
docs/
└── screenshots/      # README UI previews
```

---

## Deployment (Vercel)

1. Push the repository to GitHub and import it in **Vercel**.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in **Project Settings → Environment Variables**.
3. `vercel.json` is pre-configured for SPA routing. Deploy and ensure your production domain is listed in **Supabase → Authentication → URL Configuration → Redirect URLs**.
4. Disable **Vercel Authentication / Deployment Protection** for public preview sharing if you want friends to access your link without a Vercel login.

---

## Optional Future Extensions (External Keys / SDKs)
- **Recorded `.mp3` ambient loops** — drop files into `public/audio/` and register them in `AmbientAudioEngine.AUDIO_FILE_URLS`.
- **Two-way Google Calendar OAuth** — configure Google OAuth secrets for `calendar-connect` / `calendar-sync` Edge Functions.
- **Closed-app Web Push alerts** — configure VAPID keys for the `send-push` Edge Function.
- **Native Android APK / iOS app** — wrap the built `dist/` bundle with Capacitor + Android Studio / Xcode.

---

<div align="center">

Built with care for calm, private daily momentum — **MyDync (My Daily Sync)**.

</div>
