import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BadgeComponent } from '@zonacards/ui/badge';
import { CARD } from '@zonacards/ui/card';
import { FieldComponent, InputDirective } from '@zonacards/ui/field';
import { IconName } from '@zonacards/ui/icon';
import { InputGroupComponent } from '@zonacards/ui/input-group';
import { StateComponent } from '@zonacards/ui/state';
import { CATALOG, PortStatus } from '../../../../src/app/features/catalogo/ds/catalog-index';

const STATUS: Record<PortStatus, { tone: 'success' | 'warning' | 'neutral'; icon: IconName; label: string }> = {
  hecho: { tone: 'success', icon: 's:check-circle', label: 'Portado' },
  parcial: { tone: 'warning', icon: 's:clock-circle', label: 'Parcial' },
  pendiente: { tone: 'neutral', icon: 's:hourglass', label: 'Pendiente' },
};
const LEVEL_ICON: Record<string, IconName> = { fundamentos: 's:ruler-pen', atomos: 's:atom', moleculas: 's:widget-2', organismos: 's:widget-4', plantillas: 's:document' };
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const GRID = 'm-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,var(--card-w-sm)),1fr))] gap-4 p-0';

/** /componentes: los cinco niveles y un buscador que encuentra cualquier sección por nombre. */
@Component({
  selector: 'zc-docs-componentes',
  imports: [RouterLink, ...CARD, FieldComponent, InputDirective, InputGroupComponent, StateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid max-w-6xl min-w-0 grid-cols-[minmax(0,1fr)] gap-8' },
  template: `
    <header class="grid gap-3">
      <h1 class="text-display-sm font-semibold">Componentes</h1>
      <p class="max-w-[72ch] text-body text-muted">{{ total }} secciones en {{ levels.length }} niveles, cada una con su demostración viva, cuándo usarla y su API exacta. Elige un nivel o busca por nombre.</p>
    </header>

    <zc-field label="Buscar un componente" class="max-w-lg">
      <zc-input-group prefixIcon="s:magnifier"><input zcInput type="search" placeholder="Ej. Select, Tabla, Logos" [value]="q()" (input)="q.set($any($event.target).value)" /></zc-input-group>
    </zc-field>

    @if (q().trim()) {
      <section aria-labelledby="h-res" class="grid gap-4">
        <h2 id="h-res" class="text-heading font-semibold">{{ results().length }} {{ results().length === 1 ? 'resultado' : 'resultados' }}</h2>
        @if (results().length) {
          <ul [class]="grid">
            @for (r of results(); track r.section.id) {
              <li class="grid min-w-0"><zc-card class="h-full" [title]="r.section.title" [eyebrow]="r.level.title + ' · ' + r.group.title" [link]="['/componentes', r.level.route, r.section.id]" /></li>
            }
          </ul>
        } @else {
          <zc-state icon="s:magnifier" title="Sin resultados" text="Prueba con otra palabra o elige un nivel." />
        }
      </section>
    } @else {
      <section aria-labelledby="h-niveles" class="grid gap-4">
        <h2 id="h-niveles" class="text-heading font-semibold">Niveles</h2>
        <ul [class]="gridWide">
          @for (l of levels; track l.id) {
            <!-- El li es una grilla y la tarjeta ocupa todo su alto: las tarjetas de una fila miden lo mismo, sin huecos debajo de las más cortas. -->
            <li class="grid min-w-0">
              <zc-card class="h-full" [title]="l.title" [subtitle]="l.subtitle" [icon]="icon[l.route]" [link]="['/componentes', l.route]">
                <p class="m-0 text-body-sm text-muted">{{ count(l) }} secciones: {{ groupNames(l) }}.</p>
              </zc-card>
            </li>
          }
        </ul>
      </section>
      <section aria-labelledby="h-mas" class="grid gap-3">
        <h2 id="h-mas" class="text-heading font-semibold">Para armar una pantalla</h2>
        <ul class="m-0 grid list-disc gap-2 pl-5 text-body text-muted">
          <li><a routerLink="/recetas" class="text-fg">Recetas de pantalla</a>: listado, ficha, formulario, flujo de varios pasos y dashboard, ya compuestos con estos componentes.</li>
          <li><a routerLink="/api" class="text-fg">API de componentes</a>: inputs, models, outputs, slots y métodos de todo el sistema en una sola página.</li>
          <li><a routerLink="/guia-ia" class="text-fg">Guía para asistentes de código</a>: las reglas que se comprueban con <code>zc-check</code> y cómo usar el servidor MCP.</li>
        </ul>
      </section>
    }`,
})
export class ComponentesHome {
  readonly levels = CATALOG;
  readonly icon = LEVEL_ICON;
  readonly grid = GRID;
  readonly gridWide = GRID.replace('--card-w-sm', '--card-w');
  readonly q = signal('');
  readonly total = CATALOG.flatMap(l => l.groups.flatMap(g => g.sections)).length;
  readonly results = computed(() => {
    const q = norm(this.q().trim());
    return !q ? [] : CATALOG.flatMap(level => level.groups.flatMap(group => group.sections.map(section => ({ level, group, section }))))
      .filter(r => norm(r.section.title).includes(q) || r.section.id.includes(q) || norm(r.group.title).includes(q));
  });
  count(l: (typeof CATALOG)[number]) { return l.groups.reduce((n, g) => n + g.sections.length, 0); }
  groupNames(l: (typeof CATALOG)[number]) { return l.groups.map(g => g.title.toLowerCase()).join(', '); }
}

/** /componentes/<nivel>: las secciones del nivel por grupos; cada una abre su página. Un enlace antiguo con #id lleva directo a la sección. */
@Component({
  selector: 'zc-docs-nivel-indice',
  imports: [RouterLink, ...CARD, BadgeComponent, StateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid max-w-6xl min-w-0 grid-cols-[minmax(0,1fr)] gap-8' },
  template: `
    @if (level(); as l) {
      <header class="grid gap-3">
        <nav aria-label="Ruta de navegación"><a routerLink="/componentes" class="text-body-sm text-muted hover:text-fg">Componentes</a></nav>
        <h1 class="text-display-sm font-semibold">{{ l.title }}</h1>
        <p class="max-w-[72ch] text-body text-muted">{{ l.subtitle }}.</p>
      </header>
      @for (g of l.groups; track g.title) {
        <section class="grid gap-4" [attr.aria-label]="g.title">
          <h2 class="flex items-center gap-2 text-caption font-semibold tracking-wide text-muted uppercase">{{ g.title }}<span class="text-subtle num">{{ g.sections.length }}</span><span class="h-px flex-1 bg-border" aria-hidden="true"></span></h2>
          <ul [class]="grid">
            @for (s of g.sections; track s.id) {
              <li class="grid min-w-0">
                <zc-card class="h-full" [title]="s.title" [link]="['/componentes', l.route, s.id]">
                  <zc-badge [tone]="status[s.status].tone" [icon]="status[s.status].icon">{{ status[s.status].label }}</zc-badge>
                </zc-card>
              </li>
            }
          </ul>
        </section>
      }
    } @else {
      <zc-state icon="s:magnifier" title="No existe ese nivel" text="Los niveles son fundamentos, átomos, moléculas, organismos y plantillas.">
        <a routerLink="/componentes" class="text-fg">Ver todos los componentes</a>
      </zc-state>
    }`,
})
export class NivelIndicePage {
  readonly nivel = input.required<string>();
  readonly status = STATUS;
  readonly grid = GRID;
  readonly level = computed(() => CATALOG.find(l => l.route === this.nivel()) ?? null);
  private readonly router = inject(Router);
  private readonly fragment = toSignal(inject(ActivatedRoute).fragment);

  constructor() {
    // Enlaces de antes (/componentes/organismos#o-table): la sección ahora tiene su página.
    effect(() => {
      const l = this.level(), f = this.fragment();
      if (l && f && l.groups.some(g => g.sections.some(s => s.id === f))) void this.router.navigate(['/componentes', l.route, f], { replaceUrl: true });
    });
  }
}
