import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { injectTranslate } from '@zonacards/ui/core';
import { IconComponent, IconName } from '@zonacards/ui/icon';

/**
 * <zc-section-card title="Contacto" icon="s:phone" [count]="3"> · tarjeta de sección (P4, datos agrupados de una ficha).
 * Encabezado con banda (ícono en recuadro, título y cantidad opcional) que llega a los bordes y un cuerpo libre debajo
 * (zc-description-list, zc-timeline, zc-geo-map, una tabla corta…). Lo de la derecha del encabezado, como el lápiz de editar,
 * va con zcCardAside (de zc-card): un botón de ícono `zcButton variant="ghost" size="icon"` con aria-label (48 px) o un texto corto.
 * - [count] acepta número o texto («3», «Desde el 12 mar»); el 0 se muestra. [level] es el nivel del encabezado (por defecto 3).
 * - [flush]="true" quita el relleno del cuerpo: tablas, mapas o listas que ya traen el suyo y llegan a los bordes.
 * - Sin [title] no hay encabezado y la tarjeta se nombra con [label] (por defecto «Datos»).
 * - En una grilla ocupa todo el alto de su celda: `<li class="grid min-w-0"><zc-section-card class="h-full">`.
 * No es una tarjeta de listado: para un registro que abre su detalle usa zc-card.
 */
@Component({
  selector: 'zc-section-card',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]', '[attr.title]': 'null' },
  template: `
    <section class="flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface" [attr.aria-label]="name()">
      <div class="min-h-14 items-center gap-3 border-b border-border bg-surface-2 py-2 pr-2 pl-3" [class]="title() ? 'flex' : 'hidden'">
        @if (icon()) { <span class="grid size-9 shrink-0 place-items-center rounded-ms bg-surface text-fg" aria-hidden="true"><zc-icon [name]="icon()!" /></span> }
        <div role="heading" [attr.aria-level]="level()" class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 break-words text-body-sm font-semibold">
          {{ title() }} @if (hasCount()) { <span class="num font-normal text-muted">{{ count() }}</span> }
        </div>
        <ng-content select="[zcCardAside]" />
      </div>
      <div class="flex min-w-0 flex-1 flex-col" [class]="flush() ? '' : 'p-(--space-card-inset)'"><ng-content /></div>
    </section>`,
})
export class SectionCardComponent {
  readonly t = injectTranslate();
  readonly title = input('');
  readonly icon = input<IconName | null>(null);
  /** Cantidad junto al título (número o texto corto). */
  readonly count = input<string | number | null>(null);
  /** Nombre de la tarjeta cuando va sin título; por defecto «Datos». */
  readonly label = input('');
  /** Nivel del encabezado dentro de la página (2 a 4). */
  readonly level = input<2 | 3 | 4>(3);
  /** Cuerpo sin relleno (tablas, mapas, listas que llegan a los bordes). */
  readonly flush = input(false);
  readonly hasCount = computed(() => { const c = this.count(); return c !== null && c !== ''; });
  readonly name = computed(() => this.title() || this.label() || this.t('mol.tarjetaSeccion.datos'));
}
