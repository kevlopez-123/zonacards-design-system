package com.zonacards.ui.tokens.domain

import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Patrones de las tandas B a D de los hallazgos de Toyota (2.2.0 y 2.3.0), equivalentes a las funciones de @zonacards/tokens/domain y
 * @zonacards/ui: `compareMissingLast`, `recordActivityLook`, `matchImages` / `nameSimilarity`, `diffImport` y `matchDistrict`. Son puras
 * (sin Android ni red) y las comprueban los mismos casos que la web (domain-vectors.json).
 */

// ---------- Orden con «sin dato» al final ----------

object ZcOrder {
    private fun missing(v: Any?) = v == null || (v is String && v.isEmpty())

    /**
     * Compara textos sin tildes ni mayúsculas y con los números como números («b2» va antes que «b10»), como `localeCompare` de la web con
     * `numeric` y `sensitivity: base`. Devuelve -1, 0 o 1.
     */
    fun compareText(a: String, b: String): Int {
        val x = ZcPatternText.fold(a); val y = ZcPatternText.fold(b)
        var i = 0; var j = 0
        while (i < x.length && j < y.length) {
            if (x[i].isDigit() && y[j].isDigit()) {
                var ei = i; while (ei < x.length && x[ei].isDigit()) ei++
                var ej = j; while (ej < y.length && y[ej].isDigit()) ej++
                val da = x.substring(i, ei).trimStart('0'); val db = y.substring(j, ej).trimStart('0')
                if (da.length != db.length) return if (da.length < db.length) -1 else 1
                val c = da.compareTo(db)
                if (c != 0) return if (c < 0) -1 else 1
                i = ei; j = ej
            } else {
                if (x[i] != y[j]) return if (x[i] < y[j]) -1 else 1
                i++; j++
            }
        }
        return when { i < x.length -> 1; j < y.length -> -1; else -> 0 }
    }

    /**
     * Lo que no tiene dato (null o vacío) nunca sube al principio, ni al invertir el orden. `a` y `b` son textos o números (las fechas, como
     * milisegundos). Devuelve -1, 0 o 1.
     */
    fun compareMissingLast(a: Any?, b: Any?, descending: Boolean = false): Int {
        if (missing(a) || missing(b)) return if (missing(a) && missing(b)) 0 else if (missing(a)) 1 else -1
        val c = if (a is String && b is String) compareText(a, b) else Integer.signum((a as Number).toDouble().compareTo((b as Number).toDouble()))
        return if (descending) -c else c
    }
}

internal object ZcPatternText {
    private val marks = Regex("[̀-ͯ]")
    /** Sin tildes y en minúsculas (sin recortar espacios). */
    fun fold(s: String): String = java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFD).replace(marks, "").lowercase()
    /** Como `norm` de la web: sin tildes y solo letras y números separados por un espacio. */
    fun norm(s: String): String = ZcBulk.stripAccents(s).replace(Regex("[^a-z0-9]+"), " ").trim()
}

// ---------- Registro activo con algo más que decir ----------

/** Un solo estado para un registro: activo, inactivo, oculto (por otro registro), invitado o sin stock. `por` solo va en «oculto». */
data class ZcRecordActivityLook(val key: String, val tone: String, val icon: String, val labelKey: String, val por: String? = null)

object ZcRecordActivity {
    /** Prioridad: inactivo, oculto, invitado, sin stock; si nada de eso aplica, activo. */
    fun look(active: Boolean, hiddenBy: String? = null, pending: Boolean = false, soldOut: Boolean = false): ZcRecordActivityLook = when {
        !active -> ZcRecordActivityLook("inactivo", "neutral", "s:close-circle", "estadoActividad.inactivo")
        !hiddenBy.isNullOrEmpty() -> ZcRecordActivityLook("oculto", "warning", "s:eye-closed", "estadoActividad.oculto", hiddenBy)
        pending -> ZcRecordActivityLook("invitado", "info", "s:letter", "estadoActividad.invitado")
        soldOut -> ZcRecordActivityLook("sinStock", "warning", "s:box", "estadoActividad.sinStock")
        else -> ZcRecordActivityLook("activo", "success", "s:check-circle", "estadoActividad.activo")
    }
}

// ---------- Imágenes por nombre de archivo ----------

data class ZcImageTarget(val id: String, val name: String)
enum class ZcImageMatchStatus(val key: String) { Assigned("assigned"), Doubtful("doubtful"), Unmatched("unmatched") }
enum class ZcImageMatchBy(val key: String) { Id("id"), Name("name") }
enum class ZcImageMatchReason(val key: String) { Ambiguous("ambiguous"), None("none") }

/** `by` y `target` solo en `Assigned`; `options` (hasta 3) en `Doubtful`; `reason` cuando no se asignó. */
data class ZcImageMatch(
    val file: String, val status: ZcImageMatchStatus, val by: ZcImageMatchBy? = null, val target: ZcImageTarget? = null,
    val options: List<ZcImageTarget>? = null, val reason: ZcImageMatchReason? = null,
)

object ZcImageMatcher {
    private fun tokens(s: String): Set<String> = ZcPatternText.norm(s).split(' ').filter { it.length > 1 }.toSet()

    /** Parecido entre dos textos por palabras en común (0 a 1). */
    fun nameSimilarity(a: String, b: String): Double {
        val x = tokens(a); val y = tokens(b)
        if (x.isEmpty() || y.isEmpty()) return 0.0
        val both = x.count { it in y }
        return both.toDouble() / (x.size + y.size - both)
    }

    /** Asigna solo cuando no hay dudas; con dudas devuelve hasta 3 opciones; sin pistas, nada. Equivale a `matchImages`. */
    fun match(files: List<String>, targets: List<ZcImageTarget>, minSimilarity: Double = 0.3): List<ZcImageMatch> = files.map { file ->
        val stem = ZcPatternText.norm(file.replace(Regex("\\.[^.]+$"), ""))
        val first = stem.split(' ')[0]
        val byId = targets.filter { val id = ZcPatternText.norm(it.id); id != "" && (stem == id || first == id) }
        if (byId.size == 1) return@map ZcImageMatch(file, ZcImageMatchStatus.Assigned, ZcImageMatchBy.Id, byId[0])
        if (byId.size > 1) return@map ZcImageMatch(file, ZcImageMatchStatus.Doubtful, options = byId.take(3), reason = ZcImageMatchReason.Ambiguous)
        val exact = targets.filter { ZcPatternText.norm(it.name) == stem }
        if (exact.size == 1) return@map ZcImageMatch(file, ZcImageMatchStatus.Assigned, ZcImageMatchBy.Name, exact[0])
        if (exact.size > 1) return@map ZcImageMatch(file, ZcImageMatchStatus.Doubtful, options = exact.take(3), reason = ZcImageMatchReason.Ambiguous)
        val close = targets.map { it to nameSimilarity(stem, it.name) }.filter { it.second >= minSimilarity }.sortedByDescending { it.second }.take(3)
        if (close.isNotEmpty()) ZcImageMatch(file, ZcImageMatchStatus.Doubtful, options = close.map { it.first }, reason = ZcImageMatchReason.Ambiguous)
        else ZcImageMatch(file, ZcImageMatchStatus.Unmatched, reason = ZcImageMatchReason.None)
    }
}

// ---------- Importar para actualizar: qué cambiaría ----------

enum class ZcImportKind(val key: String) { New("new"), Changed("changed"), Same("same"), Unknown("unknown") }
/** `before` es null si el registro no tenía ese dato. Los valores se comparan y se muestran como texto. */
data class ZcImportChange(val field: String, val before: String?, val after: String)
data class ZcImportDiffRow(val row: Int, val id: String, val values: Map<String, String>, val kind: ZcImportKind, val changes: List<ZcImportChange>)
data class ZcImportDiff(val rows: List<ZcImportDiffRow>, val new: Int, val changed: Int, val same: Int, val unknown: Int, val errors: Int)

object ZcImportDiffer {
    /** Un número entero sale sin «.0», como en la web. */
    fun text(v: Any?): String = when (v) {
        null -> ""
        is String -> v
        is Double -> if (!v.isInfinite() && v == Math.floor(v) && Math.abs(v) < 1e15) v.toLong().toString() else v.toString()
        else -> v.toString()
    }

    /**
     * Compara las filas válidas con los registros que ya existen (por la columna de ID) para «Actualizar existentes». Una celda vacía
     * significa «no cambiar»; un ID que no existe es `New` si `allowNew` y, si no, `Unknown` (no se importa). `fieldOrder` fija el orden
     * de `changes` (el de las columnas); sin él, por nombre.
     */
    fun diff(result: List<ZcBulkRow>, existing: List<Map<String, Any?>>, idKey: String, allowNew: Boolean = false, fieldOrder: List<String>? = null): ZcImportDiff {
        val byId = existing.associateBy { text(it[idKey]).trim() }
        var nw = 0; var changed = 0; var same = 0; var unknown = 0; var errors = 0
        val rows = ArrayList<ZcImportDiffRow>()
        for (r in result) {
            if (r.error != null) { errors++; continue }
            val values = r.values.mapValues { text(it.value) }
            val id = (values[idKey] ?: "").trim()
            val current = byId[id]
            if (current == null) {
                val kind = if (allowNew) ZcImportKind.New else ZcImportKind.Unknown
                if (allowNew) nw++ else unknown++
                rows.add(ZcImportDiffRow(r.row, id, values, kind, emptyList())); continue
            }
            val fields = (fieldOrder?.filter { it in values } ?: values.keys.sorted())
            val changes = ArrayList<ZcImportChange>()
            for (f in fields) {
                if (f == idKey) continue
                val after = values.getValue(f); val before = current[f]
                if (text(before).trim() != after.trim()) changes.add(ZcImportChange(f, before?.let { text(it) }, after))
            }
            val kind = if (changes.isNotEmpty()) ZcImportKind.Changed else ZcImportKind.Same
            if (changes.isNotEmpty()) changed++ else same++
            rows.add(ZcImportDiffRow(r.row, id, values, kind, changes))
        }
        return ZcImportDiff(rows, nw, changed, same, unknown, errors)
    }
}

// ---------- Distrito más cercano a un punto ----------

data class ZcGeoPoint(val code: String, val lat: Double?, val lng: Double?)
/** `certain` solo si no hay duda: el punto está claramente más cerca de este distrito que de cualquier otro. */
data class ZcDistrictMatch(val code: String, val km: Double, val certain: Boolean)

object ZcGeo {
    /** Distancia en km entre dos puntos (haversine). */
    fun distanceKm(aLat: Double, aLng: Double, bLat: Double, bLng: Double): Double {
        val rad = Math.PI / 180
        val dLat = (bLat - aLat) * rad; val dLng = (bLng - aLng) * rad
        val h = Math.pow(sin(dLat / 2), 2.0) + cos(aLat * rad) * cos(bLat * rad) * Math.pow(sin(dLng / 2), 2.0)
        return 12742 * asin(sqrt(h))
    }

    /**
     * Distrito cuyo centro queda más cerca. Aproximación: `certain` solo si está a menos de `maxKm` y a menos de `ratio` veces la distancia
     * del segundo; en el límite entre dos distritos solo se sugiere. Null si ninguno queda a menos de `maxKm`.
     */
    fun matchDistrict(districts: List<ZcGeoPoint>, lat: Double, lng: Double, maxKm: Double = 25.0, ratio: Double = 0.6): ZcDistrictMatch? {
        var best: ZcGeoPoint? = null; var bestKm = 0.0; var second = Double.POSITIVE_INFINITY
        for (d in districts) {
            val dl = d.lat ?: continue; val dg = d.lng ?: continue
            val km = distanceKm(lat, lng, dl, dg)
            if (best == null || km < bestKm) { if (best != null) second = bestKm; best = d; bestKm = km }
            else if (km < second) second = km
        }
        if (best == null || bestKm > maxKm) return null
        return ZcDistrictMatch(best.code, bestKm, bestKm <= maxKm && bestKm <= ratio * second)
    }
}
