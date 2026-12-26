import { stripAccents } from './bulk-import';

/**
 * Reconocer a qué registro pertenece cada archivo de imagen por su nombre: «125.jpg», «125-frente.png» (por ID) o «Café Central.jpg»
 * (por nombre). Es puro (sin Angular). Asigna solo cuando no hay dudas; con dudas devuelve hasta 3 opciones; sin pistas, nada.
 */
export interface ImageTarget { id: string | number; name: string }
export type ImageMatchStatus = 'assigned' | 'doubtful' | 'unmatched';
export interface ImageMatch<T extends ImageTarget = ImageTarget> {
  file: string;
  status: ImageMatchStatus;
  /** Cómo se supo: por el ID del nombre del archivo o por el nombre del registro. Solo en `assigned`. */
  by?: 'id' | 'name';
  target?: T;
  /** Hasta 3 opciones para elegir con un clic (en `doubtful`). */
  options?: T[];
  /** Por qué no se asignó: varios registros encajan (`ambiguous`) o ninguno (`none`). */
  reason?: 'ambiguous' | 'none';
}

const base = (file: string) => file.replace(/\.[^.]+$/, '');
const norm = (s: string) => stripAccents(s).replace(/[^a-z0-9]+/g, ' ').trim();
const tokens = (s: string) => new Set(norm(s).split(' ').filter(t => t.length > 1));

/** Parecido entre dos textos por palabras en común (0 a 1). */
export function nameSimilarity(a: string, b: string): number {
  const x = tokens(a), y = tokens(b);
  if (!x.size || !y.size) return 0;
  let both = 0; for (const t of x) if (y.has(t)) both++;
  return both / (x.size + y.size - both);
}

export function matchImages<T extends ImageTarget>(files: readonly string[], targets: readonly T[], opts: { minSimilarity?: number } = {}): ImageMatch<T>[] {
  const min = opts.minSimilarity ?? 0.3;
  return files.map(file => {
    const stem = norm(base(file));
    const first = stem.split(' ')[0];
    // 1) Por ID: el nombre es el ID, o empieza con él y un separador («125-frente»).
    const byId = targets.filter(t => { const id = norm(String(t.id)); return id !== '' && (stem === id || (first === id)); });
    if (byId.length === 1) return { file, status: 'assigned', by: 'id', target: byId[0] };
    if (byId.length > 1) return { file, status: 'doubtful', reason: 'ambiguous', options: byId.slice(0, 3) };
    // 2) Por nombre exacto (sin tildes ni signos).
    const exact = targets.filter(t => norm(t.name) === stem);
    if (exact.length === 1) return { file, status: 'assigned', by: 'name', target: exact[0] };
    if (exact.length > 1) return { file, status: 'doubtful', reason: 'ambiguous', options: exact.slice(0, 3) };
    // 3) Parecidos: nunca se asigna solo.
    const close = targets.map(t => ({ t, s: nameSimilarity(stem, t.name) })).filter(x => x.s >= min).sort((a, b) => b.s - a.s).slice(0, 3);
    return close.length ? { file, status: 'doubtful', reason: 'ambiguous', options: close.map(x => x.t) } : { file, status: 'unmatched', reason: 'none' };
  });
}
