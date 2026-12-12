import { test, expect, type Page } from '@playwright/test';
import { importaRelief, rolFinisare } from './ajutor-relief.ts';
import { masuraRelief } from '../../src/relief/masura.ts';

/**
 * Suprafața, volumul și greutatea reliefului, în aplicația construită (ADR 0325 §7, felia 19.1↑j), pe relieful de probă al
 * importului: 64 × 32 de celule de 1 mm, jumătatea stângă la 5 mm, cea dreaptă la 0. Pe hârtie:
 *
 * - aria proiectată 2 048 mm²; suprafața: plată peste tot, afară de treaptă, unde cele 32 de pătrate (31 întregi, 2 jumătăți la
 *   margini) au √26 în loc de 1: 2 048 + 32·(√26 − 1) = 2 179,2 mm²;
 * - volumul 32·32·5 = 5 120 mm³ (5,12 cm³); fața plăcii la vârf (5), deci lemnul scos tot 5 120 mm³;
 * - cu 750 kg/m³, 5 120 · 750 / 10⁶ = 3,84 g; cu 600, 3,07 g;
 * - planul zero la 3 mm (sub vârf): piesa 32·32·3 = 3 072 mm³, tăiată la față; lemnul scos, jumătatea dreaptă la 3: 3 072;
 *   la 8 mm: piesa 5 120, lemnul scos 32·32·3 + 32·32·8 = 11 264 mm³.
 *
 * Apoi un al doilea strat, un pătrat de 16 × 16 mm la 5 mm peste [24, 40] × [8, 24] (jumătate pe treapta de 5, jumătate pe 0):
 * compusul are volumul 5 120 + 1 280 = 6 400 mm³ și vârful 10, deci lemnul scos 10·2 048 − 6 400 = 14 080 mm³; stratul singur,
 * 256 mm², 1 280 mm³ și lemnul scos 5·2 048 − 1 280 = 8 960 mm³. Suprafețele cu pătratul, din funcția pură pe grila de pe
 * hârtie (probată pe calotă, con și plan în `relief.masura.test.ts`).
 */

test.use({ locale: 'ro-RO' });

const nr = (x: number, z: number): string => new Intl.NumberFormat('ro-RO', { minimumFractionDigits: z, maximumFractionDigits: z }).format(x);

async function alegeRelieful(page: Page): Promise<void> {
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await expect(page.getByTestId('prop-relief-masura')).toBeVisible();
}

/** Materialul foii (prima, `f1`), din panoul Proprietăți al foii; apoi relieful, ales din nou. */
async function material(page: Page, m: string): Promise<void> {
  const lista = page.getByTestId('lista-vectori');
  await lista.locator('[data-foaie-meniu="f1"]').click();
  await lista.locator('[data-meniu-foaie="f1"] [data-meniu-foaie-articol="proprietati"]').click();
  const camp = page.locator('[data-camp="foaie-material"]');
  await camp.fill(m);
  await camp.press('Enter');
  await camp.blur();
  await alegeRelieful(page);
}

/** Imaginea albă de 16 × 16 px, pusă ca strat nou pe relieful ales, la 16 mm lățime. */
async function stratPatrat(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const c = new OffscreenCanvas(16, 16), g = c.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 16, 16);
    const b = await c.convertToBlob({ type: 'image/png' });
    const dt = new DataTransfer();
    dt.items.add(new File([b], 'patrat.png', { type: 'image/png' }));
    const intrare = document.querySelector<HTMLInputElement>('[data-camp="fisier-svg"]');
    if (!intrare) throw new Error('fără fereastra de fișiere a importului');
    intrare.files = dt.files;
    intrare.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await page.getByTestId('import-rezultat').locator('label').filter({ has: page.locator('[data-camp="import-rezultat-relief"]') }).click();
  await page.locator('[data-camp="relief-unde-strat"]').check();
  await page.locator('[data-camp="relief-latime"]').fill('16');
  await page.locator('[data-camp="relief-latime"]').press('Enter');
  await expect(page.getByTestId('relief-grila')).toContainText('Pe „jumatati”');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('aria, suprafața, volumul, lemnul scos și greutatea; densitatea din material sau scrisă; planul zero; un strat singur', async ({ page }) => {
  // Calculele în worker, o reîncărcare, finisarea și un import: singură ~10–20 s, pe un runner încărcat mai mult decât limita de
  // 30 s a testului (așteptările ei au 30 s).
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await alegeRelieful(page);
  const bloc = page.getByTestId('prop-relief-masura'), densitate = bloc.locator('[data-camp="relief-densitate"]');
  const greutate = page.getByTestId('relief-masura-greutate');
  await expect(page.getByTestId('relief-masura-proiectata')).toHaveText(`${nr(2048, 1)} mm²`, { timeout: 30_000 });
  await expect(page.getByTestId('relief-masura-suprafata')).toHaveText(`${nr(2048 + 32 * (Math.sqrt(26) - 1), 1)} mm²`);
  await expect(page.getByTestId('relief-masura-volum')).toHaveText('5,12 cm³');
  await expect(page.getByTestId('relief-masura-scos')).toHaveText('5,12 cm³');
  await expect(page.getByTestId('relief-masura-fata')).toContainText('la vârful reliefului');
  // Un singur strat vizibil: nimic de ales.
  await expect(bloc.locator('[data-camp="relief-masura-ce"]')).toHaveCount(0);

  // Fără material, fără greutate; o densitate scrisă o dă, iar una rea se spune și nu se primește.
  await expect(greutate).toHaveText('—');
  await expect(page.getByTestId('relief-densitate-nota')).toContainText('Foaia n-are material');
  await densitate.fill('0');
  await expect(page.getByTestId('relief-densitate-motiv')).toBeVisible();
  await expect(greutate).toHaveText('—');
  await densitate.fill('750');
  await expect(greutate).toHaveText('3,8 g');

  // Materialul foii „MDF alb 18”: densitatea din listă (750), câmpul gol (densitatea scrisă era a foii fără material).
  await material(page, 'MDF alb 18');
  await expect(densitate).toHaveValue('');
  await expect(densitate).toHaveAttribute('placeholder', '750');
  await expect(page.getByTestId('relief-densitate-nota')).toContainText('MDF, 750 kg/m³');
  await expect(greutate).toHaveText('3,8 g');
  // Scrisă pentru „MDF alb 18”, rămâne după reîncărcare; golită, densitatea vine din nou din listă.
  await densitate.fill('600');
  await expect(greutate).toHaveText('3,1 g');
  await page.reload();
  await alegeRelieful(page);
  await expect(densitate).toHaveValue('600');
  await expect(greutate).toHaveText('3,1 g', { timeout: 30_000 });
  await expect(page.getByTestId('relief-densitate-nota')).toContainText('golește câmpul');
  await densitate.fill('');
  await expect(greutate).toHaveText('3,8 g');

  // Un al doilea strat: compusul și stratul singur, alese din listă.
  await stratPatrat(page);
  await alegeRelieful(page);
  const ce = bloc.locator('[data-camp="relief-masura-ce"]');
  await expect(ce).toHaveValue('');
  await expect(page.getByTestId('relief-masura-volum')).toHaveText('6,40 cm³', { timeout: 30_000 });
  await expect(page.getByTestId('relief-masura-scos')).toHaveText('14,08 cm³');
  const s1 = new Float32Array(64 * 32), s2 = new Float32Array(64 * 32).fill(NaN);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 64; i++) { s1[j * 64 + i] = i < 32 ? 5 : 0; if (i >= 24 && i < 40 && j >= 8 && j < 24) s2[j * 64 + i] = 5; }
  const compus = s1.map((v, k) => v + (Number.isNaN(s2[k]!) ? 0 : s2[k]!));
  await expect(page.getByTestId('relief-masura-suprafata')).toHaveText(`${nr(masuraRelief(compus, 64, 32, 1, null).ariaSuprafetei, 1)} mm²`);
  await ce.selectOption({ label: 'Stratul „patrat.png”' });
  await expect(page.getByTestId('relief-masura-proiectata')).toHaveText('256,0 mm²');
  await expect(page.getByTestId('relief-masura-volum')).toHaveText('1,28 cm³');
  await expect(page.getByTestId('relief-masura-scos')).toHaveText('8,96 cm³');
  await expect(page.getByTestId('relief-masura-suprafata')).toHaveText(`${nr(masuraRelief(s2, 64, 32, 1, null).ariaSuprafetei, 1)} mm²`);
  await expect(page.getByTestId('relief-masura-fata')).toContainText('Stratul e măsurat singur');
  await ce.selectOption('');

  // Finisarea cu planul zero la 8 mm: vârful compusului (10) trece de față și se taie la ea.
  await rolFinisare(page);
  await page.locator('[data-camp="fin-z"]').selectOption('plan');
  await page.locator('[data-camp="fin-plan-zero"]').fill('8');
  await page.locator('[data-camp="fin-plan-zero"]').press('Enter');
  await expect(page.locator('[data-camp="fin-plan-zero"]')).toHaveValue('8');
  await expect(page.getByTestId('relief-masura-fata')).toContainText('la 8 mm deasupra lui');
  await expect(page.getByTestId('relief-masura-volum')).toHaveText('6,14 cm³');
  await expect(page.getByTestId('relief-masura-scos')).toHaveText('10,24 cm³');
  await expect(page.getByTestId('relief-masura-taiat')).toBeVisible();
  // Planul zero la 3 mm, cu pătratul ascuns: jumătatea stângă tăiată la 3.
  await page.locator('[data-camp="fin-plan-zero"]').fill('3');
  await page.locator('[data-camp="fin-plan-zero"]').press('Enter');
  await page.getByTestId('prop-relief-straturi').locator('li[data-strat="s2"] [data-buton="strat-ochi"]').click();
  await expect(ce).toHaveCount(0);
  await expect(page.getByTestId('relief-masura-volum')).toHaveText('3,07 cm³');
  await expect(page.getByTestId('relief-masura-scos')).toHaveText('3,07 cm³');
  await expect(page.getByTestId('relief-masura-taiat')).toBeVisible();
  await expect(greutate).toHaveText(`${nr(3072 * 750 / 1e6, 1)} g`);
});
