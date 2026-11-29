import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { DateStripComponent } from './date-strip.component';

@Component({
  imports: [DateStripComponent],
  template: `<zc-date-strip [(value)]="value" min="2026-11-29" max="2026-12-20" [days]="5" [unavailable]="off" />`,
})
class Host {
  value = signal<string | null>(null);
  off = (d: string) => d === '2026-12-02';
}

describe('zc-date-strip', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [TranslocoTestingModule.forRoot({ langs: { es: { ui: { diasAnteriores: 'Días anteriores', diasSiguientes: 'Días siguientes', elegirFecha: 'Elegir fecha' } } }, translocoConfig: { availableLangs: ['es'], defaultLang: 'es' }, preloadLangs: true })],
  }));

  const day = (root: HTMLElement, iso: string) => root.querySelector(`[data-day="${iso}"]`) as HTMLButtonElement;
  const nav = (root: HTMLElement, label: string) => root.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;

  it('muestra los días pedidos, elige uno y deshabilita los no disponibles', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    expect(root.querySelectorAll('[role="option"]').length).toBe(5);
    expect(day(root, '2026-12-02').disabled).toBe(true);
    day(root, '2026-12-01').click();
    await f.whenStable();
    expect(f.componentInstance.value()).toBe('2026-12-01');
    expect(day(root, '2026-12-01').getAttribute('aria-selected')).toBe('true');
  });

  it('las flechas avanzan de a la cantidad de días y se bloquean en los límites', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    const root = f.nativeElement as HTMLElement;
    expect(nav(root, 'Días anteriores').disabled).toBe(true);
    nav(root, 'Días siguientes').click();
    await f.whenStable();
    expect(day(root, '2026-12-04')).toBeTruthy();
    expect(day(root, '2026-11-29')).toBeNull();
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
    expect(f.componentInstance.value()).toBe('2026-11-30');
  });
});
