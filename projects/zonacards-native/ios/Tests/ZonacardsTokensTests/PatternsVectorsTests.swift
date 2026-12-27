import XCTest
@testable import ZonacardsTokens

/// Patrones de las tandas B a D (2.2.0 y 2.3.0): corre los casos de domain-vectors.json que salen de la web (`compareMissingLast`,
/// `recordActivityLook`, `nameSimilarity`, `matchImages`, `diffImport`, `distanceKm` y `matchDistrict`).
final class PatternsVectorsTests: XCTestCase {
    private static let v: [String: Any] = {
        let url = Bundle.module.url(forResource: "domain-vectors", withExtension: "json")!
        return try! JSONSerialization.jsonObject(with: Data(contentsOf: url)) as! [String: Any]
    }()
    private func cases(_ g: String) -> [[String: Any]] { Self.v[g] as! [[String: Any]] }

    private func round6(_ x: Double) -> Double { (x * 1e6).rounded() / 1e6 }

    /// Como `String(x)` de JavaScript para los valores de los casos: un entero sale sin «.0».
    private func text(_ x: Any?) -> String {
        if let s = x as? String { return s }
        if let n = x as? NSNumber { let d = n.doubleValue; return d == d.rounded() && abs(d) < 1e15 ? String(Int(d)) : "\(d)" }
        return ""
    }
    private func orNil(_ x: Any?) -> Any? { x is NSNull ? nil : x }

    func testMissingLast() {
        var fails: [String] = []
        let all = cases("missingLast")
        for c in all {
            let got = ZCOrder.compareMissingLast(orNil(c["a"]), orNil(c["b"]), descending: (c["dir"] as! String) == "desc")
            if got != (c["out"] as! NSNumber).intValue { fails.append("\(c["a"] ?? "nil") vs \(c["b"] ?? "nil") (\(c["dir"]!)): esperado \(c["out"]!), obtenido \(got)") }
        }
        XCTAssert(fails.isEmpty, "missingLast: \(fails.count) de \(all.count) no coinciden\n" + fails.prefix(8).joined(separator: "\n"))
    }

    func testRecordActivity() {
        for c in cases("activity") {
            let i = c["in"] as! [String: Any], o = c["out"] as! [String: Any]
            let r = ZCRecordActivity.look(active: i["active"] as! Bool, hiddenBy: orNil(i["hiddenBy"]) as? String, pending: i["pending"] as! Bool, soldOut: i["soldOut"] as! Bool)
            XCTAssertEqual(r.key, o["key"] as? String); XCTAssertEqual(r.tone, o["tone"] as? String); XCTAssertEqual(r.icon, o["icon"] as? String)
            XCTAssertEqual(r.labelKey, o["labelKey"] as? String); XCTAssertEqual(r.por, orNil(o["por"]) as? String)
        }
    }

    func testSimilarity() {
        for c in cases("similarity") {
            XCTAssertEqual(ZCImageMatcher.nameSimilarity(c["a"] as! String, c["b"] as! String), (c["out"] as! NSNumber).doubleValue, accuracy: 0, "\(c["a"]!) / \(c["b"]!)")
        }
    }

    func testMatchImages() {
        for g in cases("imageMatch") {
            let targets = (g["targets"] as! [[String: Any]]).map { ZCImageTarget(id: text($0["id"]), name: $0["name"] as! String) }
            let min = (g["minSimilarity"] as? NSNumber)?.doubleValue ?? 0.3
            let got = ZCImageMatcher.match(files: g["files"] as! [String], targets: targets, minSimilarity: min)
            let want = g["out"] as! [[String: Any]]
            XCTAssertEqual(want.count, got.count)
            for (w, m) in zip(want, got) {
                let tag = "\(g["minSimilarity"] ?? "") \(w["file"]!)"
                XCTAssertEqual(m.file, w["file"] as? String, tag); XCTAssertEqual(m.status.rawValue, w["status"] as? String, tag)
                XCTAssertEqual(m.by?.rawValue, orNil(w["by"]) as? String, tag); XCTAssertEqual(m.reason?.rawValue, orNil(w["reason"]) as? String, tag)
                XCTAssertEqual(m.target?.id, orNil(w["target"]).map { text($0) }, tag)
                XCTAssertEqual(m.options?.map { $0.id }, (orNil(w["options"]) as? [Any])?.map { text($0) }, tag)
            }
        }
    }

    func testDiffImport() {
        for c in cases("diffImport") {
            let rows: [ZCBulkRow] = (c["rows"] as! [[String: Any]]).map { r in
                var values: [String: ZCBulkValue] = [:]
                for (k, x) in r["values"] as! [String: Any] {
                    if let s = x as? String { values[k] = .text(s) } else if let n = x as? NSNumber { values[k] = .integer(n.intValue) }
                }
                let err = (r["error"] as? [String: Any]).map { ZCBulkError(.required, field: $0["field"] as? String) }
                return ZCBulkRow(row: (r["row"] as! NSNumber).intValue, values: values, error: err)
            }
            let existing: [[String: String]] = (c["existing"] as! [[String: Any]]).map { e in e.mapValues { text($0) } }
            let got = ZCImportDiffer.diff(rows, existing: existing, idKey: c["idKey"] as! String, allowNew: c["allowNew"] as! Bool, fieldOrder: ["id", "name", "qty", "kind"])
            let want = c["out"] as! [String: Any]
            let counts = want["counts"] as! [String: Any]
            func n(_ k: String) -> Int { (counts[k] as! NSNumber).intValue }
            XCTAssertEqual([n("new"), n("changed"), n("same"), n("unknown"), n("errors")], [got.new, got.changed, got.same, got.unknown, got.errors])
            let wantRows = want["rows"] as! [[String: Any]]
            XCTAssertEqual(wantRows.count, got.rows.count)
            for (w, r) in zip(wantRows, got.rows) {
                XCTAssertEqual(r.row, (w["row"] as! NSNumber).intValue); XCTAssertEqual(r.id, w["id"] as? String); XCTAssertEqual(r.kind.rawValue, w["kind"] as? String)
                XCTAssertEqual(r.values, (w["values"] as! [String: Any]).mapValues { text($0) })
                let wc = w["changes"] as! [[String: Any]]
                XCTAssertEqual(r.changes.map { $0.field }, wc.map { $0["field"] as! String })
                XCTAssertEqual(r.changes.map { $0.before }, wc.map { orNil($0["before"]).map { text($0) } })
                XCTAssertEqual(r.changes.map { $0.after }, wc.map { text($0["after"]) })
            }
        }
    }

    func testDistrict() {
        let groups = cases("district")
        let g = groups.first { $0["districts"] != nil }!
        let districts = (g["districts"] as! [[String: Any]]).map {
            ZCGeoPoint(code: $0["codigo"] as! String, lat: (orNil($0["lat"]) as? NSNumber)?.doubleValue, lng: (orNil($0["lng"]) as? NSNumber)?.doubleValue)
        }
        for c in g["cases"] as! [[String: Any]] {
            let p = c["point"] as! [String: Any], o = c["opts"] as! [String: Any]
            let got = ZCGeo.matchDistrict(districts, lat: (p["lat"] as! NSNumber).doubleValue, lng: (p["lng"] as! NSNumber).doubleValue,
                                          maxKm: (o["maxKm"] as? NSNumber)?.doubleValue ?? 25, ratio: (o["ratio"] as? NSNumber)?.doubleValue ?? 0.6)
            guard let want = orNil(c["out"]) as? [String: Any] else { XCTAssertNil(got, "\(p) \(o)"); continue }
            XCTAssertEqual(got?.code, want["code"] as? String, "\(p) \(o)")
            XCTAssertEqual(round6(got!.km), (want["km"] as! NSNumber).doubleValue, accuracy: 0, "\(p) \(o)")
            XCTAssertEqual(got!.certain, want["certain"] as? Bool, "\(p) \(o)")
        }
        let d = groups.first { $0["distances"] != nil }!
        for c in d["distances"] as! [[String: Any]] {
            let a = (c["a"] as! [NSNumber]).map { $0.doubleValue }, b = (c["b"] as! [NSNumber]).map { $0.doubleValue }
            XCTAssertEqual(round6(ZCGeo.distanceKm(a[0], a[1], b[0], b[1])), (c["out"] as! NSNumber).doubleValue, accuracy: 0)
        }
    }
}
