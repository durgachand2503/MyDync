package com.mydync.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.mydync.app.reminders.MyDyncReminderReceiver;
import com.mydync.app.sms.SmsTransactionReceiver;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String CHANNEL_ID = "mydync_reminders";
    private static final String LIVE_CHANNEL_ID = "mydync_live_sessions";
    private static final int LIVE_NOTIF_ID = 9001;
    private static final int TASKS_ONGOING_ID = 9002;
    private static final int REQ_POST_NOTIFICATIONS = 1001;
    private static final int REQ_CALENDAR = 1002;
    private static final int REQ_LOCATION = 1003;
    private static final int REQ_SMS = 1004;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Call super.onCreate FIRST as required by Capacitor BridgeActivity & Theme.SplashScreen
        super.onCreate(savedInstanceState);

        try {
            EdgeToEdge.enable(
                this,
                SystemBarStyle.dark(Color.parseColor("#09090B")),
                SystemBarStyle.dark(Color.parseColor("#09090B"))
            );
        } catch (Throwable ignored) {
            // Fall back safely on older devices
        }

        // Apply status-bar / camera-cutout / navigation-bar insets strictly to the WebView wrapper
        // and return CONSUMED so Chromium WebView does not apply env(safe-area-inset-*) a second time.
        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                WebView webView = this.bridge.getWebView();
                View target = (webView.getParent() instanceof View) ? (View) webView.getParent() : webView;
                target.setBackgroundColor(Color.parseColor("#07070A"));
                ViewCompat.setOnApplyWindowInsetsListener(target, (view, windowInsets) -> {
                    Insets insets = windowInsets.getInsets(
                        WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                    );
                    view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                    return WindowInsetsCompat.CONSUMED;
                });
                ViewCompat.requestApplyInsets(target);
            }
        } catch (Throwable ignored) {
            // Safe fallback
        }

        try { createNotificationChannels(); } catch (Throwable ignored) {}
        try { ensureLauncherIcon(this); } catch (Throwable ignored) {}
        try { attachNativeBridge(); } catch (Throwable ignored) {}
        try { handleAuthDeepLink(getIntent()); } catch (Throwable ignored) {}

        // Delay runtime notification permission dialog so the UI renders cleanly first
        try {
            getWindow().getDecorView().postDelayed(
                this::requestNotificationPermissionIfNeeded,
                1500
            );
        } catch (Throwable ignored) {}
    }

    private void createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager == null) return;

            NotificationChannel reminders = new NotificationChannel(
                CHANNEL_ID,
                "MyDync Reminders",
                NotificationManager.IMPORTANCE_DEFAULT
            );
            reminders.setDescription("Daily habits, tasks, hydration, mood, diary, and budget reminders.");
            manager.createNotificationChannel(reminders);

            NotificationChannel live = new NotificationChannel(
                LIVE_CHANNEL_ID,
                "Live Focus & Pomodoro Sessions",
                NotificationManager.IMPORTANCE_HIGH
            );
            live.setDescription("Real-time ongoing countdown alerts for Focus & Pomodoro sessions (compatible with OnePlus Live Alerts).");
            live.setSound(null, null);
            live.enableVibration(false);
            manager.createNotificationChannel(live);
        }
    }

    private void requestNotificationPermissionIfNeeded() {
        if (isFinishing() || isDestroyed()) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                    this,
                    new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    REQ_POST_NOTIFICATIONS
                );
            }
        }
    }

    private void requestCalendarPermission() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_CALENDAR)
            != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[]{Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR},
                REQ_CALENDAR
            );
        }
    }

    private void requestLocationPermission() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION)
            != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[]{Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION},
                REQ_LOCATION
            );
        }
    }

    private void requestSmsPermission() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECEIVE_SMS)
            != PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(this, Manifest.permission.READ_SMS)
            != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[]{Manifest.permission.RECEIVE_SMS, Manifest.permission.READ_SMS},
                REQ_SMS
            );
        }
    }

    private void attachNativeBridge() {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        WebView webView = this.bridge.getWebView();
        webView.addJavascriptInterface(new MyDyncNativeBridge(), "MyDyncNative");
    }

    private PendingIntent buildOpenIntent(String route, int reqCode) {
        Intent openIntent = new Intent(MainActivity.this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (route != null && !route.isEmpty()) {
            openIntent.putExtra("mydync_route", route);
        }
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(MainActivity.this, reqCode, openIntent, flags);
    }

    private class MyDyncNativeBridge {
        @JavascriptInterface
        public void updateWidget(String score, String habits, String water, String tasks, String date) {
            try {
                getSharedPreferences(MyDyncWidgetProvider.PREFS_NAME, MODE_PRIVATE)
                    .edit()
                    .putString("score", score != null ? score : "—")
                    .putString("habits", habits != null ? habits : "0/0")
                    .putString("water", water != null ? water : "0 ml")
                    .putString("tasks", tasks != null ? tasks : "0")
                    .putString("date", date != null ? date : "Today")
                    .apply();
                runOnUiThread(() -> {
                    try { MyDyncWidgetProvider.updateAll(MainActivity.this); } catch (Throwable ignored) {}
                });
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void updateWidgetSnapshot(String json) {
            if (json == null || json.isEmpty()) return;
            try {
                getSharedPreferences(MyDyncWidgetProvider.PREFS_NAME, MODE_PRIVATE)
                    .edit()
                    .putString("snapshot_json", json)
                    .apply();
                runOnUiThread(() -> {
                    try { MyDyncWidgetProvider.updateAll(MainActivity.this); } catch (Throwable ignored) {}
                });
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public boolean getSmsPermissionStatus() {
            try {
                return ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECEIVE_SMS)
                    == PackageManager.PERMISSION_GRANTED
                    && ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.READ_SMS)
                    == PackageManager.PERMISSION_GRANTED;
            } catch (Throwable ignored) {
                return false;
            }
        }

        @JavascriptInterface
        public void requestSmsPermission() {
            runOnUiThread(MainActivity.this::requestSmsPermission);
        }

        @JavascriptInterface
        public void setSmsDetectionEnabled(boolean enabled) {
            try {
                getSharedPreferences(SmsTransactionReceiver.PREFS_NAME, MODE_PRIVATE)
                    .edit()
                    .putBoolean(SmsTransactionReceiver.KEY_ENABLED, enabled)
                    .apply();
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public String drainSmsSuggestions() {
            try {
                android.content.SharedPreferences prefs = getSharedPreferences(
                    SmsTransactionReceiver.PREFS_NAME, MODE_PRIVATE
                );
                String raw = prefs.getString(SmsTransactionReceiver.KEY_QUEUE, "[]");
                prefs.edit().putString(SmsTransactionReceiver.KEY_QUEUE, "[]").apply();
                return raw != null ? raw : "[]";
            } catch (Throwable ignored) {
                return "[]";
            }
        }

        @JavascriptInterface
        public String scanRecentBankSms() {
            try {
                if (!getSmsPermissionStatus()) return "[]";
                long cutoffMs = System.currentTimeMillis() - (30L * 24L * 60L * 60L * 1000L);
                android.database.Cursor cursor = getContentResolver().query(
                    Uri.parse("content://sms/inbox"),
                    new String[]{"address", "body", "date"},
                    "date >= ?",
                    new String[]{String.valueOf(cutoffMs)},
                    "date DESC"
                );
                if (cursor == null) return "[]";
                org.json.JSONArray results = new org.json.JSONArray();
                int scanned = 0;
                try {
                    while (cursor.moveToNext() && scanned < 200) {
                        scanned++;
                        String address = cursor.getString(0);
                        String body = cursor.getString(1);
                        long dateMs = cursor.getLong(2);
                        // Parse strictly in RAM; never log or persist raw SMS text.
                        JSONObject parsed = SmsTransactionReceiver.parseInMemory(body, address, dateMs);
                        if (parsed != null) {
                            results.put(parsed);
                        }
                    }
                } finally {
                    cursor.close();
                }
                return results.toString();
            } catch (Throwable ignored) {
                return "[]";
            }
        }

        @JavascriptInterface
        public void updateOngoingTasksNotification(String title, String body, boolean enabled) {
            try {
                NotificationManagerCompat mgr = NotificationManagerCompat.from(MainActivity.this);
                if (!enabled || !canNotify()) {
                    mgr.cancel(TASKS_ONGOING_ID);
                    return;
                }
                // OnePlus 15R / OxygenOS lock-screen widget fallback: VISIBILITY_PRIVATE hides
                // sensitive details and never includes money or diary text.
                NotificationCompat.Builder builder = new NotificationCompat.Builder(MainActivity.this, CHANNEL_ID)
                    .setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle(title != null ? title : "Today's Tasks")
                    .setContentText(body != null ? body : "Tap to review your day")
                    .setOngoing(true)
                    .setOnlyAlertOnce(true)
                    .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                    .setContentIntent(buildOpenIntent("/tasks", 30))
                    .addAction(0, "Tasks", buildOpenIntent("/tasks", 31))
                    .addAction(0, "+250ml Water", buildOpenIntent("/wellness?quick=water250", 32));
                mgr.notify(TASKS_ONGOING_ID, builder.build());
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public boolean canNotify() {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    return ContextCompat.checkSelfPermission(
                        MainActivity.this,
                        Manifest.permission.POST_NOTIFICATIONS
                    ) == PackageManager.PERMISSION_GRANTED;
                }
                return NotificationManagerCompat.from(MainActivity.this).areNotificationsEnabled();
            } catch (Throwable ignored) {
                return false;
            }
        }

        @JavascriptInterface
        public String getPermissionStatuses() {
            try {
                boolean notif = canNotify();
                boolean calendar = ContextCompat.checkSelfPermission(
                    MainActivity.this, Manifest.permission.READ_CALENDAR
                ) == PackageManager.PERMISSION_GRANTED;
                boolean location = ContextCompat.checkSelfPermission(
                    MainActivity.this, Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED;
                JSONObject obj = new JSONObject();
                obj.put("notifications", notif);
                obj.put("calendar", calendar);
                obj.put("location", location);
                return obj.toString();
            } catch (Throwable e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public void requestPermission() {
            runOnUiThread(MainActivity.this::requestNotificationPermissionIfNeeded);
        }

        @JavascriptInterface
        public void requestPermissionByType(String type) {
            runOnUiThread(() -> {
                try {
                    if ("calendar".equals(type)) requestCalendarPermission();
                    else if ("location".equals(type)) requestLocationPermission();
                    else requestNotificationPermissionIfNeeded();
                } catch (Throwable ignored) {}
            });
        }

        @JavascriptInterface
        public void openExternal(String url) {
            if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) return;
            runOnUiThread(() -> {
                try {
                    Intent browserIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    browserIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(browserIntent);
                } catch (Throwable ignored) {
                    // No browser available
                }
            });
        }

        @JavascriptInterface
        public boolean notify(String title, String body) {
            try {
                if (!canNotify()) return false;

                NotificationCompat.Builder builder = new NotificationCompat.Builder(MainActivity.this, CHANNEL_ID)
                    .setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle(title != null ? title : "MyDync")
                    .setContentText(body != null ? body : "")
                    .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                    .setAutoCancel(true)
                    .setContentIntent(buildOpenIntent("/", 0));

                int notifId = (int) (System.currentTimeMillis() & 0xFFFFFF);
                NotificationManagerCompat.from(MainActivity.this).notify(notifId, builder.build());
                return true;
            } catch (Throwable ignored) {
                return false;
            }
        }

        @JavascriptInterface
        public void updateSessionNotification(String title, String subtitle, double endEpochMs, boolean isRunning) {
            try {
                NotificationManagerCompat mgr = NotificationManagerCompat.from(MainActivity.this);
                if (!isRunning || !canNotify()) {
                    mgr.cancel(LIVE_NOTIF_ID);
                    return;
                }

                long targetMs = (long) endEpochMs;
                boolean isCountdown = targetMs > System.currentTimeMillis();

                NotificationCompat.Builder builder = new NotificationCompat.Builder(MainActivity.this, LIVE_CHANNEL_ID)
                    .setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle(title != null ? title : "MyDync Focus")
                    .setContentText(subtitle != null ? subtitle : "Session in progress")
                    .setCategory(NotificationCompat.CATEGORY_PROGRESS)
                    .setOngoing(true)
                    .setOnlyAlertOnce(true)
                    .setShowWhen(true)
                    .setWhen(targetMs > 0 ? targetMs : System.currentTimeMillis())
                    .setUsesChronometer(true)
                    .setChronometerCountDown(isCountdown)
                    .setColor(Color.parseColor("#6366F1"))
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setContentIntent(buildOpenIntent("/tasks?tab=focus", 20));

                mgr.notify(LIVE_NOTIF_ID, builder.build());
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void scheduleAlarms(String alarmsJson) {
            try {
                MyDyncReminderReceiver.scheduleAll(MainActivity.this, alarmsJson);
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void cancelAllAlarms() {
            try {
                MyDyncReminderReceiver.cancelAll(MainActivity.this);
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void scheduleFocusAlarm(double triggerAtMs, String title, String body) {
            try {
                MyDyncReminderReceiver.scheduleFocusAlarm(
                    MainActivity.this,
                    (long) triggerAtMs,
                    title != null ? title : "Timer complete",
                    body != null ? body : "Your focus session has ended."
                );
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void cancelFocusAlarm() {
            try {
                MyDyncReminderReceiver.cancelFocusAlarm(MainActivity.this);
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void setAppIcon(String iconKey) {
            if (iconKey == null) return;
            runOnUiThread(() -> {
                try {
                    PackageManager pm = getPackageManager();
                    String pkg = getPackageName();
                    String[][] aliases = getLauncherAliases(pkg);
                    // Migrate removed legacy theme key cleanly to Formula 1
                    String normalized = "cars".equals(iconKey) ? "f1" : iconKey;
                    String target = "default";
                    for (String[] entry : aliases) {
                        if (entry[0].equals(normalized)) {
                            target = normalized;
                            break;
                        }
                    }
                    for (String[] entry : aliases) {
                        int desired = entry[0].equals(target)
                            ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                            : PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
                        ComponentName cn = new ComponentName(pkg, entry[1]);
                        if (pm.getComponentEnabledSetting(cn) != desired) {
                            pm.setComponentEnabledSetting(cn, desired, PackageManager.DONT_KILL_APP);
                        }
                    }
                } catch (Throwable ignored) {}
            });
        }

        @JavascriptInterface
        public void setSystemBarColor(String hexColor, boolean isLight) {
            if (hexColor == null || !hexColor.matches("^#[0-9a-fA-F]{6}$")) return;
            runOnUiThread(() -> {
                try {
                    int color = Color.parseColor(hexColor);
                    SystemBarStyle style = isLight
                        ? SystemBarStyle.light(color, color)
                        : SystemBarStyle.dark(color);
                    EdgeToEdge.enable(MainActivity.this, style, style);
                    WindowInsetsControllerCompat ctrl = new WindowInsetsControllerCompat(
                        getWindow(),
                        getWindow().getDecorView()
                    );
                    ctrl.setAppearanceLightStatusBars(isLight);
                    ctrl.setAppearanceLightNavigationBars(isLight);
                    getWindow().setStatusBarColor(color);
                    getWindow().setNavigationBarColor(color);
                    if (MainActivity.this.bridge != null && MainActivity.this.bridge.getWebView() != null) {
                        WebView wv = MainActivity.this.bridge.getWebView();
                        View target = (wv.getParent() instanceof View) ? (View) wv.getParent() : wv;
                        target.setBackgroundColor(color);
                    }
                } catch (Throwable ignored) {}
            });
        }
    }

    private void handleAuthDeepLink(Intent intent) {
        if (intent == null) return;
        String widgetRoute = intent.getStringExtra("mydync_route");
        if (widgetRoute != null && !widgetRoute.isEmpty()) {
            intent.removeExtra("mydync_route");
            if (this.bridge != null && this.bridge.getWebView() != null) {
                String quotedRoute = JSONObject.quote(widgetRoute);
                final String routeJs = "window.dispatchEvent(new CustomEvent('mydync-navigate', { detail: " + quotedRoute + " }));";
                this.bridge.getWebView().postDelayed(() -> {
                    try { this.bridge.getWebView().evaluateJavascript(routeJs, null); } catch (Throwable ignored) {}
                }, 250);
            }
            return;
        }
        if (intent.getData() == null) return;
        Uri data = intent.getData();
        if (!"com.mydync.app".equals(data.getScheme()) || !"auth".equals(data.getHost())) return;
        String urlStr = data.toString();
        String quoted = JSONObject.quote(urlStr);
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        final String js = "window.dispatchEvent(new CustomEvent('mydync-oauth-callback', { detail: " + quoted + " }));";
        this.bridge.getWebView().postDelayed(() -> {
            try { this.bridge.getWebView().evaluateJavascript(js, null); } catch (Throwable ignored) {}
        }, 300);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        try { handleAuthDeepLink(intent); } catch (Throwable ignored) {}
    }

    private void dispatchLifecycleEvent(String eventName) {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        final String js = "window.dispatchEvent(new Event('" + eventName + "'));";
        this.bridge.getWebView().post(() -> {
            try { this.bridge.getWebView().evaluateJavascript(js, null); } catch (Throwable ignored) {}
        });
    }

    @Override
    public void onPause() {
        try { dispatchLifecycleEvent("mydync-app-pause"); } catch (Throwable ignored) {}
        super.onPause();
    }

    public static String[][] getLauncherAliases(String pkg) {
        return new String[][]{
            {"default", pkg + ".MainActivity"},
            {"sanctuary", pkg + ".IconSanctuary"},
            {"solstice", pkg + ".IconSolstice"},
            {"nordic", pkg + ".IconNordic"},
            {"observatory", pkg + ".IconObservatory"},
            {"atelier", pkg + ".IconAtelier"},
            {"sakura", pkg + ".IconSakura"},
            {"f1", pkg + ".IconF1"},
            {"bikes", pkg + ".IconBikes"},
            {"flowers", pkg + ".IconFlowers"},
            {"garden", pkg + ".IconGarden"},
            {"panda", pkg + ".IconPanda"},
            {"dogs", pkg + ".IconDogs"},
            {"cats", pkg + ".IconCats"},
            {"animals", pkg + ".IconAnimals"},
            {"farm", pkg + ".IconFarm"},
            {"space", pkg + ".IconSpace"},
            {"vanguard", pkg + ".IconVanguard"},
            {"nocturne", pkg + ".IconNocturne"},
        };
    }

    /**
     * Ensures the app always has an enabled launcher entry after an update.
     * If a user previously had a removed launcher alias enabled, every remaining
     * component is DISABLED after upgrade; immediately enable Formula 1 (.IconF1)
     * so the app never disappears from the launcher.
     */
    public static void ensureLauncherIcon(android.content.Context context) {
        if (context == null) return;
        try {
            PackageManager pm = context.getPackageManager();
            String pkg = context.getPackageName();
            String[][] aliases = getLauncherAliases(pkg);
            boolean hasEnabled = false;
            for (String[] entry : aliases) {
                ComponentName cn = new ComponentName(pkg, entry[1]);
                int state = pm.getComponentEnabledSetting(cn);
                if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
                    hasEnabled = true;
                    break;
                }
                if ("default".equals(entry[0]) && state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT) {
                    hasEnabled = true;
                    break;
                }
            }
            if (!hasEnabled) {
                ComponentName f1 = new ComponentName(pkg, pkg + ".IconF1");
                pm.setComponentEnabledSetting(
                    f1,
                    PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                    PackageManager.DONT_KILL_APP
                );
            }
        } catch (Throwable ignored) {}
    }

    @Override
    public void onResume() {
        super.onResume();
        try { dispatchLifecycleEvent("mydync-app-resume"); } catch (Throwable ignored) {}
    }
}
