import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  resource,
  viewChild,
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SkeletonComponent } from '@zonacards/ui/skeleton';
import { TocComponent } from '@zonacards/ui/toc';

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

/**
 * Página de una guía en Markdown. El contenido es del propio repositorio (no de usuarios): se convierte con marked y se marca como
 * seguro. Los enlaces relativos entre guías (references/api.md) se reescriben a las rutas del sitio. Desde 1280 px, un índice
 * "En esta página" queda fijo a la derecha con el apartado que se está leyendo resaltado; `wide` quita el límite de ancho del texto
 * (API y recetas, con tablas y bloques de código anchos).
 */
@Component({
  selector: 'zc-docs-markdown',
  imports: [SkeletonComponent, TocComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: ` @if (html.hasValue()) {
      <div
        class="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-10 xl:grid-cols-[minmax(0,1fr)_14rem]"
      >
        <article
          #texto
          class="zc-prose"
          [class.zc-prose-wide]="wide()"
          [innerHTML]="html.value()"
        ></article>
        <!-- El sticky va en la propia columna (self-start): dentro de un contenedor que mide solo lo que el índice, no tendría por dónde moverse. -->
        <zc-toc
          [for]="$safeNavigationMigration(cuerpo()?.nativeElement)"
          class="sticky top-[calc(var(--topbar-h)+1.5rem)] hidden max-h-[calc(100dvh-var(--topbar-h)-3rem)] self-start overflow-y-auto pb-4 xl:block"
        />
      </div>
    } @else if (html.error()) {
      <p class="text-body text-danger">No se pudo cargar la guía.</p>
    } @else {
      <div class="grid max-w-[76ch] gap-3">
        <zc-skeleton variant="block" class="h-10 w-2/3" /><zc-skeleton
          variant="block"
          class="h-48"
        />
      </div>
    }`,
})
export class MarkdownPage {
  readonly doc = input.required<string>();
  /** Sin límite de ancho para el texto (guías con tablas y código anchos). */
  readonly wide = input(false);
  private readonly sanitizer = inject(DomSanitizer);
  readonly cuerpo = viewChild<ElementRef<HTMLElement>>('texto');

  readonly html = resource<SafeHtml, string>({
    params: () => this.doc(),
    loader: async ({ params }) => {
      const [{ default: src }, { marked }] = await Promise.all([DOCS[params](), import('marked')]);
      const linked = src.replace(
        /\]\((?:\.\.\/)*(?:references\/)?(api|setup|checklist|components|recipes)\.md\)/g,
        (_, n: string) =>
          `](/${({ api: 'api', setup: 'empezar', checklist: 'revision', components: 'componentes', recipes: 'recetas' } as Record<string, string>)[n]})`,
      );
      // Contenido propio del repositorio, no de usuarios.
      return this.sanitizer.bypassSecurityTrustHtml(await marked.parse(linked, { gfm: true }));
    },
  });
}
