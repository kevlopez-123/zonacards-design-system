import { describe, expect, it } from 'vitest';

import { compareMissingLast } from './states';
describe('compareMissingLast', () => {
  const sort = (v: (string | null)[], dir: 'asc' | 'desc') => [...v].sort((a, b) => compareMissingLast(a, b, dir));
  it('lo que no tiene dato va al final en los dos sentidos', () => {
    expect(sort(['b', null, 'a', ''], 'asc')).toEqual(['a', 'b', null, '']);
    expect(sort(['b', null, 'a', ''], 'desc')).toEqual(['b', 'a', null, '']);
  });
  it('números y fechas', () => {
    expect([3, null, 1].sort((a, b) => compareMissingLast(a, b))).toEqual([1, 3, null]);
    expect([new Date(2026, 1, 1), null, new Date(2025, 1, 1)].sort((a, b) => compareMissingLast(a, b, 'desc'))[0]).toEqual(new Date(2026, 1, 1));
  });
});
