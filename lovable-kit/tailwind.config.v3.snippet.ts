// Solo si el proyecto de Lovable usa Tailwind v3 (tiene tailwind.config.ts y un index.css con @tailwind base;).
// En Tailwind v4 usa zonacards.css y NO este archivo.
// 1. En tailwind.config.ts: darkMode: ["class"] y theme.extend = zonacardsExtend (reemplaza lo que generó Lovable).
// 2. En index.css: deja @tailwind base/components/utilities, borra los bloques :root y .dark de Lovable y agrega @import "./zonacards.css";
// 3. En zonacards.css borra del final el `@custom-variant` y el `@theme inline` (son de v4; el puente de v3 es este archivo).
// Cada color es var(--x) directo, sin hsl(): los tokens ya son colores completos.
export const zonacardsExtend = {
  fontFamily: { sans: ['var(--zc-font-sans)'] },
  colors: {
    background: 'var(--bg)',
    foreground: 'var(--text)',
    card: { DEFAULT: 'var(--surface)', foreground: 'var(--text)' },
    popover: { DEFAULT: 'var(--surface)', foreground: 'var(--text)' },
    primary: { DEFAULT: 'var(--primary)', foreground: 'var(--on-primary)' },
    secondary: { DEFAULT: 'var(--surface-2)', foreground: 'var(--text)' },
    muted: { DEFAULT: 'var(--surface-2)', foreground: 'var(--text-muted)' },
    accent: { DEFAULT: 'var(--state-hover-bg)', foreground: 'var(--text)' },
    destructive: { DEFAULT: 'var(--red-600)', foreground: '#ffffff' },
    border: 'var(--border)',
    input: 'var(--field-bd)',
    ring: 'var(--focus)',
    surface: { DEFAULT: 'var(--surface)', 2: 'var(--surface-2)', 3: 'var(--surface-3)' },
    fg: 'var(--text)',
    subtle: 'var(--text-subtle)',
    'brand-accent': { DEFAULT: 'var(--brand-accent)', foreground: 'var(--on-brand-accent)' },
    success: { DEFAULT: 'var(--success-fg)', bg: 'var(--success-bg)', bd: 'var(--success-bd)' },
    warning: { DEFAULT: 'var(--warning-fg)', bg: 'var(--warning-bg)', bd: 'var(--warning-bd)' },
    danger: { DEFAULT: 'var(--danger-fg)', bg: 'var(--danger-bg)', bd: 'var(--danger-bd)' },
    info: { DEFAULT: 'var(--info-fg)', bg: 'var(--info-bg)', bd: 'var(--info-bd)' },
  },
  borderRadius: {
    sm: 'var(--r-sm)',
    md: 'var(--shape-control)',
    lg: 'var(--shape-card)',
    xl: 'var(--shape-sheet)',
    control: 'var(--shape-control)',
    card: 'var(--shape-card)',
    sheet: 'var(--shape-sheet)',
    button: 'var(--shape-button)',
  },
  height: { field: 'var(--shape-field-h)', target: 'var(--target)' },
  minHeight: { field: 'var(--shape-field-h)', target: 'var(--target)' },
  fontSize: {
    '2xs': ['var(--fs-2xs)', 'var(--lh-2xs)'],
    tiny: ['var(--fs-tiny)', 'var(--lh-tiny)'],
    caption: ['var(--fs-caption)', 'var(--lh-caption)'],
    'body-sm': ['var(--fs-body-sm)', 'var(--lh-body-sm)'],
    body: ['var(--fs-body)', 'var(--lh-body)'],
    'title-sm': ['var(--fs-title-sm)', 'var(--lh-title-sm)'],
    title: ['var(--fs-title)', 'var(--lh-title)'],
    heading: ['var(--fs-heading)', 'var(--lh-heading)'],
    'display-sm': ['var(--fs-display-sm)', 'var(--lh-display-sm)'],
    display: ['var(--fs-display)', 'var(--lh-display)'],
    'display-lg': ['var(--fs-display-lg)', 'var(--lh-display-lg)'],
  },
  boxShadow: { xs: 'var(--shadow-xs)', 1: 'var(--shadow-1)', 2: 'var(--shadow-2)' },
};
