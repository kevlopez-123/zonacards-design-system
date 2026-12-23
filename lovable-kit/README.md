# Kit de Lovable para Zonacards

Hace que los prototipos de Lovable (React + Tailwind + shadcn/ui) salgan con los tokens de Zonacards: color, tipografía, formas por marca y modo oscuro. Los componentes complejos del sistema siguen siendo de Angular; esto es para prototipar.

## Qué hay aquí

| Archivo | Para qué |
| --- | --- |
| `zonacards.css` | Los tokens (`tokens.css`) más el puente a los nombres de shadcn. **Generado**: no lo edites. |
| `theme.bridge.v4.css` | Fuente del puente (Tailwind v4). |
| `tailwind.config.v3.snippet.ts` | Lo mismo para un proyecto con Tailwind v3. |
| `knowledge.md` | Las reglas, para pegar en el Knowledge del proyecto de Lovable. |
| `starter-zonacards.md`, `starter-enjoy.md`, `starter-giftealo.md`, `starter-motiva.md` | Primer mensaje para un proyecto nuevo de cada marca. |

Regenerar `zonacards.css` después de cambiar los tokens:

```powershell
node scripts/build-lovable-kit.mjs
```

## Cómo usarlo en un proyecto nuevo de Lovable

1. Crea el proyecto. En **Project settings > Knowledge**, pega el contenido de `knowledge.md`.
2. Pega el contenido del `starter-<marca>.md` que corresponda como primer mensaje y sube `zonacards.css` con él (o pega su contenido en el chat). El mensaje le pide que lo guarde como `src/zonacards.css`, lo importe y fije la marca.
3. Ya puedes pedir pantallas. Revisa en claro y oscuro (clase `dark` en `<html>`).

Para cambiar de marca en un proyecto existente, pídele a Lovable que cambie `data-brand` en `index.html`.

## Límites que conviene saber

- No se ha probado todavía en un proyecto real de Lovable. Haz el primer prototipo y revisa: si algún componente shadcn conserva colores o radios por defecto, pídele a Lovable que lo ajuste a las clases del Knowledge.
- Lovable puede usar Tailwind v3 o v4. El starter le pide que lo compruebe y use el archivo que corresponde.
- `accent` y `secondary` de shadcn significan aquí "relleno suave" y "superficie neutra" (no el morado de estado ni el azul de marca del sistema Angular). El azul de marca es `brand-secondary`.
- Los botones del sistema son píldora (`rounded-button`); los de shadcn traen `rounded-md` y hay que pedir el ajuste.
- Los componentes `zc-*` no existen en React: Lovable los imita con shadcn. Si algún componente se usa mucho, el paso siguiente es un `@zonacards/react` pequeño.
