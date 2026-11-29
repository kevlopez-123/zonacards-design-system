# Diagnóstico del sistema de diseño Zonacards

**Titular:** el sistema es sólido y está bien gobernado por reglas y CI, pero lo que hoy le dice a un agente la documentación, las páginas de referencia y las pruebas por marca y tema oscuro no siempre es cierto; empezar por ahí antes de pedirle a Claude Code que arme productos.

Fecha de la instantánea: 2026-11-28 (actualizado el 28 de noviembre tras cerrar parte del plan: ver «Seguimiento» al final) · repo en `main`, versión 2.0.0 (`@zonacards/ui` y `@zonacards/tokens`) · método: plugin design-system-ops (flujo `/full-diagnostic`, inventario único, tarjetas de traspaso entre pasos). Es una propuesta de análisis: no se cambió nada en el repo salvo este archivo.

---

## Resumen ejecutivo

Zonacards tiene lo que suele faltar en otros sistemas: una fuente única de tokens (`tokens.css` hacia DTCG, Android e iOS), 115 puntos de entrada web con un componente cada uno, reglas escritas y verificadas por CI (axe en 6 anchos, presupuesto de tamaño, `llms.txt` generados, regeneración nativa con `git diff`) y 8 temas generados de forma idéntica para nativo. La deuda no está en la calidad de los componentes base (los de mayor uso, como `field` y `button`, usan correctamente los tokens de forma).

Lo que más pesa para tu objetivo (que Claude Code arme pantallas y flujos) son cuatro cosas de la misma familia, "la verdad que ve el agente":

1. Afirmaciones falsas en las guías que el agente lee primero (iOS "aún sin componentes", "no se construyen pantallas nuevas", versiones pendientes) y que `build-llms` copia a tres `llms-full.txt`.
2. Las páginas que `CLAUDE.md` nombra como plantilla (Lotes y Aprobaciones) arman a mano tarjetas y tamaños de texto que las reglas hoy prohíben, así que un agente que las copie reproduce la deriva.
3. La capa de marcas y modo oscuro es la que concentra deuda de varias áreas: la forma por marca llega a pocos componentes, dos pares de color no cumplen contraste y el e2e de accesibilidad solo corre con la marca y el tema por defecto.
4. No hay un manifiesto de componentes legible por máquina ni descripciones (`$description`) en los tokens.

**Primera acción recomendada:** corregir las cuatro afirmaciones obsoletas y regenerar los `llms` (unas 2 horas), y después añadir la matriz marca por modo al e2e de accesibilidad.

**Madurez inferida (etapa):** Systematic, porque las reglas están codificadas en `CLAUDE.md` y se hacen cumplir con CI. No llega a Measured: no hay datos de adopción ni métricas de deriva en el repo.

---

## Resultados por skill

Severidades: Crítico, Alto, Medio, Bajo. "Inspeccionado" = leído o buscado directamente; "inferido" = deducido de lo leído, sin ejecutar nada.

### Token audit

| ID | Hallazgo | Evidencia | Severidad |
|---|---|---|---|
| TA-01 | Las rampas de color (azul marino, celeste, ámbar, verde, rojo, azul, violeta, turquesa; 11 pasos cada una) solo existen en el catálogo. En los tokens solo hay la rampa `neutral`. Los colores de estado son hex sueltos, no alias de una primitiva (39 valores hex frente a 24 alias en `semantic.light.json`). Hay dos fuentes para el mismo valor. | `src/app/features/catalogo/fundamentos.page.ts:33-46`; `projects/zonacards-tokens/styles/tokens.css:118-123`; `tokens/primitives.json` (solo `color.neutral`) | Alto |
| TA-02 | La fuente de verdad es `tokens.css`, leída con expresiones regulares que ignoran los `@media`. Los JSON DTCG se generan con `npm run tokens`, pero ningún workflow lo corre ni compara. `build-native` toma la lista de marcas de esos JSON. Inferido: una marca nueva en el CSS sin regenerar no llegaría a nativo y el `manifest.json` diría `skipped: []`. Hoy los JSON están al día (mismo commit que el CSS, 2026-11-20). | `scripts/build-tokens.mjs:12-21`; `scripts/build-native.mjs:47`; `package.json:8` (`prebuild` no corre tokens); `.github/workflows/web.yml:26-37` | Medio |
| TA-03 | El conjunto oscuro DTCG no trae 19 tokens que sí están en el claro (`field-bg`, `field-bd`, `row-selected-bg`, `thumb`, `sidebar-*`, `chart-h`, anchos de sidebar). El tema `zonacards-dark` solo activa `semantic.dark`. Inferido: quien consuma `$themes.json` (Tokens Studio, Figma) no resuelve esos alias en oscuro. Nativo no se afecta: `manifest.json` muestra 132 colores en cada uno de los 8 temas. | `tokens/semantic.dark.json` frente a `semantic.light.json`; `tokens/$themes.json:11-19` | Medio |
| TA-04 | Los tokens no tienen `$description`: 0 coincidencias en `primitives.json` y `semantic.light.json`. La intención ("para qué sirve `--text-subtle`", "AA sobre surface-2") vive solo en comentarios de CSS. | `tokens.css:41-45`, `:109-111` | Medio |
| TA-05 | El bloque `:root` mezcla valores de producto (`--pay-*`, `--email-*`, `--camera-*`, `--sso-*`, `--qr-*`) con primitivas, y las dimensiones de layout salen tipadas como `size`. No hay una capa de tokens de componente explícita. Si la mezcla es deliberada, ignora este punto. | `tokens.css:19-29`, `:99-105`; `build-tokens.mjs:30-39` | Bajo |

Orphans no evaluados (ver Scope).

### Naming audit

| ID | Hallazgo | Evidencia | Severidad |
|---|---|---|---|
| NA-01 | Hay tres esquemas de nombre para el mismo dominio. Movimiento: `--dur`/`--ease` por un lado y `--dur-fast/base/slow/exit` y `--motion-ease-*` por otro (`--dur: 160ms` equivale a `--dur-exit` pero tiene otro nombre). Sombras: `--elev-*` y `--shadow-*`. Radios: `--r-*` (escala) y `--shape-*` (por rol). | `tokens.css:51` frente a `:84-87`; `:80` frente a `:136`; `projects/zonacards-ui/styles/zonacards.css:101` | Medio |
| NA-02 | El punto de entrada `misc` agrupa cinco átomos sin relación (`zcKbd`, `zc-separator`, `zcButtonGroup`, `zc-close-button`, `zcLink`). Su "Para" es solo la lista de selectores, y `CLAUDE.md` dice "un punto de entrada por componente". Un agente que busque "button group" no adivina `misc`. | `projects/zonacards-ui/skills/zonacards-ui/references/components.md:369-373` | Bajo |

El resto de la nomenclatura es consistente: prefijo `zc-` en todos los selectores propios, `Zc`/`ZC` por plataforma (documentado como decisión en `zonacards-principles`), y nombres de ícono, claves de texto y marcas iguales entre plataformas.

### Component audit

| ID | Hallazgo | Evidencia | Severidad |
|---|---|---|---|
| CA-01 | Inventario: 115 puntos de entrada web (por `ng-package.json`, sin la raíz). Solo 21 contienen un `.spec.ts` (28 archivos de prueba en la librería). La calidad se apoya en 23 specs e2e sobre el catálogo más la auditoría axe. Los de mayor dependencia interna son `icon` (92 archivos importadores), `core` (85), `button` (43), `field` (37). | `find projects/zonacards-ui -name ng-package.json`; `e2e/` | Medio |
| CA-02 | `captcha` y `mfa-setup` solo se exportan: ningún otro componente los importa, no tienen demo en el catálogo, ni e2e, ni sección en `index.html` o en `design-system-port.md`. Sin demo no pasan por axe. `CLAUDE.md` pide "primero en /catalogo". (Control: el mismo método sí encuentra `sparkline` y `geo-map` en el catálogo.) | `projects/zonacards-ui/captcha/`, `mfa-setup/`; `src/public-api.ts`; `CHANGELOG.md:104` (agregados en 1.x) | Medio |
| CA-03 | Paridad iOS. Por nombre, no hay equivalente en `ios/Sources` de plantillas de página (`ZCListPage`, `ZCDetailPage`, `ZCFormPage`, `ZCDashboardPage`), `ZCLegalSheet`, `ZCSupportSheet`, `ZCSubnav`, `ZCDashboardGrid`, `ZCOnboarding`, `ZCDateWheel`, `ZCTooltip`, `ZCAnnouncement`. Android sí los tiene. Para armar pantallas en iOS con el sistema, faltan justo las plantillas. | búsqueda en `projects/zonacards-native/ios/Sources` (0 coincidencias cada una); `references/compose-api.md` | Medio |

Duplicación (dimensión 3 del skill): no se evaluó con rigor; no se encontraron pares de componentes con el mismo propósito en `components.md`, que ya trae "No para: usa X" en 64 de 111 entradas.

### Drift detection (consumidor: `src/app`, fuera de `catalogo` y `mocks`)

Sin hallazgos en: importes por el barril o rutas relativas a `projects/`, `hlm-*` directo, `@ng-icons`, `<select>` nativo, clases de paleta Tailwind, emojis, `window.confirm`. Control: el patrón de importes sí encuentra los 107 puntos de entrada en `src`. Los patrones de `hlm`, paleta y emojis no tienen control positivo, así que esos "cero" quedan sin confirmar.

| ID | Hallazgo | Clase | Evidencia | Severidad |
|---|---|---|---|---|
| DF-01 | Las plantillas que `CLAUDE.md` nombra (Lotes y Aprobaciones) arman la tarjeta de listado a mano: `<article class="… rounded-md border … p-5">`. La regla actual es `<zc-card>` y `rounded-card` ("No armes `<article>` a mano"), y con la marca Enjoy la tarjeta debería medir 28 px, no 16. `lotes.page.html` no se toca desde 2026-10-11; `zc-card` se tocó por última vez el 2026-11-20. | B (desfase de versión) | `src/app/features/lotes/lotes.page.html:132`; `aprobaciones/aprobaciones.page.html:111`; 11 usos de `rounded-sm/md` en pantallas | Alto |
| DF-02 | 51 usos de `text-[Npx]` en pantallas (18 en `aprobacion-detail`, 12 en `lote-detail`, 10 en `aprobaciones`, 7 en `lotes`). Los valores 13, 14.5, 15 y 17 px son exactamente los tokens `caption`, `body-sm`, `body` y `title-sm`; se pierde además el interlineado del par. Hay 9 usos de `text-sm/base/xs`: la escala por defecto de Tailwind sigue disponible (no se encontró `--text-*: initial` en `zonacards.css`). | C / D (descuido o desconocimiento) | `aprobacion-detail.page.html:24`; `lote-detail.page.html:93`; `tokens.css:62-67` | Medio |

Reparto de causa: no hay deriva por "falta del sistema" (clase E): lo que se hace a mano ya existe en el sistema.

### Docs coverage

| ID | Hallazgo | Evidencia | Severidad |
|---|---|---|---|
| DC-01 | La guía común dice que iOS está "aún sin componentes", y `ios.md` lista como "Lo que falta" los componentes que ya existen (42 archivos Swift en `ZonacardsUI`; `plan-ios.md:58` da la ola 5 por hecha con CI en verde el 23 nov). `build-llms` copia la frase a tres `llms-full.txt`. El `--check` de CI verifica la derivación, no que sea cierto. | `projects/zonacards-tokens/skills/zonacards-principles/SKILL.md:14`; `…/llms-full.txt:15`; `projects/zonacards-native/llms-full.txt:80`; `projects/zonacards-ui/llms-full.txt:239`; `…/references/ios.md:46` | Alto |
| DC-02 | `design-system-port.md` dice "Mientras dure el port no se construyen pantallas nuevas", pero su tabla tiene 71 filas hechas y ninguna pendiente (⬜ y 🟡 solo aparecen en la leyenda). Contradice el objetivo actual y `CLAUDE.md`. Además `:120` cuenta 97 entradas (hay 115) y `distribucion-multiplataforma.md:58` dice que faltan publicar 1.3.0 a 1.7.0 cuando el paquete está en 2.0.0. | `docs/design-system-port.md:116,120`; `docs/distribucion-multiplataforma.md:58` | Alto |
| DC-03 | `components.md` (la tabla "necesito X, usa Y") no trae `zc-action-bar`, `zc-datetime-field` ni `zc-fieldset`; sí están en `api.md`. `CLAUDE.md` pide actualizarla en cada componente nuevo y ninguna prueba lo comprueba. (Control: el método encuentra los otros 112 de 115.) | `references/components.md` (0 coincidencias); `references/api.md` | Medio |
| DC-04 | El workflow web ignora los cambios que solo tocan `.md` o `docs/`, y las skills (fuente de los `llms.txt`) son `.md`. Un commit solo de skills no corre el `--check`. Además, 23 de 153 commits llevan `[skip ci]`, todos desde el 2026-11-20 (23 de 102 en ese periodo). | `.github/workflows/web.yml:7-10,33`; `git log --grep='skip ci'` | Medio |
| DC-05 | `docs/design-system/index.html` (la referencia visual) no tiene sección para 13 ids que el catálogo sí tiene (`m-action-bar`, `m-delete`, `m-import`, `m-intro`, `m-legal`, `m-menu`, `m-support`, `m-ubigeo`, `o-code`, `o-context`, `o-split`, `o-tree`, `o-vtable`). Por verificar: comparé `id="x-…"` con `dsId=`; otros 5 ids que parecían faltar resultaron estar mapeados en `ds/catalog-index.ts`. | `src/app/features/catalogo/ds/catalog-index.ts`; `docs/design-system/index.html` | Bajo |

### Theme audit (4 marcas por 2 modos = 8 temas)

Nota: el repo tiene 3 bloques `data-brand` (giftealo, enjoy, motiva) más la base Zonacards. Son 4 marcas y 8 combinaciones, no 8 marcas (`manifest.json` y `$themes.json` lo confirman).

| ID | Hallazgo | Evidencia | Severidad |
|---|---|---|---|
| TH-01 | El e2e de accesibilidad (axe, `wcag2aa`, incluye contraste) corre solo con la marca y el tema por defecto: ningún spec de `e2e/` activa `.dark` ni `data-brand`. Las capturas visuales sí alternan claro y oscuro, pero solo con la marca base y no están en `web.yml`. El comentario del workflow dice que el tema claro/oscuro lo cubren "las propias pruebas e2e". Nativo sí tiene `ContrastTest` en las 8 combinaciones, aunque con 13 pares y ninguno de `text-subtle` ni `field-bd`. | `e2e/audit.spec.ts:58`; `e2e-visual/visual.spec.ts:42`; `.github/workflows/web.yml:1-3`; `native/android/catalog/src/test/kotlin/com/zonacards/catalog/CatalogSnapshotTest.kt:219` | Alto |
| TH-02 | Contraste de `--text-subtle` en claro (#737373): 4.35:1 sobre `surface-2` (#f5f5f5), 3.76:1 sobre `surface-3` y 4.45:1 sobre el fondo de Giftealo (#f5f8fc). AA para texto pide 4.5:1. En oscuro ya se corrigió (comentario en el CSS), en claro no. Hay 32 usos de `text-subtle`; no verifiqué cuáles caen sobre esas superficies (p. ej. `calendar.component.ts:110` usa `bg-surface-2`). Cálculo propio con la fórmula WCAG. | `tokens.css:112` y `:144-146`; `projects/zonacards-ui/calendar/calendar.component.ts:110` | Medio |
| TH-03 | Enjoy en claro: el borde de los campos (`--field-bd` #d4d4d4) sobre `--field-bg` (#f5f5f5) da 1.36:1, y 1.42:1 contra el fondo de página. WCAG 1.4.11 pide 3:1 para el borde que identifica un control. La marca base usa `--border-strong` (3.28:1 sobre blanco). Cálculo propio. | `tokens.css:168`; `field.component.ts:82` | Medio |
| TH-04 | La forma por marca (`--shape-*`) llega a pocos componentes: 23 usos de `rounded-control/card/sheet` frente a 102 de `rounded-sm/md/lg` en la librería (sin `helm`; el conteo incluye usos que no son tarjeta). Con Enjoy (tarjeta y hoja 28 px) estos bloques se quedan en 16 px: `accordion.component.ts:83`, `cart.component.ts:26`, `chart.component.ts:140`, `dashboard-grid.component.ts:61`, `carousel.component.ts:27`. Los campos de color usan `rounded-sm` con `h-target`, no `rounded-control`/`h-field`. Los tokens de forma se introdujeron el 2026-11-20 (commit `a2b40ac`), cuando ya existían los componentes (p. ej. `accordion` y `card`, 2026-10-11). | `projects/zonacards-ui/color/color-field.component.ts:21`; `styles/zonacards.css:83` | Medio |
| TH-05 | Variante "marca oscura" del sidebar: `--sidebar-brand-bg` usa `--brand-secondary`, que ninguna marca sobreescribe (las marcas tocan `--primary`/`--secondary`). Se queda en el azul marino de la base en Enjoy y Motiva. En los gráficos, solo Motiva (claro) cambia `--chart-1` y solo Giftealo (claro) `--chart-2`: en oscuro vuelven al color base. Si es intencional, márcalo como aceptado. | `tokens.css:131`, `:164-170` | Bajo |

### Figma variable audit

Omitido: Figma no está configurado (ver Scope). No es un hallazgo.

### System health

| Dimensión | Estado | Evidencia principal |
|---|---|---|
| Tokens | Functional | Fuente única, DTCG, 8 temas iguales en nativo; débil en rampas primitivas (TA-01), guardas de generación (TA-02) y descripciones (TA-04) |
| Componentes | Strong (web) / Functional (iOS) | 115 entradas, reglas de forma, estados y accesibilidad verificadas por e2e; poca prueba unitaria (CA-01) y plantillas iOS ausentes (CA-03) |
| Documentación | Functional | Referencias de API generadas y `llms.txt` por paquete; con afirmaciones obsoletas (DC-01, DC-02) y vacíos en `components.md` (DC-03) |
| Adopción | No evaluada | No se aportaron datos de adopción; hay un solo consumidor en el repo (`src/app`) y la deriva no se usa para inferirla |
| Decisiones y gobierno | Weak | Las reglas son fuertes (`CLAUDE.md`), pero no se encontraron registros de decisión, CODEOWNERS, plantilla de PR ni CONTRIBUTING; los 153 commits son de una sola persona (dos variantes del nombre) |
| Preparación para agentes | Functional | Base fuerte (skills por plataforma, `llms.txt`, API generada, vectores de dominio); faltan manifiesto JSON, contrato de accesibilidad por componente y hechos al día (ver sección siguiente) |
| Madurez de plataforma | Weak | Semver con CHANGELOG que dice qué ajuste se puede borrar, versión única y `release.mjs plan`; pero `git tag` no devuelve etiquetas y `distribucion-multiplataforma.md` lista como pendientes el Maven privado y el espejo de iOS |

---

## Preparación para agentes (AI-readiness, nota `ai-readiness.md`)

| Criterio de la nota | Lo encontrado | Estado |
|---|---|---|
| Orientación para elegir el componente | `components.md`: Para / No para / Selectores / Exporta; "No para" en 64 de 111 entradas | Parcial |
| Props con tipo, valor por defecto y obligatoriedad | `api.md` generado desde el código (2713 líneas) | Cumple (sin descripciones de intención por prop, salvo lo que traiga el JSDoc; no verificado) |
| Accesibilidad por componente | Reglas globales (`CLAUDE.md`, `checklist.md`); solo 2 menciones de teclado/aria/rol en `components.md` | Falta por componente |
| Manifiesto legible por máquina | No se encontró un JSON de componentes (`components.json` o `custom-elements.json`); `shared/manifest.json` solo describe temas, íconos y textos de nativo | Falta |
| Intención de los tokens | Sin `$description` (TA-04) | Falta |
| Relaciones y composición | Parcial: reglas de composición en `CLAUDE.md` (átomos sin dependencias, un dominio no importa de otro); sin grafo explícito | Parcial |
| Versión legible | `generatedFrom: @zonacards/ui 2.0.0` en `shared/manifest.json`; `llms.txt` sin versión visible | Parcial |
| Hechos al día | DC-01, DC-02 | Falla |
| Validación automática | `llms --check`, regeneración nativa con `git diff`, vectores de dominio (2043 casos), axe | Cumple, con las lagunas DC-04 y TA-02 |

Para tu caso de uso, lo decisivo es lo último: un agente confía en las guías y en las páginas plantilla. Hoy las guías afirman cosas falsas y la plantilla de listados va por detrás de las reglas.

---

## Patrones entre skills

**Patrón principal: deuda concentrada en la capa de marcas y modo oscuro** (token, componentes, tema y deriva apuntan al mismo origen).
- Evidencia: forma por marca introducida el 2026-11-20, después de los componentes (TH-04); `--sidebar-brand-bg` ligado a una variable que las marcas no tocan (TH-05); pares de color sin cumplir en claro y en Enjoy (TH-02, TH-03) que ninguna prueba mira porque el axe no corre por marca ni por tema oscuro (TH-01); las páginas plantilla con radios de la escala (DF-01); `$themes.json` oscuro incompleto (TA-03).
- Respuesta única: una matriz marca por modo en el e2e de accesibilidad como red de seguridad, y luego migrar las clases de forma. Si se arreglan los componentes sin la red, la deuda vuelve.

**Patrón 2: las guardas comprueban que se generó, no que sea cierto o completo** (preparación para agentes).
- Evidencia: `llms --check` pasa con la frase falsa de iOS (DC-01); los JSON de tokens no se comparan en CI (TA-02); el workflow web no corre con cambios solo de `.md` (DC-04); nada exige `components.md` completo (DC-03).
- Respuesta única: una revisión mínima de hechos (o una lista corta de afirmaciones a comprobar) en la CI, más `npm run tokens` con `git diff` y quitar `.md` de `paths-ignore` para las skills.

**Patrón 3: brecha de preparación para agentes** (lo bueno ya está; falta lo legible por máquina). Sin manifiesto JSON, sin `$description` en tokens y sin accesibilidad por componente. Respuesta: generar el manifiesto desde la misma fuente que `api.md`.

**Patrón 4: madurez de plataforma** (se evalúa porque hay CHANGELOG y se comprobó la ausencia de etiquetas): buena disciplina de versionado, pero no hay etiquetas ni publicación; relevante para la mudanza a la organización.

No se observan: cascada de dependencia (los componentes de mayor dependencia, `field` y `button`, usan `rounded-control` y `rounded-button`; la deriva está en componentes hoja), brecha de gobierno por deriva en el tiempo (no hay historial de deriva ni de adopción) ni brecha estructural (lo que se hace a mano ya existe en el sistema).

---

## Acciones ordenadas por impacto

Los esfuerzos son estimaciones mías, no mediciones; ajústalos con quien implemente.

**Inmediato (4 semanas)**

| # | Acción | Cierra | Esfuerzo estimado |
|---|---|---|---|
| 1 | Corregir las afirmaciones obsoletas (iOS "sin componentes" en principles e `ios.md`; "no se construyen pantallas" y "97 entradas" en `design-system-port.md`; versiones pendientes en `distribucion-multiplataforma.md`) y regenerar los `llms` con `npm run native` | DC-01, DC-02 | 2 h |
| 2 | Migrar Lotes y Aprobaciones a `<zc-card>`, `rounded-card` y los `text-caption/body/title-sm`; correr `npm run e2e` | DF-01, DF-02 | 0.5 a 1 día |
| 3 | Parametrizar `audit.spec.ts` por modo (`.dark`) y marca (`data-brand`) sobre un subconjunto de páginas del catálogo; vigilar el tiempo de CI | TH-01 | 0.5 a 1 día |
| 4 | Ajustar `--text-subtle` (claro) y `--field-bd` (Enjoy claro) hasta cumplir; añadir esos pares al `ContrastTest` | TH-02, TH-03 | 2 a 3 h |
| 5 | En `web.yml`: `npm run tokens` + `git diff --exit-code` sobre `tokens/`; no ignorar `.md` de las skills; agregar `projects/zonacards-tokens/**` a `native-android.yml` (iOS ya lo tiene) | TA-02, DC-04 | 2 a 3 h |
| 6 | Completar `components.md` con `action-bar`, `datetime-field` y `fieldset`; añadir demo en el catálogo a `captcha` y `mfa-setup` | DC-03, CA-02 | 0.5 día |

**Siguiente trimestre**

| # | Acción | Cierra | Esfuerzo estimado |
|---|---|---|---|
| 7 | Migrar la forma por marca: de `rounded-sm/md/lg` a `rounded-control/card/sheet` en componentes con aspecto de tarjeta o campo, con una regla de lint (búsqueda en CI) | TH-04 | 1 a 2 días |
| 8 | Generar un manifiesto JSON de componentes (categoría, propósito, "No para", props, teclado) desde la fuente de `api.md`, y `$description` en tokens | TA-04, patrón 3 | 2 a 4 días |
| 9 | Subir las rampas a primitivas y hacer que los estados sean alias; regenerar los 8 temas y nativo | TA-01 | 1 a 2 días |
| 10 | Unificar los esquemas de nombre de movimiento y sombra, o documentarlos como decisión (ver NA-01) | NA-01 | 0.5 día |
| 11 | Decidir si `--sidebar-brand-bg` y los colores de gráfico deben seguir la marca | TH-05 | 1 h + decisión |
| 12 | Cubrir con prueba unitaria los componentes de mayor dependencia (`icon`, `core`, `button`, `field`, `tooltip`, `panel`) | CA-01 | 2 a 3 días |

**Seis meses o más**

| # | Acción | Cierra | Esfuerzo estimado |
|---|---|---|---|
| 13 | Plantillas de página y hojas faltantes en iOS (según `plan-ios.md`) | CA-03 | [necesita dato: alcance y ritmo del equipo iOS] |
| 14 | Etiquetas de versión, publicación y primera adopción medible (hoy no hay datos para evaluar adopción) | madurez de plataforma | [necesita dato: destino de publicación] |

### Si se mueve el repo a Plaza Points

Lo siguiente sale de los archivos; las decisiones son tuyas o de legal.

| Punto | Dónde está | Qué decidir |
|---|---|---|
| Titularidad de la licencia MIT con copyright a una persona | `projects/zonacards-ui/LICENSE:3`; `package.json:6` (campo `author`) en ui y tokens; `zonacards-compose/build.gradle.kts:59` | Si el copyright y los autores pasan a la organización; el campo `author` trae un correo que se publicaría tal cual |
| `publishConfig.access: public` y MIT, con marcas de clientes (Giftealo, Enjoy, Motiva) en los tokens y el catálogo | `projects/zonacards-ui/package.json:8-10`; `tokens.css:164-170` | Si el paquete debe ser público y si esas marcas se pueden distribuir bajo MIT. [necesita dato: acuerdos con cada marca] |
| Remoto y secretos | `git remote` apunta a un repo personal; `native-android.yml:22,68` usa `FIREBASE_APP_ID` y `FIREBASE_SERVICE_ACCOUNT` | Recrear secretos en la organización; no se leyó ningún valor |
| Gobierno | un solo autor, sin CODEOWNERS ni plantilla de PR; responsable en `CLAUDE.md:3` | Definir propietarios, revisores y registro de decisiones antes de abrir el repo a más personas |
| Ámbito npm y repos de publicación | `@zonacards/*`; Maven privado y espejo iOS siguen pendientes (`distribucion-multiplataforma.md:50-51`) | [necesita dato: nombre del ámbito y dueño de las cuentas] |

---

## Detalle por skill disponible a pedido

- Token audit: 5 hallazgos con rutas y el conteo de alias frente a hex por conjunto.
- Naming audit: inventario de los tres esquemas de nombre y de las entradas agrupadoras.
- Component audit: lista de las 115 entradas, cuáles tienen spec y cuáles se usan en pantallas reales (31 fuera del catálogo).
- Drift detection: los 51 `text-[Npx]` por archivo y línea, y los 11 radios de escala en pantallas.
- Docs coverage: cruce de entradas contra `components.md`, `api.md`, catálogo e `index.html`.
- Theme audit: pares de contraste calculados y matriz de tokens claro frente a oscuro.
- System health: siete dimensiones con evidencia.

Siguiente paso sugerido: dos de los hallazgos (DC-01 y TH-01) justifican un resumen para decisores; el skill `stakeholder-brief` puede partir de este informe.

---

## Scope

**Inspeccionado**
- `CLAUDE.md`, `docs/*.md` (revisados: `reglas-implementacion`, `design-system-port`, `distribucion-multiplataforma`, `plan-ios`, `revision-heroui` en cabecera), `docs/design-system/index.html` (solo ids de sección).
- `projects/zonacards-tokens`: `styles/tokens.css`, `tokens/*.json`, estructura de `skills`, `conformance`, `schema`, `package.json`.
- `projects/zonacards-ui`: 115 entradas (estructura, selectores, specs, importes), `styles/zonacards.css`, `skills/zonacards-ui/references/{components,api}.md`, `llms*.txt`.
- `projects/zonacards-native`: `shared/manifest.json`, nombres de archivos Kotlin y Swift, `references/*.md`, `ContrastTest`.
- `src/app` (31 archivos `.ts` fuera de catálogo y mocks, más sus plantillas HTML), catálogo (ids y mapa), `e2e/` y `e2e-visual/`.
- `.github/workflows/*.yml`, `package.json` (scripts), `scripts/build-tokens.mjs` (cabecera) y `build-native.mjs` (línea 47), `git log` y `git tag`.
- Cálculos de contraste hechos por mí con la fórmula WCAG sobre los hex del CSS.

**No inspeccionado**
- Figma: omitido, no está configurado (por instrucción). No es un hallazgo.
- Red: no se usó `npx`, `npm view` ni descargas; no se ejecutó `build.sh`, `verify-install.sh` ni script alguno del plugin, ni los scripts del repo (`npm run tokens`, `native`, `build`, tests, e2e). Todo es lectura del código; lo que depende de ejecutar algo está marcado como inferido.
- Contenido de los componentes más allá de las búsquedas (no se leyeron los 115). No se verificaron los contrastes de todos los pares ni las capturas visuales.
- Orphans de tokens: no se hizo el paso de huérfanos (los tokens se consumen por Tailwind `@theme`, CSS directo y generación nativa; no validé patrones de búsqueda por formato, así que no afirmo cuáles están sin uso).
- Duplicación entre componentes: no se hizo un análisis completo.
- Código de apps consumidoras fuera de este repo, uso real en producción y datos de adopción, issues, tiempos de respuesta o decisiones no escritas.
- Código nativo en profundidad: solo nombres de archivo, referencias de API y un test de contraste; no se compilaron ni abrieron las capturas.
- `docs/spec-ux-ui.md` y `docs/otros-stacks.md` no se leyeron completos.

**Cómo se comprobó una ausencia**
- Importes por el barril, rutas relativas a `projects/`, `@ng-icons`, `<select>`: el patrón de importes sí encuentra los 107 puntos de entrada en `src`; los demás patrones no tuvieron control positivo y quedan sin confirmar.
- Ramas "marca" y ".dark" en `e2e/`: la búsqueda encuentra `dark` en `e2e-visual/visual.spec.ts` y `data-brand` en `theme.service.ts`, así que sí detecta esas cadenas donde existen.
- Entradas ausentes de `components.md`: el mismo método encontró 112 de 115 (más `helm`, interno, excluido).
- `captcha` y `mfa-setup` sin demo: el método sí encuentra `sparkline` y `geo-map` en el catálogo.
- No se encontró `$description` ni manifiesto JSON: búsqueda de la cadena y de `manifest*.json` / `custom-elements*` bajo `projects/`.
- Ramas y etiquetas: `git tag` no devolvió nada; el repo no tiene etiquetas visibles localmente (podrían existir en el remoto, no consultado).

**Supuestos**
- Las "8 marcas" del encargo se interpretaron como 4 marcas por 2 modos. Si existen otras marcas fuera de este repo, no se vieron.
- Los conteos de `rounded-*` y `text-[Npx]` son de búsqueda de texto: incluyen usos legítimos (círculos, avatares) que no separé uno a uno.
- Los esfuerzos de la lista de acciones son estimaciones.
- La interpretación de "el catálogo está por delante de `index.html`" (DC-05) es una hipótesis.

**Nota de cierre:** si alguno de estos puntos es una decisión deliberada (por ejemplo, la escala de radios en bloques que no deben seguir la marca, el mismo azul marino del sidebar en todas las marcas, tipos de tamaño en el conjunto de primitivas), dímelo y lo marco como aceptado para las próximas corridas.

*Generado por el agente full-system-diagnostic de Design System Ops · 2026-11-28 · método de evaluación: inspección directa del código y de la documentación, con cálculos propios de contraste; las partes marcadas como inferidas no se ejecutaron*

## Seguimiento

Actualizado el 28 de noviembre de 2026, después de ejecutar parte del plan. Los conteos de abajo salen de buscar texto en el código (`projects/zonacards-ui` sin pruebas, y `src/app` donde se indica): son aproximados y sirven para dar orden de magnitud, no para auditar línea por línea. Los esfuerzos son estimaciones mías.

### Estado de las acciones del plan

| # | Acción | Estado | Qué se hizo y qué falta |
|---|---|---|---|
| 1 | Corregir afirmaciones obsoletas (DC-01, DC-02) | **Hecho** | iOS ya no figura "sin componentes"; el port figura terminado con 115 entradas; las versiones 1.3.0 a 1.7.0 ya no figuran pendientes; `plan-ios.md` indica que se cumplió; los `llms.txt` se regeneraron. |
| 2 | Migrar Lotes y Aprobaciones a `<zc-card>` y a los tamaños de texto del sistema (DF-01, DF-02) | **Hecho** | Lotes y Aprobaciones usan `<zc-card>`. Para cubrir la de Aprobaciones se le sumaron a `zc-card` `eyebrow` (línea sobre el título) y `selected` (borde primario); el ícono se oculta bajo 400 px y el pie empuja al fondo (`mt-auto`). Los e2e buscan `main zc-card`. Los `text-[Npx]` salieron en A3 (DF-02). |
| 3 | Matriz de accesibilidad por marca y modo (TH-01) | **Hecho** | `e2e/themes.spec.ts`: 4 marcas por claro y oscuro sobre 7 páginas, 56 combinaciones (axe de WCAG 2 A y AA). Pasa en local y en CI. |
| 4 | Contraste de `--text-subtle` y del borde de campo de Enjoy (TH-02, TH-03) | **Parcial** | `--text-subtle` pasó a `--neutral-550` (#666666): cumple en los fondos de las 4 marcas. La matriz encontró además dos fallos que el informe no había visto y ya están corregidos: el hover del botón primario de Giftealo daba 3.71:1 y el texto de la introducción con `opacity-90` daba 4.34:1. TH-03 (borde de campo de Enjoy, 1.36:1) quedó **corregido**: `--field-bd` de Enjoy claro pasó a `--neutral-500`. Como axe no mide componentes que no son texto, `e2e/contrast.spec.ts` calcula 24 pares (texto 4,5:1; borde de campo, foco y error 3:1) sobre el CSS real de las 8 combinaciones de marca y modo; con `CONTRAST_DISCOVER=1` lista las fallas sin detener. Era el único par que fallaba. Android e iOS reciben el mismo token con `npm run native`. |
| 5 | CI: comprobar `tokens/`, no ignorar las skills, ampliar rutas de Android (TA-02, DC-04) | **Hecho** | La CI web falla si los `llms.txt` o `components.md` están desactualizados, y corre `npm run tokens` con `git diff --exit-code` sobre `tokens/`. Los cambios solo de `.md` dentro de `projects/` (las skills) ya disparan el workflow web (se ignora solo `*.md` de la raíz), y `native-android.yml` incluye `projects/zonacards-tokens/**`. |
| 6 | Completar `components.md` y demos de `captcha` y `mfa-setup` (DC-03, CA-02) | **Hecho** | `scripts/build-components-doc.mjs` genera `components.md` (selectores y clases salen de los decoradores; el "para / no para" sale de `scripts/components-guidance.json`) y falla si un punto de entrada no tiene guía; `npm run docs:api` lo corre y la CI web lo comprueba con `--check`. Entraron `action-bar`, `datetime-field`, `fieldset`, `rating`, y `checkbox-group` y los slots de `zc-card` ahora figuran. `captcha` y `mfa-setup` tienen demo en el catálogo (Organismos › Autenticación) y prueba e2e (`e2e/auth-extras.spec.ts`). |
| 7 | Forma por marca en la librería (TH-04) | **Hecho** | Las hojas flotantes (paleta de comandos, tarjeta del recorrido) usan `rounded-sheet` y chat, acceso y anuncio usan `rounded-card`. Regla nueva `forma-hoja` en `check:tokens` (`rounded-lg/xl/2xl` con `bg-surface` y `shadow-2`); los pases de la billetera son excepción documentada (imitan un pase físico). |
| 8 | Manifiesto de componentes y `$description` en tokens (TA-04) | **Hecho** | `references/manifest.json` (salida de `build-api-docs.mjs`: por punto de entrada, selector, clase, inputs con tipo y obligatoriedad, models, outputs, métodos, funciones, y el "para / no para"). Cada token de los JSON lleva `$description` desde `projects/zonacards-tokens/styles/token-descriptions.json` (clave exacta o prefijo con `*`); `npm run tokens` falla si un token queda sin descripción. Hallazgo al hacerlo: la expresión de `build-api-docs.mjs` perdía los decoradores de una sola línea y absorbía al componente siguiente (`zc-card` no figuraba en `api.md`); corregida, pasó de 158 a 186 componentes y directivas documentados. |
| 9 | Rampas como primitivas y estados como alias (TA-01) | **Hecho** | Las 8 rampas de 11 pasos (`--navy-*`, `--sky-*`, `--amber-*`, `--green-*`, `--red-*`, `--blue-*`, `--purple-*`, `--teal-*`) viven en `tokens.css` y salen en `primitives.json` como `color.<rampa>.<paso>` (88 primitivas nuevas; Android e iOS las reciben). Éxito, advertencia, error, información y acento (claro: bg, fg y bd; oscuro: fg) y el foco son alias de la rampa, sin cambiar ningún valor. `scripts/check-palette.mjs` (CI web) comprueba que la paleta del catálogo muestre los mismos hex. Quedan como hex a propósito el fondo y borde de estado en oscuro (`rgb()` con transparencia que DTCG y nativo no leen como `color-mix`). |
| 10 | Unificar nombres de movimiento y sombra (NA-01) | **Hecho** | Sombras: `--elev-xs/hairline` pasaron a `--shadow-xs/hairline` (un solo esquema `--shadow-*`). Movimiento: `--dur` es alias de `--dur-exit` (el generador lo resuelve para nativo) y **se eliminó `--ease`** (solo lo usaban el interruptor, la barra de progreso y la animación indeterminada; ninguna app nativa): todo usa `--motion-ease-standard` o `ease-standard`. El cambio visual es mínimo a 160–300 ms. Radios: `--r-*` (escala) y `--shape-*` (rol) se mantienen como dos esquemas con roles distintos, documentado en CLAUDE.md. |
| 11 | Decidir `--sidebar-brand-bg` y color de gráficos por marca (TH-05) | **Decidido: se acepta** | El sidebar de marca mantiene el azul marino de la base en todas las marcas (identidad común del administrador) y cumple 4,5:1 en las 8 combinaciones, ahora comprobado por `e2e/contrast.spec.ts`. Los gráficos conservan los colores base en oscuro: son una paleta de datos, no de marca. Si una marca pide otro sidebar, basta sobreescribir `--sidebar-brand-bg` en su bloque `data-brand`. |
| 12 | Pruebas unitarias de los componentes más usados (CA-01) | **Parcial** | Pruebas de la **web** (Vitest; Android e iOS tienen las suyas, Compose/Robolectric y XCTest): entraron `button`, `icon`, `badge`, `field`, `alert`, `kpi`, `state`, `breadcrumbs`, `page-header`, `description-list` y `tabs`, y casos nuevos en `progress` y `chip` (225 pruebas en la librería, 40 archivos). Las de `button`, `icon`, `badge` y `field` cubren (20 pruebas: variantes y tamaños, `aria-busy`, enlace, tokens de estado, registro de íconos, tonos, `for`/`aria-describedby`, `aria-invalid`, obligatorio). Quedan sin prueba `core` (tiene las del dominio en `zonacards-tokens`) y la mayoría de los otros 100 puntos de entrada: se suman al tocar cada uno. Los componentes nuevos (`action-bar`, `rating`, `fieldset`, `checkbox-group`, `datetime-field`) sí traen su prueba. |
| 13 | Plantillas de página y hojas faltantes en iOS (CA-03) | **Hecho, falta que compile la CI de macOS** | `ZCPageHeader`, `ZCListPage`, `ZCDetailPage`, `ZCFormPage` y `ZCDashboardPage` (`ZCPages.swift`), con los mismos puntos de quiebre que la web y Android (acciones al lado desde 768, columna lateral y 2 columnas desde 1024, formulario de 880 con acciones fijas), inicializadores cortos para omitir las pantallas opcionales, demo en el catálogo (Adaptable › Plantillas de página) y `PagesTests`. Decisión de alcance: el equipo iOS no dio datos, así que se cubrió la paridad con Android. Quedan fuera `ZCDashboardGrid` y `ZCSubnav` (Android sí los tiene) hasta que una pantalla los pida. Escrito sin poder compilar Swift en Windows: la CI de iOS lo comprueba. |
| 14 | Etiquetas de versión, publicación y adopción medible | **Recomendación escrita, sin ejecutar** | `docs/publicacion-y-mudanza.md`: destino recomendado (registros privados de la organización: GitHub Packages para npm y Maven, y un espejo para iOS), orden, qué comprueba cada paso y cómo medir la adopción (descargas por versión e infracciones de `zc-check` en cada app). Las versiones ya coinciden (2.0.0, `release.mjs check`). Publicar, etiquetar y mover el repositorio los hace una persona con las cuentas de la organización. |

### Hecho y que no estaba en el plan

- **Espaciado semántico en las tres plataformas.** `--space-inline`, `--space-group`, `--space-field`, `--space-field-x`, `--space-block`, `--space-page-block`, `--space-card`, `--space-card-inset`, `--space-section`, `--margin-page`, `--margin-page-y`, `--content-max` y `--content-narrow` en `tokens.css`; `ZcSpacing` (Android) y `ZCSpacing` (iOS) generados; tabla "contexto, token" en `reglas-implementacion.md`, `CLAUDE.md` y las dos skills; sección en el catálogo; prueba e2e de los valores. Ya los usan el margen y ancho de página, las plantillas, `zc-card`, las demás tarjetas (carrito, gráficos, ayuda, MFA, esqueleto, detalle de Lotes y Aprobaciones) y los formularios (A5), con los mismos valores de antes salvo la separación entre bloques de una página en móvil (16 en vez de 24).
- **Editor de texto enriquecido para contenido que se publica** (términos, políticas, web del cliente), decidido tras confirmar que la web consume HTML (no Markdown): pegar desde Word, Google Docs o una web conserva títulos, listas con niveles, tablas, enlaces, negrita y cursiva (antes se quitaba todo el formato); subtítulo (H3), sublistas con Tab y Mayús+Tab y tablas; vista previa opcional al costado (debajo en móvil); el saneador descarta entero lo ejecutable (antes dejaba el texto de un `<script>`) y normaliza las sublistas a HTML válido. 19 pruebas unitarias con ejemplos reales de Word y Google Docs y 6 e2e con pegado real en el navegador. **El servidor debe volver a sanear** con la misma lista (`RICH_TEXT_ALLOWED`).
- **`llms.txt` por paquete** (`@zonacards/ui`, `@zonacards/tokens`, nativo), generados desde las skills y comprobados en CI.
- **Brechas de HeroUI cerradas**: errores del servidor en formularios, fecha con hora, fechas no disponibles y tope de rango, filas de ajustes y hojas con anclajes (nativo), `toast.promise`, barra de acciones, columnas fijas en la tabla y Rating (web; faltan Android e iOS).

### Fundamentos semánticos que faltan

Respuesta a "¿qué otros tokens faltan, o con el espaciado se cubre todo lo fundacional?". **No se cubre todo.** Lo fundacional que ya está bien resuelto: color semántico por marca y modo, forma por marca (`--shape-*`, con el pendiente TH-04), tamaños de interacción (`--target*`, `--icon-btn`), sombra base (`--elev-*`), movimiento (`--dur-*`, `--motion-ease-*`), capas (`--z-*`) y, desde hoy, espaciado y márgenes. Lo que falta, ordenado por la evidencia que hay en el código:

| # | Familia | Qué hay hoy | Evidencia (aprox.) | Token propuesto | Prioridad |
|---|---|---|---|---|---|
| F1 | **Opacidad de estados** | **Hecho el 28 nov 2026 (A1).** `--opacity-disabled` (0,45) en `tokens.css`; `ZcOpacity.disabled` y `ZCOpacity.disabled` generados | Antes: `opacity-50` en 21 sitios y `opacity-45` en 14 (web) y 0,5 contra 0,45 en cuatro sitios de Android. Hoy los 32 usos web y los de ambas apps nativas salen del token; una prueba e2e comprueba que todo control deshabilitado del catálogo tiene la misma opacidad | `--opacity-disabled` | Cerrado |
| F2 | **Capas de estado** (hover, pulsado, seleccionado) | **Hecho el 28 nov 2026 (A2), con la evidencia corregida.** Tokens de color `--state-hover-bg`, `--state-active-bg` y `--state-selected-bg`, y `--scale-pressed` (0,97); en nativo `ZcScale`/`ZCScale` y los tres colores en el tema | **Corrección a este informe:** no eran "7 recetas de hover distintas". El hover ya estaba casi unificado (`hover:bg-surface-2` en 37 sitios); las clases `hover:bg-accent/muted/destructive` son del código derivado de spartan, y lo que quedaba suelto era la mezcla al 14 % sobre barras de color (5 sitios, ahora una sola receta con `currentColor`). Lo que sí había: el estado pulsado valía **0,98 en web y 0,97 en Android e iOS**, y la fila seleccionada del tema oscuro nativo se calculaba con los colores del claro (ahora se calcula con los oscuros). Falta el halo de foco de los controles de spartan (F3) | `--state-*-bg`, `--scale-pressed` | Cerrado |
| F3 | **Anillo de foco** | **Hecho el 28 nov 2026 (A1 y decisión posterior).** `--focus-ring-width` y `--focus-ring-offset` (2 px y 2 px) para el contorno global y 5 usos locales. **Decisión: en los campos, un solo indicador** (borde y halo del color del estado: azul normal, rojo con error al 30 %) y sin contorno global | **Corrección a este informe:** no había "36 anillos sueltos"; ya existía una regla global única. El problema real era otro: esa regla está fuera de las capas de Tailwind y le ganaba a `outline-none`, así que **todo campo mostraba tres indicadores a la vez** (borde, halo y un contorno azul de 2 px), y uno con error mostraba borde y halo rojos con el contorno azul. Corregido con `outline-none!` en el campo simple y con el halo rojo también en los compuestos (fecha, hora, teléfono, monto…). `e2e/focus.spec.ts` lo comprueba y recorre con Tab Átomos y Moléculas: todo lo enfocable cambia de aspecto. Siguen con halo propio (`ring-3`) los controles derivados de spartan, que ya usan rojo con error | `--focus-ring-width`, `--focus-ring-offset` | Cerrado |
| F4 | **Grosor de borde** | **Descartado el 28 nov 2026.** | Los 5 `border-2` de la librería y las pantallas son trazos decorativos (giro del spinner, aro de un avatar, punto de la línea de tiempo), no un "borde enfatizado": un token no se justifica con esa evidencia. Se retoma si aparece un patrón de selección con borde grueso | — | No aplica |
| F5 | **Tipografía: peso, interletraje y roles** | **Hecho el 28 nov 2026 (A3), con la evidencia corregida.** Tokens `--fw-*` (peso) y `--ls-*` (interletraje) conectados al tema de Tailwind, así que `font-medium`, `font-semibold` y `tracking-wide` los leen sin tocar las clases; `ZcWeight` y `ZCWeight` en nativo; 185 tamaños sueltos y 241 clases de la escala de Tailwind llevados a la escala de Zonacards en 99 archivos web | **Corrección a este informe:** los 217 `text-[Npx]` eran 208, y **ninguno en la librería** (la librería ya usaba la escala; 159 estaban en el catálogo y 49 en Lotes y Aprobaciones). Lo que el informe no vio es que convivían **dos escalas**: 242 usos de `text-sm`, `text-xs`, `text-xl`… (12, 14, 16, 20, 24 px de Tailwind) junto a la de Zonacards (13, 14,5, 15, 17, 19, 22…), y que la sección "Tipografía" del catálogo mostraba una tercera (Display 32/40, Body 16/24). Ahora muestra la real. No se agregaron "roles" nuevos: la escala ya los nombra (`caption`, `body`, `title`…). Quedan fuera a propósito el código derivado de spartan (`helm`, 40 usos de la escala de Tailwind), 3 etiquetas de muestras de color (9, 10 y 10,5 px) y 3 demos del catálogo (32, 34 y 56 px). El interletraje nativo no se tokenizó (6 usos con valores propios) | `--fw-*`, `--ls-*` | Cerrado |
| F6 | **Puntos de quiebre y clases de ventana** | **Hecho el 28 nov 2026 (A4).** Tokens `--bp-sm|md|lg|xl` (640, 768, 1024 y 1280, los de Tailwind) más `--bp-phone` (600) y `--bp-wide` (900), generados como `ZcBreakpoint` y `ZCBreakpoint`; `core/breakpoints.ts` (`BREAKPOINT`, `minWidth`, `belowWidth`) como único lugar de los números en TypeScript, usado por `viewport.ts` y el sidebar; `scripts/check-breakpoints.mjs` en la CI web ata tokens, TypeScript y Tailwind y rechaza un ancho suelto en un `matchMedia` | Los 150 usos de `md:`, `lg:` y `xl:` ya coincidían con Tailwind; lo que faltaba era un lugar único para los números de TypeScript (había 5 sueltos). **Hallazgo nuevo:** el nativo decide "tablet" con 600, 640 y 900 dp y la web con 768 y 1024 px. No se cambió en silencio (cambiaría el diseño en tabletas pequeñas y plegables): quedó **nombrado** (`phone`, `wide`) para que la diferencia sea explícita y se pueda decidir. `e2e/states.spec.ts` comprueba que el diseño cambia justo en 768 px | `--bp-*` | Cerrado, con una decisión pendiente (unificar o no 600 y 900 con 768 y 1024) |
| F7 | **Tamaños de ícono** | **Hecho el 28 nov 2026 (A4).** `--icon-sm|md|lg|xl` (16, 20, 24 y 32); en nativo `ZcSize.iconSm…iconXl` y `ZCSize.iconSm…iconXl`, adoptados en 70 usos de Kotlin y 71 de Swift | En la web `zc-icon` ya restringía el tamaño a 16, 20, 24 y 32 (no era un problema); en nativo los íconos eran números sueltos. Quedan 3 tamaños fuera de escala en nativo (12, 18 y 22 dp) a propósito | `--icon-*` | Cerrado |
| F8 | **Elevación por rol** | **Hecho en parte el 28 nov 2026 (A4), con la evidencia corregida.** Halo de foco con token (`--focus-halo`, `--focus-halo-danger`, 16 usos) y la elevación de spartan (`shadow-md` y `shadow-lg`, 5 usos) llevada a la del sistema (`shadow-2`) | **Corrección a este informe:** no había "35 `shadow-[…]` sin nombre por uso". Los roles ya eran consistentes (`shadow-1` para tarjetas y superficies, `shadow-2` para lo flotante) y las `shadow-[…]` eran sobre todo el halo de foco de los campos repetido 13 veces y líneas de 1 px. No se crearon tokens de elevación por rol (`card`, `popover`, `modal`): con solo dos niveles, un alias no aporta | `--focus-halo*` | Cerrado (sin tokens por rol, a propósito) |
| F9 | **Densidad global** | Solo alto de fila de tabla (`--table-row`, `--table-row-compact`) | La densidad se decide por componente (`density` en la tabla). | `--density` (cómoda o compacta) que afecte alto de fila, espacio interno y targets de barras densas | Baja |
| F10 | **Medida de lectura y proporciones** | `max-w-prose` de Tailwind; proporciones sueltas | Sin evidencia de problema hoy. | `--measure` (65 caracteres) y `--ratio-media` | Baja |

Dos aclaraciones para no sobredimensionar: (1) no hace falta un token por cada valor; la prioridad F1 a F3 y F5 es porque hoy hay **inconsistencia comprobable** (dos opacidades distintas, 217 tamaños fuera de escala) y porque son los que más importan para accesibilidad; (2) los puntos F6 a F10 sirven sobre todo para que las tres plataformas decidan igual, no para cambiar lo que se ve.

### Plan de lo que falta

**Fase A · fundamentos, ronda 2 (la ronda 1 fue el espaciado).** Cada token se define una vez en `tokens.css`, llega a Android e iOS con `npm run native`, se adopta en la librería con los mismos valores de hoy, y entra a las skills, `CLAUDE.md`, el catálogo y una prueba.

| Paso | Contenido | Cierra | Esfuerzo |
|---|---|---|---|
| A1 | F1 + F3 + F4: opacidad deshabilitada única, anillo de foco y grosor de borde; unificar los 35 usos de `opacity-45/50` | F1, F3, F4 | **Hecho el 28 nov 2026** con alcance reducido: F1 completo (web, Android e iOS), F3 en parte (tokens y regla global; queda decidir el halo de los controles de spartan) y F4 descartado. Prueba: `e2e/states.spec.ts`. |
| A2 | F2: capas de estado; reemplazar las 7 mezclas de hover y alinear el pulsado nativo | F2 | **Hecho el 28 nov 2026** con el alcance real (ver F2): 3 roles de color con nombre, un único estado pulsado en las tres plataformas, una receta de hover sobre barras de color y 48 usos migrados en 35 archivos. Prueba: `e2e/states.spec.ts`. |
| A3 | F5 + DF-02: roles tipográficos y pesos; decidir qué hacer con los `text-[Npx]` (sumar los tamaños que faltan, 13, 14.5, 15 y 17, o llevarlos a la escala) y migrar las pantallas | F5, DF-02 | **Hecho el 28 nov 2026**: no hizo falta sumar tamaños (13, 14,5, 15 y 17 ya estaban en la escala) y las pantallas, el catálogo y las clases de Tailwind se llevaron a la escala existente; 33 archivos Kotlin y 32 Swift usan `ZcWeight`/`ZCWeight`. Pendiente de A6: una comprobación de CI que impida volver a los tamaños sueltos. |
| A4 | F6 + F7 + F8: puntos de quiebre, tamaños de ícono y elevación por rol | F6, F7, F8 | **Hecho el 28 nov 2026** con el alcance real (ver cada fila): tokens de quiebre e íconos con adopción nativa, un solo lugar para los números de TypeScript con chequeo en la CI, halo de foco con token y spartan alineado a la elevación del sistema. Pruebas: `e2e/states.spec.ts`, `TokenValuesTest` (Android) y `TokenValuesTests` (iOS). |
| A5 | Adoptar el espaciado semántico en el resto de componentes y pantallas (hoy solo en layout, plantillas y tarjetas) | Espaciado | **Hecho el 28 nov 2026** con un criterio explícito: los tokens son para las relaciones de la tabla de reglas y la escala suelta (`gap-2`, `gap-3`, más de 250 usos) sigue válida para el micro-diseño interno de un componente. Migrados: 7 componentes y 2 pantallas de detalle con forma de tarjeta (`rounded-card`, `p-(--space-card-inset)`, gap con token; en la marca base `rounded-card` equivale a `rounded-md`, así que no cambia nada y con otras marcas se refleja su forma), los bloques de las plantillas de página y de las páginas de detalle (`--space-page-block`, 16 px en móvil y 24 desde 768) y 14 casos de campos de formulario (`--space-field-x` y `--space-field`). Verificado con la auditoría de layout en 6 anchos, la matriz por marca y modo, foco, hojas y las pruebas de Lotes y organismos (196 e2e). Quedan fuera a propósito: el espaciado de autenticación (24, 12 y 8 px, que la tabla trata aparte), las listas de datos (`dl`) y las tarjetas más holgadas (`p-5 md:p-6`) |
| A6 | Una comprobación de CI que falle ante valores fuera de token: colores fijos, `opacity-NN`, `text-[Npx]`, `gap-N` para relaciones que tienen token | Evita la deriva | **Hecho el 28 nov 2026**: `scripts/check-token-usage.mjs` con 22 reglas (web, Android e iOS) corre en la CI de las tres plataformas y dice archivo, línea y qué usar. Tiene un modo `--self-test` con 95 ejemplos (lo que debe y no debe detectar) para que una regla que pierda un escape no deje de detectar en silencio, y una lista de excepciones documentadas (`token-usage-allow.json`, 13) que también falla si una excepción ya no se usa. Al medir por primera vez apareció deriva real que las acciones anteriores habían dejado: 12 umbrales de ancho sueltos en Android (768, 1024 y 1280 dp), 34 tarjetas con `rounded-md`, 5 interlineados en píxeles, 4 interletrajes y opacidades de deshabilitado de 0,55 y 0,6 en web, Android e iOS. No se incluyó `gap-N` (la escala suelta es válida para el micro-diseño de un componente, ver A5) ni los radios fijos pequeños propios de un componente |

**Fase B · deriva y marcas.** Acción 2 completa (Lotes y Aprobaciones a `<zc-card>`, DF-02 ya en A3), TH-04 (forma por marca en la librería, con la comprobación de A6), TH-03 (calcular el borde de campo de Enjoy y sumarlo a `ContrastTest`) y TH-05 (decisión). Esfuerzo: 2 a 3 días más la decisión.

**Fase C · fuente de verdad y documentación.** Generar `components.md` desde el código (cierra DC-03 y su deriva), manifiesto JSON de componentes y `$description` en tokens (TA-04), CI de `tokens/` y rutas de los workflows (TA-02, DC-04), demos de `captcha` y `mfa-setup`, rampas como primitivas (TA-01) y unificar nombres de movimiento y sombra (NA-01). Esfuerzo: 4 a 7 días.

**Fase D · lo que multiplica a Claude Code.** (1) Un validador `zc-check` (lo de A6 ampliado: imports por punto de entrada, `title`, `window.confirm`, `<select>` nativo, textos sin i18n) con un hook que corra al terminar de editar; (2) recetas de pantalla (listado, detalle, formulario, flujo de varios pasos, dashboard) con un ejemplo real compuesto con `zc-*`; (3) captura automática de la pantalla en 375 y 1280 px para que el agente se corrija viéndola; (4) después, un servidor MCP que empaquete esas tres cosas. Esfuerzo: 5 a 8 días; el MCP, solo si se publica, con tu confirmación.

**Estado de la fase D (hecha el 28 nov 2026, en local):**

| # | Pieza | Qué es y cómo se comprueba |
|---|---|---|
| D1 | Validador `zc-check` y hook | `scripts/zc-check.mjs`: 13 reglas (import por barril o ruta relativa, `<select>`, `title`, `window.confirm`, `hlm-*` en pantallas, `@ng-icons`, emojis, `*ngIf/*ngFor`, `constructor` con DI, `OnPush`, `grid` sin `minmax`, texto sin i18n) con `--self-test` de 47 ejemplos, `--discover`, `--json` y lista de excepciones con motivo (`zc-check-allow.json`, 2). Hallazgos reales al correrlo por primera vez: las páginas 403, 404 e inicio tenían texto fijo (pasaron a `paginas.*` en i18n es/en) y 4 `grid` del catálogo sin `minmax`. Hook de Claude Code en `.claude/settings.json` (PostToolUse sobre `Edit\|Write\|MultiEdit`): corre sobre el `.ts` o `.html` editado y, si hay infracciones, sale con 2 y las devuelve al agente. CI web: `--self-test` y revisión completa. |
| D2 | Recetas de pantalla | `references/recipes.md`: listado, ficha, formulario, flujo de varios pasos y dashboard, con el archivo real de donde sale cada una. `scripts/check-recipes.mjs` (CI web, con autotest) comprueba cada `<zc-*>` y cada atributo contra `manifest.json`, pasa las reglas de `zc-check` y verifica que los archivos citados existen. Para que fuera posible, el manifiesto y `api.md` ahora incluyen los **slots** de proyección (`ng-content select`), que antes no figuraban en ningún lado. |
| D3 | Captura automática | `npm run capture -- /ruta` (`scripts/capture.mjs`): PNG a 375 y 1280 px (configurable, tema y marca) más informe de desplazamiento horizontal, elementos fuera de su contenedor o solapados (mismo criterio que la auditoría e2e), errores de consola, peticiones fallidas y axe. Espera a que termine la carga antes de medir. |
| D4 | Servidor MCP | `scripts/mcp/zc-mcp.mjs`, sin dependencias (JSON-RPC por stdio): `zc_search_components`, `zc_get_component`, `zc_list_recipes`, `zc_get_recipe`, `zc_check` y `zc_capture`. Con `--self-test` (CI web). **Solo local: no se publica ni se registra por nadie.** Para usarlo: `claude mcp add zonacards -- node scripts/mcp/zc-mcp.mjs`. Publicarlo como paquete, o llevarlo a otro repositorio, es decisión tuya. |

**Fase E · dependen de decisiones tuyas.** Plantillas y hojas de iOS (CA-03), Rating en Android e iOS (en curso), Agenda (solo si se agenda en pantalla), publicación y adopción medible (acción 14), mudanza a Plaza Points (lista de arriba) y Flutter (solo si un equipo lo adopta; empezaría por tokens y dominio).

**Orden recomendado:** A1 a A3 (lo que hoy es inconsistente y afecta accesibilidad), después A6 y D1 (para que no vuelva a derivar), y recién entonces A4, A5, B y C. Las fases D2 a D4 rinden más cuando A1 a A3 y A5 ya están hechas, porque las recetas copian los tokens.
