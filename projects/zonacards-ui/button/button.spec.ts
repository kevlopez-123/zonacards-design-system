import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ButtonDirective, buttonVariants } from './button.directive';

@Component({
  imports: [ButtonDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <button zcButton id="default">Crear lote</button>
    <button zcButton id="outline" variant="outline" size="sm" [block]="true" class="mt-2">
      Cancelar
    </button>
    <button zcButton id="load" [loading]="loading()" [type]="'submit'">Guardar</button>
    <a zcButton id="link" variant="link" href="/lotes">Ver lotes</a>`,
})
class Host {
  loading = signal(false);
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { f, q };
}

describe('zcButton', () => {
  it('por defecto es primario, mediano y type="button" (no envía un formulario sin querer)', () => {
    const { q } = setup();
    const b = q('default');
    expect(b.getAttribute('data-variant')).toBe('primary');
    expect(b.getAttribute('type')).toBe('button');
    expect(b.classList.contains('bg-primary')).toBe(true);
    expect(b.classList.contains('h-target')).toBe(true);
  });

  it('variante, tamaño y ancho completo cambian las clases; la clase propia se suma sin duplicar utilidades en conflicto', () => {
    const { q } = setup();
    const b = q('outline');
    expect(b.getAttribute('data-variant')).toBe('outline');
    expect(b.classList.contains('border-border-strong')).toBe(true);
    expect(b.classList.contains('h-target-sm')).toBe(true);
    expect(b.classList.contains('w-full')).toBe(true);
    expect(b.classList.contains('mt-2')).toBe(true);
    // `px-4` del tamaño sm y el `px-5` del md no conviven.
    expect(b.classList.contains('px-5')).toBe(false);
  });

  it('cargando marca aria-busy y deja de marcarlo al terminar', () => {
    const { f, q } = setup();
    expect(q('load').hasAttribute('aria-busy')).toBe(false);
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(q('load').getAttribute('aria-busy')).toBe('true');
    f.componentInstance.loading.set(false);
    f.detectChanges();
    expect(q('load').hasAttribute('aria-busy')).toBe(false);
    expect(q('load').getAttribute('type')).toBe('submit');
  });

  it('también funciona sobre un enlace', () => {
    const { q } = setup();
    expect(q('link').tagName).toBe('A');
    expect(q('link').classList.contains('underline')).toBe(true);
  });

  it('todo estado deshabilitado usa el token de opacidad, no un número suelto', () => {
    const classes = buttonVariants();
    expect(classes).toContain('disabled:opacity-(--opacity-disabled)');
    expect(classes).not.toMatch(/opacity-(45|50)\b/);
  });

  it('el estado pulsado usa el token de escala', () => {
    expect(buttonVariants()).toContain('active:enabled:scale-(--scale-pressed)');
  });
});
