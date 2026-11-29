import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { IconComponent } from '@zonacards/ui/icon';

interface TocItem { id: string; text: string; level: 2 | 3 }

/** Id estable a partir del texto del encabezado ("Cómo empezar" → "como-empezar"). */
function slug(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * <zc-toc for="main"> · índice "En esta página" de un texto largo (términos, ayuda, fichas): lista los H2 y H3 del contenedor, marca con una barra
 * el apartado que se está leyendo y ofrece "Volver arriba". `for` es un selector CSS o un elemento; el índice se rearma solo si el contenido cambia.
 * Los encabezados sin id reciben uno. Con más de `collapseAbove` encabezados lista solo los H2. No dibuja nada si hay menos de dos.
 * Es para pantallas anchas: en móvil, el texto largo usa un acordeón o la hoja de ayuda, así que el consumidor lo oculta (`hidden xl:block`).
 * Para dejarlo fijo al desplazarse, ponle `sticky` y `self-start` en su columna.
 */
@Component({
  selector: 'zc-toc',
  imports: [IconComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (items().length > 1) {
      <nav [attr.aria-label]="label() || ('ui.enEstaPagina' | transloco)">
        <p class="m-0 pb-2 text-caption font-semibold text-muted" aria-hidden="true">{{ label() || ('ui.enEstaPagina' | transloco) }}</p>
        <ul class="m-0 grid list-none gap-0.5 border-l border-border p-0">
          @for (h of items(); track h.id) {
            <li>
              <a [attr.href]="'#' + h.id" [attr.aria-current]="active() === h.id ? 'location' : null" (click)="go($event, h.id)"
                class="-ml-px block border-l-2 border-transparent py-1 pr-2 text-caption text-muted no-underline hover:text-fg aria-[current=location]:border-primary aria-[current=location]:font-medium aria-[current=location]:text-fg"
                [class.pl-3]="h.level === 2" [class.pl-6]="h.level === 3">{{ h.text }}</a>
            </li>
          }
        </ul>
        @if (scrollTop()) {
          <button type="button" class="mt-3 inline-flex min-h-target cursor-pointer items-center gap-2 rounded-sm bg-transparent px-1 text-caption text-muted hover:text-fg" (click)="top()">
            <zc-icon name="s:alt-arrow-up" [size]="16" />{{ 'ui.volverArriba' | transloco }}
          </button>
        }
      </nav>
    }`,
})
export class TocComponent {
  /** Contenedor del texto: selector CSS (`main`) o elemento. */
  readonly for = input.required<string | HTMLElement | null | undefined>();
  /** Título del índice; por defecto "En esta página". */
  readonly label = input('');
  /** Mostrar "Volver arriba" al pie. */
  readonly scrollTop = input(true);
  /** Con más encabezados que esto, solo se listan los de primer nivel. */
  readonly collapseAbove = input(60);
  /** Alto de la barra fija de la app, para que el encabezado no quede debajo al saltar. */
  readonly offset = input(72);

  private readonly destroyRef = inject(DestroyRef);
  private readonly all = signal<TocItem[]>([]);
  readonly active = signal('');
  readonly items = computed(() => (this.all().length > this.collapseAbove() ? this.all().filter(h => h.level === 2) : this.all()));
  private root: HTMLElement | null = null;

  constructor() {
    effect(onCleanup => {
      const target = this.for();
      const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : (target ?? null);
      if (!el) { this.all.set([]); return; }
      this.root = el;
      let heads: HTMLElement[] = [];
      let frame = 0;
      let tick = 0;
      // El apartado activo es el último encabezado que ya pasó el borde de arriba (o el primero, si aún no se llegó a ninguno).
      const mark = () => {
        tick = 0;
        const line = this.offset() + 8;
        // Solo cuentan los encabezados que el índice lista (con muchos, los H3 quedan fuera y su H2 sigue marcado).
        const listed = new Set(this.items().map(i => i.id));
        let current = '';
        for (const h of heads) { if (!listed.has(h.id)) continue; if (!current) current = h.id; if (h.getBoundingClientRect().top <= line) current = h.id; else break; }
        this.active.set(current);
      };
      const onScroll = () => { if (!tick) tick = window.setTimeout(mark, 50); };
      const scan = () => {
        heads = [...el.querySelectorAll<HTMLElement>('h2, h3')];
        const used = new Set<string>();
        heads.forEach(h => {
          if (!h.id) { let id = slug(h.textContent ?? ''), n = 2; const base = id; while (!id || used.has(id) || document.getElementById(id)) id = `${base || 'seccion'}-${n++}`; h.id = id; }
          used.add(h.id);
        });
        this.all.set(heads.map(h => ({ id: h.id, text: (h.textContent ?? '').trim(), level: (h.tagName === 'H3' ? 3 : 2) as 2 | 3 })));
        mark();
      };
      scan();
      window.addEventListener('scroll', onScroll, { passive: true });
      const mutations = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(scan); });
      mutations?.observe(el, { childList: true, subtree: true });
      onCleanup(() => { window.removeEventListener('scroll', onScroll); mutations?.disconnect(); cancelAnimationFrame(frame); clearTimeout(tick); });
    });
    this.destroyRef.onDestroy(() => (this.root = null));
  }

  private behavior(): ScrollBehavior { return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'; }

  /** Salta al encabezado sin tocar la URL de la app y deja el foco en él para lectores de pantalla. */
  go(e: Event, id: string) {
    e.preventDefault();
    const h = document.getElementById(id);
    if (!h) return;
    h.scrollIntoView({ behavior: this.behavior(), block: 'start' });
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
    this.active.set(id);
  }

  top() { window.scrollTo({ top: 0, behavior: this.behavior() }); }
}
