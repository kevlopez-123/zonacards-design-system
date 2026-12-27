package com.zonacards.ui.compose

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class GroupSelectionTest {
    private val opts = listOf(
        ZcSelectOption("pe-lim", "Lima", group = "Perú"), ZcSelectOption("pe-cus", "Cusco", group = "Perú"), ZcSelectOption("pe-x", "Cerrada", group = "Perú", disabled = true),
        ZcSelectOption("co-bog", "Bogotá", group = "Colombia"), ZcSelectOption("sin", "Sin grupo"),
    )

    @Test fun oneButtonPerGroupCountingOnlyEnabledOptions() {
        val b = ZcGroupSelection.buttons(opts, emptySet())
        assertEquals(listOf("Perú" to 2, "Colombia" to 1), b.map { it.name to it.total })
        assertTrue(b.none { it.all })
    }

    @Test fun markedWhenAllItsOptionsAreSelected() {
        val b = ZcGroupSelection.buttons(opts, setOf("pe-lim", "pe-cus"))
        assertEquals(listOf(true, false), b.map { it.all })
    }

    @Test fun togglingSelectsTheGroupAndThenClearsIt() {
        val on = ZcGroupSelection.toggle(opts, setOf("co-bog"), "Perú")
        assertEquals(setOf("co-bog", "pe-lim", "pe-cus"), on)
        assertEquals(setOf("co-bog"), ZcGroupSelection.toggle(opts, on, "Perú"))
    }

    @Test fun noButtonsWithOneGroupOrNone() {
        assertTrue(ZcGroupSelection.buttons(opts.filter { it.group != "Colombia" }, emptySet()).isEmpty())
        assertTrue(ZcGroupSelection.buttons(listOf(ZcSelectOption(1, "a"), ZcSelectOption(2, "b")), emptySet()).isEmpty())
    }
}
