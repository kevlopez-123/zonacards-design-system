# Cambios de @zonacards/tokens

Versionado semántico, con el mismo número que `@zonacards/ui` y que los paquetes de Android e iOS (versión del sistema de diseño).

## 2.3.0

- Sin cambios en los tokens ni en el dominio: el número sube para mantener el mismo en `@zonacards/ui`, Android e iOS.

## 2.2.0

- Tokens de movimiento nuevos: `--motion-ease-pop` (curva frenada al final), `--dur-pop-in` 250 ms, `--dur-pop-out` 150 ms, `--dur-toast-in` 350 ms, `--dur-toast-out` 250 ms, `--dur-digit` 250 ms, `--scale-pop` 0,97, `--distance-rise` 16 px, `--distance-digit` 4 px y `--blur-soft` 2 px, más `--motion-ease-bounce` y `--dur-check` 300 ms (check y rebote). Android e iOS los reciben con `npm run native`; las animaciones de sus componentes aún no los usan.

## 2.1.0

- `--sidebar-rail-w` pasa de 76 a 104 px (el menú contraído muestra palabras completas). Android e iOS lo reciben con `npm run native`.
- `formatDateRange` en el dominio (`@zonacards/tokens/domain`), junto a `formatDate`, y también en Android (`ZcDates.formatDateRange`) e iOS (`ZCDates.formatDateRange`) con 72 vectores de conformance. Nuevos en el dominio TypeScript: `nowLocal`, `isPastDate` e `isIsoDateTime` (aún sin equivalente nativo).
- **Android e iOS:** `ZcChartSeries.values` y `ZCChartSeries.values` aceptan datos ausentes (`null` / `nil`): la línea queda cortada y el globo, el resumen de lectores de pantalla y la tabla Datos muestran «—» en lugar de 0. Los demás cambios son de `@zonacards/ui` (ver su CHANGELOG).
- **Android e iOS, mismos arreglos que la web:**
  - Monto: al enfocar se selecciona todo (`selectAllOnFocus` en `ZcTextField`/`ZCTextField`) y conserva «39.00»; escribir 90 deja 90, no 3990. En iOS depende de UIKit y de un retardo de 0,1 s: probar en simulador.
  - Fecha y hora: una columna bajo 400 dp en Android y 640 pt en iOS.
  - Tarjeta sin subtítulo, centrada con su ícono; KPI con la variación que baja entera.
  - Gráficos: embudo de un color y barras desde cero; etiquetas de barras horizontales del 40 % del ancho (80 a 240).
  - Selector de ubicación: «Usar mi ubicación» sobre el mapa, coordenadas como texto y «Escribir coordenadas».
  - Línea de tiempo con `detail` (y `date` en iOS); calendario fluido hasta 416 (`fluid` en Android); encabezado con acciones junto al título sin principal y de a dos desde tres (en Android hay que pasar `actionsFlow`, `hasPrimaryAction` y `actionCount`); modal sin cuerpo vacío.
  - iOS no se pudo compilar ni probar (sin Mac): correr `swift test` antes de publicar.

## 2.0.0

**Paquete nuevo.** Los tokens, textos, datos y guía de principios salen de `@zonacards/ui` para poder usarse sin Angular.

- `styles/tokens.css` (antes `@zonacards/ui/styles/tokens.css`, nunca documentado para consumo directo).
- `tokens/*.json` (DTCG), antes `@zonacards/ui/tokens/*.json`.
- `i18n/es.json` y `en.json`, antes `@zonacards/ui/i18n/*`.
- `assets/geo` y `assets/brand`, antes `@zonacards/ui/assets/*`. Nuevo: `ubigeo-pe.json`.
- `skills/zonacards-principles`, la guía de principios comunes.
- Nuevo: **dominio sin framework** (`@zonacards/tokens/domain`), antes dentro de `@zonacards/ui/core` (que lo reexporta, sin cambios para las apps Angular).
- Nuevo: **marcas en datos** (`@zonacards/tokens/brand`, CLI `zc-tokens`, `schema/brand.schema.json`): una marca es un JSON que se valida y se convierte en CSS.
- Nuevo: `conformance/` con los vectores de prueba del dominio.
- Nuevo en los tokens: forma por marca (`--shape-control`, `--shape-card`, `--shape-sheet`, `--shape-button`, `--shape-field-h`) y estilo de campo (`--field-bg`, `--field-bd`).
- Nuevo en los tokens: proporciones de imagen `--aspect-square|photo|media|wide|banner` (grupo `aspect` en el JSON DTCG, tipo `number`; `ZcAspect` y `ZCAspect` en Android e iOS), `--opacity-disabled`, `--scale-pressed`, capas de estado `--state-*-bg`, anillo y halo de foco, espaciado semántico `--space-*` / `--margin-*` / `--content-*`, `--bp-*`, `--icon-*`, `--fw-*`, `--ls-*`. Cada token lleva su `$description`.
- Cambio: `--ease` se retiró (usa `--motion-ease-standard`) y las sombras son `--shadow-xs|hairline|1|2` (ya no `--elev-*`). Los colores de estado apuntan a las rampas primitivas (`--green-700`, `--red-400`…).

Si usas `@zonacards/ui`, ajusta las rutas de textos y datos (ver su CHANGELOG 2.0.0).
