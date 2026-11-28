import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ButtonDirective } from '@zonacards/ui/button';
import { StateComponent } from '@zonacards/ui/state';

@Component({
  selector: 'zc-inicio-page', changeDetection: ChangeDetectionStrategy.OnPush, imports: [RouterLink, TranslocoPipe, ButtonDirective],
  template: `<div class="grid grid-cols-[minmax(0,1fr)] gap-3"><h1 class="text-heading font-semibold">{{ 'paginas.inicio.titulo' | transloco: { name: 'Ana' } }}</h1><p class="text-muted">{{ 'paginas.inicio.texto' | transloco }}</p><div class="flex flex-wrap gap-3"><a zcButton routerLink="/lotes">{{ 'paginas.inicio.lotes' | transloco }}</a><a zcButton variant="outline" routerLink="/catalogo">{{ 'paginas.inicio.catalogo' | transloco }}</a></div></div>`,
})
export class InicioPage {}

@Component({
  selector: 'zc-sin-acceso-page', changeDetection: ChangeDetectionStrategy.OnPush, imports: [RouterLink, TranslocoPipe, ButtonDirective, StateComponent],
  template: `<zc-state icon="s:shield-warning" [title]="'paginas.sinAcceso.titulo' | transloco" [text]="'paginas.sinAcceso.texto' | transloco"><a zcButton variant="outline" routerLink="/inicio">{{ 'paginas.sinAcceso.volver' | transloco }}</a></zc-state>`,
})
export class SinAccesoPage {}

@Component({
  selector: 'zc-no-encontrada-page', changeDetection: ChangeDetectionStrategy.OnPush, imports: [RouterLink, TranslocoPipe, ButtonDirective, StateComponent],
  template: `<zc-state icon="s:magnifier" [title]="'paginas.noEncontrada.titulo' | transloco" [text]="'paginas.noEncontrada.texto' | transloco"><a zcButton routerLink="/inicio">{{ 'paginas.noEncontrada.volver' | transloco }}</a></zc-state>`,
})
export class NoEncontradaPage {}
