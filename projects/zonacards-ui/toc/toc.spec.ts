import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { TocComponent } from './toc.component';

@Component({
  imports: [TocComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<article id="texto">
      <h2>Introducción</h2>
      <p>a</p>
      <h3>Cómo empezar</h3>
      <h2>Uso</h2>
      <h2>Uso</h2>
    </article>
    <zc-toc for="#texto" />`,
})
class Host {}

@Component({
  imports: [TocComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<article id="corto"><h2>Único</h2></article>
    <zc-toc for="#corto" />`,
})
class Short {}

describe('zc-toc', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: { ui: { enEstaPagina: 'En esta página', volverArriba: 'Volver arriba' } } },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
          preloadLangs: true,
        }),
      ],
    }),
  );

  it('lista los encabezados con id único y niveles, y trae Volver arriba', async () => {
    const f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    await f.whenStable();
    await new Promise((r) => setTimeout(r, 0));
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const links = [...root.querySelectorAll('nav a')] as HTMLAnchorElement[];
    expect(links.map((a) => a.textContent?.trim())).toEqual([
      'Introducción',
      'Cómo empezar',
      'Uso',
      'Uso',
    ]);
    const ids = links.map((a) => a.getAttribute('href')!.slice(1));
    expect(new Set(ids).size).toBe(4);
    expect(root.querySelector('nav')?.getAttribute('aria-label')).toBe('En esta página');
    expect(root.querySelector('nav button')?.textContent).toContain('Volver arriba');
    f.nativeElement.remove();
  });

  it('no dibuja nada con menos de dos encabezados', async () => {
    const f = TestBed.createComponent(Short);
    document.body.appendChild(f.nativeElement);
    await f.whenStable();
    await new Promise((r) => setTimeout(r, 0));
    await f.whenStable();
    expect((f.nativeElement as HTMLElement).querySelector('nav')).toBeNull();
    f.nativeElement.remove();
  });
});
