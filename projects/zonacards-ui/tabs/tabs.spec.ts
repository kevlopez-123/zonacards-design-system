import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TabPanelDirective, TabsComponent, ZcTab } from './tabs.component';

const TABS: ZcTab[] = [
  { value: 'datos', label: 'Datos' },
  { value: 'codigos', label: 'Códigos', count: 12 },
  { value: 'envios', label: 'Envíos' },
  { value: 'baja', label: 'Baja', disabled: true },
];

@Component({
  imports: [TabsComponent, TabPanelDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <zc-tabs label="Secciones del lote" [tabs]="tabs" [(value)]="tab">
    <div zcTabPanel="datos">Panel de datos</div>
    <div zcTabPanel="codigos">Panel de códigos</div>
    <div zcTabPanel="envios">Panel de envíos</div>
  </zc-tabs>`,
})
class Host {
  tabs = TABS;
  tab = signal('datos');
}

async function setup() {
  const f = TestBed.createComponent(Host);
  await f.whenStable();
  f.detectChanges();
  await f.whenStable();
  const el = f.nativeElement as HTMLElement;
  const tabs = () => [...el.querySelectorAll('[role="tab"]')] as HTMLButtonElement[];
  const panels = () => [...el.querySelectorAll('[role="tabpanel"]')] as HTMLElement[];
  return { f, el, tabs, panels };
}

describe('zc-tabs', () => {
  it('es un tablist con nombre y una pestaña por opción', async () => {
    const { el, tabs } = await setup();
    expect(el.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe(
      'Secciones del lote',
    );
    expect(tabs().length).toBe(4);
    expect(tabs().map((t) => t.querySelector('span')?.textContent)).toEqual([
      'Datos',
      'Códigos',
      'Envíos',
      'Baja',
    ]);
  });

  it('solo una pestaña está seleccionada y su panel es el único visible', async () => {
    const { tabs, panels } = await setup();
    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual([
      'true',
      'false',
      'false',
      'false',
    ]);
    // Los paneles inactivos siguen en el DOM pero ocultos (atributo hidden): no los lee un lector de pantalla.
    expect(panels().map((p) => p.hasAttribute('hidden'))).toEqual([false, true, true]);
    expect(panels()[0].textContent).toContain('Panel de datos');
  });

  it('al pulsar una pestaña cambia el valor, la selección y el panel visible', async () => {
    const { f, tabs, panels } = await setup();
    tabs()[1].click();
    await f.whenStable();
    f.detectChanges();
    expect(f.componentInstance.tab()).toBe('codigos');
    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
      'false',
    ]);
    expect(panels().map((p) => p.hasAttribute('hidden'))).toEqual([true, false, true]);
  });

  it('cada panel está enlazado con su pestaña (aria-controls y aria-labelledby)', async () => {
    const { tabs, panels } = await setup();
    expect(panels()[0].getAttribute('role')).toBe('tabpanel');
    expect(tabs()[0].getAttribute('aria-controls')).toBe(panels()[0].id);
    expect(panels()[0].getAttribute('aria-labelledby')).toBe(tabs()[0].id);
    expect(tabs()[1].getAttribute('aria-controls')).toBe(panels()[1].id);
  });

  it('solo la pestaña activa entra en el orden de tabulación (el resto con flechas)', async () => {
    const { tabs } = await setup();
    expect(tabs().map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1', '-1']);
  });

  it('una pestaña deshabilitada no se puede elegir', async () => {
    const { f, tabs } = await setup();
    expect(tabs()[3].disabled).toBe(true);
    tabs()[3].click();
    await f.whenStable();
    expect(f.componentInstance.tab()).toBe('datos');
  });

  it('el contador va en una píldora con los tokens de marca', async () => {
    const { tabs } = await setup();
    const badge = tabs()[1].querySelector('.rounded-full') as HTMLElement;
    expect(badge.textContent?.trim()).toBe('12');
    expect(badge.className).toContain('bg-primary');
    expect(badge.className).toContain('text-on-primary');
  });

  it('el indicador y las pestañas usan los tokens de duración y de opacidad deshabilitada', async () => {
    const { tabs } = await setup();
    expect(tabs()[0].className).toContain('duration-(--dur-base)');
    expect(tabs()[0].className).toContain('disabled:opacity-(--opacity-disabled)');
  });
});
