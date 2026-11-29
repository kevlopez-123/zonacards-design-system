import SnapshotTesting
import SwiftUI
import XCTest
import ZonacardsTokens
import ZonacardsUI
@testable import ZonacardsCatalog

/// Captura de cada plantilla de página (`ZCListPage`, `ZCDetailPage`, `ZCFormPage`, `ZCDashboardPage`) a pantalla completa, en claro y oscuro.
/// La captura de la sección «Adaptable» solo muestra la primera pantalla del catálogo; aquí se ve cada plantilla entera.
/// Cambio intencional: correr con la variable ZC_RECORD=1 y subir las capturas nuevas (`__Snapshots__`).
@MainActor
final class PagesSnapshotTests: XCTestCase {
    override func invokeTest() {
        let record = ProcessInfo.processInfo.environment["ZC_RECORD"] == "1"
        withSnapshotTesting(record: record ? .all : .missing) { super.invokeTest() }
    }

    private func kpis() -> some View {
        HStack(spacing: ZCSpace.v3) {
            ForEach(["Emitidas 12,480", "Redención 73 %"], id: \.self) { text in
                ZCText(text, style: ZCType.bodySm)
                    .padding(ZCSpace.v3)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .overlay(RoundedRectangle(cornerRadius: ZCRadius.md).stroke(Color.gray.opacity(0.3)))
            }
        }
    }

    private func page(_ name: String) -> AnyView {
        switch name {
        case "listado":
            return AnyView(ZCListPage(header: {
                ZCPageHeader("Lotes", subtitle: "128 lotes") { ZCButton("Nuevo lote", size: .sm) {} }
            }, kpis: { kpis() }, filters: {
                ZCText("Buscar, estado, país…", style: ZCType.caption, tone: .muted)
            }, content: {
                ForEach(["Navidad 2026", "Bono de productividad", "Cyber Wow"], id: \.self) { n in
                    ZCText(n, style: ZCType.body).frame(maxWidth: .infinity, alignment: .leading).padding(ZCSpace.v4)
                }
            }, footer: {
                ZCText("1 – 25 de 128", style: ZCType.caption, tone: .muted)
            }))
        case "ficha":
            return AnyView(ZCDetailPage(header: {
                ZCPageHeader("Navidad 2026", subtitle: "#02829 · Interbank") { ZCButton("Acciones", variant: .outline, size: .sm) {} }
            }, tabs: {
                ZCText("Datos · Códigos · Envíos", style: ZCType.bodySm, tone: .muted)
            }, content: {
                kpis()
                ZCText("Contenido principal de la ficha.", style: ZCType.body)
            }, aside: {
                ZCText("Actividad reciente", style: ZCType.titleSm)
                ZCText("Hoy 09:14 · Ana pidió anular 3 códigos", style: ZCType.caption, tone: .muted)
            }))
        case "formulario":
            return AnyView(ZCFormPage(header: {
                ZCPageHeader("Nuevo cliente")
            }, steps: {
                ZCText("Paso 1 de 3 · Empresa", style: ZCType.bodySm, tone: .muted)
            }, content: {
                ZCText("Razón social", style: ZCType.bodySm)
                ZCText("Los campos del formulario, uno por fila en teléfono.", style: ZCType.body)
            }, actions: {
                ZCButton("Cancelar", variant: .ghost) {}
                ZCButton("Continuar") {}
            }))
        default:
            return AnyView(ZCDashboardPage(header: {
                ZCPageHeader("Resumen") { ZCButton("Exportar", variant: .outline, size: .sm) {} }
            }, kpis: { kpis() }, charts: [
                AnyView(ZCText("Gráfico: redenciones por día", style: ZCType.bodySm, tone: .muted).frame(maxWidth: .infinity, minHeight: 120)),
                AnyView(ZCText("Gráfico: top clientes", style: ZCType.bodySm, tone: .muted).frame(maxWidth: .infinity, minHeight: 120)),
            ], aside: {
                ZCText("Alerta: 1,204 códigos vencen en 30 días", style: ZCType.bodySm)
            }))
        }
    }

    func testPageTemplates() {
        for name in ["listado", "ficha", "formulario", "panel"] {
            for dark in [false, true] {
                let view = ZCThemeProvider(brand: .zonacards, dark: dark) { page(name) }
                let host = UIHostingController(rootView: view)
                assertSnapshot(
                    of: host,
                    as: .image(on: .iPhone13, precision: 0.99, perceptualPrecision: 0.98),
                    named: "\(name)-\(dark ? "oscuro" : "claro")"
                )
            }
        }
    }
}
