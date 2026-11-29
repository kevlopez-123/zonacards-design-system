import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, model, signal, untracked } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { addDays, formatDate, injectLang, IsoDate, isoToDate, todayIso } from '@zonacards/ui/core';
import { IconComponent } from '@zonacards/ui/icon';

/**
 * <zc-date-strip [(value)]="entrega" [min]="hoy" [days]="7"> · elige un día en una tira horizontal (mes abreviado y número).
 * Para fechas cercanas (entrega, canje, agenda) donde un mes completo sobra; para fechas lejanas usa zc-date-field.
 * Las flechas de los extremos pasan de a `days` días. Con el teclado: ←/→ mueven el día, Inicio/Fin van a los extremos de la tira,
 * Enter o Espacio eligen. Hoy lleva fondo suave; el día elegido, el color primario. Deshabilita lo que queda fuera de [min, max].
 * En un contenedor angosto (teléfono) muestra menos días, los que caben con 44 px cada uno, y las flechas pasan de a esa cantidad.
 */
@Component({
  selector: 'zc-date-strip',
  imports: [IconComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="flex items-center gap-1 rounded-card border border-border bg-surface p-2">
      <button type="button" [class]="navBtn" [disabled]="!canPrev()" [attr.aria-label]="'ui.diasAnteriores' | transloco" (click)="shift(-1)"><zc-icon name="s:alt-arrow-left" [size]="16" /></button>
      <div role="listbox" aria-orientation="horizontal" [attr.aria-label]="ariaLabel() || ('ui.elegirFecha' | transloco)" class="grid min-w-0 flex-1 grid-flow-col auto-cols-fr gap-1" (keydown)="onKey($event)">
        @for (d of visible(); track d) {
          <button type="button" role="option" [attr.data-day]="d" [class]="dayClass(d)" [disabled]="isOff(d)" [attr.aria-selected]="d === value()" [attr.aria-label]="label(d)"
            [attr.aria-current]="d === today() ? 'date' : null" [attr.tabindex]="d === focusDay() ? 0 : -1" (click)="choose(d)">
            <span class="text-tiny uppercase" [class.text-muted]="d !== value()">{{ month(d) }}</span>
            <span class="text-body font-medium num">{{ +d.slice(8) }}</span>
          </button>
        }
      </div>
      <button type="button" [class]="navBtn" [disabled]="!canNext()" [attr.aria-label]="'ui.diasSiguientes' | transloco" (click)="shift(1)"><zc-icon name="s:alt-arrow-right" [size]="16" /></button>
    </div>`,
})
export class DateStripComponent {
  /** Día elegido (aaaa-mm-dd). */
  readonly value = model<IsoDate | null>(null);
  readonly min = input<IsoDate | null>(null);
  readonly max = input<IsoDate | null>(null);
  /** Fechas que no se pueden elegir además de las que quedan fuera de [min, max] (feriados, días sin cupo). */
  readonly unavailable = input<((d: IsoDate) => boolean) | null>(null);
  /** Máximo de días que muestra la tira; en un contenedor angosto muestra menos (3 como mínimo). */
  readonly days = input(7);
  /** Zona horaria del país de la operación (define qué día es "hoy"). */
  readonly timeZone = input('America/Lima');
  readonly ariaLabel = input('');

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly lang = injectLang();
  readonly today = computed(() => todayIso(this.timeZone()));
  /** Primer día visible. */
  private readonly start = signal<IsoDate | null>(null);
  readonly first = computed(() => this.start() ?? this.clampStart(this.value() ?? this.today()));
  /** Ancho del componente; con él se calcula cuántos días caben (cada uno necesita 44 px). */
  private readonly width = signal(0);
  /** Días visibles: `days` como máximo, menos si no caben (mínimo 3). */
  readonly count = computed(() => {
    const max = Math.max(1, this.days()), w = this.width();
    return w ? Math.max(Math.min(3, max), Math.min(max, Math.floor((w - 104 + 4) / 48))) : max;
  });
  readonly visible = computed(() => Array.from({ length: this.count() }, (_, i) => addDays(this.first(), i)));
  readonly focusDay = computed(() => this.focus() ?? (this.value() && this.visible().includes(this.value()!) ? this.value()! : this.visible().find(d => !this.isOff(d)) ?? this.first()));
  private readonly focus = signal<IsoDate | null>(null);
  private keyboard = false;

  readonly canPrev = computed(() => !this.min() || addDays(this.first(), -1) >= this.min()!);
  readonly canNext = computed(() => !this.max() || addDays(this.first(), this.count()) <= this.max()!);
  readonly navBtn = 'grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-fg transition hover:enabled:bg-(--state-hover-bg) disabled:cursor-not-allowed disabled:text-subtle disabled:opacity-(--opacity-disabled)';

  constructor() {
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(([e]) => this.width.set(Math.round(e.contentRect.width)));
      ro.observe(this.el.nativeElement);
      inject(DestroyRef).onDestroy(() => ro.disconnect());
    }
    // Si el valor llega desde fuera y queda fuera de la tira, la tira lo sigue.
    afterRenderEffect(() => {
      const v = this.value();
      if (!v) return;
      untracked(() => { if (!this.visible().includes(v)) this.start.set(this.clampStart(v)); });
    });
    afterRenderEffect(() => {
      const d = this.focusDay();
      if (!this.keyboard) return;
      this.el.nativeElement.querySelector<HTMLElement>(`[data-day="${d}"]`)?.focus({ preventScroll: true });
    });
  }

  private clampStart(d: IsoDate): IsoDate {
    let s = d;
    if (this.min() && s < this.min()!) s = this.min()!;
    return s;
  }

  month(d: IsoDate) {
    const loc = this.lang() === 'en' ? 'en-US' : 'es-PE';
    return new Intl.DateTimeFormat(loc, { month: 'short', timeZone: 'UTC' }).format(isoToDate(d)).replace('.', '');
  }
  label(d: IsoDate) { return formatDate(isoToDate(d), 'full', { lang: this.lang(), timeZone: 'UTC' }); }
  isOff(d: IsoDate) { return (!!this.min() && d < this.min()!) || (!!this.max() && d > this.max()!) || !!this.unavailable()?.(d); }

  dayClass(d: IsoDate) {
    const base = 'grid min-h-14 min-w-0 cursor-pointer content-center justify-items-center rounded-ms px-1 transition-colors disabled:cursor-not-allowed disabled:text-subtle disabled:opacity-(--opacity-disabled) ';
    if (d === this.value()) return base + 'bg-primary text-on-primary';
    return base + 'text-fg hover:enabled:bg-(--state-hover-bg) ' + (d === this.today() ? 'bg-surface-2' : '');
  }

  shift(dir: 1 | -1) {
    this.keyboard = false;
    const next = addDays(this.first(), dir * this.count());
    this.start.set(dir < 0 && this.min() && next < this.min()! ? this.min()! : next);
    this.focus.set(null);
  }

  choose(d: IsoDate) { if (!this.isOff(d)) { this.focus.set(d); this.value.set(d); } }

  onKey(e: KeyboardEvent) {
    const cur = this.focusDay();
    const vis = this.visible();
    const moves: Record<string, () => IsoDate> = {
      ArrowLeft: () => addDays(cur, -1), ArrowRight: () => addDays(cur, 1), Home: () => vis[0], End: () => vis[vis.length - 1],
    };
    if (moves[e.key]) {
      e.preventDefault();
      let next = moves[e.key]();
      if (this.min() && next < this.min()!) next = this.min()!;
      if (this.max() && next > this.max()!) next = this.max()!;
      this.keyboard = true;
      if (!vis.includes(next)) this.start.set(next < vis[0] ? next : addDays(next, -(this.count() - 1)));
      this.focus.set(next);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); this.choose(cur);
    }
  }
}
