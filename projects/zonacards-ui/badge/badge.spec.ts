import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { Tone } from '@zonacards/ui/core';
import { BadgeComponent } from './badge.component';

@Component({
  imports: [BadgeComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-badge id="plain">Borrador</zc-badge>
    <zc-badge id="tone" [tone]="tone()" icon="s:check-circle">Activo</zc-badge>`,
})
class Host {
  tone = signal<Tone>('success');
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { f, q };
}

describe('zc-badge', () => {
  it('sin tono es neutro y sin ícono', () => {
    const { q } = setup();
    expect(q('plain').classList.contains('bg-neutral-bg')).toBe(true);
    expect(q('plain').querySelector('zc-icon')).toBeNull();
    expect(q('plain').textContent).toContain('Borrador');
  });

  it('el estado es ícono más texto, nunca solo color', () => {
    const { q } = setup();
    expect(q('tone').querySelector('zc-icon')).toBeTruthy();
    expect(q('tone').textContent).toContain('Activo');
  });

  it('cada tono usa sus tokens de fondo, texto y borde, y cambia al vuelo', () => {
    const { f, q } = setup();
    const tones: Tone[] = ['success', 'warning', 'danger', 'info', 'accent', 'neutral'];
    for (const t of tones) {
      f.componentInstance.tone.set(t);
      f.detectChanges();
      const c = q('tone').classList;
      expect(c.contains(`bg-${t}-bg`), t).toBe(true);
      expect(c.contains(`text-${t}`), t).toBe(true);
      expect(c.contains(`border-${t}-bd`), t).toBe(true);
    }
  });
});
