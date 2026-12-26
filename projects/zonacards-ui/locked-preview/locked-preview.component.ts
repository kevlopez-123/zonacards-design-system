import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { injectTranslate } from '@zonacards/ui/core';
import { IconComponent } from '@zonacards/ui/icon';

/**
 * <zc-locked-preview segment="clientes Gold"><img … /></zc-locked-preview> · vista previa de un contenido que esta persona no puede usar.
 * El contenido se ve en gris y sin acción; encima, un candado y «Solo para {segmento}». El estado se dice con ícono y texto, nunca solo con color.
 */
@Component({
  selector: 'zc-locked-preview',
  imports: [IconComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'relative block min-w-0 overflow-hidden rounded-card', role: 'group', '[attr.aria-label]': 'label()' },
  template: `
    <div class="pointer-events-none select-none opacity-(--opacity-disabled) grayscale" inert><ng-content /></div>
    <div class="absolute inset-0 grid place-content-center justify-items-center gap-2 bg-[color-mix(in_srgb,var(--surface)_55%,transparent)] p-4 text-center">
      <span class="grid size-10 place-items-center rounded-full bg-surface-2 text-fg"><zc-icon name="s:lock-keyhole-minimalistic" [size]="20" /></span>
      <span class="text-body-sm font-medium">{{ 'ui.soloPara' | transloco: { segmento: segment() } }}</span>
    </div>`,
})
export class LockedPreviewComponent {
  /** A quién está dirigido: «clientes Gold», «Plan Empresas». */
  readonly segment = input.required<string>();
  private readonly t = injectTranslate();
  protected readonly label = computed(() => this.t('ui.bloqueado'));
}
