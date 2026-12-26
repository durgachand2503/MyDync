package com.mydync.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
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
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String CHANNEL_ID = "mydync_reminders";
    private static final String LIVE_CHANNEL_ID = "mydync_live_sessions";
    private static final int LIVE_NOTIF_ID = 9001;
    private static final int REQ_POST_NOTIFICATIONS = 1001;
    private static final int REQ_CALENDAR = 1002;
    private static final int REQ_LOCATION = 1003;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(Color.parseColor("#09090B")),
            SystemBarStyle.dark(Color.parseColor("#09090B"))
        );
        super.onCreate(savedInstanceState);

        View content = findViewById(android.R.id.content);
        if (content != null) {
            content.setBackgroundColor(Color.parseColor("#09090B"));
            ViewCompat.setOnApplyWindowInsetsListener(content, (view, windowInsets) -> {
                Insets insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(content);
        }

        createNotificationChannels();
        requestNotificationPermissionIfNeeded();
        attachNativeBridge();
        handleAuthDeepLink(getIntent());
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
            getSharedPreferences(MyDyncWidgetProvider.PREFS_NAME, MODE_PRIVATE)
                .edit()
                .putString("score", score != null ? score : "—")
                .putString("habits", habits != null ? habits : "0/0")
                .putString("water", water != null ? water : "0 ml")
                .putString("tasks", tasks != null ? tasks : "0")
                .putString("date", date != null ? date : "Today")
                .apply();
            runOnUiThread(() -> MyDyncWidgetProvider.updateAll(MainActivity.this));
        }

        @JavascriptInterface
        public boolean canNotify() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                return ContextCompat.checkSelfPermission(
                    MainActivity.this,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED;
            }
            return NotificationManagerCompat.from(MainActivity.this).areNotificationsEnabled();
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
            } catch (Exception e) {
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
                if ("calendar".equals(type)) requestCalendarPermission();
                else if ("location".equals(type)) requestLocationPermission();
                else requestNotificationPermissionIfNeeded();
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
                } catch (Exception ignored) {
                    // No browser available
                }
            });
        }

        @JavascriptInterface
        public boolean notify(String title, String body) {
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
        }

        /**
         * Ongoing real-time countdown / elapsed notification for Pomodoro & Focus sessions.
         * Uses native Android Chronometer (`setUsesChronometer` + `setChronometerCountDown`)
         * so OnePlus Live Alerts / status bar pill / lock screen stay synced live at zero JS cost.
         */
        @JavascriptInterface
        public void updateSessionNotification(String title, String subtitle, double endEpochMs, boolean isRunning) {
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
                this.bridge.getWebView().postDelayed(() ->
                    this.bridge.getWebView().evaluateJavascript(routeJs, null),
                    250
                );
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
        this.bridge.getWebView().postDelayed(() ->
            this.bridge.getWebView().evaluateJavascript(js, null),
            300
        );
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthDeepLink(intent);
    }

    private void dispatchLifecycleEvent(String eventName) {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        final String js = "window.dispatchEvent(new Event('" + eventName + "'));";
        this.bridge.getWebView().post(() ->
            this.bridge.getWebView().evaluateJavascript(js, null)
        );
    }

    @Override
    public void onPause() {
        dispatchLifecycleEvent("mydync-app-pause");
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        dispatchLifecycleEvent("mydync-app-resume");
    }
}
