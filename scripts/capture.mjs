// capture · saca una captura de una ruta de la app en varios anchos y dice si algo está mal, para que un agente (o una persona) se corrija
// mirando la pantalla y no solo el código. Uso:
//   node scripts/capture.mjs /lotes                       375 y 1280 px, tema claro, marca zonacards → .captures/lotes-375.png y -1280.png
//   node scripts/capture.mjs /catalogo/atomos#a-button --widths 360,768,1440 --theme dark --brand enjoy
//   node scripts/capture.mjs "/lotes?scenario=vacio" --out .captures/vacio
// Opciones: --widths 375,1280 · --theme light|dark · --brand zonacards|giftealo|enjoy|motiva · --base http://localhost:4200 · --out carpeta
//           --no-full (solo la ventana, no la página entera) · --json (informe estructurado en la última línea)
// Necesita la app corriendo (npm start). Informe por ancho: desplazamiento horizontal, errores de consola y de red, elementos fuera de su
// contenedor y violaciones de accesibilidad (axe, WCAG 2 A y AA). Sale con código 1 si hay algo grave.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
const flag = name => args.includes(name);
const route = args.find((a, i) => !a.startsWith('--') && !['--widths', '--theme', '--brand', '--base', '--out'].includes(args[i - 1]));
if (!route) { console.error('Uso: node scripts/capture.mjs <ruta> [--widths 375,1280] [--theme light|dark] [--brand zonacards] [--out carpeta]'); process.exit(2); }

const base = opt('--base', 'http://localhost:4200').replace(/\/$/, '');
const widths = opt('--widths', '375,1280').split(',').map(Number).filter(Boolean);
const theme = opt('--theme', 'light');
const brand = opt('--brand', 'zonacards');
const slug = route.replace(/^\//, '').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'inicio';
const outBase = opt('--out', path.join('.captures', slug));
fs.mkdirSync(path.dirname(outBase), { recursive: true });

try { await fetch(base, { signal: AbortSignal.timeout(4000) }); }
catch { console.error(`No hay una app en ${base}. Arráncala con "npm start" (o pasa --base con otra dirección).`); process.exit(2); }

let AxeBuilder = null;
try { AxeBuilder = (await import('@axe-core/playwright')).default; } catch { /* sin axe: se omite esa parte */ }

const browser = await chromium.launch();
const report = [];
let grave = false;
for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: width < 768 ? 800 : 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce', hasTouch: width < 768 });
  await context.addInitScript(([b, t]) => { try { localStorage.setItem('zc-brand', b); localStorage.setItem('zc-theme', t); } catch { /* sin almacenamiento */ } }, [brand, theme]);
  const page = await context.newPage();
  const consoleErrors = [], failed = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => consoleErrors.push(String(e.message).slice(0, 200)));
  // ERR_ABORTED es la app cancelando una petición que ya no hace falta (otra búsqueda, otra página): no es una falla.
  page.on('requestfailed', r => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) failed.push(`${r.method()} ${r.url().replace(base, '')} · ${r.failure()?.errorText ?? ''}`); });
  page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) failed.push(`${r.status()} ${r.url().replace(base, '')}`); });

  await page.goto(base + route, { waitUntil: 'networkidle' });
  // Espera a que la pantalla termine de cargar (listas y gráficos marcan aria-busy) y a que acaben las transiciones: así ni la captura
  // ni axe miden un estado intermedio (por ejemplo, una lista con opacidad reducida mientras recarga).
  await page.waitForFunction(() => !document.querySelector('main [aria-busy="true"]'), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const file = `${outBase}-${width}.png`;
  await page.screenshot({ path: file, fullPage: !flag('--no-full') });

  // Mismo criterio que la auditoría e2e (e2e/audit.spec.ts): solo elementos visibles; desborde de la ventana, solapes y salida del contenedor.
  const layout = await page.evaluate(() => {
    const W = innerWidth;
    const visible = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : '');
    const outside = [];
    document.querySelectorAll('main *').forEach(el => {
      if (!visible(el) || el.closest('.sr-only, svg, .leaflet-pane')) return;
      let p = el.parentElement; while (p && p !== document.body && !/(auto|scroll)/.test(getComputedStyle(p).overflowX)) p = p.parentElement;
      if (p && p !== document.body) return;
      if (el.getBoundingClientRect().right > W + 1) outside.push(name(el) + ' sale de la ventana');
    });
    document.querySelectorAll('main *').forEach(el => {
      const cs = getComputedStyle(el);
      if (!visible(el) || ['absolute', 'fixed'].includes(cs.position) || el.closest('svg, .sr-only, [data-allow-overlap], .animate-spin, .leaflet-pane')) return;
      let p = el.parentElement; while (p && ['contents', 'inline'].includes(getComputedStyle(p).display)) p = p.parentElement;
      if (!p || cs.display === 'inline' || /(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return;
      const r = el.getBoundingClientRect(), pr = p.getBoundingClientRect();
      if (r.right > pr.right + 1.5 || r.left < pr.left - 1.5) outside.push(name(el) + ' sale de ' + name(p));
    });
    document.querySelectorAll('main *').forEach(par => {
      if (par.closest('svg, [data-allow-overlap]')) return;
      const kids = Array.from(par.children).filter(k => visible(k) && !['absolute', 'fixed'].includes(getComputedStyle(k).position) && getComputedStyle(k).display !== 'inline' && !k.classList.contains('sr-only'));
      for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
        const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
        if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) outside.push(name(kids[i]) + ' se solapa con ' + name(kids[j]));
      }
    });
    const de = document.documentElement;
    return { overflowX: de.scrollWidth - de.clientWidth, outside: [...new Set(outside)].slice(0, 6), title: document.title, h1: document.querySelector('h1')?.textContent?.trim().slice(0, 80) ?? null };
  });

  let a11y = [];
  if (AxeBuilder) {
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    a11y = res.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => `${v.id} (${v.impact}, ${v.nodes.length}): ${v.help}`);
  }
  await context.close();

  const row = { width, file: file.replace(/\\/g, '/'), overflowX: layout.overflowX, outside: layout.outside, consoleErrors, failed, a11y, h1: layout.h1 };
  report.push(row);
  if (layout.overflowX > 0 || layout.outside.length || consoleErrors.length || a11y.length) grave = true;
}
await browser.close();

if (flag('--json')) console.log(JSON.stringify({ route, brand, theme, report }));
else {
  console.log(`Captura de ${route} · marca ${brand} · tema ${theme}`);
  for (const r of report) {
    console.log(`\n${r.width} px → ${r.file}${r.h1 ? `  («${r.h1}»)` : ''}`);
    console.log(`  desplazamiento horizontal: ${r.overflowX > 0 ? `SÍ, ${r.overflowX} px de más` : 'no'}`);
    console.log(`  elementos fuera de su contenedor: ${r.outside.length ? r.outside.join(', ') : 'ninguno'}`);
    console.log(`  errores de consola: ${r.consoleErrors.length ? '\n    ' + r.consoleErrors.join('\n    ') : 'ninguno'}`);
    if (r.failed.length) console.log(`  peticiones fallidas: ${r.failed.slice(0, 5).join(' | ')}`);
    console.log(AxeBuilder ? `  accesibilidad (serias y críticas): ${r.a11y.length ? '\n    ' + r.a11y.join('\n    ') : 'ninguna'}` : '  accesibilidad: omitida (falta @axe-core/playwright)');
  }
  console.log(grave ? '\nHay problemas: corrígelos y vuelve a capturar.' : '\nSin problemas visibles en los anchos revisados. Abre las imágenes para revisar el aspecto.');
}
process.exit(grave ? 1 : 0);
