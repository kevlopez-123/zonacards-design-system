import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '@zonacards/ui/core';
import { DateStripComponent } from './date-strip.component';

// Fechas relativas a hoy: el componente arranca en hoy, así que fechas fijas dejan de servir cuando pasan.
const D0 = todayIso();
const d = (n: number) => addDays(D0, n);

@Component({
  imports: [DateStripComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-date-strip
    [(value)]="value"
    [min]="min"
    [max]="max"
    [days]="5"
    [unavailable]="off"
  />`,
})
class Host {
  value = signal<string | null>(null);
  min = D0;
  max = d(21);
  off = (x: string) => x === d(3);
}

describe('zc-date-strip', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: {
            es: {
              ui: {
                diasAnteriores: 'Días anteriores',
                diasSiguientes: 'Días siguientes',
                elegirFecha: 'Elegir fecha',
              },
            },
          },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
          preloadLangs: true,
        }),
      ],
    }),
  );

  const day = (root: HTMLElement, iso: string) =>
    root.querySelector(`[data-day="${iso}"]`) as HTMLButtonElement;
  const nav = (root: HTMLElement, label: string) =>
    root.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;

  it('muestra los días pedidos, elige uno y deshabilita los no disponibles', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelectorAll('[role="option"]').length).toBe(5);
    expect(day(root, d(3)).disabled).toBe(true);
    day(root, d(2)).click();
    await f.whenStable();
    expect(f.componentInstance.value()).toBe(d(2));
    expect(day(root, d(2)).getAttribute('aria-selected')).toBe('true');
  });

  it('las flechas avanzan de a la cantidad de días y se bloquean en los límites', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    expect(nav(root, 'Días anteriores').disabled).toBe(true);
    nav(root, 'Días siguientes').click();
    await f.whenStable();
    expect(day(root, d(5))).toBeTruthy();
    expect(day(root, d(0))).toBeNull();
    expect(nav(root, 'Días anteriores').disabled).toBe(false);
  });

  it('con el teclado, la flecha derecha mueve el foco y Enter elige', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    const list = root.querySelector('[role="listbox"]') as HTMLElement;
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await f.whenStable();
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await f.whenStable();
    expect(f.componentInstance.value()).toBe(d(1));
  });
});
