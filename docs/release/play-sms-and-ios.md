# MyDync — SMS Detection Play Declaration, iPhone Shortcuts & Widget Platform Guide

## 1. Google Play SMS & Call Log Permissions Declaration
Because MyDync declares `READ_SMS` and `RECEIVE_SMS` strictly for **optional, user-initiated financial expense/income detection**, Google Play requires submitting the **Permissions Declaration Form** before distributing via the Play Store.

- **Core functionality selected:** *Personal Finance / Account Management (Transactional SMS reading — on-device only)* — **Note:** Google Play frequently rejects `READ_SMS`/`RECEIVE_SMS` unless financial expense management is approved as core functionality or distributed via direct APK. **Recommended fallback for Play Store review:** use `NotificationListenerService` (reads bank/UPI push notifications without restricted SMS permissions) if Play Store rejects the SMS declaration.
- **Privacy guarantee text to paste into Play Console:**
  > "MyDync offers an optional, user-enabled transaction detection helper that parses bank, card, and UPI alert SMS messages strictly on the user's device. Raw SMS text is processed in memory only, is NEVER logged, stored, or uploaded to any server, and OTPs, verification codes, PIN alerts, promotional messages, and personal conversations are ignored immediately. Only extracted structured fields (amount, expense/income/refund type, merchant, date, and reference number) are queued for explicit user review (Add, Edit, or Ignore); no transaction is ever added automatically. Users can toggle the feature off at any time in Finance settings."

## 2. iPhone Setup (Share, Paste & Shortcuts Automation)
Apple does **not** allow third-party iOS apps to read incoming SMS messages automatically (`READ_SMS` / `RECEIVE_SMS` do not exist on iOS). MyDync supports **three privacy-safe iPhone workflows**:

1. **Paste in Finance:** Copy any bank/UPI alert SMS → open **Finance → Detected Transactions → Paste SMS** → tap **Detect**. Raw text is discarded immediately after extracting structured fields.
2. **iOS Shortcuts Automation (semi-automatic):**
   - Open **Shortcuts → Automation → + → Message**.
   - Choose *Message Contains* → add keywords like `debited`, `credited`, `UPI`, `spent`, `refund`.
   - Select **Run Immediately** (or *Ask Before Running*).
   - Add action: **Open URLs** → `https://<your-mydync-domain>/finance?sms=` + **Shortcut Input** (URL-encoded).
   - MyDync opens Finance, parses the message strictly on-device, shows **Add / Edit / Ignore**, and never saves the raw text.
3. **Share Sheet:** Share any message text to your Shortcuts action targeting the URL above.

## 3. Native Widgets Wiring
### Android (`android/app/src/glance/java/com/mydync/app/widgets/MyDyncGlanceWidgets.kt`)
- Covers all **10 widget types** (`Today`, `Habits`, `Tasks`, `Focus`, `Water`, `Finance`, `Calendar`, `Diary`, `Mood`, `Character/Streak`) with `SizeMode.Responsive` (Small / Medium / Large).
- **To enable Jetpack Glance in Android Studio / Gradle:**
  1. Add `id 'org.jetbrains.kotlin.android' version '2.0.21' apply false` to `android/build.gradle` and `apply plugin: 'org.jetbrains.kotlin.android'` + `compose true` to `android/app/build.gradle`.
  2. Add `implementation "androidx.glance:glance-appwidget:1.1.0"` and `implementation "androidx.glance:glance-material3:1.1.0"`.
  3. Register each `*WidgetReceiver` in `AndroidManifest.xml` with `android:widgetCategory="home_screen"` for **Finance & Diary** (never lock screen!).
- **Existing Java `MyDyncWidgetProvider`** continues working immediately with zero extra Gradle changes.

### iOS (`ios-widgets/MyDyncWidgets.swift`)
- Requires **macOS + Xcode 15+** (`npx cap add ios`).
- Add a **Widget Extension** target in Xcode, drop `MyDyncWidgets.swift` into it, enable **App Groups** (`group.com.mydync.app`) on both the main app and widget extension, and copy the JSON snapshot written to `mydync-widget-snapshot` into the shared `UserDefaults(suiteName: "group.com.mydync.app")`.
- Supports `.systemSmall`, `.systemMedium`, `.systemLarge` on Home Screen, plus `.accessoryCircular`, `.accessoryRectangular`, `.accessoryInline` on Lock Screen (**Finance & Diary strictly excluded from Lock Screen** and marked `.privacySensitive()`).

## 4. OnePlus 15R (OxygenOS) Lock Screen Widget & Platform Limitations
- **What we verified vs. could NOT verify here:** This workspace has no `adb` connection to a physical OnePlus 15R and no macOS/Xcode toolchain, so live OnePlus 15R lock screen placement and iOS WidgetKit compilation **must be tested on your physical hardware**.
- **OnePlus 15R (OxygenOS / Android 15–16) behavior:** OxygenOS restricts arbitrary third-party `keyguard` AppWidgets on the lock screen (unlike iOS WidgetKit or Pixel/tablet keyguard modes). **Automatic fallback built into MyDync:** toggle **"Lock-screen task alert"** inside **Settings / Finance** to display a clean ongoing private notification (`VISIBILITY_PRIVATE`, zero money or diary details!) showing today's top tasks with quick actions (`Open Tasks`, `Water +250ml`), compatible with **OnePlus Live Alerts**.

### Honest Platform Limitations Summary
| Capability | Android (OnePlus 15R) | iOS (iPhone) | Web / PWA |
| --- | --- | --- | --- |
| Auto-read incoming bank SMS | ✅ Direct APK (`RECEIVE_SMS` + `READ_SMS`, Play review required) | ❌ Blocked by Apple OS | ❌ Browser sandbox |
| Paste / Share / Shortcuts SMS | ✅ Supported | ✅ Supported (`?sms=` Shortcut) | ✅ Paste supported |
| Home Screen Widgets (10 types) | ✅ `MyDyncWidgetProvider` + Jetpack Glance Kotlin | ✅ SwiftUI WidgetKit (requires Xcode) | ❌ Not supported |
| Lock Screen Widgets | ⚠️ Restricted by OxygenOS (ongoing private notification fallback provided) | ✅ Native `accessory*` families (Finance & Diary hidden) | ❌ Not supported |
| Live Focus / Pomodoro | ✅ Ongoing notification / OnePlus Live Alerts | ℹ️ Needs ActivityKit Dynamic Island target in Xcode | ❌ Foreground only |
