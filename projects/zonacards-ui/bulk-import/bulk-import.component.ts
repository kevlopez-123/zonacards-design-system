import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ButtonDirective } from '@zonacards/ui/button';
import { SegmentedComponent, ZcSegment } from '@zonacards/ui/segmented';
import {
  BulkColumn, BulkError, BulkResult, BulkValues, ImportDiff, InvalidWorkbookError, diffImport, MIME, bulkTemplate, downloadBlob, exportFileName, injectTranslate,
  parseCsv, processMatrix, readXlsx, toXlsxSheets, todayIso,
} from '@zonacards/ui/core';
import { FileUploadComponent, UploadAdded, UploadItem, UploadRowError } from '@zonacards/ui/file-upload';
import { IconComponent } from '@zonacards/ui/icon';

/**
 * <zc-bulk-import [columns] [keyOf] (imported)> · importación masiva desde Excel o CSV: 1) plantilla descargable (hoja de datos con
 * ejemplo y hoja de instrucciones), 2) subir el archivo, que se valida fila por fila en el navegador (una fila mala no frena a las
 * demás) con la tabla Fila · Columna · Error y "Descargar errores", y 3) "Importar N filas", que entrega los valores válidos ya
 * convertidos (números, fechas ISO, correos en minúsculas). El servidor vuelve a validar: aquí es solo ayuda para corregir antes.
 *
 * Dos caminos (`[mode]`): «Crear nuevos» (lo de arriba) y «Actualizar existentes»: con `[existing]` (los registros actuales) y `[idKey]` (la columna
 * con el ID) el paso 1 descarga los registros con su ID, y la revisión cuenta nuevos, con cambios, iguales y con ID que no existe, y lista cada dato
 * con su antes y su ahora. Una celda vacía deja el dato como está. En ese camino `imported` entrega solo las filas con cambios (y las nuevas si `[allowNew]`).
 */
@Component({
  selector: 'zc-bulk-import',
  imports: [ButtonDirective, SegmentedComponent, FileUploadComponent, IconComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5' },
  template: `
    @if (mode() === 'both') {
      <zc-segmented [label]="'mol.importar.camino' | transloco" [options]="paths()" [value]="path()" (valueChange)="setPath($event)" />
    }
    @if (path() === 'create') {
    <section class="grid gap-2" [attr.aria-label]="'mol.importar.paso1' | transloco">
      <h3 class="m-0 text-body font-semibold">{{ 'mol.importar.paso1' | transloco }}</h3>
      <p class="m-0 text-muted">{{ 'mol.importar.paso1Texto' | transloco }}</p>
      <div><button zcButton type="button" variant="outline" size="sm" (click)="downloadTemplate()"><zc-icon name="s:download-minimalistic" [size]="16" />{{ 'mol.importar.descargarPlantilla' | transloco }}</button></div>
    </section>
    } @else {
    <section class="grid gap-2" [attr.aria-label]="'mol.importar.paso1' | transloco">
      <h3 class="m-0 text-body font-semibold">{{ 'mol.importar.actualizar' | transloco }}</h3>
      <p class="m-0 text-muted">{{ 'mol.importar.actualizarTexto' | transloco }}</p>
      <div><button zcButton type="button" variant="outline" size="sm" (click)="downloadRecords()"><zc-icon name="s:download-minimalistic" [size]="16" />{{ 'mol.importar.descargarRegistros' | transloco }}</button></div>
    </section>
    }
    <section class="grid gap-3" [attr.aria-label]="'mol.importar.paso2' | transloco">
      <h3 class="m-0 text-body font-semibold">{{ 'mol.importar.paso2' | transloco }}</h3>
      <zc-file-upload accept=".xlsx,.csv" [maxMb]="maxMb()" [label]="'mol.importar.subir' | transloco" [(items)]="items" (added)="onAdded($event)" (removed)="reset()" (downloadErrors)="downloadErrors($event)" />
      @if (result(); as r) {
        @if (!r.fileError && path() === 'update' && diff(); as d) {
          <div class="grid gap-3 rounded-card bg-surface-2 p-4">
            <ul class="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 font-medium num" role="status">
              <li>{{ 'mol.importar.nuevos' | transloco: { n: d.counts.new } }}</li><li>{{ 'mol.importar.conCambios' | transloco: { n: d.counts.changed } }}</li>
              <li>{{ 'mol.importar.iguales' | transloco: { n: d.counts.same } }}</li>
              @if (d.counts.unknown) { <li class="text-danger">{{ 'mol.importar.desconocidos' | transloco: { n: d.counts.unknown } }}</li> }
              @if (d.counts.errors) { <li class="text-danger">{{ 'mol.importar.conErrores' | transloco: { n: d.counts.errors } }}</li> }
            </ul>
            @if (changedRows().length) {
              <div class="max-h-72 overflow-auto rounded-sm border border-border bg-surface" tabindex="0" [attr.aria-label]="'mol.importar.cambios' | transloco">
                <table class="w-full border-separate border-spacing-0 text-body-sm">
                  <caption class="sr-only">{{ 'mol.importar.cambios' | transloco }}</caption>
                  <thead><tr>
                    <th scope="col" class="sticky top-0 bg-surface-2 px-3 py-2 text-left text-caption font-medium text-muted">ID</th>
                    <th scope="col" class="sticky top-0 bg-surface-2 px-3 py-2 text-left text-caption font-medium text-muted">{{ 'mol.importar.dato' | transloco }}</th>
                    <th scope="col" class="sticky top-0 bg-surface-2 px-3 py-2 text-left text-caption font-medium text-muted">{{ 'mol.importar.antes' | transloco }}</th>
                    <th scope="col" class="sticky top-0 bg-surface-2 px-3 py-2 text-left text-caption font-medium text-muted">{{ 'mol.importar.ahora' | transloco }}</th>
                  </tr></thead>
                  <tbody>
                    @for (r of changedRows(); track r.row) {
                      @for (c of r.changes; track c.field; let first = $first) {
                        <tr>
                          <td class="border-t border-border px-3 py-2 num">{{ first ? r.id : '' }}</td>
                          <td class="border-t border-border px-3 py-2">{{ titleOf(c.field) }}</td>
                          <td class="border-t border-border px-3 py-2 text-muted">{{ c.before === undefined || c.before === '' ? ('mol.importar.vacio' | transloco) : c.before }}</td>
                          <td class="border-t border-border px-3 py-2 font-medium">{{ c.after }}</td>
                        </tr>
                      }
                    }
                  </tbody>
                </table>
              </div>
            } @else { <p class="m-0 text-body-sm text-muted">{{ 'mol.importar.sinCambios' | transloco }}</p> }
            <div>
              <button zcButton type="button" [disabled]="!applicable().length || busy()" [loading]="busy()" (click)="confirm()">{{ 'mol.importar.actualizarN' | transloco: { n: applicable().length } }}</button>
            </div>
          </div>
        } @else if (!r.fileError) {
          <div class="grid gap-3 rounded-card bg-surface-2 p-4">
            <p class="m-0 font-medium num" role="status">{{ summary() }}</p>
            @if (invalidCount() && validCount()) { <p class="m-0 text-body-sm text-muted">{{ 'mol.importar.omitidas' | transloco: { n: invalidCount() } }}</p> }
            @if (!validCount()) { <p class="m-0 text-body-sm text-danger">{{ 'mol.importar.sinValidas' | transloco }}</p> }
            <div>
              <button zcButton type="button" [disabled]="!validCount() || busy()" [loading]="busy()" (click)="confirm()">{{ 'mol.importar.importar' | transloco: { n: validCount() } }}</button>
            </div>
          </div>
        }
      }
    </section>`,
})
export class BulkImportComponent {
  readonly columns = input.required<readonly BulkColumn[]>();
  /** Llave que identifica cada fila para rechazar repetidas ("el correo"). */
  readonly keyOf = input<((v: BulkValues) => string) | undefined>(undefined);
  /** create: solo crea (por defecto). update: solo actualiza. both: la persona elige el camino. */
  readonly mode = input<'create' | 'update' | 'both'>('create');
  /** Registros que ya existen (para el camino «Actualizar existentes»); sus llaves son las de `columns`, incluido el ID. */
  readonly existing = input<readonly BulkValues[]>([]);
  /** Columna con el ID que identifica cada registro al actualizar. */
  readonly idKey = input('id');
  /** Al actualizar, un ID que no existe se importa como nuevo en vez de rechazarse. */
  readonly allowNew = input(false);
  readonly maxRows = input(1000);
  readonly maxMb = input(5);
  /** Nombre de la plantilla descargada ("plantilla-destinatarios-2026-11-20.xlsx"). */
  readonly templateName = input('plantilla');
  readonly busy = input(false);
  /** Filas válidas, con sus valores convertidos. */
  readonly imported = output<BulkValues[]>();

  private readonly t = injectTranslate();
  readonly pathChoice = signal<'create' | 'update' | null>(null);
  readonly path = computed(() => this.mode() === 'both' ? (this.pathChoice() ?? 'create') : this.mode() === 'update' ? 'update' : 'create');
  readonly paths = computed<ZcSegment<'create' | 'update'>[]>(() => [{ value: 'create', label: this.t('mol.importar.crear') }, { value: 'update', label: this.t('mol.importar.actualizar') }]);
  readonly items = signal<UploadItem[]>([]);
  readonly diff = computed<ImportDiff | null>(() => {
    const r = this.result();
    return r && !r.fileError && this.path() === 'update' ? diffImport(r.rows, this.existing(), this.idKey(), { allowNew: this.allowNew() }) : null;
  });
  readonly changedRows = computed(() => (this.diff()?.rows ?? []).filter(r => r.kind === 'changed'));
  /** Lo que se entrega al actualizar: filas con cambios y, si se permite, las nuevas. */
  readonly applicable = computed(() => (this.diff()?.rows ?? []).filter(r => r.kind === 'changed' || r.kind === 'new'));
  titleOf(key: string) { return this.columns().find(c => c.key === key)?.title ?? key; }
  setPath(p: 'create' | 'update' | null) { if (p) { this.pathChoice.set(p); this.items.set([]); this.result.set(null); } }
  readonly result = signal<BulkResult | null>(null);
  readonly validRows = computed(() => (this.result()?.rows ?? []).filter(r => !r.error));
  readonly validCount = computed(() => this.validRows().length);
  readonly invalidCount = computed(() => (this.result()?.rows.length ?? 0) - this.validCount());
  readonly summary = computed(() => (this.invalidCount()
    ? this.t('mol.importar.resumen', { validas: this.validCount(), errores: this.invalidCount() })
    : this.t('mol.importar.resumenOk', { validas: this.validCount() })));

  downloadTemplate() {
    const l = (k: string) => this.t('mol.importar.plantilla.' + k);
    const sheets = bulkTemplate(this.columns(), { data: l('datos'), instructions: l('instrucciones'), column: l('columna'), required: l('obligatoria'), whatToWrite: l('queEscribir'), example: l('ejemplo'), yes: l('si'), no: l('no') });
    downloadBlob(toXlsxSheets(sheets), MIME.xlsx, exportFileName(this.templateName(), 'xlsx', todayIso()));
  }

  private msg(e: BulkError) { return this.t('mol.importar.err.' + e.code, e.params); }

  async onAdded(added: UploadAdded[]) {
    for (const { id, file } of added) {
      let result: BulkResult;
      try {
        const matrix = /\.csv$/i.test(file.name) ? parseCsv(await file.text()) : (readXlsx(await file.arrayBuffer())[0]?.rows ?? []);
        // Al actualizar, una celda vacía deja el dato como está: solo el ID es obligatorio, y el ID no puede repetirse.
        const update = this.path() === 'update';
        const cols = update ? this.columns().map(c => ({ ...c, required: c.key === this.idKey() })) : [...this.columns()];
        result = processMatrix(cols, matrix, update ? (v => String(v[this.idKey()] ?? '')) : this.keyOf(), this.maxRows());
      } catch (e) {
        result = { rows: [], fileError: { code: 'invalidFile' } };
        if (!(e instanceof InvalidWorkbookError)) console.error(e);
      }
      this.result.set(result);
      const titles = new Map(this.columns().map(c => [c.key, c.title]));
      const rowErrors: UploadRowError[] = result.rows.filter(r => r.error).map(r => ({ row: r.row, column: titles.get(r.error!.field ?? '') ?? '', message: this.msg(r.error!) }));
      const valid = result.rows.length - rowErrors.length;
      const message = result.fileError ? this.msg(result.fileError)
        : rowErrors.length ? this.t('mol.importar.resumen', { validas: valid, errores: rowErrors.length }) : this.t('mol.importar.resumenOk', { validas: valid });
      this.items.update(l => l.map(it => it.id === id ? { ...it, status: result.fileError || (rowErrors.length && !valid) ? 'error' : 'done', progress: 100, message, rowErrors } : it));
    }
  }

  /** Informe de errores: CSV con Fila, Columna y Error. */
  downloadErrors(it: UploadItem) {
    const rows = [[this.t('ui.fila'), this.t('ui.columna'), this.t('ui.error')], ...(it.rowErrors ?? []).map(e => [e.row, e.column, e.message])];
    const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    downloadBlob(csv, MIME.csv, exportFileName('errores-' + it.name.replace(/\.[^.]+$/, ''), 'csv', todayIso()));
  }

  /** Registros actuales en Excel, con la columna de ID al principio, para editarlos y volver a subirlos. */
  downloadRecords() {
    const cols = [...this.columns()].sort((a, b) => (a.key === this.idKey() ? -1 : 0) - (b.key === this.idKey() ? -1 : 0));
    const rows = [cols.map(c => c.title), ...this.existing().map(e => cols.map(c => e[c.key] ?? ''))];
    downloadBlob(toXlsxSheets([{ name: this.t('mol.importar.plantilla.datos'), rows }]), MIME.xlsx, exportFileName(this.templateName() + '-registros', 'xlsx', todayIso()));
  }

  confirm() { this.imported.emit(this.path() === 'update' ? this.applicable().map(r => r.values) : this.validRows().map(r => r.values)); }
  reset() { this.result.set(null); }
}
