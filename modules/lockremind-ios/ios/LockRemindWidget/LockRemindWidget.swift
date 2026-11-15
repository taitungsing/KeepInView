import SwiftUI
import WidgetKit

struct LockRemindWidgetEntry: TimelineEntry {
  let date: Date
  let displayMode: String
  let items: [LockRemindWidgetItem]
}

struct LockRemindWidgetItem: Identifiable {
  let id: String
  let text: String
  let symbol: String
  let time: String
}

struct LockRemindWidgetProvider: TimelineProvider {
  func placeholder(in context: Context) -> LockRemindWidgetEntry {
    LockRemindWidgetEntry(date: Date(), displayMode: "SYMBOL", items: [LockRemindWidgetItem(id: "placeholder", text: "提醒事项", symbol: "•", time: "未设时间")])
  }

  func getSnapshot(in context: Context, completion: @escaping (LockRemindWidgetEntry) -> Void) {
    completion(placeholder(in: context))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<LockRemindWidgetEntry>) -> Void) {
    let entry = placeholder(in: context)
    completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(15 * 60))))
  }
}

struct LockRemindWidgetView: View {
  @Environment(\.widgetFamily) private var family
  let entry: LockRemindWidgetProvider.Entry

  var body: some View {
    VStack(alignment: .leading, spacing: 5) {
      ForEach(entry.items.prefix(family == .accessoryInline ? 1 : 3)) { item in
        if entry.displayMode == "SYMBOL" {
          Text("\(item.symbol)  \(item.time)")
        } else if entry.displayMode == "TEXT" {
          Text("\(item.text)  \(item.time)")
        } else {
          Text("\(item.symbol)  \(item.text)")
        }
      }
    }
    .font(.caption)
    .widgetURL(URL(string: "lockremind://reminders"))
    .containerBackground(.fill.tertiary, for: .widget)
  }
}

struct LockRemindWidget: Widget {
  let kind = "LockRemindWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: LockRemindWidgetProvider()) { entry in
      LockRemindWidgetView(entry: entry)
    }
    .configurationDisplayName("锁屏提醒")
    .description("在锁屏上查看隐私投影后的提醒事项。")
    .supportedFamilies([.accessoryInline, .accessoryCircular, .accessoryRectangular])
  }
}

@main
struct LockRemindWidgetBundle: WidgetBundle {
  var body: some Widget {
    LockRemindWidget()
  }
}
