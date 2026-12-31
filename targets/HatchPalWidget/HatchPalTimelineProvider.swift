import Foundation
import WidgetKit

struct WidgetFrame: Codable, Equatable {
    let atEpoch: Int
    let phase: String
    let headline: String
    let detail: String
    let footer: String?
    /// Missing in data written by an app version before this widget.
    let footerKind: String?
    let picture: String?
    let progressPct: Double
    let temperatureText: String
    let warmthLabel: String
    let warmthOptimal: Bool
    let humidityText: String
    let humidityLabel: String
    let humidityOptimal: Bool
    let inSweetSpot: Bool
    let onStrike: Bool
    let pipped: Bool
    let accessibilityLabel: String

    var progress: Double {
        min(1, max(0, progressPct))
    }

    func pictureName(for payload: WidgetPayload) -> String {
        picture ?? "nest-\(payload.speciesId)"
    }
}

struct WidgetPayload: Codable, Equatable {
    let phase: String
    let petId: String
    let speciesId: String
    let nickname: String
    let commonName: String
    let clutchLabel: String?
    let hearts: Int
    let appearance: String?
    let warmthTitle: String
    let humidityTitle: String
    let emptyTitle: String
    let emptyBody: String
    let unviableTitle: String
    let unviableBody: String
    let hatchedDetail: String
    let frames: [WidgetFrame]

    static let placeholder = WidgetPayload(
        phase: "incubating",
        petId: "preview",
        speciesId: "silkie_chicken",
        nickname: "Pip",
        commonName: "",
        clutchLabel: nil,
        hearts: 0,
        appearance: nil,
        warmthTitle: "",
        humidityTitle: "",
        emptyTitle: "",
        emptyBody: "",
        unviableTitle: "",
        unviableBody: "",
        hatchedDetail: "",
        frames: [
            WidgetFrame(
                atEpoch: 0,
                phase: "incubating",
                headline: String(localized: "preview.day"),
                detail: String(localized: "preview.weather"),
                footer: String(localized: "preview.note"),
                footerKind: "note",
                picture: nil,
                progressPct: 8.0 / 21.0,
                temperatureText: "37.5°",
                warmthLabel: String(localized: "preview.optimal"),
                warmthOptimal: true,
                humidityText: "55%",
                humidityLabel: String(localized: "preview.optimal"),
                humidityOptimal: true,
                inSweetSpot: true,
                onStrike: false,
                pipped: false,
                accessibilityLabel: "Pip, \(String(localized: "preview.day"))"
            ),
        ]
    )
}

enum WidgetPayloadStore {
    static let suiteName = "group.com.shoebillsoftware.hatchpal"
    static let key = "hatchpal.widget.payload"

    static func load() -> WidgetPayload? {
        guard let defaults = UserDefaults(suiteName: suiteName) else {
            return nil
        }
        if let raw = defaults.string(forKey: key), let data = raw.data(using: .utf8) {
            return decode(data)
        }
        if let data = defaults.data(forKey: key) {
            return decode(data)
        }
        return nil
    }

    private static func decode(_ data: Data) -> WidgetPayload? {
        guard let payload = try? JSONDecoder().decode(WidgetPayload.self, from: data) else {
            return nil
        }
        return payload.phase == "empty" || !payload.frames.isEmpty ? payload : nil
    }
}

struct HatchPalEntry: TimelineEntry {
    let date: Date
    let payload: WidgetPayload?
    let frame: WidgetFrame?
}

enum HatchPalTimeline {
    static func entries(for payload: WidgetPayload?, now: Date) -> [HatchPalEntry] {
        guard let payload else {
            return [HatchPalEntry(date: now, payload: nil, frame: nil)]
        }
        if payload.phase == "empty" || payload.frames.isEmpty {
            return [HatchPalEntry(date: now, payload: payload, frame: nil)]
        }
        let nowMs = Int(now.timeIntervalSince1970 * 1000)
        let upcoming = payload.frames.sorted { $0.atEpoch < $1.atEpoch }
        let current = upcoming.last(where: { $0.atEpoch <= nowMs }) ?? upcoming[0]
        var built = [HatchPalEntry(date: now, payload: payload, frame: current)]
        for frame in upcoming where frame.atEpoch > nowMs {
            let date = Date(timeIntervalSince1970: Double(frame.atEpoch) / 1000)
            if let last = built.last?.date, date.timeIntervalSince(last) < 1 {
                continue
            }
            built.append(HatchPalEntry(date: date, payload: payload, frame: frame))
        }
        return built
    }

    static func refresh(after entries: [HatchPalEntry], now: Date) -> Date {
        let last = entries.last?.date ?? now
        return max(last.addingTimeInterval(20 * 60), now.addingTimeInterval(15 * 60))
    }
}

struct HatchPalTimelineProvider: TimelineProvider {
    func placeholder(in context: Context) -> HatchPalEntry {
        HatchPalTimeline.entries(for: .placeholder, now: Date())[0]
    }

    func getSnapshot(in context: Context, completion: @escaping (HatchPalEntry) -> Void) {
        let stored = WidgetPayloadStore.load()
        let payload = context.isPreview ? (stored ?? .placeholder) : stored
        completion(HatchPalTimeline.entries(for: payload, now: Date())[0])
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<HatchPalEntry>) -> Void) {
        let now = Date()
        let entries = HatchPalTimeline.entries(for: WidgetPayloadStore.load(), now: now)
        completion(Timeline(entries: entries, policy: .after(HatchPalTimeline.refresh(after: entries, now: now))))
    }
}
