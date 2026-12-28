<div align="center">

<img src="public/pwa-192.png" alt="MyDync logo" width="88" height="88" />

# MyDync — **My Daily Sync**

**A calm, offline-first personal life tracker that brings your habits, daily schedule, tasks, focus, finance, wellness, and journaling into one living workspace.**

[![Version](https://img.shields.io/badge/Version-1.1-4F46E5?style=flat-square)](https://github.com/durgachand2503/MyDync)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_Sync-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_First-4F46E5?style=flat-square)](https://web.dev/progressive-web-apps/)

**Designed & Developed by [Gorantla Durga Chand](https://github.com/durgachand2503)**

[Screenshots](#-screenshots) · [Features](#-features) · [19 Living Themes](#-19-living-themes--animated-mascots) · [Getting Started](#-getting-started) · [Deployment](#-deployment-vercel) · [Developer](#-developer)

</div>

---

## About **MyDync**

**MyDync** stands for **My Daily Sync** — an installable, privacy-first Progressive Web App (PWA) crafted to keep your whole day aligned across **phone, tablet, laptop, and desktop**.

- **Instant & Offline-First:** Every interaction writes directly to local **IndexedDB (Dexie)** so the app feels instantaneous even with zero internet.
- **Cross-Device Sync:** Sign in with **Google** or **Email** to sync seamlessly across devices via **Supabase** with Last-Write-Wins conflict resolution and an automatic retry outbox.
- **Zero-Friction Guest Mode:** Try everything immediately with **Continue as Guest** — and if you sign in later, your local guest data automatically migrates into your cloud account.
- **19 Full-Site Living Themes:** Every theme transforms the entire app — colors, surfaces, typography, top logo, animated vector mascots, parallax hero scene, and matched offline Web Audio soundscape.

---

## 📸 Screenshots

### Dashboard — *Solstice Theme*
> Living time-reactive parallax banner, live clock & greeting, concentric Life Balance Rings, Today's Agenda, Habits strip, 0%–100% liquid Hydration card, Sleep, Mood, compact Study & Focus, Money Snapshot, and redesigned Box Breathing orb.

![MyDync Dashboard - Solstice Theme](docs/screenshots/modules/dashboard-solstice.jpg)

---

### Core Modules

<table>
  <tr>
    <td width="50%" align="center">
      <b>Tasks & Focus</b><br/>
      <sub>Natural-language capture, Schedule, Calendar, Focus Timer & Stats</sub><br/><br/>
      <img src="docs/screenshots/modules/tasks-focus.jpg" alt="Tasks and Focus" />
    </td>
    <td width="50%" align="center">
      <b>Habits</b><br/>
      <sub>Routines, 7-day dot strip, Week Grid toggle, streaks & freezes</sub><br/><br/>
      <img src="docs/screenshots/modules/habits.jpg" alt="Habits Page" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Finance</b><br/>
      <sub>Budgets, category donut, daily spend, Income & Cash Flow, recurring bills</sub><br/><br/>
      <img src="docs/screenshots/modules/finance.jpg" alt="Finance Page" />
    </td>
    <td width="50%" align="center">
      <b>Wellness</b><br/>
      <sub>Liquid hydration gauge, sleep log chart & mood/energy check-ins</sub><br/><br/>
      <img src="docs/screenshots/modules/wellness.jpg" alt="Wellness Page" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <b>Diary & Daily YouTube Vlogs</b><br/>
      <sub>TipTap editor, 1-tap reflection templates, Focus Mode, calendar dots, search & embedded daily YouTube vlogs</sub><br/><br/>
      <img src="docs/screenshots/modules/diary.jpg" alt="Diary Page" width="82%" />
    </td>
  </tr>
</table>

---

### Quick Controls, Search & Popovers

<table>
  <tr>
    <td width="50%" align="center">
      <b>Global Search & Commands (<code>Ctrl K</code> / <code>⌘K</code>)</b><br/><br/>
      <img src="docs/screenshots/controls/command-palette.jpg" alt="Global Search and Commands" />
    </td>
    <td width="50%" align="center">
      <b>Quick Add Menu (<code>Q</code>)</b><br/><br/>
      <img src="docs/screenshots/controls/quick-add.jpg" alt="Quick Add Modal" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Notification Center (Quiet Hours & Snooze)</b><br/><br/>
      <img src="docs/screenshots/controls/notifications-popover.png" alt="Notification Center Popover" />
    </td>
    <td width="50%" align="center">
      <b>Ambient Sound Studio Popover</b><br/><br/>
      <img src="docs/screenshots/controls/ambient-sound-popover.png" alt="Ambient Sound Popover" />
    </td>
  </tr>
</table>

---

### 19 Living Themes Gallery

**Theme Studio & Ambient Sound Studio**
> Choose any of the 19 full-site themes and pair it with its default soundscape — or customize audio independently from 12 synthesized stereo ambient soundscapes.

<p align="center">
  <img src="docs/screenshots/themes/theme-studio.jpg" alt="MyDync Theme Studio with 19 themes and Ambient Sound Studio" width="86%" />
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <b>🏎️ Formula 1</b> — <sub>Carbon Asphalt & Racing Crimson</sub><br/><br/>
      <img src="docs/screenshots/themes/formula-1.jpg" alt="Formula 1 Theme" />
    </td>
    <td width="50%" align="center">
      <b>⚡ Marvel Hero</b> — <sub>Stark Crimson & Arc Cyan</sub><br/><br/>
      <img src="docs/screenshots/themes/marvel-hero.jpg" alt="Marvel Hero Theme" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>🦇 DC Gotham</b> — <sub>Rainy Noir & Signal Gold</sub><br/><br/>
      <img src="docs/screenshots/themes/dc-gotham.jpg" alt="DC Gotham Theme" />
    </td>
    <td width="50%" align="center">
      <b>🌸 Sakura</b> — <sub>Twilight Plum & Rose Quartz</sub><br/><br/>
      <img src="docs/screenshots/themes/sakura.jpg" alt="Sakura Theme" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>🐱 Velvet Cats</b> — <sub>Cozy Dusk & Ginger Peach</sub><br/><br/>
      <img src="docs/screenshots/themes/velvet-cats.jpg" alt="Velvet Cats Theme" />
    </td>
    <td width="50%" align="center">
      <b>🐶 Golden Paws</b> — <sub>Warm Biscuit & Sunny Amber</sub><br/><br/>
      <img src="docs/screenshots/themes/golden-paws.jpg" alt="Golden Paws Theme" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>🐼 Bamboo Panda</b> — <sub>Ink Charcoal & Fresh Bamboo</sub><br/><br/>
      <img src="docs/screenshots/themes/bamboo-panda.jpg" alt="Bamboo Panda Theme" />
    </td>
    <td width="50%" align="center">
      <b>🌷 Wildflowers</b> — <sub>Blush Cream & Meadow Blooms</sub><br/><br/>
      <img src="docs/screenshots/themes/wildflowers.jpg" alt="Wildflowers Theme" />
    </td>
  </tr>
</table>

---

<details>
<summary><b>⚙️ Settings Suite Screenshots (Click to expand all 7 tabs)</b></summary>
<br/>

<table>
  <tr>
    <td width="50%" align="center">
      <b>General & Dashboard Cards</b><br/><br/>
      <img src="docs/screenshots/settings/settings-general.jpg" alt="Settings General" />
    </td>
    <td width="50%" align="center">
      <b>Goals & Focus Timer Defaults</b><br/><br/>
      <img src="docs/screenshots/settings/settings-goals.jpg" alt="Settings Goals and Timer" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Custom Finance Categories & Subjects</b><br/><br/>
      <img src="docs/screenshots/settings/settings-categories.jpg" alt="Settings Categories" />
    </td>
    <td width="50%" align="center">
      <b>Calendar Integration & Live .ics Feed</b><br/><br/>
      <img src="docs/screenshots/settings/settings-calendar.jpg" alt="Settings Calendar" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Notifications & Quiet Hours</b><br/><br/>
      <img src="docs/screenshots/settings/settings-notifications.jpg" alt="Settings Notifications" />
    </td>
    <td width="50%" align="center">
      <b>Security (PIN Lock)</b><br/><br/>
      <img src="docs/screenshots/settings/settings-security.jpg" alt="Settings Security" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <b>Data, Sync Status & Backup</b><br/><br/>
      <img src="docs/screenshots/settings/settings-data.jpg" alt="Settings Data and Backup" width="76%" />
    </td>
  </tr>
</table>

</details>

---

## ✨ Features

### Dashboard (`/`)
- **Living Time-Reactive Header** with dynamic greeting (`Good night / morning / afternoon / evening`), live clock & date, theme pill, and animated mascot character.
- **Smart Daily Briefing / Evening Wind-Down** card (dismissible per day): shows yesterday's habit %, overdue tasks, and top priorities during the day, then switches to a wind-down checklist at night.
- **Concentric Life Balance Rings** across Habits, Hydration, Sleep, Focus, and Tasks with hover/tap pillar inspection.
- **Today's Agenda** with quick task completion and direct links to **Schedule**, **Calendar**, **Tasks**, and **Diary**.
- **Today's Habits** tiles with animated `All / To do / Done` filter pills.
- **Hydration Card** with a real **0%–100% animated liquid fill** and `+250 ml` quick button.
- **Sleep & Mood Cards** with custom duotone SVG mood faces and segmented energy bars.
- **Compact Study & Focus + Money Snapshot** paired with the **Box / Calm Breathing** orb (`4-4-4-4` and `4-7-8`).
- **Custom Dashboard Card Visibility** — toggle any card on/off in **Settings → General → Dashboard cards**.

### Daily Scheduler (`/schedule` & `Tasks & Focus → Schedule`)
- Interactive **hourly timeline** (`5:00 AM` → `11:00 PM`) with a **live current-time indicator line**.
- **Full drag-and-drop & resize:**
  - Drag **unscheduled tasks** straight onto any hour row.
  - Drag **scheduled tasks** vertically to reschedule `due_at` in **15-minute steps**.
  - Drag **time blocks** vertically to move them or grab their **bottom handle** to resize duration.
- **Categories** (`Deep Focus`, `Work`, `Study`, `Fitness`, `Personal`, `Break`) and recurring templates (`Just this day`, `Every day`, `Weekdays`).
- **Auto-plan**, **Copy yesterday**, **1-tap Focus launch**, and smart mobile start-hour collapsing.
- Dedicated **Timeline / Unscheduled** tab switcher on mobile and tablet for zero-overflow ergonomics.

### Tasks & Focus (`/tasks`)
- Responsive single-line segmented tabs: **`Tasks | Schedule | Calendar | Focus | Stats`**.
- **Natural-language quick add** (e.g., `"Submit report tomorrow 5pm !high"`).
- **Recurring tasks** (`Daily`, `Weekdays`, `Weekly`, `Monthly`) auto-spawning the next occurrence on completion (with reset subtasks).
- **Subtasks checklist**, drag-and-drop sorting, subject tags, snooze-to-tomorrow, `.ics` export, and **total focus minutes logged** badge per task.
- **Pomodoro & Stopwatch Focus Timer** with radial progress ring, cycle tracking, completion chimes, and live browser tab countdown.
- **Study Stats** breakdown charts powered by Recharts.

### Habits (`/habits` & `/habits/:id`)
- Routine grouping (**Morning / Afternoon / Evening / Anytime**) with drag-and-drop reordering.
- Build & Quit habit types with **Daily, Weekdays, Times/Week, or Interval** schedules.
- **List view & 7-Day Weekly Grid Matrix** toggle for fast bulk check-offs and backfilling.
- **Streak protection** with Freeze balance, consistency threshold, and detailed per-habit history.

### Finance (`/finance`)
- **Multi-currency support** (`INR ₹`, `USD $`, `EUR €`, `GBP £`, `AED`, `SGD`, `CAD`, `AUD`, `NZD`, `CHF`, `JPY`, etc.) auto-detected by locale.
- **Custom expense & savings categories** in Settings with one-click **duplicate cleanup**.
- **Monthly budgets & per-category limits** with **80% / 100% alerts** and safe-to-spend/day calculation.
- **Income & Monthly Cash Flow** (`Income`, `Expenses`, `Saved`, `Net flow`, `Net rate %`) + Recharts bar comparison chart.
- **Likely recurring bills & subscriptions** detector estimating monthly repeating spend.
- **Savings goals** with deadlines, quick deposit actions, and **CSV export**.

### Wellness (`/wellness`)
- Interactive **Hydration gauge** with `+150 ml / +250 ml / +500 ml` and custom ml controls.
- **Sleep log modal** (bedtime/wake timestamps with midnight rollover handling + quality rating + chart).
- **Mood & Energy check-ins** with tags, notes, and dated check-in history.

### Diary (`/diary` & `/diary/:date`)
- Distraction-free **TipTap rich-text editor** with sticky formatting toolbar, Focus Mode, word count, mood selector, tags, and Print/PDF support.
- **Daily YouTube Vlog embed** — attach a YouTube video or Short link to any day's entry.
- **1-tap Reflection Templates**: *Gratitude*, *Wins & Lessons*, *Evening Reset*, and *Stoic Check-in*.
- **Interactive calendar** highlighting journaled days and vlog entries, plus journaling streak tracker.

### Calendar (`/calendar`)
- Unified monthly & agenda view combining tasks, habits, and diary entries.
- Full **`.ics` export** and **private revocable calendar subscription feed** (`ics-feed` Supabase Edge Function) for Google Calendar, Apple Calendar, and Outlook.

### Insights & Weekly Review (`/insights`)
- **Life Score Breakdown** with automatic weight rescaling when categories aren't logged.
- **Actionable Highlights** (sleep vs. habit completion delta, peak focus hour window, top spending category this month).
- **Plain-language correlation insights** (once 14+ logged days exist).
- **Guided 4-Step Weekly Review** (wins → carry over overdue tasks → blockers → top 3 priorities) saved to Diary tagged `weekly-review`.
- **Shareable Weekly Report Card PNG** generated client-side on HTML5 `<canvas>`, matched to your active theme palette.

### Achievements (`/achievements`)
- XP progression, levels, unlockable badges, and a **Next badge** spotlight showing progress toward your closest achievement.

### Notifications & Quiet Hours
- **Offline-first Header Notification Center** (unread badge, `All / Unread` filters, **Snooze 1h**, **Mark all read**, **Clear all**, click-to-open routes).
- **Smart Background Scheduler** evaluating overdue/due-soon tasks, remaining habits, spaced hydration nudges, daily mood check-in, budget warnings (`80%` / `100%`), and Sunday weekly reviews.
- **Service Worker notification support** (`registration.showNotification`) for reliable PWA alerts on mobile & desktop.
- **4 alert sound styles**: `Soft Chime`, `Warm Bell`, `Double Pulse`, and `Silent` with preview.
- **Consistent Read → Edit → Save / Cancel** UX across General, Goals & Timer, and Notifications settings.

### Privacy, Security & Data Ownership
- **Guest Mode** (`Continue as Guest`) with automatic **Guest → Account data migration** on sign-in.
- **PIN Lock** (4–6 digit, stored locally as SHA-256 hash) gating **Diary** and **Finance**.
- **Full JSON Backup & Import Preview Modal** showing row counts per table before restoring, plus a **30-day backup reminder**.
- **Complete local wipe on Sign Out** and one-click **Delete Account** support.

---

## 🎨 19 Living Themes & Animated Mascots

Every theme transforms **colors, surfaces, typography, parallax header scenes, animated vector mascots, dynamic logo colors, and default ambient soundscape** across every page:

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
Built with **Web Audio API**, true **stereo noise buffers**, **2.8s convolution reverb**, and a **safety dynamics compressor** — 100% offline with zero external audio downloads:

> `Felt Piano` · `Lo-fi Chill` · `Soft Rain` · `Ocean Waves` · `Rain & Thunder` · `Forest Stream` · `Pine Breeze` · `Cozy Fireplace` · `Rain on Window` · `Temple Chimes` · `Deep Focus Noise` · `Singing Bowl` · `Silent`

Control audio from the **Header Sound Popover** or **Settings → Themes**. To use recorded `.mp3`/`.ogg` loops later, place them in `public/audio/` and register them inside `AmbientAudioEngine.AUDIO_FILE_URLS` in `src/lib/ambientAudio.ts`.

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl K` / `⌘K` | Open Global Search & Command Palette |
| `/` | Open Global Search |
| `Q` | Open Quick Add modal |
| `Space` | Start / pause Focus timer (when on `/tasks`) |
| `Esc` | Close active modal or popover |

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8 (Rolldown code-splitting), Tailwind CSS v4
- **UI & Motion:** Radix UI primitives, Framer Motion, Lucide React, `@dnd-kit`
- **Charts & Editor:** Recharts, TipTap rich-text editor
- **State & Local DB:** Zustand (persisted stores), Dexie (IndexedDB offline-first DB), TanStack Query
- **Backend & Sync:** Supabase (Auth, Postgres with RLS, Edge Functions), custom outbox + Last-Write-Wins sync engine
- **PWA:** `vite-plugin-pwa` (Workbox SW, install/update prompts, app icon shortcuts)
- **Testing:** Vitest, Testing Library, Playwright, Axe

---

## 🚀 Getting Started

### 1. Clone & install
```bash
git clone https://github.com/durgachand2503/MyDync.git
cd MyDync
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and add your **public Supabase client keys** (never commit `.env` or put service-role secrets here):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-anon-or-publishable-key>
```

> **Tip:** MyDync also works completely offline without Supabase configured via **Continue as Guest**.

### 3. Apply Supabase SQL migrations *(for cloud sync)*
Run the SQL files in `supabase/migrations/` inside your Supabase **SQL Editor** in order:
1. `20261226000001_initial_schema.sql`
2. `20261226000002_sync_hardening.sql`
3. `20261227000001_planner_tables.sql` *(optional planner tables)*

Enable **Email/Password** and/or **Google OAuth** under **Supabase → Authentication → Providers**, and add your local/deployed URLs (`http://localhost:5173/auth/callback`, `https://<your-domain>/auth/callback`) to **Redirect URLs**.

### 4. Run locally
```bash
npm run dev
```

### 5. Available Scripts
| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run TypeScript type check |
| `npm run test` | Run Vitest unit tests |
| `npm run build` | Type-check, build production bundle & generate PWA service worker |
| `npm run preview` | Preview the production build locally |

---

## 📁 Project Structure

```text
docs/
└── screenshots/
    ├── modules/      # Dashboard, Tasks & Focus, Habits, Finance, Wellness, Diary
    ├── controls/     # Notification Center, Ambient Sound, Quick Add, Command Palette
    ├── themes/       # Theme Studio & 8 living theme showcases
    └── settings/     # All 7 Settings tab previews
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
```

---

## ☁️ Deployment (Vercel)

1. Push the repository to GitHub and import it in **Vercel**.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in **Project Settings → Environment Variables**.
3. `vercel.json` is pre-configured for SPA routing. Add your production URL to **Supabase → Authentication → URL Configuration → Redirect URLs**.
4. Disable **Vercel Authentication / Deployment Protection** if you want friends to access your public link without a Vercel login.

---

## 🔮 Optional Future Extensions (External Keys / SDKs)
- **Recorded `.mp3` ambient loops** — drop files into `public/audio/` and register them in `AmbientAudioEngine.AUDIO_FILE_URLS`.
- **Two-way Google Calendar OAuth** — configure Google OAuth secrets for `calendar-connect` / `calendar-sync` Edge Functions.
- **Closed-app Web Push alerts** — configure VAPID keys for the `send-push` Edge Function.
- **Native Android APK / iOS app** — wrap `dist/` with Capacitor + Android Studio / Xcode.

---

## 👨‍💻 Developer

**Gorantla Durga Chand**
- GitHub: [@durgachand2503](https://github.com/durgachand2503)
- Repository: [github.com/durgachand2503/MyDync](https://github.com/durgachand2503/MyDync)

---

<div align="center">

Built with care for calm, private daily momentum — **MyDync (My Daily Sync)**.

</div>
