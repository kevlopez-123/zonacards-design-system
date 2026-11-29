import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { KpiComponent } from './kpi.component';

@Component({
  imports: [KpiComponent],
  template: `
    <zc-kpi id="info" label="Emitidas" [value]="12480" icon="s:gift" />
    <zc-kpi id="filter" label="Activados" value="132" [filter]="true" [(pressed)]="on" />
    <zc-kpi id="up" label="Redención" value="73 %" [delta]="8.2" deltaLabel="vs. mes anterior" />
    <zc-kpi id="down" label="Fallos" value="4" [delta]="-12.5" />
    <zc-kpi id="inv" label="Por vencer" value="1,204" [delta]="5" [invert]="true" />
    <zc-kpi id="trend" label="Valor" value="S/ 1.24 M" [delta]="5.1" [trend]="[1, 2, 3]" />`,
})
class Host { on = signal(false); }

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { f, q };
}

describe('zc-kpi', () => {
  it('sin filtro solo informa: tarjeta con etiqueta y valor, sin botón', () => {
    const { q } = setup();
    expect(q('info').querySelector('button')).toBeNull();
    expect(q('info').textContent).toContain('Emitidas');
    expect(q('info').textContent).toContain('12480');
    expect(q('info').querySelector('zc-icon')).toBeTruthy();
  });

  it('con filtro es un botón con aria-pressed que se alterna al pulsar y actualiza el model', () => {
    const { f, q } = setup();
    const b = q('filter').querySelector('button') as HTMLButtonElement;
    expect(b.getAttribute('aria-pressed')).toBe('false');
    b.click(); f.detectChanges();
    expect(f.componentInstance.on()).toBe(true);
    expect(b.getAttribute('aria-pressed')).toBe('true');
    b.click(); f.detectChanges();
    expect(f.componentInstance.on()).toBe(false);
  });

  it('la variación lleva signo, ícono y texto: nunca solo color', () => {
    const { q } = setup();
    expect(q('up').textContent).toMatch(/\+8[.,]2\s?%/);
    expect(q('up').textContent).toContain('vs. mes anterior');
    expect(q('up').querySelector('zc-icon[ng-reflect-name="l:trending-up"], zc-icon')).toBeTruthy();
    expect(q('down').textContent).toMatch(/−12[.,]5\s?%/);
  });

  it('subir es bueno (verde) y bajar es malo (rojo), y `invert` los cambia', () => {
    const { q } = setup();
    expect(q('up').innerHTML).toContain('text-success');
    expect(q('down').innerHTML).toContain('text-danger');
    expect(q('inv').innerHTML).toContain('text-danger');
    expect(q('inv').innerHTML).not.toContain('text-success');
  });

  it('con tendencia dibuja el sparkline y la variación pasa a píldora', () => {
    const { q } = setup();
    expect(q('trend').querySelector('zc-sparkline')).toBeTruthy();
    expect(q('trend').innerHTML).toContain('rounded-full');
  });
});
