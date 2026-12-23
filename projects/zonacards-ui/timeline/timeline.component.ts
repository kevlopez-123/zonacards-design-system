import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, TemplateRef, contentChild, inject, input } from '@angular/core';
import { IconComponent } from '@zonacards/ui/icon';
import { IconName } from '@zonacards/ui/icon';

export interface ZcTimelineItem {
  icon: IconName;
  title: string;
  /** Autor o detalle corto: una línea en gris, después de la fecha. */
  meta?: string;
  /** Fecha u hora del hecho en ISO (`2026-12-22` o `2026-12-22T14:30`): se dibuja como `<time datetime>`. */
  time?: string;
  /** Texto visible de la fecha ya formateado con `formatDate`; si falta, se muestra `time` tal cual. */
  timeLabel?: string;
}

/** Contenido propio de cada elemento, bajo el título: <ng-template zcTimelineDetail let-item let-i="index">…</ng-template>. */
@Directive({ selector: 'ng-template[zcTimelineDetail]' })
export class TimelineDetailDirective { readonly tpl = inject(TemplateRef); }

/**
 * <zc-timeline [items]="historial" label="Historial de la giftcard" /> · historial vertical (o-domain de index.html).
 * - Cada elemento: ícono, título, y una línea en gris con la fecha (`time`, dibujada como `<time>`) y `meta`.
 * - Para un historial con detalle (cada dato con su antes y después), un `<ng-template zcTimelineDetail let-item let-i="index">` dibuja
 *   su contenido bajo la línea gris de cada elemento; `item` es el elemento de `items`.
 */
@Component({
  selector: 'zc-timeline',
  imports: [IconComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: `
    <ol class="m-0 grid list-none grid-cols-[minmax(0,1fr)] p-0" [attr.aria-label]="label() || null">
      @for (it of items(); track $index; let last = $last) {
        <li class="relative grid grid-cols-[36px_minmax(0,1fr)] gap-3 pb-4">
          @if (!last) { <span class="absolute top-10 bottom-1 left-[17px] w-0.5 bg-border" aria-hidden="true"></span> }
          <span class="grid size-9 place-items-center rounded-full bg-surface-2" aria-hidden="true"><zc-icon [name]="it.icon" [size]="16" /></span>
          <div class="grid min-w-0 gap-0.5 pt-1.5">
            <span class="break-words font-medium">{{ it.title }}</span>
            @if (it.time || it.meta) {
              <span class="break-words text-caption leading-4.5 text-muted">
                @if (it.time) { <time [attr.datetime]="it.time">{{ it.timeLabel ?? it.time }}</time> }
                @if (it.time && it.meta) { <span aria-hidden="true"> · </span> }
                @if (it.meta) { {{ it.meta }} }
              </span>
            }
            @if (detail(); as d) { <div class="min-w-0 pt-1"><ng-container [ngTemplateOutlet]="d.tpl" [ngTemplateOutletContext]="{ $implicit: it, index: $index }" /></div> }
          </div>
        </li>
      }
    </ol>`,
})
export class TimelineComponent {
  readonly items = input.required<readonly ZcTimelineItem[]>();
  readonly label = input('');
  readonly detail = contentChild(TimelineDetailDirective);
}

export const TIMELINE = [TimelineComponent, TimelineDetailDirective] as const;
