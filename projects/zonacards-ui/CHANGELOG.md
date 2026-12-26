# Cambios de @zonacards/ui

Versionado semántico: la mayor cambia la API (hay que tocar la app), la menor agrega sin romper y el parche corrige.
Cada entrada dice qué ajuste de la app se puede borrar al actualizar.

## Próxima versión (sin publicar)

- **Corrección de `zc-modal`.** El margen inferior del pie era de 20 px y a los lados de 24 px (16 px en menos de 768 px); ahora es el mismo que a los lados. Toyota puede borrar su regla «Pie de una ventana» de `styles.css` al actualizar.

- **Pendientes del documento de Toyota (P19, P20).** `zc-field` acepta `reserve="auto"` (el mensaje vacío sale del flujo: 20 px entre campos contados desde lo último que se ve) y el token `ZC_FIELD_RESERVE` para fijarlo en toda la app; sin proveerlo todo sigue como antes. P20: la guía de `zc-select` y `zc-radio-group` y la receta 17 dicen que 2 o 3 opciones fijas van en tarjetas.

- **`SheetStack<T>`** (`@zonacards/ui/core`, P5): la pila de fichas de un panel («ficha sobre ficha») con `open`, `push`, `back`, `close`, `backTo()` y devolución del foco.

## 2.2.0

- **Ajustes que Toyota llevaba por su cuenta (tanda A).** Cada uno permite borrar su parche local:
  - `zc-modal` / `zc-drawer`: el cuerpo recibe `tabindex="0"` si desborda y no tiene nada enfocable adentro (un detalle largo de solo texto se desplaza con el teclado; `zcScrollAreaFocusable="auto"`). El pie con tres botones o más pasa a otra fila en vez de cortarse en celular. El margen inferior del pie del modal es el mismo que a los lados (20 px).
  - `zc-autocomplete [clearOnPick]`: vacía el campo y deja el foco al elegir, para agregar varias opciones seguidas.
  - `zc-radio-group`: `required` (marca la etiqueta con *), `hint` y `error` enlazados con `aria-describedby` y `aria-invalid`; las tarjetas usan `auto-fit` (dos tarjetas ya no dejan un tercio vacío).
  - `zc-radio` en tarjeta: la descripción ya no se separa del título cuando otra tarjeta de la fila es más alta; elegida y desactivada ya no se ve como activa.
  - Nuevo `zc-alert-actions`: lleva a la zona de acciones los botones de un `zc-alert` que dependen de `@if` (un `zcAlertAction` dentro de `@if` anidados caía en medio del texto).

- **`zc-avatar` con `@spartan-ng/brain` 1.11 (corrige NG0201 «No provider found for BrnAvatar»).** En brain 1.11 `BrnAvatar` es una directiva que sus hijos piden por inyección; `HlmAvatar` la heredaba con `extends` y ya no se la ofrecía. Ahora la usa como `hostDirectives`. **El peer pasa a `@spartan-ng/brain ^1.11.3`** (antes `^1.5.0`, que dejaba instalar 1.11 y romper el avatar). Las pruebas incluyen un avatar dentro de un `zc-modal`. En brain 1.11 el tooltip abre solo con foco de teclado real (`:focus-visible`) o con puntero de mouse/lápiz, nunca con toque.

- **Se desarrolla y prueba con Angular 22.3 y TypeScript 6.0.** El peer sigue siendo `^21.2.0 || ^22.0.0`; `zc-step-dots` y `zc-rating` dejan de importar `TranslocoPipe` sin usarlo (aviso NG8113 de Angular 22).

Movimiento, adaptado de las ideas de transitions.dev (valores y código propios). Referencia visual: `/catalogo/movimiento`. **Cambio visible:** menús, popovers y selects entran en 250 ms con escala 0,97 y salen en 150 ms; el toast sube 16 px con un desenfoque de 2 px; las cifras de `zc-kpi` que cambian suben 4 px. Con «reducir movimiento» todo pasa en 1 ms, como antes.

- **Menú, popover y select** (`Panel`, `hlm-dropdown-menu`, `hlm-popover`, `hlm-select` y `popoverOut`): usan `--dur-pop-in`, `--dur-pop-out`, `--scale-pop` y la curva `ease-pop`.
- **`zc-toast`:** entra con `animate-rise` (16 px, escala 0,97, desenfoque 2 px, 350 ms). La salida sigue siendo inmediata.
- **`zc-kpi`:** al cambiar el valor solo las cifras distintas suben desde un desenfoque; al cargar no se anima. Un lector de pantalla lee el valor completo (copia `sr-only`).
- **`zcButton [loading]`:** el botón conserva su ancho y su alto: la etiqueta y los íconos se ocultan y un anillo gira al centro con el color de cada variante (CSS global sobre `[aria-busy]`). Los botones de `zc-auth`, `zc-mfa-setup` y `zc-alert-dialog` ya no cambian de texto ni dibujan su propio spinner (`auth.ingresando` queda sin uso). **Ajuste de la app que se puede borrar:** el `@if (busy()) { <zc-spinner> }` dentro de un botón con `[loading]`.
- **Checkbox, radio y switch:** el checkbox dibuja su trazo (`--dur-check`); el anillo del radio y el pulgar del switch rebotan (`--motion-ease-bounce`).
- **Filas y chips que entran y salen:** `zc-tags-field`, `zc-recipients-editor` y `zc-cart` animan lo que se agrega o se quita (`animate.enter`/`animate.leave`); lo que ya estaba al cargar no se anima. Nuevo `injectMotionReady()` en `@zonacards/ui/core`.
- **Duraciones sueltas migradas a tokens** (`duration-100/150/180/200/300` pasan a `--dur-fast`, `--dur`, `--dur-base` o `--dur-slow`; los cambios son de 20 ms o menos). `check:tokens` tiene la regla `duracion-suelta`.

- **Componentes nuevos (tanda B de los hallazgos de Toyota).**
  - `zc-stat-group` (`@zonacards/ui/stat-group`): franja de cifras, 4 columnas y 2 × 2 en celular, con un botón `[zcStatAction]` junto al título.
  - `zc-email-preview` (`@zonacards/ui/email-preview`): para, enviado, asunto y cuerpo saneado dentro de un marco claro (tokens `--email-*`).
  - `zc-locked-preview` (`@zonacards/ui/locked-preview`): contenido en gris e inerte con candado y «Solo para {segmento}».
  - `recordActivityLook()` en `@zonacards/ui/core`: un solo estado para un registro activo (`activo`, `oculto` con su causa, `invitado`, `sinStock`) o `inactivo`; textos en `estadoActividad.*`.
  - `zc-select` / `zc-combobox` múltiples con grupos: un botón por grupo, con su cantidad, marca o desmarca todas sus opciones (`[groupActions]`, activo por defecto).

- **Tanda C de los hallazgos de Toyota.**
  - `zc-auth` con `method="code"` (P9): ingreso sin contraseña, con «Revisa tu correo», seis casillas con foco en la primera, código malo que se borra y «Usar otro correo» / «Reenviar código». Inputs `sendCode` y `verifyCode`; `login` y `verifyOtp` ya no son obligatorios.
  - `zc-bulk-import` con `mode="update" | "both"`, `existing`, `idKey` y `allowNew` (P14): descarga los registros con su ID y la revisión cuenta nuevos, con cambios, iguales y con ID que no existe, con el antes y el ahora. Motor `diffImport()` en `@zonacards/tokens`.
  - `zc-image-assign` (P15, P22): subir muchas imágenes y asignarlas por ID o nombre (`matchImages()`); «Por resolver» primero, hasta 3 opciones con un clic y «Buscar otro»; al final, los registros sin imagen con «Elegir imagen». `zc-file-upload` suma `[showList]`.
  - `zc-audience-picker` (P16): grupos, búsqueda con chips (8 y «Ver más») y Excel, con el total sin repetidos en una zona `status`.
  - `zc-linked-location` y `matchDistrict()` (P41): distrito y pin que se siguen, con aviso, «Deshacer» y solo sugerencia en el límite entre distritos.
  - `zc-chart`: tipo `columns` (columnas verticales agrupadas), `[vector]` (SVG nítido al imprimir y exportar), estilos de impresión (sin botones ni pestañas, sin partirse entre hojas) y `[partial]` para avisar que el último periodo no termina (P39, P40).

- **Tanda D: recetas de los patrones de pura UX** (`references/recipes.md`, secciones 11 a 16): P10 a P13, P21 a P24, P26 a P32, P34 a P38 y P42 a P45, con bloques comprobados por `check:recipes`. `compareMissingLast()` (en `@zonacards/tokens`) ordena dejando «sin dato» al final en los dos sentidos.

## 2.1.0

Correcciones y mejoras reportadas por el panel Toyota (`docs/SISTEMA-DISENO.md` de ese proyecto). Cada punto dice qué ajuste local de la app se puede borrar. **Cambio visible:** `--sidebar-rail-w` pasa de 76 a 104 px (el menú contraído ya muestra «Administración» completo).

**Errores corregidos**
- **`zc-money-field`:** al enfocar, el texto se reescribía de «39.00» a «39» y el cursor quedaba al final, así que escribir 90 dejaba 3990. Ahora se selecciona todo el monto al enfocar. Se puede borrar el `selectAll` local.
- **`zc-chart`:** un dato que no existe ya no se muestra como 0. `ChartSeries.values` acepta `number | null`: la línea queda cortada, la tabla de la vista Datos muestra «—» y las descargas CSV y XLSX lo dejan vacío. Se pueden borrar `NO_DAY` y `format` locales del dashboard.
- **`zc-chart` (barras horizontales):** se destaca la barra mayor, no la primera, y el ancho de las etiquetas se adapta al espacio (de 80 a 240 px; antes 120 fijos y cortaba «Entretenimiento»).
- **`zc-chart` (embudo):** un solo color y barras desde cero en el orden de entrada (antes cada etapa tenía un color y la menor medía al menos 30 %).
- **`zc-data-table`:** el menú «Columnas» tiene desplazamiento y no se sale de la pantalla. Se puede quitar el botón propio de columnas.
- **`zc-datetime-field`:** fecha y hora van en una columna bajo 640 px (el año ya no se corta) y el campo ya no marca error al abrir el calendario ni al pasar de la fecha a la hora (`(touched)` solo cuando el foco sale del grupo y de sus paneles).
- **`zc-select`, `zc-date-field`, `zc-time-field`, `zc-datetime-field`:** `[disabled]` sobrevive al `setDisabledState(false)` de un formulario reactivo.
- **`zc-error-page`:** el título es un `h1`.
- **`zc-kpi`:** la comparación («−12.9 %» y «vs. S/ 2,890.77») baja de línea entera en vez de cortarse por dentro.
- **`zc-command-palette`:** «Sin coincidencias» sale de la lista y se anuncia con `role="status"`; sin resultados ya no queda un `listbox` vacío (corrige las violaciones de axe).
- **Overlays:** el foco pasa al primer campo cuando el contenido carga después de abrir (`busy` termina o aparece `data-autofocus`); el marco usa `overflow-clip` (ya no rebota al abrir una lista dentro de un panel) y el cuerpo vacío de `zc-modal` y `zc-alert-dialog` no deja franja.
- **`zc-calendar`:** fluido hasta 26 rem, días de 44 px y 4 px entre filas; el panel de `zc-date-field` mide 376 px y no dibuja el pie si no hay atajos. `zc-date-range` conserva 18 rem con `[fluid]="false"`.
- **`zc-geo-map` y `zc-location-picker`:** el mapa recentra cuando cambia `center` y no hay punto; «Usar mi ubicación» va sobre el mapa (arriba a la derecha) con su error debajo, y las coordenadas se muestran como texto con un enlace «Escribir coordenadas» que abre los campos.
- **Filtros y encabezados:** `zc-filter-bar` muestra «Filtros» solo con ícono y contador bajo 768 px, recorta con puntos suspensivos el texto de ayuda del buscador y tiene su propia X de borrar (también `zc-facet-options`; texto `ui.borrarBusqueda`). `zc-page-header`, en móvil: sin acción principal las secundarias se quedan junto al título; con 3 o más acciones visibles la principal ocupa su fila y las demás van de a dos (las ocultas con `max-md:hidden` no cuentan).
- **`zc-data-view`:** en vista tabla, Columnas y Densidad suben a su barra y la tabla no dibuja otra (una fila menos).
- **`bulk-import` y `zc-recipients-editor`:** descargar la plantilla usa `s:download-minimalistic` y subir un archivo `s:upload-minimalistic`; `s:import` parecía «descargar».

**API nueva**
- `zc-field [reserve]` acepta `'compact'` (reserva 12 px en vez de 20). `zc-time-field size="compact"`. `zc-data-table [showDensity]` (por defecto `true`). `zc-calendar [fluid]`.
- `zc-timeline`: cada elemento admite `time` (ISO) y `timeLabel` (se dibujan en `<time>`) y un contenido propio con `<ng-template zcTimelineDetail let-item let-i="index">`.
- `zc-image-gallery [cover]` (por defecto `true`): con `false` no hay etiqueta «Portada» y cada imagen trae botones Subir y Bajar; el texto de reglas toma `minWidth` y `minHeight`.
- `zc-tabs` y `zc-segmented`: cada opción acepta `link` y `queryParams`; con alguna, el grupo es una `<nav>` de enlaces con `aria-current="page"` en la activa.
- `formatDateRange` en `core`: «5 – 20 Feb, 2027», «28 Dic, 2026 – 11 Ene, 2027», un solo día sin guion. También en Android e iOS, con vectores de conformance.
- **Fechas que no pueden haber pasado (P8):** `zcValidators.date({ min, max, keep })` (`keep` es el valor ya guardado: se respeta aunque haya pasado), `zcValidators.datetime({ min, max, keep })` para `aaaa-mm-ddThh:mm` (el minuto actual es válido; errores `datetimeMin` y `datetimeMax`) y `zcValidators.dateOrder(fromKey, toKey, { inclusive })`, un validador de grupo que deja el error en el campo final. `zc-date-field` y `zc-datetime-field` aceptan `[keep]`: la fecha guardada pasada se puede elegir y los días entre ella y hoy siguen apagados. Dominio: `nowLocal(timeZone)`, `isPastDate(value, { kind, now, keep })`, `isIsoDateTime`. Textos nuevos en `validacion`: `datetimeMin`, `datetimeMax`, `dateOrder`, `dateOrderStrict`.
- **`zc-section-card` (P4):** tarjeta de datos agrupados en `@zonacards/ui/card`, con `title`, `icon`, `count` (texto o número), `label`, `level`, `flush` y el slot `zcCardAside` (el lápiz de editar). Con `class="h-full"` se estira en una grilla. Reemplaza el `group-card` local de Toyota. `zc-description-list` acepta `span` por ítem (ocupa las dos columnas en `layout="grid"`).
- Textos nuevos: `ui.borrarBusqueda`, `mol.ubicacion.escribir` y los de la galería sin portada.

**Documentación:** recetas 6 a 10 en `skills/zonacards-ui/references/recipes.md` (tarjeta de registro, página de un registro, ficha sobre ficha, panel o página para un formulario, fechas que no pueden haber pasado; siguen como «pendiente» solo la página de un registro, la ficha sobre ficha y el formulario por pasos), nota de `ngTemplateOutletInjector="outlet"` en `zc-filter-bar` y guía de íconos de importar y descargar.

## 2.0.0

**Cambio de estructura (mayor): los tokens, textos y datos pasan a `@zonacards/tokens`.** `@zonacards/ui` lo trae como dependencia, así que no hay que instalarlo aparte, pero cambian dos rutas en `angular.json`:
- `node_modules/@zonacards/ui/i18n` → `node_modules/@zonacards/tokens/i18n` (salida `i18n/zc-ui`, igual que antes).
- `node_modules/@zonacards/ui/assets` → `node_modules/@zonacards/tokens/assets`.
- Los tokens DTCG (`tokens/*.json`) están ahora en `@zonacards/tokens/tokens/`.
Los imports de componentes y `@zonacards/ui/styles/zonacards.css` no cambian.

**El dominio** (montos, fechas, teléfonos, importación y exportación…) vive ahora en `@zonacards/tokens/domain`; `@zonacards/ui/core` lo reexporta, así que los imports de las apps no cambian.

**Componentes nuevos**
- `zc-ubigeo-select` (`ubigeo`): departamento, provincia y distrito del Perú (INEI); datos en `geo/ubigeo-pe.json`.
- `zc-location-picker` (`location-picker`): punto exacto en el mapa con coordenadas escritas y "Usar mi ubicación".
- `zc-legal-sheet` y `zc-legal-consent` (`legal`), `zc-support-sheet` (`support`), `zc-intro-slides` y `zc-step-dots` (`intro`), `zc-delete-account` (`delete-account`).
- `zc-bulk-import` (`bulk-import`): importación masiva desde Excel o CSV con validación por fila. En `core`: `readXlsx`, `parseCsv`, `processMatrix`, `bulkTemplate`, `toXlsxSheets`.
- `unsavedChangesGuard`, `ConfirmService` y `<zc-confirm-host />` (`unsaved`): aviso de cambios sin guardar y confirmaciones por código.

**Forma y estilo por marca**
- Tokens `--shape-control`, `--shape-card`, `--shape-sheet`, `--shape-button`, `--shape-field-h`, `--field-bg` y `--field-bd`; utilidades `rounded-control`, `rounded-card`, `rounded-sheet`, `rounded-button`, `h-field`, `bg-field-bg`, `border-field-bd`. Los valores por defecto no cambian el aspecto.

**Más componentes nuevos**
- `zc-date-strip` (`date-strip`): elegir un día cercano en una tira horizontal con flechas (entrega, canje, agenda); muestra solo los días que caben (3 como mínimo) y las flechas pasan de a esa cantidad. `min`, `max`, `unavailable`, teclado y `aria-selected`.
- `zc-toc` (`toc`): índice "En esta página" de un texto largo, con el apartado actual marcado y "Volver arriba" (solo pantallas anchas). Ícono nuevo `s:alt-arrow-up`.

**Tokens nuevos** (todos con descripción en el JSON DTCG; en Android e iOS los trae `npm run native`)
- Proporciones de imagen `--aspect-square|photo|media|wide|banner` (1:1, 4:3, 16:10, 16:9, 3:1): `aspect-(--aspect-media)`. `ZcAspect` y `ZCAspect`.
- Estados: `--opacity-disabled`, `--scale-pressed`, `--state-hover-bg`, `--state-active-bg`, `--state-selected-bg`, `--focus-ring-width`, `--focus-ring-offset`, `--focus-halo`.
- Espaciado semántico (`--space-field`, `--space-block`, `--space-card`, `--margin-page`, `--content-max`…), puntos de quiebre `--bp-*` y tamaños de ícono `--icon-*`.
- Tipografía en una sola escala (`--fs-*`, `--lh-*`) con pesos `--fw-*` e interletraje `--ls-*`.

**Cambios que se notan en la app**
- **Radio** (`zc-radio`): círculo de 20 px; vacío es un anillo fino y marcado un anillo de 5 px del color primario, sin punto interno.
- **Tarjeta con imagen** (`zcCardMedia`) y producto: 16:10 (antes `aspect-video`, 16:9).
- **`--ease` se retiró**: usa `--motion-ease-standard` o la clase `ease-standard`. Las sombras son `--shadow-xs|hairline|1|2` (ya no `--elev-*`).
- Tarjetas de una misma fila miden lo mismo (la tarjeta ocupa todo el alto de su celda).

**Ajustes de la app que se pueden borrar al actualizar**
- Clases sueltas `aspect-video`, `aspect-[16/10]` o `aspect-[4/3]` en tus imágenes: usa los tokens `--aspect-*`.
- Estilos propios de anillo para el radio, de opacidad de deshabilitado (`opacity-45`) o de hover (`hover:bg-surface-2`): ya los dan los tokens.

**Mejoras**
- `toPdf`: métricas de Helvetica, montos alineados solos, "página / total", resumen y fecha opcionales.
- `zc-button` se aprieta con un resorte al presionar.
- Skill nueva `zonacards-principles` (en `@zonacards/tokens`) y `zonacards-ui` al día.

## 1.7.0

**Tokens para Figma y otras plataformas**
- `@zonacards/ui/tokens/*.json` en formato W3C Design Tokens (DTCG), generados desde `styles/tokens.css` (`npm run tokens`): `primitives.json` (136), `semantic.light.json` (71), `semantic.dark.json` (54), `brand.<marca>.<modo>.json` para Giftealo, Enjoy y Motiva, y `$themes.json` / `$metadata.json` para Tokens Studio en Figma. Los `var(--x)` quedan como alias (`{color.neutral.100}`) y los `color-mix()` se calculan.

**Regresión visual**
- `npm run test:visual`: una captura por sección del catálogo en tema claro y oscuro (128 referencias en `e2e-visual/__screenshots__`). Falla si una sección cambia más de 1 % de sus píxeles. Hora fija, sin animaciones; gráficos, mapas y carrusel enmascarados. Con un cambio intencional: `npm run test:visual -- --update-snapshots` y revisar las imágenes.

**Sitio de documentación** (`projects/zonacards-docs`, `npm run docs` en el puerto 4400, `npm run build:docs`)
- Portada, instalación, el paquete, tokens (tabla filtrable con muestras y copiar la variable), el catálogo vivo (mismas demostraciones que la app), la API generada, la guía para IA, la revisión y los cambios. Tema y marca seleccionables.
- Listo para hosting estático: `_redirects` (Netlify) y `404.html` (GitHub Pages).

**Otros**
- El catálogo usa enlaces relativos (funciona bajo `/catalogo` y bajo `/componentes`).

## 1.6.0

**Componentes nuevos**
- `zc-tree` (`@zonacards/ui/tree`): jerarquías con el patrón ARIA tree, teclado completo, selección simple o con casillas (padres en estado mixto).
- `zc-split` (`@zonacards/ui/split`): dos paneles con separador accesible (arrastre y flechas), tamaño recordado y apilado en pantallas angostas.
- `[zcContextMenu]` (en `@zonacards/ui/menu`): menú contextual con clic derecho, tecla Menú, Mayús+F10 o presión larga; usa `zc-menu` con `trigger="none"` y `openAt()`. `Panel` acepta `point` para abrirse en un punto.
- `zc-code-block` (`@zonacards/ui/code-block`): código y JSON de solo lectura con resaltado (tokens `--code-*`, claro y oscuro), números de línea, salto de línea, alto máximo y copiar.
- `zc-copy-button` (`@zonacards/ui/copy-button`): copiar al portapapeles con confirmación anunciada.

**Tabla**
- `zc-data-table [virtual]`: solo dibuja las filas visibles (miles de filas), con `aria-rowcount` y `aria-rowindex`.
- `zc-data-table [resizable]` y `[(widths)]`: asa en cada encabezado para cambiar el ancho (arrastre, flechas ±16 px, Enter o doble clic restablece).

**Catálogo**: sección "Herramientas de trabajo" en Organismos con los seis.

## 1.5.0

**Base del sistema**
- Escala tipográfica como tokens: `text-2xs`, `text-tiny`, `text-caption`, `text-body-sm`, `text-body`, `text-title-sm`, `text-title`, `text-heading`, `text-display-sm`, `text-display`, `text-display-lg` (tamaño e interlineado, `--fs-*` y `--lh-*`). Los componentes ya no usan tamaños fijos (179 reemplazos). 12,5 y 13,5 px pasan a 13 px y 11,5 a 11 px.
- Capas como tokens (`--z-raised`, `--z-sticky`, `--z-floating`, `--z-drawer`, `--z-tour`, `--z-toast`…) y elevación mínima (`shadow-xs`, `shadow-hairline`, `--scrim-strong`).
- SSR: los componentes se pueden renderizar en el servidor (probado con prerender en Angular 22). `zc-icon` dibuja el SVG completo como HTML; chart, map, signature, rich-text, money, auth y sidebar ya no tocan el DOM al crearse; `zc-chart` y `zc-progress` ya no enlazan variables CSS con `[style.--x]`.
- Skill: `references/api.md` con la API de cada componente (inputs con tipo y valor por defecto, models, outputs, métodos) y un ejemplo real del catálogo (`npm run docs:api`).

**Correcciones**
- Botones sobre color primario (barra de acciones masivas): contexto `zc-on-primary` que los invierte (primary blanco con texto de marca; outline, secondary, ghost y link con texto claro). Los botones exponen `data-variant`. *App: si armó una barra propia con colores corregidos, basta con la clase `zc-on-primary`.*
- `cn()` y `hlm()` conocen la escala tipográfica y las sombras propias (antes `text-body` borraba el color de texto de algunos botones).
- `zc-page-header`: las acciones que la página pone dentro de un `@if` con varios elementos vuelven a mostrarse (regresión de 1.3.0).
- Notificaciones, ayuda (`zc-info-popover`) y país en el celular: sin título repetido dentro del sheet, sin desplazamiento horizontal ni una lista con barra propia dentro del sheet.
- `zcScrollArea`: el degradado de borde solo aparece donde se puede desplazar en horizontal.

## 1.4.0

- Tokens de movimiento (`--dur-fast`, `--dur-base`, `--dur-slow`, `--dur-exit`, curvas `ease-standard`, `ease-enter`, `ease-exit`); con "reducir movimiento" valen 1 ms.
- Salidas animadas en todos los overlays; menús y popovers crecen desde su ancla; drawer desde el borde.
- `zc-tabs` y `zc-segmented`: indicador que se desliza. Botones que se hunden al presionar.
- Los elementos animados entran como un solo bloque (antes el sheet "se armaba": fondo, esquinas y relleno se animaban por separado).

## 1.3.0

- Compatible con Angular 21 y 22.
- `zc-chart` decide su barra por el ancho del bloque; `zc-pipeline` y `zc-description-list` también. *App: borrar los ajustes de la barra del gráfico, de `zc-pipeline` y de `zc-description-list`.*
- `zc-dashboard-grid`: acción junto al título (`zcWidgetAction`) y filas llenas. *App: borrar los anchos flexibles y el enlace posicionado.*
- `zc-detail-page` sin columna lateral vacía; `zc-page-header` con `[zcHeaderLead]` y `[zcHeaderMeta]`. *App: borrar el ajuste de `zc-detail-page`.*
- Bottom sheet desde el borde con salida; popovers desde su ancla; `zc-tour` siempre dentro de la ventana. *App: borrar los ajustes de `zc-overlay`/`zc-panel` y `tour-ajuste.ts`.*
- Barra de acciones masivas con los colores de cada botón; avisos arriba en móvil; pie de formulario alineado; `zc-sidebar tablet="drawer"`; `[zcAuthLogo]`. *App: borrar los ajustes de avisos, pie de formulario, menú en tablet y la "Z".*
- "Cargar más" centrado; conteo solo en el botón del panel de filtros.

## 1.2.0

- Montos sin ambigüedad: `display: 'auto' | 'symbol' | 'code'` en `formatMoney` y compañía ("CLP 12.345"). *App: borrar `shared/moneda.ts`.*
- Foco de vuelta al disparador del menú al cerrar un overlay. *App: borrar `foco-tras-menu.ts`.*
- `zc-menu` a la medida del contenido y con alto máximo; tooltip que no queda pegado tras el clic.
- `zc-number-field` con decimales y sufijo; tokens de ancho de tarjeta (`--card-w*`). *App: borrar `--ancho-tarjeta*`.*
- Tabla con `width`, `minWidth` y `grow` por columna; acciones masivas en tarjetas (`zc-data-view`); `zc-chart [frame]="false"` y `[height]`; dashboard con menú de diseño solo en edición.
- `zc-giftcard-pass`: giftcard en Google y Apple Wallet.

## 1.1.0

- Nuevos: `zc-geo-map` (Leaflet, pin arrastrable), `zc-mfa-setup` (2FA), `zc-captcha`.
- `zc-auth`: recuperación, segundo factor, código de recuperación, CAPTCHA, h1.
- `zc-rule-builder` con ≥, ≤ y decimales; `zc-recipients-editor` con WhatsApp; `zc-alert-dialog confirmVariant`; `zc-country-switcher [allowed]`.
- Máquinas de estado de lote, envío, traslado y liquidación observada en `core`.
- Barras de desplazamiento visibles cuando una lista desborda.

## 1.0.1

- Skill para asistentes de código incluida en el paquete.

## 1.0.0

- Primera versión pública: 97 puntos de entrada, estilos, textos (es/en) y assets.
