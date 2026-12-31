# MyDync Local Setup

## Prerequisites
- Node.js 22+ and npm
- Optional: Supabase project (otherwise MyDync runs cleanly in Guest Mode offline)
- Optional: Android Studio + Android SDK (API 37) for local APK builds

## Quick Start
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (never commit `.env`).
3. Start development server:
   ```bash
   npm run dev
   ```
4. Verify quality gates:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```
5. Android build:
   ```bash
   npm run android:sync
   cd android && ./gradlew assembleDebug
   ```
   Requires `ANDROID_HOME` or `android/local.properties` pointing to your Android SDK.
