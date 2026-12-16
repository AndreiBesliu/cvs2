import { test, expect, type Page } from '@playwright/test';
import { importaRelief } from './ajutor-relief.ts';

/**
 * „Contur din relief” (ADR 0328, felia 19.1↑m-2), în aplicația construită, pe relieful de probă al importului: 64 × 32 de celule
 * de 1 mm, jumătatea stângă la 5 mm, cea dreaptă la 0. Pe hârtie, conturul de la 2 mm în sus e dreptunghiul jumătății stângi,
 * lipit de marginile reliefului, cu latura din dreapta unde înălțimea trece prin 2 între centrele 31,5 (5) și 32,5 (0): la
 * 31,5 + 3/5 = 32,1 mm. Deci o piesă nouă de 32,10 × 32,00 mm, în colțul reliefului, fără operații, aleasă, într-un pas.
 */
test.use({ locale: 'ro-RO' });

const piese = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function alegeRelieful(page: Page): Promise<void> {
  await piese(page).first().click();
  await expect(page.getByTestId('prop-relief-contur')).toBeVisible();
}

test('conturul de la 2 mm e jumătatea stângă (32,10 × 32,00, în colțul reliefului mutat): o piesă nouă, aleasă; o anulare o scoate', async ({ page }) => {
  // Un import și calculul în worker: singură ~5–10 s, pe un runner încărcat mai mult decât limita de 30 s a testului.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await alegeRelieful(page);
  // Relieful mutat la (50, 40): conturul trece prin matricea elementului, deci ajunge acolo.
  for (const [camp, v] of [['pozitie-x', '50'], ['pozitie-y', '40']] as const) {
    const c = page.locator(`[data-camp="${camp}"]`);
    await c.fill(v);
    await c.press('Enter');
    await expect(c).toHaveValue(v);
  }
  const bloc = page.getByTestId('prop-relief-contur');
  await expect(page.getByTestId('relief-contur-nota')).toBeVisible();
  // „Până la” mai mic decât „De la”: greșeala, înaintea calculului, fără nicio piesă.
  await bloc.locator('[data-camp="relief-contur-jos"]').fill('4');
  await bloc.locator('[data-camp="relief-contur-sus"]').fill('3');
  await bloc.locator('[data-buton="relief-contur"]').click();
  await expect(page.getByTestId('relief-contur-stare')).toHaveAttribute('data-stare', 'scris');
  // Peste vârf: nicio celulă, refuzat din worker.
  await bloc.locator('[data-camp="relief-contur-jos"]').fill('6');
  await bloc.locator('[data-camp="relief-contur-sus"]').fill('');
  await bloc.locator('[data-buton="relief-contur"]').click();
  await expect(page.getByTestId('relief-contur-stare')).toHaveAttribute('data-stare', 'gol', { timeout: 30_000 });
  await expect(piese(page)).toHaveCount(1);
  // De la 2 mm (cu virgula zecimală), fără limită de sus.
  await bloc.locator('[data-camp="relief-contur-jos"]').fill('2,0');
  await bloc.locator('[data-buton="relief-contur"]').click();
  await expect(piese(page)).toHaveCount(2, { timeout: 30_000 });
  const nou = piese(page).nth(1);
  await expect(nou).toHaveAttribute('aria-pressed', 'true');
  await expect(nou).toContainText('32,10 × 32,00');
  await expect(nou).toContainText('X 50,00, Y 40,00');
  // Aleasă e piesa nouă, nu relieful (fără operații: proba unitară `conturRelief.piesa.test.ts`).
  await expect(page.locator('[data-testid="prop-relief"]')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(piese(page)).toHaveCount(1);
});
