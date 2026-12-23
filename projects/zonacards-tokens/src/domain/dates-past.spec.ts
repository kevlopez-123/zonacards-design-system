import { describe, expect, it } from 'vitest';
import { isIsoDateTime, isPastDate, nowLocal } from './dates';

describe('nowLocal', () => {
  it('da aaaa-mm-ddThh:mm en la zona pedida', () => {
    const t = new Date('2026-03-10T03:30:45Z');
    expect(nowLocal('America/Lima', t)).toBe('2026-03-09T22:30'); // UTC−5
    expect(nowLocal('UTC', t)).toBe('2026-03-10T03:30');
    expect(nowLocal('Asia/Tokyo', t)).toBe('2026-03-10T12:30');
  });
  it('la medianoche es 00:00, no 24:00', () => {
    expect(nowLocal('UTC', new Date('2026-03-10T00:00:10Z'))).toBe('2026-03-10T00:00');
  });
});

describe('isIsoDateTime', () => {
  it('acepta fecha y hora que existen', () => {
    expect(isIsoDateTime('2026-03-10T09:30')).toBe(true);
    expect(isIsoDateTime('2026-02-30T09:30')).toBe(false);
    expect(isIsoDateTime('2026-03-10T24:00')).toBe(false);
    expect(isIsoDateTime('2026-03-10 09:30')).toBe(false);
    expect(isIsoDateTime('2026-03-10')).toBe(false);
  });
});

describe('isPastDate', () => {
  const now = '2026-03-10T15:30';
  it('date: hoy es válido, ayer pasó', () => {
    expect(isPastDate('2026-03-10', { kind: 'date', now })).toBe(false);
    expect(isPastDate('2026-03-09', { kind: 'date', now })).toBe(true);
    expect(isPastDate('2026-03-11', { kind: 'date', now })).toBe(false);
  });
  it('datetime: el minuto actual es válido; un minuto antes pasó', () => {
    expect(isPastDate('2026-03-10T15:30', { kind: 'datetime', now })).toBe(false);
    expect(isPastDate('2026-03-10T15:29', { kind: 'datetime', now })).toBe(true);
    expect(isPastDate('2026-03-10T15:31', { kind: 'datetime', now })).toBe(false);
  });
  it('keep: el valor guardado se respeta aunque haya pasado, otro valor pasado no', () => {
    expect(isPastDate('2026-01-01', { kind: 'date', now, keep: '2026-01-01' })).toBe(false);
    expect(isPastDate('2026-01-02', { kind: 'date', now, keep: '2026-01-01' })).toBe(true);
    expect(isPastDate('2026-03-10T08:00', { kind: 'datetime', now, keep: '2026-03-10T08:00' })).toBe(false);
  });
  it('vacío o formato inválido no es pasado', () => {
    expect(isPastDate('', { kind: 'date', now })).toBe(false);
    expect(isPastDate(null, { kind: 'date', now })).toBe(false);
    expect(isPastDate('10/03/2020', { kind: 'date', now })).toBe(false);
    expect(isPastDate('2020-03-10', { kind: 'datetime', now })).toBe(false);
  });
  it('now solo con día compara el día', () => {
    expect(isPastDate('2026-03-10T00:00', { kind: 'datetime', now: '2026-03-10' })).toBe(false);
    expect(isPastDate('2026-03-09T23:59', { kind: 'datetime', now: '2026-03-10' })).toBe(true);
  });
});
