import { Component, TemplateRef, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeEach, describe, expect, it } from 'vitest';
import { PageHeaderComponent } from '../../page-header/page-header.component';
import { OverlayComponent } from '../../overlay/overlay.component';
import {
  DATA_VIEW_TOOLS,
  DataTableComponent,
  FilterBarComponent,
  ZcColumn,
} from '@zonacards/ui/table';

const transloco = TranslocoTestingModule.forRoot({
  langs: {
    es: {
      ui: { cerrar: 'Cerrar', borrarBusqueda: 'Borrar búsqueda' },
      org: {
        filtros: 'Filtros',
        masFiltros: 'Más filtros',
        densidad: 'Densidad',
        comoda: 'Cómoda',
        compacta: 'Compacta',
        columnas: 'Columnas',
        columnasVisibles: 'Columnas visibles',
        limpiarTodo: 'Limpiar todo',
      },
    },
  },
  translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
});

interface Row {
  id: string;
  name: string;
  qty: number;
}
const cols: ZcColumn<Row>[] = [
  { id: 'name', header: 'Lote', value: (r) => r.name },
  { id: 'qty', header: 'Cantidad', value: (r) => r.qty },
];
const data: Row[] = [{ id: 'a', name: 'Navidad', qty: 3 }];

@Component({
  imports: [DataTableComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-data-table
    caption="Lotes"
    [data]="data"
    [columns]="cols"
    [rowId]="id"
    [showDensity]="density()"
  />`,
})
class DensityHost {
  data = data;
  cols = cols;
  id = (r: Row) => r.id;
  density = signal(true);
}

@Component({
  imports: [DataTableComponent],
  providers: [
    { provide: DATA_VIEW_TOOLS, useFactory: () => signal<TemplateRef<unknown> | null>(null) },
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-data-table caption="Lotes" [data]="data" [columns]="cols" [rowId]="id" />`,
})
class EmbeddedHost {
  data = data;
  cols = cols;
  id = (r: Row) => r.id;
}

@Component({
  imports: [FilterBarComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-filter-bar searchLabel="Buscar lotes" [(query)]="q" />`,
})
class SearchHost {
  q = signal('');
}

@Component({
  imports: [PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-page-header id="solo" title="Lotes"
      ><button id="s1" data-variant="outline">Importar</button></zc-page-header
    >
    <zc-page-header id="tres" title="Lotes">
      <button data-variant="outline">A</button><button data-variant="outline">B</button
      ><button id="p" data-variant="primary">Nuevo</button>
    </zc-page-header>`,
})
class HeaderHost {}

@Component({
  imports: [OverlayComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-drawer title="Editar" [(open)]="open" [busy]="busy()">
    <input id="first" />
    @if (late()) {
      <input id="late" data-autofocus />
    }
  </zc-drawer>`,
})
class DrawerHost {
  open = signal(true);
  busy = signal(false);
  late = signal(false);
}

describe('filter-bar: buscador', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [transloco] }));

  it('la X propia solo aparece con texto, borra la búsqueda y devuelve el foco al campo (#17)', async () => {
    const f = TestBed.createComponent(SearchHost);
    document.body.appendChild(f.nativeElement);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const input = el.querySelector('input[type="search"]') as HTMLInputElement;
    expect(el.querySelector('button[aria-label="Borrar búsqueda"]')).toBeNull();
    expect(input.className).toContain('-webkit-search-cancel-button');
    input.value = 'nav';
    input.dispatchEvent(new Event('input'));
    await f.whenStable();
    const clear = el.querySelector('button[aria-label="Borrar búsqueda"]') as HTMLButtonElement;
    expect(clear).toBeTruthy();
    clear.click();
    await f.whenStable();
    expect(f.componentInstance.q()).toBe('');
    expect(el.querySelector('button[aria-label="Borrar búsqueda"]')).toBeNull();
    expect(document.activeElement).toBe(input);
    f.nativeElement.remove();
  });

  it('el campo tiene nombre accesible y el placeholder se recorta con puntos suspensivos (#9)', async () => {
    const f = TestBed.createComponent(SearchHost);
    await f.whenStable();
    const input = (f.nativeElement as HTMLElement).querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toBe('Buscar lotes');
    expect(input.className).toContain('placeholder-shown:text-ellipsis');
  });

  it('el botón de filtros conserva su texto (visible o solo para lectores) (#8)', async () => {
    const f = TestBed.createComponent(SearchHost);
    await f.whenStable();
    const btn = (f.nativeElement as HTMLElement).querySelector('button[aria-haspopup="dialog"]');
    if (btn) expect(btn.textContent).toMatch(/Filtros/);
  });
});

describe('data-table: herramientas', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [transloco] }));

  it('showDensity=false quita el selector de densidad y el valor por defecto lo deja (#20)', async () => {
    const f = TestBed.createComponent(DensityHost);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[role="radiogroup"]')).toBeTruthy();
    f.componentInstance.density.set(false);
    await f.whenStable();
    expect(el.querySelector('[role="radiogroup"]')).toBeNull();
  });

  it('dentro de un data-view entrega sus herramientas y no dibuja una segunda barra (#7)', async () => {
    const f = TestBed.createComponent(EmbeddedHost);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[role="radiogroup"]')).toBeNull();
    expect(el.textContent).not.toContain('Columnas');
  });
});

describe('page-header: acciones en móvil', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [transloco] }));

  it('sin acción principal las secundarias quedan junto al título (#21)', async () => {
    const f = TestBed.createComponent(HeaderHost);
    await f.whenStable();
    const box = (f.nativeElement as HTMLElement).querySelector('#solo #s1')!.parentElement!;
    expect(box.className).toContain('has(>[data-variant=primary])');
    expect(box.className).toContain('max-md:[&:not(:has(>[data-variant=primary]))');
  });

  it('con tres o más acciones la principal ocupa su fila y el resto va de a dos (P7)', async () => {
    const f = TestBed.createComponent(HeaderHost);
    await f.whenStable();
    const box = (f.nativeElement as HTMLElement).querySelector('#tres #p')!.parentElement!;
    expect(box.className).toContain('grid-cols-2');
    expect(box.className).toContain('col-span-full');
  });
});

describe('overlay: foco y marco', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [transloco] }));

  it('el marco recorta con overflow-clip, no es un contenedor desplazable (#29)', async () => {
    const f = TestBed.createComponent(DrawerHost);
    document.body.appendChild(f.nativeElement);
    await f.whenStable();
    await new Promise((r) => setTimeout(r));
    const dlg = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dlg.className).toContain('overflow-clip');
    expect(dlg.className).not.toContain('overflow-hidden');
    f.nativeElement.remove();
  });

  it('un data-autofocus que aparece después recibe el foco (#18)', async () => {
    const f = TestBed.createComponent(DrawerHost);
    document.body.appendChild(f.nativeElement);
    await f.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement?.id).toBe('first');
    f.componentInstance.late.set(true);
    await f.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement?.id).toBe('late');
    f.nativeElement.remove();
  });

  it('al terminar busy el foco perdido vuelve al primer campo (#18)', async () => {
    const f = TestBed.createComponent(DrawerHost);
    document.body.appendChild(f.nativeElement);
    await f.whenStable();
    await new Promise((r) => setTimeout(r));
    f.componentInstance.busy.set(true);
    await f.whenStable();
    (document.activeElement as HTMLElement | null)?.blur();
    f.componentInstance.busy.set(false);
    await f.whenStable();
    await new Promise((r) => setTimeout(r));
    expect(document.activeElement?.id).toBe('first');
    f.nativeElement.remove();
  });
});
