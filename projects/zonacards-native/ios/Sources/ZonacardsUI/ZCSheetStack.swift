import SwiftUI

/// Pila de fichas de un sheet o panel (patrón «Ficha sobre ficha», como `SheetStack` de la web): desde una ficha se abre un registro
/// relacionado y el sheet cambia de contenido y ofrece volver; nunca se apilan sheets. Es solo la lógica: la pantalla dibuja `current` y un
/// botón «Volver a {previous}».
///
///     @State private var stack = ZCSheetStack<Ficha>()
///     stack.open(Ficha(title: "Evento X"))        // abre el sheet con la primera ficha
///     stack.push(Ficha(title: "Inscripción de Ana"))
///     stack.backTo()?.title                        // «Evento X»: el texto de «Volver a …»; nil en la primera (el botón pasa a «Cerrar»)
///     stack.back()                                 // saca la actual; al vaciarse, `isOpen` pasa a false
///
/// Para `.sheet(isPresented:)` usa `Binding(get: { stack.isOpen }, set: { if !$0 { stack.close() } })`. A diferencia de la web no guarda
/// el foco: SwiftUI lo devuelve al elemento que abrió el sheet cuando este se cierra.
@Observable
public final class ZCSheetStack<Item> {
    private var items: [Item] = []

    public init() {}

    public var isOpen: Bool { !items.isEmpty }
    public var depth: Int { items.count }
    public var current: Item? { items.last }
    /// La ficha a la que vuelve «Volver»; nil en la primera.
    public var previous: Item? { items.count >= 2 ? items[items.count - 2] : nil }
    /// Los elementos de la pila, de la primera a la actual.
    public var all: [Item] { items }

    /// Abre el sheet con una ficha, descartando lo que hubiera.
    public func open(_ item: Item) { items = [item] }

    /// Abre un registro relacionado: el sheet cambia de contenido y la ficha actual queda detrás.
    public func push(_ item: Item) { items.append(item) }

    /// Vuelve a la ficha anterior; si era la primera, cierra el sheet.
    public func back() { if !items.isEmpty { items.removeLast() } }

    /// Cierra el sheet y vacía la pila.
    public func close() { items = [] }

    /// Texto de «Volver a …»: la ficha anterior; nil si no hay (el botón pasa a «Cerrar»).
    public func backTo() -> Item? { previous }
}
