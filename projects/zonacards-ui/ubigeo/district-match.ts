import type { Ubigeo, UbigeoDistrict } from './ubigeo';

export interface DistrictMatch {
  district: UbigeoDistrict;
  /** Distancia al centro del distrito, en km. */
  km: number;
  /** true si no hay duda: el punto está claramente más cerca de este distrito que de cualquier otro. */
  certain: boolean;
}

/** Distancia en km entre dos puntos (haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/**
 * Distrito cuyo centro queda más cerca de un punto. Es una aproximación (los límites reales no son círculos), por eso dice si hay duda:
 * `certain` solo si el más cercano está a menos de `maxKm` y a menos de `ratio` veces la distancia del segundo. En el límite entre dos
 * distritos devuelve `certain: false` y la pantalla solo lo sugiere. Null si ningún distrito queda a menos de `maxKm`.
 */
export function matchDistrict(tree: Ubigeo, point: { lat: number; lng: number }, opts: { maxKm?: number; ratio?: number } = {}): DistrictMatch | null {
  const maxKm = opts.maxKm ?? 25, ratio = opts.ratio ?? 0.6;
  let best: DistrictMatch | null = null; let second = Infinity;
  for (const d of tree.file.distritos) {
    if (d.lat == null || d.lng == null) continue;
    const km = distanceKm(point, { lat: d.lat, lng: d.lng });
    if (!best || km < best.km) { if (best) second = best.km; best = { district: d, km, certain: false }; }
    else if (km < second) second = km;
  }
  if (!best || best.km > maxKm) return null;
  best.certain = best.km <= maxKm && best.km <= ratio * second;
  return best;
}
