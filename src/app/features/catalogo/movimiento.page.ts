import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ButtonDirective } from '@zonacards/ui/button';
import { IconComponent } from '@zonacards/ui/icon';
import { CheckboxComponent } from '@zonacards/ui/checkbox';
import { SegmentedComponent, ZcSegment } from '@zonacards/ui/segmented';
import { SwitchComponent } from '@zonacards/ui/switch';
import { TagsFieldComponent } from '@zonacards/ui/tags-field';
import { DsGroupComponent, DsLevelComponent, DsSectionComponent } from './ds/ds-layout';

type Demo = 'menu' | 'toast' | 'check' | 'cifras';
const SPEEDS: readonly ZcSegment<string>[] = [{ value: '1', label: 'Normal' }, { value: '4', label: 'Lenta ×4' }];
const VALUES = ['1.248', '1.249', '1.302', '1.299', '2.001', '1.998'];

/**
 * Catálogo · Movimiento: lado a lado, el movimiento anterior del sistema y el nuevo, adaptado de las ideas de transitions.dev (menú, popover, select,
 * toast y cifras del KPI ya lo usan por tokens). Son réplicas ligeras con los mismos tokens para sentir la diferencia. El check es propuesta.
 */
@Component({
  selector: 'zc-catalogo-movimiento',
  imports: [DsLevelComponent, DsGroupComponent, DsSectionComponent, ButtonDirective, IconComponent, SegmentedComponent, CheckboxComponent, SwitchComponent, TagsFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--k]': 'k()' },
  styles: `
    /* Anterior: lo que dibujaba el sistema antes (valores fijos de entonces). */
    .a-menu { opacity: 0; transform: scale(.98); transform-origin: top left; pointer-events: none;
      transition: opacity calc(var(--dur-exit) * var(--k)) var(--motion-ease-exit), transform calc(var(--dur-exit) * var(--k)) var(--motion-ease-exit); }
    .on .a-menu { opacity: 1; transform: none; pointer-events: auto;
      transition: opacity calc(var(--dur-base) * var(--k)) var(--motion-ease-enter), transform calc(var(--dur-base) * var(--k)) var(--motion-ease-enter); }
    .a-toast { opacity: 0; transform: translateY(4px); transition: opacity calc(var(--dur-exit) * var(--k)) ease-out, transform calc(var(--dur-exit) * var(--k)) ease-out; }
    .on .a-toast { opacity: 1; transform: none; transition: opacity calc(180ms * var(--k)) ease-out, transform calc(180ms * var(--k)) ease-out; }
    .a-check { opacity: 0; transition: opacity calc(var(--dur-base) * var(--k)) var(--motion-ease-standard); }
    .on .a-check { opacity: 1; }

    /* Nuevo: los tokens que ya usan los componentes (--dur-pop-*, --dur-toast-*, --motion-ease-pop, --scale-pop, --distance-rise, --blur-soft). */
    .p-menu { opacity: 0; transform: scale(var(--scale-pop)); transform-origin: top left; pointer-events: none;
      transition: opacity calc(var(--dur-pop-out) * var(--k)) var(--motion-ease-pop), transform calc(var(--dur-pop-out) * var(--k)) var(--motion-ease-pop); }
    .on .p-menu { opacity: 1; transform: none; pointer-events: auto;
      transition: opacity calc(var(--dur-pop-in) * var(--k)) var(--motion-ease-pop), transform calc(var(--dur-pop-in) * var(--k)) var(--motion-ease-pop); }
    .p-toast { opacity: 0; transform: translateY(var(--distance-rise)) scale(var(--scale-pop)); filter: blur(var(--blur-soft));
      transition: opacity calc(var(--dur-toast-out) * var(--k)) var(--motion-ease-pop), transform calc(var(--dur-toast-out) * var(--k)) var(--motion-ease-pop), filter calc(var(--dur-toast-out) * var(--k)) var(--motion-ease-pop); }
    .on .p-toast { opacity: 1; transform: none; filter: none;
      transition: opacity calc(var(--dur-toast-in) * var(--k)) var(--motion-ease-pop), transform calc(var(--dur-toast-in) * var(--k)) var(--motion-ease-pop), filter calc(var(--dur-toast-in) * var(--k)) var(--motion-ease-pop); }
    /* Check: el checkbox real dibuja su trazo (--dur-check); aquí se muestra la versión ampliada con el disco. */
    .p-disc { opacity: 0; transform: scale(.8); transition: opacity calc(150ms * var(--k)) ease-out, transform calc(150ms * var(--k)) ease-out; }
    .on .p-disc { opacity: 1; transform: none; transition: opacity calc(250ms * var(--k)) cubic-bezier(.34, 1.36, .64, 1), transform calc(250ms * var(--k)) cubic-bezier(.34, 1.36, .64, 1); }
    .p-tick { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset calc(100ms * var(--k)) ease-out; }
    .on .p-tick { stroke-dashoffset: 0; transition: stroke-dashoffset calc(300ms * var(--k)) var(--motion-ease-pop) calc(150ms * var(--k)); }
  `,
  template: `
    <div class="grid grid-cols-[minmax(0,1fr)] gap-12">
      <zc-ds-level title="Movimiento" subtitle="Antes y después de adaptar las ideas de transitions.dev" />
      <zc-ds-group title="Comparación" [count]="4" />

      <zc-ds-section dsId="mov-compara" title="Movimiento: antes y después" [panel]="false"
        description="Ya aplicado en menú, popover, select, toast, KPI, checkbox, radio, switch, botón con carga y chips y filas que entran y salen. Pulsa Alternar en cada caso: se ve la apertura y el cierre. «Lenta ×4» estira los tiempos para ver la curva. Con «reducir movimiento» activado en el sistema operativo todo pasa en 1 ms, como en el resto del sistema.">
        <div class="flex flex-wrap items-center gap-3">
          <zc-segmented size="sm" label="Velocidad" [options]="speeds" [(value)]="speed" />
          <span class="text-caption text-muted">Las dos columnas comparten velocidad y se activan a la vez.</span>
        </div>

        <!-- Menú -->
        <section class="grid gap-3 rounded-lg border border-border bg-surface p-5 shadow-1 md:p-6" aria-labelledby="mov-menu-t">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h4 id="mov-menu-t" class="text-title-sm font-semibold">Apertura de un menú</h4>
            <button zcButton variant="outline" size="sm" (click)="flip('menu')">Alternar</button>
          </div>
          <div class="grid gap-4 md:grid-cols-2" [class.on]="on().menu">
            <div class="grid content-start gap-2"><span class="text-caption font-semibold uppercase tracking-wide text-muted">Anterior</span>
              <div class="relative h-44 rounded-md border border-border bg-surface-2 p-3">
                <span zcButton variant="outline" size="sm" class="pointer-events-none">Acciones <zc-icon name="s:alt-arrow-down" [size]="16" /></span>
                <ul class="a-menu absolute top-14 left-3 m-0 grid w-48 list-none gap-0.5 rounded-control border border-border bg-popover p-1 shadow-2">
                  @for (i of items; track i) { <li class="rounded-sm px-2 py-1.5 text-body-sm">{{ i }}</li> }
                </ul>
              </div>
              <span class="text-caption text-muted">Entraba en 200 ms con --ease-enter y escala 0,98. Salía en 160 ms.</span></div>
            <div class="grid content-start gap-2"><span class="text-caption font-semibold uppercase tracking-wide text-primary">Nuevo (aplicado)</span>
              <div class="relative h-44 rounded-md border border-border bg-surface-2 p-3">
                <span zcButton variant="outline" size="sm" class="pointer-events-none">Acciones <zc-icon name="s:alt-arrow-down" [size]="16" /></span>
                <ul class="p-menu absolute top-14 left-3 m-0 grid w-48 list-none gap-0.5 rounded-control border border-border bg-popover p-1 shadow-2">
                  @for (i of items; track i) { <li class="rounded-sm px-2 py-1.5 text-body-sm">{{ i }}</li> }
                </ul>
              </div>
              <span class="text-caption text-muted">Entra en 250 ms con escala 0,97 y la curva --motion-ease-pop. Sale en 150 ms.</span></div>
          </div>
        </section>

        <!-- Toast -->
        <section class="grid gap-3 rounded-lg border border-border bg-surface p-5 shadow-1 md:p-6" aria-labelledby="mov-toast-t">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h4 id="mov-toast-t" class="text-title-sm font-semibold">Toast</h4>
            <button zcButton variant="outline" size="sm" (click)="flip('toast')">Alternar</button>
          </div>
          <div class="grid gap-4 md:grid-cols-2" [class.on]="on().toast">
            <div class="grid content-start gap-2"><span class="text-caption font-semibold uppercase tracking-wide text-muted">Anterior</span>
              <div class="relative h-32 overflow-hidden rounded-md border border-border bg-surface-2">
                <div class="a-toast absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-control border border-border bg-popover px-3 py-2.5 text-body-sm shadow-2"><zc-icon name="s:check-circle" [size]="20" class="text-success" />Lote guardado</div>
              </div>
              <span class="text-caption text-muted">Subía 4 px y aparecía en 180 ms.</span></div>
            <div class="grid content-start gap-2"><span class="text-caption font-semibold uppercase tracking-wide text-primary">Nuevo (aplicado)</span>
              <div class="relative h-32 overflow-hidden rounded-md border border-border bg-surface-2">
                <div class="p-toast absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-control border border-border bg-popover px-3 py-2.5 text-body-sm shadow-2"><zc-icon name="s:check-circle" [size]="20" class="text-success" />Lote guardado</div>
              </div>
              <span class="text-caption text-muted">Sube 16 px con escala 0,97 y 2 px de desenfoque. Entra en 350 ms (la salida de 250 ms queda para la segunda tanda).</span></div>
          </div>
        </section>

        <!-- Check -->
        <section class="grid gap-3 rounded-lg border border-border bg-surface p-5 shadow-1 md:p-6" aria-labelledby="mov-check-t">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h4 id="mov-check-t" class="text-title-sm font-semibold">Confirmación (check)</h4>
            <button zcButton variant="outline" size="sm" (click)="flip('check')">Alternar</button>
          </div>
          <div class="grid gap-4 md:grid-cols-2" [class.on]="on().check">
            <div class="grid content-start gap-2"><span class="text-caption font-semibold uppercase tracking-wide text-muted">Anterior: aparece con fade</span>
              <div class="grid h-32 place-items-center rounded-md border border-border bg-surface-2">
                <zc-icon name="s:check-circle" [size]="32" class="a-check text-success" />
              </div>
              <span class="text-caption text-muted">El ícono con fade de 200 ms.</span></div>
            <div class="grid content-start gap-2"><span class="text-caption font-semibold uppercase tracking-wide text-primary">Nuevo (aplicado a checkbox)</span>
              <div class="grid h-32 place-items-center rounded-md border border-border bg-surface-2">
                <svg viewBox="0 0 56 56" class="size-8" aria-hidden="true">
                  <circle class="p-disc" cx="28" cy="28" r="26" fill="var(--success-bg)" stroke="var(--success-fg)" stroke-width="2" style="transform-origin:center" />
                  <path class="p-tick" pathLength="1" d="M17 29.5l8 8 15-17" fill="none" stroke="var(--success-fg)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </div>
              <span class="text-caption text-muted">El disco entra con un pequeño rebote y el trazo se dibuja 150 ms después. El checkbox ya dibuja su trazo (300 ms); radio y switch usan el rebote.</span></div>
          </div>
        </section>

        <!-- Cifras -->
        <section class="grid gap-3 rounded-lg border border-border bg-surface p-5 shadow-1 md:p-6" aria-labelledby="mov-cifras-t">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h4 id="mov-cifras-t" class="text-title-sm font-semibold">Cambio de cifras (KPI)</h4>
            <button zcButton variant="outline" size="sm" (click)="nextValue()">Cambiar valor</button>
          </div>
          <div class="grid gap-4 md:grid-cols-2">
            <div class="grid content-start gap-2"><span class="text-caption font-semibold uppercase tracking-wide text-muted">Anterior</span>
              <div class="grid h-32 place-items-center rounded-md border border-border bg-surface-2"><span class="text-display-sm font-semibold num">{{ value() }}</span></div>
              <span class="text-caption text-muted">El número cambiaba de golpe.</span></div>
            <div class="grid content-start gap-2"><span class="text-caption font-semibold uppercase tracking-wide text-primary">Nuevo (aplicado)</span>
              <div class="grid h-32 place-items-center rounded-md border border-border bg-surface-2" [class]="changed() ? '[--zc-digit-op:0] [--zc-digit-dy:var(--distance-digit)] [--zc-digit-blur:var(--blur-soft)]' : ''">
                <span class="text-display-sm font-semibold num" role="img" [attr.aria-label]="value()">
                  @for (d of digits(); track $index + ':' + d) { <span class="inline-block animate-digit" style="animation-duration: calc(var(--dur-digit) * var(--k))" aria-hidden="true">{{ d }}</span> }
                </span>
              </div>
              <span class="text-caption text-muted">Solo las cifras que cambian suben 4 px desde un desenfoque de 2 px, en 250 ms (así lo hace ahora zc-kpi).</span></div>
          </div>
        </section>

        <!-- Componentes reales -->
        <section class="grid gap-4 rounded-lg border border-border bg-surface p-5 shadow-1 md:p-6" aria-labelledby="mov-real-t">
          <div class="grid gap-1">
            <h4 id="mov-real-t" class="text-title-sm font-semibold">Componentes reales</h4>
            <p class="max-w-[76ch] text-body-sm text-muted">Sin réplicas: el botón con carga, el checkbox, el switch y los chips que entran y salen son los de la librería.</p>
          </div>
          <div class="grid gap-5 md:grid-cols-2">
            <div class="grid content-start gap-3">
              <span class="text-caption font-semibold uppercase tracking-wide text-muted">Botón con carga</span>
              <div class="flex flex-wrap gap-3">
                <button zcButton [loading]="saving()" (click)="save()">Guardar campaña</button>
                <button zcButton variant="outline" [loading]="saving()" (click)="save()">Exportar</button>
                <button zcButton variant="danger" [loading]="saving()" (click)="save()">Anular</button>
              </div>
              <span class="text-caption text-muted">Ocupa el mismo ancho: la etiqueta se oculta y un anillo gira en su lugar.</span>
            </div>
            <div class="grid content-start gap-3">
              <span class="text-caption font-semibold uppercase tracking-wide text-muted">Checkbox y switch</span>
              <zc-checkbox [(checked)]="check">Incluir en liquidaciones</zc-checkbox>
              <zc-switch [(checked)]="sw">Alertas de stock</zc-switch>
            </div>
            <div class="grid content-start gap-3 md:col-span-2">
              <span class="text-caption font-semibold uppercase tracking-wide text-muted">Chips que entran y salen</span>
              <zc-tags-field [(value)]="tags" placeholder="Escribe y pulsa Enter" />
            </div>
          </div>
        </section>
      </zc-ds-section>
    </div>
  `,
})
export class MovimientoPage {
  protected readonly speeds = SPEEDS;
  protected readonly items = ['Ver ficha', 'Enviar códigos', 'Descargar Excel'];
  protected readonly speed = signal<string | null>('1');
  protected readonly k = computed(() => Number(this.speed() ?? '1'));
  protected readonly on = signal<Record<Demo, boolean>>({ menu: false, toast: false, check: false, cifras: false });
  private readonly index = signal(0);
  protected readonly changed = computed(() => this.index() > 0);
  protected readonly value = computed(() => VALUES[this.index() % VALUES.length]);
  protected readonly digits = computed(() => [...this.value()]);

  protected readonly saving = signal(false);
  protected readonly check = signal(false);
  protected readonly sw = signal(false);
  protected readonly tags = signal<string[]>(['Navidad', 'Interbank']);
  protected save() { if (this.saving()) return; this.saving.set(true); setTimeout(() => this.saving.set(false), 1800); }
  protected flip(d: Demo) { this.on.update(o => ({ ...o, [d]: !o[d] })); }
  protected nextValue() { this.index.update(i => i + 1); }
}
