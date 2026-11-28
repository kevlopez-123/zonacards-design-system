// Comprueba las recetas de pantalla (references/recipes.md) contra el código: cada <zc-*> existe, cada atributo es un input, model u output
// de ese componente (o de una directiva del sistema), los bloques pasan las reglas de zc-check y los archivos citados existen.
// Así una receta no se queda describiendo una API que ya cambió. Uso: node scripts/check-recipes.mjs
import fs from 'node:fs';
import { checkText } from './zc-check.mjs';

import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

// --self-test: una receta falsa con errores conocidos tiene que fallar con cada uno de ellos, y una buena tiene que pasar.
if (process.argv.includes('--self-test')) {
  const run = body => {
    const f = path.join(os.tmpdir(), `zc-recipe-${process.pid}.md`);
    fs.writeFileSync(f, body);
    const r = spawnSync(process.execPath, [process.argv[1]], { env: { ...process.env, ZC_RECIPES: f, ZC_MIN_BLOCKS: '1' }, encoding: 'utf8' });
    fs.rmSync(f); return r;
  };
  const bad = run('```html\n<zc-kpi [bogus]="x" label="a" [value]="1" />\n<zc-no-existe />\n<select></select>\n<h1>Texto fijo de pantalla</h1>\n<div zcInventada></div>\n```\n`src/no/existe.ts`\n');
  const need = ['«bogus»', 'zc-no-existe', 'select-nativo', 'texto-sin-i18n', 'zcInventada', 'no existe'];
  const miss = need.filter(n => !(bad.stderr ?? '').includes(n));
  const good = run("```html\n<zc-kpi [label]=\"'a' | transloco\" [value]=\"1\" [(pressed)]=\"p\" (pressedChange)=\"x()\" />\n```\n");
  if (bad.status !== 1 || miss.length || good.status !== 0) { console.error(`check-recipes (autotest) falló: sin detectar ${miss.join(', ') || '—'}; buena=${good.status}\n${good.stderr}`); process.exit(1); }
  console.log(`check-recipes (autotest): detecta ${need.length} tipos de error y deja pasar una receta correcta`);
  process.exit(0);
}

const RECIPES = process.env.ZC_RECIPES ?? 'projects/zonacards-ui/skills/zonacards-ui/references/recipes.md';
const MANIFEST = 'projects/zonacards-ui/skills/zonacards-ui/references/manifest.json';
const md = fs.readFileSync(RECIPES, 'utf8').replace(/\r\n/g, '\n');
const entries = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).entries;

const components = [];
const directiveAttrs = new Set();
for (const e of Object.values(entries)) for (const c of e.components) {
  const sels = c.selector.split(',').map(s => s.trim());
  // Un model [(x)] también emite (xChange).
  components.push({ sels, names: new Set([...c.inputs, ...c.models, ...c.outputs].map(x => x.name).concat(c.models.map(x => x.name + 'Change'))) });
  for (const s of sels) for (const m of s.matchAll(/\[(\w+)\]/g)) directiveAttrs.add(m[1]);
  // Los huecos de proyección (ng-content select="[zcTableFooter]") también son atributos válidos en el hijo.
  for (const s of c.slots ?? []) for (const m of s.matchAll(/\[(\w+)\]/g)) directiveAttrs.add(m[1]);
}
// Atributos de HTML y de Angular que valen en cualquier elemento.
const COMMON = new Set(['class', 'id', 'style', 'role', 'tabindex', 'routerLink', 'formControl', 'formControlName', 'ngModel', 'type', 'name', 'novalidate', 'maxlength', 'autocomplete', 'inputmode', 'href', 'hidden', 'disabled', 'value', 'for', 'slot']);

const errors = [];
const blocks = [...md.matchAll(/```html\n([\s\S]*?)```/g)].map(m => m[1]);
const MIN = Number(process.env.ZC_MIN_BLOCKS ?? 5);
if (blocks.length < MIN) errors.push(`recipes.md trae ${blocks.length} bloques html y se esperan al menos ${MIN} (listado, ficha, formulario, flujo, dashboard)`);

/** Atributos de una etiqueta, sin los valores entre comillas. */
function attrsOf(tagBody) {
  const noValues = tagBody.replace(/="[^"]*"/g, '').replace(/='[^']*'/g, '');
  return [...noValues.matchAll(/\s([*#]?[[(]{0,2}[A-Za-z][\w.:-]*[\])]{0,2})(?=[\s/]|$)/g)].map(m => m[1]);
}
/** Etiquetas de apertura con su cuerpo, respetando comillas (un > dentro de un valor no cierra la etiqueta). */
function* tags(src) {
  for (let i = 0; i < src.length; i++) {
    if (src[i] !== '<' || !/[a-z]/i.test(src[i + 1] ?? '')) continue;
    let j = i + 1, q = '';
    for (; j < src.length; j++) { const c = src[j]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; }
    const raw = src.slice(i + 1, j);
    const name = raw.match(/^[\w-]+/)[0];
    yield { name, body: raw.slice(name.length), line: src.slice(0, i).split('\n').length };
    i = j;
  }
}

blocks.forEach((src, n) => {
  const at = (t, msg) => errors.push(`receta ${n + 1}, línea ${t.line}: ${msg}`);
  for (const t of tags(src)) {
    const attrs = attrsOf(t.body);
    const comp = t.name.startsWith('zc-') ? components.find(c => c.sels.includes(t.name)) : null;
    if (t.name.startsWith('zc-') && !comp) at(t, `<${t.name}> no existe en el manifiesto`);
    for (const raw of attrs) {
      if (raw.startsWith('#')) continue;
      const name = raw.replace(/^\*/, '').replace(/[[\]()]/g, '');
      if (name.includes('.') || name.startsWith('aria-') || name.startsWith('data-') || COMMON.has(name)) continue;
      if (/^zc[A-Z]/.test(name) && directiveAttrs.has(name)) continue;
      if (raw.startsWith('*')) continue;
      if (/^zc[A-Z]/.test(name)) { at(t, `el atributo ${name} no es una directiva del sistema`); continue; }
      if (comp && !comp.names.has(name)) at(t, `<${t.name}> no tiene el input, model u output «${name}»`);
    }
  }
  // Las mismas reglas que el resto del código (sin texto fijo, sin <select>, grid con minmax…), como si fuera una pantalla.
  for (const v of checkText('src/app/features/receta/x.html', src)) errors.push(`receta ${n + 1}, línea ${v.line} [${v.rule}] ${v.text}  → ${v.use}`);
});

// Archivos reales citados entre comillas invertidas.
for (const m of md.matchAll(/`((?:src|projects|e2e|scripts)\/[\w./@-]+\.\w+)`/g)) if (!fs.existsSync(m[1])) errors.push(`la receta cita ${m[1]}, que no existe`);

if (errors.length) { console.error(errors.join('\n')); console.error('\nCorrige references/recipes.md (o la API que cambió).'); process.exit(1); }
console.log(`recetas: ${blocks.length} bloques comprobados contra el manifiesto (${components.length} componentes y directivas) y zc-check`);
