import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, forwardRef, inject, input, model, signal, untracked, viewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { IsoDate, isIsoDate, isValidHm } from '@zonacards/ui/core';
import { DateFieldComponent } from '@zonacards/ui/date-field';
import { FieldComponent } from '@zonacards/ui/field';
import { TimeFieldComponent } from '@zonacards/ui/time-field';

/**
 * <zc-field label="Envío programado"><zc-datetime-field [(value)]="envio" [min]="hoy" /></zc-field>
 * Fecha y hora en un solo campo (equivale al `granularity` de DatePicker de HeroUI): un campo de fecha y uno de hora lado a lado, con un solo valor
 * "aaaa-mm-ddThh:mm" (hora local de la operación, sin zona). Mientras falte una de las dos partes el valor es `null` y las dos partes se conservan
 * en pantalla, así `Validators.required` falla hasta que estén completas. `min`, `max`, `keep` y `unavailable` valen para la fecha (el calendario solo apaga días); la hora pasada de hoy la marca
 * `zcValidators.datetime({ min: () => nowLocal(tz), keep })`.
 * Funciona con [(value)] o con formularios reactivos.
 */
@Component({
  selector: 'zc-datetime-field',
  imports: [DateFieldComponent, TimeFieldComponent, TranslocoPipe],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateTimeFieldComponent), multi: true }],
  // Los dos campos de adentro no deben tomar el id ni la etiqueta del zc-field que contiene a este.
  viewProviders: [{ provide: FieldComponent, useValue: null }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: `
    <div role="group" class="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,9rem)]" (pointerdown)="pointerDown = true" (pointerup)="releasePointer()"
      [attr.aria-labelledby]="field?.labelId" [attr.aria-label]="field ? null : (ariaLabel() || ('ui.fechaYHora' | transloco))"
      [attr.aria-describedby]="field?.messageId" [attr.aria-invalid]="invalidState() || null">
      <zc-date-field [value]="date()" (valueChange)="setDate($event)" [min]="min()" [max]="max()" [keep]="keepDate()" [unavailable]="unavailable()" [timeZone]="timeZone()"
        [shortcuts]="[]" [disabled]="isDisabled()" [invalid]="invalidState()" [fieldLink]="false" [ariaLabel]="'ui.fecha' | transloco" (touched)="afterBlur()" />
      <zc-time-field [value]="time()" (valueChange)="setTime($event)" [from]="timeFrom()" [to]="timeTo()" [step]="step()" [disabled]="isDisabled()"
        [invalid]="invalidState()" [fieldLink]="false" [ariaLabel]="'ui.hora' | transloco" (touched)="afterBlur()" />
    </div>`,
})
export class DateTimeFieldComponent implements ControlValueAccessor {
  readonly min = input<IsoDate | null>(null);
  readonly max = input<IsoDate | null>(null);
  readonly unavailable = input<((d: IsoDate) => boolean) | null>(null);
  /**
   * El valor "aaaa-mm-ddThh:mm" que el registro ya tenía (al editar): su día queda seleccionable en el calendario aunque sea anterior a `min`.
   * Pareja de `zcValidators.datetime({ min, keep })`, que es quien decide si el valor es válido (el calendario solo apaga días).
   */
  readonly keep = input<string | null>(null);
  protected readonly keepDate = computed(() => { const k = this.keep()?.slice(0, 10); return k && isIsoDate(k) ? k : null; });
  readonly timeZone = input('America/Lima');
  /** Horas que se ofrecen en la lista (la hora también se puede escribir). */
  readonly timeFrom = input('00:00');
  readonly timeTo = input('23:30');
  readonly step = input(30);
  /** Nombre accesible si no hay un zc-field que lo nombre. */
  readonly ariaLabel = input('');
  readonly disabled = input(false);
  readonly invalid = input(false);
  /** "aaaa-mm-ddThh:mm" o `null` mientras falte una parte. */
  readonly value = model<string | null>(null);

  // skipSelf: los viewProviders de este componente (null, para los dos campos de adentro) no cuentan; interesa el zc-field que lo contiene.
  readonly field = inject(FieldComponent, { optional: true, skipSelf: true });
  /** Deshabilitado si lo pide la entrada `[disabled]` o el formulario: `setDisabledState(false)` del formulario ya no anula la entrada. */
  private readonly formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  readonly invalidState = computed(() => this.invalid() || !!this.field?.invalid());

  // Las dos partes viven aparte para no perder lo ya elegido cuando falta la otra (el valor es null mientras falte una).
  readonly date = signal<IsoDate | string | null>(null);
  readonly time = signal<string | null>(null);
  /** Lo último que emitió este campo: un valor distinto que llega de afuera (`[(value)]`) reemplaza las dos partes; `''` las limpia. */
  private lastEmitted: string | null = null;

  constructor() {
    effect(() => {
      const v = this.value();
      untracked(() => {
        if (v === this.lastEmitted) return;
        this.lastEmitted = v;
        this.date.set(this.partOf(v, 0));
        this.time.set(this.partOf(v, 1));
      });
    });
  }

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly dateRef = viewChild.required(DateFieldComponent);
  private readonly timeRef = viewChild.required(TimeFieldComponent);
  /** Un clic dentro del grupo en curso: en Safari y Firefox de Mac un botón no recibe el foco y el campo de al lado lo perdería sin salir del grupo. */
  protected pointerDown = false;

  private onChange: (v: string | null) => void = () => {};
  onTouched: () => void = () => {};

  protected releasePointer() { setTimeout(() => { this.pointerDown = false; }); }

  /**
   * El campo queda «tocado» solo cuando el foco sale del grupo y de sus paneles. Pasar de la fecha a la hora, abrir el calendario o
   * la lista de horas, o moverse dentro de ellos no cuenta: antes el campo se ponía rojo antes de elegir.
   */
  protected afterBlur() {
    setTimeout(() => {
      if (this.pointerDown || this.host.nativeElement.contains(document.activeElement) || this.dateRef().panel.isOpen() || this.timeRef().panel.isOpen()) return;
      this.onTouched();
    });
  }

  private partOf(v: string | null, i: 0 | 1): string | null {
    if (!v) return null;
    const [d, t] = v.split('T');
    return (i === 0 ? d : t) || null;
  }

  setDate(v: IsoDate | string | null) { this.date.set(v); this.emit(); }
  setTime(v: string | null) { this.time.set(v); this.emit(); }

  private emit() {
    const d = this.date(), t = this.time();
    const v = isIsoDate(d) && t && isValidHm(t) ? `${d}T${t}` : null;
    this.lastEmitted = v;
    this.value.set(v);
    this.onChange(v);
  }

  writeValue(v: string | null) {
    this.lastEmitted = v ?? null;
    this.value.set(v ?? null);
    this.date.set(this.partOf(v ?? null, 0));
    this.time.set(this.partOf(v ?? null, 1));
  }
  registerOnChange(fn: (v: string | null) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(d: boolean) { this.formDisabled.set(d); }
}
