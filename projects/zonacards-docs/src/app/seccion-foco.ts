/**
 * Qué componentes (puntos de entrada de @zonacards/ui) son el tema de cada sección del catálogo. Las páginas de componente muestran
 * estos como protagonistas, con su guía y su API; lo demás que dibuja la demostración (íconos, botones, los interruptores de la propia demo)
 * va aparte como "también aparecen". Una lista vacía es una sección de tokens o reglas, sin componente con API propia.
 * `node scripts/check-docs-foco.mjs` (CI web) comprueba que cada sección del catálogo tenga su entrada y que cada nombre exista en el manifiesto.
 */
export const FOCO: Record<string, readonly string[]> = {
  // Fundamentos
  color: [], 'f-palette': [], tipo: [], 'f-dates': ['core'], espacio: [], scroll: ['core'], iconos: ['icon', 'flag'], 'f-logos': ['logo'],
  // Movimiento
  'mov-compara': ['toast', 'menu', 'kpi', 'icon'],
  // Átomos
  'a-button': ['button', 'misc'], 'a-input': ['field', 'input-group'], 'a-choice': ['checkbox', 'radio', 'switch', 'fieldset'], 'a-badge': ['badge', 'chip', 'count'],
  'a-money': ['money'], 'a-avatar': ['avatar', 'misc'], 'a-progress': ['progress', 'spinner', 'skeleton', 'tooltip'], 'a-rating': ['rating'],
  // Moléculas
  'm-select': ['select', 'audience-picker'], 'm-auto': ['autocomplete'], 'm-special': ['money-field', 'number-field', 'phone-field', 'tax-id-field', 'tags-field'],
  'm-dates': ['date-field', 'date-range', 'datetime-field', 'time-field'], 'm-slider': ['slider', 'otp', 'color'], 'm-color': ['color'], 'm-rte': ['rich-text'],
  'm-recur': ['recurrence'], 'm-sign': ['signature'], 'm-commerce': ['commerce'], 'm-ubigeo': ['ubigeo', 'location-picker', 'geo-map', 'linked-location'], 'm-legal': ['legal'],
  'm-support': ['support'], 'm-intro': ['intro'], 'm-delete': ['delete-account'], 'm-import': ['bulk-import', 'file-upload', 'image-assign'], 'm-social': ['sso-button'],
  'm-nav': ['tabs', 'breadcrumbs'], 'm-pager': ['pagination'], 'm-feedback': ['alert', 'toast', 'menu', 'popover'], 'm-accordion': ['accordion'],
  'm-action-bar': ['action-bar'], 'm-upload': ['file-upload', 'secret-field'],
  // Organismos
  'o-sidebar': ['sidebar', 'page-header'], 'o-auth': ['auth', 'mfa-setup', 'captcha', 'sso-button'], 'o-l10n': ['select', 'flag'], 'o-chat': ['chat'], 'o-tour': ['tour'],
  'o-cards': ['card', 'kpi', 'bullet', 'sparkline', 'description-list', 'stat-group', 'locked-preview'], 'o-charts': ['charts'], 'o-charts2': ['charts'], 'o-table': ['table', 'pagination'],
  'o-grid': ['recipients-editor', 'table'], 'o-dash': ['dashboard'], 'o-filter': ['overlay', 'menu'], 'o-facets': ['facets'], 'o-wizard': ['stepper'],
  'o-rules': ['rule-builder'], 'o-email': ['email-editor', 'email-preview'], 'o-checkout': ['checkout', 'commerce'], 'o-sortable': ['sortable'], 'o-images': ['image-gallery'],
  'o-domain': ['permission-group', 'pipeline', 'timeline', 'notifications'], 'o-commerce': ['commerce', 'announcement', 'brand-logo', 'card'], 'o-kanban': ['kanban'],
  'o-wallet': ['wallet'], 'o-scanner': ['scanner', 'mobile'], 'o-mobile': ['mobile'], 'o-perm': ['mobile'], 'o-errors': ['alert', 'error-page', 'core'],
  'o-states': ['state'], 'o-media': ['carousel', 'charts', 'image-gallery'], 'o-tree': ['tree'], 'o-split': ['split'], 'o-context': ['menu'],
  'o-code': ['code-block', 'copy-button'], 'o-vtable': ['table'],
  // Plantillas y páginas
  't-templates': ['templates'], 't-layouts': ['templates', 'sidebar'], 'p-lotes': ['templates', 'page-header', 'table', 'kpi', 'pagination'],
};
