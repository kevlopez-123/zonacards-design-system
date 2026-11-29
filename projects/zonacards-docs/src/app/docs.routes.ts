import { Routes } from '@angular/router';

/**
 * Sitio de documentación: guías en Markdown (las mismas que viajan en el paquete), tokens, el catálogo vivo de la app de
 * administración (mismas demostraciones que prueban los e2e) y la API generada desde el código.
 * Cada guía se carga al abrirla (markdown.page.ts): el Markdown no entra en el paquete inicial.
 */
const md = (title: string, doc: string, wide = false) => ({ title: `${title} · Zonacards UI`, loadComponent: () => import('./markdown.page').then(m => m.MarkdownPage), data: { doc, heading: title, wide } });

export const DOCS_ROUTES: Routes = [
  {
    path: '', loadComponent: () => import('./docs-shell').then(m => m.DocsShell), children: [
      { path: '', title: 'Zonacards UI · Sistema de diseño', loadComponent: () => import('./home.page').then(m => m.HomePage) },
      { path: 'empezar', ...md('Empezar', 'setup') },
      { path: 'paquete', ...md('El paquete', 'readme') },
      { path: 'tokens', title: 'Tokens · Zonacards UI', loadComponent: () => import('./tokens.page').then(m => m.TokensPage) },
      {
        // Una página por componente: /componentes (niveles y buscador) → /componentes/<nivel> (índice por grupos) → /componentes/<nivel>/<id>.
        path: 'componentes', children: [
          { path: '', title: 'Componentes · Zonacards UI', loadComponent: () => import('./componentes.pages').then(m => m.ComponentesHome) },
          { path: ':nivel', title: 'Componentes · Zonacards UI', loadComponent: () => import('./componentes.pages').then(m => m.NivelIndicePage) },
          { path: ':nivel/:id', title: 'Componente · Zonacards UI', loadComponent: () => import('./seccion.page').then(m => m.SeccionPage) },
        ],
      },
      { path: 'recetas', ...md('Recetas de pantalla', 'recipes', true) },
      { path: 'api', ...md('API de componentes', 'api', true) },
      { path: 'guia-ia', ...md('Guía para asistentes de código', 'skill') },
      { path: 'revision', ...md('Revisión antes de terminar', 'checklist') },
      { path: 'cambios', ...md('Cambios', 'changelog') },
      { path: '**', redirectTo: '' },
    ],
  },
];
