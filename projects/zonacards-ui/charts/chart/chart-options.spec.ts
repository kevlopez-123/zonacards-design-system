import { describe, expect, it } from 'vitest';
import { buildChartOption, chartRows, ChartContext, ChartTheme, hasData, barLabelWidth } from './chart-options';

const theme: ChartTheme = { palette: ['#111', '#222', '#333', '#444', '#555', '#666'], text: '#000', muted: '#555', border: '#ddd', surface: '#fff', surface3: '#eee', font: 'Figtree', success: '#0a0', danger: '#a00' };
const ctx: ChartContext = { theme, narrow: false, format: (v: number) => String(v), totalLabel: '', reducedMotion: true };
type Series = { data: ({ value: number | null; itemStyle?: { color: string } } | number | null)[] }[];

describe('gráficos: datos que no existen', () => {
  const data = { categories: ['1', '2', '3'], series: [{ name: 'Mes', values: [5, null, 7] }] };

  it('un dato que falta sale como null en la tabla y las descargas, nunca como 0', () => {
    expect(chartRows(data, 'Día')).toEqual([['Día', 'Mes'], ['1', 5], ['2', null], ['3', 7]]);
  });

  it('una serie solo de nulls no cuenta como datos', () => {
    expect(hasData({ categories: ['1'], series: [{ name: 'A', values: [null] }] })).toBe(false);
    expect(hasData(data)).toBe(true);
  });

  it('la línea conserva el hueco (null) en vez de dibujar 0', () => {
    const o = buildChartOption('line', data, ctx, 'es') as { series: Series };
    expect(o.series[0].data).toEqual([5, null, 7]);
  });
});

describe('barras horizontales: destaca la mayor', () => {
  it('colorea la barra mayor aunque los datos no lleguen ordenados', () => {
    const o = buildChartOption('bar-h', { categories: ['A', 'B', 'C'], series: [{ name: 'V', values: [10, 30, 20] }] }, ctx, 'es') as { series: Series };
    const d = o.series[0].data as { value: number; itemStyle: { color: string } }[];
    // El orden se invierte para dibujar de arriba abajo: C, B, A.
    expect(d.map(x => x.value)).toEqual([20, 30, 10]);
    expect(d.map(x => x.itemStyle.color)).toEqual(['#eee', '#111', '#eee']);
  });
});

describe('barras horizontales: ancho de las etiquetas', () => {
  it('sin medida mantiene 80 y 120 px', () => {
    expect(barLabelWidth(undefined, true)).toBe(80);
    expect(barLabelWidth(undefined, false)).toBe(120);
  });
  it('con medida usa hasta el 40 % del contenedor, entre 80 y 240 px', () => {
    expect(barLabelWidth(360, true)).toBe(144);
    expect(barLabelWidth(120, false)).toBe(80);
    expect(barLabelWidth(1200, false)).toBe(240);
  });
});
