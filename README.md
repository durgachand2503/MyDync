<div align="center">

<img src="public/icons/pwa-192.png" alt="MyDync app icon" width="92" height="92" />

# MyDync — **My Daily Sync**

**A fast, offline-first personal life tracker that unifies your habits, daily schedule, tasks, focus, calendar, finance, wellness, and journal — on Web, PWA, and Android.**

[![Version](https://img.shields.io/badge/Version-2.0-4F46E5?style=flat-square)](https://github.com/durgachand2503/Life_Tracker)
[![CI](https://github.com/durgachand2503/Life_Tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/durgachand2503/Life_Tracker/actions/workflows/ci.yml)
[![Build Android APK](https://github.com/durgachand2503/Life_Tracker/actions/workflows/build-android-apk.yml/badge.svg)](https://github.com/durgachand2503/Life_Tracker/actions/workflows/build-android-apk.yml)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Capacitor Android](https://img.shields.io/badge/Capacitor-Android_APK-119EFF?style=flat-square&logo=capacitor&logoColor=white)](https://capacitorjs.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_Sync-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Vitest](https://img.shields.io/badge/Vitest-56_passing-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev)

**Designed & Developed by [Gorantla Durga Chand](https://github.com/durgachand2503)**

[What's New in v2.0](#-whats-new-in-v20) · [Screenshots](#-screenshots) · [Features](#-features) · [18 Living Themes](#-18-living-themes--animated-mascots) · [Android APK](#-android-apk--native-features) · [Getting Started](#-getting-started) · [Architecture](#-project-structure)

</div>

---

## About **MyDync**

**MyDync** stands for **My Daily Sync** — a privacy-first, offline-first Progressive Web App (PWA) and native **Android APK** engineered to keep every pillar of your day in sync across **phone, tablet, laptop, and desktop**.

- **Instant Local-First Writes:** Every tap writes straight to **IndexedDB (Dexie)** and updates the UI immediately; XP, streaks, and cloud sync run in the background without blocking you.
- **Reliable Cross-Device Sync:** Sign in with **Google** or **Email** to sync across devices via **Supabase** with a persistent retry queue, jittered exponential backoff, batched concurrent pulls, and clear **Synced / Syncing / Offline / Not synced** status with one-tap retry.
- **Zero-Friction Guest Mode:** Start instantly with **Continue as Guest** — and when you sign in later, your local guest records migrate seamlessly into your cloud account.
- **18 Full-Site Living Themes:** Every theme transforms the entire interface — palette, surfaces, typography, layered parallax hero scene, interactive animated mascot, in-app **MyDync** logo, and matched offline Web Audio soundscape — while keeping the **original app icon** untouched on your home screen and browser tab.

---

## ✨ What's New in v2.0

| Highlight | Summary |
| --- | --- |
| **Performance & Reliability Engine** | Non-blocking background XP/streak updates, submit double-tap guards, Dexie v2 compound indexes, lazy-split character packs, `IntersectionObserver` theme previews, Web Worker backup parsing, and TanStack Virtual list support. |
| **Reliable Sync & Safety** | Persistent outbox queue with exponential backoff, never deletes unsynced local rows, batched concurrent pulls (`4×`), throttled soft-delete pruning, header **Sync Status** popover with **Retry**, and unsynced-data warning before Sign Out. |
| **OnePlus-Style Settings Suite** | Grouped rounded cards with search bar, compact profile card (level ring + sync status), 4 clear groups, dedicated **Sounds** sub-page (`/settings/sounds`), desktop split view, mobile slide-in/out transitions with scroll restore, and full-bleed edge-to-edge highlights. |
| **18 Redesigned Living Themes** | Every theme ships a layered animated scene, interactive mascot (idle, tap, celebrate, sleepy at night), high-contrast light & dark tokens, and redesigned mini Home-screen preview cards. Removed legacy Supercars theme (safely migrating users to **Formula 1**) and introduced original **Vanguard** and **Nocturne** hero themes. |
| **Original App Icon Outside App** | Theme colors apply strictly to the in-app `MyDyncLogo`; your Android launcher icon and browser favicon always stay the crisp original MyDync icon. |
| **Calendar v2, Holidays & Birthdays** | Month / Week / Agenda views, two-way Google Calendar sync, cached India & Andhra Pradesh public holidays (configurable region), dismissible daily greetings, Birthday Reminders (Feb 29 + year rollover + optional Google Contacts import), and closed-app Web Push. |
| **On-Device SMS Detection (Opt-In)** | Android bank/card/UPI transaction parser runs strictly in RAM (never uploads or logs raw SMS), filters OTPs/failed alerts, suggests **Add / Edit / Ignore**, and supports Share/Paste/Shortcuts on iOS. |
| **Quality & Observability** | Zod validation for forms/backups, React `ErrorBoundary` recovery UI, opt-in PII-scrubbed Sentry crash reporting (`VITE_SENTRY_DSN`), **56 Vitest unit tests**, **Playwright E2E tests**, **Supabase RLS SQL tests**, and full **GitHub Actions CI + APK builds**. |

---

## 📸 Screenshots

### Dashboard — *Solstice Theme (Desktop)*
> Living time-reactive parallax banner, animated mascot, live clock & greeting, concentric Life Balance Rings, Today's Agenda, Habits strip, liquid Hydration card, Sleep, Mood, compact Study & Focus, Money Snapshot, and Box Breathing orb.

![MyDync Dashboard - Solstice Theme](docs/screenshots/modules/dashboard-solstice.jpg)

### Mobile Experience — *Deep Space Theme (OnePlus-style Layout)*
> Instant-boot Home screen with one-row stats, floating centered `+` button, bottom navigation bar, and grouped Settings list.

<table>
  <tr>
    <td width="50%" align="center">
      <b>Mobile Home — Deep Space</b><br/><br/>
      <img src="docs/screenshots/modules/dashboard-mobile.jpg" alt="MyDync Mobile Home in Deep Space Theme" width="300" />
    </td>
    <td width="50%" align="center">
      <b>Mobile Settings — Grouped List</b><br/><br/>
      <img src="docs/screenshots/settings/settings-mobile.jpg" alt="MyDync Mobile Settings Grouped List" width="300" />
    </td>
  </tr>
</table>

---

### Core Modules

<table>
  <tr>
    <td width="50%" align="center">
      <b>Tasks & Focus</b><br/>
      <sub>Natural-language capture, due times, Pomodoro Timer & Stats</sub><br/><br/>
      <img src="docs/screenshots/modules/tasks-focus.jpg" alt="Tasks and Focus" />
    </td>
    <td width="50%" align="center">
      <b>Daily Scheduler</b><br/>
      <sub>Drag-and-drop timeline, live current-time line, auto-plan & resize</sub><br/><br/>
      <img src="docs/screenshots/modules/schedule.jpg" alt="Daily Scheduler" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Habits</b><br/>
      <sub>Routines, 7-day dot strip, Week Grid toggle, streaks & freezes</sub><br/><br/>
      <img src="docs/screenshots/modules/habits.jpg" alt="Habits Page" />
    </td>
    <td width="50%" align="center">
      <b>Finance & SMS Detection</b><br/>
      <sub>Budgets, category donut, savings ratio, recurring bills & on-device SMS parser</sub><br/><br/>
      <img src="docs/screenshots/modules/finance.jpg" alt="Finance Page" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Wellness</b><br/>
      <sub>Liquid hydration gauge, sleep log chart & mood/energy check-ins</sub><br/><br/>
      <img src="docs/screenshots/modules/wellness.jpg" alt="Wellness Page" />
    </td>
    <td width="50%" align="center">
      <b>Calendar v2, Holidays & Birthdays</b><br/>
      <sub>Month/Week/Agenda, India/AP holidays, birthdays & two-way Google Sync</sub><br/><br/>
      <img src="docs/screenshots/modules/calendar.jpg" alt="Calendar v2 Page" />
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

### 18 Living Themes Gallery

**Theme Studio & Ambient Sound Studio**
> Choose any of the 18 full-site themes with **live Apply / Cancel previewing**, pinned active theme, and independent ambient sound overrides.

<p align="center">
  <img src="docs/screenshots/themes/theme-studio.jpg" alt="MyDync Theme Studio and Ambient Sound Studio" width="86%" />
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <b>Deep Space</b> — <sub>Cosmic Void & Nebula</sub><br/><br/>
      <img src="docs/screenshots/themes/deep-space.jpg" alt="Deep Space Theme" />
    </td>
    <td width="50%" align="center">
      <b>Formula 1</b> — <sub>Carbon Asphalt & Crimson</sub><br/><br/>
      <img src="docs/screenshots/themes/formula-1.jpg" alt="Formula 1 Theme" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Vanguard</b> — <sub>Crimson Armor & Cobalt</sub><br/><br/>
      <img src="docs/screenshots/themes/vanguard.jpg" alt="Vanguard Theme" />
    </td>
    <td width="50%" align="center">
      <b>Nocturne</b> — <sub>Midnight Noir & Gold</sub><br/><br/>
      <img src="docs/screenshots/themes/nocturne.jpg" alt="Nocturne Theme" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Sakura</b> — <sub>Twilight Plum & Quartz</sub><br/><br/>
      <img src="docs/screenshots/themes/sakura.jpg" alt="Sakura Theme" />
    </td>
    <td width="50%" align="center">
      <b>Velvet Cats</b> — <sub>Cozy Dusk & Peach</sub><br/><br/>
      <img src="docs/screenshots/themes/velvet-cats.jpg" alt="Velvet Cats Theme" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Golden Paws</b> — <sub>Warm Biscuit & Amber</sub><br/><br/>
      <img src="docs/screenshots/themes/golden-paws.jpg" alt="Golden Paws Theme" />
    </td>
    <td width="50%" align="center">
      <b>Bamboo Panda</b> — <sub>Rice Paper & Bamboo</sub><br/><br/>
      <img src="docs/screenshots/themes/bamboo-panda.jpg" alt="Bamboo Panda Theme" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <b>Wildflowers</b> — <sub>Blush Cream & Peony</sub><br/><br/>
      <img src="docs/screenshots/themes/wildflowers.jpg" alt="Wildflowers Theme" width="60%" />
    </td>
  </tr>
</table>

---

<details>
<summary><b>⚙️ Settings Suite Screenshots (Click to expand all captured sub-pages)</b></summary>
<br/>

<table>
  <tr>
    <td width="50%" align="center">
      <b>General & Dashboard Cards</b><br/><br/>
      <img src="docs/screenshots/settings/settings-general.jpg" alt="Settings General" />
    </td>
    <td width="50%" align="center">
      <b>Ambient Sound Studio (<code>/settings/sounds</code>)</b><br/><br/>
      <img src="docs/screenshots/settings/settings-sounds.jpg" alt="Settings Sounds Studio" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Goals & Focus Timer Defaults</b><br/><br/>
      <img src="docs/screenshots/settings/settings-goals.jpg" alt="Settings Goals and Timer" />
    </td>
    <td width="50%" align="center">
      <b>Custom Finance Categories & Subjects</b><br/><br/>
      <img src="docs/screenshots/settings/settings-categories.jpg" alt="Settings Categories" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Calendar Integration & Live .ics Feed</b><br/><br/>
      <img src="docs/screenshots/settings/settings-calendar.jpg" alt="Settings Calendar" />
    </td>
    <td width="50%" align="center">
      <b>Notifications & Quiet Hours</b><br/><br/>
      <img src="docs/screenshots/settings/settings-notifications.jpg" alt="Settings Notifications" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Security (PIN Lock)</b><br/><br/>
      <img src="docs/screenshots/settings/settings-security.jpg" alt="Settings Security" />
    </td>
    <td width="50%" align="center">
      <b>Data, Sync Status & Backup</b><br/><br/>
      <img src="docs/screenshots/settings/settings-data.jpg" alt="Settings Data and Backup" />
    </td>
  </tr>
</table>

</details>

---

## 🧩 Features

### Dashboard (`/`)
- **Living Time-Reactive Banner** with dynamic greeting, live AM/PM clock, date, layered theme scene, and interactive animated mascot.
- **Smart Daily Briefing / Evening Wind-Down** card (dismissible per day), plus **Holiday & Birthday greetings** personalized with your name.
- **Concentric Life Balance Rings** across Habits, Hydration, Sleep, Focus, and Tasks with tap/hover pillar inspection.
- **Today's Agenda**, **Upcoming Birthdays**, **Today's Habits** strip, **0%–100% Liquid Hydration** card, **Sleep & Mood** cards, **Study & Focus**, **Money Snapshot**, and **Box / Calm Breathing** orb (`4-4-4-4` and `4-7-8`).
- **One-Row Stats & Instant Skeleton Boot** so cached data appears right away without blocking loaders.

### Daily Scheduler (`/schedule`)
- Interactive hourly timeline (`5:00 AM` → `11:00 PM`) with a **live current-time indicator** and mobile-friendly `AM / PM` formatting.
- **Drag-and-drop & resize:** drag unscheduled tasks onto any hour, shift scheduled tasks in **15-minute increments**, and move or resize time blocks by their bottom handle.
- Categories (`Deep Focus`, `Work`, `Study`, `Fitness`, `Personal`, `Break`), recurring templates (`Just this day`, `Every day`, `Weekdays`), **Auto-plan**, **Copy yesterday**, and **1-tap Focus launch**.

### Tasks & Focus (`/tasks`)
- Single-line segmented tabs: **`Tasks | Schedule | Calendar | Focus | Stats`**.
- **Natural-language quick add** (e.g., `"Submit report tomorrow 5pm !high"`), explicit **due time** picker, subtasks, drag-and-drop sorting, subject tags, snooze-to-tomorrow, and recurring tasks (`Daily`, `Weekdays`, `Weekly`, `Monthly`).
- **Pomodoro & Stopwatch Focus Timer** with radial progress ring, completion chimes, tab countdown, total focus-minutes badges, and **Android Live Alerts** support (e.g., OnePlus phones).
- **Study Stats** charts powered by Recharts.

### Habits (`/habits` & `/habits/:id`)
- Routine grouping (**Morning / Afternoon / Evening / Anytime**) with drag-and-drop reordering.
- Build & Quit habit types (**Daily, Weekdays, Times/Week, or Interval**), **List & 7-Day Week Grid Matrix** toggle, streak Freeze protection, and per-habit history.

### Finance & On-Device SMS Detection (`/finance`)
- **Multi-currency** (`INR ₹`, `USD $`, `EUR €`, `GBP £`, `AED`, `SGD`, `CAD`, `AUD`, `NZD`, `CHF`, `JPY`, etc.).
- **Monthly budgets & category limits** with `80% / 100%` alerts, safe-to-spend/day, custom categories, and **duplicate cleanup**.
- **Income & Monthly Cash Flow** (`Income`, `Expenses`, `Saved`, `Net flow`, `Net rate %`), **recurring bill frequencies** (`Weekly`, `Monthly`, `Yearly`), likely subscription detector, savings goals, and CSV export.
- **On-Device SMS Transaction Detection (Opt-In):** on Android, parses bank/card/UPI SMS strictly in memory (never uploads or logs message text), ignores OTPs & failed alerts, deduplicates references, and presents **Add / Edit / Ignore** suggestions. On iPhone, supports **Share / Paste / Shortcuts** automation. See [docs/release/play-sms-and-ios.md](docs/release/play-sms-and-ios.md).

### Wellness (`/wellness`)
- Interactive **Hydration gauge** (`+150 ml`, `+250 ml`, `+500 ml`, or custom ml).
- **Sleep log modal** (bedtime/wake timestamps with midnight rollover, quality rating, sleep-schedule nudge banner, and history chart).
- **Mood & Energy check-ins** with tags, notes, and dated log history.

### Diary & Daily YouTube Vlogs (`/diary` & `/diary/:date`)
- Distraction-free **TipTap rich-text editor** with sticky toolbar, Focus Mode, word count, tags, mood selector, and Print/PDF export.
- **Daily YouTube Vlog embed** — attach any YouTube video or Short link to a day's entry.
- **1-tap Reflection Templates**: *Gratitude*, *Wins & Lessons*, *Evening Reset*, and *Stoic Check-in*.
- Interactive calendar highlighting journaled days and vlog entries, plus journaling streak tracking.

### Calendar v2, Public Holidays & Birthdays (`/calendar`)
- **Month, Week, and Agenda** views with a **Today** button, swipe/arrow navigation, filters (`Events`, `Tasks`, `Habits`, `Birthdays`, `Holidays`), tap-to-inspect/add, and drag-and-drop rescheduling.
- **Two-way Google Calendar sync** without duplicates plus a private revocable **`.ics` feed** (`ics-feed` Edge Function).
- **Public Holidays & Greetings:** defaults to **India** with **Andhra Pradesh (`IN-AP`)** holidays (configurable region), fetched and cached from a maintained source via `public-holidays` Edge Function, with dismissible Home greetings.
- **Birthday Reminders:** add/edit/delete birthdays (name, date, optional year, note) with confirmation dialogs, optional **Google Contacts import**, configurable `7 days before / 1 day before / on the day` reminders, **Upcoming Birthdays** Home card, **29 February** & year-rollover handling, and **date-only** storage respecting your timezone.

### Insights, Weekly Review & Achievements (`/insights`, `/achievements`)
- **Life Score Breakdown** with automatic weight rescaling, actionable highlights, and plain-language correlation insights (`14+` logged days).
- **Guided 4-Step Weekly Review** saved to Diary, plus a client-side **Shareable Weekly Report Card PNG** styled to your active theme.
- **XP progression, levels, unlockable badges**, and a **Next badge** spotlight.

### OnePlus-Style Settings (`/settings/*`)
- **Grouped rounded list** with live search, compact profile card (level ring, name, email, level, sync status), and 4 clear sections:
  1. **General**, **Themes**, **Sounds**
  2. **Goals & Timer**, **Categories**, **Calendar**, **Notifications**
  3. **Security**, **Data & Backup**
  4. **About & Legal**, **Sign out**
- **Desktop split view** (list left, sub-page right) and **mobile slide-in/out** pages with back arrow, Android back-button integration, and preserved scroll position.
- Dedicated **Sounds** page (`/settings/sounds`) with soundscape picker, preview, volume, mute persistence, and alert styles.

### Privacy, Security & Data Ownership
- **Guest Mode** with automatic **Guest → Account migration** on sign-in.
- **PIN Lock** (4–6 digit, SHA-256 hash) gating **Diary** and **Finance**.
- **Delete Confirmations** before removing tasks, transactions, birthdays, habits, or other items.
- **Web Worker JSON Backup & Zod-Validated Import Preview** showing row counts per table before restoring, plus a 30-day backup reminder.
- **Unsynced-Data Sign-Out Warning** before clearing local data, **Complete Account Deletion** (`delete-account` Edge Function), and **Row Level Security (RLS)** on every Supabase table (verified in `supabase/tests/rls.sql`).
- **Crash Reporting (Optional & Scrubbed):** `@sentry/react` activates only when `VITE_SENTRY_DSN` is set, scrubbing diary text, money amounts, SMS content, emails, tokens, PINs, and cookies. See Privacy Policy inside `/privacy`.

---

## 🎨 18 Living Themes & Animated Mascots

Every theme transforms **colors, surfaces, fonts, radius, shadows, parallax scenery, animated mascot, in-app `MyDyncLogo`, and matched offline Web Audio soundscape** across every screen, modal, sheet, chart, and overlay.

> **Mascot behavior:** Each character **idles**, **reacts to taps**, **celebrates completed habits & tasks**, **gets sleepy at night**, pauses off-screen, and respects `prefers-reduced-motion`.

| Category | Theme | Mode | Mascot | Tagline | Default Soundscape |
| --- | --- | :---: | --- | --- | --- |
| **Aesthetic** | Sanctuary | Light | Forest Deer | Living Editorial & Paper | Forest Stream & Birds |
| **Aesthetic** | Solstice | Light | Sea Turtle | Coastal Ceramic & Glass | Gentle Waves |
| **Aesthetic** | Nordic | Light | Arctic Fox | Alpine Frost & Pine | Fireplace & Wind |
| **Aesthetic** | Observatory | Dark | Observatory Owl | OLED Night Telemetry | Low Focus Drone |
| **Aesthetic** | Atelier | Dark | Clockwork Bird | Swiss Bento & Brass | Studio Window Rain |
| **Aesthetic** | Sakura | Dark | Origami Crane | Twilight Plum & Quartz | Garden Breeze & Chimes |
| **Machines** | Formula 1 | Dark | Race Car & Driver | Carbon Asphalt & Crimson | Fast Synthwave |
| **Machines** | Moto & Bikes | Dark | Canyon Rider | Titanium Slate & Volt | Open-Road Wind & Beat |
| **Nature** | Wildflowers | Light | Meadow Butterfly | Blush Cream & Peony | Meadow Birds & Bees |
| **Nature** | Botanical Garden | Light | Garden Bee | Lush Emerald & Sun | Rain on Leaves |
| **Animals** | Bamboo Panda | Light | Bamboo Panda | Rice Paper & Bamboo | Bamboo & Water Drips |
| **Animals** | Golden Paws | Light | Golden Puppy | Warm Biscuit & Amber | Warm Acoustic Guitar |
| **Animals** | Velvet Cats | Dark | Velvet Cat | Cozy Dusk & Peach | Purring & Felt Piano |
| **Animals** | Savanna Wild | Light | Lion Cub | Sandstone & Terracotta | Dusk Crickets |
| **Animals** | Sunny Farm | Light | Morning Rooster | Wheat Gold & Barn Red | Countryside Morning |
| **Space & Horizon** | Deep Space | Dark | Astronaut | Cosmic Void & Nebula | Slow Ambient Pad |
| **Space & Horizon** | Vanguard | Dark | Vanguard Hero | Crimson Armor & Cobalt | Calm Cinematic Pulse |
| **Space & Horizon** | Nocturne | Dark | Nocturne Sentinel | Midnight Noir & Gold | Rainy City & Thunder |

### Studio Offline Ambient Audio Engine
Built in [`src/features/themes/ambientAudio.ts`](src/features/themes/ambientAudio.ts) using the **Web Audio API** with **1.0-second equal-power crossfades**, loop-edge crossfaded stereo noise buffers (zero seam clicks), remembered volume/mute across theme switches, and automatic pause when backgrounded.

- **18 matched offline loops** + **Silent** (`off`).
- **Drop-in recorded loops:** place seamless CC0 `.ogg`/`.mp3` files in [`public/sounds/`](public/sounds/README.md) and register them in `AmbientAudioEngine.AUDIO_FILE_URLS`.

---

## 📱 Android APK & Native Features

MyDync packages the exact same web bundle with **Capacitor Android** and builds automatically via GitHub Actions:

- **Download Latest Debug APK:**
  1. Open the [**Build Android APK** workflow](https://github.com/durgachand2503/Life_Tracker/actions/workflows/build-android-apk.yml).
  2. Click the latest green run on `main`.
  3. Under **Artifacts**, download **`MyDync-v2.0-debug-apk`** and install `app-debug.apk` on your phone.
- **Native capabilities included:**
  - **System bars synced to active theme** (dark icons on light themes, light icons on dark themes).
  - **Original launcher icon** always preserved on `.MainActivity` (theme colors appear strictly inside the app).
  - **Android Home-Screen Widget** (`MyDyncWidgetProvider.java`) plus an opt-in **Jetpack Glance** widget template in `android/app/src/glance/java/com/mydync/app/widgets/MyDyncGlanceWidgets.kt`.
  - **Native Reminder Receiver** (`MyDyncReminderReceiver.java`) & **OnePlus Live Alerts** / ongoing notification support for active Focus sessions.
  - **Opt-In On-Device SMS Receiver** (`SmsTransactionReceiver.java`) for bank/card/UPI suggestions.
  - **Deep-link Google OAuth callback** returning straight into the APK instead of staying in the browser.

---

## ⚡ Performance & Reliability (v2.0 Benchmarks)

Measured against a production `dist/` build (headless Chrome desktop + `412×915` mobile with CDP **`4×` CPU slowdown** and Slow 4G on launch). Full baseline details are in [docs/architecture.md](docs/architecture.md).

| Metric | Baseline (v2 pre-opt) | v2.0 After Optimization |
| --- | ---: | ---: |
| Mobile `4×` CPU launch usable | `1,667 ms` (10 long tasks) | **`1,101 ms`** |
| `/settings/themes` long tasks (laptop) | `523 ms` | **`0 ms`** |
| `/settings/themes` long tasks (mobile `4×` CPU) | `641 ms` | **`0 ms`** |
| Lazy-split character packs | `273.7 kB` single chunk | Split (`charactersNature` `18.77 kB`, `charactersAction` `13.75 kB`) |
| Unit tests (`vitest run`) | — | **8/8 files · 56/56 passing** |
| E2E tests (`playwright test`) | — | **1/1 passing** (`8.1s`) |

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl K` / `⌘K` | Open Global Search & Command Palette |
| `/` | Open Global Search |
| `Q` | Open Quick Add modal |
| `Space` | Start / pause Focus timer (on `/tasks`) |
| `Esc` | Close active modal or popover |

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4
- **UI, Motion & Editing:** Radix UI, Framer Motion, Lucide React, `@dnd-kit`, Recharts, TipTap, `@tanstack/react-virtual`
- **State & Local DB:** Zustand, Dexie v4 (IndexedDB with compound indexes), TanStack Query, Web Worker backup parser
- **Backend & Sync:** Supabase (Auth, Postgres + RLS, 7 Edge Functions), custom persistent outbox + LWW sync engine
- **Mobile & PWA:** Capacitor 9 (Android), `vite-plugin-pwa` (Workbox SW + `sw-push.js` Web Push handler)
- **Validation, Telemetry & QA:** Zod, DOMPurify, `@sentry/react` (opt-in, PII-scrubbed), ESLint, Prettier, Vitest, Testing Library, Playwright, Axe, GitHub Actions

---

## 🚀 Getting Started

### 1. Clone & install
```bash
git clone https://github.com/durgachand2503/Life_Tracker.git
cd Life_Tracker
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and add your **public client keys** (never commit `.env` or put service-role secrets here):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-anon-or-publishable-key>

# Optional: closed-app Web Push alerts
VITE_VAPID_PUBLIC_KEY=<your-public-vapid-key>

# Optional: PII-scrubbed crash reporting
VITE_SENTRY_DSN=<your-sentry-dsn>
```

> **Tip:** MyDync also works completely offline without Supabase configured via **Continue as Guest**.

### 3. Apply Supabase SQL migrations *(for cloud sync)*
Run the SQL files in `supabase/migrations/` in order:
1. `20261226000001_initial_schema.sql`
2. `20261226000002_sync_hardening.sql`
3. `20261227000001_planner_tables.sql`
4. `20261231000001_holidays_birthdays_push.sql`
5. `20261231000002_security_hardening.sql`
6. `20261231000003_transactions_income_and_sync.sql`

Verify Row Level Security policies with [`supabase/tests/rls.sql`](supabase/tests/rls.sql). Enable **Email/Password** and/or **Google OAuth** in **Supabase → Authentication → Providers**, and add your redirect URLs (`http://localhost:5173/auth/callback`, `https://<your-domain>/auth/callback`, and the Android deep link).

### 4. Run locally
```bash
npm run dev
```

### 5. Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run TypeScript type check (`tsc -b --noEmit`) |
| `npm run lint` | Run ESLint across `src/` (including feature-boundary rules) |
| `npm run format` / `npm run format:check` | Format or verify code style with Prettier |
| `npm run test` | Run Vitest unit tests (`vitest run`) |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run build` | Type-check, build production bundle & generate PWA service worker |
| `npm run preview` | Preview the production build locally |
| `npm run android:sync` | Build web app and sync into `android/` |
| `npm run android:open` | Open the project in Android Studio |
| `npm run android:apk` | Build `app-debug.apk` locally with Gradle |

---

## 📁 Project Structure

```text
.github/workflows/
├── ci.yml                # Lint, typecheck, unit tests & production build
└── build-android-apk.yml # Builds & uploads MyDync-v2.0-debug-apk artifact
android/                  # Capacitor Android project
└── app/src/
    ├── main/java/com/mydync/app/
    │   ├── MainActivity.java, MyDyncWidgetProvider.java
    │   ├── reminders/    # Native reminder broadcast receiver
    │   └── sms/          # On-device opt-in SMS transaction receiver
    └── glance/java/      # Opt-in Jetpack Glance widget template
docs/
├── architecture.md       # System architecture & design notes
├── setup.md              # Local & Supabase setup guide
├── release.md            # Release checklist & notes
├── security-audit.md     # Security & compliance audit report
├── release/
│   └── play-sms-and-ios.md # Play SMS declaration & iOS Shortcuts guide
└── screenshots/          # Modules, controls, themes & settings captures
public/
├── icons/                # Original app icons & PWA manifest icons
├── sounds/               # Drop-in CC0 ambient sound loop folder
├── themes/               # Theme static assets
├── characters/           # Character static assets
├── og-preview.svg        # Social share preview image
└── sw-push.js            # Closed-app Web Push service worker handler
src/
├── app/                  # App.tsx, providers/ (Auth, Query, etc.), store/, useUserData
├── features/             # Self-contained modules (each exposes index.ts)
│   ├── auth/             # Login, signup, callback, privacy & legal pages
│   ├── home/             # Dashboard, briefing, balance rings, weekly review
│   ├── tasks/            # Tasks, Daily Scheduler, Focus timer & stats
│   ├── habits/           # Routines, streaks, 7-day grid, habit details
│   ├── finance/          # Budgets, cash flow, recurring bills, SMS detection
│   ├── wellness/         # Hydration, sleep, mood & energy check-ins
│   ├── diary/            # TipTap journal, templates & YouTube vlog embeds
│   ├── calendar/         # Month/Week/Agenda, holidays, greetings & birthdays
│   ├── themes/           # 18 themes, scenes, lazy characters, previews, audio
│   └── settings/         # OnePlus-style grouped settings & dedicated Sounds
├── components/
│   ├── layout/           # AppShell, CommandPalette, NotificationCenter, QuickAdd
│   └── ui/               # MyDyncLogo, ConfirmDialog, ErrorBoundary, VirtualList, charts
├── db/                   # Dexie v2 schema, non-blocking actions, seed & tests
├── hooks/                # Shared hooks (e.g. useSubmitGuard, scheduler)
├── lib/                  # Validation (Zod), telemetry (Sentry), backupParser, sanitize, utils
├── sync/                 # Persistent outbox, retry/backoff & LWW Supabase sync engine
├── styles/               # tokens.css, globals.css, themeWorlds.css
├── types/                # Domain TypeScript types
├── workers/              # backupParser.worker.ts (off-thread backup parsing)
└── main.tsx              # App entry point
supabase/
├── functions/
│   ├── _shared/          # Shared CORS & auth helpers
│   ├── calendar-connect/ # Google Calendar OAuth linking
│   ├── calendar-sync/    # Two-way Google Calendar synchronization
│   ├── delete-account/   # Secure account & data deletion
│   ├── google-contacts-birthdays/ # Optional birthday import
│   ├── ics-feed/         # Private revocable .ics subscription feed
│   ├── public-holidays/  # Cached India / regional holiday feed
│   └── send-push/        # Closed-app Web Push sender
├── migrations/           # 6 ordered Postgres schema, RLS & sync migrations
└── tests/rls.sql         # Row Level Security verification suite
tests/e2e/                # Playwright end-to-end tests
```

---

## ☁️ Deployment (Vercel)

1. Push the repository to GitHub and import it in **Vercel**.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (plus optional `VITE_VAPID_PUBLIC_KEY` and `VITE_SENTRY_DSN`) under **Project Settings → Environment Variables**.
3. `vercel.json` is pre-configured for SPA routing. Add your production URL to **Supabase → Authentication → URL Configuration → Redirect URLs**.
4. Disable **Vercel Authentication / Deployment Protection** if you want the live site publicly accessible without a Vercel login.

---

## 📚 Documentation

- [Architecture Overview](docs/architecture.md)
- [Setup Guide](docs/setup.md)
- [Release Guide](docs/release.md)
- [Security & Compliance Audit](docs/security-audit.md)
- [Play Store SMS Declaration & iOS Shortcuts](docs/release/play-sms-and-ios.md)
- [Custom CC0 Ambient Audio Loops](public/sounds/README.md)

---

## 👨‍💻 Developer

**Gorantla Durga Chand**
- GitHub: [@durgachand2503](https://github.com/durgachand2503)
- Repository: [github.com/durgachand2503/Life_Tracker](https://github.com/durgachand2503/Life_Tracker)

---

<div align="center">

Built with care for calm, fast, private daily momentum — **MyDync (My Daily Sync)**.

</div>
