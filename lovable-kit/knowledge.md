# Reglas del sistema de diseño Zonacards (para el Knowledge de Lovable)

Este proyecto usa el sistema de diseño **Zonacards**. La marca activa se elige con `data-brand` en `<html>` (`enjoy`, `giftealo` o `motiva`) y el modo oscuro con la clase `dark` en `<html>`. Las pantallas nunca preguntan por la marca: cambian solo los tokens. Los valores salen de `src/zonacards.css`.

## Cómo estilar
1. **Solo tokens.** Prohibido: colores hex o de la paleta de Tailwind (`bg-blue-500`, `text-gray-600`), `text-sm/lg/xl`, `shadow-md/lg`, `opacity-50` para deshabilitar, un `rounded-xl` suelto.
2. **Color** con nombres semánticos: `bg-background`, `bg-card`, `bg-surface-2`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary text-primary-foreground`, `bg-brand-accent text-on-brand-accent` (cintas y destacados). Para estados: `text-success|warning|danger|info` con `bg-success-bg` y `border-success-bd` (igual para los demás).
3. **Tipografía** con la escala del sistema: `text-caption` (ayudas y metadatos), `text-body-sm` (tablas), `text-body` (texto base), `text-title-sm` / `text-title` (bloques y modales), `text-heading` (páginas), `text-display-*` (cifras). Peso con `font-medium` o `font-semibold`. La fuente ya es la de la marca (`font-sans`): no importes otra.
4. **Forma por marca:** tarjetas y paneles `rounded-card`; campos y selects `rounded-control`; modales, drawers y hojas `rounded-sheet`; **botones `rounded-button` (píldora)**. Alto de campos `h-field`; objetivos táctiles `min-h-target`. Si un componente shadcn trae `rounded-md` o `h-10`, ajústalo a estas clases.
5. **Espacios** en múltiplos de 4. Entre bloques de una página `gap-4` (`gap-6` desde `md`), entre campos `gap-4`, dentro de una tarjeta `p-4` (`p-5` desde `md`), entre secciones `gap-8` o `gap-12`.
6. **Móvil primero.** Listados en tarjetas en móvil y tabla desde `md`; filtros y selecciones en una hoja inferior (`Drawer`), nunca una hoja encima de otra. Sin desplazamiento horizontal desde 360 px.

## Qué debe tener cada pantalla
- Los cuatro estados: **cargando** (esqueleto), **vacío** (con la acción para crear), **sin resultados** (con "Limpiar filtros") y **error** (mensaje claro y botón "Reintentar").
- **Estado = ícono + texto**, nunca solo color (un `Badge` con ícono y palabra).
- Acciones con estado de carga (botón deshabilitado con indicador) y resultado visible (aviso con `sonner`).
- Campos con etiqueta visible, ayuda y mensaje de error junto al campo. El placeholder es solo un ejemplo de formato, nunca la instrucción.
- Foco visible, todo operable con teclado, `aria-label` en botones de solo ícono, contraste suficiente, respeto de `prefers-reduced-motion`.
- Acciones de riesgo (eliminar, anular, canjear): confirmación con el resumen de lo que ocurrirá.

## Contenido y formato
- Textos de interfaz en **español** (Perú), tono cercano y directo; verbo en el botón ("Guardar cambios", no "OK"). Sin emojis en la interfaz.
- Montos con `Intl.NumberFormat("es-PE", { style: "currency", currency })`: soles `S/ 1,250.00`, dólares `US$ 1,250.00`; los puntos van sin decimales. Fechas `15 mar 2026`, hora de 24 h. Teléfonos `+51 987 654 321`.
- Íconos: `lucide-react`, tamaño 16 o 20. Imágenes con proporción fija y `alt`.

## Marcas (ya configuradas en los tokens; solo se elige una)
- **zonacards (base):** sin `data-brand`. Figtree, primario negro (blanco en oscuro), secundario azul marino, acento ámbar `#f8ae23`.
- **enjoy:** Outfit, acento ámbar `#f8ae23`, formas muy redondeadas (tarjetas de 28 px, campos de 56 px), campos rellenos.
- **giftealo:** Lato, primario azul `#0077a8`, acento celeste `#009ede`, fondo azulado muy claro.
- **motiva:** Geist, primario casi negro, secundario verde petróleo, acento turquesa `#14b8a6`.

## Cómo trabajar
Antes de crear un componente, mira si shadcn/ui ya lo trae y úsalo con estos tokens. No dupliques colores ni radios dentro de un componente: si falta un valor, se agrega como token en `zonacards.css`, no suelto en la pantalla. Al terminar una pantalla, revísala en claro y oscuro, en 375 px y en 1280 px.
