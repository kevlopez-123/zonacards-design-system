import Foundation

// Patrones de las tandas B a D de los hallazgos de Toyota (2.2.0 y 2.3.0), equivalentes a las funciones de @zonacards/tokens/domain y
// @zonacards/ui: `compareMissingLast`, `recordActivityLook`, `matchImages` / `nameSimilarity`, `diffImport` y `matchDistrict`. Son puras
// (sin SwiftUI ni red) y las comprueban los mismos casos que la web (domain-vectors.json).

enum ZCPatternText {
    /// Sin tildes y en minúsculas (sin recortar espacios).
    static func fold(_ s: String) -> String {
        s.decomposedStringWithCanonicalMapping.replacingOccurrences(of: "[\u{0300}-\u{036f}]", with: "", options: .regularExpression).lowercased()
    }

    /// Como `norm` de la web: sin tildes y solo letras y números separados por un espacio.
    static func norm(_ s: String) -> String {
        ZCBulk.stripAccents(s).replacingOccurrences(of: "[^a-z0-9]+", with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}

// MARK: Orden con «sin dato» al final

public enum ZCOrder {
    private static func missing(_ v: Any?) -> Bool {
        if v == nil || v is NSNull { return true }
        if let s = v as? String { return s.isEmpty }
        return false
    }

    private static func isDigit(_ c: Unicode.Scalar) -> Bool { c.value >= 0x30 && c.value <= 0x39 }

    /// Compara textos sin tildes ni mayúsculas y con los números como números («b2» va antes que «b10»), como `localeCompare` de la web con
    /// `numeric` y `sensitivity: base`. Devuelve -1, 0 o 1.
    public static func compareText(_ a: String, _ b: String) -> Int {
        let x = Array(ZCPatternText.fold(a).unicodeScalars), y = Array(ZCPatternText.fold(b).unicodeScalars)
        var i = 0, j = 0
        while i < x.count && j < y.count {
            if isDigit(x[i]) && isDigit(y[j]) {
                var ei = i; while ei < x.count && isDigit(x[ei]) { ei += 1 }
                var ej = j; while ej < y.count && isDigit(y[ej]) { ej += 1 }
                let da = String(String.UnicodeScalarView(x[i..<ei].drop(while: { $0 == "0" })))
                let db = String(String.UnicodeScalarView(y[j..<ej].drop(while: { $0 == "0" })))
                if da.count != db.count { return da.count < db.count ? -1 : 1 }
                if da != db { return da < db ? -1 : 1 }
                i = ei; j = ej
            } else {
                if x[i] != y[j] { return x[i].value < y[j].value ? -1 : 1 }
                i += 1; j += 1
            }
        }
        if i < x.count { return 1 }
        if j < y.count { return -1 }
        return 0
    }

    private static func number(_ v: Any?) -> Double {
        if let n = v as? NSNumber { return n.doubleValue }
        if let d = v as? Double { return d }
        if let i = v as? Int { return Double(i) }
        return 0
    }

    /// Lo que no tiene dato (nil o vacío) nunca sube al principio, ni al invertir el orden. `a` y `b` son textos o números (las fechas,
    /// como segundos o milisegundos). Devuelve -1, 0 o 1.
    public static func compareMissingLast(_ a: Any?, _ b: Any?, descending: Bool = false) -> Int {
        if missing(a) || missing(b) { return missing(a) && missing(b) ? 0 : (missing(a) ? 1 : -1) }
        let c: Int
        if let x = a as? String, let y = b as? String { c = compareText(x, y) } else {
            let x = number(a), y = number(b)
            c = x < y ? -1 : (x > y ? 1 : 0)
        }
        return descending ? -c : c
    }
}

// MARK: Registro activo con algo más que decir

/// Un solo estado para un registro: activo, inactivo, oculto (por otro registro), invitado o sin stock. `por` solo va en «oculto».
public struct ZCRecordActivityLook: Sendable, Equatable {
    public let key: String, tone: String, icon: String, labelKey: String
    public let por: String?
    public init(key: String, tone: String, icon: String, labelKey: String, por: String? = nil) {
        self.key = key; self.tone = tone; self.icon = icon; self.labelKey = labelKey; self.por = por
    }
}

public enum ZCRecordActivity {
    /// Prioridad: inactivo, oculto, invitado, sin stock; si nada de eso aplica, activo.
    public static func look(active: Bool, hiddenBy: String? = nil, pending: Bool = false, soldOut: Bool = false) -> ZCRecordActivityLook {
        if !active { return ZCRecordActivityLook(key: "inactivo", tone: "neutral", icon: "s:close-circle", labelKey: "estadoActividad.inactivo") }
        if let h = hiddenBy, !h.isEmpty { return ZCRecordActivityLook(key: "oculto", tone: "warning", icon: "s:eye-closed", labelKey: "estadoActividad.oculto", por: h) }
        if pending { return ZCRecordActivityLook(key: "invitado", tone: "info", icon: "s:letter", labelKey: "estadoActividad.invitado") }
        if soldOut { return ZCRecordActivityLook(key: "sinStock", tone: "warning", icon: "s:box", labelKey: "estadoActividad.sinStock") }
        return ZCRecordActivityLook(key: "activo", tone: "success", icon: "s:check-circle", labelKey: "estadoActividad.activo")
    }
}

// MARK: Imágenes por nombre de archivo

public struct ZCImageTarget: Sendable, Equatable {
    public let id: String, name: String
    public init(id: String, name: String) { self.id = id; self.name = name }
}
public enum ZCImageMatchStatus: String, Sendable { case assigned, doubtful, unmatched }
public enum ZCImageMatchBy: String, Sendable { case id, name }
public enum ZCImageMatchReason: String, Sendable { case ambiguous, none }

/// `by` y `target` solo en `.assigned`; `options` (hasta 3) en `.doubtful`; `reason` cuando no se asignó.
public struct ZCImageMatch: Sendable, Equatable {
    public let file: String
    public let status: ZCImageMatchStatus
    public let by: ZCImageMatchBy?
    public let target: ZCImageTarget?
    public let options: [ZCImageTarget]?
    public let reason: ZCImageMatchReason?
    public init(file: String, status: ZCImageMatchStatus, by: ZCImageMatchBy? = nil, target: ZCImageTarget? = nil, options: [ZCImageTarget]? = nil, reason: ZCImageMatchReason? = nil) {
        self.file = file; self.status = status; self.by = by; self.target = target; self.options = options; self.reason = reason
    }
}

public enum ZCImageMatcher {
    private static func tokens(_ s: String) -> Set<String> {
        Set(ZCPatternText.norm(s).split(separator: " ", omittingEmptySubsequences: true).map(String.init).filter { $0.count > 1 })
    }

    /// Parecido entre dos textos por palabras en común (0 a 1).
    public static func nameSimilarity(_ a: String, _ b: String) -> Double {
        let x = tokens(a), y = tokens(b)
        if x.isEmpty || y.isEmpty { return 0 }
        let both = x.filter { y.contains($0) }.count
        return Double(both) / Double(x.count + y.count - both)
    }

    /// Asigna solo cuando no hay dudas; con dudas devuelve hasta 3 opciones; sin pistas, nada. Equivale a `matchImages`.
    public static func match(files: [String], targets: [ZCImageTarget], minSimilarity: Double = 0.3) -> [ZCImageMatch] {
        files.map { file in
            let stem = ZCPatternText.norm(file.replacingOccurrences(of: "\\.[^.]+$", with: "", options: .regularExpression))
            let first = stem.split(separator: " ", omittingEmptySubsequences: false).first.map(String.init) ?? ""
            let byId = targets.filter { let id = ZCPatternText.norm($0.id); return id != "" && (stem == id || first == id) }
            if byId.count == 1 { return ZCImageMatch(file: file, status: .assigned, by: .id, target: byId[0]) }
            if byId.count > 1 { return ZCImageMatch(file: file, status: .doubtful, options: Array(byId.prefix(3)), reason: .ambiguous) }
            let exact = targets.filter { ZCPatternText.norm($0.name) == stem }
            if exact.count == 1 { return ZCImageMatch(file: file, status: .assigned, by: .name, target: exact[0]) }
            if exact.count > 1 { return ZCImageMatch(file: file, status: .doubtful, options: Array(exact.prefix(3)), reason: .ambiguous) }
            // Parecidos: nunca se asigna solo. Orden estable (la web conserva el orden original entre iguales).
            let close = targets.enumerated().map { (i: $0.offset, t: $0.element, s: nameSimilarity(stem, $0.element.name)) }
                .filter { $0.s >= minSimilarity }
                .sorted { $0.s != $1.s ? $0.s > $1.s : $0.i < $1.i }
                .prefix(3)
            if !close.isEmpty { return ZCImageMatch(file: file, status: .doubtful, options: close.map { $0.t }, reason: .ambiguous) }
            return ZCImageMatch(file: file, status: .unmatched, reason: ZCImageMatchReason.none)
        }
    }
}

// MARK: Importar para actualizar: qué cambiaría

public enum ZCImportKind: String, Sendable { case new, changed, same, unknown }
/// `before` es nil si el registro no tenía ese dato. Los valores se comparan y se muestran como texto.
public struct ZCImportChange: Sendable, Equatable {
    public let field: String
    public let before: String?
    public let after: String
}
public struct ZCImportDiffRow: Sendable, Equatable {
    public let row: Int
    public let id: String
    public let values: [String: String]
    public let kind: ZCImportKind
    public let changes: [ZCImportChange]
}
public struct ZCImportDiff: Sendable, Equatable {
    public let rows: [ZCImportDiffRow]
    public let new: Int, changed: Int, same: Int, unknown: Int, errors: Int
}

public enum ZCImportDiffer {
    static func text(_ v: ZCBulkValue) -> String {
        switch v {
        case .text(let s): return s
        case .integer(let i): return String(i)
        }
    }

    /// Compara las filas válidas con los registros que ya existen (por la columna de ID) para «Actualizar existentes». Una celda vacía
    /// significa «no cambiar»; un ID que no existe es `.new` si `allowNew` y, si no, `.unknown` (no se importa). `fieldOrder` fija el orden
    /// de `changes` (el de las columnas); sin él, por nombre (un diccionario de Swift no conserva el orden).
    public static func diff(_ result: [ZCBulkRow], existing: [[String: String]], idKey: String, allowNew: Bool = false, fieldOrder: [String]? = nil) -> ZCImportDiff {
        var byId: [String: [String: String]] = [:]
        for e in existing { let k = (e[idKey] ?? "").trimmingCharacters(in: .whitespacesAndNewlines); if byId[k] == nil { byId[k] = e } }
        var nw = 0, changed = 0, same = 0, unknown = 0, errors = 0
        var rows: [ZCImportDiffRow] = []
        for r in result {
            if r.error != nil { errors += 1; continue }
            let values = r.values.mapValues(text)
            let id = (values[idKey] ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            guard let current = byId[id] else {
                if allowNew { nw += 1 } else { unknown += 1 }
                rows.append(ZCImportDiffRow(row: r.row, id: id, values: values, kind: allowNew ? .new : .unknown, changes: []))
                continue
            }
            let fields = fieldOrder?.filter { values[$0] != nil } ?? values.keys.sorted()
            var changes: [ZCImportChange] = []
            for f in fields where f != idKey {
                let after = values[f]!, before = current[f]
                if (before ?? "").trimmingCharacters(in: .whitespacesAndNewlines) != after.trimmingCharacters(in: .whitespacesAndNewlines) {
                    changes.append(ZCImportChange(field: f, before: before, after: after))
                }
            }
            if changes.isEmpty { same += 1 } else { changed += 1 }
            rows.append(ZCImportDiffRow(row: r.row, id: id, values: values, kind: changes.isEmpty ? .same : .changed, changes: changes))
        }
        return ZCImportDiff(rows: rows, new: nw, changed: changed, same: same, unknown: unknown, errors: errors)
    }
}

// MARK: Distrito más cercano a un punto

public struct ZCGeoPoint: Sendable, Equatable {
    public let code: String
    public let lat: Double?, lng: Double?
    public init(code: String, lat: Double?, lng: Double?) { self.code = code; self.lat = lat; self.lng = lng }
}
/// `certain` solo si no hay duda: el punto está claramente más cerca de este distrito que de cualquier otro.
public struct ZCDistrictMatch: Sendable, Equatable {
    public let code: String
    public let km: Double
    public let certain: Bool
}

public enum ZCGeo {
    /// Distancia en km entre dos puntos (haversine).
    public static func distanceKm(_ aLat: Double, _ aLng: Double, _ bLat: Double, _ bLng: Double) -> Double {
        let rad = Double.pi / 180
        let dLat = (bLat - aLat) * rad, dLng = (bLng - aLng) * rad
        let h = pow(sin(dLat / 2), 2) + cos(aLat * rad) * cos(bLat * rad) * pow(sin(dLng / 2), 2)
        return 12742 * asin(h.squareRoot())
    }

    /// Distrito cuyo centro queda más cerca. Aproximación: `certain` solo si está a menos de `maxKm` y a menos de `ratio` veces la distancia
    /// del segundo; en el límite entre dos distritos solo se sugiere. Nil si ninguno queda a menos de `maxKm`.
    public static func matchDistrict(_ districts: [ZCGeoPoint], lat: Double, lng: Double, maxKm: Double = 25, ratio: Double = 0.6) -> ZCDistrictMatch? {
        var best: ZCGeoPoint?
        var bestKm = 0.0, second = Double.infinity
        for d in districts {
            guard let dl = d.lat, let dg = d.lng else { continue }
            let km = distanceKm(lat, lng, dl, dg)
            if best == nil || km < bestKm {
                if best != nil { second = bestKm }
                best = d; bestKm = km
            } else if km < second { second = km }
        }
        guard let b = best, bestKm <= maxKm else { return nil }
        return ZCDistrictMatch(code: b.code, km: bestKm, certain: bestKm <= maxKm && bestKm <= ratio * second)
    }
}
