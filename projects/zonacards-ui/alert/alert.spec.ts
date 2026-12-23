import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { AlertActionDirective, AlertComponent, AlertTone } from './alert.component';

@Component({
  imports: [AlertComponent, AlertActionDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-alert id="a" [tone]="tone()" title="Stock bajo el mínimo"
      >Quedan 38 códigos.<button zcAlertAction id="act">Cargar lote</button></zc-alert
    >
    <zc-alert id="plain" title="Sin acciones">Texto.</zc-alert>`,
})
class Host {
  tone = signal<AlertTone>('warning');
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { f, q };
}

describe('zc-alert', () => {
  it('muestra ícono, título y texto: nunca solo color', () => {
    const { q } = setup();
    expect(q('a').querySelector('zc-icon')).toBeTruthy();
    expect(q('a').textContent).toContain('Stock bajo el mínimo');
    expect(q('a').textContent).toContain('Quedan 38 códigos.');
  });

  it('solo el error se anuncia de inmediato (role="alert"); el resto es role="status"', () => {
    const { f, q } = setup();
    for (const tone of ['info', 'success', 'warning'] as AlertTone[]) {
      f.componentInstance.tone.set(tone);
      f.detectChanges();
      expect(q('a').getAttribute('role'), tone).toBe('status');
    }
    f.componentInstance.tone.set('danger');
    f.detectChanges();
    expect(q('a').getAttribute('role')).toBe('alert');
  });

  it('cada tono usa sus tokens de borde, fondo y texto', () => {
    const { f, q } = setup();
    for (const tone of ['info', 'success', 'warning', 'danger'] as AlertTone[]) {
      f.componentInstance.tone.set(tone);
      f.detectChanges();
      const c = q('a').classList;
      expect(c.contains(`border-${tone}-bd`), tone).toBe(true);
      expect(c.contains(`bg-${tone}-bg`), tone).toBe(true);
      expect(c.contains(`text-${tone}`), tone).toBe(true);
    }
  });

  it('el tono por defecto es info', () => {
    const { q } = setup();
    expect(q('plain').classList.contains('bg-info-bg')).toBe(true);
    expect(q('plain').getAttribute('role')).toBe('status');
  });

  it('las acciones se proyectan en su propio bloque, que se oculta si está vacío', () => {
    const { q } = setup();
    expect(q('act').closest('div')?.classList.contains('empty:hidden')).toBe(true);
    expect(q('plain').querySelector('div.empty\\:hidden')?.children.length).toBe(0);
  });
});
