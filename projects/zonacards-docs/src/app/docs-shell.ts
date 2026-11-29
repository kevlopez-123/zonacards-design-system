import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { CATALOG } from '../../../../src/app/features/catalogo/ds/catalog-index';
import { ButtonDirective } from '@zonacards/ui/button';
import { IconComponent, IconName } from '@zonacards/ui/icon';
import { SegmentedComponent, ZcSegment } from '@zonacards/ui/segmented';
import { injectMedia, NARROW_QUERY } from '@zonacards/ui/core';
import { Brand, ThemeService } from '../../../../src/app/core/theme/theme.service';
import pkg from '../../../zonacards-ui/package.json';

interface NavLink { link: string; label: string; icon: IconName; exact?: boolean }

/** Marco del sitio: barra superior con tema y marca, navegación lateral (cajón en el celular) y contenido. */
@Component({
  selector: 'zc-docs-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonDirective, IconComponent, SegmentedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-h-dvh' },
  template: `
    <a href="#contenido" class="sr-only z-(--z-toast) rounded-sm bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Saltar al contenido</a>
    <header class="sticky top-0 z-(--z-floating) flex h-topbar items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur md:px-6">
      @if (narrow()) {
        <button zcButton variant="ghost" size="icon" [attr.aria-expanded]="menu()" aria-controls="docs-nav" aria-label="Menú" (click)="menu.set(!menu())"><zc-icon name="s:hamburger-menu" /></button>
      }
      <a routerLink="/" class="flex items-center gap-2 text-fg no-underline" aria-label="Zonacards UI, inicio">
        <!-- Logo oficial (assets/brand/zonacards): isotipo en pantallas angostas y logotipo completo desde sm, en su versión clara u oscura. -->
        <img src="brand/zonacards/zonacards-isotype.svg" alt="" width="32" height="32" class="size-8 sm:hidden" />
        <img src="brand/zonacards/zonacards-logo-light.svg" alt="" width="139" height="32" class="hidden h-6 w-auto sm:block dark:sm:hidden" />
        <img src="brand/zonacards/zonacards-logo-dark.svg" alt="" width="139" height="32" class="hidden h-6 w-auto dark:sm:block" />
        <strong class="text-body whitespace-nowrap">UI</strong>
        <span class="rounded-full bg-surface-2 px-2 py-0.5 text-tiny text-muted num max-sm:hidden">v{{ version }}</span>
      </a>
      <span class="flex-1"></span>
      <zc-segmented class="max-md:hidden" label="Marca" size="sm" [options]="brands" [value]="brand()" (valueChange)="setBrand($any($event))" />
      <zc-segmented label="Tema" size="sm" [options]="themes" [value]="theme.mode()" (valueChange)="theme.mode.set($any($event))" />
    </header>
    <div class="grid min-w-0 grid-cols-[minmax(0,1fr)] md:grid-cols-[15rem_minmax(0,1fr)]">
      <nav id="docs-nav" aria-label="Documentación" class="border-r border-border bg-surface p-3 md:sticky md:top-topbar md:block md:h-[calc(100dvh-var(--topbar-h))] md:overflow-y-auto"
        [class.hidden]="narrow() && !menu()">
        @for (g of nav; track g.title) {
          <p class="m-0 px-3 pt-4 pb-1 text-caption font-medium text-muted first:pt-1">{{ g.title }}</p>
          @for (l of g.links; track l.link) {
            @if (levelOf(l.link); as lv) {
              <!-- Nivel del catálogo: el nombre lleva a su índice y abre sus secciones; el botón de la derecha las abre o las cierra sin navegar. -->
              <div class="relative">
                <a [routerLink]="l.link" routerLinkActive="bg-surface-2 font-medium text-fg" ariaCurrentWhenActive="page"
                  class="flex min-h-10 items-center gap-3 rounded-sm pr-11 pl-3 text-body-sm text-muted no-underline hover:bg-surface-2 hover:text-fg" (click)="open(lv.route); menu.set(false)">
                  <zc-icon [name]="l.icon" [size]="16" />{{ l.label }}
                </a>
                <button type="button" class="absolute top-1/2 right-1 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-sm text-subtle hover:bg-surface-3 hover:text-fg"
                  [attr.aria-expanded]="isOpen(lv.route)" [attr.aria-controls]="'nivel-' + lv.route"
                  [attr.aria-label]="(isOpen(lv.route) ? 'Ocultar' : 'Mostrar') + ' las secciones de ' + lv.title" (click)="toggle(lv.route)">
                  <zc-icon name="s:alt-arrow-down" [size]="16" class="transition-transform duration-(--dur) motion-reduce:transition-none" [class.-rotate-90]="!isOpen(lv.route)" />
                </button>
              </div>
              @if (isOpen(lv.route)) {
                <div [id]="'nivel-' + lv.route" class="mb-1 ml-5 grid gap-0.5 border-l border-border pl-2" [attr.aria-label]="'Secciones de ' + lv.title" role="group">
                  @for (gr of lv.groups; track gr.title) {
                    <p class="m-0 px-2 pt-2 pb-0.5 text-tiny font-semibold tracking-wide text-subtle uppercase">{{ gr.title }}</p>
                    @for (s of gr.sections; track s.id) {
                      <a [routerLink]="['/componentes', lv.route, s.id]" routerLinkActive="bg-surface-2 font-medium text-fg" ariaCurrentWhenActive="page"
                        class="flex min-h-9 items-center rounded-sm px-2 text-body-sm text-muted no-underline hover:bg-surface-2 hover:text-fg" (click)="menu.set(false)">{{ s.title }}</a>
                    }
                  }
                </div>
              }
            } @else {
              <a [routerLink]="l.link" routerLinkActive="bg-surface-2 font-medium text-fg" [routerLinkActiveOptions]="{ exact: !!l.exact }" ariaCurrentWhenActive="page"
                class="flex min-h-10 items-center gap-3 rounded-sm px-3 text-body-sm text-muted no-underline hover:bg-surface-2 hover:text-fg" (click)="menu.set(false)">
                <zc-icon [name]="l.icon" [size]="16" />{{ l.label }}
              </a>
            }
          }
        }
      </nav>
      <main id="contenido" tabindex="-1" class="min-w-0 px-4 py-8 outline-none md:px-10"><router-outlet /></main>
    </div>`,
})
export class DocsShell {
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly url = toSignal(this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(() => this.router.url)), { initialValue: this.router.url });
  /** Nivel del catálogo que se está viendo (su índice o la página de una de sus secciones): el menú lo despliega. */
  readonly activeLevel = computed(() => CATALOG.find(l => this.url().split(/[?#]/)[0].startsWith('/componentes/' + l.route)) ?? null);
  /** El nivel del catálogo al que lleva el enlace (se despliega con sus secciones), o null si es otro enlace. */
  levelOf(link: string) { return CATALOG.find(l => link === '/componentes/' + l.route) ?? null; }
  /** Lo que la persona abrió o cerró a mano; sin decisión, un nivel está abierto mientras se está viendo. */
  private readonly manual = signal<Record<string, boolean>>({});
  isOpen(route: string) { return this.manual()[route] ?? this.activeLevel()?.route === route; }
  toggle(route: string) { const now = !this.isOpen(route); this.manual.update(m => ({ ...m, [route]: now })); }
  open(route: string) { this.manual.update(m => ({ ...m, [route]: true })); }

  constructor() {
    // Al llegar a un nivel (desde otro lugar) se abre solo: se olvida lo que se había cerrado a mano la vez anterior.
    effect(() => {
      const r = this.activeLevel()?.route;
      if (r) untracked(() => this.manual.update(m => { if (!(r in m)) return m; const { [r]: _quitado, ...resto } = m; return resto; }));
    });
  }
  readonly narrow = injectMedia(NARROW_QUERY);
  readonly menu = signal(false);
  readonly version = pkg.version;
  readonly nav: { title: string; links: NavLink[] }[] = [
    { title: 'Empezar', links: [
      { link: '/', label: 'Inicio', icon: 's:home-2', exact: true },
      { link: '/empezar', label: 'Instalación', icon: 's:download-minimalistic' },
      { link: '/paquete', label: 'El paquete', icon: 's:box' },
    ] },
    { title: 'Sistema', links: [
      { link: '/tokens', label: 'Tokens', icon: 's:pallete-2' },
      { link: '/componentes', label: 'Componentes', icon: 's:widget-5', exact: true },
      { link: '/componentes/fundamentos', label: 'Fundamentos', icon: 's:ruler-pen' },
      { link: '/componentes/atomos', label: 'Átomos', icon: 's:atom' },
      { link: '/componentes/moleculas', label: 'Moléculas', icon: 's:widget-2' },
      { link: '/componentes/organismos', label: 'Organismos', icon: 's:widget-4' },
      { link: '/componentes/plantillas', label: 'Plantillas', icon: 's:document' },
    ] },
    { title: 'Referencia', links: [
      { link: '/recetas', label: 'Recetas de pantalla', icon: 's:layers' },
      { link: '/api', label: 'API de componentes', icon: 's:code' },
      { link: '/guia-ia', label: 'Guía para IA', icon: 's:magic-stick-3' },
      { link: '/revision', label: 'Revisión', icon: 's:checklist-minimalistic' },
      { link: '/cambios', label: 'Cambios', icon: 's:history' },
    ] },
  ];
  readonly themes: ZcSegment<'light' | 'dark' | 'system'>[] = [
    { value: 'light', label: 'Claro', icon: 's:sun', iconOnly: true }, { value: 'dark', label: 'Oscuro', icon: 's:moon', iconOnly: true }, { value: 'system', label: 'Sistema', icon: 's:monitor', iconOnly: true },
  ];
  readonly brands: ZcSegment<string>[] = ['zonacards', 'giftealo', 'enjoy', 'motiva'].map(b => ({ value: b, label: b[0].toUpperCase() + b.slice(1) }));
  readonly brand = signal(this.readBrand());

  private readBrand() { try { return localStorage.getItem('zc-brand') ?? 'zonacards'; } catch { return 'zonacards'; } }
  // ThemeService aplica data-brand y lo recuerda.
  setBrand(b: string) { this.brand.set(b); this.theme.brand.set(b as Brand); }
}
