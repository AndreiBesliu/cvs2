import { test, expect, type FrameLocator, type Page } from '@playwright/test';
import { impacheteaza } from '../../scripts/impacheteaza-extensie.ts';

/**
 * „Din Easy 3Draw…” cerut cât Easy 3Draw pornește (ADR 0342, felia 3.Cu-3; a șasea recenzie a lui 3.Bu, felia 3.Bu-7), în Edge,
 * cu extensia de probă `extensii/proba-e3d` (id-ul lui Easy 3Draw, pagina după 2 s, cererile de piese numărate pe pagină):
 * - martorul: cererea pleacă după „pornit”, iar fereastra Imprimanta se deschide cu „Din Easy 3Draw”;
 * - cererea e doar a deschiderii pentru care a fost făcută: închisă înainte de „pornit”, cu altă extensie deschisă între timp,
 *   cu „Rămân” la întrebarea extensiei de dinainte sau după o pornire eșuată, o deschidere de mai târziu nu mai cere piesele
 *   (înainte, aplicația le cerea și sărea în fereastra Imprimanta, cu dialogul deschis).
 * Ce n-a cerut extensia se citește după un drum dus-întors pe portul ei („Ping”): portul ține ordinea, deci o cerere trimisă
 * la „pornit” ar fi ajuns înaintea răspunsului.
 */
test.use({ locale: 'ro-RO' });

const PROBA = Buffer.from(impacheteaza('extensii/proba-e3d').octeti);
const SALUT = Buffer.from(impacheteaza('extensii/salut').octeti);
const cadru = (page: Page): FrameLocator => page.frameLocator('iframe.cadru-extensie');
const spatiu = (page: Page) => page.getByTestId('spatiu-extensie');
const dialog = (page: Page) => page.getByTestId('imprimanta-felie');

async function instaleaza(page: Page, nume: string, pachet: Buffer): Promise<void> {
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: nume, mimeType: 'application/zip', buffer: pachet });
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
}
async function deschideDinMeniu(page: Page, id: string): Promise<void> {
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator(`[data-extensii="deschide"][data-id="${id}"]`).click();
}
/** „Din Easy 3Draw…” din fereastra Imprimanta. */
async function cerePiesele(page: Page): Promise<void> {
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  await page.locator('[data-imprimanta="din-e3d"]').click();
}
/** Pornită, extensia de probă n-a primit nicio cerere de piese (după un drum dus-întors pe portul ei), iar dialogul lipsește. */
async function faraCerere(page: Page): Promise<void> {
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  const ping = cadru(page).locator('[data-proba-e3d="ping"]');
  // Un clic din pagină, nu al mausului: cu cererea venită, fereastra Imprimanta ar acoperi deja extensia.
  await ping.evaluate((b) => { (b as HTMLButtonElement).click(); });
  await expect(ping).toHaveAttribute('data-gata', '1');
  await expect(cadru(page).locator('[data-proba-e3d="cereri"]')).toHaveText('cereri: 0');
  await expect(dialog(page)).toHaveCount(0);
  await expect(spatiu(page)).toBeVisible();
}

test('martorul: „Din Easy 3Draw…” cu extensia închisă o pornește și, după „pornit”, îi cere piesele', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'proba-e3d-1.0.0.zip', PROBA);
  await cerePiesele(page);
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'porneste');
  await expect(dialog(page)).toBeVisible({ timeout: 15_000 });
  await expect(dialog(page).locator('h3')).toHaveText('Din Easy 3Draw');
  await expect(cadru(page).locator('[data-proba-e3d="cereri"]')).toHaveText('cereri: 1');
});

test('închisă înainte de „pornit”, extensia nu mai primește cererea la deschiderea următoare, din meniu', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'proba-e3d-1.0.0.zip', PROBA);
  await cerePiesele(page);
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'porneste');
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(spatiu(page)).toHaveCount(0);
  await deschideDinMeniu(page, 'trenulet');
  await faraCerere(page);
});

test('altă extensie deschisă înainte de „pornit” uită cererea; Easy 3Draw redeschis din meniu nu mai primește nimic', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'proba-e3d-1.0.0.zip', PROBA);
  await instaleaza(page, 'salut-1.0.0.zip', SALUT);
  await cerePiesele(page);
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'porneste');
  await deschideDinMeniu(page, 'salut');
  await expect(cadru(page).locator('[data-salut="lucru"]')).toBeVisible({ timeout: 15_000 });
  await deschideDinMeniu(page, 'trenulet');
  await faraCerere(page);
});

test('„Rămân” la întrebarea extensiei deschise uită cererea; Easy 3Draw deschis apoi din meniu nu mai primește nimic', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'proba-e3d-1.0.0.zip', PROBA);
  await instaleaza(page, 'salut-1.0.0.zip', SALUT);
  await deschideDinMeniu(page, 'salut');
  await cadru(page).locator('[data-salut="modifica"]').click();
  await expect(cadru(page).locator('[data-salut="lucru"]')).toHaveText('Lucrul: nesalvat');
  await cerePiesele(page);
  const intrebare = page.getByTestId('extensii-inchidere');
  await expect(intrebare).toContainText('Închizi „Salut”?');
  await page.locator('[data-extensii="inchidere-ramai"]').click();
  await expect(intrebare).toHaveCount(0);
  await deschideDinMeniu(page, 'trenulet');
  await expect(intrebare).toBeVisible();
  await page.locator('[data-extensii="inchidere-inchide"]').click();
  await faraCerere(page);
});

test('o pornire eșuată uită cererea: „Pornește din nou” nu mai cere piesele', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'proba-e3d-1.0.0.zip', PROBA);
  await deschideDinMeniu(page, 'trenulet');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  const esueaza = cadru(page).locator('[data-proba-e3d="esueaza"]');
  await esueaza.click();
  await expect(esueaza).toHaveAttribute('data-gata', '1');
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(spatiu(page)).toHaveCount(0);
  await cerePiesele(page);
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'esuat', { timeout: 15_000 });
  await page.locator('[data-extensii="porneste-din-nou"]').click();
  await faraCerere(page);
});

test('o cerere făcută cu Easy 3Draw deja eșuat nu se ține: i se arată starea, iar „Pornește din nou” nu mai cere piesele (felia 3.Bu-8)', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'proba-e3d-1.0.0.zip', PROBA);
  await deschideDinMeniu(page, 'trenulet');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  const esueaza = cadru(page).locator('[data-proba-e3d="esueaza"]');
  await esueaza.click();
  await expect(esueaza).toHaveAttribute('data-gata', '1');
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(spatiu(page)).toHaveCount(0);
  await deschideDinMeniu(page, 'trenulet');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'esuat', { timeout: 15_000 });
  // „Din Easy 3Draw…” cu extensia eșuată: fereastra ei, cu ieșirile stării.
  await cerePiesele(page);
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');
  await page.locator('[data-extensii="porneste-din-nou"]').click();
  await faraCerere(page);
});
