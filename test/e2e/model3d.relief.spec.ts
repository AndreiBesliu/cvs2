import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';

/**
 * „Fă relief din model” (ADR 0350, felia 20.1↑k): un model pus pe planșă devine, în același loc, un relief pe aceeași
 * grilă (celula modelului), cu un singur strat, „Din model”, făcut din câmpul conservativ; un pas de anulare îl întoarce.
 * Treptele: 40 × 40 × 12 mm la celula 0,05 → 800 × 800 de celule, înălțimile de la 0 la 12 mm.
 */

test.use({ locale: 'ro-RO' });

async function importaTreptele(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/trepte.stl');
  await expect(page.getByTestId('model-previz')).toBeVisible();
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await expect(page.getByTestId('prop-model')).toBeVisible();
}

test('modelul devine relief pe aceeași grilă, cu stratul „Din model”, iar Ctrl+Z întoarce modelul', async ({ page }) => {
  await importaTreptele(page);
  await page.locator('[data-buton="relief-din-model"]').click();
  await expect(page.getByTestId('prop-relief')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('prop-model')).toHaveCount(0);
  await expect(page.getByTestId('prop-relief')).toContainText('800 × 800');
  // Stratul e în baza reliefurilor: relieful se desenează, cu înălțimile treptelor (de la 3 la 12 mm).
  await expect(page.getByTestId('prop-relief')).toContainText('de la 3.00 la 12.00 mm', { timeout: 30_000 });
  const doc = JSON.parse(await documentSalvat(page, 2)) as {
    piese: Array<{ radacina: { copii: Array<{ forma: Record<string, unknown> & { straturi: Array<Record<string, unknown>> } }> } }>;
  };
  const f = doc.piese[0]?.radacina.copii[0]?.forma;
  expect(f).toMatchObject({ tip: 'relief', nx: 800, ny: 800, celula: 0.05 });
  expect(f?.straturi).toHaveLength(1);
  expect(f?.straturi[0]).toMatchObject({ id: 's1', nume: 'Din model', mod: 'aduna', vizibil: true, conservativ: true });
  expect(f?.straturi[0]?.['dale']).toMatch(/^[0-9a-f]{64}$/);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
  await page.keyboard.press('Control+z');
  await expect(page.getByTestId('prop-model')).toBeVisible();
  await expect(page.getByTestId('prop-relief')).toHaveCount(0);
});

test('relieful făcut din model pe alt mod decât „Adună”: panoul spune refuzul lucrării, iar înapoi pe „Adună” nu mai e', async ({ page }) => {
  await importaTreptele(page);
  await page.locator('[data-buton="relief-din-model"]').click();
  await expect(page.getByTestId('prop-relief')).toContainText('de la 3.00 la 12.00 mm', { timeout: 30_000 });
  const nota = page.locator('[data-motiv="citire-relief"]'), mod = page.locator('[data-strat="s1"] [data-camp="strat-mod"]');
  await expect(nota).toHaveCount(0);
  await mod.selectOption('inalt');
  await expect(nota).toHaveAttribute('data-cod', 'mod');
  await expect(nota).toHaveText('Stratul „Din model”, făcut din model, se taie ca modelul doar pe „Adună”. Până atunci nu se taie: finisarea, degroșarea și feliile laserului se refuză.');
  await mod.selectOption('aduna');
  await expect(nota).toHaveCount(0);
});

test('rețeaua lipsă din browser: butonul spune că lipsește, iar modelul rămâne', async ({ page }) => {
  await importaTreptele(page);
  await page.evaluate(() => new Promise<void>((ok, eroare) => {
    const r = indexedDB.deleteDatabase('cncvs2-modele');
    r.onsuccess = () => { ok(); };
    r.onerror = () => { eroare(r.error); };
    r.onblocked = () => { ok(); };
  }));
  await page.locator('[data-buton="relief-din-model"]').click();
  await expect(page.getByTestId('model-relief-stare')).toHaveAttribute('data-stare', 'lipsa', { timeout: 30_000 });
  await expect(page.getByTestId('model-relief-stare')).toHaveText('Rețeaua modelului nu e în acest browser: adu fișierul proiectului, apoi încearcă din nou.');
  await expect(page.getByTestId('prop-model')).toBeVisible();
  await expect(page.getByTestId('prop-relief')).toHaveCount(0);
});
