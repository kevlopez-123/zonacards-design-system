import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { describe, expect, it } from 'vitest';
import { BreadcrumbsComponent, Crumb } from './breadcrumbs.component';

const SHORT: Crumb[] = [
  { label: 'Inicio', link: '/inicio' },
  { label: 'Lotes', link: '/lotes' },
  { label: '#02829' },
];
const LONG: Crumb[] = [
  { label: 'Inicio', link: '/inicio' },
  { label: 'Clientes', link: '/clientes' },
  { label: 'Interbank', link: '/clientes/1' },
  { label: 'Lotes', link: '/lotes' },
  { label: '#02829' },
];

@Component({
  imports: [BreadcrumbsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-breadcrumbs [items]="items()" />`,
})
class Host {
  items = signal<Crumb[]>(SHORT);
}

async function setup() {
  TestBed.configureTestingModule({
    providers: [provideRouter([])],
    imports: [
      TranslocoTestingModule.forRoot({
        langs: {
          es: { ui: { migas: 'Ruta de navegación', mostrarRuta: 'Mostrar la ruta completa' } },
        },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        preloadLangs: true,
      }),
    ],
  });
  const f = TestBed.createComponent(Host);
  await f.whenStable();
  f.detectChanges();
  await f.whenStable();
  const el = f.nativeElement as HTMLElement;
  return { f, el, items: () => [...el.querySelectorAll('li')] as HTMLElement[] };
}

describe('zc-breadcrumbs', () => {
  it('es una navegación con nombre y una lista ordenada', async () => {
    const { el } = await setup();
    expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Ruta de navegación');
    expect(el.querySelector('ol')).toBeTruthy();
  });

  it('el último elemento es la página actual: aria-current="page" y sin enlace', async () => {
    const { el } = await setup();
    const current = el.querySelector('[aria-current="page"]') as HTMLElement;
    expect(current.textContent).toContain('#02829');
    expect(current.tagName).toBe('SPAN');
    expect(el.querySelectorAll('a').length).toBe(2);
  });

  it('el primero lleva el ícono de inicio', async () => {
    const { el } = await setup();
    expect(el.querySelector('a zc-icon')).toBeTruthy();
  });

  it('con 3 niveles o menos no hay botón «…»', async () => {
    const { el } = await setup();
    expect(el.querySelector('button')).toBeNull();
  });

  it('con más de 3 niveles aparece «…» (en móvil) que muestra la ruta completa al pulsarlo', async () => {
    const { f, el } = await setup();
    f.componentInstance.items.set(LONG);
    f.detectChanges();
    const more = el.querySelector('button') as HTMLButtonElement;
    expect(more.textContent?.trim()).toBe('…');
    expect(more.getAttribute('aria-label')).toBe('Mostrar la ruta completa');
    // Los niveles del medio quedan ocultos en móvil (max-md:hidden) hasta expandir.
    expect((el.querySelectorAll('li')[1] as HTMLElement).className).toContain('md:hidden');
    more.click();
    f.detectChanges();
    expect(el.querySelector('button')).toBeNull();
    expect(
      [...el.querySelectorAll('li')].some((li) => li.className.includes('max-md:hidden')),
    ).toBe(false);
  });
});
