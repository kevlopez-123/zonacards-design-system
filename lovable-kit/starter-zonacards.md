Este proyecto usa el sistema de diseño Zonacards con la marca **Zonacards** (la marca base). Antes de crear pantallas, haz esto:

1. Guarda el archivo adjunto `zonacards.css` como `src/zonacards.css` sin modificarlo.
2. Comprueba qué versión de Tailwind usa el proyecto. Si es v4 (index.css con `@import "tailwindcss"`), agrega `@import "./zonacards.css";` justo después y borra los bloques `:root` y `.dark` con variables HSL que generaste antes. Si es v3 (existe `tailwind.config.ts`), avísame y dime qué falta en vez de adaptarlo por tu cuenta.
3. En `index.html`, pon `<html lang="es">` (esta marca no lleva `data-brand`: son los valores base) y agrega en el `<head>`: `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@300..800&display=swap" rel="stylesheet">`.
4. Sigue siempre las reglas del Knowledge. No uses colores, tamaños ni radios sueltos.
5. Ajusta los componentes shadcn que ya existan en el proyecto: botones con `rounded-button`, campos con `h-field rounded-control`, tarjetas con `rounded-card`.

Cuando termines, dime qué archivos cambiaste. Después te pediré la primera pantalla.
