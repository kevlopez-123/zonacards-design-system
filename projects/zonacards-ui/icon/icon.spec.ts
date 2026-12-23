import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { IconComponent } from './icon.component';
import { ICONS, IconName } from './icon-registry.generated';

@Component({
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-icon id="a" [name]="name()" /><zc-icon id="b" name="s:gift" [size]="32" />`,
})
class Host {
  name = signal<IconName>('s:box');
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { f, q };
}

describe('zc-icon', () => {
  it('dibuja el svg del registro con su viewBox y es decorativo (aria-hidden)', () => {
    const { q } = setup();
    const svg = q('a').querySelector('svg')!;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute('viewBox')).toBe(`0 0 ${ICONS['s:box'].w} ${ICONS['s:box'].h}`);
    expect(svg.getAttribute('focusable')).toBe('false');
    expect(q('a').getAttribute('aria-hidden')).toBe('true');
  });

  it('el tamaño por defecto es 20 px y se puede pedir 16, 24 o 32', () => {
    const { q } = setup();
    expect(q('a').style.width).toBe('20px');
    expect(q('b').style.width).toBe('32px');
    expect(q('b').style.height).toBe('32px');
  });

  it('al cambiar el nombre cambia el dibujo', () => {
    const { f, q } = setup();
    const before = q('a').innerHTML;
    f.componentInstance.name.set('s:gift');
    f.detectChanges();
    expect(q('a').innerHTML).not.toBe(before);
  });

  it('el registro trae los dos juegos: Solar (s:) y Lucide (l:)', () => {
    const names = Object.keys(ICONS);
    expect(names.some((n) => n.startsWith('s:'))).toBe(true);
    expect(names.some((n) => n.startsWith('l:'))).toBe(true);
    expect(names.every((n) => /^[sl]:/.test(n))).toBe(true);
  });
});
