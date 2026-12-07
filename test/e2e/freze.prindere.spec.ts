/**
 * Lungimea liberă și coada în „Frezele mele” (ADR 0392 §1, felia 21.A↑b-2), în Edge: grupul „Prinderea în mandrină” din editor,
 * refuzul pe câmp (0, peste 1 000), salvarea, fișa care le arată, păstrarea la reîncărcare și golirea lor (câmpurile opționale).
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { deschideMeniulContului } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

async function deschideFrezele(page: Page): Promise<Locator> {
  const meniu = await deschideMeniulContului(page);
  await meniu.locator('[data-meniu-cont="freze"]').click();
  const f = page.getByRole('dialog', { name: 'Frezele mele' });
  await expect(f).toBeVisible();
  await expect(f.locator('[data-freze="stare"]')).not.toContainText(/Se citește|Reading/u);
  return f;
}

const camp = (f: Locator, c: string): Locator => f.locator(`[data-freze-camp="${c}"]`);
const fisa = (f: Locator): Locator => f.locator('[data-freze="fisa"]');
const valoare = (f: Locator, c: string): Locator => fisa(f).locator(`[data-freze-valoare="${c}"]`);

async function editeaza(f: Locator, n: string): Promise<void> {
  await f.locator('.freze-rand-nume').getByText(n, { exact: true }).click();
  await fisa(f).locator('[data-freze="editeaza"]').click();
  await expect(fisa(f)).toHaveCount(0);
}

test('prinderea în mandrină: lungimea liberă și coada, refuzate pe câmp, salvate, arătate în fișă, ținute la reîncărcare', async ({ page }) => {
  await page.goto('/');
  let f = await deschideFrezele(page);
  // Frezele standard n-au prinderea: fișa nu arată rândurile.
  await f.locator('.freze-rand-nume').getByText('Plată Ø6', { exact: true }).click();
  await expect(valoare(f, 'lungimeLibera')).toHaveCount(0);
  await expect(valoare(f, 'coada')).toHaveCount(0);
  await editeaza(f, 'Plată Ø6');
  const grup = f.locator('[data-freze-grup-campuri="prinderea"]');
  await expect(grup.locator('legend')).toHaveText('Prinderea în mandrină');
  await expect(grup).toContainText('mandrina sau motorul ar atinge lemnul');
  await expect(camp(f, 'lungimeLibera')).toHaveValue('');
  await expect(camp(f, 'coada')).toHaveValue('');
  // Refuzul pe câmp: 0 și peste 1 000 (lungimea), peste 100 (coada); Salvează nu trece.
  await camp(f, 'lungimeLibera').fill('0');
  await camp(f, 'coada').fill('100,5');
  await f.locator('[data-freze="salveaza"]').click();
  await expect(f.locator('#freze-eroare-lungimeLibera')).toBeVisible();
  await expect(f.locator('#freze-eroare-coada')).toBeVisible();
  await expect(camp(f, 'lungimeLibera')).toHaveAttribute('aria-invalid', 'true');
  await camp(f, 'lungimeLibera').fill('1000,5');
  await expect(f.locator('#freze-eroare-lungimeLibera')).toBeVisible();
  // Valori bune, cu virgula zecimală.
  await camp(f, 'lungimeLibera').fill('25,5');
  await camp(f, 'coada').fill('6');
  await f.locator('[data-freze="salveaza"]').click();
  await expect(f.locator('[data-freze="mesaj"]')).toHaveText('Salvat');
  await expect(valoare(f, 'lungimeLibera')).toHaveText('25,5 mm');
  await expect(valoare(f, 'coada')).toHaveText('6 mm');
  // La reîncărcare, biblioteca le ține.
  await page.reload();
  f = await deschideFrezele(page);
  await f.locator('.freze-rand-nume').getByText('Plată Ø6', { exact: true }).click();
  await expect(valoare(f, 'lungimeLibera')).toHaveText('25,5 mm');
  await expect(valoare(f, 'coada')).toHaveText('6 mm');
  // Golite, pleacă (câmpuri opționale).
  await fisa(f).locator('[data-freze="editeaza"]').click();
  await camp(f, 'lungimeLibera').fill('');
  await camp(f, 'coada').fill('');
  await f.locator('[data-freze="salveaza"]').click();
  await expect(f.locator('[data-freze="mesaj"]')).toHaveText('Salvat');
  await expect(valoare(f, 'lungimeLibera')).toHaveCount(0);
  await expect(valoare(f, 'coada')).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
