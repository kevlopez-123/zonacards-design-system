import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ButtonDirective } from '@zonacards/ui/button';
import { FileUploadComponent, UploadAdded, UploadItem } from '@zonacards/ui/file-upload';
import { IconComponent } from '@zonacards/ui/icon';
import { ImageMatch, ImageTarget, injectTranslate, matchImages } from '@zonacards/ui/core';
import { SelectComponent } from '@zonacards/ui/select';
import { ZcOption } from '@zonacards/ui/listbox';

export interface ZcImageTarget extends ImageTarget {
  /** Imagen que el registro ya tiene (URL). Los que no la tienen salen al final con «Elegir imagen». */
  image?: string | null;
}
export interface ZcAssignedImage { target: ZcImageTarget; file: File }

interface Row { id: string; file: File; url: string; match: ImageMatch<ZcImageTarget>; target: ZcImageTarget | null; by?: 'id' | 'name'; picking: boolean }

/**
 * <zc-image-assign [targets]="locales" (saved)="guardar($event)" /> · subir muchas imágenes y asignarlas a sus registros en una sola pantalla.
 * El nombre del archivo se reconoce por ID («125.jpg») o por nombre («Café Central.jpg»). «Por resolver» va primero, con el motivo de cada
 * una (varias opciones, sin pistas, archivo rechazado); «Asignadas», después, con la miniatura, el destino y cómo se supo. Con dudas se
 * ofrecen hasta 3 opciones para elegir con un clic y «Buscar otro»; la duda va en gris, el rojo es solo para lo que no se puede usar.
 * El botón dice cuántas se guardarán: `saved` entrega las resueltas y el resto se queda en la lista. Al final, los registros sin imagen,
 * cada uno con «Elegir imagen».
 */
@Component({
  selector: 'zc-image-assign',
  imports: [ButtonDirective, FileUploadComponent, IconComponent, SelectComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5' },
  template: `
    <zc-file-upload [multiple]="true" accept="image/*" [maxMb]="maxMb()" [showList]="false" [label]="'mol.asignarImagenes.subir' | transloco" [(items)]="uploads" (added)="onAdded($event)" />

    @if (pending().length || rejected().length) {
      <section class="grid gap-2" [attr.aria-label]="'mol.asignarImagenes.porResolver' | transloco">
        <h3 class="m-0 text-body font-semibold">{{ 'mol.asignarImagenes.porResolver' | transloco }} <span class="num text-muted">({{ pending().length + rejected().length }})</span></h3>
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (r of pending(); track r.id) {
            <li class="grid min-w-0 gap-2 rounded-card border border-border bg-surface-2 p-3">
              <div class="flex min-w-0 items-center gap-3">
                <img [src]="r.url" alt="" class="size-12 shrink-0 rounded-sm object-cover" />
                <div class="grid min-w-0 flex-1 gap-0.5">
                  <strong class="min-w-0 break-words text-body-sm">{{ r.file.name }}</strong>
                  <span class="text-caption text-muted">{{ (r.match.reason === 'ambiguous' ? 'mol.asignarImagenes.variasOpciones' : 'mol.asignarImagenes.sinPistas') | transloco }}</span>
                </div>
                <button zcButton type="button" variant="ghost" size="icon" [attr.aria-label]="('mol.asignarImagenes.quitar' | transloco) + ' ' + r.file.name" (click)="remove(r.id)"><zc-icon name="s:close-circle" /></button>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                @for (o of r.match.options ?? []; track o.id) {
                  <button zcButton type="button" variant="outline" size="sm" (click)="assign(r.id, o)">{{ o.name }}</button>
                }
                @if (r.picking || !(r.match.options?.length)) {
                  <zc-select class="min-w-48" [options]="targetOptions()" [ariaLabel]="('mol.asignarImagenes.elegirRegistro' | transloco) + ' · ' + r.file.name" [placeholder]="'mol.asignarImagenes.elegirRegistro' | transloco" (valueChange)="pick(r.id, $event)" />
                } @else {
                  <button zcButton type="button" variant="link" size="sm" (click)="setPicking(r.id)">{{ 'mol.asignarImagenes.buscarOtro' | transloco }}</button>
                }
              </div>
            </li>
          }
          @for (u of rejected(); track u.id) {
            <li class="flex min-w-0 items-center gap-3 rounded-card border border-danger bg-danger-bg p-3 text-danger">
              <zc-icon name="s:danger-circle" [size]="20" />
              <span class="min-w-0 flex-1 break-words text-body-sm"><strong>{{ u.name }}</strong> · {{ 'mol.asignarImagenes.rechazada' | transloco }}</span>
              <button zcButton type="button" variant="ghost" size="icon" [attr.aria-label]="('mol.asignarImagenes.quitar' | transloco) + ' ' + u.name" (click)="dismiss(u)"><zc-icon name="s:close-circle" /></button>
            </li>
          }
        </ul>
      </section>
    }

    @if (assigned().length) {
      <section class="grid gap-2" [attr.aria-label]="'mol.asignarImagenes.asignadas' | transloco">
        <h3 class="m-0 text-body font-semibold">{{ 'mol.asignarImagenes.asignadas' | transloco }} <span class="num text-muted">({{ assigned().length }})</span></h3>
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (r of assigned(); track r.id) {
            <li class="flex min-w-0 flex-wrap items-center gap-3 rounded-card border border-border bg-surface p-3">
              <img [src]="r.url" alt="" class="size-12 shrink-0 rounded-sm object-cover" />
              <div class="grid min-w-0 flex-1 gap-0.5">
                <strong class="min-w-0 break-words text-body-sm">{{ r.target!.name }}</strong>
                <span class="break-words text-caption text-muted">{{ r.file.name }}@if (r.by) { · {{ (r.by === 'id' ? 'mol.asignarImagenes.porId' : 'mol.asignarImagenes.porNombre') | transloco }} }</span>
              </div>
              <button zcButton type="button" variant="outline" size="sm" (click)="unassign(r.id)">{{ 'mol.asignarImagenes.cambiar' | transloco }}</button>
              <button zcButton type="button" variant="ghost" size="icon" [attr.aria-label]="('mol.asignarImagenes.quitar' | transloco) + ' ' + r.file.name" (click)="remove(r.id)"><zc-icon name="s:close-circle" /></button>
            </li>
          }
        </ul>
      </section>
    }

    <div class="flex flex-wrap items-center gap-3">
      <button zcButton type="button" [disabled]="!assigned().length || busy()" [loading]="busy()" (click)="save()">{{ 'mol.asignarImagenes.guardar' | transloco: { n: assigned().length } }}</button>
      @if (pending().length) { <span class="text-body-sm text-muted" role="status">{{ 'mol.asignarImagenes.quedan' | transloco: { n: pending().length } }}</span> }
    </div>

    @if (withoutImage().length) {
      <section class="grid gap-2" [attr.aria-label]="'mol.asignarImagenes.sinImagen' | transloco">
        <h3 class="m-0 text-body font-semibold">{{ 'mol.asignarImagenes.sinImagen' | transloco }} <span class="num text-muted">({{ withoutImage().length }})</span></h3>
        <ul class="m-0 grid list-none gap-1 p-0">
          @for (t of withoutImage(); track t.id) {
            <li class="flex min-w-0 items-center gap-3 border-b border-border py-2">
              <span class="min-w-0 flex-1 break-words text-body-sm">{{ t.name }} <span class="text-caption text-muted num">· {{ t.id }}</span></span>
              <button zcButton type="button" variant="outline" size="sm" (click)="chooseFor(t, picker)">{{ 'mol.asignarImagenes.elegirImagen' | transloco }}</button>
              <input #picker type="file" accept="image/*" class="sr-only" tabindex="-1" aria-hidden="true" (change)="pickedFor(t, picker)" />
            </li>
          }
        </ul>
      </section>
    }`,
})
export class ImageAssignComponent {
  readonly targets = input.required<readonly ZcImageTarget[]>();
  readonly maxMb = input(5);
  readonly busy = input(false);
  /** Las imágenes resueltas, listas para guardar; las demás se quedan en la lista. */
  readonly saved = output<ZcAssignedImage[]>();

  private readonly t = injectTranslate();
  readonly uploads = signal<UploadItem[]>([]);
  private readonly rows = signal<Row[]>([]);
  private readonly savedIds = signal<ReadonlySet<string | number>>(new Set());
  private seq = 0;

  readonly rejected = computed(() => this.uploads().filter(u => u.rejected));
  readonly pending = computed(() => this.rows().filter(r => !r.target));
  readonly assigned = computed(() => this.rows().filter(r => !!r.target));
  readonly targetOptions = computed<ZcOption<string>[]>(() => this.targets().map(t => ({ value: String(t.id), label: `${t.name} · ${t.id}` })));
  /** Registros sin imagen: ni la tenían, ni se guardó una ahora, ni hay una asignada esperando guardar. */
  readonly withoutImage = computed(() => {
    const taken = new Set(this.assigned().map(r => r.target!.id));
    return this.targets().filter(t => !t.image && !taken.has(t.id) && !this.savedIds().has(t.id));
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.rows().forEach(r => URL.revokeObjectURL(r.url)));
  }

  onAdded(added: UploadAdded[]) {
    const matches = matchImages(added.map(a => a.file.name), this.targets());
    const fresh: Row[] = added.map((a, i) => {
      const m = matches[i];
      return { id: `zc-ia-${++this.seq}`, file: a.file, url: URL.createObjectURL(a.file), match: m, target: m.status === 'assigned' ? m.target! : null, by: m.by, picking: false };
    });
    this.rows.update(l => [...l, ...fresh]);
    // Ya están en la lista de este componente: la fila de «subiendo» de la zona no se necesita.
    const ids = new Set(added.map(a => a.id));
    this.uploads.update(l => l.filter(u => !ids.has(u.id)));
  }

  private patch(id: string, fn: (r: Row) => Row) { this.rows.update(l => l.map(r => r.id === id ? fn(r) : r)); }
  assign(id: string, target: ZcImageTarget) { this.patch(id, r => ({ ...r, target, by: undefined, picking: false })); }
  unassign(id: string) { this.patch(id, r => ({ ...r, target: null, by: undefined, picking: true })); }
  setPicking(id: string) { this.patch(id, r => ({ ...r, picking: true })); }
  pick(id: string, v: string | null | (string | null)[]) {
    const code = Array.isArray(v) ? v[0] : v; const target = this.targets().find(t => String(t.id) === code);
    if (target) this.assign(id, target);
  }
  remove(id: string) { const r = this.rows().find(x => x.id === id); if (r) URL.revokeObjectURL(r.url); this.rows.update(l => l.filter(x => x.id !== id)); }
  dismiss(u: UploadItem) { this.uploads.update(l => l.filter(x => x.id !== u.id)); }

  chooseFor(_t: ZcImageTarget, picker: HTMLInputElement) { picker.click(); }
  pickedFor(target: ZcImageTarget, picker: HTMLInputElement) {
    const file = picker.files?.[0]; picker.value = '';
    if (!file) return;
    this.rows.update(l => [...l, { id: `zc-ia-${++this.seq}`, file, url: URL.createObjectURL(file), match: { file: file.name, status: 'assigned', target }, target, picking: false }]);
  }

  save() {
    const done = this.assigned();
    this.saved.emit(done.map(r => ({ target: r.target!, file: r.file })));
    this.savedIds.update(s => new Set([...s, ...done.map(r => r.target!.id)]));
    done.forEach(r => this.remove(r.id));
  }
}
