import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { injectTranslate } from '@zonacards/ui/core';
import { sanitizeRichText } from '@zonacards/ui/rich-text';

/**
 * <zc-email-preview [to]="['ana@empresa.com']" sent="12 dic 2026, 10:30" subject="Tu gift card" [html]="cuerpo" /> · vista previa de un correo enviado.
 * Quién lo recibe y cuándo se envió, el asunto y el cuerpo dentro de un marco que imita el correo (siempre claro, con los tokens --email-*).
 * El cuerpo llega como HTML (se sanea con la misma lista que zc-rich-text) o como contenido proyectado. Va dentro de un zc-modal: se abre al
 * enviarlo y desde el registro, con «Reenviar» en el pie (zcOverlayFooter). `sent` va ya formateado (formatDate).
 */
@Component({
  selector: 'zc-email-preview',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-w-0 gap-3', role: 'group', '[attr.aria-label]': 'label()' },
  template: `
    <dl class="m-0 grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-body-sm">
      <dt class="text-muted">{{ 'ui.correo.para' | transloco }}</dt><dd class="m-0 break-words">{{ recipients() }}</dd>
      @if (sent()) { <dt class="text-muted">{{ 'ui.correo.enviado' | transloco }}</dt><dd class="m-0">{{ sent() }}</dd> }
      <dt class="text-muted">{{ 'ui.correo.asunto' | transloco }}</dt><dd class="m-0 break-words font-medium">{{ subject() }}</dd>
    </dl>
    <div class="min-w-0 overflow-hidden rounded-control border border-border bg-(--email-paper) p-5 text-body-sm text-(--email-text) [&_a]:text-(--email-selected) [&_h2]:text-(--email-ink)">
      @if (html()) { <div [innerHTML]="safe()"></div> }
      <ng-content />
    </div>`,
})
export class EmailPreviewComponent {
  readonly to = input.required<string | readonly string[]>();
  readonly subject = input.required<string>();
  readonly sent = input('');
  /** Cuerpo en HTML; se sanea antes de dibujarlo. */
  readonly html = input('');
  readonly recipients = computed(() => (typeof this.to() === 'string' ? (this.to() as string) : (this.to() as readonly string[]).join(', ')));
  private readonly t = injectTranslate();
  protected readonly label = computed(() => this.t('ui.correo.vistaPrevia'));
  readonly safe = computed(() => sanitizeRichText(this.html()));
}
