import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ErrorPageComponent } from './error-page.component';

describe('zc-error-page', () => {
  it('el título es el encabezado principal de la página (h1)', () => {
    TestBed.configureTestingModule({ imports: [TranslocoTestingModule.forRoot({ langs: { es: {} }, translocoConfig: { availableLangs: ['es'], defaultLang: 'es' } })] });
    const f = TestBed.createComponent(ErrorPageComponent);
    f.componentRef.setInput('icon', 's:danger-circle'); f.componentRef.setInput('title', 'No encontramos la página'); f.componentRef.setInput('text', 'Revisa la dirección.');
    f.detectChanges();
    const h = f.nativeElement.querySelector('h1');
    expect(h?.textContent).toContain('No encontramos la página');
    expect(f.nativeElement.querySelector('h3')).toBeNull();
  });
});
