import SwiftUI
import WidgetKit

struct HatchPalWidget: Widget {
    let kind: String = "HatchPalWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: HatchPalTimelineProvider()) { entry in
            HatchPalWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("widget.name")
        .description("widget.description")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

@main
struct HatchPalWidgetBundle: WidgetBundle {
    var body: some Widget {
        HatchPalWidget()
    }
}
