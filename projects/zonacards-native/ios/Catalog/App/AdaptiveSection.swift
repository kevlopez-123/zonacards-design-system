import SwiftUI
import ZonacardsTokens
import ZonacardsUI

/// Adaptable: navegación que cambia entre barra inferior (iPhone) y barra lateral (iPad), y lista con detalle. Cada demo fuerza el ancho que muestra.
struct AdaptiveSection: View {
    @State private var nav = "lotes"
    @State private var picked = "lote-2829"

    private let navItems = [
        ZCNavItem(id: "inicio", label: "Inicio", icon: .sHomeSmile, iconActive: .sHomeSmileBold),
        ZCNavItem(id: "lotes", label: "Lotes", icon: .sBox, iconActive: .sBoxBold, badge: "3"),
        ZCNavItem(id: "cuenta", label: "Cuenta", icon: .sUserRounded)
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: ZCSpace.v8) {
            group("Navegación en ancho compacto (iPhone)") {
                ZCText("Barra inferior con 3 a 5 destinos. En iPad (ancho regular) se vuelve barra lateral con el contenido al lado.", style: ZCType.caption, tone: .muted)
                ZCAdaptiveScaffold(items: navItems, selection: $nav) { id in
                    VStack { ZCText("Destino: \(id)", style: ZCType.body) }.frame(maxWidth: .infinity, maxHeight: .infinity)
                }
                .environment(\.horizontalSizeClass, .compact)
                .frame(height: 220)
                .clipShape(RoundedRectangle(cornerRadius: ZCRadius.md))
            }
            group("Lista y detalle en ancho regular (iPad)") {
                ZCText("Las dos columnas a la vez; en iPhone se muestra una sola, con Volver.", style: ZCType.caption, tone: .muted)
                ZCListDetail(showsDetail: true, listWidth: 130) {
                    VStack(alignment: .leading, spacing: ZCSpace.v2) {
                        ForEach(["lote-2829", "lote-2830"], id: \.self) { id in
                            ZCButton(id == "lote-2829" ? "#02829" : "#02830", variant: picked == id ? .secondary : .ghost, size: .sm) { picked = id }
                        }
                        Spacer(minLength: 0)
                    }
                    .padding(ZCSpace.v3)
                } detail: {
                    VStack(alignment: .leading, spacing: ZCSpace.v2) {
                        ZCText("Detalle del lote", style: ZCType.titleSm)
                        ZCText(picked, style: ZCType.caption, tone: .muted)
                        Spacer(minLength: 0)
                    }
                    .padding(ZCSpace.v3)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .environment(\.horizontalSizeClass, .regular)
                .frame(height: 160)
                .clipShape(RoundedRectangle(cornerRadius: ZCRadius.md))
            }
            group("Plantillas de página") {
                ZCText("Listado, ficha, formulario y panel: solo distribuyen organismos (encabezado, KPI, filtros, contenido, pie). Desde 768 las acciones del encabezado van a la derecha; la ficha y el panel usan dos columnas desde 1024.", style: ZCType.caption, tone: .muted)
                ZCText("Listado", style: ZCType.bodySm)
                ZCListPage(header: {
                    ZCPageHeader("Lotes", subtitle: "128 lotes") { ZCButton("Nuevo lote", size: .sm) {} }
                }, content: {
                    ZCText("Aquí van los filtros, las tarjetas o la tabla y el paginador.", style: ZCType.caption, tone: .muted)
                })
                .frame(height: 200)
                .clipShape(RoundedRectangle(cornerRadius: ZCRadius.md))
                ZCText("Ficha", style: ZCType.bodySm)
                ZCDetailPage(header: {
                    ZCPageHeader("Navidad 2026", subtitle: "#02829 · Interbank")
                }, tabs: {
                    ZCText("Datos · Códigos · Envíos", style: ZCType.caption, tone: .muted)
                }, content: {
                    ZCText("Contenido principal de la ficha.", style: ZCType.body)
                })
                .frame(height: 200)
                .clipShape(RoundedRectangle(cornerRadius: ZCRadius.md))
                ZCText("Formulario", style: ZCType.bodySm)
                ZCFormPage(header: {
                    ZCPageHeader("Nuevo cliente")
                }, content: {
                    ZCText("Los campos del formulario, uno por fila en teléfono.", style: ZCType.body)
                }, actions: {
                    ZCButton("Cancelar", variant: .ghost) {}
                    ZCButton("Guardar") {}
                })
                .frame(height: 240)
                .clipShape(RoundedRectangle(cornerRadius: ZCRadius.md))
                ZCText("Panel", style: ZCType.bodySm)
                ZCDashboardPage(header: {
                    ZCPageHeader("Resumen")
                }, kpis: {
                    ZCText("Emitidas 12,480 · Redención 73.2 %", style: ZCType.body)
                }, charts: [AnyView(ZCText("Gráfico 1", style: ZCType.caption, tone: .muted)), AnyView(ZCText("Gráfico 2", style: ZCType.caption, tone: .muted))])
                .frame(height: 200)
                .clipShape(RoundedRectangle(cornerRadius: ZCRadius.md))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func group<C: View>(_ title: String, @ViewBuilder _ content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: ZCSpace.v4) {
            ZCText(title, style: ZCType.titleSm)
            content()
        }
    }
}
