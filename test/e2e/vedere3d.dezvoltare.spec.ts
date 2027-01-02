import { test, expect } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';

/**
 * Vederea 3D sub `StrictMode`, în serverul de dezvoltare: în build, React nu montează de două ori, deci un efect care își
 * anulează la curățare ceva ce nu reface la montare nu se vede în celelalte probe. Aici, montare → curățare → montare
 * (felia 20.1↑l-4: controlerul măștilor rămânea anulat, deci „Doar piesa” ales după încărcare nu făcea nimic).
 */
test.use({ locale: 'ro-RO', serviceWorkers: 'block' });

let server: ViteDevServer | undefined;
let adresa = '';

test.beforeAll(async () => {
  test.setTimeout(120_000);
  server = await createServer({ configFile: 'vite.config.ts', cacheDir: '.tmp/vite-dev-proba', logLevel: 'error', server: { port: 0, strictPort: false },
    // Doar pagina aplicației: căutarea implicită trece și prin sondele din docs, cu dependențe neinstalate.
    optimizeDeps: { entries: ['index.html'] } });
  await server.listen();
  adresa = server.resolvedUrls!.local[0]!;
});
// Când `beforeAll` cade înaintea serverului, `afterAll` nu aruncă peste eroarea lui.
test.afterAll(async () => { await server?.close(); });

/** Prisma dreaptă cu baza triunghi (0,0), (40,0), (0,40), înaltă de 6 mm. */
function prisma(): Buffer {
  const a = [0, 0], b = [40, 0], c = [0, 40];
  const v = (p: number[], z: number): string => `vertex ${p[0]} ${p[1]} ${z}`;
  const tri = (x: string, y: string, z: string): string => `facet normal 0 0 0\nouter loop\n${x}\n${y}\n${z}\nendloop\nendfacet\n`;
  let s = 'solid prisma\n';
  s += tri(v(a, 6), v(b, 6), v(c, 6));
  s += tri(v(a, 0), v(c, 0), v(b, 0));
  for (const [p, q] of [[a, b], [b, c], [c, a]] as const) s += tri(v(p, 0), v(q, 0), v(q, 6)) + tri(v(p, 0), v(q, 6), v(p, 6));
  return Buffer.from(`${s}endsolid prisma\n`, 'utf8');
}

test('„Doar piesa” ales după încărcarea modelului se aplică și cu efectele montate de două ori', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto(adresa);
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'prisma.stl', mimeType: 'model/stl', buffer: prisma() });
  await expect(page.getByTestId('model-grila')).toHaveText(/^Câmpul: \d+ × \d+ celule/, { timeout: 90_000 });
  await page.locator('[data-buton="importa"]').click();
  // Serverul de dezvoltare transformă modulele la prima cerere; cu cache-ul gol și mașina încărcată trece de 5 s.
  await expect(page.getByTestId('prop-model')).toBeVisible({ timeout: 60_000 });
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = page.getByTestId('panza-3d');
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 120_000 });
  await expect(p).toHaveAttribute('data-masti-piesa', '0', { timeout: 60_000 });
  await page.locator('[data-3d-placa="doar"]').click();
  await expect(p).toHaveAttribute('data-doar', 'da', { timeout: 60_000 });
  await expect(p).toHaveAttribute('data-masti-piesa', '1');
});
