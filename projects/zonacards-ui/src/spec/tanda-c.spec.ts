import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthComponent } from '@zonacards/ui/auth';
import es from '../../../zonacards-tokens/i18n/es.json';

const transloco = TranslocoTestingModule.forRoot({ langs: { es: es as never }, translocoConfig: { availableLangs: ['es'], defaultLang: 'es' }, preloadLangs: true });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const sent: string[] = [];
@Component({
  imports: [AuthComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-auth method="code" [sendCode]="send" [verifyCode]="verify" (signedIn)="done = true" />`,
})
class CodeHost {
  done = false;
  send = async (e: string) => { sent.push(e); };
  verify = async (_e: string, c: string) => c === '123456';
}

describe('tanda C · zc-auth por código', () => {
  it('pide solo el correo, muestra «Revisa tu correo», rechaza un código malo y acepta el bueno', async () => {
    TestBed.configureTestingModule({ imports: [transloco] });
    const f = TestBed.createComponent(CodeHost);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('input[type=password]')).toBeNull();
    const email = el.querySelector('input[type=email]') as HTMLInputElement;
    email.value = 'ana@empresa.com';
    email.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await sleep(50); await f.whenStable();
    expect(sent).toEqual(['ana@empresa.com']);
    expect(el.textContent).toContain('Revisa tu correo');
    expect(el.textContent).toContain('ana@empresa.com');
    expect(el.textContent).toContain('Usar otro correo');
    const auth = f.debugElement.children[0].componentInstance as AuthComponent;
    await auth.checkCode('000000');
    await f.whenStable();
    expect(auth.otpError()).toBeTruthy();
    expect(auth.otpV()).toBe('');
    await auth.checkCode('123456');
    await sleep(600); await f.whenStable();
    expect(f.componentInstance.done).toBe(true);
  });
});

import { audienceTotal } from '@zonacards/ui/audience-picker';
import { distanceKm, matchDistrict } from '@zonacards/ui/ubigeo';
import { Ubigeo } from '@zonacards/ui/ubigeo';
import { buildChartOption, chartLegend } from '@zonacards/ui/charts';

describe('tanda C · lógica', () => {
  it('audienceTotal no repite a quien está en dos caminos', () => {
    const groups = [{ id: 'a', label: 'A', memberIds: ['1', '2', '3'] }, { id: 'b', label: 'B', memberIds: ['3', '4'] }];
    const r = audienceTotal(groups, { groupIds: ['a', 'b'], people: [{ id: '4', label: 'x' }, { id: '9', label: 'y' }], excelIds: ['1', '10'] });
    expect(r).toEqual({ total: 6, repeated: 3 });
  });

  const tree = new Ubigeo({
    pais: 'PE', departamentos: [{ codigo: '15', nombre: 'Lima' }], provincias: [{ codigo: '1501', departamento: '15', nombre: 'Lima' }],
    distritos: [
      { codigo: '150101', provincia: '1501', nombre: 'Lima', lat: -12.046, lng: -77.043 },
      { codigo: '150122', provincia: '1501', nombre: 'Miraflores', lat: -12.1216, lng: -77.0291 },
      { codigo: '150130', provincia: '1501', nombre: 'San Isidro', lat: -12.0977, lng: -77.0365 },
    ],
  });

  it('matchDistrict: seguro cerca del centro, dudoso en el límite, nada si está lejos', () => {
    expect(matchDistrict(tree, { lat: -12.1216, lng: -77.0291 })).toMatchObject({ certain: true });
    expect(matchDistrict(tree, { lat: -12.1216, lng: -77.0291 })!.district.nombre).toBe('Miraflores');
    const limit = matchDistrict(tree, { lat: -12.1096, lng: -77.0328 })!;
    expect(limit.certain).toBe(false);
    expect(matchDistrict(tree, { lat: 40, lng: 10 })).toBeNull();
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 0 })).toBe(0);
  });

  it('zc-chart: columns arma una serie de barras por cada serie y tiene leyenda', () => {
    const theme = { palette: ['#1', '#2', '#3', '#4', '#5', '#6'], text: '#0', muted: '#0', border: '#0', surface: '#0', surface3: '#0', font: 'x', success: '#0', danger: '#0' };
    const data = { categories: ['A', 'B'], series: [{ name: '2025', values: [1, 2] }, { name: '2026', values: [3, 4] }] };
    const opt = buildChartOption('columns', data, { theme, narrow: false, format: String, totalLabel: '', reducedMotion: true }, 'es') as { series: { type: string; stack?: string }[] };
    expect(opt.series.map(s => s.type)).toEqual(['bar', 'bar']);
    expect(opt.series.every(s => s.stack === undefined)).toBe(true);
    expect(chartLegend('columns', data).map(l => l.name)).toEqual(['2025', '2026']);
  });
});

import { AudiencePickerComponent, EMPTY_AUDIENCE } from '@zonacards/ui/audience-picker';
import { BulkImportComponent } from '@zonacards/ui/bulk-import';
import { ImageAssignComponent } from '@zonacards/ui/image-assign';

describe('tanda C · componentes', () => {
  beforeEach(() => { (URL as unknown as { createObjectURL: () => string }).createObjectURL = () => 'blob:x'; (URL as unknown as { revokeObjectURL: () => void }).revokeObjectURL = () => undefined; });

  it('zc-image-assign: asigna por ID, deja las dudas por resolver y guarda solo las resueltas', async () => {
    TestBed.configureTestingModule({ imports: [transloco] });
    const f = TestBed.createComponent(ImageAssignComponent);
    f.componentRef.setInput('targets', [{ id: 125, name: 'Café Central' }, { id: 126, name: 'Café del Parque' }, { id: 502, name: 'Farmacia Norte' }]);
    await f.whenStable();
    const saved: unknown[] = [];
    f.componentInstance.saved.subscribe(v => saved.push(...v));
    const file = (n: string) => new File(['x'], n, { type: 'image/png' });
    f.componentInstance.onAdded([{ id: 'u1', file: file('125.png') }, { id: 'u2', file: file('cafe.png') }, { id: 'u3', file: file('IMG_1.png') }]);
    await f.whenStable();
    expect(f.componentInstance.assigned().length).toBe(1);
    expect(f.componentInstance.pending().length).toBe(2);
    expect(f.componentInstance.withoutImage().map(t => t.id)).toEqual([126, 502]);
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Por resolver');
    expect(el.textContent!.indexOf('Por resolver')).toBeLessThan(el.textContent!.indexOf('Asignadas'));
    const doubt = f.componentInstance.pending().find(r => r.file.name === 'cafe.png')!;
    f.componentInstance.assign(doubt.id, doubt.match.options![0]);
    expect(f.componentInstance.assigned().length).toBe(2);
    f.componentInstance.save();
    expect(saved.length).toBe(2);
    expect(f.componentInstance.pending().length).toBe(1);
  });

  it('zc-audience-picker: el total no repite y los chips muestran 8 con «Ver más»', async () => {
    TestBed.configureTestingModule({ imports: [transloco] });
    const f = TestBed.createComponent(AudiencePickerComponent);
    f.componentRef.setInput('groups', [{ id: 'a', label: 'A', memberIds: ['1', '2'] }]);
    f.componentRef.setInput('search', () => []);
    await f.whenStable();
    f.componentInstance.toggleGroup('a', true);
    for (let i = 0; i < 10; i++) f.componentInstance.addPerson({ value: 'p' + i, label: 'P' + i });
    f.componentInstance.addPerson({ value: '1', label: 'Uno' });
    await f.whenStable();
    expect(f.componentInstance.summary()).toEqual({ total: 12, repeated: 1 });
    expect(f.componentInstance.shownPeople().length).toBe(8);
    expect(f.componentInstance.hiddenPeople()).toBe(3);
    expect(f.componentInstance.value().groupIds).toEqual(['a']);
    expect(EMPTY_AUDIENCE.people).toEqual([]);
  });

  it('zc-bulk-import en actualizar: cuenta nuevos, cambios e iguales y entrega solo lo que cambia', async () => {
    TestBed.configureTestingModule({ imports: [transloco] });
    const f = TestBed.createComponent(BulkImportComponent);
    f.componentRef.setInput('mode', 'update');
    f.componentRef.setInput('columns', [{ key: 'id', title: 'ID', type: 'integer', help: '', example: 1 }, { key: 'nombre', title: 'Nombre', type: 'text', help: '', example: 'A' }]);
    f.componentRef.setInput('existing', [{ id: 1, nombre: 'Ana' }, { id: 2, nombre: 'Luis' }]);
    await f.whenStable();
    const out: unknown[] = [];
    f.componentInstance.imported.subscribe(v => out.push(v));
    const csv = new File(['ID,Nombre\n1,Ana\n2,Luisa\n'], 'a.csv', { type: 'text/csv' });
    await f.componentInstance.onAdded([{ id: 'u', file: csv }]);
    await f.whenStable();
    expect(f.componentInstance.diff()!.counts).toMatchObject({ changed: 1, same: 1, unknown: 0 });
    expect((f.nativeElement as HTMLElement).textContent).toContain('Luisa');
    f.componentInstance.confirm();
    expect(out[0]).toEqual([{ id: 2, nombre: 'Luisa' }]);
  });
});
