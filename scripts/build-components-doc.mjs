// Genera projects/zonacards-ui/skills/zonacards-ui/references/components.md: por punto de entrada, para qué sirve y cuándo no usarlo
// (texto de scripts/components-guidance.json, escrito por una persona) más sus selectores y clases exportadas (salen del código).
// Falla si un punto de entrada con componentes no tiene guía: así el catálogo no se desactualiza al agregar uno.
// Uso: node scripts/build-components-doc.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('projects/zonacards-ui');
const OUT = path.join(ROOT, 'skills/zonacards-ui/references/components.md');
const GUIDE = JSON.parse(fs.readFileSync('scripts/components-guidance.json', 'utf8'));
const SKIP = new Set(['helm', 'src', 'styles', 'i18n', 'assets', 'skills', 'node_modules']);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

const entries = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter(e => e.isDirectory() && !SKIP.has(e.name) && fs.existsSync(path.join(ROOT, e.name, 'index.ts')))
  .map(e => e.name).sort();

const missing = [];
let md = `# Catálogo de componentes @zonacards/ui

Generado desde el código del paquete (\`node scripts/build-components-doc.mjs\`): los selectores y las clases salen de los decoradores; el "para qué" y el "no para" salen de \`scripts/components-guidance.json\`. Importa siempre desde la subruta indicada. Para inputs y outputs exactos, mira \`references/api.md\`.

\`@zonacards/ui/helm\` (primitivas de spartan) es interno: no lo uses en pantallas.

`;
for (const entry of entries) {
  const files = walk(path.join(ROOT, entry)).filter(f => f.endsWith('.ts') && !/\.spec\.ts$|index\.ts$|generated/.test(f)).sort();
  const sels = [], classes = [];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/@(Component|Directive)\(\{([^]*?)\}\)\s*export class (\w+)/g)) {
      const sel = m[2].match(/selector:\s*'([^']+)'/)?.[1];
      if (!sel) continue;
      sels.push(...sel.split(',').map(s => s.trim()));
      classes.push(m[3]);
    }
  }
  const g = GUIDE[entry];
  if (!g) { if (sels.length) missing.push(entry); continue; }
  md += `### \`@zonacards/ui/${entry}\`\n\n- **Para:** ${g.para}\n` + (g.noPara ? `- **No para:** ${g.noPara}\n` : '')
    + (sels.length ? `- **Selectores:** ${sels.map(s => '`' + s + '`').join(', ')}\n- **Exporta:** ${classes.map(c => '`' + c + '`').join(', ')}\n` : '') + '\n';
}
const stale = Object.keys(GUIDE).filter(k => !entries.includes(k));
if (missing.length || stale.length) {
  if (missing.length) console.error(`Sin guía en scripts/components-guidance.json: ${missing.join(', ')} (agrega "para" y, si aplica, "noPara").`);
  if (stale.length) console.error(`Guía de entradas que ya no existen: ${stale.join(', ')}.`);
  process.exit(1);
}
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
  if (cur !== md) { console.error('components.md está desactualizado: corre node scripts/build-components-doc.mjs'); process.exit(1); }
  console.log('components.md al día');
} else {
  fs.writeFileSync(OUT, md);
  console.log(`components.md: ${entries.length} entradas`);
}
