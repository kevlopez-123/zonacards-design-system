import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { CardAsideDirective } from './card.component';
import { SectionCardComponent } from './section-card.component';

@Component({
  imports: [SectionCardComponent, CardAsideDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-section-card
      id="full"
      title="Contacto"
      icon="s:phone"
      [count]="count()"
      [level]="level()"
    >
      <button zcCardAside id="edit" aria-label="Editar contacto">Editar</button>
      <p id="body">Cuerpo</p>
    </zc-section-card>
    <zc-section-card id="plain" title="Sin ícono ni acción"><p>Texto</p></zc-section-card>
    <zc-section-card id="headless"><p>Solo cuerpo</p></zc-section-card>
    <zc-section-card id="named" label="Datos de pago"><p>Solo cuerpo</p></zc-section-card>
    <zc-section-card id="flush" title="Tabla" [flush]="true"><p>Fila</p></zc-section-card>`,
})
class Host {
  count = signal<string | number | null>(3);
  level = signal<2 | 3 | 4>(3);
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { f, q };
}

describe('zc-section-card', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: { mol: { tarjetaSeccion: { datos: 'Datos' } } } },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
          preloadLangs: true,
        }),
      ],
    }),
  );

  it('dibuja una región con encabezado (título, ícono) y el cuerpo proyectado', () => {
    const { q } = setup();
    const section = q('full').querySelector('section')!;
    expect(section.getAttribute('aria-label')).toBe('Contacto');
    const heading = q('full').querySelector('[role="heading"]')!;
    expect(heading.textContent).toContain('Contacto');
    expect(q('full').querySelector('zc-icon')).toBeTruthy();
    expect(q('full').querySelector('#body')!.textContent).toBe('Cuerpo');
  });

  it('el encabezado tiene banda, borde inferior y alto mínimo; la tarjeta usa la forma de marca', () => {
    const { q } = setup();
    const header = q('full').querySelector('section > div')!;
    expect(header.className).toContain('bg-surface-2');
    expect(header.className).toContain('border-b');
    expect(header.className).toContain('min-h-14');
    expect(q('full').querySelector('section')!.className).toContain('rounded-card');
    expect(q('full').querySelector('section')!.className).toContain('overflow-hidden');
  });

  it('la cantidad es opcional y acepta número (incluido 0) o texto', () => {
    const { f, q } = setup();
    const countOf = () => q('full').querySelector('[role="heading"] span')?.textContent?.trim();
    expect(countOf()).toBe('3');
    f.componentInstance.count.set(0);
    f.detectChanges();
    expect(countOf()).toBe('0');
    f.componentInstance.count.set('Desde el 12 mar');
    f.detectChanges();
    expect(countOf()).toBe('Desde el 12 mar');
    f.componentInstance.count.set(null);
    f.detectChanges();
    expect(countOf()).toBeUndefined();
  });

  it('sin ícono no dibuja el recuadro', () => {
    const { q } = setup();
    expect(q('plain').querySelector('zc-icon')).toBeNull();
  });

  it('el slot de acción cae dentro del encabezado, no en el cuerpo', () => {
    const { q } = setup();
    const header = q('full').querySelector('section > div')!;
    expect(header.contains(q('edit'))).toBe(true);
    expect(q('edit').getAttribute('aria-label')).toBe('Editar contacto');
  });

  it('el nivel del encabezado se puede cambiar', () => {
    const { f, q } = setup();
    expect(q('full').querySelector('[role="heading"]')!.getAttribute('aria-level')).toBe('3');
    f.componentInstance.level.set(2);
    f.detectChanges();
    expect(q('full').querySelector('[role="heading"]')!.getAttribute('aria-level')).toBe('2');
  });

  it('sin título oculta el encabezado y se nombra con label o con el texto traducido por defecto', () => {
    const { q } = setup();
    expect(q('headless').querySelector('section > div')!.className).toContain('hidden');
    expect(q('headless').querySelector('section')!.getAttribute('aria-label')).toBe('Datos');
    expect(q('named').querySelector('section')!.getAttribute('aria-label')).toBe('Datos de pago');
    expect(q('full').querySelector('section > div')!.className).not.toContain('hidden');
  });

  it('el cuerpo lleva el relleno del sistema salvo con flush', () => {
    const { q } = setup();
    expect(q('plain').querySelector('section > div:last-child')!.className).toContain(
      'p-(--space-card-inset)',
    );
    expect(q('flush').querySelector('section > div:last-child')!.className).not.toContain(
      'p-(--space-card-inset)',
    );
  });

  it('ocupa todo el alto de su celda en una grilla (el host es una grilla de una fila)', () => {
    const { q } = setup();
    expect(q('full').className).toContain('grid-rows-[minmax(0,1fr)]');
    expect(q('full').className).toContain('grid-cols-[minmax(0,1fr)]');
    expect(q('full').querySelector('section')!.className).toContain('flex-col');
  });

  it('los títulos largos se parten en lugar de desbordar', () => {
    const { q } = setup();
    expect(q('full').querySelector('[role="heading"]')!.className).toContain('break-words');
    expect(q('full').querySelector('[role="heading"]')!.className).toContain('min-w-0');
  });
});
