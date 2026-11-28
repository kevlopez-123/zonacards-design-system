import { expect, test } from '@playwright/test';

// Demos de zc-mfa-setup y zc-captcha dentro de la sección "Autenticación" del catálogo (organismos#o-auth).

test('segundo factor: escanear, verificar con 123456 y ver los códigos de recuperación', async ({ page }) => {
  await page.goto('/catalogo/organismos#o-auth');
  const mfa = page.locator('zc-mfa-setup');
  await mfa.scrollIntoViewIfNeeded();
  await expect(mfa.getByRole('img', { name: /código QR/i })).toBeVisible();
  await mfa.getByRole('button', { name: 'Continuar' }).click();
  // El código erróneo avisa y vacía los campos; el correcto avanza a los códigos de recuperación.
  await mfa.locator('input').first().focus();
  await page.keyboard.type('000000');
  await expect(mfa.getByText(/El código no es correcto/).first()).toBeVisible();
  await mfa.locator('input').first().focus();
  await page.keyboard.type('123456');
  await expect(mfa.getByText('4F7K-9QX2')).toBeVisible();
  // Terminar exige confirmar que se guardaron.
  const finish = mfa.getByRole('button', { name: 'Terminar' });
  await expect(finish).toBeDisabled();
  await mfa.getByText(/guardé|guarde/i).click();
  await finish.click();
  await expect(mfa.getByRole('status')).toBeVisible();
});

test('captcha: no pide nada hasta pulsar, y si el proveedor no carga ofrece reintentar', async ({ page }) => {
  // El service worker de MSW atiende las peticiones y page.route() no las ve: el script del proveedor se hace fallar desde la página.
  await page.addInitScript(() => {
    const w = window as unknown as { __scripts: string[] };
    w.__scripts = [];
    const orig = Element.prototype.append;
    Element.prototype.append = function (...nodes: (Node | string)[]) {
      for (const n of nodes) {
        if (n instanceof HTMLScriptElement && /challenges\.cloudflare\.com/.test(n.src)) {
          w.__scripts.push(n.src);
          queueMicrotask(() => n.onerror?.(new Event('error')));
          return;
        }
      }
      return orig.apply(this, nodes);
    };
  });
  await page.goto('/catalogo/organismos#o-auth');
  await page.locator('zc-mfa-setup').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => (window as unknown as { __scripts: string[] }).__scripts.length)).toBe(0);
  await page.getByRole('button', { name: 'Mostrar verificación' }).click();
  await expect(page.getByText('No pudimos cargar la verificación')).toBeVisible();
  await expect(page.locator('zc-captcha').getByRole('button', { name: 'Reintentar' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __scripts: string[] }).__scripts.length)).toBeGreaterThan(0);
});
