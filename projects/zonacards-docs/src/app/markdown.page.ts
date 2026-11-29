import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input, resource, signal, viewChild } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SkeletonComponent } from '@zonacards/ui/skeleton';

/** Guías del paquete: se importan como texto (loader .md en angular.json) y se cargan solo al abrir su página. */
const DOCS: Record<string, () => Promise<{ default: string }>> = {
  setup: () => import('../../../zonacards-ui/skills/zonacards-ui/references/setup.md'),
  readme: () => import('../../../zonacards-ui/README.md'),
  api: () => import('../../../zonacards-ui/skills/zonacards-ui/references/api.md'),
  skill: () => import('../../../zonacards-ui/skills/zonacards-ui/SKILL.md'),
  checklist: () => import('../../../zonacards-ui/skills/zonacards-ui/references/checklist.md'),
  recipes: () => import('../../../zonacards-ui/skills/zonacards-ui/references/recipes.md'),
  changelog: () => import('../../../zonacards-ui/CHANGELOG.md'),
};

interface Heading { id: string; text: string; level: 2 | 3 }

/**
 * Página de una guía en Markdown. El contenido es del propio repositorio (no de usuarios): se convierte con marked y se marca como
 * seguro. Los enlaces relativos entre guías (references/api.md) se reescriben a las rutas del sitio. Desde 1280 px, un índice
 * "En esta página" queda fijo a la derecha con el apartado que se está leyendo resaltado; `wide` quita el límite de ancho del texto
 * (API y recetas, con tablas y bloques de código anchos).
 */
@Component({
  selector: 'zc-docs-markdown',
  imports: [RouterLink, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: `
    @if (html.hasValue()) {
      <div class="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-10 xl:grid-cols-[minmax(0,1fr)_14rem]">
        <article #body class="zc-prose" [class.zc-prose-wide]="wide()" [innerHTML]="html.value()"></article>
        @if (toc().length > 1) {
          <!-- El sticky va en la propia columna (self-start): dentro de un contenedor que mide solo lo que el índice, no tendría por dónde moverse. -->
          <nav aria-label="En esta página" class="sticky top-[calc(var(--topbar-h)+1.5rem)] hidden max-h-[calc(100dvh-var(--topbar-h)-3rem)] self-start overflow-y-auto pb-4 xl:block">
            <div>
              <p class="m-0 pb-2 text-caption font-semibold text-muted">En esta página</p>
              <ul class="m-0 grid list-none gap-0.5 border-l border-border p-0">
                @for (h of toc(); track h.id) {
                  <li>
                    <a [routerLink]="[]" [fragment]="h.id" [attr.aria-current]="active() === h.id ? 'location' : null"
                      class="-ml-px block border-l-2 border-transparent py-1 pr-2 text-caption leading-5 text-muted no-underline hover:text-fg aria-[current=location]:border-primary aria-[current=location]:font-medium aria-[current=location]:text-fg"
                      [class.pl-3]="h.level === 2" [class.pl-6]="h.level === 3">{{ h.text }}</a>
                  </li>
                }
              </ul>
            </div>
          </nav>
        }
      </div>
    } @else if (html.error()) {
      <p class="text-body text-danger">No se pudo cargar la guía.</p>
    } @else {
      <div class="grid max-w-[76ch] gap-3"><zc-skeleton variant="block" class="h-10 w-2/3" /><zc-skeleton variant="block" class="h-48" /></div>
    }`,
})
export class MarkdownPage {
  readonly doc = input.required<string>();
  /** Sin límite de ancho para el texto (guías con tablas y código anchos). */
  readonly wide = input(false);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly body = viewChild<ElementRef<HTMLElement>>('body');
  readonly toc = signal<Heading[]>([]);
  readonly active = signal('');

  readonly html = resource<SafeHtml, string>({
    params: () => this.doc(),
    loader: async ({ params }) => {
      const [{ default: src }, { marked }] = await Promise.all([DOCS[params](), import('marked')]);
      const linked = src.replace(/\]\((?:\.\.\/)*(?:references\/)?(api|setup|checklist|components|recipes)\.md\)/g, (_, n: string) =>
        `](/${({ api: 'api', setup: 'empezar', checklist: 'revision', components: 'componentes', recipes: 'recetas' } as Record<string, string>)[n]})`);
      // Contenido propio del repositorio, no de usuarios.
      return this.sanitizer.bypassSecurityTrustHtml(await marked.parse(linked, { gfm: true }));
    },
  });

  constructor() {
    // Los encabezados reciben un id para enlazar secciones (#zc-select) y alimentan el índice "En esta página".
    effect(onCleanup => {
      const el = this.body()?.nativeElement; if (!el || !this.html.hasValue()) return;
      let observer: IntersectionObserver | undefined;
      queueMicrotask(() => {
        const heads = [...el.querySelectorAll<HTMLElement>('h2, h3')];
        heads.forEach(h => {
          if (!h.id) h.id = (h.textContent ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
        });
        const all = heads.filter(h => h.id).map(h => ({ id: h.id, text: (h.textContent ?? '').trim(), level: (h.tagName === 'H3' ? 3 : 2) as 2 | 3 }));
        // Una guía con cientos de encabezados (la API) solo lista los de primer nivel: un índice interminable no ayuda a ubicarse.
        this.toc.set(all.length > 60 ? all.filter(h => h.level === 2) : all);
        if (typeof IntersectionObserver === 'undefined') return;
        // El apartado activo es el último encabezado que ya pasó el borde de arriba.
        observer = new IntersectionObserver(entries => {
          const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
          if (visible) this.active.set(visible.target.id);
        }, { rootMargin: '-72px 0px -70% 0px' });
        heads.forEach(h => observer!.observe(h));
      });
      onCleanup(() => observer?.disconnect());
    });
  }
}
