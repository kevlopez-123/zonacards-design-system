import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ButtonDirective } from '@zonacards/ui/button';
import { IconComponent } from '@zonacards/ui/icon';
import { LocationPickerComponent, ZcLatLng } from '@zonacards/ui/location-picker';
import { Ubigeo, UbigeoDistrict, UbigeoSelectComponent, loadUbigeo, matchDistrict } from '@zonacards/ui/ubigeo';

type Note =
  | { kind: 'moved'; name: string; undo: ZcLatLng | null }
  | { kind: 'district'; name: string; undo: string | null }
  | { kind: 'suggest'; name: string; code: string };

/**
 * <zc-linked-location [(district)]="distrito" [(point)]="punto" label="Ubicación del local" /> · distrito y pin del mapa que se siguen.
 * Manda lo último que cambió la persona: al elegir un distrito, el pin se acerca a su centro; al mover el pin, el distrito se ajusta.
 * Siempre dice qué cambió y deja «Deshacer». Si el pin queda en el límite entre dos distritos no cambia nada: solo sugiere uno
 * («¿Es X?») con un botón para aceptarlo. Un pin que ya está dentro del distrito elegido no se mueve.
 */
@Component({
  selector: 'zc-linked-location',
  imports: [UbigeoSelectComponent, LocationPickerComponent, ButtonDirective, IconComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4' },
  template: `
    <zc-ubigeo-select [value]="district()" [data]="tree()" [required]="required()" (located)="onDistrict($event)" />
    <zc-location-picker [label]="label()" [value]="point()" [center]="center()" (valueChange)="onPoint($event)" />
    <div class="min-h-6 text-body-sm" role="status" aria-live="polite">
      @if (note(); as n) {
        <p class="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
          <zc-icon [name]="n.kind === 'suggest' ? 's:info-circle' : 's:check-circle'" [size]="16" />
          @switch (n.kind) {
            @case ('moved') { <span>{{ 'ui.ubicacionLigada.pinMovido' | transloco: { distrito: n.name } }}</span> }
            @case ('district') { <span>{{ 'ui.ubicacionLigada.distritoCambiado' | transloco: { distrito: n.name } }}</span> }
            @case ('suggest') { <span>{{ 'ui.ubicacionLigada.sugerencia' | transloco: { distrito: n.name } }}</span> }
          }
          @if (n.kind === 'suggest') { <button zcButton type="button" variant="link" size="sm" (click)="accept(n.code)">{{ 'ui.ubicacionLigada.usar' | transloco: { distrito: n.name } }}</button> }
          @else { <button zcButton type="button" variant="link" size="sm" (click)="undo()">{{ 'ui.ubicacionLigada.deshacer' | transloco }}</button> }
        </p>
      }
    </div>`,
})
export class LinkedLocationComponent {
  /** Código INEI del distrito (6 dígitos). */
  readonly district = model<string | null>(null);
  readonly point = model<ZcLatLng | null>(null);
  readonly label = input.required<string>();
  readonly required = input(false);
  /** Datos ya cargados; si se omite, se descargan de `url`. */
  readonly data = input<Ubigeo | null>(null);
  readonly url = input('geo/ubigeo-pe.json');

  private readonly loaded = signal<Ubigeo | null>(null);
  readonly tree = computed(() => this.data() ?? this.loaded());
  readonly note = signal<Note | null>(null);
  readonly center = computed<[number, number]>(() => {
    const d = this.tree()?.district(this.district());
    return d?.lat != null && d.lng != null ? [d.lat, d.lng] : [-12.0464, -77.0428];
  });

  constructor() {
    queueMicrotask(() => { if (!this.data()) loadUbigeo(this.url()).then(t => this.loaded.set(t)).catch(() => this.loaded.set(null)); });
  }

  /** La persona eligió un distrito: el pin lo sigue, salvo que ya esté dentro de él. */
  onDistrict(d: UbigeoDistrict) {
    this.note.set(null);
    if (d.lat == null || d.lng == null) return;
    const p = this.point(); const tree = this.tree();
    if (p && tree) { const m = matchDistrict(tree, p); if (m?.district.codigo === d.codigo) return; }
    this.note.set({ kind: 'moved', name: d.nombre, undo: p });
    this.point.set({ lat: d.lat, lng: d.lng });
  }

  /** La persona movió el pin: el distrito se ajusta si no hay duda; si la hay, solo se sugiere. */
  onPoint(p: ZcLatLng | null) {
    const tree = this.tree();
    if (!p || !tree) { this.note.set(null); return; }
    const m = matchDistrict(tree, p);
    if (!m || m.district.codigo === this.district()) { this.note.set(null); return; }
    if (m.certain) { this.note.set({ kind: 'district', name: m.district.nombre, undo: this.district() }); this.district.set(m.district.codigo); }
    else this.note.set({ kind: 'suggest', name: m.district.nombre, code: m.district.codigo });
  }

  accept(code: string) {
    const name = this.tree()?.district(code)?.nombre ?? '';
    this.note.set({ kind: 'district', name, undo: this.district() });
    this.district.set(code);
  }

  undo() {
    const n = this.note();
    if (n?.kind === 'moved') this.point.set(n.undo);
    else if (n?.kind === 'district') this.district.set(n.undo);
    this.note.set(null);
  }
}
