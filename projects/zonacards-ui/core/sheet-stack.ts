import { computed, signal } from '@angular/core';

/**
 * Pila de fichas de un panel lateral (patrón «Ficha sobre ficha»): desde una ficha se abre un registro relacionado y el panel cambia de contenido
 * y ofrece volver; nunca se apilan paneles. Es solo la lógica: la pantalla dibuja la ficha actual y un botón «Volver a {anterior}».
 *
 *   readonly stack = new SheetStack<{ kind: 'evento' | 'inscripcion'; id: string; title: string }>();
 *   stack.open({ kind: 'evento', id: '12', title: 'Evento X' });   // abre el panel con la primera ficha
 *   stack.push({ kind: 'inscripcion', id: '7', title: 'Inscripción de Ana' });
 *   stack.backTo()?.title   // «Evento X»: el texto del botón «Volver a …»
 *   stack.back();           // saca la actual; al vaciarse, el panel se cierra (isOpen() pasa a false)
 *
 * Al abrir o empujar guarda el elemento que tenía el foco y se lo devuelve al volver o cerrar.
 */
export class SheetStack<T> {
  private readonly items = signal<readonly T[]>([]);
  private readonly openers: (HTMLElement | null)[] = [];

  readonly isOpen = computed(() => this.items().length > 0);
  readonly depth = computed(() => this.items().length);
  readonly current = computed<T | undefined>(() => this.items().at(-1));
  /** La ficha a la que vuelve «Volver»; undefined en la primera. */
  readonly previous = computed<T | undefined>(() => this.items().at(-2));

  /** Abre el panel con una ficha, descartando lo que hubiera. */
  open(item: T, opener: HTMLElement | null = SheetStack.active()): void {
    this.openers.length = 0; this.openers.push(opener);
    this.items.set([item]);
  }

  /** Abre un registro relacionado: el panel cambia de contenido y la ficha actual queda detrás. */
  push(item: T, opener: HTMLElement | null = SheetStack.active()): void {
    this.openers.push(opener);
    this.items.update(l => [...l, item]);
  }

  /** Vuelve a la ficha anterior; si era la primera, cierra el panel. Devuelve el foco al elemento que abrió la ficha que se quita. */
  back(): void {
    const opener = this.openers.pop();
    this.items.update(l => l.slice(0, -1));
    if (opener?.isConnected) queueMicrotask(() => opener.focus());
  }

  /** Cierra el panel y vacía la pila. */
  close(): void {
    const first = this.openers[0];
    this.openers.length = 0; this.items.set([]);
    if (first?.isConnected) queueMicrotask(() => first.focus());
  }

  /** Los elementos de la pila, de la primera a la actual (para migas o para volver a una intermedia con `backTo`). */
  readonly all = computed(() => this.items());

  /** Texto de «Volver a …»: la ficha anterior; undefined si no hay (el botón pasa a «Cerrar»). */
  backTo(): T | undefined { return this.previous(); }

  private static active(): HTMLElement | null {
    return typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null);
  }
}
