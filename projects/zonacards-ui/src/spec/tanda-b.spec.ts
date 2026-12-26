import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { recordActivityLook } from '@zonacards/ui/core';
import { EmailPreviewComponent } from '@zonacards/ui/email-preview';
import { LockedPreviewComponent } from '@zonacards/ui/locked-preview';
import { SelectComponent } from '@zonacards/ui/select';
import { StatGroupComponent, ZcStat } from '@zonacards/ui/stat-group';

const transloco = TranslocoTestingModule.forRoot({
  langs: {
    es: {
      ui: { soloPara: 'Solo para {{segmento}}', bloqueado: 'Contenido bloqueado', porGrupo: 'Elegir por grupo', correo: { para: 'Para', enviado: 'Enviado', asunto: 'Asunto', vistaPrevia: 'Vista previa del correo' } },
    },
  },
  translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
  preloadLangs: true,
});

const STATS: ZcStat[] = [
  { label: 'Emitidas', value: '1,200' },
  { label: 'Activadas', value: '980', hint: 'de 1,200' },
  { label: 'Canjeadas', value: '640' },
];

@Component({
  imports: [StatGroupComponent, LockedPreviewComponent, EmailPreviewComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <zc-stat-group title="Resumen" [stats]="stats"><button zcStatAction id="ficha">Ver ficha</button></zc-stat-group>
    <zc-locked-preview segment="clientes Gold"><img alt="" src="data:," id="img" /></zc-locked-preview>
    <zc-email-preview [to]="['ana@empresa.com', 'luis@empresa.com']" sent="12 dic 2026" subject="Tu gift card" html="<p>Hola <strong>Ana</strong></p><script>alert(1)</script>" />`,
})
class Host {
  stats = STATS;
}

@Component({
  imports: [SelectComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-select ariaLabel="Locales" [multiple]="true" [options]="opts" [(value)]="value" />`,
})
class SelectHost {
  readonly sel = viewChild.required(SelectComponent);
  value = signal<string[] | string | null>(['lima-1']);
  opts = [
    { value: 'lima-1', label: 'Lima 1', group: 'Lima' },
    { value: 'lima-2', label: 'Lima 2', group: 'Lima' },
    { value: 'cusco-1', label: 'Cusco 1', group: 'Cusco' },
    { value: 'cusco-x', label: 'Cusco cerrado', group: 'Cusco', disabled: true },
  ];
}

describe('tanda B', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [transloco] }));

  it('zc-stat-group: una lista de cifras con su acción junto al título', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const g = f.nativeElement.querySelector('zc-stat-group') as HTMLElement;
    expect(g.querySelectorAll('dt').length).toBe(3);
    expect(g.querySelector('dd')?.textContent?.trim()).toBe('1,200');
    expect(g.querySelector('h3')?.textContent).toContain('Resumen');
    expect(g.querySelector('h3')!.parentElement!.contains(g.querySelector('#ficha'))).toBe(true);
    // 3 cifras: la franja usa 3 columnas, no 4.
    expect((g.querySelector('dl') as HTMLElement).style.getPropertyValue('--zc-stat-cols')).toContain('repeat(3');
  });

  it('zc-locked-preview: dice para quién es y deja el contenido inerte', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const p = f.nativeElement.querySelector('zc-locked-preview') as HTMLElement;
    expect(p.textContent).toContain('Solo para clientes Gold');
    expect(p.querySelector('#img')!.closest('[inert]')).toBeTruthy();
  });

  it('zc-email-preview: destinatarios, asunto y cuerpo saneado', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const e = f.nativeElement.querySelector('zc-email-preview') as HTMLElement;
    expect(e.textContent).toContain('ana@empresa.com, luis@empresa.com');
    expect(e.textContent).toContain('Tu gift card');
    expect(e.querySelector('strong')?.textContent).toBe('Ana');
    expect(e.querySelector('script')).toBeNull();
  });

  it('recordActivityLook: un solo estado, con prioridad', () => {
    expect(recordActivityLook({ active: true }).key).toBe('activo');
    expect(recordActivityLook({ active: false, hiddenBy: 'marca inactiva', soldOut: true }).key).toBe('inactivo');
    const hidden = recordActivityLook({ active: true, hiddenBy: 'marca inactiva', pending: true, soldOut: true });
    expect(hidden.key).toBe('oculto');
    expect(hidden.labelParams).toEqual({ por: 'marca inactiva' });
    expect(recordActivityLook({ active: true, pending: true, soldOut: true }).key).toBe('invitado');
    expect(recordActivityLook({ active: true, soldOut: true }).key).toBe('sinStock');
  });

  it('zc-select múltiple: un botón por grupo marca o desmarca sus opciones (sin las deshabilitadas)', async () => {
    const f = TestBed.createComponent(SelectHost);
    await f.whenStable();
    const sel = f.componentInstance.sel();
    expect(sel.groupButtons().map((g) => [g.name, g.total, g.all])).toEqual([['Lima', 2, false], ['Cusco', 1, false]]);
    sel.toggleGroup('Lima');
    expect(f.componentInstance.value()).toEqual(['lima-1', 'lima-2']);
    expect(sel.groupButtons()[0].all).toBe(true);
    sel.toggleGroup('Cusco');
    expect(f.componentInstance.value()).toEqual(['lima-1', 'lima-2', 'cusco-1']);
    sel.toggleGroup('Lima');
    expect(f.componentInstance.value()).toEqual(['cusco-1']);
  });
});
