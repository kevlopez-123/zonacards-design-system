import { ChangeDetectionStrategy, Component } from '@angular/core';
import { classes } from '../../../utils/src/index';

/**
 * Tokens Zonacards (docs/design-system · Radio): círculo de 20 px. Vacío: anillo fino en border-strong (3:1 contra el fondo). Marcado: anillo
 * grueso de 5 px del color primario con el centro en la superficie (hueco de 10 px, la mitad del diámetro): un solo trazo, no un disco con un punto
 * encima. En tema oscuro el primario pasa a blanco y el centro a oscuro solos. Deshabilitado y marcado: el mismo anillo, atenuado y sin punteado.
 * La zona táctil es la fila (48 px).
 */
@Component({
  selector: 'hlm-radio-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-slot': 'radio-group-indicator',
  },
  template: ``,
})
export class HlmRadioIndicator {
  constructor() {
    classes(
      () =>
        'relative block size-5 shrink-0 rounded-full border-[1.5px] border-border-strong bg-surface transition-[border-color,border-width] duration-(--dur-base) ease-bounce motion-reduce:transition-none group-data-[checked=true]:border-[5px] group-data-[checked=true]:border-primary group-data-[disabled=true]:border-dashed group-data-[disabled=true]:bg-surface-2 group-data-[disabled=true]:group-data-[checked=true]:border-solid group-data-[disabled=true]:group-data-[checked=true]:border-muted group-has-[:focus-visible]:outline-2 group-has-[:focus-visible]:outline-offset-2 group-has-[:focus-visible]:outline-focus group-data-[invalid=true]:border-danger',
    );
  }
}
