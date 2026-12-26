import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { BrnRadioGroup } from '@spartan-ng/brain/radio-group';

let seq = 0;

/**
 * <zc-radio-group label="Canal de envío" [(value)]="canal"> <zc-radio value="mail">Correo</zc-radio> … </zc-radio-group>
 * Sobre spartan radio-group: flechas recorren y marcan, Tab sale del grupo. Funciona con formularios reactivos.
 * variant="card" para tarjetas seleccionables (opciones con descripción, precio o imagen).
 * `required` marca la etiqueta con *, `hint` da una ayuda y `error` un mensaje (enlazados con aria-describedby; con error el grupo es inválido).
 * Indicador: círculo de 20 px; vacío es un anillo fino y marcado un anillo de 5 px en el color primario con el centro en la superficie.
 */
@Component({
  selector: 'zc-radio-group',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: BrnRadioGroup, inputs: ['name', 'value', 'disabled', 'required'], outputs: ['valueChange'] }],
  // Como .fieldset de index.html: 16 px entre la etiqueta y cada fila de 48 px.
  host: { class: 'grid min-w-0 content-start gap-4','[attr.aria-labelledby]': 'label() ? labelId : null',
    '[attr.aria-describedby]': 'describedBy()', '[attr.aria-invalid]': 'error() ? true : null' },
  template: `
    @if (label()) {
      <span [id]="labelId" class="text-body-sm font-medium leading-5">{{ label() }}@if (brn.required()) { <span class="text-danger" aria-hidden="true"> *</span><span class="sr-only"> ({{ 'comun.obligatorio' | transloco }})</span> }</span>
    }
    <div [class]="layout()"><ng-content /></div>
    @if (error()) { <p [id]="errorId" class="-mt-2 text-caption leading-4.5 text-danger">{{ error() }}</p> }
    @else if (hint()) { <p [id]="hintId" class="-mt-2 text-caption leading-4.5 text-muted">{{ hint() }}</p> }`,
})
export class RadioGroupComponent {
  protected readonly brn = inject(BrnRadioGroup);
  readonly label = input('');
  readonly hint = input('');
  readonly error = input('');
  readonly variant = input<'list' | 'card'>('list');
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  readonly labelId = `zc-rg-${++seq}`;
  readonly hintId = `${this.labelId}-h`;
  readonly errorId = `${this.labelId}-e`;
  readonly describedBy = computed(() => (this.error() ? this.errorId : this.hint() ? this.hintId : null));
  readonly layout = computed(() =>
    this.variant() === 'card' ? 'grid min-w-0 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]'
    : this.orientation() === 'horizontal' ? 'flex min-w-0 flex-wrap gap-x-6' : 'grid min-w-0 content-start gap-4',
  );
}
