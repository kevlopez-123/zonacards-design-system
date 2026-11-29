import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeComponent } from '@zonacards/ui/badge';
import { CodeBlockComponent } from '@zonacards/ui/code-block';
import { IconComponent, IconName } from '@zonacards/ui/icon';
import { StateComponent } from '@zonacards/ui/state';
import { AtomosPage } from '../../../../src/app/features/catalogo/atomos.page';
import { CATALOG, PortStatus } from '../../../../src/app/features/catalogo/ds/catalog-index';
import { FundamentosPage } from '../../../../src/app/features/catalogo/fundamentos.page';
import { NivelPage } from '../../../../src/app/features/catalogo/nivel.page';
import manifestJson from '../../../zonacards-ui/skills/zonacards-ui/references/manifest.json';
import { FOCO } from './seccion-foco';

interface Member { name: string; type?: string; required?: boolean; default?: string; doc?: string }
interface Comp { selector: string; class: string; kind: string; inputs: Member[]; models: Member[]; outputs: Member[]; methods: { name: string; params: string; doc: string }[]; slots?: string[]; parts?: string[]; tokens?: Record<string, string[]> }
interface Entry { import: string; use: string; notFor?: string; components: Comp[] }
interface Used { name: string; entry: Entry; comps: Comp[] }

const MANIFEST = (manifestJson as unknown as { entries: Record<string, Entry> }).entries;
/** Selectores CSS de cada componente del manifiesto: sirven para saber cuáles aparecen dibujados en la demostración. */
const INDEX = Object.entries(MANIFEST).flatMap(([name, entry]) => entry.components.map(comp => ({
  name, entry, comp,
  sels: comp.selector.split(',').map(s => s.trim()).filter(s => !s.startsWith('ng-template')),
})));

const STATUS: Record<PortStatus, { tone: 'success' | 'warning' | 'neutral'; icon: IconName; label: string }> = {
  hecho: { tone: 'success', icon: 's:check-circle', label: 'Portado' },
  parcial: { tone: 'warning', icon: 's:clock-circle', label: 'Parcial' },
  pendiente: { tone: 'neutral', icon: 's:hourglass', label: 'Pendiente' },
};

/**
 * Página de un componente del catálogo: su demostración viva (la misma del catálogo, solo esa sección) y, debajo, lo que dice el sistema
 * de los componentes que son el tema de la sección (seccion-foco.ts): cuándo usarlos y cuándo no, cómo importarlos y su API exacta
 * (inputs, models, outputs, slots y métodos). Los demás componentes que la demostración dibuja (íconos, botones, los interruptores de la
 * propia demo) se listan aparte, sacados de lo que realmente está en pantalla, para que no se confundan con el tema de la página.
 */
@Component({
  selector: 'zc-docs-seccion',
  imports: [NgTemplateOutlet, RouterLink, BadgeComponent, CodeBlockComponent, IconComponent, StateComponent, FundamentosPage, AtomosPage, NivelPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid max-w-6xl min-w-0 grid-cols-[minmax(0,1fr)] gap-8' },
  template: `
    @if (found(); as f) {
      <header class="grid gap-3">
        <nav aria-label="Ruta de navegación">
          <ol class="m-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-body-sm text-muted">
            <li><a routerLink="/componentes" class="text-inherit hover:text-fg">Componentes</a></li>
            <li class="inline-flex items-center gap-1.5"><zc-icon name="s:alt-arrow-right" [size]="16" class="text-subtle" /><a [routerLink]="['/componentes', f.level.route]" class="text-inherit hover:text-fg">{{ f.level.title }}</a></li>
            <li class="inline-flex items-center gap-1.5"><zc-icon name="s:alt-arrow-right" [size]="16" class="text-subtle" /><span>{{ f.group.title }}</span></li>
          </ol>
        </nav>
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="text-display-sm font-semibold">{{ f.section.title }}</h1>
          <zc-badge [tone]="status[f.section.status].tone" [icon]="status[f.section.status].icon">{{ status[f.section.status].label }}</zc-badge>
        </div>
      </header>

      <section aria-labelledby="h-demo" class="min-w-0">
        <h2 id="h-demo" class="sr-only">Demostración</h2>
        <div #demo class="min-w-0">
          @switch (f.level.route) {
            @case ('fundamentos') { <zc-catalogo-fundamentos [only]="f.section.id" /> }
            @case ('atomos') { <zc-catalogo-atomos [only]="f.section.id" /> }
            @default { <zc-catalogo-nivel [nivel]="f.level.route" [only]="f.section.id" /> }
          }
        </div>
      </section>

      <section aria-labelledby="h-uso" class="grid min-w-0 gap-4">
        <h2 id="h-uso" class="text-heading font-semibold">Componentes de esta sección</h2>
        @if (focus().length) {
          <p class="max-w-[76ch] text-body text-muted">Cuándo usarlos y su API exacta. Se importan siempre por su punto de entrada, nunca desde <code>&#64;zonacards/ui</code>.</p>
          <ul class="m-0 grid list-none gap-4 p-0">
            @for (u of focus(); track u.name) { <li class="grid min-w-0"><ng-container [ngTemplateOutlet]="card" [ngTemplateOutletContext]="{ $implicit: u }" /></li> }
          </ul>
        } @else {
          <p class="max-w-[76ch] text-body text-muted">Esta sección muestra tokens y reglas del sistema (color, tipografía, espacio…) y no tiene un componente con API propia. Los valores de los tokens están en <a routerLink="/tokens">Tokens</a>.</p>
        }
      </section>

      @if (focus().length && others().length) {
        <section aria-labelledby="h-otros" class="grid min-w-0 gap-3">
          <h2 id="h-otros" class="text-title-sm font-semibold">También aparecen en la demostración</h2>
          <p class="max-w-[76ch] text-body-sm text-muted">Piezas de apoyo que la demostración dibuja pero que no son el tema de esta página (íconos, botones y los controles con que se cambia de variante). Cada una tiene su propia página.</p>
          <ul class="m-0 flex list-none flex-wrap gap-2 p-0">
            @for (u of others(); track u.name) {
              <li><code class="inline-flex min-h-8 items-center rounded-full border border-border bg-surface-2 px-3 text-caption text-muted" [attr.title]="null">{{ u.name }}</code></li>
            }
          </ul>
        </section>
      }

      <nav aria-label="Otros componentes del nivel" class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        @if (f.prev; as p) { <a [routerLink]="['/componentes', f.level.route, p.id]" class="inline-flex min-h-target items-center gap-2 text-body-sm text-fg no-underline hover:underline"><zc-icon name="s:alt-arrow-left" [size]="16" />{{ p.title }}</a> } @else { <span></span> }
        @if (f.next; as n) { <a [routerLink]="['/componentes', f.level.route, n.id]" class="inline-flex min-h-target items-center gap-2 text-body-sm text-fg no-underline hover:underline">{{ n.title }}<zc-icon name="s:alt-arrow-right" [size]="16" /></a> }
      </nav>
    } @else {
      <zc-state icon="s:magnifier" title="No encontramos este componente" text="Puede que el enlace sea antiguo. Elige uno del índice del nivel.">
        <a routerLink="/componentes" class="text-fg">Ver todos los componentes</a>
      </zc-state>
    }

    <ng-template #card let-u>
      <div class="grid min-w-0 gap-3 rounded-card border border-border bg-surface p-(--space-card-inset)">
        <h3 class="text-title-sm font-semibold"><code>&#64;zonacards/ui/{{ u.name }}</code></h3>
        <dl class="m-0 grid gap-1 text-body-sm">
          <div class="flex flex-wrap gap-x-2"><dt class="font-medium text-fg">Para:</dt><dd class="m-0 min-w-0 flex-1 text-muted">{{ u.entry.use }}</dd></div>
          @if (u.entry.notFor) { <div class="flex flex-wrap gap-x-2"><dt class="font-medium text-fg">No para:</dt><dd class="m-0 min-w-0 flex-1 text-muted">{{ u.entry.notFor }}</dd></div> }
        </dl>
        <zc-code-block language="text" [code]="importLine(u)" />
        @for (c of u.comps; track c.selector) {
          <details class="rounded-sm border border-border">
            <summary class="flex min-h-target cursor-pointer flex-wrap items-center gap-x-3 px-3 text-body-sm font-medium"><code>{{ c.selector }}</code><span class="text-muted">{{ c.class }}</span></summary>
            <div class="grid min-w-0 gap-3 border-t border-border p-3">
              @if (anatomy(c); as a) {
                <div class="grid min-w-0 gap-1.5">
                  <h4 class="m-0 text-caption font-semibold text-fg">Anatomía</h4>
                  <p class="m-0 text-caption text-muted">Qué lleva dentro, en el orden en que se dibuja: cada hueco es un atributo que se pone en el elemento hijo.</p>
                  <zc-code-block language="text" [code]="a" />
                </div>
              }
              @if (c.inputs.length) {
                <div class="min-w-0 overflow-x-auto" tabindex="0" role="region" [attr.aria-label]="'Inputs de ' + c.selector">
                  <table class="w-full text-left text-caption">
                    <thead><tr class="text-muted"><th class="py-1 pr-3 font-medium">Input</th><th class="py-1 pr-3 font-medium">Tipo</th><th class="py-1 pr-3 font-medium">Por defecto</th><th class="py-1 font-medium">Descripción</th></tr></thead>
                    <tbody>
                      @for (m of c.inputs; track m.name) {
                        <tr class="border-t border-border align-top">
                          <td class="py-1.5 pr-3"><code>[{{ m.name }}]</code>@if (m.required) { <span class="ml-1 text-danger">obligatorio</span> }</td>
                          <td class="py-1.5 pr-3 text-muted"><code>{{ m.type || '—' }}</code></td>
                          <td class="py-1.5 pr-3 text-muted"><code>{{ m.default || '—' }}</code></td>
                          <td class="py-1.5 text-muted">{{ m.doc || '' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
              @if (c.models.length) { <p class="m-0 text-caption text-muted"><strong class="text-fg">Models:</strong> @for (m of c.models; track m.name) { <code>[({{ m.name }})]</code>{{ ' ' }} }</p> }
              @if (c.outputs.length) { <p class="m-0 text-caption text-muted"><strong class="text-fg">Outputs:</strong> @for (m of c.outputs; track m.name) { <code>({{ m.name }})</code>{{ ' ' }} }</p> }
              @if (c.slots?.length) { <p class="m-0 text-caption text-muted"><strong class="text-fg">Slots (atributo en el hijo):</strong> @for (s of c.slots ?? []; track s) { <code>{{ s }}</code>{{ ' ' }} }</p> }
              @if (c.methods.length) { <p class="m-0 text-caption text-muted"><strong class="text-fg">Métodos:</strong> @for (m of c.methods; track m.name) { <code>{{ m.name }}({{ m.params }})</code>{{ ' ' }} }</p> }
              @if (!c.inputs.length && !c.models.length && !c.outputs.length && !c.slots?.length && !c.methods.length) { <p class="m-0 text-caption text-muted">Sin entradas: se usa tal cual.</p> }
              @if (tokenGroups(c); as groups) {
                @if (groups.length) {
                  <div class="grid min-w-0 gap-1.5">
                    <h4 class="m-0 text-caption font-semibold text-fg">Tokens que usa</h4>
                    <p class="m-0 text-caption text-muted">Lo que su código toma del sistema (nunca valores sueltos), por familia. Los valores están en <a routerLink="/tokens" class="text-fg">Tokens</a>.</p>
                    <dl class="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-caption">
                      @for (g of groups; track g[0]) {
                        <dt class="text-muted">{{ g[0] }}</dt>
                        <dd class="m-0 flex min-w-0 flex-wrap gap-1">@for (t of g[1]; track t) { <code class="rounded-full border border-border bg-surface-2 px-2 py-0.5">{{ t }}</code> }</dd>
                      }
                    </dl>
                  </div>
                }
              }
            </div>
          </details>
        }
      </div>
    </ng-template>`,
})
export class SeccionPage {
  readonly nivel = input.required<string>();
  readonly id = input.required<string>();
  readonly status = STATUS;
  private readonly demo = viewChild<ElementRef<HTMLElement>>('demo');
  /** Lo que la demostración dibuja ahora mismo (se actualiza al cargar por partes). */
  private readonly drawn = signal<Used[]>([]);

  readonly found = computed(() => {
    const level = CATALOG.find(l => l.route === this.nivel());
    if (!level) return null;
    const flat = level.groups.flatMap(g => g.sections.map(section => ({ group: g, section })));
    const i = flat.findIndex(x => x.section.id === this.id());
    if (i < 0) return null;
    return { level, group: flat[i].group, section: flat[i].section, prev: flat[i - 1]?.section ?? null, next: flat[i + 1]?.section ?? null };
  });

  /** Los componentes que son el tema de la sección (seccion-foco.ts): sus guías y su API completa. */
  readonly focus = computed<Used[]>(() => (FOCO[this.id()] ?? []).filter(n => MANIFEST[n]).map(name => ({ name, entry: MANIFEST[name], comps: MANIFEST[name].components })));
  /** Lo demás que se ve en la demostración, sin repetir los protagonistas. */
  readonly others = computed(() => { const f = new Set(FOCO[this.id()] ?? []); return this.drawn().filter(u => !f.has(u.name)); });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const scan = () => { const el = this.demo()?.nativeElement; if (el) this.drawn.set(this.scanUsed(el)); };
      // La demostración se dibuja por partes (@defer, gráficos): se vuelve a mirar cuando cambia, con una pausa para no hacerlo en cada nodo.
      const observer = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(scan, 250); });
      const el = this.demo()?.nativeElement;
      if (el) { observer.observe(el, { childList: true, subtree: true }); scan(); }
      destroyRef.onDestroy(() => { observer.disconnect(); clearTimeout(timer); });
    });
  }

  /** Anatomía: el componente con sus huecos en el orden en que se dibujan (los obligatorios como inputs). Sin huecos, no hay anatomía que mostrar. */
  anatomy(c: Comp): string | null {
    const parts = c.parts ?? [];
    if (!parts.length) return null;
    const m = c.selector.split(',')[0].trim().match(/^([a-z][\w-]*)?(?:\[(\w+)\])?$/i);
    const tag = m?.[1] || 'div', attr = m?.[2] ? ' ' + m[2] : '';
    const required = c.inputs.filter(i => i.required).map(i => ` [${i.name}]="…"`).join('');
    const body = parts.map(p => {
      if (p === '*') return '  …contenido…';
      const s = p.match(/^([a-z][\w-]*)?\[(\w+)(?:=["']?([^"'\]]+)["']?)?\]$/i);
      if (s) { const t = s[1] || 'div'; return `  <${t} ${s[2]}${s[3] ? `="${s[3]}"` : ''}>…</${t}>`; }
      return `  <!-- ${p} -->`;
    });
    return [`<${tag}${attr}${required}>`, ...body, `</${tag}>`].join('\n');
  }

  /** Los tokens que usa el componente, por familia ([familia, lista]). */
  tokenGroups(c: Comp): [string, string[]][] { return Object.entries(c.tokens ?? {}); }

  importLine(u: Used) { return `import { ${u.comps.map(c => c.class).join(', ')} } from '@zonacards/ui/${u.name}';`; }

  private scanUsed(root: HTMLElement): Used[] {
    const byEntry = new Map<string, Used>();
    for (const x of INDEX) {
      const present = x.sels.some(s => { try { return !!root.querySelector(s); } catch { return false; } });
      if (!present) continue;
      const u = byEntry.get(x.name) ?? { name: x.name, entry: x.entry, comps: [] };
      u.comps.push(x.comp);
      byEntry.set(x.name, u);
    }
    return [...byEntry.values()];
  }
}
