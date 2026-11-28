import SwiftUI
import XCTest
import ZonacardsTokens
@testable import ZonacardsUI

/// Plantillas de página (`ZCListPage`, `ZCDetailPage`, `ZCFormPage`, `ZCDashboardPage`) y `ZCPageHeader`: se dibujan en todas las marcas y
/// modos, con y sin las pantallas opcionales (KPI, filtros, pie, columna lateral, pasos, alertas).
final class PagesTests: XCTestCase {
    @MainActor
    private func render<V: View>(_ brand: ZCBrand, _ dark: Bool, width: CGFloat = 390, @ViewBuilder _ content: () -> V) {
        let view = ZCThemeProvider(brand: brand, dark: dark) { content().frame(height: 500) }
        let host = UIHostingController(rootView: view)
        host.loadViewIfNeeded()
        host.view.frame = CGRect(x: 0, y: 0, width: width, height: 500)
        host.view.layoutIfNeeded()
        XCTAssertGreaterThan(host.view.intrinsicContentSize.height, 0, "\(brand) \(dark)")
    }

    @MainActor
    func testTheHeaderRendersWithAndWithoutActions() {
        for brand in ZCBrand.allCases {
            for dark in [false, true] {
                render(brand, dark) {
                    VStack(alignment: .leading, spacing: 12) {
                        ZCPageHeader("Lotes", subtitle: "128 lotes") { ZCButton("Nuevo lote", size: .sm) {} }
                        ZCPageHeader("Resumen")
                    }
                }
            }
        }
    }

    @MainActor
    func testTheListPageRendersWithAllOrOnlyTheRequiredParts() {
        for brand in ZCBrand.allCases {
            for dark in [false, true] {
                render(brand, dark) {
                    ZCListPage(header: { ZCPageHeader("Lotes") }, kpis: { ZCText("KPI") }, filters: { ZCText("Filtros") },
                               content: { ZCText("Contenido") }, footer: { ZCText("1 de 3") })
                }
                render(brand, dark) {
                    ZCListPage(header: { ZCPageHeader("Lotes") }, content: { ZCText("Contenido") })
                }
            }
        }
    }

    @MainActor
    func testTheDetailPageRendersWithAndWithoutAside() {
        for brand in ZCBrand.allCases {
            render(brand, false) {
                ZCDetailPage(header: { ZCPageHeader("Lote") }, tabs: { ZCText("Pestañas") }, content: { ZCText("Datos") }, aside: { ZCText("Actividad") })
            }
            render(brand, true) {
                ZCDetailPage(header: { ZCPageHeader("Lote") }, tabs: { ZCText("Pestañas") }, content: { ZCText("Datos") })
            }
        }
    }

    @MainActor
    func testTheFormPageRendersWithAndWithoutSteps() {
        for brand in ZCBrand.allCases {
            for dark in [false, true] {
                render(brand, dark) {
                    ZCFormPage(header: { ZCPageHeader("Nuevo cliente") }, steps: { ZCText("Paso 1 de 3") }, content: { ZCText("Campos") },
                               actions: { ZCButton("Guardar") {} })
                }
                render(brand, dark) {
                    ZCFormPage(header: { ZCPageHeader("Nuevo cliente") }, content: { ZCText("Campos") }, actions: { ZCButton("Guardar") {} })
                }
            }
        }
    }

    @MainActor
    func testTheDashboardPageRendersWithAndWithoutAlerts() {
        for brand in ZCBrand.allCases {
            render(brand, false) {
                ZCDashboardPage(header: { ZCPageHeader("Resumen") }, kpis: { ZCText("KPI") },
                                charts: [AnyView(ZCText("Gráfico 1")), AnyView(ZCText("Gráfico 2")), AnyView(ZCText("Gráfico 3"))],
                                aside: { ZCText("Alerta") })
            }
            render(brand, true) {
                ZCDashboardPage(header: { ZCPageHeader("Resumen") }, kpis: { ZCText("KPI") }, charts: [])
            }
        }
    }
}
