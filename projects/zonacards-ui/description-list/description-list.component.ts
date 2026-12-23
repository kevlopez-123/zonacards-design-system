import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FlagComponent } from '@zonacards/ui/flag';

export interface ZcDescription { term: string; value: string; /** Bandera antes del valor (código de país). */ flag?: string; /** Ocupa las dos columnas del layout grid (un rango de fechas, un texto largo). */ span?: boolean; }

/**
 * <zc-description-list [items]="[{ term: 'Cliente', value: 'Interbank' }]" /> · pares dato–valor de una ficha (DescriptionList de index.html).
 * layout="grid": dos columnas (un ítem con span: true ocupa las dos) · layout="rows": una por fila con el valor a la derecha (resúmenes, drawers).
 * Valores con cifras tabulares; los montos ya vienen formateados por la página (formatMoney).
 */
@Component({
  selector: 'zc-description-list',
  imports: [FlagComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0 @container' },
  template: `
    <dl class="m-0 grid min-w-0" [class]="layout() === 'rows' ? 'grid-cols-[minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-3 @min-[28rem]:grid-cols-2'">
      @for (it of items(); track it.term; let last = $last) {
        <div class="min-w-0" [class]="layout() === 'rows' ? 'flex justify-between gap-4 py-2' + (last ? '' : ' border-b border-border') : it.span ? '@min-[28rem]:col-span-2' : ''">
          <dt class="text-caption leading-5 text-muted">{{ it.term }}</dt>
          <dd class="m-0 flex min-w-0 items-center gap-2 leading-6 font-medium num">
            @if (it.flag) { <zc-flag [code]="it.flag" [size]="16" /> }<span class="min-w-0 break-words">{{ it.value }}</span>
          </dd>
        </div>
      }
    </dl>`,
})
export class DescriptionListComponent {
  readonly items = input.required<ZcDescription[]>();
  readonly layout = input<'grid' | 'rows'>('grid');
}
