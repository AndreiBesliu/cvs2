import { test, expect, type Locator, type Page } from '@playwright/test';
import { deschideMeniulContului } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/**
 * Banca de burghie în Setări (ADR 0309 §2, felia 17.C↑b): secțiunea nouă „Banca de burghie”; „Adaugă un burghiu” pune unul la 32
 * după ultimul, cu codurile M64 / M65 ale numărului lui; un cod greșit și un loc dublu sunt spuse în roșu; banca pornită fără
 * burghie, la fel; totul se ține după reîncărcare, în browser.
 */
const dialog = (page: Page): Locator => page.getByTestId('dialog-setari');
const sectiune = (page: Page): Locator => dialog(page).locator('[data-sectiune="banca"]');

async function deschide(page: Page): Promise<void> {
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).locator('[data-setari-sectiune="banca"]').click();
  await expect(sectiune(page)).toBeVisible();
}

test('Setări › Banca de burghie: burghiele adăugate, codurile judecate, locul dublu refuzat; ținută după reîncărcare', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await deschide(page);
  const s = sectiune(page);
  await expect(dialog(page).locator('[data-setari-sectiune]')).toHaveText(['Cotele', 'Pânza', 'Bara', 'Mașina mea', 'Banca de burghie', 'Mandrina și motorul']);
  // Implicit, oprită și fără burghie: nimic greșit.
  await expect(s.locator('[data-setare="banca.pornita"]')).not.toBeChecked();
  await expect(s.locator('[role="alert"]')).toHaveCount(0);
  // Pornită fără burghie: spus.
  await s.locator('[data-setare="banca.pornita"]').check();
  await expect(s.locator('[data-banca="burghie-gresit"]')).toHaveText('Banca pornită n-are niciun burghiu: adaugă unul.');
  await s.locator('[data-banca="adauga"]').click();
  await s.locator('[data-banca="adauga"]').click();
  await expect(s.locator('[data-banca="burghie-gresit"]')).toHaveCount(0);
  const b = s.locator('[data-burghiu]');
  await expect(b).toHaveCount(2);
  await expect(b.nth(0).locator('legend')).toHaveText('Burghiul 1');
  await expect(b.nth(1).locator('[data-setare="banca.dx"]')).toHaveValue('32');
  await expect(b.nth(1).locator('[data-setare="banca.coboara"]')).toHaveValue('M64 P2');
  await expect(b.nth(1).locator('[data-setare="banca.ridica"]')).toHaveValue('M65 P2');
  await expect(b.nth(1).locator('[data-setare="banca.unghi"]')).toHaveValue('118');
  // Un cod greșit: spus lângă el.
  await b.nth(0).locator('[data-setare="banca.coboara"]').fill('G0 X1');
  await expect(b.nth(0).locator('[role="alert"]')).toHaveText('Un cod M (1–3 cifre), cel mult cu P, Q sau E întregi, nu unul care oprește programul, axul sau scula (M0–M6, M30, M60, M61): de pildă M64 P1.');
  await b.nth(0).locator('[data-setare="banca.coboara"]').fill('M101');
  await expect(b.nth(0).locator('[role="alert"]')).toHaveCount(0);
  // Al doilea burghiu mutat peste primul: locul dublu.
  const dx = b.nth(1).locator('[data-setare="banca.dx"]');
  await dx.fill('0');
  await dx.press('Enter');
  await expect(b.nth(1).locator('[role="alert"]')).toHaveText('Alt burghiu stă deja în locul acesta.');
  await dx.fill('32,5');
  await dx.press('Enter');
  await expect(b.nth(1).locator('[role="alert"]')).toHaveCount(0);
  // Motorul: gol e bun; un cod rezervat (axul), nu; altul, da.
  await s.locator('[data-setare="banca.pornire"]').fill('M3');
  await expect(s.locator('[role="alert"]')).toHaveCount(1);
  await s.locator('[data-setare="banca.pornire"]').fill('M10');
  await expect(s.locator('[role="alert"]')).toHaveCount(0);
  // Ținută după reîncărcare.
  await page.reload();
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await deschide(page);
  await expect(sectiune(page).locator('[data-setare="banca.pornita"]')).toBeChecked();
  await expect(sectiune(page).locator('[data-burghiu]')).toHaveCount(2);
  await expect(sectiune(page).locator('[data-burghiu]').nth(1).locator('[data-setare="banca.dx"]')).toHaveValue('32,5');
  await expect(sectiune(page).locator('[data-burghiu]').nth(0).locator('[data-setare="banca.coboara"]')).toHaveValue('M101');
  await expect(sectiune(page).locator('[data-setare="banca.pornire"]')).toHaveValue('M10');
  // Scoate burghiul 2.
  await sectiune(page).locator('[data-burghiu]').nth(1).locator('[data-banca="scoate"]').click();
  await expect(sectiune(page).locator('[data-burghiu]')).toHaveCount(1);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

/**
 * Felia 28.9↑c: un câmp cu margini negative citește semnul minus. Decalajele unui burghiu față de ax (dx, dy) și coborârea
 * vârfului (dz) pot fi negative (ADR 0309 §2: un burghiu la stânga sau în spatele axului); până acum, „-32” era refuzat cu
 * „între −2000 și 2000”, deși era în margini. Un câmp fără margini negative (pauza pistonului) refuză în continuare semnul.
 */
test('Setări › Banca de burghie: decalajele negative se pot scrie (cu „-” sau „−”); pauza refuză semnul', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await deschide(page);
  const s = sectiune(page);
  await s.locator('[data-banca="adauga"]').click();
  await s.locator('[data-banca="adauga"]').click();
  const b = s.locator('[data-burghiu]').nth(1);
  const scrie = async (camp: string, text: string): Promise<void> => {
    const c = b.locator(`[data-setare="banca.${camp}"]`);
    await c.fill(text);
    await c.press('Enter');
  };
  await scrie('dx', '-32,5');
  await scrie('dy', '−12');
  await scrie('dz', '-1,5');
  await expect(b.locator('[role="alert"]')).toHaveCount(0);
  await expect(b.locator('[data-setare="banca.dx"]')).toHaveValue('-32,5');
  await expect(b.locator('[data-setare="banca.dy"]')).toHaveValue('-12');
  await expect(b.locator('[data-setare="banca.dz"]')).toHaveValue('-1,5');
  // Peste marginea de jos, tot refuzat, cu marginile spuse.
  await scrie('dx', '-2000,5');
  await expect(b.locator('[role="alert"]')).toHaveText('Scrie un număr între -2000 și 2000.');
  await scrie('dx', '-32,5');
  await expect(b.locator('[role="alert"]')).toHaveCount(0);
  // Pauza pistonului n-are margini negative: semnul rămâne refuzat.
  const pauza = s.locator('[data-setare="banca.pauza"]');
  const inainte = await pauza.inputValue();
  await pauza.fill('-1');
  await pauza.press('Enter');
  await expect(s.locator('[data-setare="banca.pauza"] ~ [role="alert"]')).toHaveCount(1);
  // Ținute în browser, cu semn, iar după reîncărcare tot acolo.
  const tinuta = await page.evaluate(() => JSON.parse(localStorage.getItem('cncvs2.banca') ?? 'null') as { burghie: { dx: number; dy: number; dz: number }[]; pauza: number });
  expect(tinuta.burghie[1]).toMatchObject({ dx: -32.5, dy: -12, dz: -1.5 });
  expect(String(tinuta.pauza).replace('.', ',')).toBe(inainte);
  await page.reload();
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await deschide(page);
  await expect(sectiune(page).locator('[data-burghiu]').nth(1).locator('[data-setare="banca.dx"]')).toHaveValue('-32,5');
});
