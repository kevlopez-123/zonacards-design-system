import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TimelineComponent, TimelineDetailDirective, ZcTimelineItem } from './timeline.component';

const ITEMS: ZcTimelineItem[] = [
  { icon: 's:gift', title: 'Creada', time: '2026-12-22', timeLabel: '22 Dic, 2026', meta: 'Ana' },
  { icon: 's:box', title: 'Enviada' },
];

@Component({
  imports: [TimelineComponent, TimelineDetailDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<zc-timeline label="Historial" [items]="items"
    ><ng-template zcTimelineDetail let-item let-i="index"
      ><p class="detalle">{{ i }}-{{ item.title }}</p></ng-template
    ></zc-timeline
  >`,
})
class Host {
  items = ITEMS;
}

describe('zc-timeline', () => {
  it('dibuja la fecha como <time datetime> y el contenido por elemento', async () => {
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const t = el.querySelector('time')!;
    expect(t.getAttribute('datetime')).toBe('2026-12-22');
    expect(t.textContent).toBe('22 Dic, 2026');
    expect([...el.querySelectorAll('.detalle')].map((x) => x.textContent)).toEqual([
      '0-Creada',
      '1-Enviada',
    ]);
    expect(el.querySelectorAll('time').length).toBe(1);
  });
});
