import WidgetKit
import SwiftUI

/**
 * MyDync iOS WidgetKit Extension (SwiftUI).
 * Covers ALL 10 widget types across Home Screen (.systemSmall, .systemMedium, .systemLarge)
 * AND Lock Screen (.accessoryCircular, .accessoryRectangular, .accessoryInline).
 *
 * PRIVACY:
 * - Reads shared offline App Group UserDefaults (`group.com.mydync.app`).
 * - Finance amounts and Diary details are strictly hidden on the Lock Screen via
 *   `.privacySensitive()` and explicit accessory family redaction!
 */

struct MyDyncSnapshot: Codable {
    var dateLabel: String = "Today"
    var themeName: String = "MyDync"
    var themeBg: String = "#0B0D14"
    var themeSurface: String = "#141824"
    var themePrimary: String = "#6366F1"
    var themeText: String = "#F8FAFC"
    var lifeScore: Int = 0
    var habitsDone: Int = 0
    var habitsTotal: Int = 0
    var streakDays: Int = 0
    var tasksRemaining: Int = 0
    var topTasks: [String] = []
    var focusMinutesToday: Int = 0
    var focusActiveLabel: String? = nil
    var waterMl: Int = 0
    var waterGoalMl: Int = 2500
    var monthSpentFormatted: String = "—"
    var monthIncomeFormatted: String = "—"
    var nextEventTitle: String? = nil
    var nextBirthdayLabel: String? = nil
    var diaryHasTodayEntry: Bool = false
    var latestMoodLabel: String = "Log mood"
    var level: Int = 1
    var xp: Int = 0

    static func load() -> MyDyncSnapshot {
        guard
            let defaults = UserDefaults(suiteName: "group.com.mydync.app"),
            let data = defaults.data(forKey: "mydync-widget-snapshot"),
            let decoded = try? JSONDecoder().decode(MyDyncSnapshot.self, from: data)
        else { return MyDyncSnapshot() }
        return decoded
    }
}

struct MyDyncEntry: TimelineEntry {
    let date: Date
    let snapshot: MyDyncSnapshot
}

struct MyDyncProvider: TimelineProvider {
    func placeholder(in context: Context) -> MyDyncEntry {
        MyDyncEntry(date: .now, snapshot: MyDyncSnapshot())
    }
    func getSnapshot(in context: Context, completion: @escaping (MyDyncEntry) -> Void) {
        completion(MyDyncEntry(date: .now, snapshot: MyDyncSnapshot.load()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<MyDyncEntry>) -> Void) {
        let entry = MyDyncEntry(date: .now, snapshot: MyDyncSnapshot.load())
        let next = Calendar.current.date(byAdding: .minute, value: 15, to: .now) ?? .now.addingTimeInterval(900)
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}

enum MyDyncWidgetKind: String, CaseIterable {
    case today, habits, tasks, focus, water, finance, calendar, diary, mood, character

    var title: String {
        switch self {
        case .today: return "Today"
        case .habits: return "Habits"
        case .tasks: return "Tasks"
        case .focus: return "Focus"
        case .water: return "Water"
        case .finance: return "Finance"
        case .calendar: return "Calendar"
        case .diary: return "Diary"
        case .mood: return "Mood"
        case .character: return "Streak"
        }
    }

    var deepLink: URL {
        switch self {
        case .today, .character: return URL(string: "com.mydync.app://open/")!
        case .habits: return URL(string: "com.mydync.app://open/habits")!
        case .tasks: return URL(string: "com.mydync.app://open/tasks")!
        case .focus: return URL(string: "com.mydync.app://open/tasks?tab=focus")!
        case .water, .mood: return URL(string: "com.mydync.app://open/wellness")!
        case .finance: return URL(string: "com.mydync.app://open/finance")!
        case .calendar: return URL(string: "com.mydync.app://open/calendar")!
        case .diary: return URL(string: "com.mydync.app://open/diary")!
        }
    }

    var allowedOnLockScreen: Bool {
        // Strictly hide Finance & Diary details on the Lock Screen!
        return self != .finance && self != .diary
    }
}

extension Color {
    init(hex: String) {
        let clean = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: clean).scanHexInt64(&int)
        let r = Double((int >> 16) & 0xFF) / 255
        let g = Double((int >> 8) & 0xFF) / 255
        let b = Double(int & 0xFF) / 255
        self.init(red: r, green: g, blue: b)
    }
}

struct MyDyncWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: MyDyncEntry
    let kind: MyDyncWidgetKind

    var body: some View {
        let s = entry.snapshot
        let primary = Color(hex: s.themePrimary)
        let bg = Color(hex: s.themeBg)
        let text = Color(hex: s.themeText)

        switch family {
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                VStack(spacing: 1) {
                    Text(kind.title.prefix(3).uppercased()).font(.system(size: 8, weight: .bold))
                    Text(primaryMetric(s)).font(.system(size: 13, weight: .bold))
                }
            }
            .widgetURL(kind.deepLink)

        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Text(kind.title.uppercased()).font(.system(size: 9, weight: .bold))
                if kind == .finance || kind == .diary {
                    Text("Open MyDync to view").font(.caption2)
                } else {
                    Text(primaryMetric(s)).font(.headline.bold())
                    Text(secondaryMetric(s)).font(.caption2).lineLimit(1)
                }
            }
            .widgetURL(kind.deepLink)

        case .accessoryInline:
            Text("\(kind.title): \(kind.allowedOnLockScreen ? primaryMetric(s) : "Private")")
                .widgetURL(kind.deepLink)

        default:
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(kind.title.uppercased())
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(primary)
                    Spacer()
                    if family != .systemSmall {
                        Text(s.dateLabel)
                            .font(.system(size: 10))
                            .foregroundStyle(text.opacity(0.65))
                    }
                }
                Text(primaryMetric(s))
                    .font(.system(size: family == .systemSmall ? 22 : 26, weight: .bold))
                    .foregroundStyle(text)
                    .minimumScaleFactor(0.7)
                    .privacySensitive(kind == .finance || kind == .diary)

                Text(secondaryMetric(s))
                    .font(.caption)
                    .foregroundStyle(text.opacity(0.75))
                    .lineLimit(family == .systemLarge ? 4 : 2)
                    .privacySensitive(kind == .finance || kind == .diary)

                if family == .systemLarge && kind == .today && !s.topTasks.isEmpty {
                    Divider().opacity(0.2)
                    ForEach(s.topTasks.prefix(3), id: \.self) { t in
                        Text("○ \(t)").font(.caption).foregroundStyle(text.opacity(0.9))
                    }
                }
                Spacer(minLength: 0)
            }
            .padding(14)
            .containerBackground(bg, for: .widget)
            .widgetURL(kind.deepLink)
        }
    }

    private func primaryMetric(_ s: MyDyncSnapshot) -> String {
        switch kind {
        case .today: return "\(s.lifeScore)"
        case .habits: return "\(s.habitsDone)/\(s.habitsTotal)"
        case .tasks: return "\(s.tasksRemaining) open"
        case .focus: return "\(s.focusMinutesToday)m"
        case .water: return "\(s.waterMl) ml"
        case .finance: return s.monthSpentFormatted
        case .calendar: return s.nextEventTitle ?? "Clear day"
        case .diary: return s.diaryHasTodayEntry ? "Saved" : "Write"
        case .mood: return s.latestMoodLabel
        case .character: return "Lvl \(s.level)"
        }
    }

    private func secondaryMetric(_ s: MyDyncSnapshot) -> String {
        switch kind {
        case .today: return "Habits \(s.habitsDone)/\(s.habitsTotal) · Water \(s.waterMl)ml"
        case .habits: return "\(s.streakDays)d streak"
        case .tasks: return s.topTasks.first ?? "All caught up"
        case .focus: return s.focusActiveLabel ?? "Tap to start focus"
        case .water: return "Goal \(s.waterGoalMl) ml"
        case .finance: return "Income: \(s.monthIncomeFormatted)"
        case .calendar: return s.nextBirthdayLabel ?? "No upcoming birthdays"
        case .diary: return "Private reflection"
        case .mood: return "Tap to check in"
        case .character: return "\(s.themeName) · \(s.streakDays)d streak · \(s.xp) XP"
        }
    }
}

@main
struct MyDyncWidgetBundle: WidgetBundle {
    var body: some Widget {
        MyDyncGenericWidget(kindKey: .today)
        MyDyncGenericWidget(kindKey: .habits)
        MyDyncGenericWidget(kindKey: .tasks)
        MyDyncGenericWidget(kindKey: .focus)
        MyDyncGenericWidget(kindKey: .water)
        MyDyncGenericWidget(kindKey: .finance)
        MyDyncGenericWidget(kindKey: .calendar)
        MyDyncGenericWidget(kindKey: .diary)
        MyDyncGenericWidget(kindKey: .mood)
        MyDyncGenericWidget(kindKey: .character)
    }
}

struct MyDyncGenericWidget: Widget {
    let kindKey: MyDyncWidgetKind
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "com.mydync.widget.\(kindKey.rawValue)", provider: MyDyncProvider()) { entry in
            MyDyncWidgetView(entry: entry, kind: kindKey)
        }
        .configurationDisplayName("MyDync · \(kindKey.title)")
        .description("Live offline \(kindKey.title.lowercased()) widget matched to your active theme.")
        .supportedFamilies(
            kindKey.allowedOnLockScreen
                ? [.systemSmall, .systemMedium, .systemLarge, .accessoryCircular, .accessoryRectangular, .accessoryInline]
                : [.systemSmall, .systemMedium, .systemLarge]
        )
    }
}
