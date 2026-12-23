import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { describe, expect, it } from 'vitest';
import { FieldComponent, InputDirective } from './field.component';

@Component({
  imports: [FieldComponent, InputDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-field
      id="f"
      label="Correo"
      hint="Usa tu correo de trabajo"
      [error]="error()"
      [required]="required()"
    >
      <input zcInput />
    </zc-field>
    <zc-field id="g" label="Nombre"><input zcInput /></zc-field>`,
})
class Host {
  error = signal<string | null>(null);
  required = signal(false);
}

@Component({
  imports: [FieldComponent, InputDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-field label="X" reserve="compact"><input zcInput /></zc-field>`,
})
class CompactHost {}

async function setup() {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es: { comun: { obligatorio: 'obligatorio', masInfo: 'Más información' } } },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        preloadLangs: true,
      }),
    ],
  });
  const f = TestBed.createComponent(Host);
  await f.whenStable();
  f.detectChanges();
  await f.whenStable();
  const el = f.nativeElement as HTMLElement;
  const input = (id: string) => el.querySelector(`#${id} input`) as HTMLInputElement;
  return { f, el, input, field: (id: string) => el.querySelector('#' + id) as HTMLElement };
}

describe('zc-field', () => {
  it('conecta la etiqueta con el control (for/id) y el mensaje con aria-describedby', async () => {
    const { field, input } = await setup();
    const label = field('f').querySelector('label')!;
    expect(input('f').id).toBeTruthy();
    expect(label.getAttribute('for')).toBe(input('f').id);
    const msg = field('f').querySelector('p')!;
    expect(input('f').getAttribute('aria-describedby')).toBe(msg.id);
    expect(msg.textContent).toContain('Usa tu correo de trabajo');
  });

  it('cada campo tiene su propio id (dos campos no se pisan)', async () => {
    const { input } = await setup();
    expect(input('f').id).not.toBe(input('g').id);
  });

  it('un error marca el control inválido y reemplaza la ayuda por el mensaje, en rojo', async () => {
    const { f, field, input } = await setup();
    expect(input('f').hasAttribute('aria-invalid')).toBe(false);
    f.componentInstance.error.set('Escribe un correo válido');
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(input('f').getAttribute('aria-invalid')).toBe('true');
    const msg = field('f').querySelector('p')!;
    expect(msg.textContent).toContain('Escribe un correo válido');
    expect(msg.classList.contains('text-danger')).toBe(true);
    expect(msg.getAttribute('aria-live')).toBe('polite');
    f.componentInstance.error.set(null);
    f.detectChanges();
    expect(input('f').hasAttribute('aria-invalid')).toBe(false);
  });

  it('obligatorio lo dice con asterisco visual y con texto para lectores de pantalla', async () => {
    const { f, field, input } = await setup();
    f.componentInstance.required.set(true);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(input('f').getAttribute('aria-required')).toBe('true');
    const label = field('f').querySelector('label')!;
    expect(label.querySelector('[aria-hidden="true"]')?.textContent).toContain('*');
    expect(label.querySelector('.sr-only')?.textContent).toContain('obligatorio');
  });

  it("reserve='compact' reserva una línea corta para el mensaje", async () => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: { comun: {} } },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
          preloadLangs: true,
        }),
      ],
    });
    const f = TestBed.createComponent(CompactHost);
    await f.whenStable();
    f.detectChanges();
    const p = (f.nativeElement as HTMLElement).querySelector('p')!;
    expect(p.classList.contains('min-h-3')).toBe(true);
    expect(p.classList.contains('min-h-5')).toBe(false);
  });
});
