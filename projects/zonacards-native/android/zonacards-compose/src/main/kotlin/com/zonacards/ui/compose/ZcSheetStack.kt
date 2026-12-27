package com.zonacards.ui.compose

import androidx.compose.runtime.Stable
import androidx.compose.runtime.mutableStateListOf

/**
 * Pila de fichas de un sheet o panel (patrón «Ficha sobre ficha», como `SheetStack` de la web): desde una ficha se abre un registro
 * relacionado y el sheet cambia de contenido y ofrece volver; nunca se apilan sheets. Es solo la lógica: la pantalla dibuja `current` y un
 * botón «Volver a {previous}».
 *
 *     val stack = remember { ZcSheetStack<Ficha>() }
 *     stack.open(Ficha("Evento X"))            // abre el sheet con la primera ficha
 *     stack.push(Ficha("Inscripción de Ana"))
 *     stack.backTo()?.title                    // «Evento X»: el texto de «Volver a …»; null en la primera (el botón pasa a «Cerrar»)
 *     stack.back()                             // saca la actual; al vaciarse, `isOpen` pasa a false
 *
 * A diferencia de la web no guarda el foco: Compose lo devuelve al elemento que abrió el sheet cuando este se cierra.
 */
@Stable
class ZcSheetStack<T> {
    private val items = mutableStateListOf<T>()

    val isOpen: Boolean get() = items.isNotEmpty()
    val depth: Int get() = items.size
    val current: T? get() = items.lastOrNull()
    /** La ficha a la que vuelve «Volver»; null en la primera. */
    val previous: T? get() = if (items.size >= 2) items[items.size - 2] else null
    /** Los elementos de la pila, de la primera a la actual. */
    val all: List<T> get() = items.toList()

    /** Abre el sheet con una ficha, descartando lo que hubiera. */
    fun open(item: T) { items.clear(); items.add(item) }

    /** Abre un registro relacionado: el sheet cambia de contenido y la ficha actual queda detrás. */
    fun push(item: T) { items.add(item) }

    /** Vuelve a la ficha anterior; si era la primera, cierra el sheet. */
    fun back() { if (items.isNotEmpty()) items.removeAt(items.size - 1) }

    /** Cierra el sheet y vacía la pila. */
    fun close() { items.clear() }

    /** Texto de «Volver a …»: la ficha anterior; null si no hay (el botón pasa a «Cerrar»). */
    fun backTo(): T? = previous
}
