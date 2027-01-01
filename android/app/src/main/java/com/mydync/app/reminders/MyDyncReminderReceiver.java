package com.mydync.app.reminders;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.mydync.app.MainActivity;
import com.mydync.app.R;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Fires MyDync scheduled reminders and Focus timer alerts via AlarmManager
 * even when the app is swiped away, closed, or the device has rebooted.
 */
public class MyDyncReminderReceiver extends BroadcastReceiver {
    public static final String PREFS_NAME = "mydync_alarms_prefs";
    public static final String KEY_ALARMS = "scheduled_alarms_json";
    public static final String KEY_IDS = "scheduled_alarm_ids";
    public static final String CHANNEL_ID = "mydync_reminders";
    public static final String ACTION_FIRE = "com.mydync.app.ACTION_FIRE_REMINDER";
    public static final int FOCUS_ALARM_ID = 88990;

    private static final long DAY_MS = 24L * 60L * 60L * 1000L;
    private static final long WEEK_MS = 7L * DAY_MS;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();

        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
            || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            MainActivity.ensureLauncherIcon(context);
            rescheduleFromPrefs(context);
            return;
        }

        if (!ACTION_FIRE.equals(action)) return;

        int id = intent.getIntExtra("alarm_id", 1000);
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        String route = intent.getStringExtra("route");
        String repeat = intent.getStringExtra("repeat");
        long triggerAtMs = intent.getLongExtra("trigger_at_ms", System.currentTimeMillis());

        ensureChannel(context);
        postNotification(context, id, title, body, route);

        // Re-arm repeating reminders for the next day/week reliably under Doze mode
        if ("daily".equals(repeat) || "weekly".equals(repeat)) {
            long step = "weekly".equals(repeat) ? WEEK_MS : DAY_MS;
            long nextMs = triggerAtMs + step;
            long now = System.currentTimeMillis();
            while (nextMs <= now + 1000L) {
                nextMs += step;
            }
            scheduleSingle(context, id, nextMs, title, body, route, repeat);
        }
    }

    private static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager == null) return;
            NotificationChannel existing = manager.getNotificationChannel(CHANNEL_ID);
            if (existing == null) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "MyDync Reminders",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                channel.setDescription("Daily habits, tasks, hydration, mood, diary, and budget reminders.");
                manager.createNotificationChannel(channel);
            }
        }
    }

    private static void postNotification(
        Context context,
        int notifId,
        String title,
        String body,
        String route
    ) {
        try {
            NotificationManagerCompat mgr = NotificationManagerCompat.from(context);
            if (!mgr.areNotificationsEnabled()) return;

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            if (route != null && !route.isEmpty()) {
                openIntent.putExtra("mydync_route", route);
            }
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent contentIntent = PendingIntent.getActivity(context, notifId, openIntent, flags);

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title != null && !title.isEmpty() ? title : "MyDync")
                .setContentText(body != null ? body : "")
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body != null ? body : ""))
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
                .setContentIntent(contentIntent);

            mgr.notify(notifId, builder.build());
        } catch (Throwable ignored) {
            // Permission may have been revoked by user
        }
    }

    private static PendingIntent buildAlarmPendingIntent(
        Context context,
        int id,
        long triggerAtMs,
        String title,
        String body,
        String route,
        String repeat
    ) {
        Intent fireIntent = new Intent(context, MyDyncReminderReceiver.class);
        fireIntent.setAction(ACTION_FIRE);
        fireIntent.putExtra("alarm_id", id);
        fireIntent.putExtra("trigger_at_ms", triggerAtMs);
        fireIntent.putExtra("title", title != null ? title : "MyDync");
        fireIntent.putExtra("body", body != null ? body : "");
        fireIntent.putExtra("route", route != null ? route : "/");
        fireIntent.putExtra("repeat", repeat != null ? repeat : "once");

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getBroadcast(context, id, fireIntent, flags);
    }

    private static void scheduleSingle(
        Context context,
        int id,
        long triggerAtMs,
        String title,
        String body,
        String route,
        String repeat
    ) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        PendingIntent pi = buildAlarmPendingIntent(context, id, triggerAtMs, title, body, route, repeat);

        try {
            boolean canExact = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                canExact = am.canScheduleExactAlarms();
            }
            if (canExact && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
            }
        } catch (SecurityException se) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                }
            } catch (Throwable ignored) {}
        } catch (Throwable ignored) {}
    }

    public static void scheduleAll(Context context, String alarmsJson) {
        if (context == null) return;
        cancelAll(context);
        if (alarmsJson == null || alarmsJson.trim().isEmpty()) return;

        try {
            JSONArray arr = new JSONArray(alarmsJson);
            JSONArray activeIds = new JSONArray();
            long now = System.currentTimeMillis();

            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.optJSONObject(i);
                if (obj == null) continue;
                int id = obj.optInt("id", 2000 + i);
                long triggerAtMs = obj.optLong("triggerAtMs", 0L);
                String title = obj.optString("title", "MyDync");
                String body = obj.optString("body", "");
                String route = obj.optString("route", "/");
                String repeat = obj.optString("repeat", "once");

                if (triggerAtMs <= now + 1000L) {
                    if ("daily".equals(repeat)) {
                        while (triggerAtMs <= now + 1000L) triggerAtMs += DAY_MS;
                    } else if ("weekly".equals(repeat)) {
                        while (triggerAtMs <= now + 1000L) triggerAtMs += WEEK_MS;
                    } else {
                        continue;
                    }
                }

                scheduleSingle(context, id, triggerAtMs, title, body, route, repeat);
                activeIds.put(id);
            }

            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                .putString(KEY_ALARMS, alarmsJson)
                .putString(KEY_IDS, activeIds.toString())
                .apply();
        } catch (Throwable ignored) {}
    }

    public static void rescheduleFromPrefs(Context context) {
        if (context == null) return;
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String json = prefs.getString(KEY_ALARMS, "");
            if (json != null && !json.isEmpty()) {
                scheduleAll(context, json);
            }
        } catch (Throwable ignored) {}
    }

    public static void cancelAll(Context context) {
        if (context == null) return;
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String idsStr = prefs.getString(KEY_IDS, "[]");
            JSONArray ids = new JSONArray(idsStr != null ? idsStr : "[]");
            if (am != null) {
                for (int i = 0; i < ids.length(); i++) {
                    int id = ids.optInt(i, -1);
                    if (id < 0) continue;
                    PendingIntent pi = buildAlarmPendingIntent(context, id, 0L, "", "", "/", "once");
                    am.cancel(pi);
                    pi.cancel();
                }
            }
            prefs.edit().remove(KEY_ALARMS).remove(KEY_IDS).apply();
        } catch (Throwable ignored) {}
    }

    public static void scheduleFocusAlarm(Context context, long triggerAtMs, String title, String body) {
        if (context == null || triggerAtMs <= System.currentTimeMillis() + 1000L) return;
        scheduleSingle(context, FOCUS_ALARM_ID, triggerAtMs, title, body, "/tasks?tab=focus", "once");
    }

    public static void cancelFocusAlarm(Context context) {
        if (context == null) return;
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            PendingIntent pi = buildAlarmPendingIntent(context, FOCUS_ALARM_ID, 0L, "", "", "/tasks?tab=focus", "once");
            am.cancel(pi);
            pi.cancel();
        } catch (Throwable ignored) {}
    }
}
