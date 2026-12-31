import SwiftUI

/// The nest palette of the app, see `src/constants/nest.ts` and `useInk`.
struct NestInk {
    let dark: Bool

    var canvas: Color { pick(0xF7F3E7, 0x102422) }
    var text: Color { pick(0x203E36, 0xFFF6DE) }
    var muted: Color { pick(0x586C60, 0xB5C8BA) }
    var action: Color { pick(0x185C49, 0xFFCD79) }
    var honey: Color { pick(0xC68123, 0xFFCB70) }
    var warning: Color { pick(0xA74C23, 0xE0A15A) }
    var rose: Color { pick(0xB93659, 0xFF9EAE) }
    var bark: Color { pick(0x94704A, 0xA98A62) }
    var leaf: Color { pick(0x4F7F62, 0x7FB594) }
    var sun: Color { pick(0xA9731C, 0xF0C878) }
    var water: Color { pick(0x2F759F, 0x9CD3F0) }

    private func pick(_ light: Int, _ night: Int) -> Color {
        let value = dark ? night : light
        return Color(
            red: Double((value >> 16) & 0xFF) / 255,
            green: Double((value >> 8) & 0xFF) / 255,
            blue: Double(value & 0xFF) / 255
        )
    }
}

private struct NestInkKey: EnvironmentKey {
    static let defaultValue = NestInk(dark: false)
}

extension EnvironmentValues {
    var ink: NestInk {
        get { self[NestInkKey.self] }
        set { self[NestInkKey.self] = newValue }
    }
}

/// Repeatable noise in -1...1, the same as in `inkShapes.ts`.
private func noise(_ seed: Double, _ step: Double) -> Double {
    let value = sin(seed * 127.1 + step * 311.7) * 43758.5453
    return (value - value.rounded(.down)) * 2 - 1
}

private func inkLine(_ points: [CGPoint], closed: Bool = false) -> Path {
    var path = Path()
    let count = points.count
    guard count > 1 else { return path }
    func at(_ index: Int) -> CGPoint {
        closed ? points[(index + count) % count] : points[min(count - 1, max(0, index))]
    }
    path.move(to: points[0])
    for index in 0..<(closed ? count : count - 1) {
        let (before, from, to, after) = (at(index - 1), at(index), at(index + 1), at(index + 2))
        path.addCurve(
            to: to,
            control1: CGPoint(x: from.x + (to.x - before.x) / 6, y: from.y + (to.y - before.y) / 6),
            control2: CGPoint(x: to.x - (after.x - from.x) / 6, y: to.y - (after.y - from.y) / 6)
        )
    }
    if closed { path.closeSubpath() }
    return path
}

/// A dab of watercolour: three thin layers, each a little further in, like `Wash` in the app.
struct Wash: View {
    @Environment(\.ink) private var ink
    let color: Color
    var seed: Double = 1

    var body: some View {
        Canvas { context, size in
            for inset in [0, 2.6, 5.6] {
                context.fill(outline(size, inset: inset), with: .color(color.opacity(ink.dark ? 0.06 : 0.09)))
            }
        }
        .accessibilityHidden(true)
    }

    private func outline(_ size: CGSize, inset: Double) -> Path {
        let wobble = min(7, min(size.width, size.height) * 0.065)
        let count = 14
        let points = (0..<count).map { index -> CGPoint in
            let angle = Double(index) / Double(count) * 2 * .pi
            let drift = noise(seed, Double(index)) * wobble - inset - wobble
            // Between a circle and a box, so wide dabs stay full at the corners.
            let (c, s) = (cos(angle), sin(angle))
            let round = pow(pow(abs(c), 2.6) + pow(abs(s), 2.6), -1 / 2.6)
            return CGPoint(
                x: size.width / 2 + c * round * (size.width / 2 + drift),
                y: size.height / 2 + s * round * (size.height / 2 + drift)
            )
        }
        return inkLine(points, closed: true)
    }
}

/// Progress as a growing twig: bark and leaves up to today, bare buds for what is still to come.
struct GrowthTwig: View {
    @Environment(\.ink) private var ink
    let progress: Double

    var body: some View {
        Canvas { context, size in
            let middle = size.height / 2
            let (start, end) = (3.0, size.width - 5)
            let tip = start + (end - start) * min(1, max(0, progress))
            func height(_ x: Double) -> Double {
                middle + sin(x / 47 + 1) * 1.3 + sin(x / 19 + 2.3) * 0.7
            }
            func stroke(to: Double) -> Path {
                let steps = max(2, Int(((to - start) / 16).rounded(.up)))
                return inkLine((0...steps).map { step in
                    let x = start + (to - start) * Double(step) / Double(steps)
                    return CGPoint(x: x, y: height(x))
                })
            }
            context.stroke(
                stroke(to: end),
                with: .color(ink.bark.opacity(0.4)),
                style: StrokeStyle(lineWidth: 1.2, lineCap: .round, dash: [1, 4])
            )
            if tip - start > 3 {
                context.stroke(stroke(to: tip), with: .color(ink.bark), style: StrokeStyle(lineWidth: 2, lineCap: .round))
            }
            let count = max(4, Int((size.width / 24).rounded()))
            for index in 0..<count {
                let share = (Double(index) + 0.6) / Double(count)
                let x = start + (end - start) * share
                let up = index % 2 == 0
                if share > progress {
                    let bud = CGRect(x: x - 1.3, y: height(x) + (up ? -3 : 3) - 1.3, width: 2.6, height: 2.6)
                    context.fill(Path(ellipseIn: bud), with: .color(ink.bark.opacity(0.5)))
                    continue
                }
                let leaf = Leaf.path(at: CGPoint(x: x, y: height(x) + (up ? -1 : 1)), degrees: up ? -50 : 50, length: 8)
                context.fill(leaf, with: .color(ink.leaf.opacity(0.5)))
                context.stroke(leaf, with: .color(ink.leaf), lineWidth: 1)
            }
            context.fill(Path(ellipseIn: CGRect(x: tip - 3, y: height(tip) - 3.6, width: 6, height: 7.2)), with: .color(ink.honey))
        }
        .frame(height: 18)
        .accessibilityHidden(true)
    }
}

private enum Leaf {
    static func path(at root: CGPoint, degrees: Double, length: Double) -> Path {
        let angle = degrees * .pi / 180
        func point(_ along: Double, _ across: Double) -> CGPoint {
            CGPoint(
                x: root.x + along * cos(angle) - across * sin(angle),
                y: root.y + along * sin(angle) + across * cos(angle)
            )
        }
        var path = Path()
        path.move(to: root)
        path.addQuadCurve(to: point(length, 0), control: point(length * 0.4, -length * 0.32))
        path.addQuadCurve(to: root, control: point(length * 0.45, length * 0.32))
        path.closeSubpath()
        return path
    }
}

/// The small hand-drawn symbols of the app, on a 24-point grid.
struct Glyph: View {
    enum Kind {
        case heart, quill, sun, drop, bowl
    }

    let kind: Kind
    let color: Color
    var size: CGFloat = 12

    var body: some View {
        Canvas { context, canvas in
            context.scaleBy(x: canvas.width / 24, y: canvas.height / 24)
            let pen = StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round)
            var shape = Path()
            var lines = Path()
            func p(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: x, y: y) }
            switch kind {
            case .heart:
                shape.move(to: p(12, 21))
                shape.addCurve(to: p(2, 8.5), control1: p(8, 18), control2: p(2, 14))
                shape.addCurve(to: p(12, 6), control1: p(2, 3), control2: p(8, 1))
                shape.addCurve(to: p(22, 8.5), control1: p(16, 1), control2: p(22, 3))
                shape.addCurve(to: p(12, 21), control1: p(22, 14), control2: p(16, 18))
                context.fill(shape, with: .color(color))
                return
            case .quill:
                shape.move(to: p(6.5, 17))
                shape.addCurve(to: p(21, 3), control1: p(5.5, 9.5), control2: p(11, 3.5))
                shape.addCurve(to: p(6.5, 17), control1: p(21, 11), control2: p(15.5, 17.5))
                lines.move(to: p(3, 21.5))
                lines.addCurve(to: p(15.5, 8), control1: p(6, 15.5), control2: p(10, 11))
            case .sun:
                shape.addEllipse(in: CGRect(x: 7, y: 7, width: 10, height: 10))
                for step in 0..<8 {
                    let angle = Double(step) * .pi / 4
                    lines.move(to: p(12 + cos(angle) * 8, 12 + sin(angle) * 8))
                    lines.addLine(to: p(12 + cos(angle) * 10.8, 12 + sin(angle) * 10.8))
                }
            case .drop:
                shape.move(to: p(12, 2.5))
                shape.addCurve(to: p(12, 21.5), control1: p(17, 9), control2: p(24, 20.5))
                shape.addCurve(to: p(12, 2.5), control1: p(0, 20.5), control2: p(7, 9))
            case .bowl:
                shape.move(to: p(2.5, 12))
                shape.addLine(to: p(21.5, 12))
                shape.addCurve(to: p(2.5, 12), control1: p(20, 23), control2: p(4, 23))
                lines.move(to: p(7, 8))
                lines.addLine(to: p(8, 5))
                lines.move(to: p(12.5, 8))
                lines.addLine(to: p(13.5, 4))
            }
            context.fill(shape, with: .color(color.opacity(0.25)))
            context.stroke(shape, with: .color(color), style: pen)
            context.stroke(lines, with: .color(color), style: pen)
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}
