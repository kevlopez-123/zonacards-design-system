// Comprueba el mapa de protagonistas del sitio de docs (projects/zonacards-docs/src/app/seccion-foco.ts): cada sección del catálogo tiene su
// entrada, no sobra ninguna y cada nombre es un punto de entrada que existe en el manifiesto de componentes.
// Uso: node scripts/check-docs-foco.mjs
import fs from 'node:fs';

const idx = fs.readFileSync('src/app/features/catalogo/ds/catalog-index.ts', 'utf8');
const sections = [...idx.matchAll(/\bs\('([^']+)',/g)].map(m => m[1]);
const foco = fs.readFileSync('projects/zonacards-docs/src/app/seccion-foco.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const entries = Object.keys(JSON.parse(fs.readFileSync('projects/zonacards-ui/skills/zonacards-ui/references/manifest.json', 'utf8')).entries);

const map = {};
for (const m of foco.matchAll(/(?:'([\w-]+)'|\b([a-z]+)):\s*\[([^\]]*)\]/g)) map[m[1] ?? m[2]] = [...m[3].matchAll(/'([\w-]+)'/g)].map(x => x[1]);

const errors = [];
for (const s of sections) if (!(s in map)) errors.push(`la sección ${s} no tiene entrada en seccion-foco.ts`);
for (const k of Object.keys(map)) {
  if (!sections.includes(k)) errors.push(`seccion-foco.ts tiene ${k}, que no es una sección del catálogo`);
  for (const e of map[k]) if (!entries.includes(e)) errors.push(`${k}: «${e}» no es un punto de entrada del manifiesto`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`docs: ${sections.length} secciones con sus componentes protagonistas, todos presentes en el manifiesto`);
