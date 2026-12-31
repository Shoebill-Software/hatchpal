import SwiftUI
import WidgetKit

/// The egg in its nest or the animal, drawn by `scripts/widget/render-art.cjs` from the app's own artwork.
struct NestPicture: View {
    let name: String
    var faded = false

    var body: some View {
        picture
            .scaledToFit()
            .opacity(faded ? 0.5 : 1)
            .saturation(faded ? 0.15 : 1)
            .accessibilityHidden(true)
    }

    @ViewBuilder private var picture: some View {
        #if os(iOS)
        if #available(iOS 18.0, *) {
            // Keeps its colours when the home screen is tinted.
            image.resizable().widgetAccentedRenderingMode(.fullColor)
        } else {
            image.resizable()
        }
        #else
        image.resizable()
        #endif
    }

    /// Only a few adults have a picture of their own for the male.
    private var image: Image {
        let options = [name, name.replacingOccurrences(of: "-male", with: "")]
        return Image(options.first(where: Self.exists) ?? "nest-empty")
    }

    private static func exists(_ name: String) -> Bool {
        #if os(iOS)
        return UIImage(named: name) != nil
        #else
        return NSImage(named: name) != nil
        #endif
    }
}

/// The one thing that matters right now, with the symbol the app uses for it.
private struct FooterLine: View {
    @Environment(\.ink) private var ink
    let frame: WidgetFrame

    var body: some View {
        if let footer = frame.footer {
            HStack(spacing: 5) {
                if let glyph {
                    Glyph(kind: glyph, color: color)
                }
                Text(footer)
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(color)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
        }
    }

    private var glyph: Glyph.Kind? {
        switch frame.footerKind {
        case "wish": return .heart
        case "note": return .quill
        case "care": return frame.phase == "growing" ? .bowl : nil
        default: return nil
        }
    }

    private var color: Color {
        switch frame.footerKind {
        case "wish": return ink.rose
        case "care": return ink.warning
        case "note": return ink.action
        default: return ink.muted
        }
    }
}

private struct Reading: View {
    @Environment(\.ink) private var ink
    let glyph: Glyph.Kind
    let tint: Color
    let value: String
    let label: String
    let fine: Bool

    var body: some View {
        HStack(spacing: 5) {
            Glyph(kind: glyph, color: tint, size: 15)
            VStack(alignment: .leading, spacing: 0) {
                Text(value)
                    .font(.footnote.weight(.semibold).monospacedDigit())
                    .foregroundStyle(ink.text)
                Text(label)
                    .font(.caption2)
                    .foregroundStyle(fine ? ink.muted : ink.warning)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct SmallNest: View {
    @Environment(\.ink) private var ink
    let payload: WidgetPayload
    let frame: WidgetFrame

    var body: some View {
        VStack(spacing: 2) {
            NestPicture(name: frame.pictureName(for: payload), faded: frame.phase == "unviable")
                .padding(.horizontal, 14)
                .padding(.vertical, 3)
                .background(Wash(color: ink.honey, seed: 9))
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            Text(payload.nickname)
                .font(.system(.subheadline, design: .serif).weight(.bold))
                .foregroundStyle(ink.text)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .layoutPriority(1)
            Text(frame.headline)
                .font(.caption2.weight(.medium))
                .foregroundStyle(frame.phase == "ready" ? ink.action : ink.muted)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .layoutPriority(1)
            FooterLine(frame: frame)
                .layoutPriority(1)
        }
    }
}

private struct MediumNest: View {
    @Environment(\.ink) private var ink
    let payload: WidgetPayload
    let frame: WidgetFrame

    private var isEgg: Bool { frame.phase == "incubating" || frame.phase == "ready" }

    private var message: String {
        frame.phase == "unviable" ? payload.unviableBody : frame.detail
    }

    var body: some View {
        HStack(spacing: 14) {
            NestPicture(name: frame.pictureName(for: payload), faded: frame.phase == "unviable")
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .frame(maxWidth: 124, maxHeight: .infinity)
                .background(Wash(color: ink.honey, seed: 9))
            // The weather goes first when large text needs the room.
            ViewThatFits(in: .vertical) {
                story(showsDetail: true, showsTwig: true)
                story(showsDetail: false, showsTwig: true)
                story(showsDetail: false, showsTwig: false)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        }
    }

    private func story(showsDetail: Bool, showsTwig: Bool) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            VStack(alignment: .leading, spacing: 0) {
                Text(payload.nickname)
                    .font(.system(.headline, design: .serif).weight(.bold))
                    .foregroundStyle(ink.text)
                Text(frame.phase == "unviable" ? payload.unviableTitle : frame.headline)
                    .font(.caption.weight(.medium))
                    .foregroundStyle(frame.phase == "ready" ? ink.action : ink.muted)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            if showsTwig, isEgg || frame.phase == "growing" {
                GrowthTwig(progress: frame.progress)
            }
            if isEgg {
                HStack(spacing: 8) {
                    Reading(glyph: .sun, tint: ink.sun, value: frame.temperatureText, label: frame.warmthLabel, fine: frame.warmthOptimal)
                    Reading(glyph: .drop, tint: ink.water, value: frame.humidityText, label: frame.humidityLabel, fine: frame.humidityOptimal)
                }
            }
            if showsDetail || !isEgg {
                Text(message)
                    .font(.caption2)
                    .foregroundStyle(ink.muted)
                    .lineLimit(isEgg ? 1 : 3)
                    .minimumScaleFactor(0.8)
                    .fixedSize(horizontal: false, vertical: true)
            }
            FooterLine(frame: frame)
        }
    }
}

private struct EmptyNest: View {
    @Environment(\.ink) private var ink
    let compact: Bool
    let payload: WidgetPayload?

    private var title: String { payload?.emptyTitle ?? String(localized: "empty.title") }
    private var detail: String { payload?.emptyBody ?? String(localized: "empty.body") }

    var body: some View {
        let layout = compact ? AnyLayout(VStackLayout(spacing: 6)) : AnyLayout(HStackLayout(spacing: 14))
        layout {
            NestPicture(name: "nest-empty")
                .padding(12)
                .frame(maxWidth: compact ? .infinity : 124, maxHeight: .infinity)
                .background(Wash(color: ink.honey, seed: 9))
            VStack(alignment: compact ? .center : .leading, spacing: 3) {
                Text(title)
                    .font(.system(compact ? .footnote : .headline, design: .serif).weight(.bold))
                    .foregroundStyle(ink.text)
                    .lineLimit(2)
                if !compact {
                    Text(detail)
                        .font(.caption)
                        .foregroundStyle(ink.muted)
                }
            }
            .multilineTextAlignment(compact ? .center : .leading)
            .minimumScaleFactor(0.7)
            .frame(maxWidth: .infinity, alignment: compact ? .center : .leading)
            .layoutPriority(compact ? 1 : 0)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(title). \(detail)")
    }
}

struct NestContent: View {
    let entry: HatchPalEntry
    let compact: Bool

    var body: some View {
        if let payload = entry.payload, let frame = entry.frame, payload.phase != "empty" {
            Group {
                if compact {
                    SmallNest(payload: payload, frame: frame)
                } else {
                    MediumNest(payload: payload, frame: frame)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(frame.accessibilityLabel)
        } else {
            EmptyNest(compact: compact, payload: entry.payload)
        }
    }
}

struct HatchPalWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.colorScheme) private var systemScheme
    let entry: HatchPalEntry

    /// The app has its own light and dark setting. The widget follows it.
    private var ink: NestInk {
        switch entry.payload?.appearance {
        case "light": return NestInk(dark: false)
        case "dark": return NestInk(dark: true)
        default: return NestInk(dark: systemScheme == .dark)
        }
    }

    var body: some View {
        NestContent(entry: entry, compact: family != .systemMedium)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .environment(\.ink, ink)
            .widgetURL(link)
            .modifier(NestCanvas(color: ink.canvas))
    }

    private var link: URL? {
        guard let payload = entry.payload, !payload.petId.isEmpty, payload.petId != "preview" else {
            return URL(string: "hatchpal://")
        }
        let id = payload.petId.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? payload.petId
        return URL(string: "hatchpal://\(payload.phase == "growing" ? "rearing" : "cradle")/\(id)")
    }
}

private struct NestCanvas: ViewModifier {
    let color: Color

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content.containerBackground(color, for: .widget)
        } else {
            content.padding(16).background(color)
        }
    }
}
