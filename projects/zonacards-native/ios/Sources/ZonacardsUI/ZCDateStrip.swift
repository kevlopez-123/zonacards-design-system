import SwiftUI
import ZonacardsTokens

private let zcStripCalendar: Calendar = {
    var c = Calendar(identifier: .gregorian)
    c.timeZone = TimeZone(identifier: "UTC")!
    return c
}()

private func zcStripDate(_ iso: String) -> Date {
    let p = iso.split(separator: "-").compactMap { Int($0) }
    return zcStripCalendar.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) ?? Date()
}

/// Mes abreviado en mayúsculas y sin punto ("NOV", "DIC").
private func zcStripMonth(_ iso: String, lang: String) -> String {
    let f = DateFormatter()
    f.locale = Locale(identifier: lang == "en" ? "en_US" : "es_PE")
    f.timeZone = TimeZone(identifier: "UTC")
    f.dateFormat = "MMM"
    return f.string(from: zcStripDate(iso)).replacingOccurrences(of: ".", with: "").uppercased()
}

/// Elegir un día en una tira horizontal (`zc-date-strip`): mes abreviado (11 pt) y número, con flechas que pasan de a `days` días.
/// Para fechas cercanas (entrega, canje, agenda); para fechas lejanas, `ZCDateField`. Cada día es un botón de 56 pt de alto con la fecha completa
/// como nombre. Hoy lleva fondo `surface2`; el elegido, `primary`. Deshabilita lo que sale de [min, max] o `unavailable`. En teléfonos angostos usa 5.
public struct ZCDateStrip: View {
    @Environment(\.zcTheme) private var theme
    @State private var start: String?
    private let value: Binding<String?>
    private let label: String
    private let today: String
    private let minDate: String?
    private let maxDate: String?
    private let unavailable: ((String) -> Bool)?
    private let days: Int
    private let lang: String

    public init(_ label: String, value: Binding<String?>, today: String = ZCDates.todayIso(), min: String? = nil, max: String? = nil,
                unavailable: ((String) -> Bool)? = nil, days: Int = 5, lang: String = "es") {
        self.label = label
        self.value = value
        self.today = today
        self.minDate = min
        self.maxDate = max
        self.unavailable = unavailable
        self.days = Swift.max(1, days)
        self.lang = lang
    }

    private func off(_ d: String) -> Bool { (minDate.map { d < $0 } ?? false) || (maxDate.map { d > $0 } ?? false) || (unavailable?(d) ?? false) }
    private func clampStart(_ d: String) -> String { if let m = minDate, d < m { return m }; return d }
    private var first: String { start ?? clampStart(value.wrappedValue ?? today) }
    private var visible: [String] { (0..<days).map { ZCDates.addDays(first, $0) } }
    private var canPrev: Bool { minDate.map { ZCDates.addDays(first, -1) >= $0 } ?? true }
    private var canNext: Bool { maxDate.map { ZCDates.addDays(first, days) <= $0 } ?? true }

    private func shift(_ dir: Int) {
        let next = ZCDates.addDays(first, dir * days)
        start = (dir < 0 && minDate != nil && next < minDate!) ? minDate : next
    }

    public var body: some View {
        let c = theme.colors
        HStack(spacing: 4) {
            ZCIconButton(.sAltArrowLeft, label: ZCString.text("ui.diasAnteriores"), small: true) { shift(-1) }.disabled(!canPrev)
            HStack(spacing: 4) {
                ForEach(visible, id: \.self) { d in dayButton(d) }
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(label)
            ZCIconButton(.sAltArrowRight, label: ZCString.text("ui.diasSiguientes"), small: true) { shift(1) }.disabled(!canNext)
        }
        .padding(8)
        .background(c.surface, in: RoundedRectangle(cornerRadius: theme.shape.card, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: theme.shape.card, style: .continuous).strokeBorder(c.border, lineWidth: 1))
        .onChange(of: value.wrappedValue) { _, v in
            if let v, !visible.contains(v) { start = clampStart(v) }
        }
    }

    @ViewBuilder private func dayButton(_ d: String) -> some View {
        let c = theme.colors
        let on = d == value.wrappedValue
        let disabled = off(d)
        Button { value.wrappedValue = d } label: {
            VStack(spacing: 0) {
                Text(zcStripMonth(d, lang: lang)).font(.zc(ZCType.tiny, theme: theme)).foregroundStyle(on ? c.onPrimary : c.textMuted)
                Text(String(Int(d.suffix(2)) ?? 0)).font(.zc(ZCType.body, theme: theme).weight(ZCWeight.medium)).monospacedDigit()
                    .foregroundStyle(on ? c.onPrimary : (disabled ? c.textSubtle : c.text))
            }
            .frame(maxWidth: .infinity, minHeight: 56)
            .background(on ? c.primary : (d == today ? c.surface2 : .clear), in: RoundedRectangle(cornerRadius: ZCRadius.ms, style: .continuous))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(disabled)
        .opacity(disabled ? ZCOpacity.disabled : 1)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(ZCDates.format(zcStripDate(d), .full, lang: lang, timeZone: "UTC"))
        .accessibilityAddTraits(on ? [.isButton, .isSelected] : [.isButton])
    }
}
