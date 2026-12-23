import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { LocationPickerComponent } from './location-picker.component';

describe('zc-location-picker', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [TranslocoTestingModule.forRoot({
      langs: { es: { mol: { ubicacion: { escribir: 'Escribir coordenadas', usarMia: 'Usar mi ubicación', latitud: 'Latitud', longitud: 'Longitud', sinPunto: 'Sin punto', coordenadas: 'Coordenadas: {{coords}}' } } } },
      translocoConfig: { availableLangs: ['es'], defaultLang: 'es' }, preloadLangs: true,
    })],
  }));

  async function setup() {
    const f = TestBed.createComponent(LocationPickerComponent);
    f.componentRef.setInput('label', 'Punto de entrega');
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const btn = (t: string) => Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes(t)) as HTMLButtonElement;
    return { f, el, btn };
  }

  it('las coordenadas se muestran como texto y las cajas aparecen con "Escribir coordenadas"', async () => {
    const { f, el, btn } = await setup();
    expect(el.querySelectorAll('input').length).toBe(0);
    btn('Escribir coordenadas').click();
    await f.whenStable();
    expect(el.querySelectorAll('input').length).toBe(2);
  });

  it('"Usar mi ubicación" va sobre el mapa, antes de él', async () => {
    const { el, btn } = await setup();
    const map = el.querySelector('zc-geo-map')!;
    expect(btn('Usar mi ubicación').compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
