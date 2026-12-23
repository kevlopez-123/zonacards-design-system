# Recetas de pantalla

Cinco pantallas completas armadas solo con `zc-*`. Cópialas como punto de partida y cambia los datos, no la estructura. Los bloques `html`
se comprueban solos (`node scripts/check-recipes.mjs`): cada `zc-*` y cada atributo existen en `references/manifest.json`, y pasan las
reglas de `zc-check`. El archivo real completo está citado en cada receta: ábrelo para ver el código TypeScript.

Reglas comunes a todas:
- Plantilla de página de `@zonacards/ui/templates` (`zc-list-page`, `zc-detail-page`, `zc-form-page`, `zc-dashboard-page`) y sus slots `zcPage*`.
- Toda vista tiene cuatro estados: **cargando** (skeleton), **vacío**, **sin resultados** y **error** (con referencia y reintento).
- Textos con `| transloco` (pantallas en `public/i18n`), montos con `<zc-money>` o `formatMoney`, fechas con `formatDate`. Nunca texto fijo.
- Estado = ícono + texto (`zc-badge`), nunca solo color. Espacios con `gap-(--space-*)`, no con la escala suelta entre bloques.

## 1. Listado (filtros, KPI, tarjetas en móvil y tabla en escritorio)

Cuándo: una colección con búsqueda, filtros, orden y paginación. Archivo real: `src/app/features/lotes/lotes.page.html`.

Filtros compartidos entre la barra y el drawer: si salen de una plantilla (`ngTemplateOutlet` dentro de `zcFilterMain`), pásale `ngTemplateOutletInjector="outlet"`; sin él, el outlet anidado no hereda la señal que oculta las etiquetas y se ven duplicadas.

Estado en la URL (filtros, orden, página, vista) con funciones puras como `lotes-query.ts`; paginación, orden y conteos en el servidor;
móvil acumula páginas con "Cargar más". Acciones compartidas con la ficha en un servicio provisto por la página.

```html
<zc-list-page>
  <zc-page-header zcPageHeader [title]="'lotes.titulo' | transloco" [subtitle]="countText()" [crumbs]="crumbs()">
    <a zcButton routerLink="nuevo"><zc-icon name="s:add" [size]="16" />{{ 'lotes.nuevo' | transloco }}</a>
  </zc-page-header>

  <section zcPageKpis [attr.aria-label]="'lotes.kpiTitulo' | transloco">
    @for (s of states; track s) {
      <zc-kpi [label]="look[s].labelKey | transloco" [value]="counts()[s]" [filter]="true" [pressed]="kpiPressed(s)" (pressedChange)="toggleKpi(s)" />
    }
  </section>

  <zc-filter-bar zcPageFilters [searchLabel]="'lotes.buscarEtiqueta' | transloco" [query]="search()" (queryChange)="onSearch($event)"
    [chips]="chips()" [resultText]="resultText()" (removeChip)="removeChip($event)" (clearAll)="clearFilters()">
    <ng-template zcFilterMain>
      <zc-field [label]="'lotes.estado' | transloco">
        <zc-select [options]="stateOptions()" [multiple]="true" [value]="query().state" (valueChange)="setList('state', $event)" />
      </zc-field>
    </ng-template>
  </zc-filter-bar>

  @if (firstLoad()) {
    <zc-skeleton variant="card" />
  } @else if (error()) {
    <zc-state kind="error" icon="s:danger-circle" [title]="'lotes.error.titulo' | transloco" [text]="'lotes.error.texto' | transloco" [reference]="error()!.reference">
      <button zcButton variant="outline" (click)="retry()">{{ 'lotes.error.accion' | transloco }}</button>
    </zc-state>
  } @else if (!total()) {
    <zc-state icon="s:magnifier" [title]="'lotes.sinResultados.titulo' | transloco" [text]="'lotes.sinResultados.texto' | transloco">
      <button zcButton variant="outline" (click)="clearFilters()">{{ 'lotes.sinResultados.accion' | transloco }}</button>
    </zc-state>
  } @else {
    <zc-data-view [view]="view()" (viewChange)="setView($event)">
      <ng-template zcCardsView>
        <ul class="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
          @for (l of items(); track l.id) {
            <li class="min-w-0">
              <zc-card [title]="l.name" [subtitle]="'#' + l.id" icon="s:box" [link]="l.id">
                <zc-menu zcCardAside [label]="'lotes.acciones.de' | transloco: { id: l.id }" [items]="menuFor(l)" [dense]="true" (select)="onMenu($event, l)" />
                <zc-badge [tone]="look[l.state].tone" [icon]="asIcon(look[l.state].icon)">{{ stateLabel(l) }}</zc-badge>
                <div zcCardFooter><zc-flag [code]="l.country" /><span class="min-w-0 break-words">{{ l.giftcard }}</span></div>
              </zc-card>
            </li>
          }
        </ul>
      </ng-template>
      <ng-template zcTableView>
        <zc-data-table [caption]="'lotes.titulo' | transloco" [data]="items()" [columns]="columns()" [rowId]="rowId" [selectable]="true" [manualSort]="true" [(selection)]="selection">
          <zc-pagination zcTableFooter [total]="total()" [(page)]="page" [(pageSize)]="size" [pageSizes]="[25, 50, 100]" />
        </zc-data-table>
      </ng-template>
    </zc-data-view>
  }
</zc-list-page>
```

## 2. Ficha de una entidad (encabezado, estado, KPI, pestañas, actividad)

Cuándo: el detalle de un lote, cliente o solicitud. Archivo real: `src/app/features/lotes/lote-detail.page.html`.

Si la entidad no existe o el servicio falla, el encabezado se conserva con las migas y el cuerpo es un `zc-state`. Una acción de alto riesgo
no se ejecuta: crea una solicitud (maker-checker) y la ficha muestra el aviso "pendiente de aprobación" con quién la pidió y quién aprueba.

```html
<zc-detail-page>
  <zc-page-header zcPageHeader [title]="l.name" [subtitle]="subtitle()" [crumbs]="crumbs()" [live]="false">
    <zc-menu [label]="'lotes.acciones.de' | transloco: { id: l.id }" triggerVariant="outline" [items]="menu()" (select)="onMenu($event)" />
    <button zcButton variant="danger-soft" (click)="askVoid()"><zc-icon name="s:close-circle" [size]="16" />{{ 'lotes.acciones.anular' | transloco }}</button>
  </zc-page-header>

  <zc-tabs zcPageTabs [label]="'lotes.ficha.datos' | transloco" [tabs]="tabs()" [(value)]="tab">
    <div zcTabPanel="datos" class="grid grid-cols-[minmax(0,1fr)] gap-(--space-block)">
      <zc-badge [tone]="look().tone" [icon]="asIcon(look().icon)">{{ stateLabel(l) }}</zc-badge>
      @if (l.pendingVoid) {
        <zc-alert tone="warning" [title]="'lotes.aprobacion.titulo' | transloco">
          {{ 'lotes.aprobacion.texto' | transloco: { user: l.pendingVoid.requestedBy } }}
        </zc-alert>
      }
      <section class="grid grid-cols-[repeat(auto-fit,minmax(168px,1fr))] gap-3" [attr.aria-label]="'lotes.ficha.datos' | transloco">
        <zc-kpi [label]="'lotes.valor' | transloco" [value]="money(l)" icon="s:wallet-money" />
        <zc-kpi [label]="'lotes.disponibles' | transloco" [value]="l.available" icon="s:layers" />
      </section>
      <zc-progress [label]="'lotes.pctActivado' | transloco: { p: pct() }" [value]="l.activated" [max]="l.quantity" [valueText]="pct() + ' %'" />
      <zc-description-list [items]="dataItems()" />
    </div>
    <div zcTabPanel="envios" class="grid grid-cols-[minmax(0,1fr)] gap-3">
      <zc-data-table [caption]="'lotes.ficha.envios' | transloco" [data]="sendList()" [columns]="sendColumns()" [rowId]="sendId" [manualSort]="true" />
    </div>
  </zc-tabs>

  <div zcPageAside>
    <zc-timeline [label]="'lotes.ficha.actividad' | transloco" [items]="activity()" />
  </div>
</zc-detail-page>
```

## 3. Formulario de una sola página (validación al salir del campo, pie fijo)

Cuándo: crear o editar una entidad con pocos campos. Referencia del patrón: `src/app/features/catalogo/structure.section.html` (formulario completo).

La página implementa `hasUnsavedChanges()` y su ruta lleva `canDeactivate: [unsavedChangesGuard]`. El resumen de errores recibe el foco al
enviar y cada error enlaza con su campo. El servidor vuelve a validar.

```html
<zc-form-page>
  <zc-page-header zcPageHeader [title]="'clientes.nuevo.titulo' | transloco" [crumbs]="crumbs()" />

  <form class="grid grid-cols-[minmax(0,1fr)] gap-(--space-field)" novalidate (submit)="onSubmit($event)">
    <zc-form-summary [errors]="summaryErrors()" />
    <zc-field #fName [label]="'clientes.razonSocial' | transloco" [required]="true" [hint]="'clientes.razonSocialAyuda' | transloco" [error]="errName()">
      <input zcInput maxlength="120" autocomplete="organization" [formControl]="form.controls.name" />
    </zc-field>
    <zc-field [label]="'clientes.pais' | transloco" [required]="true" [error]="errCountry()">
      <zc-select [options]="countryOptions" [formControl]="form.controls.country" />
    </zc-field>
    <zc-field [label]="'clientes.telefono' | transloco" [optional]="true">
      <zc-phone-field [value]="phone()" (valueChange)="phone.set($event)" />
    </zc-field>
  </form>

  <div zcPageActions>
    <button zcButton variant="ghost" type="button" (click)="cancel()">{{ 'comun.cancelar' | transloco }}</button>
    <button zcButton type="submit" [loading]="saving()" (click)="onSubmit($event)">{{ 'clientes.nuevo.guardar' | transloco }}</button>
  </div>
</zc-form-page>
```

## 4. Flujo de varios pasos (wizard)

Cuándo: una tarea larga con pasos que dependen unos de otros (nuevo cliente, nuevo lote, alta de comercio). Referencia: `src/app/features/catalogo/structure.section.html` (stepper) y los organismos de checkout.

Un paso por vez; Atrás nunca pierde lo escrito; el último paso es un resumen para revisar; el foco va al título del paso nuevo. Al salir sin
guardar se pregunta con `ConfirmService`.

```html
<zc-form-page>
  <zc-page-header zcPageHeader [title]="'clientes.nuevo.titulo' | transloco" [crumbs]="crumbs()" />
  <zc-stepper zcPageSteps [label]="'clientes.nuevo.titulo' | transloco" [steps]="steps" [current]="step()" />

  @switch (step()) {
    @case (0) {
      <zc-field [label]="'clientes.razonSocial' | transloco" [required]="true" [error]="errName()">
        <input zcInput [formControl]="form.controls.name" />
      </zc-field>
    }
    @case (1) {
      <zc-field [label]="'clientes.correo' | transloco" [required]="true" [error]="errEmail()">
        <input zcInput type="email" autocomplete="email" [formControl]="form.controls.email" />
      </zc-field>
    }
    @default {
      <zc-description-list [items]="summary()" />
      <zc-alert tone="info" [title]="'clientes.nuevo.auditoria' | transloco">{{ 'clientes.nuevo.auditoriaTexto' | transloco }}</zc-alert>
    }
  }

  <div zcPageActions>
    <button zcButton variant="ghost" [disabled]="step() === 0 || saving()" (click)="back()">{{ 'comun.atras' | transloco }}</button>
    <button zcButton [loading]="saving()" (click)="next()">{{ (isLast() ? 'clientes.nuevo.crear' : 'comun.continuar') | transloco }}</button>
  </div>
</zc-form-page>
```

## 5. Dashboard (periodo, KPI con tendencia, gráficos, alertas)

Cuándo: la portada de un rol. Referencia: `src/app/features/catalogo/cards-templates.section.ts` (KPI con tendencia) y `data.section.html` (gráficos).

Los gráficos van dentro de `@defer (on viewport)` (su código pesa y no debe entrar al bundle inicial). Cada gráfico lleva título que dice lo
que se ve, estado de carga y de error con reintento, y una alternativa en texto para lectores de pantalla (la trae el componente).

```html
<zc-dashboard-page>
  <zc-page-header zcPageHeader [title]="'inicio.titulo' | transloco" [subtitle]="periodText()">
    <zc-date-range [value]="period()" (valueChange)="setPeriod($event)" />
  </zc-page-header>

  <section zcPageKpis [attr.aria-label]="'inicio.kpis' | transloco">
    @for (k of kpis(); track k.label) {
      <zc-kpi [label]="k.label" [value]="k.value" [icon]="k.icon" [delta]="k.delta" [deltaLabel]="'inicio.vsPeriodo' | transloco" [trend]="k.trend" [invert]="k.invert" />
    }
  </section>

  @defer (on viewport) {
    <zc-chart kind="line" [title]="'inicio.graficos.redenciones' | transloco" [data]="trend()" [loading]="chartLoading()" [error]="chartError()" reference="ZC-91C0-7F2A" (retry)="retryChart()" />
    <zc-chart kind="bar-h" [title]="'inicio.graficos.clientes' | transloco" [data]="topClients()" [loading]="chartLoading()" [error]="chartError()" (retry)="retryChart()" />
  } @placeholder {
    <zc-skeleton variant="block" class="h-[240px]" />
  }

  <div zcPageAside>
    <zc-alert tone="warning" [title]="'inicio.alertas.vencen' | transloco">{{ 'inicio.alertas.vencenTexto' | transloco: { n: expiring() } }}</zc-alert>
  </div>
</zc-dashboard-page>
```

---

# Patrones de panel de administración

Seis patrones que se repiten en los módulos de un panel (los reportó el panel Toyota). No son pantallas nuevas: se arman con las plantillas
y los componentes de arriba. Donde un patrón necesita algo que el sistema todavía no trae, está marcado como **Pendiente**: se resuelve
en la pantalla con los mismos tokens y se lleva al sistema como componente o función cuando se decida.

## 6. Tarjeta de registro (P1)

Cuándo: cada elemento de un listado en tarjetas (marca, evento, beneficio, persona). Se lee de arriba abajo: **quién es**, **sus datos de a dos**
y **un pie** con el estado a la izquierda y un dato a la derecha.

- **Identidad** (`zcCardLead` o `zcCardMedia`): foto a todo el ancho si es contenido (beneficio, evento) con `zcCardMedia`; logo en círculo
  (`zc-avatar size="lg"` con `src`) si es una marca; iniciales (`zc-avatar` sin `src`, tamaño `md`) si es una persona; el ícono del módulo
  (`[icon]` de `zc-card`) en lo demás. Sin logo se ven las iniciales: nunca el mismo ícono repetido en toda la lista.
- **Un solo estado** (`zc-badge` con ícono y texto). Si el registro está inactivo, su situación (programado, en curso) no se muestra.
- **No van:** el ID, un dato que casi siempre está vacío ni un enlace secundario. Con `[link]` toda la tarjeta abre el detalle.
- Las tarjetas de una fila miden lo mismo: el `li` es `grid min-w-0` y la tarjeta `h-full`.

```html
<ul class="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-(--space-block) p-0 md:grid-cols-2 xl:grid-cols-3">
  @for (b of brands(); track b.id) {
    <li class="grid min-w-0">
      <zc-card class="h-full" [title]="b.name" [subtitle]="b.sector" [link]="b.id">
        <zc-avatar zcCardLead [name]="b.name" [src]="b.logo" size="lg" />
        <zc-description-list [items]="cardData(b)" />
        <div zcCardFooter>
          <zc-badge [tone]="look(b).tone" [icon]="asIcon(look(b).icon)">{{ stateLabel(b) }}</zc-badge>
          <span class="ml-auto min-w-0 break-words num">{{ b.events }}</span>
        </div>
      </zc-card>
    </li>
  }
</ul>
```

**Pendiente:** el sistema no trae un tipo de tarjeta "de registro" con identidad, datos de a dos y pie ya armados; hoy se compone con `zc-card`
más los slots de arriba. Propuesta del panel Toyota: un pie propio en `zc-card` y que `zc-avatar` acepte logo o iniciales en el encabezado.

**Pie «estado a la izquierda, dato a la derecha»:** ya lo resuelve `zcCardFooter` (fila con `flex-wrap` y `gap`): el `zc-badge` va primero y el dato lleva `ml-auto` (como en el ejemplo, `<span class="ml-auto min-w-0 break-words num">`); si el dato es largo baja a otra línea en lugar de desbordar. Para un par de datos dentro de la tarjeta, `zc-description-list` acepta `span: true` en un ítem (un rango de fechas, una dirección) y ocupa las dos columnas.

## 7. Página de un registro (P3) y datos agrupados en tarjetas (P4)

Cuándo: para lo que **reúne otros registros** (una marca, un evento, una persona). Lo demás se consulta en el panel lateral (patrón 8).
Se arma sobre `zc-detail-page`.

- **Cabecera** (`zcPageHeader`): imagen, nombre, dos datos clave, estado y acciones. Debajo, los avisos (`zc-alert`) y las pestañas
  (`zc-tabs`, con su cantidad en la etiqueta de cada una).
- **Lo que ya dice la cabecera o una pestaña no se repite** en las tarjetas.
- **Cada tarjeta se edita por separado**, en el panel lateral (`zc-drawer`), sin salir de la página.
- **La pestaña abierta va en la URL** (query param), como los filtros de un listado.
- **De una persona** van sus iniciales (`zc-avatar`) en vez de foto y, en la pestaña General, sus datos a la izquierda y su actividad
  reciente (`zc-timeline`) a la derecha (`zcPageAside`).
- **El título de cada listado se lee desde quien lo contiene:** «Eventos en los que se inscribió», no «Inscritos».
- **Datos agrupados (P4):** una tarjeta de sección (`zc-section-card`: banda con ícono, título y cantidad opcional, el lápiz de editar con `zcCardAside` y los datos en `zc-description-list`) en lugar de una lista larga de textos y líneas. `[flush]` quita el relleno del cuerpo (mapa, tabla corta, línea de tiempo). Con mapa (`zc-geo-map`), esa tarjeta va a la derecha y las demás se apilan a la izquierda: es una composición de la pantalla (receta), no un componente.
- **Tarjetas de una misma fila:** el hijo de la grilla es `<zc-section-card class="h-full">` (o el `li` `grid min-w-0` que la contiene); si una columna lleva el mapa, la tarjeta del mapa va con `h-full` y `[flush]`.

```html
<zc-detail-page>
  <zc-page-header zcPageHeader [title]="h.name" [subtitle]="h.subtitle" [crumbs]="crumbs()" [live]="false">
    <zc-avatar zcHeaderLead [name]="h.name" [src]="h.logo" size="lg" />
    <button zcButton variant="outline" (click)="edit('general')"><zc-icon name="s:pen" [size]="16" />{{ 'hub.editar' | transloco }}</button>
  </zc-page-header>

  <zc-tabs zcPageTabs [label]="'hub.secciones' | transloco" [tabs]="tabs()" [(value)]="tab">
    <div zcTabPanel="general" class="grid grid-cols-[minmax(0,1fr)] gap-(--space-block) lg:grid-cols-2">
      <div class="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-(--space-block)">
        <zc-section-card [title]="'hub.contacto' | transloco" icon="s:phone">
          <button zcCardAside zcButton variant="ghost" size="icon" [attr.aria-label]="'hub.editarContacto' | transloco" (click)="edit('contacto')"><zc-icon name="s:pen" /></button>
          <zc-description-list [items]="contactItems()" />
        </zc-section-card>
        <zc-section-card [title]="'hub.facturacion' | transloco" icon="s:wallet-money">
          <zc-description-list [items]="billingItems()" />
        </zc-section-card>
      </div>
      <zc-section-card class="h-full" [title]="'hub.ubicacion' | transloco" icon="s:map-point" [flush]="true">
        <zc-geo-map [center]="center()" />
      </zc-section-card>
    </div>
    <div zcTabPanel="eventos" class="grid grid-cols-[minmax(0,1fr)] gap-3">
      <zc-data-table [caption]="'hub.eventosDe' | transloco: { name: h.name }" [data]="events()" [columns]="eventColumns()" [rowId]="eventId" [manualSort]="true" />
    </div>
  </zc-tabs>

  <div zcPageAside>
    <zc-timeline [label]="'hub.actividad' | transloco" [items]="activity()" />
  </div>
</zc-detail-page>
```

**Pendiente:** no existe un componente "hub": se compone con `zc-detail-page`, `zc-section-card` (la "tarjeta de datos", `group-card` del panel Toyota) y
`zc-description-list`; "mapa a la derecha y demás tarjetas a la izquierda" es solo la grilla de arriba. La pestaña en la URL y el título de cada listado desde su contenedor son costumbre de la pantalla, no del sistema.

## 8. Ficha sobre ficha (P5)

Cuándo: desde una ficha en un panel lateral se abre un **registro relacionado** (de un evento, el beneficio; de una persona, su inscripción).

- El panel **cambia de contenido y ofrece volver** al anterior. **No se apilan paneles** ni se cambia de módulo.
- En móvil es la misma regla del sistema: nunca una hoja sobre otra; es una subpantalla con **Volver** dentro del mismo `zc-drawer`.
  El `zc-drawer` y el `zc-modal` ya proveen `SUBSCREEN_HOST`, y los selectores, calendarios y menús de adentro lo usan.
- Quien arma la pantalla guarda una **pila de fichas** (la ficha actual y las anteriores): abrir una empuja, «Volver» saca y, al vaciarse,
  el panel se cierra. El encabezado del panel dice a dónde vuelve («Volver a Evento X»).
- El foco va al título de la ficha nueva y, al volver, al elemento que la abrió.

**Pendiente:** el sistema no trae la pila de fichas (`sheet-stack`) ni un panel de ficha reutilizable: la lógica de «empujar, volver y cerrar»
vive hoy en cada panel (en el panel Toyota, `sheet-stack.ts` y `sheet-panel.component.ts`). Es el candidato más claro a pasar al sistema.

## 9. Panel o página para un formulario (P6)

Cuándo decidir dónde vive un formulario:

| Cantidad de campos | Dónde | Con qué |
| --- | --- | --- |
| Pocos (hasta unos 6) | Panel lateral; hoja inferior en el celular | `zc-drawer` (pie fijo con `zcOverlayFooter`) |
| Muchos | **Página por pasos** al registrar y **con índice** al editar | `zc-form-page` con `zcPageSteps` (`zc-stepper`) al registrar; al editar, `zc-subnav` o anclas |

- Una acción corta de sí o no es `zc-modal` o `zc-alert-dialog`, no un formulario.
- Si el usuario puede perder datos al salir, la página implementa `hasUnsavedChanges()` y su ruta usa `unsavedChangesGuard`.
- En el panel, la validación y el pie son los de la receta 3; en pasos, la de la receta 4.

**Pendiente:** el panel Toyota declara el lugar del formulario en su definición del recurso (`form.page`); eso es una convención de ese panel, no
un componente del sistema.

## 10. Fechas que no pueden haber pasado (P8)

Cuándo: cualquier fecha que debe ser de hoy en adelante (inicio de un evento, vigencia de un beneficio) o que depende de otra fecha.

- El calendario **apaga los días que no se pueden elegir**: `[min]` y `[max]` en `zc-date-field` y `zc-datetime-field`, y `[unavailable]`
  para días sueltos. Hoy se calcula con la zona horaria del país (`todayIso(timeZone)` de `@zonacards/ui/core`).
- Si la fecha se **escribe** y no es válida, el campo **dice qué corregir** con el validador y `fieldError()` (errores `dateFormat`,
  `dateMin`, `dateMax`; con hora, `datetimeMin` y `datetimeMax`), no solo se pone en rojo:
  `zcValidators.date({ min, max, keep })` para `aaaa-mm-dd` y `zcValidators.datetime({ min, max, keep })` para `aaaa-mm-ddThh:mm`.
  `min` es el valor o una función (`() => todayIso(tz)`; con hora, `() => nowLocal(tz)`: «desde este momento»). Un valor vacío no es error
  (para eso, `Validators.required`) y el formato se valida antes de comparar.
- **Hoy es válido y el minuto actual también:** el validador falla con `valor < min`, no con `<=`. Quien elige «ahora» no debe fallar por los
  segundos que tardó en enviar el formulario.
- **Al editar, la fecha ya guardada se respeta** aunque haya pasado: `keep` (el valor guardado, o una función que lo devuelve) en el validador
  y `[keep]` en el campo, para que ese día se vea seleccionable y no apagado. Una fecha pasada distinta de la guardada sí falla. Al **duplicar**
  no se pasa `keep` (es un registro nuevo).
- **Dos fechas relacionadas se acotan entre sí:** el fin no ofrece días anteriores al inicio (`[min]` calculado en el campo del fin) y
  `zcValidators.dateOrder('start', 'end')` (validador del grupo) deja el error `dateOrder` en el control del fin: «La fecha final no puede ser
  anterior a {{from}}». Con `{ inclusive: false }` el fin debe ser posterior (`dateOrderStrict`). Si falta una de las dos, o una está mal
  escrita, no dice nada (eso es de `required` y de `date()`).
- **El servidor repite la regla** con la misma función pura que el formulario: `isPastDate(valor, { kind: 'date' | 'datetime', now, keep })` y
  `nowLocal(timeZone)` del dominio (`@zonacards/ui/core`); `now` es `nowLocal(tz)` o `todayIso(tz)`, y el registro guardado va en `keep`.

```html
<form [formGroup]="form" (ngSubmit)="save()" novalidate>
  <zc-field [label]="'evento.inicio' | transloco" [error]="startError()">
    <zc-date-field formControlName="start" [min]="today()" [keep]="saved()?.start ?? null" [timeZone]="tz()" />
  </zc-field>
  <zc-field [label]="'evento.fin' | transloco" [error]="endError()">
    <zc-date-field formControlName="end" [min]="endMin()" [timeZone]="tz()" />
  </zc-field>
  <zc-field [label]="'evento.envio' | transloco" [error]="sendError()">
    <zc-datetime-field formControlName="send" [min]="today()" [keep]="saved()?.send ?? null" [timeZone]="tz()" />
  </zc-field>
</form>
```

```ts
// today(): hoy en la zona del país; saved(): el registro que se edita (null al crear o duplicar).
readonly today = computed(() => todayIso(this.tz()));
// endMin(): el mayor entre hoy y el inicio elegido (el inicio guardado pasado no sube el mínimo del fin).
readonly endMin = computed(() => { const s = this.start(); return s && s > this.today() ? s : this.today(); });
readonly form = new FormGroup({
  start: new FormControl<string | null>(null, [Validators.required, zcValidators.date({ min: () => this.today(), keep: () => this.saved()?.start })]),
  end: new FormControl<string | null>(null, [Validators.required, zcValidators.date({ min: () => this.today() })]),
  send: new FormControl<string | null>(null, [zcValidators.datetime({ min: () => nowLocal(this.tz()), keep: () => this.saved()?.send })]),
}, { validators: zcValidators.dateOrder('start', 'end') });
readonly startError = fieldError(this.form.controls.start); // lo mismo para endError y sendError
```

**Qué sigue siendo del panel:** declarar qué campos del recurso son `future`, `after` o `before` (la definición del recurso, `form-builder.ts` de
Toyota) es una convención de ese panel; el sistema pone el validador, el campo y la función pura del servidor.
