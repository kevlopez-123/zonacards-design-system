import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { AutocompleteComponent, AutocompletePick } from '@zonacards/ui/autocomplete';
import { ButtonDirective } from '@zonacards/ui/button';
import { CheckboxComponent } from '@zonacards/ui/checkbox';
import { ChipComponent } from '@zonacards/ui/chip';
import { SelectComponent } from '@zonacards/ui/select';
import { ZcOption } from '@zonacards/ui/listbox';

export interface AudienceGroup { id: string; label: string; /** Ids de las personas del grupo: así el total no repite a quien está en dos caminos. */ memberIds: readonly string[] }
export interface AudiencePerson { id: string; label: string }
/** Lo elegido por cada camino. */
export interface AudienceValue { groupIds: string[]; people: AudiencePerson[]; excelIds: string[] }
export const EMPTY_AUDIENCE: AudienceValue = { groupIds: [], people: [], excelIds: [] };

/** Total de personas sin repetir y cuántas se repetían entre caminos. Puro: se puede usar fuera del componente. */
export function audienceTotal(groups: readonly AudienceGroup[], v: AudienceValue): { total: number; repeated: number } {
  const all: string[] = [];
  for (const g of groups) if (v.groupIds.includes(g.id)) all.push(...g.memberIds);
  all.push(...v.people.map(p => p.id), ...v.excelIds);
  const unique = new Set(all);
  return { total: unique.size, repeated: all.length - unique.size };
}

/**
 * <zc-audience-picker [groups] [kinds] [search] [(value)]> · elegir a quién va algo combinando tres caminos: un selector de grupos, un
 * buscador por tipo de persona (lo elegido queda en chips: se ven 8 y «Ver más») y una lista en Excel (se proyecta con [zcAudienceExcel],
 * normalmente un zc-bulk-import, y la app entrega los ids con `value.excelIds`). Al final, en una zona `status`, el total sin repetidos y
 * lo que no cuadra: las personas que se repetían entre caminos y las filas del Excel que no se encontraron (`[excelMissing]`).
 */
@Component({
  selector: 'zc-audience-picker',
  imports: [AutocompleteComponent, ButtonDirective, CheckboxComponent, ChipComponent, SelectComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5' },
  template: `
    @if (groups().length) {
      <fieldset class="m-0 grid min-w-0 gap-2 border-0 p-0">
        <legend class="mb-1 p-0 text-body font-semibold">{{ 'ui.audiencia.grupos' | transloco }}</legend>
        @for (g of groups(); track g.id) {
          <zc-checkbox [checked]="value().groupIds.includes(g.id)" (checkedChange)="toggleGroup(g.id, $event)" [description]="('ui.audiencia.personas' | transloco: { n: g.memberIds.length })">{{ g.label }}</zc-checkbox>
        }
      </fieldset>
    }
    @if (search()) {
      <section class="grid min-w-0 gap-2" [attr.aria-label]="'ui.audiencia.buscar' | transloco">
        <h3 class="m-0 text-body font-semibold">{{ 'ui.audiencia.buscar' | transloco }}</h3>
        <div class="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
          @if (kinds().length) { <zc-select [options]="kindOptions()" [value]="kind()" (valueChange)="setKind($event)" [ariaLabel]="'ui.audiencia.tipo' | transloco" [placeholder]="'ui.audiencia.tipo' | transloco" /> }
          <zc-autocomplete [search]="runSearch" [clearOnPick]="true" [placeholder]="'ui.audiencia.buscarPlaceholder' | transloco" (picked)="onPicked($event)" />
        </div>
        @if (value().people.length) {
          <div class="flex min-w-0 flex-wrap gap-1.5">
            @for (p of shownPeople(); track p.id) { <zc-chip [label]="p.label" [removable]="true" (remove)="removePerson(p.id)" /> }
            @if (hiddenPeople() > 0) { <button zcButton type="button" variant="link" size="sm" (click)="showAll.set(true)">{{ 'ui.audiencia.verMas' | transloco: { n: hiddenPeople() } }}</button> }
            @else if (showAll() && value().people.length > limit) { <button zcButton type="button" variant="link" size="sm" (click)="showAll.set(false)">{{ 'ui.audiencia.verMenos' | transloco }}</button> }
          </div>
        }
      </section>
    }
    <div class="empty:hidden"><ng-content select="[zcAudienceExcel]" /></div>
    <div class="grid gap-1 rounded-card bg-surface-2 p-4" role="status" aria-live="polite">
      <strong class="num">{{ 'ui.audiencia.total' | transloco: { n: summary().total } }}</strong>
      @if (summary().repeated) { <span class="text-body-sm text-muted">{{ 'ui.audiencia.repetidas' | transloco: { n: summary().repeated } }}</span> }
      @if (excelMissing()) { <span class="text-body-sm text-muted">{{ 'ui.audiencia.noEncontradas' | transloco: { n: excelMissing() } }}</span> }
    </div>`,
})
export class AudiencePickerComponent {
  readonly groups = input<readonly AudienceGroup[]>([]);
  /** Tipos de persona para acotar la búsqueda («Clientes», «Colaboradores»). Sin tipos, el buscador no muestra el selector. */
  readonly kinds = input<readonly { id: string; label: string }[]>([]);
  /** Búsqueda de personas; sin ella no se dibuja el camino «Buscar». */
  readonly search = input<((q: string, kind: string | null) => Promise<AudiencePerson[]> | AudiencePerson[]) | null>(null);
  /** Filas del Excel que no se encontraron: se explican en el total. */
  readonly excelMissing = input(0);
  readonly value = model<AudienceValue>(EMPTY_AUDIENCE);

  /** Chips visibles antes de «Ver más». */
  readonly limit = 8;
  readonly showAll = signal(false);
  readonly kind = signal<string | null>(null);
  readonly kindOptions = computed<ZcOption<string>[]>(() => this.kinds().map(k => ({ value: k.id, label: k.label })));
  readonly shownPeople = computed(() => (this.showAll() ? this.value().people : this.value().people.slice(0, this.limit)));
  readonly hiddenPeople = computed(() => (this.showAll() ? 0 : Math.max(0, this.value().people.length - this.limit)));
  readonly summary = computed(() => audienceTotal(this.groups(), this.value()));

  readonly runSearch = async (q: string) => {
    const found = (await this.search()?.(q, this.kind())) ?? [];
    const chosen = new Set(this.value().people.map(p => p.id));
    return found.filter(p => !chosen.has(p.id)).map(p => ({ value: p.id, label: p.label }));
  };

  setKind(v: string | null | (string | null)[]) { this.kind.set(Array.isArray(v) ? v[0] ?? null : v); }
  toggleGroup(id: string, on: boolean) {
    this.value.update(v => ({ ...v, groupIds: on ? [...new Set([...v.groupIds, id])] : v.groupIds.filter(g => g !== id) }));
  }
  onPicked(p: AutocompletePick) { if (p.kind === 'option') this.addPerson(p.option); }
  addPerson(o: { value: unknown; label: string }) {
    const id = String(o.value);
    this.value.update(v => (v.people.some(p => p.id === id) ? v : { ...v, people: [...v.people, { id, label: o.label }] }));
  }
  removePerson(id: string) { this.value.update(v => ({ ...v, people: v.people.filter(p => p.id !== id) })); }
}
