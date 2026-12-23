import SwiftUI
import UIKit
import ZonacardsTokens

// Plantillas de página (equivalen a `zc-list-page`, `zc-detail-page`, `zc-form-page`, `zc-dashboard-page` de la web y a `ZcListPage`… de Android):
// solo distribuyen organismos; no traen datos ni textos. El ancho decide la distribución con los mismos puntos de quiebre que la web
// (`ZCBreakpoint.md` 768 y `.lg` 1024), por el ancho de la pantalla. Una pantalla no usada se pasa como `EmptyView()`
// o se omite con el inicializador corto.

private var zcScreenWidth: CGFloat { UIScreen.main.bounds.width }

/// Separación entre bloques de una página: 16 en teléfono y 24 desde 768 (`--space-page-block`).
private var zcPageBlock: CGFloat { zcScreenWidth >= ZCBreakpoint.md ? 24 : ZCSpacing.pageBlock }

/// Distribución de las acciones de `ZCPageHeader` en teléfono cuando se conocen la acción principal y las secundarias.
enum ZCPageHeaderPhoneLayout: Equatable {
    /// Sin acción principal: las secundarias se quedan junto al título.
    case besideTitle
    /// Con principal y una o dos acciones en total: una fila debajo del título, cada una a partes iguales.
    case fullRow
    /// Con principal y tres o más acciones: la principal ocupa su fila y las demás van de a dos.
    case primaryThenPairs
}

/// Encabezado de página: título (encabezado para VoiceOver), subtítulo y acciones. Desde 768 las acciones van a la derecha del título;
/// antes, debajo y a lo ancho. Con `init(_:subtitle:primary:secondary:)` (se conocen la principal y las secundarias) el teléfono se acomoda como la web
/// (`zc-page-header`): sin principal las secundarias se quedan junto al título; con 3 o más acciones la principal ocupa su fila y las demás van de a dos.
public struct ZCPageHeader<Actions: View>: View {
    @Environment(\.zcTheme) private var theme
    private let title: String
    private let subtitle: String?
    private let actions: Actions
    private let split: (primary: AnyView?, secondary: [AnyView])?

    public init(_ title: String, subtitle: String? = nil, @ViewBuilder actions: () -> Actions) {
        self.title = title
        self.subtitle = subtitle
        self.actions = actions()
        self.split = nil
    }

    init(title: String, subtitle: String?, primary: AnyView?, secondary: [AnyView], actions: Actions) {
        self.title = title
        self.subtitle = subtitle
        self.actions = actions
        self.split = (primary, secondary)
    }

    /// Distribución en teléfono según haya acción principal y cuántas acciones haya en total (la principal cuenta).
    static func phoneLayout(hasPrimary: Bool, count: Int) -> ZCPageHeaderPhoneLayout {
        if !hasPrimary { return .besideTitle }
        return count >= 3 ? .primaryThenPairs : .fullRow
    }

    private var titleBlock: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title)
                .font(.zc(ZCType.heading, theme: theme).weight(ZCWeight.semibold))
                .foregroundStyle(theme.colors.text)
                .accessibilityAddTraits(.isHeader)
            if let subtitle {
                ZCText(subtitle, style: ZCType.bodySm, tone: .muted)
            }
        }
    }

    private func row(_ views: [AnyView]) -> some View {
        HStack(spacing: ZCSpacing.inline) {
            ForEach(Array(views.enumerated()), id: \.offset) { _, v in v }
        }
    }

    /// Acciones repartidas por fila a partes iguales; una fila con una sola deja la otra mitad vacía.
    private func pairs(_ views: [AnyView]) -> some View {
        let rows: [[AnyView]] = stride(from: 0, to: views.count, by: 2).map { Array(views[$0..<min($0 + 2, views.count)]) }
        return VStack(spacing: ZCSpacing.inline) {
            ForEach(Array(rows.enumerated()), id: \.offset) { _, r in
                HStack(spacing: ZCSpacing.inline) {
                    ForEach(Array(r.enumerated()), id: \.offset) { _, v in v.frame(maxWidth: .infinity) }
                    if r.count == 1 { Color.clear.frame(maxWidth: .infinity, maxHeight: 0) }
                }
            }
        }
    }

    @ViewBuilder private func splitBody(_ primary: AnyView?, _ secondary: [AnyView]) -> some View {
        let all: [AnyView] = secondary + (primary.map { [$0] } ?? [])
        if zcScreenWidth >= ZCBreakpoint.md {
            HStack(alignment: .center, spacing: ZCSpacing.group) {
                titleBlock.frame(maxWidth: .infinity, alignment: .leading)
                row(all)
            }
        } else {
            switch Self.phoneLayout(hasPrimary: primary != nil, count: all.count) {
            case .besideTitle:
                HStack(alignment: .center, spacing: ZCSpacing.group) {
                    titleBlock.frame(maxWidth: .infinity, alignment: .leading)
                    row(all)
                }
            case .fullRow:
                VStack(alignment: .leading, spacing: ZCSpacing.group) {
                    titleBlock
                    HStack(spacing: ZCSpacing.inline) {
                        ForEach(Array(all.enumerated()), id: \.offset) { _, v in v.frame(maxWidth: .infinity) }
                    }
                }
            case .primaryThenPairs:
                VStack(alignment: .leading, spacing: ZCSpacing.group) {
                    titleBlock
                    if let primary { primary.frame(maxWidth: .infinity) }
                    pairs(secondary)
                }
            }
        }
    }

    public var body: some View {
        if let split {
            splitBody(split.primary, split.secondary)
        } else if zcScreenWidth >= ZCBreakpoint.md {
            HStack(alignment: .center, spacing: ZCSpacing.group) {
                titleBlock.frame(maxWidth: .infinity, alignment: .leading)
                HStack(spacing: ZCSpacing.inline) { actions }
            }
        } else {
            VStack(alignment: .leading, spacing: ZCSpacing.group) {
                titleBlock
                HStack(spacing: ZCSpacing.inline) { actions }
            }
        }
    }
}

public extension ZCPageHeader where Actions == EmptyView {
    init(_ title: String, subtitle: String? = nil) {
        self.init(title, subtitle: subtitle) { EmptyView() }
    }

    /// Con la acción principal y las secundarias por separado (cada una como `AnyView`): en teléfono, sin principal las secundarias se quedan junto
    /// al título; con 3 o más acciones la principal ocupa su fila y las demás van de a dos.
    init(_ title: String, subtitle: String? = nil, primary: AnyView?, secondary: [AnyView]) {
        self.init(title: title, subtitle: subtitle, primary: primary, secondary: secondary, actions: EmptyView())
    }
}

/// Columna de página con desplazamiento y los márgenes del sistema (`ZCSpacing.marginPage` y `marginPageY`).
private struct ZCPageColumn<Content: View>: View {
    private let content: Content
    init(@ViewBuilder content: () -> Content) { self.content = content() }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: zcPageBlock) { content }
                .frame(maxWidth: ZCSpacing.contentMax, alignment: .topLeading)
                .frame(maxWidth: .infinity, alignment: .top)
                .padding(.horizontal, ZCSpacing.marginPage)
                .padding(.vertical, ZCSpacing.marginPageY)
        }
    }
}

/// Plantilla de listado: encabezado → KPI → filtros → contenido → pie (paginador a la derecha).
public struct ZCListPage<Header: View, Kpis: View, Filters: View, Content: View, Footer: View>: View {
    private let header: Header
    private let kpis: Kpis
    private let filters: Filters
    private let content: Content
    private let footer: Footer

    public init(@ViewBuilder header: () -> Header, @ViewBuilder kpis: () -> Kpis, @ViewBuilder filters: () -> Filters,
                @ViewBuilder content: () -> Content, @ViewBuilder footer: () -> Footer) {
        self.header = header()
        self.kpis = kpis()
        self.filters = filters()
        self.content = content()
        self.footer = footer()
    }

    public var body: some View {
        ZCPageColumn {
            header
            kpis
            filters
            content
            HStack { Spacer(minLength: 0); footer }
        }
    }
}

public extension ZCListPage where Kpis == EmptyView, Filters == EmptyView, Footer == EmptyView {
    init(@ViewBuilder header: () -> Header, @ViewBuilder content: () -> Content) {
        self.init(header: header, kpis: { EmptyView() }, filters: { EmptyView() }, content: content, footer: { EmptyView() })
    }
}

/// Plantilla de ficha: encabezado → pestañas → contenido y, desde 1024, una columna lateral (2/3 y 1/3); antes, debajo.
public struct ZCDetailPage<Header: View, Tabs: View, Content: View, Aside: View>: View {
    private let header: Header
    private let tabs: Tabs
    private let content: Content
    private let aside: Aside
    private let hasAside: Bool

    fileprivate init(parts header: Header, tabs: Tabs, content: Content, aside: Aside, hasAside: Bool) {
        self.header = header
        self.tabs = tabs
        self.content = content
        self.aside = aside
        self.hasAside = hasAside
    }

    public init(@ViewBuilder header: () -> Header, @ViewBuilder tabs: () -> Tabs, @ViewBuilder content: () -> Content, @ViewBuilder aside: () -> Aside) {
        self.init(parts: header(), tabs: tabs(), content: content(), aside: aside(), hasAside: true)
    }

    public var body: some View {
        ZCPageColumn {
            header
            tabs
            if hasAside && zcScreenWidth >= ZCBreakpoint.lg {
                HStack(alignment: .top, spacing: 24) {
                    VStack(alignment: .leading, spacing: 24) { content }.frame(maxWidth: .infinity, alignment: .topLeading)
                    VStack(alignment: .leading, spacing: ZCSpacing.card) { aside }.frame(maxWidth: .infinity, alignment: .topLeading)
                }
            } else {
                VStack(alignment: .leading, spacing: 24) {
                    content
                    if hasAside { VStack(alignment: .leading, spacing: ZCSpacing.card) { aside } }
                }
            }
        }
    }
}

public extension ZCDetailPage where Aside == EmptyView {
    /// Sin columna lateral: el contenido usa todo el ancho.
    init(@ViewBuilder header: () -> Header, @ViewBuilder tabs: () -> Tabs, @ViewBuilder content: () -> Content) {
        self.init(parts: header(), tabs: tabs(), content: content(), aside: EmptyView(), hasAside: false)
    }
}

/// Plantilla de formulario: ancho máximo 880 centrado, encabezado → pasos → secciones; las acciones van en un pie fijo abajo,
/// con borde superior, alineadas a la derecha (en teléfono, sobre `surface`).
public struct ZCFormPage<Header: View, Steps: View, Content: View, Actions: View>: View {
    @Environment(\.zcTheme) private var theme
    private let header: Header
    private let steps: Steps
    private let content: Content
    private let actions: Actions

    public init(@ViewBuilder header: () -> Header, @ViewBuilder steps: () -> Steps, @ViewBuilder content: () -> Content, @ViewBuilder actions: () -> Actions) {
        self.header = header()
        self.steps = steps()
        self.content = content()
        self.actions = actions()
    }

    public var body: some View {
        let c = theme.colors
        let phone = zcScreenWidth < ZCBreakpoint.md
        ScrollView {
            VStack(alignment: .leading, spacing: zcPageBlock) {
                header
                steps
                content
            }
            .frame(maxWidth: ZCSpacing.contentNarrow, alignment: .topLeading)
            .frame(maxWidth: .infinity, alignment: .top)
            .padding(.horizontal, ZCSpacing.marginPage)
            .padding(.vertical, ZCSpacing.marginPageY)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(spacing: 0) {
                Rectangle().fill(c.border).frame(height: 1)
                HStack(spacing: ZCSpacing.group) { Spacer(minLength: 0); actions }
                    .frame(maxWidth: ZCSpacing.contentNarrow)
                    .padding(.horizontal, ZCSpacing.marginPage)
                    .padding(.vertical, ZCSpacing.group)
                    .frame(maxWidth: .infinity)
            }
            .background(phone ? c.surface : c.bg)
        }
    }
}

public extension ZCFormPage where Steps == EmptyView {
    init(@ViewBuilder header: () -> Header, @ViewBuilder content: () -> Content, @ViewBuilder actions: () -> Actions) {
        self.init(header: header, steps: { EmptyView() }, content: content, actions: actions)
    }
}

/// Plantilla de panel: encabezado → KPI → gráficos (2 columnas desde 1024, separación 16) → alertas a todo el ancho.
/// Los gráficos se pasan como lista: `charts: [AnyView(ZCChart(...)), AnyView(...)]`.
public struct ZCDashboardPage<Header: View, Kpis: View, Aside: View>: View {
    private let header: Header
    private let kpis: Kpis
    private let charts: [AnyView]
    private let aside: Aside

    public init(@ViewBuilder header: () -> Header, @ViewBuilder kpis: () -> Kpis, charts: [AnyView], @ViewBuilder aside: () -> Aside) {
        self.header = header()
        self.kpis = kpis()
        self.charts = charts
        self.aside = aside()
    }

    private var columns: [GridItem] {
        let n = zcScreenWidth >= ZCBreakpoint.lg ? 2 : 1
        return Array(repeating: GridItem(.flexible(), spacing: 16, alignment: .top), count: n)
    }

    public var body: some View {
        ZCPageColumn {
            header
            kpis
            LazyVGrid(columns: columns, alignment: .leading, spacing: 16) {
                ForEach(Array(charts.enumerated()), id: \.offset) { _, chart in chart }
            }
            VStack(alignment: .leading, spacing: ZCSpacing.card) { aside }
        }
    }
}

public extension ZCDashboardPage where Aside == EmptyView {
    init(@ViewBuilder header: () -> Header, @ViewBuilder kpis: () -> Kpis, charts: [AnyView]) {
        self.init(header: header, kpis: kpis, charts: charts, aside: { EmptyView() })
    }
}
