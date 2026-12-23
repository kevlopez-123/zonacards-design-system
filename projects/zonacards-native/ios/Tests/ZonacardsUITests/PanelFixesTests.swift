import SwiftUI
import XCTest
import ZonacardsTokens
@testable import ZonacardsUI

/// Correcciones del panel de revisión: reglas puras (ancho de etiquetas de barras, fecha y hora en columna, distribución del encabezado) y que las piezas
/// cambiadas se dibujen en todas las marcas y modos, en ancho angosto y amplio.
final class PanelFixesTests: XCTestCase {
    @MainActor
    private func render<V: View>(_ brand: ZCBrand, _ dark: Bool, width: CGFloat = 390, @ViewBuilder _ content: () -> V) {
        let view = ZCThemeProvider(brand: brand, dark: dark) { content() }
        let host = UIHostingController(rootView: view)
        host.loadViewIfNeeded()
        host.view.frame = CGRect(x: 0, y: 0, width: width, height: 900)
        host.view.layoutIfNeeded()
        XCTAssertGreaterThan(host.view.intrinsicContentSize.height, 0, "\(brand) \(dark)")
    }

    func testBarLabelWidthFollowsTheAvailableWidth() {
        XCTAssertEqual(zcBarLabelWidth(0, narrow: true), 80)
        XCTAssertEqual(zcBarLabelWidth(0, narrow: false), 120)
        XCTAssertEqual(zcBarLabelWidth(100, narrow: true), 80)     // 40 % = 40: sube al mínimo
        XCTAssertEqual(zcBarLabelWidth(390, narrow: true), 156)    // 40 % de 390
        XCTAssertEqual(zcBarLabelWidth(1000, narrow: false), 240)  // tope
        XCTAssertEqual(zcBarLabelWidth(500, narrow: false), 200)
    }

    func testDateTimeStacksOnNarrowWidths() {
        XCTAssertTrue(ZCDateTimeField.stacks(width: 390))
        XCTAssertTrue(ZCDateTimeField.stacks(width: ZCBreakpoint.sm - 1))
        XCTAssertFalse(ZCDateTimeField.stacks(width: ZCBreakpoint.sm))
        XCTAssertFalse(ZCDateTimeField.stacks(width: 1024))
    }

    func testPageHeaderPhoneLayout() {
        typealias H = ZCPageHeader<EmptyView>
        XCTAssertEqual(H.phoneLayout(hasPrimary: false, count: 1), .besideTitle)
        XCTAssertEqual(H.phoneLayout(hasPrimary: false, count: 4), .besideTitle)
        XCTAssertEqual(H.phoneLayout(hasPrimary: true, count: 1), .fullRow)
        XCTAssertEqual(H.phoneLayout(hasPrimary: true, count: 2), .fullRow)
        XCTAssertEqual(H.phoneLayout(hasPrimary: true, count: 3), .primaryThenPairs)
        XCTAssertEqual(H.phoneLayout(hasPrimary: true, count: 5), .primaryThenPairs)
    }

    func testTimelineItemSpokenText() {
        XCTAssertEqual(ZCTimelineItem(icon: .sBox, title: "Creado").spoken, "Creado")
        XCTAssertEqual(ZCTimelineItem(icon: .sBox, title: "Creado", meta: "Ana", date: "12/03/2026 09:30").spoken, "Creado. 12/03/2026 09:30. Ana")
        XCTAssertNotNil(ZCTimelineItem(icon: .sBox, title: "Con detalle", detail: { Text("Antes y después") }).detail)
        XCTAssertNil(ZCTimelineItem(icon: .sBox, title: "Sin detalle").detail)
    }

    @MainActor
    func testFieldsAndDisplayRenderInEveryBrandAndMode() {
        for brand in ZCBrand.allCases {
            for dark in [false, true] {
                for width in [CGFloat(320), 390, 820] {
                    render(brand, dark, width: width) {
                        VStack(alignment: .leading, spacing: 12) {
                            ZCMoneyField("Monto", amount: .constant(39), country: "pe")
                            ZCMoneyField("Monto", amount: .constant(1250), country: "cl")
                            ZCDateTimeField("Envío", value: .constant("2026-12-24T09:30"))
                            ZCDateTimeField("Envío", value: .constant(nil), error: "Elige fecha y hora", required: true)
                            ZCCard("Solo título", icon: .sBox)
                            ZCCard("Con subtítulo", subtitle: "hoy", icon: .sBox)
                            ZCKpi(label: "Ventas del mes", value: "S/ 1,200.00", delta: -12.9, deltaLabel: "vs. S/ 2,890.77")
                            ZCKpi(label: "Ventas", value: "10", delta: 5)
                            ZCTimeline(items: [
                                ZCTimelineItem(icon: .sBox, title: "Creado", meta: "Ana", date: "12/03/2026 09:30"),
                                ZCTimelineItem(icon: .sBox, title: "Cambio", date: "13/03/2026 10:00", detail: { Text("Antes: 10 · Después: 12") }),
                            ])
                            ZCCalendar(month: .constant("2026-11-01"), today: "2026-11-23", rangeStart: "2026-11-10", rangeEnd: "2026-11-18", onPick: { _ in })
                            ZCPageHeader("Lotes", subtitle: "128 lotes", primary: AnyView(ZCButton("Nuevo", size: .sm) {}), secondary: [AnyView(ZCButton("Exportar", variant: .outline, size: .sm) {}), AnyView(ZCButton("Filtrar", variant: .outline, size: .sm) {})])
                            ZCPageHeader("Lotes", primary: nil, secondary: [AnyView(ZCButton("Exportar", variant: .outline, size: .sm) {})])
                        }
                    }
                }
            }
        }
    }

    @MainActor
    func testLocationPickerWithLocationErrorAndOperationCharts() {
        let sample = ZCChartData(categories: ["Entretenimiento", "Viajes", "Comida"], series: [ZCChartSeries(name: "S", values: [120, 80, nil])])
        for brand in ZCBrand.allCases {
            for dark in [false, true] {
                render(brand, dark) {
                    VStack {
                        ZCLocationPicker("Punto", value: .constant(nil), onUseMyLocation: {}, locationError: "No se obtuvo la señal")
                        ZCChart(data: sample, kind: .barH, description: "Barras")
                        ZCChart(data: sample, kind: .funnel, description: "Embudo")
                        ZCChart(data: ZCChartData(categories: ["A", "B"], series: [ZCChartSeries(name: "S", values: [0, 0])]), kind: .funnel, description: "Embudo en cero")
                    }
                }
            }
        }
    }

    @MainActor
    func testSheetBodyWithEmptyContentRenders() {
        for brand in ZCBrand.allCases {
            render(brand, false) {
                ZCSheetBody(title: "Solo título", footer: { EmptyView() }, content: { EmptyView() })
                    .frame(height: 300)
            }
        }
    }
}
