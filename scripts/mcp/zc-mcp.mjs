#!/usr/bin/env node
// zc-mcp · servidor MCP (Model Context Protocol) del sistema de diseño Zonacards. Empaqueta lo que un agente necesita para armar pantallas:
//   zc_search_components   busca componentes por texto ("tabla", "fecha", "tarjeta")
//   zc_get_component       API exacta de un componente (inputs, models, outputs, slots, métodos) y cuándo usarlo
//   zc_list_recipes        las recetas de pantalla (listado, ficha, formulario, flujo, dashboard)
//   zc_get_recipe          el código de una receta
//   zc_check               valida código o archivos contra las reglas del sistema (zc-check) y dice qué usar en su lugar
//   zc_capture             captura de una ruta en varios anchos con informe (desborde, consola, accesibilidad); requiere la app corriendo
// Sin dependencias: habla JSON-RPC 2.0 por stdio (un mensaje por línea). Local: no se publica ni abre puertos.
// Registro en Claude Code (desde la raíz del repo):  claude mcp add zonacards -- node scripts/mcp/zc-mcp.mjs
//   node scripts/mcp/zc-mcp.mjs --self-test   comprueba el protocolo y las herramientas
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.chdir(ROOT);
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const MANIFEST = 'projects/zonacards-ui/skills/zonacards-ui/references/manifest.json';
const RECIPES = 'projects/zonacards-ui/skills/zonacards-ui/references/recipes.md';
const VERSION = JSON.parse(read('projects/zonacards-ui/package.json')).version;

const manifest = () => JSON.parse(read(MANIFEST)).entries;
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function recipes() {
  const md = read(RECIPES);
  return md.split(/\n## /).slice(1).map(sec => {
    const title = sec.split('\n')[0];
    const id = norm(title.replace(/^\d+\.\s*/, '').split(/[ (]/)[0]);
    const when = sec.match(/Cuándo: (.*)/)?.[1] ?? '';
    return { id, title, when, markdown: '## ' + sec.trim() };
  });
}

const fmtInput = i => `${i.name}${i.required ? ' (obligatorio)' : ''}: ${i.type || 'any'}${i.default ? ' = ' + i.default : ''}${i.doc ? ' · ' + i.doc : ''}`;
function describe(entryName, e) {
  const lines = [`# @zonacards/ui/${entryName}`, `import: ${e.import}`, `Para: ${e.use}`];
  if (e.notFor) lines.push(`No para: ${e.notFor}`);
  for (const c of e.components) {
    lines.push('', `## ${c.selector}  (${c.class}, ${c.kind})`);
    if (c.inputs.length) lines.push('Inputs:', ...c.inputs.map(i => '  [' + fmtInput(i).replace(/^(\w+)/, '$1]')));
    if (c.models.length) lines.push('Models ([(x)]):', ...c.models.map(i => `  ${i.name}: ${i.type}${i.doc ? ' · ' + i.doc : ''}`));
    if (c.outputs.length) lines.push('Outputs:', ...c.outputs.map(i => `  (${i.name}): ${i.type}${i.doc ? ' · ' + i.doc : ''}`));
    if (c.slots?.length) lines.push('Slots (atributo en el hijo): ' + c.slots.join(' · '));
    if (c.methods.length) lines.push('Métodos: ' + c.methods.map(m => `${m.name}(${m.params}) ${m.doc}`).join(' · '));
  }
  if (e.functions?.length) lines.push('', 'Funciones: ' + e.functions.map(f => `${f.name}${f.signature}`).join(' · '));
  return lines.join('\n');
}

const TOOLS = [
  { name: 'zc_search_components', description: 'Busca componentes de @zonacards/ui por texto (selector, para qué sirve, cuándo no usarlo). Úsala antes de crear UI nueva: casi siempre ya existe.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Qué necesitas: "tabla", "fecha", "tarjeta de listado", "subir archivo"' } }, required: ['query'] },
    run: ({ query }) => {
      const terms = norm(query).split(/\s+/).filter(t => t.length > 1);
      const hits = Object.entries(manifest()).map(([name, e]) => {
        const hay = norm([name, e.use, e.notFor ?? '', ...e.components.map(c => c.selector)].join(' '));
        return { name, e, score: terms.filter(t => hay.includes(t)).length };
      }).filter(h => h.score).sort((a, b) => b.score - a.score).slice(0, 8);
      if (!hits.length) return `Sin coincidencias para «${query}». Prueba con otra palabra o revisa zc_get_component con el nombre exacto.`;
      return hits.map(h => `- ${h.name} · ${h.e.components.map(c => c.selector).join(', ') || '(funciones)'}\n    Para: ${h.e.use}${h.e.notFor ? '\n    No para: ' + h.e.notFor : ''}`).join('\n');
    } },
  { name: 'zc_get_component', description: 'API exacta de un componente: inputs con tipo y valor por defecto, models, outputs, slots y métodos, más cuándo usarlo. Acepta el selector (zc-card, zc-data-table) o el punto de entrada (card, table).',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'zc-card, zc-data-table, card, table…' } }, required: ['name'] },
    run: ({ name }) => {
      const m = manifest(); const n = name.trim().replace(/^@zonacards\/ui\//, '');
      const byEntry = m[n];
      const bySel = Object.entries(m).find(([, e]) => e.components.some(c => c.selector.split(',').map(s => s.trim()).includes(n)));
      const hit = byEntry ? [n, byEntry] : bySel;
      if (!hit) { const near = Object.keys(m).filter(k => k.includes(n.replace(/^zc-/, ''))).slice(0, 6); return { error: `No existe «${name}».${near.length ? ' ¿Quisiste decir: ' + near.join(', ') + '?' : ''}` }; }
      return describe(hit[0], hit[1]);
    } },
  { name: 'zc_list_recipes', description: 'Lista las recetas de pantalla (listado, ficha, formulario, flujo de varios pasos, dashboard) y cuándo usar cada una.',
    inputSchema: { type: 'object', properties: {} },
    run: () => recipes().map(r => `- ${r.id}: ${r.title.replace(/^\d+\.\s*/, '')}\n    ${r.when}`).join('\n') },
  { name: 'zc_get_recipe', description: 'Código completo de una receta de pantalla, comprobado contra la API, con las reglas que aplican y el archivo real de donde sale.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'listado, ficha, formulario, flujo, dashboard' } }, required: ['name'] },
    run: ({ name }) => { const r = recipes().find(x => x.id === norm(name).split(/\s+/)[0]); return r ? r.markdown : { error: `No hay receta «${name}». Disponibles: ${recipes().map(x => x.id).join(', ')}` }; } },
  { name: 'zc_check', description: 'Valida código contra las reglas del sistema de diseño (imports por punto de entrada, sin select/title/confirm nativos, textos con i18n, grid con minmax, OnPush…) y dice qué usar en su lugar. Pasa `code` y `filename` (ej. src/app/features/lotes/x.html) o `files` (rutas del repo).',
    inputSchema: { type: 'object', properties: { code: { type: 'string' }, filename: { type: 'string', description: 'Ruta virtual del código, p. ej. src/app/features/lotes/lotes.page.html' }, files: { type: 'array', items: { type: 'string' } } } },
    run: async ({ code, filename, files }) => {
      const { checkText } = await import('../zc-check.mjs');
      const found = [];
      if (code) found.push(...checkText((filename ?? 'src/app/features/x/x.html').replace(/\\/g, '/'), code));
      for (const f of files ?? []) { const p = path.resolve(ROOT, f); if (p.startsWith(ROOT) && fs.existsSync(p)) found.push(...checkText(path.relative(ROOT, p).replace(/\\/g, '/'), fs.readFileSync(p, 'utf8'))); }
      if (!code && !(files ?? []).length) return { error: 'Pasa `code` (con `filename`) o `files`.' };
      return found.length ? found.map(v => `${v.file}:${v.line} [${v.rule}] ${v.text}\n  → usa ${v.use}`).join('\n') + `\n\n${found.length} infracción(es).` : 'Sin infracciones.';
    } },
  { name: 'zc_capture', description: 'Captura una ruta de la app en varios anchos (por defecto 375 y 1280 px) y devuelve un informe: desplazamiento horizontal, elementos fuera de su contenedor, errores de consola y violaciones de accesibilidad. Guarda PNG en .captures/. Requiere la app corriendo (npm start).',
    inputSchema: { type: 'object', properties: { route: { type: 'string', description: '/lotes, /catalogo/atomos#a-button' }, widths: { type: 'string', description: '375,1280' }, theme: { type: 'string', enum: ['light', 'dark'] }, brand: { type: 'string', enum: ['zonacards', 'giftealo', 'enjoy', 'motiva'] }, base: { type: 'string', description: 'http://localhost:4200' } }, required: ['route'] },
    run: ({ route, widths, theme, brand, base }) => {
      if (typeof route !== 'string' || !route.startsWith('/')) return { error: 'La ruta empieza con "/" (por ejemplo /lotes).' };
      const a = ['scripts/capture.mjs', route];
      if (widths && /^[\d,]+$/.test(widths)) a.push('--widths', widths);
      if (theme === 'light' || theme === 'dark') a.push('--theme', theme);
      if (brand && /^\w+$/.test(brand)) a.push('--brand', brand);
      if (base && /^https?:\/\/[\w.:-]+$/.test(base)) a.push('--base', base);
      const r = spawnSync(process.execPath, a, { cwd: ROOT, encoding: 'utf8', timeout: 180000 });
      const out = (r.stdout + (r.stderr ? '\n' + r.stderr : '')).trim();
      return r.status === 2 ? { error: out } : out + `\n(Las imágenes están en ${path.join(ROOT, '.captures')})`;
    } },
];

async function callTool(name, args) {
  const t = TOOLS.find(x => x.name === name);
  if (!t) return { content: [{ type: 'text', text: `Herramienta desconocida: ${name}` }], isError: true };
  try {
    const out = await t.run(args ?? {});
    if (out && typeof out === 'object' && out.error) return { content: [{ type: 'text', text: out.error }], isError: true };
    return { content: [{ type: 'text', text: String(out) }] };
  } catch (e) { return { content: [{ type: 'text', text: `Error: ${e.message}` }], isError: true }; }
}

async function handle(msg) {
  const { id, method, params } = msg;
  const ok = result => ({ jsonrpc: '2.0', id, result });
  switch (method) {
    case 'initialize': return ok({ protocolVersion: params?.protocolVersion ?? '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'zonacards-design-system', version: VERSION },
      instructions: 'Antes de crear UI: zc_search_components y zc_get_component. Para una pantalla nueva parte de zc_get_recipe. Al terminar, zc_check sobre lo escrito y zc_capture para verla.' });
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case 'tools/call': return ok(await callTool(params?.name, params?.arguments));
    default:
      if (id === undefined) return null; // notificación (notifications/initialized…): sin respuesta
      return { jsonrpc: '2.0', id, error: { code: -32601, message: `Método no soportado: ${method}` } };
  }
}

function serve() {
  const rl = readline.createInterface({ input: process.stdin });
  rl.on('line', async line => {
    if (!line.trim()) return;
    let msg; try { msg = JSON.parse(line.replace(/^﻿/, '')); } catch { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }) + '\n'); return; }
    const res = await handle(msg);
    if (res) process.stdout.write(JSON.stringify(res) + '\n');
  });
}

async function selfTest() {
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url)], { cwd: ROOT, stdio: ['pipe', 'pipe', 'inherit'] });
  const rl = readline.createInterface({ input: child.stdout });
  const waiting = new Map();
  rl.on('line', l => { const m = JSON.parse(l); waiting.get(m.id)?.(m); });
  let n = 0;
  const rpc = (method, params) => new Promise(res => { const id = ++n; waiting.set(id, res); child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  const errors = [];
  const expect = (cond, msg) => { if (!cond) errors.push(msg); };
  const call = async (name, args) => (await rpc('tools/call', { name, arguments: args })).result;
  const text = r => r.content[0].text;

  const init = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'self-test', version: '0' } });
  expect(init.result.serverInfo.name === 'zonacards-design-system', 'initialize: nombre del servidor');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  const list = await rpc('tools/list', {});
  const names = list.result.tools.map(t => t.name);
  for (const t of ['zc_search_components', 'zc_get_component', 'zc_list_recipes', 'zc_get_recipe', 'zc_check', 'zc_capture']) expect(names.includes(t), `tools/list sin ${t}`);

  expect(text(await call('zc_search_components', { query: 'tarjeta de listado' })).includes('card'), 'search: «tarjeta de listado» debería traer card');
  const card = text(await call('zc_get_component', { name: 'zc-card' }));
  expect(/eyebrow/.test(card) && /selected/.test(card) && /zcCardAside/.test(card), 'get_component zc-card: inputs y slots');
  expect((await call('zc_get_component', { name: 'zc-inexistente' })).isError === true, 'get_component desconocido debe ser error');
  expect(text(await call('zc_list_recipes', {})).includes('listado'), 'list_recipes');
  expect(text(await call('zc_get_recipe', { name: 'dashboard' })).includes('zc-dashboard-page'), 'get_recipe dashboard');
  const bad = text(await call('zc_check', { code: '<select></select><h1>Texto fijo</h1>', filename: 'src/app/features/lotes/x.html' }));
  expect(/select-nativo/.test(bad) && /texto-sin-i18n/.test(bad), 'check: detecta select y texto fijo');
  expect(text(await call('zc_check', { code: "<h1>{{ 'a.b' | transloco }}</h1>", filename: 'src/app/features/lotes/x.html' })) === 'Sin infracciones.', 'check: código correcto pasa');
  expect((await call('zc_capture', { route: 'sin-barra' })).isError === true, 'capture: ruta inválida');
  const unknown = await rpc('no/existe', {});
  expect(unknown.error?.code === -32601, 'método desconocido responde -32601');

  child.kill();
  if (errors.length) { console.error('zc-mcp (autotest) falló:\n' + errors.join('\n')); process.exit(1); }
  console.log(`zc-mcp (autotest): protocolo y ${TOOLS.length} herramientas correctas`);
  process.exit(0);
}

if (process.argv.includes('--self-test')) await selfTest(); else serve();
