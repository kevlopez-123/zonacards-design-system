import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DescriptionListComponent, ZcDescription } from './description-list.component';

const ITEMS: ZcDescription[] = [
  { term: 'Cliente', value: 'Interbank' },
  { term: 'País', value: 'Perú', flag: 'pe' },
  { term: 'Vence', value: '31/12/2026' },
];

@Component({
  imports: [DescriptionListComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-description-list id="grid" [items]="items" />
    <zc-description-list id="rows" layout="rows" [items]="items" />`,
})
class Host {
  items = ITEMS;
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { q };
}

describe('zc-description-list', () => {
  it('es una lista de definición: cada dato es un dt con su dd', () => {
    const { q } = setup();
    const dl = q('grid').querySelector('dl')!;
    expect([...dl.querySelectorAll('dt')].map((x) => x.textContent?.trim())).toEqual([
      'Cliente',
      'País',
      'Vence',
    ]);
    expect([...dl.querySelectorAll('dd')].map((x) => x.textContent?.trim())).toEqual([
      'Interbank',
      'Perú',
      '31/12/2026',
    ]);
  });

  it('una bandera va antes del valor y solo donde se pide', () => {
    const { q } = setup();
    const dds = q('grid').querySelectorAll('dd');
    expect(dds[0].querySelector('zc-flag')).toBeNull();
    expect(dds[1].querySelector('zc-flag')).toBeTruthy();
  });

  it('grid usa dos columnas desde el ancho del contenedor; rows, una por fila con el valor a la derecha', () => {
    const { q } = setup();
    expect(q('grid').querySelector('dl')!.className).toContain('@min-[28rem]:grid-cols-2');
    const row = q('rows').querySelector('dl > div')!;
    expect(row.className).toContain('justify-between');
    expect(q('rows').querySelector('dl')!.className).not.toContain('grid-cols-2');
  });

  it('en rows todas las filas llevan separador menos la última', () => {
    const { q } = setup();
    const rows = [...q('rows').querySelectorAll('dl > div')];
    expect(rows.slice(0, -1).every((r) => r.className.includes('border-b'))).toBe(true);
    expect(rows.at(-1)!.className).not.toContain('border-b');
  });

  it('un ítem con span ocupa las dos columnas del grid; sin span no, y en rows no cambia nada', () => {
    const f = TestBed.createComponent(Host);
    f.componentInstance.items = [
      { term: 'Vigencia', value: '12/03/2026 al 31/12/2026', span: true },
      { term: 'Creado', value: '12/03/2026' },
    ];
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const grid = [...el.querySelectorAll('#grid dl > div')];
    expect(grid[0].className).toContain('col-span-2');
    expect(grid[1].className).not.toContain('col-span-2');
    expect(
      [...el.querySelectorAll('#rows dl > div')].every((r) => !r.className.includes('col-span-2')),
    ).toBe(true);
  });

  it('los valores largos se parten en lugar de desbordar', () => {
    const { q } = setup();
    expect(q('grid').querySelector('dd span')!.className).toContain('break-words');
  });
});
