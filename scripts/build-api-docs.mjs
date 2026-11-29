// Genera projects/zonacards-ui/skills/zonacards-ui/references/api.md: por punto de entrada, cada componente o directiva con su
// selector, inputs (tipo, valor por defecto, obligatorio, comentario), models, outputs y métodos públicos documentados.
// Lo leen los asistentes de código para usar la API exacta sin abrir los .d.ts. Uso: node scripts/build-api-docs.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('projects/zonacards-ui');
const OUT = path.join(ROOT, 'skills/zonacards-ui/references/api.md');
const SKIP = new Set(['helm', 'src', 'styles', 'i18n', 'assets', 'skills', 'node_modules']);
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

/** Comentario JSDoc inmediatamente anterior a la línea i (una o varias líneas), en una sola línea. */
function docBefore(lines, i) {
  let j = i - 1;
  while (j >= 0 && lines[j].trim() === '') j--;
  if (j < 0 || !lines[j].trim().endsWith('*/')) return '';
  const end = j;
  while (j >= 0 && !lines[j].includes('/**')) j--;
  return lines.slice(j, end + 1).join(' ').replace(/\/\*\*|\*\/|^\s*\*|\s\*\s/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Argumentos de input(...)/model(...) con paréntesis balanceados. */
function callArgs(src, start) {
  let depth = 0, k = start;
  for (; k < src.length; k++) {
    const c = src[k];
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') { if (depth === 0) break; depth--; }
  }
  return src.slice(start, k).trim();
}

/**
 * Tokens de diseño que usa el código de un componente, por familia, según lo que escribe en sus clases: color (bg-surface, text-muted…), forma
 * (rounded-card…), espacio (--space-*), tipografía (text-caption, font-medium…), sombra, estados (--opacity-disabled, --state-*…), tamaño
 * (h-target…) y movimiento (--dur-*, ease-standard). Es lo que el código dice, no una lista escrita a mano.
 */
const TOKEN_FAMILIES = [
  ['Color', /(?<![\w-])(?:bg|text|border|ring|fill|stroke|outline|from|to|via|divide|decoration|accent|caret)-(?:bg|fg|surface(?:-[23])?|muted|subtle|border(?:-strong)?|primary|on-primary|secondary|on-secondary|focus|(?:success|warning|danger|info|accent|neutral)(?:-(?:bg|bd))?|field-bg|field-bd|thumb|overlay)(?![\w-])/g],
  ['Forma', /(?<![\w-])rounded(?:-[tblr]{1,2})?-(?:card|control|sheet|button|ms|xs|sm|md|lg|full)(?![\w-])/g],
  ['Espacio', /--(?:space|margin|content)-[a-z-]+/g],
  ['Tipografía', /(?<![\w-])(?:text-(?:2xs|tiny|caption|body-sm|body|title-sm|title|heading|display-sm|display|display-lg)|font-(?:light|normal|medium|semibold|bold)|tracking-(?:snug|tight|wide|wider|widest))(?![\w-])/g],
  ['Sombra', /(?<![\w-])shadow-(?:1|2|xs|hairline)(?![\w-])/g],
  ['Estados', /--(?:opacity-disabled|scale-pressed|state-(?:hover|active|selected)-bg|focus-ring-width|focus-ring-offset|focus-halo(?:-danger)?)/g],
  ['Tamaño', /(?<![\w-])(?:h|min-h|size|w)-(?:target(?:-sm)?|field|icon-btn)(?![\w-])/g],
  ['Proporción', /--aspect-[a-z]+/g],
  ['Movimiento', /--dur(?:-[a-z]+)?(?![\w-])|(?<![\w-])ease-(?:standard|enter|exit)(?![\w-])/g],
];
function tokensIn(src) {
  const out = {};
  for (const [family, re] of TOKEN_FAMILIES) {
    const found = [...new Set([...src.matchAll(re)].map(m => m[0]))].sort();
    if (found.length) out[family] = found;
  }
  return out;
}

function parseClass(src, cls) {
  const lines = src.split('\n');
  const members = [];
  const re = /^\s+readonly (\w+) = (input|model|output)(\.required)?(<([^]*?)>)?\(/;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (!m) continue;
    const [, name, kind, req, , type] = m;
    const idx = src.indexOf(lines[i]) + lines[i].indexOf('(', lines[i].indexOf(kind)) + 1;
    const args = kind === 'output' ? '' : callArgs(src, idx);
    const def = req ? '' : args.split(/,\s*\{\s*(alias|transform)/)[0].trim();
    members.push({ kind, name, type: (type ?? '').replace(/\s+/g, ' ').trim(), required: !!req, def, doc: docBefore(lines, i) });
  }
  // Métodos públicos con comentario (la API imperativa: open(), reset(), validate()...).
  const methods = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s{2}(?!private|protected|readonly|constructor|ng[A-Z]|on[A-Z]|static)(async\s+)?(\w+)\(([^)]*)\)(:\s*[^{]+)?\s*\{/);
    if (!m) continue;
    const doc = docBefore(lines, i);
    if (doc) methods.push({ name: m[2], params: m[3].trim(), doc });
  }
  return { cls, members, methods };
}

const entries = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter(e => e.isDirectory() && !SKIP.has(e.name) && fs.existsSync(path.join(ROOT, e.name, 'index.ts')))
  .map(e => e.name).sort();

// Ejemplos reales: el primer uso de cada selector en las demostraciones del catálogo (código que compila y se prueba en e2e).
const CATALOG = path.resolve('src/app/features/catalogo');
const catalogSrc = fs.existsSync(CATALOG)
  ? walk(CATALOG).filter(f => /\.(html|ts)$/.test(f) && !f.endsWith('.spec.ts')).map(f => fs.readFileSync(f, 'utf8')).join('\n')
  : '';
function exampleFor(selector) {
  const tag = selector.split(',')[0].trim();
  // Elemento (zc-x) o atributo en un elemento (button[zcButton] → <button zcButton …>).
  const m = tag.match(/^([a-z][\w-]*)(?:\[(\w+)\])?$/i);
  if (!m || !catalogSrc) return '';
  const re = m[2] ? new RegExp(`<${m[1]}\\b[^>]*\\b${m[2]}\\b`, 'i') : new RegExp(`<${m[1]}[\\s>/]`);
  const at = catalogSrc.search(re);
  if (at < 0) return '';
  // Hasta el cierre del elemento (si es corto) o de la etiqueta de apertura.
  const close = m[2] ? -1 : catalogSrc.indexOf(`</${m[1]}>`, at);
  const openEnd = catalogSrc.indexOf('>', at);
  let end = close > 0 && close - at < 500 ? close + m[1].length + 3 : openEnd + 1;
  const snippet = catalogSrc.slice(at, end).replace(/\n\s*/g, '\n  ').trim();
  return snippet.length > 600 ? '' : snippet;
}

let md = `# Referencia de API de @zonacards/ui

Generada desde el código (\`node scripts/build-api-docs.mjs\`). Para cada punto de entrada: componentes y directivas con su selector,
inputs (\`[x]\`), models (\`[(x)]\`, entrada y salida), outputs (\`(x)\`) y métodos públicos. "obligatorio" = input.required.
Importa siempre desde la subruta: \`import { X } from '@zonacards/ui/<entrada>'\`. Helpers sin UI (formatMoney, zcValidators…): sección \`core\`.

`;
let count = 0;
// Manifiesto legible por máquina (lo usan validadores y servidores MCP): el mismo análisis que api.md, en JSON, con la guía de uso.
const GUIDE = JSON.parse(fs.readFileSync('scripts/components-guidance.json', 'utf8'));
const manifest = {};
for (const entry of entries) {
  let files = walk(path.join(ROOT, entry)).filter(f => f.endsWith('.ts') && !/\.spec\.ts$|index\.ts$|generated/.test(f));
  // El dominio vive en @zonacards/tokens y se reexporta desde core: sus funciones se documentan aquí.
  if (entry === 'core') files = [...files, ...walk(path.resolve('projects/zonacards-tokens/src/domain')).filter(f => f.endsWith('.ts') && !/\.spec\.ts$|index\.ts$/.test(f))];
  const blocks = [];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    const re = /@(Component|Directive)\(\{([^]*?)\}\)\s*export class (\w+)/g;
    let m;
    while ((m = re.exec(src))) {
      const sel = m[2].match(/selector:\s*'([^']+)'/)?.[1];
      if (!sel) continue;
      const start = m.index + m[0].length;
      const next = src.indexOf('\n}\n', start);
      // Una directiva de cuerpo vacío en una línea (`export class X {}`) no tiene miembros: sin esto tomaba los de la clase siguiente.
      const emptyBody = /^\s*\{\s*\}/.test(src.slice(start));
      const body = emptyBody ? '' : src.slice(start, next < 0 ? undefined : next);
      const classDoc = docBefore(src.slice(0, m.index).split('\n'), src.slice(0, m.index).split('\n').length);
      const { members, methods } = parseClass(body, m[3]);
      // Huecos de proyección: <ng-content select="[zcCardAside]"> → quien arme la pantalla pone ese atributo en el hijo.
      const slots = [...new Set([...m[2].matchAll(/ng-content\s+select="([^"]+)"/g)].map(x => x[1]))];
      // Contenido por defecto (<ng-content />, sin select): lo que va entre las etiquetas del componente.
      const defaultSlot = /<ng-content\s*\/>|<ng-content>\s*<\/ng-content>/.test(m[2]);
      // Los huecos en el orden en que aparecen en la plantilla ('*' es el contenido por defecto): con eso se dibuja la anatomía del componente.
      const parts = [...new Set([...m[2].matchAll(/<ng-content(?:\s+select="([^"]+)")?\s*\/?>/g)].map(x => x[1] ?? '*'))];
      blocks.push({ slots, defaultSlot, parts, tokens: tokensIn(src), kind: m[1], sel, cls: m[3], doc: classDoc.split(/ - | · /).slice(0, 2).join(' · ').slice(0, 400), members, methods });
      count++;
    }
  }
  // core y entradas sin componentes: funciones y tipos exportados.
  const fns = [];
  if (!blocks.length || entry === 'core') {
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8'); const lines = src.split('\n');
      lines.forEach((l, i) => {
        const fm = l.match(/^export (?:async )?function (\w+)\(([^)]*)\)(?::\s*([^{]+))?/) ?? l.match(/^export const (\w+) = (?:\(([^)]*)\)(?::\s*([^=]+))? =>)/);
        if (fm) fns.push({ name: fm[1], sig: `(${(fm[2] ?? '').trim()})${fm[3] ? ': ' + fm[3].trim() : ''}`, doc: docBefore(lines, i).slice(0, 220) });
      });
    }
  }
  if (!blocks.length && !fns.length) continue;
  manifest[entry] = {
    import: `@zonacards/ui/${entry}`,
    use: GUIDE[entry]?.para ?? '',
    ...(GUIDE[entry]?.noPara ? { notFor: GUIDE[entry].noPara } : {}),
    components: blocks.map(b => ({
      selector: b.sel, class: b.cls, kind: b.kind.toLowerCase(),
      inputs: b.members.filter(x => x.kind === 'input').map(x => ({ name: x.name, type: x.type, required: x.required, default: x.required ? undefined : x.def || undefined, doc: x.doc || undefined })),
      models: b.members.filter(x => x.kind === 'model').map(x => ({ name: x.name, type: x.type, doc: x.doc || undefined })),
      outputs: b.members.filter(x => x.kind === 'output').map(x => ({ name: x.name, type: x.type, doc: x.doc || undefined })),
      methods: b.methods.map(x => ({ name: x.name, params: x.params, doc: x.doc })),
      ...(b.slots.length ? { slots: b.slots } : {}),
      ...(b.defaultSlot ? { defaultSlot: true } : {}),
      ...(b.parts.length ? { parts: b.parts } : {}),
      ...(Object.keys(b.tokens).length ? { tokens: b.tokens } : {}),
    })),
    ...(fns.length ? { functions: fns.map(x => ({ name: x.name, signature: x.sig.replace(/\s+/g, ' '), doc: x.doc || undefined })) } : {}),
  };
  md +=`## \`@zonacards/ui/${entry}\`\n\n` + (entry === 'core' ? 'Incluye las reglas de dominio de `@zonacards/tokens/domain` (reexportadas): montos, fechas, teléfonos, claves, estados, color, exportación e importación.\n\n' : '');
  for (const b of blocks) {
    md += `### \`${b.sel}\` · ${b.cls}\n\n`;
    if (b.doc) md += `${b.doc}\n\n`;
    if (b.members.length) {
      md += `| Nombre | Tipo | Defecto | Descripción |\n| --- | --- | --- | --- |\n`;
      for (const x of b.members) {
        const label = x.kind === 'output' ? `(${x.name})` : x.kind === 'model' ? `[(${x.name})]` : `[${x.name}]`;
        const def = x.required ? '**obligatorio**' : (x.def ? '`' + x.def.replace(/\|/g, '\\|').slice(0, 60) + '`' : '');
        md += `| \`${label}\` | ${x.type ? '`' + x.type.replace(/\|/g, '\\|').slice(0, 90) + '`' : ''} | ${def} | ${x.doc.replace(/\|/g, '\\|').slice(0, 200)} |\n`;
      }
      md += '\n';
    }
    const ex = exampleFor(b.sel);
    if (ex) md += '```html\n' + ex + '\n```\n\n';
    if (b.slots.length) md += 'Slots (atributo en el hijo): ' + b.slots.map(s => `\`${s}\``).join(' · ') + '\n\n';
    if (b.methods.length) md += 'Métodos: ' + b.methods.map(x => `\`${x.name}(${x.params})\` ${x.doc.slice(0, 140)}`).join(' · ') + '\n\n';
  }
  if (fns.length) {
    md += `Funciones: \n\n` + fns.map(x => `- \`${x.name}${x.sig.replace(/\s+/g, ' ')}\`${x.doc ? ' · ' + x.doc : ''}`).join('\n') + '\n\n';
  }
}
fs.writeFileSync(OUT, md);
fs.writeFileSync(path.join(path.dirname(OUT), 'manifest.json'), JSON.stringify({ package: '@zonacards/ui', generatedBy: 'node scripts/build-api-docs.mjs', entries: manifest }, null, 1) + '\n');
console.log(`api.md: ${entries.length} entradas, ${count} componentes y directivas, ${(md.length / 1024).toFixed(0)} KB`);
