import { chromium } from '@playwright/test';

const APP = 'http://localhost:4200', DOCS = 'http://localhost:4400';
const pages = [
  ...['/catalogo/fundamentos', '/catalogo/atomos', '/catalogo/moleculas', '/catalogo/organismos', '/catalogo/plantillas', '/lotes', '/lotes?vista=tabla', '/aprobaciones', '/inicio'].map(p => APP + p),
  ...['/', '/componentes', '/componentes/fundamentos', '/componentes/atomos', '/componentes/moleculas', '/componentes/organismos', '/componentes/plantillas', '/tokens',
    '/componentes/organismos/o-cards', '/componentes/organismos/o-commerce', '/componentes/atomos/a-badge'].map(p => DOCS + p),
];
const widths = [1280, 768, 390];

const scan = () => {
  const out = [];
  const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  // Una "caja visible": borde o fondo propios.
  const boxy = e => { const s = getComputedStyle(e); const border = ['Top', 'Right', 'Bottom', 'Left'].some(k => parseFloat(s['border' + k + 'Width']) > 0 && s['border' + k + 'Style'] !== 'none'); const bg = s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent'; return border || bg; };
  const visual = item => { if (boxy(item)) return item; const kids = [...item.children]; for (const k of kids) { if (boxy(k)) return k; } for (const k of kids) for (const g of k.children) if (boxy(g)) return g; return null; };
  for (const g of document.querySelectorAll('main *')) {
    const s = getComputedStyle(g);
    if (s.display !== 'grid' && s.display !== 'inline-grid') continue;
    const cols = s.gridTemplateColumns.split(' ').filter(Boolean).length;
    if (cols < 2) continue;
    const items = [...g.children].filter(c => { const r = c.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(c).position !== 'absolute'; });
    if (items.length < 2) continue;
    // El síntoma: dos cajas con borde en la misma fila con alturas distintas (una tarjeta más baja que su vecina, con hueco debajo).
    const rows = new Map();
    for (const it of items) { const v = visual(it); if (!v) continue; const bs = getComputedStyle(v); if (!(parseFloat(bs.borderTopWidth) > 0 || parseFloat(bs.borderLeftWidth) > 0)) continue; const top = Math.round(it.getBoundingClientRect().top); (rows.get(top) ?? rows.set(top, []).get(top)).push(v); }
    const bad = [];
    for (const [, boxes] of rows) {
      if (boxes.length < 2) continue;
      const hs = boxes.map(b => b.getBoundingClientRect().height);
      if (Math.max(...hs) - Math.min(...hs) > 2) bad.push(boxes.map((b, i) => `${name(b)} ${Math.round(hs[i])}`).join(' | '));
    }
    if (bad.length) out.push({ rejilla: name(g), columnas: cols, elementos: items.length, casos: bad.slice(0, 2), mas: Math.max(0, bad.length - 2) });
  }
  return out;
};

const b = await chromium.launch();
const resumen = new Map();
for (const url of pages) for (const width of widths) {
  const ctx = await b.newContext({ viewport: { width, height: 900 } });
  const page = await ctx.newPage();
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForTimeout(1200);
    for (const r of await page.evaluate(scan)) {
      const key = `${url.replace(/^https?:\/\/localhost:\d+/, m => m.endsWith('4200') ? '[app]' : '[docs]')}  ${r.rejilla}`;
      const e = resumen.get(key) ?? { anchos: [], r };
      e.anchos.push(width); resumen.set(key, e);
    }
  } catch (e) { console.log('ERROR', url, width, String(e.message).slice(0, 60)); }
  await ctx.close();
}
await b.close();
if (!resumen.size) console.log('Sin casos: todas las rejillas con cajas llenan su celda.');
for (const [k, v] of resumen) console.log(`${k.replace('http://localhost:4200', '[app]')}\n   anchos ${v.anchos.join(', ')} · ${v.r.columnas} col · ${v.r.elementos} elementos\n   ` + v.r.casos.join('\n   ') + (v.r.mas ? `\n   (+${v.r.mas} más)` : ''));
