import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { zcValidators } from './validators';

describe('zcValidators', () => {
  it('teléfono: informa país, largo esperado y actual', () => {
    const c = new FormControl({ country: 'co', number: '987654321' }, zcValidators.phone());
    expect(c.errors).toEqual({ phoneLength: { country: 'Colombia', expected: 10, actual: 9 } });
    c.setValue({ country: 'co', number: '3001234567' });
    expect(c.valid).toBe(true);
  });

  it('documento: usa el país vigente del formulario', () => {
    let country: 'pe' | 'co' = 'pe';
    const c = new FormControl('20100047218', zcValidators.taxId(() => country));
    expect(c.valid).toBe(true);
    country = 'co';
    c.updateValueAndValidity();
    expect(c.errors?.['taxId'].type).toBe('NIT');
  });

  it('monto: positivo, decimales de la moneda y rango', () => {
    const c = new FormControl<number | null>(null, zcValidators.amount({ country: 'cl', min: 1000, max: 50000 }));
    expect(c.valid).toBe(true);
    c.setValue(0); expect(c.errors).toEqual({ amountPositive: true });
    c.setValue(1500.5); expect(c.errors).toEqual({ amountDecimals: { decimals: 0 } });
    c.setValue(500); expect(c.errors).toEqual({ amountRange: { min: 1000, max: 50000 } });
    c.setValue(10.15); c.setValidators(zcValidators.amount({ country: 'pe' })); c.updateValueAndValidity();
    expect(c.valid).toBe(true);
  });

  it('correos: formato y máximo', () => {
    const c = new FormControl(['a@b.pe', 'mal'], zcValidators.emails(2));
    expect(c.errors).toEqual({ emails: { invalid: 1 } });
    expect(new FormControl(['mal', 'peor'], zcValidators.emails(5)).errors).toEqual({ emailsN: { invalid: 2 } });
    c.setValue(['a@b.pe', 'c@d.pe', 'e@f.pe']);
    expect(c.errors).toEqual({ emailsMax: { max: 2 } });
  });

  it('fecha: formato, mínimo y máximo', () => {
    const c = new FormControl<string | null>('31/02/2026', zcValidators.date({ min: '2026-01-01', max: '2026-12-31' }));
    expect(c.errors).toEqual({ dateFormat: true });
    c.setValue('2025-12-31'); expect(c.errors).toEqual({ dateMin: { min: '01/01/2026' } });
    c.setValue('2026-06-01'); expect(c.valid).toBe(true);
  });

  it('periodo: completo, ordenado y con máximo de días', () => {
    const c = new FormControl<unknown>({ from: '2026-03-10', to: '2026-03-01' }, zcValidators.dateRange(31));
    expect(c.errors).toEqual({ rangeOrder: true });
    c.setValue({ from: '2026-01-01', to: '2026-03-01' }); expect(c.errors).toEqual({ rangeMax: { max: 31 } });
  });

  it('rango de horas: el error queda en "hasta" y se limpia al corregir', () => {
    const g = new FormGroup({ from: new FormControl('18:00'), to: new FormControl('09:00', zcValidators.time()) }, { validators: zcValidators.timeRange('from', 'to') });
    expect(g.controls.to.errors).toEqual({ timeOrder: { from: '18:00' } });
    g.controls.to.setValue('19:00');
    expect(g.controls.to.errors).toBeNull();
  });

  describe('P8 · fechas que no pueden haber pasado', () => {
    const today = '2026-03-10';
    it('date: hoy es válido, ayer no, y vacío o inválido se tratan aparte', () => {
      const v = zcValidators.date({ min: () => today });
      expect(new FormControl('2026-03-10', v).errors).toBeNull();
      expect(new FormControl('2026-03-09', v).errors).toEqual({ dateMin: { min: '10/03/2026' } });
      expect(new FormControl('', v).errors).toBeNull();
      expect(new FormControl(null, v).errors).toBeNull();
      expect(new FormControl('10/03', v).errors).toEqual({ dateFormat: true });
    });

    it('date: keep (valor o función) se respeta aunque haya pasado, otra fecha pasada no', () => {
      const c = new FormControl('2026-01-05', zcValidators.date({ min: today, keep: '2026-01-05' }));
      expect(c.errors).toBeNull();
      c.setValue('2026-01-06'); expect(c.errors).toEqual({ dateMin: { min: '10/03/2026' } });
      let saved: string | null = '2026-01-06';
      const f = new FormControl('2026-01-06', zcValidators.date({ min: today, keep: () => saved }));
      expect(f.errors).toBeNull();
      saved = null; f.updateValueAndValidity(); expect(f.errors).toEqual({ dateMin: { min: '10/03/2026' } });
    });

    it('date: keep también salva el máximo', () => {
      expect(new FormControl('2030-01-01', zcValidators.date({ max: today, keep: '2030-01-01' })).errors).toBeNull();
    });

    it('datetime: el minuto actual es válido y un minuto antes no', () => {
      const v = zcValidators.datetime({ min: () => '2026-03-10T15:30' });
      expect(new FormControl('2026-03-10T15:30', v).errors).toBeNull();
      expect(new FormControl('2026-03-10T15:29', v).errors).toEqual({ datetimeMin: { min: '10/03/2026 15:30' } });
      expect(new FormControl('2026-03-09T23:59', v).errors).toEqual({ datetimeMin: { min: '10/03/2026 15:30' } });
      expect(new FormControl('2026-03-10T15:31', v).errors).toBeNull();
    });

    it('datetime: máximo, keep, vacío y formato inválido', () => {
      expect(new FormControl('2026-03-12T00:00', zcValidators.datetime({ max: '2026-03-11T10:00' })).errors).toEqual({ datetimeMax: { max: '11/03/2026 10:00' } });
      expect(new FormControl('2026-01-01T08:00', zcValidators.datetime({ min: '2026-03-10T00:00', keep: '2026-01-01T08:00' })).errors).toBeNull();
      expect(new FormControl('2026-01-01T08:01', zcValidators.datetime({ min: '2026-03-10T00:00', keep: '2026-01-01T08:00' })).errors).toEqual({ datetimeMin: { min: '10/03/2026 00:00' } });
      expect(new FormControl('', zcValidators.datetime({ min: '2026-03-10T00:00' })).errors).toBeNull();
      expect(new FormControl('2026-03-10', zcValidators.datetime({ min: '2030-01-01T00:00' })).errors).toEqual({ dateFormat: true });
      expect(new FormControl('2026-03-10T25:00', zcValidators.datetime({ min: '2030-01-01T00:00' })).errors).toEqual({ dateFormat: true });
    });

    const pair = (from: string | null, to: string | null, inclusive?: boolean) =>
      new FormGroup({ from: new FormControl(from), to: new FormControl(to, zcValidators.date()) }, { validators: zcValidators.dateOrder('from', 'to', { inclusive }) });

    it('dateOrder inclusivo: el mismo día vale, un día antes pone el error en "to" y se limpia al corregir', () => {
      expect(pair('2026-03-10', '2026-03-10').controls.to.errors).toBeNull();
      const g = pair('2026-03-10', '2026-03-09');
      expect(g.controls.to.errors).toEqual({ dateOrder: { from: '10/03/2026' } });
      expect(g.controls.from.errors).toBeNull();
      g.controls.to.setValue('2026-03-11');
      expect(g.controls.to.errors).toBeNull();
      g.controls.from.setValue('2026-03-20'); // cambia el inicio: el grupo revalida el fin
      expect(g.controls.to.errors).toEqual({ dateOrder: { from: '20/03/2026' } });
    });

    it('dateOrder estricto: el mismo día falla con otro mensaje', () => {
      expect(pair('2026-03-10', '2026-03-10', false).controls.to.errors).toEqual({ dateOrderStrict: { from: '10/03/2026' } });
      expect(pair('2026-03-10', '2026-03-11', false).controls.to.errors).toBeNull();
    });

    it('dateOrder no dice nada con un lado vacío o inválido y conserva los errores propios del fin', () => {
      expect(pair(null, '2026-03-09').controls.to.errors).toBeNull();
      expect(pair('2026-03-10', '').controls.to.errors).toBeNull();
      expect(pair('2026-03-10', '09/03').controls.to.errors).toEqual({ dateFormat: true });
      const g = new FormGroup({ from: new FormControl('2026-03-10'), to: new FormControl('2026-03-09', zcValidators.date({ min: '2026-03-09', max: '2026-03-09' })) }, { validators: zcValidators.dateOrder('from', 'to') });
      expect(Object.keys(g.controls.to.errors ?? {})).toEqual(['dateOrder']);
    });

    it('dateOrder con fecha y hora compara al minuto', () => {
      const g = new FormGroup({ from: new FormControl('2026-03-10T10:00'), to: new FormControl('2026-03-10T09:59') }, { validators: zcValidators.dateOrder('from', 'to') });
      expect(g.controls.to.errors).toEqual({ dateOrder: { from: '10/03/2026 10:00' } });
      g.controls.to.setValue('2026-03-10T10:00'); expect(g.controls.to.errors).toBeNull();
    });
  });
});
