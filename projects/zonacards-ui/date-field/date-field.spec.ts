import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { DateFieldComponent } from './date-field.component';
import { DateTimeFieldComponent } from '@zonacards/ui/datetime-field';

@Component({
  imports: [DateFieldComponent, DateTimeFieldComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-date-field [min]="min()" [keep]="keep()" /><zc-datetime-field
      [min]="min()"
      [keep]="keepDt()"
    />`,
})
class Host {
  min = signal<string | null>('2026-03-10');
  keep = signal<string | null>('2026-01-05');
  keepDt = signal<string | null>('2026-01-05T08:00');
}

describe('zc-date-field · keep (P8)', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { es: { ui: {} } },
          translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
          preloadLangs: true,
        }),
      ],
    }),
  );

  async function setup() {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    return {
      f,
      date: f.debugElement.children[0].componentInstance as DateFieldComponent,
      dt: f.debugElement.children[1].componentInstance as DateTimeFieldComponent,
    };
  }

  it('una fecha guardada pasada es seleccionable; los días entre ella y min siguen apagados', async () => {
    const { date } = await setup();
    expect(date.effMin()).toBe('2026-01-05');
    expect(date.isOff('2026-01-05')).toBe(false);
    expect(date.isOff('2026-01-04')).toBe(true);
    expect(date.isOff('2026-02-01')).toBe(true);
    expect(date.isOff('2026-03-09')).toBe(true);
    expect(date.isOff('2026-03-10')).toBe(false);
  });

  it('sin keep, o con keep dentro del rango, nada cambia', async () => {
    const { f, date } = await setup();
    f.componentInstance.keep.set(null);
    await f.whenStable();
    expect(date.effMin()).toBe('2026-03-10');
    expect(date.isOff('2026-01-05')).toBe(true);
    f.componentInstance.keep.set('2026-04-01');
    await f.whenStable();
    expect(date.effMin()).toBe('2026-03-10');
  });

  it('zc-datetime-field pasa el día de keep al campo de fecha', async () => {
    const { f, dt } = await setup();
    const inner = f.debugElement.children[1].query(
      (e) => e.componentInstance instanceof DateFieldComponent,
    ).componentInstance as DateFieldComponent;
    expect(inner.keep()).toBe('2026-01-05');
    expect(inner.isOff('2026-01-05')).toBe(false);
    expect(dt.keep()).toBe('2026-01-05T08:00');
  });
});
