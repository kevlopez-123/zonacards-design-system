/**
 * Formatos de fecha y hora del design system (sección 17 y 20 de las reglas).
 * Siempre con Intl, en el idioma del usuario y la zona horaria del país de la operación.
 */
export type DateStyle = 'short' | 'medium' | 'long' | 'full' | 'time' | 'time-pad' | 'dt-short' | 'dt-medium' | 'month' | 'iso';
export interface DateFormatOptions { lang?: 'es' | 'en'; timeZone?: string; hourCycle?: 'h12' | 'h23'; }

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function formatDate(d: Date, style: DateStyle, o: DateFormatOptions = {}): string {
  const lang = o.lang ?? 'es';
  const locale = lang === 'en' ? 'en-US' : 'es-PE';
  const base: Intl.DateTimeFormatOptions = { timeZone: o.timeZone ?? 'America/Lima' };
  const f = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...base, ...opts }).format(d);
  const hc = o.hourCycle ?? 'h12';
  switch (style) {
    case 'short': return f({ day: 'numeric', month: 'numeric', year: '2-digit' });
    case 'medium': {
      const mon = cap(f({ month: 'short' }).replace('.', ''));
      return lang === 'en' ? `${mon} ${f({ day: 'numeric' })}, ${f({ year: 'numeric' })}` : `${f({ day: 'numeric' })} ${mon}, ${f({ year: 'numeric' })}`;
    }
    case 'long': return f({ day: 'numeric', month: 'long', year: 'numeric' });
    case 'full': return cap(f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    case 'time': return f({ hour: 'numeric', minute: '2-digit', hourCycle: hc });
    case 'time-pad': return f({ hour: '2-digit', minute: '2-digit', hourCycle: hc });
    case 'dt-short': return `${formatDate(d, 'short', o)} ${formatDate(d, 'time-pad', o)}`;
    case 'dt-medium': return `${formatDate(d, 'medium', o)} · ${formatDate(d, 'time', o)}`;
    case 'month': return cap(f({ month: 'long', year: 'numeric' }));
    case 'iso': return d.toISOString().slice(0, 10);
  }
}

/* --------------------------------------------------------------------------
   Fechas de calendario (sin hora) como texto ISO "aaaa-mm-dd".
   Se calculan en UTC para que la zona horaria del navegador no corra el día.
   -------------------------------------------------------------------------- */
export type IsoDate = string;

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date): IsoDate => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export const isIsoDate = (s: unknown): s is IsoDate => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
/** Medianoche UTC del día: úsala con formatDate(…, { timeZone: 'UTC' }). */
export const isoToDate = (iso: IsoDate): Date => new Date(iso + 'T00:00:00Z');

/** Hoy en la zona horaria del país de la operación. */
export function todayIso(timeZone = 'America/Lima', now: Date = new Date()): IsoDate {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Fecha y hora locales como texto "aaaa-mm-ddThh:mm" (hora de la operación, sin zona). */
export type IsoDateTime = string;
/** "aaaa-mm-ddThh:mm" con una fecha que existe y una hora de 24 h válida. */
export const isIsoDateTime = (s: unknown): s is IsoDateTime =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) && toIso(isoToDate(s.slice(0, 10))) === s.slice(0, 10) && isValidHm(s.slice(11));

/** Ahora, al minuto, en la zona horaria del país de la operación: "aaaa-mm-ddThh:mm". Pareja de `todayIso`. */
export function nowLocal(timeZone = 'America/Lima', now: Date = new Date()): IsoDateTime {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const p = (t: string) => parts.find(x => x.type === t)?.value ?? '';
  // Algunos motores devuelven "24" a medianoche con h23 antiguo: se normaliza a "00".
  const hour = p('hour') === '24' ? '00' : p('hour');
  return `${p('year')}-${p('month')}-${p('day')}T${hour}:${p('minute')}`;
}

/**
 * ¿La fecha (o fecha y hora) ya pasó? Regla P8 «fechas que no pueden haber pasado», pura para que la repita el servidor.
 * - `kind: 'date'`: pasó si es anterior al día de `now`; hoy es válido.
 * - `kind: 'datetime'`: pasó si es anterior al minuto de `now`; el minuto actual es válido (`<`, no `<=`): quien elige "ahora" en un
 *   campo con minutos no debe fallar por los segundos que tardó en enviar.
 * - `keep`: el valor que el registro ya tenía; al editar se respeta aunque haya pasado (valor === keep → nunca pasó).
 * Un valor vacío o con formato inválido no es "pasado" (eso lo dicen `isIsoDate`/`isIsoDateTime` y el validador de formato).
 * `now` es la salida de `nowLocal(timeZone)` ("aaaa-mm-ddThh:mm"); con un "aaaa-mm-dd" se compara solo el día.
 */
export function isPastDate(value: unknown, o: { kind: 'date' | 'datetime'; now: IsoDateTime | IsoDate; keep?: unknown }): boolean {
  if (typeof value !== 'string' || (o.kind === 'date' ? !isIsoDate(value) : !isIsoDateTime(value))) return false;
  if (o.keep !== undefined && o.keep !== null && value === o.keep) return false;
  return o.kind === 'date' ? value < o.now.slice(0, 10) : value < (o.now.length === 10 ? o.now + 'T00:00' : o.now);
}

export function addDays(iso: IsoDate, n: number): IsoDate {
  const d = isoToDate(iso); d.setUTCDate(d.getUTCDate() + n); return toIso(d);
}
/** Suma meses al primer día del mes (navegación del calendario). */
export function addMonths(iso: IsoDate, n: number): IsoDate {
  const d = isoToDate(iso); return toIso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)));
}
export const startOfMonth = (iso: IsoDate): IsoDate => iso.slice(0, 8) + '01';
export function endOfMonth(iso: IsoDate): IsoDate {
  const d = isoToDate(iso); return toIso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
}
/** Lunes de la semana del día. */
export function startOfWeek(iso: IsoDate): IsoDate { return addDays(iso, -((isoToDate(iso).getUTCDay() + 6) % 7)); }
/** Días del rango contando ambos extremos. */
export const daysInRange = (from: IsoDate, to: IsoDate): number => Math.round((isoToDate(to).getTime() - isoToDate(from).getTime()) / 864e5) + 1;
export const sameMonth = (a: IsoDate, b: IsoDate) => a.slice(0, 7) === b.slice(0, 7);

/** 42 días (6 semanas, de lunes a domingo) que cubren el mes. */
export function monthGrid(month: IsoDate): IsoDate[] {
  const first = startOfWeek(startOfMonth(month));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

/** Máscara dd/mm/aaaa mientras se escribe: solo dígitos y barras automáticas. */
export function maskDmy(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}
/** "dd/mm/aaaa" → ISO, o null si el formato o la fecha no existen (31/02). */
export function parseDmy(s: string): IsoDate | null {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  return +m[2] >= 1 && +m[2] <= 12 && toIso(isoToDate(iso)) === iso ? iso : null;
}
export const formatDmy = (iso: IsoDate): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Máscara hh:mm (24 h) mientras se escribe. */
export function maskHm(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
}
export const isValidHm = (s: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
/** Horas cada `step` minutos entre dos horas (incluidas). */
export function timeSlots(from = '00:00', to = '23:30', step = 30): string[] {
  const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
  const out: string[] = [];
  for (let m = toMin(from); m <= toMin(to); m += step) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return out;
}

/** Rango compacto: "1–15 mar 2026" (periodos, vigencias, filtros). Sin repetir mes ni año cuando coinciden. */
export function formatRange(a: Date, b: Date, o: DateFormatOptions = {}): string {
  const locale = (o.lang ?? 'es') === 'en' ? 'en-US' : 'es-PE';
  const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: o.timeZone ?? 'America/Lima' });
  return fmt.formatRange(a, b).replace(/\./g, '');
}

/**
 * Rango de fechas en una línea, con el mismo formato que `formatDate(d, 'medium')` y sin repetir lo que coincide:
 * - un solo día (en la zona horaria): "5 Feb, 2027" (sin guion);
 * - mismo mes: "5 – 20 Feb, 2027" (en inglés "Feb 5 – 20, 2027");
 * - mismo año, otro mes: "28 Dic – 11 Ene, 2027"... si cruza de año: "28 Dic, 2026 – 11 Ene, 2027".
 * Distinto de `formatRange` (Intl, "1–15 mar 2026"): este sigue el estilo de fecha del sistema. Las fechas se comparan en `timeZone`.
 * Aún sin vectores de conformance ni equivalente en Android e iOS.
 */
export function formatDateRange(a: Date, b: Date, o: DateFormatOptions = {}): string {
  const lang = o.lang ?? 'es';
  const locale = lang === 'en' ? 'en-US' : 'es-PE';
  const tz = o.timeZone ?? 'America/Lima';
  const iso = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  if (iso(a) > iso(b)) [a, b] = [b, a];
  const ia = iso(a), ib = iso(b);
  if (ia === ib) return formatDate(a, 'medium', o);
  if (ia.slice(0, 4) !== ib.slice(0, 4)) return `${formatDate(a, 'medium', o)} – ${formatDate(b, 'medium', o)}`;
  const part = (d: Date, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: tz, ...opts }).format(d);
  const day = (d: Date) => part(d, { day: 'numeric' });
  const mon = (d: Date) => cap(part(d, { month: 'short' }).replace('.', ''));
  const year = part(a, { year: 'numeric' });
  const sameMonth = ia.slice(0, 7) === ib.slice(0, 7);
  if (lang === 'en') return sameMonth ? `${mon(a)} ${day(a)} – ${day(b)}, ${year}` : `${mon(a)} ${day(a)} – ${mon(b)} ${day(b)}, ${year}`;
  return sameMonth ? `${day(a)} – ${day(b)} ${mon(a)}, ${year}` : `${day(a)} ${mon(a)} – ${day(b)} ${mon(b)}, ${year}`;
}

/** "hace 3 horas", "mañana", "dentro de 3 días". Mostrar la fecha completa en tooltip. */
export function formatRelative(d: Date, now: Date = new Date(), lang: 'es' | 'en' = 'es'): string {
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const s = (d.getTime() - now.getTime()) / 1000; const a = Math.abs(s);
  if (a < 60) return rtf.format(Math.round(s), 'second');
  if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
  if (a < 86400 * 30) return rtf.format(Math.round(s / 86400), 'day');
  return rtf.format(Math.round(s / 2592000), 'month');
}
