package com.zonacards.ui.compose

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.zonacards.ui.tokens.R
import com.zonacards.ui.tokens.ZcIcons
import com.zonacards.ui.tokens.ZcOpacity
import com.zonacards.ui.tokens.ZcRadius
import com.zonacards.ui.tokens.ZcType
import com.zonacards.ui.tokens.ZcWeight
import com.zonacards.ui.tokens.domain.ZcDateStyle
import com.zonacards.ui.tokens.domain.ZcDates
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.format.TextStyle
import java.util.Locale

private fun stripMonth(iso: String, lang: String) =
    LocalDate.parse(iso).month.getDisplayName(TextStyle.SHORT, Locale.forLanguageTag(if (lang == "en") "en-US" else "es-PE")).replace(".", "").uppercase()

/**
 * Elegir un día en una tira horizontal (zc-date-strip): mes abreviado (11 sp) y número, con flechas que pasan de a `days` días.
 * Para fechas cercanas (entrega, canje, agenda); para fechas lejanas, el campo de fecha. Cada día es un botón de 56 dp de alto con la fecha
 * completa como nombre. Hoy lleva fondo `surface-2`; el elegido, `primary`. Deshabilita lo que sale de [min, max] o `unavailable`.
 * En teléfonos angostos usa 5 días (el valor por defecto).
 */
@Composable
fun ZcDateStrip(
    value: String?,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    today: String = ZcDates.todayIso(),
    min: String? = null,
    max: String? = null,
    /** Fechas que no se pueden elegir además de las que quedan fuera de [min, max] (feriados, días sin cupo). */
    unavailable: ((String) -> Boolean)? = null,
    days: Int = 5,
    lang: String = "es",
) {
    val c = ZonacardsTheme.colors
    val ctx = LocalContext.current
    val n = days.coerceAtLeast(1)
    fun clampStart(d: String) = if (min != null && d < min) min else d
    var start by remember { mutableStateOf<String?>(null) }
    var seen by remember { mutableStateOf(value) }
    // Si el valor llega desde fuera y queda fuera de la tira, la tira lo sigue.
    if (value != seen) {
        seen = value
        val s = start ?: clampStart(value ?: today)
        if (value != null && (0 until n).none { ZcDates.addDays(s, it) == value }) start = clampStart(value)
    }
    val first = start ?: clampStart(value ?: today)
    fun off(d: String) = (min != null && d < min) || (max != null && d > max) || unavailable?.invoke(d) == true
    val canPrev = min == null || ZcDates.addDays(first, -1) >= min
    val canNext = max == null || ZcDates.addDays(first, n) <= max
    fun shift(dir: Int) {
        val next = ZcDates.addDays(first, dir * n)
        start = if (dir < 0 && min != null && next < min) min else next
    }
    val shape = RoundedCornerShape(ZonacardsTheme.shape.card)
    Row(
        modifier.fillMaxWidth().clip(shape).background(c.surface).border(1.dp, c.border, shape).padding(8.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        ZcIconButton(ZcIcons.sAltArrowLeft, ctx.getString(R.string.zc_ui_dias_anteriores), { shift(-1) }, enabled = canPrev, small = true)
        Row(Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            (0 until n).map { ZcDates.addDays(first, it) }.forEach { d ->
                val on = d == value
                val disabled = off(d)
                val fg = if (on) c.onPrimary else if (disabled) c.textSubtle else c.text
                Column(
                    Modifier.weight(1f).heightIn(min = 56.dp).clip(RoundedCornerShape(ZcRadius.ms))
                        .background(if (on) c.primary else if (d == today) c.surface2 else Color.Transparent)
                        .alpha(if (disabled) ZcOpacity.disabled else 1f)
                        .clickable(enabled = !disabled, role = Role.Button) { onValueChange(d) }
                        .semantics { contentDescription = ZcDates.format(LocalDate.parse(d).atStartOfDay().toInstant(ZoneOffset.UTC), ZcDateStyle.FULL, lang, "UTC"); this.selected = on },
                    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
                ) {
                    ZcText(stripMonth(d, lang), Modifier.clearAndSetSemantics { }, style = ZcType.tiny, color = if (on) c.onPrimary else c.textMuted)
                    ZcText(d.substring(8).toInt().toString(), Modifier.clearAndSetSemantics { }, style = ZcType.body.copy(fontFeatureSettings = "tnum"), weight = ZcWeight.medium, color = fg)
                }
            }
        }
        ZcIconButton(ZcIcons.sAltArrowRight, ctx.getString(R.string.zc_ui_dias_siguientes), { shift(1) }, enabled = canNext, small = true)
    }
}
