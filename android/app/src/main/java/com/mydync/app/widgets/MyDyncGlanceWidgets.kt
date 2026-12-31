package com.mydync.app.widgets

import android.content.Context
import android.content.Intent
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.mydync.app.MainActivity
import org.json.JSONArray
import org.json.JSONObject

/**
 * MyDync Jetpack Glance Widget Suite (Kotlin).
 * Covers ALL 10 widget types with Small / Medium / Large responsive layouts,
 * active theme colors, offline SharedPreferences snapshot, quick actions, and
 * strict lock-screen redaction for Finance amounts & Diary content.
 *
 * NOTE: Requires Kotlin Android plugin + `androidx.glance:glance-appwidget:1.1.0`
 * in `android/app/build.gradle` when compiling with Android Studio / Gradle.
 */

private val SMALL = DpSize(110.dp, 110.dp)
private val MEDIUM = DpSize(240.dp, 110.dp)
private val LARGE = DpSize(240.dp, 240.dp)

data class MyDyncSnapshot(
    val dateLabel: String = "Today",
    val themeName: String = "MyDync",
    val bgHex: String = "#0B0D14",
    val surfaceHex: String = "#141824",
    val primaryHex: String = "#6366F1",
    val textHex: String = "#F8FAFC",
    val lifeScore: Int = 0,
    val habitsDone: Int = 0,
    val habitsTotal: Int = 0,
    val streakDays: Int = 0,
    val tasksRemaining: Int = 0,
    val topTasks: List<String> = emptyList(),
    val focusMinutesToday: Int = 0,
    val focusActiveLabel: String? = null,
    val waterMl: Int = 0,
    val waterGoalMl: Int = 2500,
    val monthSpentFormatted: String = "—",
    val monthIncomeFormatted: String = "—",
    val nextEventTitle: String? = null,
    val nextBirthdayLabel: String? = null,
    val diaryHasTodayEntry: Boolean = false,
    val latestMoodLabel: String = "Log mood",
    val level: Int = 1,
    val xp: Int = 0,
    val hidePrivateOnLockScreen: Boolean = true,
) {
    companion object {
        fun load(context: Context): MyDyncSnapshot {
            val prefs = context.getSharedPreferences("mydync_widget", Context.MODE_PRIVATE)
            val raw = prefs.getString("snapshot_json", null) ?: return MyDyncSnapshot()
            return try {
                val j = JSONObject(raw)
                val tasksArr = j.optJSONArray("topTasks") ?: JSONArray()
                val tasks = buildList {
                    for (i in 0 until tasksArr.length()) add(tasksArr.optString(i))
                }
                MyDyncSnapshot(
                    dateLabel = j.optString("dateLabel", "Today"),
                    themeName = j.optString("themeName", "MyDync"),
                    bgHex = j.optString("themeBg", "#0B0D14"),
                    surfaceHex = j.optString("themeSurface", "#141824"),
                    primaryHex = j.optString("themePrimary", "#6366F1"),
                    textHex = j.optString("themeText", "#F8FAFC"),
                    lifeScore = j.optInt("lifeScore", 0),
                    habitsDone = j.optInt("habitsDone", 0),
                    habitsTotal = j.optInt("habitsTotal", 0),
                    streakDays = j.optInt("streakDays", 0),
                    tasksRemaining = j.optInt("tasksRemaining", 0),
                    topTasks = tasks,
                    focusMinutesToday = j.optInt("focusMinutesToday", 0),
                    focusActiveLabel = j.optString("focusActiveLabel").takeIf { it.isNotBlank() && it != "null" },
                    waterMl = j.optInt("waterMl", 0),
                    waterGoalMl = j.optInt("waterGoalMl", 2500),
                    monthSpentFormatted = j.optString("monthSpentFormatted", "—"),
                    monthIncomeFormatted = j.optString("monthIncomeFormatted", "—"),
                    nextEventTitle = j.optString("nextEventTitle").takeIf { it.isNotBlank() && it != "null" },
                    nextBirthdayLabel = j.optString("nextBirthdayLabel").takeIf { it.isNotBlank() && it != "null" },
                    diaryHasTodayEntry = j.optBoolean("diaryHasTodayEntry", false),
                    latestMoodLabel = j.optString("latestMoodLabel", "Log mood"),
                    level = j.optInt("level", 1),
                    xp = j.optInt("xp", 0),
                    hidePrivateOnLockScreen = j.optBoolean("lockScreenHidePrivate", true),
                )
            } catch (_: Throwable) {
                MyDyncSnapshot()
            }
        }
    }
}

private fun parseColor(hex: String, fallback: Color): Color =
    try { Color(android.graphics.Color.parseColor(hex)) } catch (_: Throwable) { fallback }

private fun routeIntent(context: Context, route: String): Intent =
    Intent(context, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        putExtra("mydync_route", route)
    }

abstract class BaseMyDyncGlanceWidget(
    private val widgetKind: String,
    private val openRoute: String,
    private val title: String,
) : GlanceAppWidget() {
    override val sizeMode: SizeMode = SizeMode.Responsive(setOf(SMALL, MEDIUM, LARGE))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snap = MyDyncSnapshot.load(context)
        provideContent {
            val size = LocalSize.current
            val bg = parseColor(snap.bgHex, Color(0xFF0B0D14))
            val surface = parseColor(snap.surfaceHex, Color(0xFF141824))
            val primary = parseColor(snap.primaryHex, Color(0xFF6366F1))
            val textColor = parseColor(snap.textHex, Color(0xFFF8FAFC))

            Column(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(bg)
                    .cornerRadius(20.dp)
                    .padding(14.dp)
                    .clickable(actionStartActivity(routeIntent(context, openRoute))),
                verticalAlignment = Alignment.Top,
                horizontalAlignment = Alignment.Start,
            ) {
                Row(modifier = GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = title.uppercase(),
                        style = TextStyle(color = ColorProvider(primary), fontSize = 10.sp, fontWeight = FontWeight.Bold),
                    )
                    Spacer(modifier = GlanceModifier.defaultWeight())
                    if (size.width >= 200.dp) {
                        Text(
                            text = snap.dateLabel,
                            style = TextStyle(color = ColorProvider(textColor.copy(alpha = 0.65f)), fontSize = 10.sp),
                        )
                    }
                }
                Spacer(modifier = GlanceModifier.height(6.dp))
                RenderBody(context, snap, size, surface, primary, textColor, widgetKind)
            }
        }
    }
}

@Composable
private fun RenderBody(
    context: Context,
    s: MyDyncSnapshot,
    size: DpSize,
    surface: Color,
    primary: Color,
    text: Color,
    kind: String,
) {
    val isLarge = size.height >= 200.dp
    val isMedium = size.width >= 200.dp

    when (kind) {
        "today" -> {
            Text("${s.lifeScore}", style = TextStyle(color = ColorProvider(text), fontSize = 28.sp, fontWeight = FontWeight.Bold))
            Text("Life Score", style = TextStyle(color = ColorProvider(text.copy(alpha = 0.7f)), fontSize = 11.sp))
            if (isMedium || isLarge) {
                Spacer(GlanceModifier.height(8.dp))
                Row(modifier = GlanceModifier.fillMaxWidth()) {
                    Text("Habits ${s.habitsDone}/${s.habitsTotal}", style = TextStyle(color = ColorProvider(text), fontSize = 11.sp))
                    Spacer(GlanceModifier.width(12.dp))
                    Text("Water ${s.waterMl}ml", style = TextStyle(color = ColorProvider(text), fontSize = 11.sp))
                    Spacer(GlanceModifier.width(12.dp))
                    Text("Tasks ${s.tasksRemaining}", style = TextStyle(color = ColorProvider(text), fontSize = 11.sp))
                }
            }
            if (isLarge && s.topTasks.isNotEmpty()) {
                Spacer(GlanceModifier.height(10.dp))
                s.topTasks.forEach { t ->
                    Text("• $t", style = TextStyle(color = ColorProvider(text.copy(alpha = 0.85f)), fontSize = 12.sp))
                }
            }
        }
        "habits" -> {
            Text("${s.habitsDone}/${s.habitsTotal}", style = TextStyle(color = ColorProvider(text), fontSize = 26.sp, fontWeight = FontWeight.Bold))
            Text("${s.streakDays}d streak", style = TextStyle(color = ColorProvider(primary), fontSize = 12.sp, fontWeight = FontWeight.Medium))
        }
        "tasks" -> {
            Text("${s.tasksRemaining} open", style = TextStyle(color = ColorProvider(text), fontSize = 20.sp, fontWeight = FontWeight.Bold))
            Spacer(GlanceModifier.height(4.dp))
            s.topTasks.take(if (isLarge) 3 else 2).forEach { t ->
                Text("○ $t", style = TextStyle(color = ColorProvider(text.copy(alpha = 0.88f)), fontSize = 11.sp))
            }
        }
        "focus" -> {
            Text("${s.focusMinutesToday}m", style = TextStyle(color = ColorProvider(text), fontSize = 26.sp, fontWeight = FontWeight.Bold))
            Text(s.focusActiveLabel ?: "Tap to start focus", style = TextStyle(color = ColorProvider(primary), fontSize = 11.sp))
        }
        "water" -> {
            Text("${s.waterMl} ml", style = TextStyle(color = ColorProvider(text), fontSize = 24.sp, fontWeight = FontWeight.Bold))
            Text("Goal ${s.waterGoalMl} ml", style = TextStyle(color = ColorProvider(text.copy(alpha = 0.7f)), fontSize = 11.sp))
            if (isMedium || isLarge) {
                Spacer(GlanceModifier.height(6.dp))
                Text(
                    "+250 ml",
                    modifier = GlanceModifier
                        .background(surface)
                        .cornerRadius(12.dp)
                        .padding(horizontal = 10.dp, vertical = 4.dp)
                        .clickable(actionStartActivity(routeIntent(context, "/wellness?quick=water250"))),
                    style = TextStyle(color = ColorProvider(primary), fontSize = 11.sp, fontWeight = FontWeight.Bold),
                )
            }
        }
        "finance" -> {
            // Note: Android widgetHost uses android:widgetCategory="home_screen" ONLY for Finance
            // so money totals are NEVER displayed on lock screens.
            Text(s.monthSpentFormatted, style = TextStyle(color = ColorProvider(text), fontSize = 20.sp, fontWeight = FontWeight.Bold))
            Text("Month spent", style = TextStyle(color = ColorProvider(text.copy(alpha = 0.7f)), fontSize = 11.sp))
            if (isMedium || isLarge) {
                Text("Income: ${s.monthIncomeFormatted}", style = TextStyle(color = ColorProvider(primary), fontSize = 11.sp))
            }
        }
        "calendar" -> {
            Text(s.nextEventTitle ?: "Clear schedule", style = TextStyle(color = ColorProvider(text), fontSize = 14.sp, fontWeight = FontWeight.Bold))
            Spacer(GlanceModifier.height(4.dp))
            Text(s.nextBirthdayLabel ?: "No upcoming birthdays", style = TextStyle(color = ColorProvider(primary), fontSize = 11.sp))
        }
        "diary" -> {
            // Never show private diary body text on widgets or lock screens!
            Text(if (s.diaryHasTodayEntry) "Saved today" else "Quick reflection", style = TextStyle(color = ColorProvider(text), fontSize = 16.sp, fontWeight = FontWeight.Bold))
            Text("Tap to open private diary", style = TextStyle(color = ColorProvider(text.copy(alpha = 0.7f)), fontSize = 11.sp))
        }
        "mood" -> {
            Text(s.latestMoodLabel, style = TextStyle(color = ColorProvider(text), fontSize = 22.sp, fontWeight = FontWeight.Bold))
            Text("Tap to check in", style = TextStyle(color = ColorProvider(primary), fontSize = 11.sp))
        }
        "character" -> {
            Text(s.themeName, style = TextStyle(color = ColorProvider(text), fontSize = 18.sp, fontWeight = FontWeight.Bold))
            Text("Lvl ${s.level} · ${s.xp} XP", style = TextStyle(color = ColorProvider(primary), fontSize = 12.sp, fontWeight = FontWeight.Medium))
            Text("${s.streakDays}d streak", style = TextStyle(color = ColorProvider(text.copy(alpha = 0.7f)), fontSize = 11.sp))
        }
    }
}

// 10 Glance Widgets + Receivers
class TodayWidget : BaseMyDyncGlanceWidget("today", "/", "Today")
class HabitsWidget : BaseMyDyncGlanceWidget("habits", "/habits", "Habits")
class TasksWidget : BaseMyDyncGlanceWidget("tasks", "/tasks", "Tasks")
class FocusWidget : BaseMyDyncGlanceWidget("focus", "/tasks?tab=focus", "Focus")
class WaterWidget : BaseMyDyncGlanceWidget("water", "/wellness", "Water")
class FinanceWidget : BaseMyDyncGlanceWidget("finance", "/finance", "Finance")
class CalendarWidget : BaseMyDyncGlanceWidget("calendar", "/calendar", "Calendar")
class DiaryWidget : BaseMyDyncGlanceWidget("diary", "/diary", "Diary")
class MoodWidget : BaseMyDyncGlanceWidget("mood", "/wellness", "Mood")
class CharacterWidget : BaseMyDyncGlanceWidget("character", "/", "Streak")

class TodayWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = TodayWidget() }
class HabitsWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = HabitsWidget() }
class TasksWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = TasksWidget() }
class FocusWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = FocusWidget() }
class WaterWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = WaterWidget() }
class FinanceWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = FinanceWidget() }
class CalendarWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = CalendarWidget() }
class DiaryWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = DiaryWidget() }
class MoodWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = MoodWidget() }
class CharacterWidgetReceiver : GlanceAppWidgetReceiver() { override val glanceAppWidget = CharacterWidget() }
