import { describe, expect, it } from 'vitest';
import { matchImages, nameSimilarity } from './image-match';

const T = [{ id: 125, name: 'Café Central' }, { id: 126, name: 'Café del Parque' }, { id: 300, name: 'Panadería Lima' }];

describe('matchImages', () => {
  it('asigna por ID, también con sufijo, y lo dice', () => {
    const r = matchImages(['125.jpg', '300-frente.png'], T);
    expect(r.map(m => [m.status, m.by, m.target?.id])).toEqual([['assigned', 'id', 125], ['assigned', 'id', 300]]);
  });
  it('asigna por nombre exacto sin tildes ni mayúsculas', () => {
    const r = matchImages(['cafe central.jpg'], T)[0];
    expect([r.status, r.by, r.target?.id]).toEqual(['assigned', 'name', 125]);
  });
  it('con dudas no asigna y ofrece hasta 3 opciones', () => {
    const r = matchImages(['cafe.jpg'], T)[0];
    expect(r.status).toBe('doubtful');
    expect(r.options!.map(o => o.id)).toEqual(expect.arrayContaining([125, 126]));
    expect(r.options!.length).toBeLessThanOrEqual(3);
  });
  it('sin pistas queda sin resolver', () => {
    expect(matchImages(['IMG_0042.jpg'], T)[0]).toMatchObject({ status: 'unmatched', reason: 'none' });
  });
  it('el ID repetido es ambiguo', () => {
    const r = matchImages(['7.png'], [{ id: 7, name: 'A' }, { id: '7', name: 'B' }])[0];
    expect(r.status).toBe('doubtful');
  });
  it('similitud por palabras', () => { expect(nameSimilarity('Café Central', 'central cafe')).toBe(1); });
});
