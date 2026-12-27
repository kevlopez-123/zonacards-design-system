import SwiftUI
import ZonacardsTokens

/// Una opción de un select. `description` es una segunda línea opcional; `group` agrupa las opciones consecutivas bajo un título.
public struct ZCOption<Value: Hashable>: Identifiable {
    public var id: Value { value }
    public let value: Value
    public let label: String
    public let description: String?
    public let enabled: Bool
    public let group: String?

    public init(_ value: Value, label: String, description: String? = nil, enabled: Bool = true, group: String? = nil) {
        self.value = value
        self.label = label
        self.description = description
        self.enabled = enabled
        self.group = group
    }
}

/// Un botón de la selección por grupo: el nombre del grupo, cuántas opciones tiene y si todas están marcadas.
public struct ZCGroupButton: Sendable, Equatable {
    public let name: String
    public let total: Int
    public let all: Bool
}

/// Selección por grupo de un select múltiple (como `groupActions` de la web): con 2 grupos o más (`option.group`), un botón por grupo con su
/// cantidad marca o desmarca todas sus opciones habilitadas.
public enum ZCGroupSelection {
    public static func buttons<Value: Hashable>(_ options: [ZCOption<Value>], selected: Set<Value>) -> [ZCGroupButton] {
        var names: [String] = []
        var by: [String: [ZCOption<Value>]] = [:]
        for o in options where o.enabled {
            guard let g = o.group else { continue }
            if by[g] == nil { names.append(g) }
            by[g, default: []].append(o)
        }
        if names.count < 2 { return [] }
        return names.map { n in ZCGroupButton(name: n, total: by[n]!.count, all: by[n]!.allSatisfy { selected.contains($0.value) }) }
    }

    /// Marca todas las opciones del grupo; si ya estaban todas, las desmarca.
    public static func toggle<Value: Hashable>(_ options: [ZCOption<Value>], selected: Set<Value>, group: String) -> Set<Value> {
        let vals = Set(options.filter { $0.group == group && $0.enabled }.map { $0.value })
        return vals.isSubset(of: selected) ? selected.subtracting(vals) : selected.union(vals)
    }
}

private func zcFold(_ s: String) -> String { s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil) }

/// Lista de opciones con la lista propia del sistema (nunca `Menu` ni `Picker` con su estilo). Búsqueda desde 9 opciones.
/// Con `multiple`, filas con casilla y pie "Limpiar" y "Listo" a la derecha, sin conteo. El encabezado lo pone la hoja o la subpantalla
/// que la contiene (`zcChoice`); `close` cierra esa hoja o vuelve.
struct ZCOptionSheet<Value: Hashable>: View {
    @Environment(\.zcTheme) private var theme
    @State private var query = ""
    let options: [ZCOption<Value>]
    let multiple: Bool
    @Binding var selected: Set<Value>
    let close: () -> Void

    private var visible: [ZCOption<Value>] {
        let q = zcFold(query.trimmingCharacters(in: .whitespaces))
        return q.isEmpty ? options : options.filter { zcFold($0.label).contains(q) || zcFold($0.description ?? "").contains(q) }
    }

    var body: some View {
        let c = theme.colors
        VStack(spacing: 0) {
            if options.count >= 9 {
                ZCSearchField(query: $query, label: ZCString.text("ui.buscarOpcion")).padding(.horizontal, ZCSpace.v4).padding(.top, ZCSpace.v3)
            }
            if multiple {
                let groups = ZCGroupSelection.buttons(options, selected: selected)
                if !groups.isEmpty {
                    ZCFlowLayout(spacing: ZCSpace.v2, lineSpacing: ZCSpace.v2) {
                        ForEach(groups, id: \.name) { g in
                            ZCButton("\(g.name) (\(g.total))", variant: g.all ? .secondary : .outline, size: .sm) {
                                selected = ZCGroupSelection.toggle(options, selected: selected, group: g.name)
                            }
                            .accessibilityAddTraits(g.all ? [.isSelected] : [])
                        }
                    }
                    .padding(.horizontal, ZCSpace.v4).padding(.top, ZCSpace.v3)
                    .accessibilityElement(children: .contain)
                    .accessibilityLabel(ZCString.text("ui.porGrupo"))
                }
            }
            ScrollView {
                LazyVStack(spacing: 0) {
                    ForEach(Array(visible.enumerated()), id: \.element.id) { i, option in
                        if let g = option.group, i == 0 || visible[i - 1].group != g {
                            Text(g).font(.zc(ZCType.caption, theme: theme).weight(ZCWeight.medium)).foregroundStyle(c.textMuted)
                                .frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, ZCSpace.v4).padding(.top, ZCSpace.v2).padding(.bottom, ZCSpace.v1)
                                .accessibilityAddTraits(.isHeader)
                        }
                        row(option)
                    }
                    if visible.isEmpty {
                        Text(ZCString.text("ui.sinResultados", query)).font(.zc(ZCType.bodySm, theme: theme)).foregroundStyle(c.textMuted).padding(ZCSpace.v6)
                    }
                }
                .padding(.vertical, ZCSpace.v2)
            }
            if multiple {
                ZCDivider()
                HStack(spacing: ZCSpace.v3) {
                    Spacer()
                    ZCButton(ZCString.text("ui.limpiar"), variant: .outline, size: .sm) { selected = [] }
                    ZCButton(ZCString.text("ui.listo"), size: .sm) { close() }
                }
                .padding(ZCSpace.v4)
            }
        }
        .background(c.surface)
    }

    private func row(_ option: ZCOption<Value>) -> some View {
        let c = theme.colors
        let on = selected.contains(option.value)
        return Button {
            if multiple {
                if on { selected.remove(option.value) } else { selected.insert(option.value) }
            } else {
                selected = [option.value]
                close()
            }
        } label: {
            HStack(spacing: ZCSpace.v3) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(option.label).font(.zc(ZCType.body, theme: theme)).foregroundStyle(c.text)
                    if let d = option.description { Text(d).font(.zc(ZCType.caption, theme: theme)).foregroundStyle(c.textMuted) }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                if on { ZCIcon(.sCheckCircle, size: ZCSize.iconMd).foregroundStyle(c.primary) }
            }
            .padding(.horizontal, ZCSpace.v4)
            .frame(minHeight: ZCSize.targetSm)
            .background(on ? c.surface2 : .clear)   // opción activa: solo surface2, sin bordes ni barras
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .disabled(!option.enabled)
        .opacity(option.enabled ? 1 : ZCOpacity.disabled)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(option.label)
        .accessibilityValue(option.description ?? "")
        .accessibilityAddTraits(on ? [.isButton, .isSelected] : [.isButton])
    }
}

/// Disparador de un select: caja del campo con el valor (o el texto de ayuda) y la flecha a la derecha, que abre la hoja.
struct ZCSelectTrigger: View {
    @Environment(\.zcTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    let name: String
    let valueText: String?
    let placeholder: String
    let icon: ZCIconName
    let invalid: Bool
    let action: () -> Void

    var body: some View {
        let c = theme.colors
        Button(action: action) {
            HStack(spacing: ZCSpace.v2) {
                Text(valueText ?? placeholder)
                    .font(.zc(ZCType.body, theme: theme))
                    .foregroundStyle(valueText == nil ? c.textSubtle : c.text)
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                ZCIcon(icon, size: ZCSize.iconMd).foregroundStyle(c.textMuted)
            }
            .padding(.horizontal, ZCSpace.v4)
            .frame(minHeight: theme.shape.fieldH)
            .zcControlBox(invalid: invalid, disabled: !isEnabled)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(name)
        .accessibilityValue(valueText ?? "")
        .accessibilityAddTraits(.isButton)
    }
}

/// Select de una opción: el valor se elige en una hoja propia (no hay `Picker` del sistema).
public struct ZCSelect<Value: Hashable>: View {
    @State private var open = false
    private let label: String
    private let options: [ZCOption<Value>]
    private let selection: Binding<Value?>
    private let placeholder: String?
    private let hint: String?
    private let error: String?
    private let required: Bool
    private let optional: Bool
    private let info: String?

    public init(_ label: String, options: [ZCOption<Value>], selection: Binding<Value?>, placeholder: String? = nil, hint: String? = nil, error: String? = nil, required: Bool = false, optional: Bool = false, info: String? = nil) {
        self.label = label
        self.options = options
        self.selection = selection
        self.placeholder = placeholder
        self.hint = hint
        self.error = error
        self.required = required
        self.optional = optional
        self.info = info
    }

    private var set: Binding<Set<Value>> {
        Binding(get: { selection.wrappedValue.map { [$0] } ?? [] }, set: { selection.wrappedValue = $0.first })
    }

    public var body: some View {
        let current = options.first { $0.value == selection.wrappedValue }?.label
        ZCField(label, required: required, optional: optional, hint: hint, error: error, info: info) {
            ZCSelectTrigger(name: zcFieldName(label, required: required), valueText: current, placeholder: placeholder ?? ZCString.text("ui.selecciona"), icon: .sAltArrowDown, invalid: error != nil) { open = true }
        }
        .zcChoice(isPresented: $open, title: label) { close in
            ZCOptionSheet(options: options, multiple: false, selected: set, close: close)
        }
    }
}

/// Select de varias opciones: filas con casilla y pie "Limpiar" y "Listo". El campo muestra la opción o "n seleccionados".
public struct ZCMultiSelect<Value: Hashable>: View {
    @State private var open = false
    private let label: String
    private let options: [ZCOption<Value>]
    private let selection: Binding<Set<Value>>
    private let placeholder: String?
    private let hint: String?
    private let error: String?
    private let required: Bool
    private let optional: Bool

    public init(_ label: String, options: [ZCOption<Value>], selection: Binding<Set<Value>>, placeholder: String? = nil, hint: String? = nil, error: String? = nil, required: Bool = false, optional: Bool = false) {
        self.label = label
        self.options = options
        self.selection = selection
        self.placeholder = placeholder
        self.hint = hint
        self.error = error
        self.required = required
        self.optional = optional
    }

    public var body: some View {
        let chosen = options.filter { selection.wrappedValue.contains($0.value) }
        let text: String? = chosen.isEmpty ? nil : (chosen.count == 1 ? chosen[0].label : ZCString.text("ui.nSeleccionados", chosen.count))
        ZCField(label, required: required, optional: optional, hint: hint, error: error) {
            ZCSelectTrigger(name: zcFieldName(label, required: required), valueText: text, placeholder: placeholder ?? ZCString.text("ui.selecciona"), icon: .sAltArrowDown, invalid: error != nil) { open = true }
        }
        .zcChoice(isPresented: $open, title: label) { close in
            ZCOptionSheet(options: options, multiple: true, selected: selection, close: close)
        }
    }
}

// MARK: - Fecha

private let zcCalendar = Calendar(identifier: .gregorian)

func zcDate(fromIso iso: String) -> Date {
    let p = iso.split(separator: "-").compactMap { Int($0) }
    guard p.count == 3 else { return Date() }
    return zcCalendar.date(from: DateComponents(year: p[0], month: p[1], day: p[2], hour: 12)) ?? Date()
}

func zcIso(from date: Date) -> String {
    let c = zcCalendar.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year ?? 1970, c.month ?? 1, c.day ?? 1)
}

/// Fecha de calendario como texto ISO `aaaa-mm-dd` (nunca con hora). Se muestra como dd/mm/aaaa y se elige en una hoja con el calendario del sistema.
public struct ZCDateField: View {
    @Environment(\.zcTheme) private var theme
    @State private var open = false
    private let label: String
    private let iso: Binding<String>
    private let min: String?
    private let max: String?
    private let hint: String?
    private let error: String?
    private let required: Bool
    private let optional: Bool

    public init(_ label: String, iso: Binding<String>, min: String? = nil, max: String? = nil, hint: String? = nil, error: String? = nil, required: Bool = false, optional: Bool = false) {
        self.label = label
        self.iso = iso
        self.min = min
        self.max = max
        self.hint = hint
        self.error = error
        self.required = required
        self.optional = optional
    }

    private var range: ClosedRange<Date> {
        let lower = min.map(zcDate(fromIso:)) ?? Date.distantPast
        let upper = max.map(zcDate(fromIso:)) ?? Date.distantFuture
        return lower...Swift.max(lower, upper)
    }

    private var pick: Binding<Date> {
        Binding(
            get: { ZCDates.isIsoDate(iso.wrappedValue) ? zcDate(fromIso: iso.wrappedValue) : zcDate(fromIso: ZCDates.todayIso()) },
            set: { iso.wrappedValue = zcIso(from: $0) }
        )
    }

    public var body: some View {
        let value = ZCDates.isIsoDate(iso.wrappedValue) ? ZCDates.formatDmy(iso.wrappedValue) : nil
        ZCField(label, required: required, optional: optional, hint: hint, error: error) {
            ZCSelectTrigger(name: zcFieldName(label, required: required), valueText: value, placeholder: "dd/mm/aaaa", icon: .sCalendar, invalid: error != nil) { open = true }
        }
        .zcChoice(isPresented: $open, title: label) { close in
            ScrollView {
                VStack(spacing: ZCSpace.v2) {
                    DatePicker(label, selection: pick, in: range, displayedComponents: .date)
                        .datePickerStyle(.graphical)
                        .labelsHidden()
                        .tint(theme.colors.primary)
                    HStack {
                        Spacer()
                        ZCButton(ZCString.text("ui.listo"), size: .sm, action: close)
                    }
                }
                .padding(ZCSpace.v4)
            }
        }
    }
}
