import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface ZcStat {
  label: string;
  /** Ya formateado (formatMoney, formatNumber…). */
  value: string;
  /** Línea de apoyo bajo la cifra («vs. mes anterior», «de 120»). */
  hint?: string;
}

let seq = 0;

/**
 * <zc-stat-group title="Resumen" [stats]="cifras"><button zcStatAction zcButton variant="outline" size="sm">Ver ficha</button></zc-stat-group>
 * Franja de cifras: un resumen de números va aquí y no en una tarjeta de etiqueta y valor. 4 columnas (o tantas como cifras si son menos)
 * y 2 × 2 en celular, con divisiones finas entre cifras. Lo que abre otra ficha es un botón junto al título ([zcStatAction]), no una fila más.
 * Decide su distribución por el ancho del contenedor, no el de la ventana.
 */
@Component({
  selector: 'zc-stat-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0 @container' },
  template: `
    <div class="mb-3 flex min-w-0 items-center justify-between gap-3 [&:not(:has(h3,[zcStatAction]))]:hidden">
      @if (title()) { <h3 [id]="titleId" class="min-w-0 break-words text-title-sm font-semibold">{{ title() }}</h3> }
      <div class="ml-auto shrink-0 empty:hidden"><ng-content select="[zcStatAction]" /></div>
    </div>
    <dl class="m-0 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-px overflow-hidden rounded-card border border-border bg-border @min-[32rem]:grid-cols-(--zc-stat-cols)"
      [style.--zc-stat-cols]="'repeat(' + cols() + ', minmax(0, 1fr))'" [attr.aria-labelledby]="title() ? titleId : null">
      @for (s of stats(); track s.label) {
        <div class="grid min-w-0 content-start gap-0.5 bg-surface p-(--space-card) @max-[31.99rem]:[&:last-child:nth-child(odd)]:col-span-2">
          <dt class="break-words text-caption leading-4.5 text-muted">{{ s.label }}</dt>
          <dd class="m-0 break-words text-heading font-semibold num">{{ s.value }}</dd>
          @if (s.hint) { <dd class="m-0 break-words text-caption leading-4.5 text-muted">{{ s.hint }}</dd> }
        </div>
      }
    </dl>`,
})
export class StatGroupComponent {
  readonly stats = input.required<readonly ZcStat[]>();
  readonly title = input('');
  /** Tamaño de la franja en pantallas anchas: 4 por defecto o menos si hay menos cifras. */
  readonly columns = input(4);
  readonly titleId = `zc-sg-${++seq}`;
  readonly cols = computed(() => Math.max(1, Math.min(this.columns(), this.stats().length)));
}
