package com.mydync.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

public class MyDyncWidgetProvider extends AppWidgetProvider {
    public static final String PREFS_NAME = "mydync_widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateOne(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, MyDyncWidgetProvider.class));
        for (int id : ids) {
            updateOne(context, manager, id);
        }
    }

    private static PendingIntent buildRouteIntent(Context context, String route, int requestCode) {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        intent.putExtra("mydync_route", route);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(context, requestCode, intent, flags);
    }

    private static void updateOne(Context context, AppWidgetManager manager, int widgetId) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.mydync_widget);

        views.setTextViewText(R.id.widget_date, prefs.getString("date", "Today"));
        views.setTextViewText(R.id.widget_score, prefs.getString("score", "—"));
        views.setTextViewText(R.id.widget_habits, prefs.getString("habits", "0/0"));
        views.setTextViewText(R.id.widget_water, prefs.getString("water", "0 ml"));
        views.setTextViewText(R.id.widget_tasks, prefs.getString("tasks", "0"));

        views.setOnClickPendingIntent(R.id.widget_root, buildRouteIntent(context, "/", 10));
        views.setOnClickPendingIntent(R.id.widget_btn_tasks, buildRouteIntent(context, "/tasks", 11));
        views.setOnClickPendingIntent(R.id.widget_btn_water, buildRouteIntent(context, "/wellness", 12));
        views.setOnClickPendingIntent(R.id.widget_btn_diary, buildRouteIntent(context, "/diary", 13));

        manager.updateAppWidget(widgetId, views);
    }
}
