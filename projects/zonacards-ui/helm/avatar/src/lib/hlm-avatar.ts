import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BrnAvatar } from '@spartan-ng/brain/avatar';
import { classes } from '../../../utils/src/index';

/** Tokens Zonacards (docs/design-system · Avatar): sm 32, md 40, lg 56; redondo o cuadrado (empresa). */
@Component({
  selector: 'hlm-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-slot': 'avatar',
    '[attr.data-size]': 'size()',
    '[attr.data-shape]': 'shape()',
  },
  // brain 1.11: BrnAvatar es una directiva que lleva el estado de la imagen; imagen y fallback se ocultan solos (visibility).
  hostDirectives: [BrnAvatar],
  template: `<ng-content />`,
})
export class HlmAvatar {
  public readonly size = input<'default' | 'sm' | 'lg'>('default');
  public readonly shape = input<'circle' | 'square'>('circle');

  constructor() {
    classes(
      () =>
        'group/avatar relative flex size-10 shrink-0 select-none rounded-full data-[shape=square]:rounded-ms data-[size=lg]:size-14 data-[size=sm]:size-8',
    );
  }
}
