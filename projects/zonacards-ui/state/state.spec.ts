import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { describe, expect, it } from 'vitest';
import { StateComponent } from './state.component';

@Component({
  imports: [StateComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-state id="empty" title="Aún no hay lotes" text="Crea el primero." icon="s:box"
      ><button id="act">Nuevo lote</button></zc-state
    >
    <zc-state
      id="err"
      kind="error"
      title="No se pudieron cargar los lotes"
      text="El servicio no respondió."
      reference="ZC-91C0-7F2A"
    />
    <zc-state id="det" kind="error" title="Error" [details]="details" reference="ZC-1" />
    <zc-state id="min" title="Sin acceso" />`,
})
class Host {
  details = { code: 'E-500', service: 'lotes', date: '2026-11-28 10:00' };
}

async function setup() {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: {
          es: {
            comun: { referencia: 'Referencia' },
            org: {
              verDetallesTecnicos: 'Ver detalles técnicos',
              codigo: 'Código',
              servicio: 'Servicio',
              fecha: 'Fecha',
              copiarDetalles: 'Copiar detalles',
            },
          },
        },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        preloadLangs: true,
      }),
    ],
  });
  const f = TestBed.createComponent(Host);
  await f.whenStable();
  f.detectChanges();
  await f.whenStable();
  const q = (id: string) => (f.nativeElement as HTMLElement).querySelector('#' + id) as HTMLElement;
  return { f, q };
}

describe('zc-state', () => {
  it('dice qué pasó (título), por qué (texto) y ofrece una salida (la acción proyectada)', async () => {
    const { q } = await setup();
    expect(q('empty').querySelector('h3')?.textContent).toContain('Aún no hay lotes');
    expect(q('empty').textContent).toContain('Crea el primero.');
    expect(q('act').textContent).toContain('Nuevo lote');
    expect(q('empty').hasAttribute('role')).toBe(false);
  });

  it('un error se anuncia (role="alert") y muestra la referencia para soporte', async () => {
    const { q } = await setup();
    expect(q('err').getAttribute('role')).toBe('alert');
    expect(q('err').textContent).toContain('Referencia');
    expect(q('err').textContent).toContain('ZC-91C0-7F2A');
  });

  it('el texto y la referencia son opcionales: sin ellos no se dibujan', async () => {
    const { q } = await setup();
    expect(q('min').querySelector('p')).toBeNull();
    expect(q('min').textContent).not.toContain('Referencia');
  });

  it('los detalles técnicos se despliegan con aria-expanded y traen código, servicio y fecha', async () => {
    const { f, q } = await setup();
    const toggle = q('det').querySelector('button[aria-expanded]') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(q('det').querySelector('dl')).toBeNull();
    toggle.click();
    f.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const dl = q('det').querySelector('dl')!;
    expect(dl.textContent).toContain('E-500');
    expect(dl.textContent).toContain('lotes');
    expect(dl.textContent).toContain('2026-11-28 10:00');
    expect(toggle.getAttribute('aria-controls')).toBe(
      q('det').querySelector('[id^="zc-state-"]')!.id,
    );
  });

  it('nunca muestra un stack trace: solo los datos que se pasan', async () => {
    const { f, q } = await setup();
    (q('det').querySelector('button[aria-expanded]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(q('det').textContent).not.toMatch(/at\s+\w+\s*\(|Error:/);
  });
});
