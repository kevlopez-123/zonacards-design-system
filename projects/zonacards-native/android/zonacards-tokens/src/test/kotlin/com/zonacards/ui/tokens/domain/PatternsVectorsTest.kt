package com.zonacards.ui.tokens.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Patrones de las tandas B a D (2.2.0 y 2.3.0): corre los casos de domain-vectors.json que salen de la web (`compareMissingLast`,
 * `recordActivityLook`, `nameSimilarity`, `matchImages`, `diffImport`, `distanceKm` y `matchDistrict`).
 */
class PatternsVectorsTest {
    private val v: Map<String, Any?> = ZcJson.parse(
        javaClass.classLoader!!.getResourceAsStream("zonacards/domain-vectors.json")!!.bufferedReader(Charsets.UTF_8).use { it.readText() },
    ).obj()

    private fun cases(group: String) = v[group].list().map { it.obj() }

    private fun round6(x: Double) = Math.round(x * 1e6) / 1e6

    @Test fun missingLast() {
        val all = cases("missingLast")
        val fails = all.filter { c ->
            val out = ZcOrder.compareMissingLast(c["a"], c["b"], c["dir"] == "desc")
            out != (c["out"] as Double).toInt()
        }
        assertTrue("missingLast: ${fails.size} de ${all.size} no coinciden\n" + fails.take(8).joinToString("\n") { "${it["a"]} vs ${it["b"]} (${it["dir"]}): esperado ${it["out"]}" }, fails.isEmpty())
    }

    @Test fun recordActivity() {
        for (c in cases("activity")) {
            val i = c["in"].obj(); val o = c["out"].obj()
            val r = ZcRecordActivity.look(i["active"] == true, i["hiddenBy"] as String?, i["pending"] == true, i["soldOut"] == true)
            assertEquals(o["key"], r.key); assertEquals(o["tone"], r.tone); assertEquals(o["icon"], r.icon)
            assertEquals(o["labelKey"], r.labelKey); assertEquals(o["por"], r.por)
        }
    }

    @Test fun similarity() {
        for (c in cases("similarity")) assertEquals("${c["a"]} / ${c["b"]}", c["out"] as Double, ZcImageMatcher.nameSimilarity(c["a"].str(), c["b"].str()), 0.0)
    }

    private fun idText(x: Any?): String = ZcImportDiffer.text(x)

    @Test fun matchImages() {
        for (g in cases("imageMatch")) {
            val targets = g["targets"].list().map { it.obj() }.map { ZcImageTarget(idText(it["id"]), it["name"].str()) }
            val min = (g["minSimilarity"] as Double?) ?: 0.3
            val got = ZcImageMatcher.match(g["files"].list().map { it.str() }, targets, min)
            val want = g["out"].list().map { it.obj() }
            assertEquals(want.size, got.size)
            for ((w, m) in want.zip(got)) {
                val tag = "${g["minSimilarity"]} ${w["file"]}"
                assertEquals(tag, w["file"], m.file); assertEquals(tag, w["status"], m.status.key)
                assertEquals(tag, w["by"], m.by?.key); assertEquals(tag, w["reason"], m.reason?.key)
                assertEquals(tag, w["target"]?.let { idText(it) }, m.target?.id)
                assertEquals(tag, w["options"]?.list()?.map { idText(it) }, m.options?.map { it.id })
            }
        }
    }

    @Test fun diffImport() {
        for (c in cases("diffImport")) {
            val rows = c["rows"].list().map { it.obj() }.map { r ->
                val err = r["error"]?.obj()?.let { ZcBulkError(ZcBulkErrorCode.Required, it["field"] as String?) }
                ZcBulkRow(r["row"].let { (it as Double).toInt() }, r["values"].obj().mapValues { it.value!! }, err)
            }
            val existing = c["existing"].list().map { it.obj() }
            val got = ZcImportDiffer.diff(rows, existing, c["idKey"].str(), c["allowNew"] == true, listOf("id", "name", "qty", "kind"))
            val want = c["out"].obj()
            val counts = want["counts"].obj()
            assertEquals(listOf("new", "changed", "same", "unknown", "errors").map { (counts[it] as Double).toInt() }, listOf(got.new, got.changed, got.same, got.unknown, got.errors))
            val wantRows = want["rows"].list().map { it.obj() }
            assertEquals(wantRows.size, got.rows.size)
            for ((w, r) in wantRows.zip(got.rows)) {
                assertEquals((w["row"] as Double).toInt(), r.row); assertEquals(w["id"], r.id); assertEquals(w["kind"], r.kind.key)
                assertEquals(w["values"].obj().mapValues { idText(it.value) }, r.values)
                val wc = w["changes"].list().map { it.obj() }
                assertEquals(wc.map { it["field"] }, r.changes.map { it.field })
                assertEquals(wc.map { it["before"]?.let { b -> idText(b) } }, r.changes.map { it.before })
                assertEquals(wc.map { idText(it["after"]) }, r.changes.map { it.after })
            }
        }
    }

    @Test fun district() {
        val groups = cases("district")
        val g = groups.first { it.containsKey("districts") }
        val districts = g["districts"].list().map { it.obj() }.map { ZcGeoPoint(it["codigo"].str(), it["lat"] as Double?, it["lng"] as Double?) }
        for (c in g["cases"].list().map { it.obj() }) {
            val p = c["point"].obj(); val o = c["opts"].obj()
            val got = ZcGeo.matchDistrict(districts, p["lat"] as Double, p["lng"] as Double, (o["maxKm"] as Double?) ?: 25.0, (o["ratio"] as Double?) ?: 0.6)
            val want = c["out"]?.obj()
            if (want == null) { assertEquals("$p $o", null, got); continue }
            assertEquals("$p $o", want["code"], got?.code); assertEquals("$p $o", want["km"] as Double, round6(got!!.km), 0.0); assertEquals("$p $o", want["certain"], got.certain)
        }
        val d = groups.first { it.containsKey("distances") }
        for (c in d["distances"].list().map { it.obj() }) {
            val a = c["a"].list(); val b = c["b"].list()
            assertEquals(c["out"] as Double, round6(ZcGeo.distanceKm(a[0] as Double, a[1] as Double, b[0] as Double, b[1] as Double)), 0.0)
        }
    }
}
