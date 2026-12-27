package com.zonacards.ui.compose

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SheetStackTest {
    @Test fun openPushBackAndClose() {
        val s = ZcSheetStack<String>()
        assertFalse(s.isOpen); assertNull(s.current)
        s.open("Evento")
        assertTrue(s.isOpen); assertEquals("Evento", s.current); assertNull(s.backTo()); assertEquals(1, s.depth)
        s.push("Inscripción"); s.push("Pago")
        assertEquals("Pago", s.current); assertEquals("Inscripción", s.backTo()); assertEquals(3, s.depth)
        assertEquals(listOf("Evento", "Inscripción", "Pago"), s.all)
        s.back(); assertEquals("Inscripción", s.current); assertEquals("Evento", s.backTo())
        s.back(); assertEquals("Evento", s.current); assertNull(s.backTo())
        s.back(); assertFalse(s.isOpen)
        s.back(); assertFalse(s.isOpen)
        s.open("A"); s.push("B"); s.close()
        assertFalse(s.isOpen); assertEquals(0, s.depth)
    }

    @Test fun openReplacesWhatWasThere() {
        val s = ZcSheetStack<Int>()
        s.open(1); s.push(2); s.open(3)
        assertEquals(listOf(3), s.all)
    }
}
