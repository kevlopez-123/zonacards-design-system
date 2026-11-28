// Comprueba que la paleta que muestra el catálogo (fundamentos.page.ts, PAL) use los mismos valores que las rampas de tokens.css
// (--navy-*, --sky-*, --amber-*, --green-*, --red-*, --blue-*, --purple-*, --teal-*, --neutral-*): una sola fuente para cada color.
// Uso: node scripts/check-palette.mjs
import fs from 'node:fs';

const css = fs.readFileSync('projects/zonacards-tokens/styles/tokens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const ts = fs.readFileSync('src/app/features/catalogo/fundamentos.page.ts', 'utf8');
const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const HUES = [['Navy', 'navy'], ['Celeste', 'sky'], ['Ámbar', 'amber'], ['Neutro', 'neutral'], ['Verde', 'green'], ['Rojo', 'red'], ['Azul', 'blue'], ['Violeta', 'purple'], ['Turquesa', 'teal']];

const token = (hue, step) => css.match(new RegExp(`--${hue}-${step}:\\s*(#[0-9a-fA-F]{6})`))?.[1]?.toLowerCase();
const block = ts.match(/const PAL[^=]*=\s*\[([\s\S]*?)\n\];/)?.[1];
if (!block) { console.error('No encontré PAL en fundamentos.page.ts'); process.exit(1); }

const errors = [];
for (const m of block.matchAll(/\['([^']+)',\s*\[([^\]]+)\]\]/g)) {
  const hue = HUES.find(([label]) => m[1].startsWith(label))?.[1];
  if (!hue) { errors.push(`la paleta "${m[1]}" no corresponde a ninguna rampa de tokens.css (agrégala a HUES en scripts/check-palette.mjs)`); continue; }
  const hexes = [...m[2].matchAll(/'(#[0-9a-fA-F]{6})'/g)].map(x => x[1].toLowerCase());
  if (hexes.length !== STEPS.length) errors.push(`"${m[1]}": ${hexes.length} pasos en el catálogo y ${STEPS.length} en la rampa`);
  STEPS.forEach((s, i) => { const t = token(hue, s); if (!t) errors.push(`falta --${hue}-${s} en tokens.css`); else if (t !== hexes[i]) errors.push(`"${m[1]}" ${s}: el catálogo muestra ${hexes[i]} y --${hue}-${s} vale ${t}`); });
}
if (errors.length) { console.error(errors.join('\n')); console.error('Corrige fundamentos.page.ts o tokens.css para que muestren el mismo color.'); process.exit(1); }
console.log(`paleta: el catálogo y tokens.css coinciden (${HUES.length} rampas de ${STEPS.length} pasos)`);
