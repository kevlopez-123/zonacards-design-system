import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { AlertActionsComponent, AlertComponent } from '@zonacards/ui/alert';
import { RadioComponent, RadioGroupComponent } from '@zonacards/ui/radio';

const transloco = TranslocoTestingModule.forRoot({
  langs: { es: { comun: { obligatorio: 'obligatorio' } } },
  translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
  preloadLangs: true,
});

@Component({
  imports: [RadioGroupComponent, RadioComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-radio-group label="Tipo de envío" [required]="true" [hint]="hint" [error]="error()" variant="card">
    <zc-radio value="a" description="Llega hoy">Rápido</zc-radio>
    <zc-radio value="b" [disabled]="true">Normal</zc-radio>
  </zc-radio-group>`,
})
class RadioHost {
  hint = 'Elige una opción';
  error = signal('');
}

@Component({
  imports: [AlertComponent, AlertActionsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-alert tone="warning" title="Aviso">
    Hay algo pendiente.
    <zc-alert-actions>
      @if (a()) { @if (b()) { <button id="resolver">Resolver</button> } }
    </zc-alert-actions>
  </zc-alert>`,
})
class AlertHost {
  a = signal(true);
  b = signal(true);
}

describe('zc-radio-group: obligatorio, ayuda y error', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [transloco] }));

  it('marca la etiqueta, muestra la ayuda y con error lo enlaza y marca el grupo inválido', async () => {
    const f = TestBed.createComponent(RadioHost);
    await f.whenStable();
    const g = f.nativeElement.querySelector('zc-radio-group') as HTMLElement;
    expect(g.querySelector('[aria-hidden="true"]')?.textContent).toContain('*');
    const hint = g.querySelector('p') as HTMLElement;
    expect(hint.textContent).toContain('Elige una opción');
    expect(g.getAttribute('aria-describedby')).toBe(hint.id);
    expect(g.hasAttribute('aria-invalid')).toBe(false);

    f.componentInstance.error.set('Elige un tipo de envío');
    await f.whenStable();
    const err = g.querySelector('p') as HTMLElement;
    expect(err.textContent).toContain('Elige un tipo de envío');
    expect(g.getAttribute('aria-describedby')).toBe(err.id);
    expect(g.getAttribute('aria-invalid')).toBe('true');
  });

  it('una tarjeta desactivada se atenúa y, si estaba elegida, deja de verse como activa', async () => {
    const f = TestBed.createComponent(RadioHost);
    await f.whenStable();
    const labels = f.nativeElement.querySelectorAll('zc-radio > label') as NodeListOf<HTMLElement>;
    expect(labels[0].getAttribute('data-disabled')).not.toBe('true');
    expect(labels[1].getAttribute('data-disabled')).toBe('true');
    expect(labels[1].className).toContain('data-[disabled=true]:has-[:checked]:shadow-none');
  });
});

describe('zc-alert-actions', () => {
  it('lleva a la zona de acciones un botón que está dentro de @if anidados', async () => {
    const f = TestBed.createComponent(AlertHost);
    await f.whenStable();
    const btn = f.nativeElement.querySelector('#resolver') as HTMLElement;
    expect(btn).toBeTruthy();
    const zone = btn.closest('.mt-3');
    expect(zone).toBeTruthy();
    expect(btn.closest('span.break-words')).toBeNull();
    f.componentInstance.b.set(false);
    await f.whenStable();
    expect(f.nativeElement.querySelector('#resolver')).toBeNull();
  });
});

import { FieldComponent } from '@zonacards/ui/field';
describe('zc-field reserve="auto" (P19)', () => {
  it('el mensaje vacío sale del flujo y al haber error vuelve a ocupar su línea', async () => {
    @Component({ imports: [FieldComponent], changeDetection: ChangeDetectionStrategy.Eager, template: `<zc-field label="Nombre" reserve="auto" [error]="err()"><input /></zc-field>` })
    class H { err = signal<string | null>(null); }
    TestBed.configureTestingModule({ imports: [TranslocoTestingModule.forRoot({ langs: { es: {} }, translocoConfig: { availableLangs: ['es'], defaultLang: 'es' }, preloadLangs: true })] });
    const f = TestBed.createComponent(H);
    await f.whenStable();
    const p = f.nativeElement.querySelector('zc-field > p') as HTMLElement;
    expect(p.classList.contains('absolute')).toBe(true);
    f.componentInstance.err.set('Falta el nombre');
    await f.whenStable();
    expect(p.classList.contains('absolute')).toBe(false);
    expect(p.textContent).toContain('Falta el nombre');
  });
});

import { SheetStack } from '@zonacards/ui/core';
describe('SheetStack (P5)', () => {
  it('empuja, vuelve y cierra al vaciarse', () => {
    const s = new SheetStack<{ title: string }>();
    expect(s.isOpen()).toBe(false);
    s.open({ title: 'Evento X' }, null);
    s.push({ title: 'Inscripción de Ana' }, null);
    expect(s.depth()).toBe(2);
    expect(s.current()?.title).toBe('Inscripción de Ana');
    expect(s.backTo()?.title).toBe('Evento X');
    s.back();
    expect(s.current()?.title).toBe('Evento X');
    expect(s.backTo()).toBeUndefined();
    s.back();
    expect(s.isOpen()).toBe(false);
  });
  it('close vacía la pila y devuelve el foco al elemento que abrió el panel', async () => {
    const btn = document.createElement('button'); document.body.append(btn);
    const s = new SheetStack<string>();
    s.open('a', btn); s.push('b', null); s.close();
    await Promise.resolve();
    expect(s.depth()).toBe(0);
    expect(document.activeElement).toBe(btn);
    btn.remove();
  });
});

import { OverlayComponent } from '@zonacards/ui/overlay';
describe('zc-modal: margen inferior del pie', () => {
  it('es el mismo que el de los lados (24 px; 16 px en celular)', () => {
    TestBed.configureTestingModule({ imports: [TranslocoTestingModule.forRoot({ langs: { es: {} }, translocoConfig: { availableLangs: ['es'], defaultLang: 'es' }, preloadLangs: true })] });
    const f = TestBed.createComponent(OverlayComponent);
    f.componentRef.setInput('title', 'T');
    const cls = f.componentInstance.footClass();
    expect(cls).toContain('px-6');
    expect(cls).toContain('max-md:px-4');
    expect(cls).toContain('pb-6 max-md:pb-4');
  });
});
