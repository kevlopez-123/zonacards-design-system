import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { describe, expect, it } from 'vitest';
import { PageHeaderComponent } from './page-header.component';

@Component({
  imports: [PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-page-header id="full" title="Lotes" [subtitle]="sub()" [crumbs]="crumbs">
      <span zcHeaderLead id="lead">logo</span>
      <span zcHeaderMeta id="meta">Activo</span>
      <button id="action">Nuevo lote</button>
    </zc-page-header>
    <zc-page-header id="min" title="Solo título" />
    <zc-page-header id="h2" title="Demostración" [level]="2" [live]="false" subtitle="x" />`,
})
class Host {
  sub = signal('144 de 1,240 lotes');
  crumbs = [
    { label: 'Inicio', link: '/inicio' },
    { label: 'Lotes', link: '/lotes' },
    { label: '#02829' },
  ];
}

async function setup() {
  TestBed.configureTestingModule({
    providers: [provideRouter([])],
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { ui: { migas: 'Ruta', mostrarRuta: 'Mostrar' } } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        preloadLangs: true,
      }),
    ],
  });
  const f = TestBed.createComponent(Host);
  await f.whenStable();
  f.detectChanges();
  await f.whenStable();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { f, q };
}

describe('zc-page-header', () => {
  it('el título es el h1 de la página', async () => {
    const { q } = await setup();
    expect(q('full').querySelector('h1')?.textContent).toContain('Lotes');
    expect(q('full').querySelectorAll('h1').length).toBe(1);
  });

  it('level=2 lo baja a h2 (demostraciones dentro del catálogo)', async () => {
    const { q } = await setup();
    expect(q('h2').querySelector('h1')).toBeNull();
    expect(q('h2').querySelector('h2')?.textContent).toContain('Demostración');
  });

  it('el subtítulo se anuncia al cambiar (aria-live="polite") salvo que live sea false', async () => {
    const { f, q } = await setup();
    const sub = q('full').querySelector('p')!;
    expect(sub.getAttribute('aria-live')).toBe('polite');
    expect(sub.textContent).toContain('144 de 1,240 lotes');
    f.componentInstance.sub.set('3 de 1,240 lotes');
    f.detectChanges();
    expect(q('full').querySelector('p')?.textContent).toContain('3 de 1,240 lotes');
    expect(q('h2').querySelector('p')?.hasAttribute('aria-live')).toBe(false);
  });

  it('las migas aparecen solo si hay (tres niveles) y sin ellas no se dibuja la navegación', async () => {
    const { q } = await setup();
    expect(q('full').querySelector('zc-breadcrumbs')).toBeTruthy();
    expect(q('min').querySelector('zc-breadcrumbs')).toBeNull();
  });

  it('proyecta el lead, los datos de apoyo y las acciones en su lugar', async () => {
    const { q } = await setup();
    expect(q('lead').parentElement?.className).toContain('shrink-0');
    expect(q('meta').parentElement?.className).toContain('flex-wrap');
    expect(q('action').textContent).toContain('Nuevo lote');
  });

  it('sin subtítulo no hay párrafo vacío', async () => {
    const { q } = await setup();
    expect(q('min').querySelector('p')).toBeNull();
  });
});
