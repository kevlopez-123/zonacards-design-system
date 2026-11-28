// zc-check · validador de las reglas del sistema de diseño que se pueden comprobar leyendo el código (ampliación de check-token-usage.mjs,
// que cubre valores sueltos donde hay token). Dice qué regla se rompe, dónde y qué usar en su lugar.
//   node scripts/zc-check.mjs                  revisa todo (src/app y projects/zonacards-ui)
//   node scripts/zc-check.mjs a.ts b.html      revisa solo esos archivos
//   node scripts/zc-check.mjs --hook           hook de Claude Code (PostToolUse): lee el JSON de stdin y revisa el archivo editado;
//                                              si hay infracciones sale con código 2 y las escribe en stderr para que el agente se corrija
//   node scripts/zc-check.mjs --self-test      comprueba que cada regla detecte lo malo y deje pasar lo bueno
//   node scripts/zc-check.mjs --discover       cuenta las infracciones por regla sin fallar (para afinar una regla nueva)
//   node scripts/zc-check.mjs --json           salida estructurada (la usa el servidor MCP)
// Una excepción legítima va en scripts/zc-check-allow.json con su motivo; una excepción que ya no se usa también falla.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SKIP_DIRS = new Set(['node_modules', 'dist', '.angular', 'helm', 'e2e', 'skills', 'i18n', 'assets', '.git', 'coverage', 'mocks']);
const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (SKIP_DIRS.has(e.name)) continue; const f = path.join(d, e.name); e.isDirectory() ? walk(f, out) : out.push(f); } return out; };
const rel = f => path.relative(ROOT, f).replace(/\\/g, '/');

const isSpec = f => /\.spec\.ts$/.test(f);
const isGenerated = f => /generated|\.d\.ts$/.test(f);
const isApp = f => f.startsWith('src/app/');
const isLib = f => f.startsWith('projects/zonacards-ui/');
const isFeature = f => f.startsWith('src/app/features/') && !f.startsWith('src/app/features/catalogo/');
const code = f => /\.(ts|html)$/.test(f) && !isSpec(f) && !isGenerated(f);

const SELECT_TAG = /<select[\s>]/;
const NATIVE_TITLE = /<(?!zc-|ng-|title\b|svg\b)[a-z][\w-]*\b[^>]*\s(?:\[attr\.title\]|\[title\]|title)=/;
// Emoji de verdad (pictográficos), sin ©, ® ni ™ y sin los símbolos de texto (● ○ → ✓).
const EMOJI = /\p{Extended_Pictographic}/u;
const hasEmoji = l => EMOJI.test(l.replace(/[©®™]/g, ''));
const TEXT_NODE = />([^<>{}\n]*[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{3,}[^<>{}\n]*)</;

// line: función que decide si la línea (o el archivo entero, con whole) rompe la regla. use: qué usar en su lugar.
export const RULES = [
  { id: 'import-barril', where: f => code(f) && f.endsWith('.ts'), line: l => /from\s+['"]@zonacards\/ui['"]/.test(l), use: "importar por punto de entrada: import { X } from '@zonacards/ui/<entrada>' (el barril principal mete todo al bundle inicial)" },
  { id: 'import-relativo-lib', where: f => code(f) && f.endsWith('.ts'), line: l => /from\s+['"](?:\.\.\/)+projects\/zonacards-(?:ui|tokens)/.test(l) || /from\s+['"]projects\/zonacards-(?:ui|tokens)/.test(l), use: "el paquete (@zonacards/ui/<entrada>), nunca una ruta relativa a projects/" },
  { id: 'select-nativo', where: code, line: l => SELECT_TAG.test(l), use: '<zc-select> (o <zc-combobox> si se busca)' },
  { id: 'title-nativo', where: code, line: l => NATIVE_TITLE.test(l), use: 'zcTooltip (con mouse y foco); title no se ve con teclado ni en táctil' },
  { id: 'confirm-nativo', where: f => code(f) && f.endsWith('.ts'), line: l => /(?:window|globalThis)\.confirm\(/.test(l), use: 'await inject(ConfirmService).ask({ ... }) (@zonacards/ui/unsaved); nunca window.confirm' },
  { id: 'hlm-en-pantalla', where: f => code(f) && isApp(f), line: l => /<hlm-|\bhlm[A-Z]\w*\b(?=[\s=>])|from\s+['"]@spartan-ng\/helm/.test(l), use: 'el átomo zc-* equivalente: las pantallas no usan hlm-* directo' },
  { id: 'ng-icons', where: code, line: l => /@ng-icons|<ng-icon\b/.test(l), use: '<zc-icon name="s:…"> (Solar; l: Lucide solo si Solar no lo tiene)' },
  { id: 'emoji', where: f => code(f) && !f.startsWith('src/app/features/catalogo/'), line: hasEmoji, use: '<zc-icon> o <zc-flag>; nunca emojis' },
  { id: 'ng-estructural', where: f => code(f), line: l => /\*ng(?:If|For|Switch)\b/.test(l), use: '@if, @for y @switch del control de flujo de Angular 21' },
  { id: 'constructor-di', where: f => code(f) && f.endsWith('.ts'), line: l => /constructor\(\s*(?:private|public|protected|readonly)\s/.test(l), use: 'inject() en lugar de parámetros del constructor' },
  { id: 'onpush', where: f => code(f) && f.endsWith('.ts'), file: s => /@Component\(/.test(s) && !/ChangeDetectionStrategy\.OnPush/.test(s), use: 'changeDetection: ChangeDetectionStrategy.OnPush en todo componente' },
  { id: 'grid-sin-minmax', where: code, line: l => [...l.matchAll(/(?<![\w-])grid-cols-\[([^\]]+)\]/g)].some(m => /\d\s*fr|(?<![\w(])fr\b/.test(m[1].replace(/minmax\([^)]*\)/g, '')) && !/minmax/.test(m[1])), use: 'grid-cols-[minmax(0,1fr)] (o columnas con minmax(0,…)): una columna auto toma el ancho del texto más largo y desborda' },
  { id: 'texto-sin-i18n', where: f => isFeature(f) && code(f), line: l => { const m = l.match(TEXT_NODE); return !!m && !/^\s*(?:@|\{)/.test(m[1]) && !/^[\s\d.,:;/()·–—+%#×-]*$/.test(m[1]); }, use: "el texto en public/i18n/{es,en}.json y {{ 'clave' | transloco }} (los textos de pantallas no van fijos)" },
];

const ALLOW_FILE = 'scripts/zc-check-allow.json';
const allow = fs.existsSync(ALLOW_FILE) ? JSON.parse(fs.readFileSync(ALLOW_FILE, 'utf8')) : [];

/** Revisa el texto de un archivo; devuelve [{ rule, file, line, text, use }]. */
export function checkText(file, src, rules = RULES) {
  const out = [];
  const lines = src.split(/\r?\n/);
  for (const r of rules) {
    if (!r.where(file)) continue;
    if (r.file) { if (r.file(src)) out.push({ rule: r.id, file, line: 1, text: '(el archivo)', use: r.use }); continue; }
    // Los comentarios explican reglas (p. ej. "sin <select> nativo"): no cuentan como uso.
    lines.forEach((l, i) => { if (!/^\s*(?:\*|\/\/|\/\*|<!--)/.test(l) && r.line(l)) out.push({ rule: r.id, file, line: i + 1, text: l.trim().slice(0, 140), use: r.use }); });
  }
  return out;
}

// ── Pruebas de las propias reglas: lo malo se detecta y lo bueno pasa ──
const SAMPLES = {
  'import-barril': { file: 'src/app/x.ts', bad: ["import { ButtonDirective } from '@zonacards/ui';"], good: ["import { ButtonDirective } from '@zonacards/ui/button';"] },
  'import-relativo-lib': { file: 'src/app/x.ts', bad: ["import { x } from '../../projects/zonacards-ui/button';"], good: ["import { x } from './local';"] },
  'select-nativo': { file: 'src/app/x.html', bad: ['<select [(ngModel)]="x"></select>', '<select>'], good: ['<zc-select [options]="o" />', '<div class="selected">'] },
  'title-nativo': { file: 'src/app/x.html', bad: ['<button title="Cerrar">x</button>', '<span [attr.title]="t">x</span>'], good: ['<zc-card title="Lote" />', '<button zcTooltip="Cerrar">x</button>', '<title>Zonacards</title>'] },
  'confirm-nativo': { file: 'src/app/x.ts', bad: ["if (window.confirm('¿Seguro?')) {"], good: ['async confirm() {', '(click)="confirm()"', 'await inject(ConfirmService).ask({})'] },
  'hlm-en-pantalla': { file: 'src/app/x.html', bad: ['<hlm-checkbox />', '<button hlmBtn>x</button>'], good: ['<zc-checkbox />', '<p>hlm es spartan</p>'] },
  'ng-icons': { file: 'src/app/x.ts', bad: ["import { NgIcon } from '@ng-icons/core';", '<ng-icon name="x" />'], good: ['<zc-icon name="s:box" />'] },
  'emoji': { file: 'src/app/x.html', bad: ['<span>✅ Listo</span>', '<span>🎁</span>'], good: ['<span>● ○ → ✓</span>', '<zc-icon name="s:gift" />'] },
  'ng-estructural': { file: 'src/app/x.html', bad: ['<div *ngIf="a">', '<li *ngFor="let x of xs">'], good: ['@if (a) {', '@for (x of xs; track x) {'] },
  'constructor-di': { file: 'src/app/x.ts', bad: ['constructor(private http: HttpClient) {}'], good: ['constructor() { effect(() => {}); }', 'private readonly http = inject(HttpClient);'] },
  'grid-sin-minmax': { file: 'src/app/x.html', bad: ['<div class="grid grid-cols-[1fr_1.4fr] gap-3">', '<div class="grid-cols-[200px_1fr]">'], good: ['<div class="grid grid-cols-[minmax(0,1fr)]">', '<div class="grid-cols-[repeat(auto-fit,minmax(128px,1fr))]">', '<div class="grid-cols-[minmax(0,1fr)_auto]">'] },
  'texto-sin-i18n': { file: 'src/app/features/lotes/x.html', bad: ['<h1>Lotes de giftcards</h1>', '<button zcButton>Crear lote</button>'], good: ["<h1>{{ 'lotes.titulo' | transloco }}</h1>", '<span>#{{ l.id }}</span>', '<td class="num">12</td>'] },
};
function selfTest() {
  let n = 0; const errors = [];
  for (const r of RULES) {
    const s = SAMPLES[r.id];
    if (r.id === 'onpush') {
      if (!checkText('src/app/x.ts', "@Component({ selector: 'a' }) class A {}", [r]).length) errors.push('onpush: no detectó un componente sin OnPush');
      if (checkText('src/app/x.ts', "@Component({ changeDetection: ChangeDetectionStrategy.OnPush }) class A {}", [r]).length) errors.push('onpush: marcó un componente OnPush');
      n += 2; continue;
    }
    if (!s) { errors.push(`${r.id}: sin muestras en SAMPLES`); continue; }
    for (const b of s.bad) { n++; if (!checkText(s.file, b, [r]).length) errors.push(`${r.id}: no detectó «${b}»`); }
    for (const g of s.good) { n++; if (checkText(s.file, g, [r]).length) errors.push(`${r.id}: marcó «${g}», que es correcto`); }
  }
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  console.log(`zc-check (prueba de las reglas): ${RULES.length} reglas, ${n} ejemplos correctos`);
}

function filter(found) {
  const used = new Set();
  const kept = found.filter(v => {
    const i = allow.findIndex(a => a.rule === v.rule && v.file.endsWith(a.file) && (!a.text || v.text.includes(a.text)));
    if (i >= 0) { used.add(i); return false; }
    return true;
  });
  return { kept, unused: allow.filter((_, i) => !used.has(i)) };
}

const args = process.argv.slice(2);
const flag = f => args.includes(f);

async function main() {
  if (flag('--self-test')) return selfTest();
  if (flag('--hook')) {
    let input = '';
    for await (const c of process.stdin) input += c;
    let file = '';
    try { const j = JSON.parse(input.replace(/^﻿/, '')); file = j.tool_input?.file_path ?? j.tool_response?.filePath ?? ''; } catch { return; }
    if (!file) return;
    const r = rel(path.resolve(file));
    if (r.startsWith('..') || !fs.existsSync(path.resolve(file)) || !/\.(ts|html)$/.test(r)) return;
    const { kept } = filter(checkText(r, fs.readFileSync(path.resolve(file), 'utf8')));
    if (!kept.length) return;
    console.error(`zc-check: ${kept.length} regla(s) del sistema de diseño en ${r}:\n` + kept.map(v => `  ${v.file}:${v.line} [${v.rule}] ${v.text}\n    → usa ${v.use}`).join('\n')
      + '\nCorrígelas (o, si es un caso legítimo, agrégalo a scripts/zc-check-allow.json con su motivo).');
    process.exit(2);
  }
  const explicit = args.filter(a => !a.startsWith('--'));
  const files = (explicit.length ? explicit.map(f => path.resolve(f)) : [...walk(path.resolve('src/app')), ...walk(path.resolve('projects/zonacards-ui'))]).map(rel).filter(f => /\.(ts|html)$/.test(f));
  const found = files.flatMap(f => fs.existsSync(f) ? checkText(f, fs.readFileSync(f, 'utf8')) : []);
  if (flag('--discover')) {
    const by = {}; for (const v of found) (by[v.rule] ??= []).push(v);
    for (const [id, vs] of Object.entries(by)) { console.log(`${id}: ${vs.length}`); vs.slice(0, 4).forEach(v => console.log(`   ${v.file}:${v.line}  ${v.text.slice(0, 100)}`)); }
    console.log(`\n${found.length} en total en ${files.length} archivos`);
    return;
  }
  const { kept, unused } = filter(found);
  if (flag('--json')) { console.log(JSON.stringify({ violations: kept, filesChecked: files.length })); if (kept.length) process.exit(1); return; }
  if (kept.length || (unused.length && !explicit.length)) {
    for (const v of kept) console.error(`${v.file}:${v.line}  [${v.rule}] ${v.text}\n    → usa ${v.use}`);
    for (const a of (explicit.length ? [] : unused)) console.error(`excepción sobrante: [${a.rule}] ${a.file}${a.text ? ' · ' + a.text : ''} (ya no se usa: quítala de ${ALLOW_FILE})`);
    console.error(`\n${kept.length} infracción(es) y ${explicit.length ? 0 : unused.length} excepción(es) sobrante(s).`);
    process.exit(1);
  }
  console.log(`zc-check: sin infracciones (${RULES.length} reglas, ${allow.length} excepciones documentadas, ${files.length} archivos)`);
}
if (import.meta.url === new URL(`file:///${process.argv[1].replace(/\\/g, '/')}`).href || process.argv[1]?.endsWith('zc-check.mjs')) await main();
