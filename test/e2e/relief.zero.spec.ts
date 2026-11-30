import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { adauga, ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RetetaStrat } from '../../src/model/document.ts';
import { formaDinReteta } from '../../src/relief/reteta.ts';

/**
 * Zero și Zero Rest, în aplicația construită (ADR 0325 §2, felia 19.1↑d): relieful din imagine (160 × 80 mm, jumătatea stângă
 * la 5 mm) și cercul R15 din (70, 50), cu cupola de 6 mm din cerc (vârful 11 mm). Zero („pune la zero”) pe stratul cupolei, cu
 * același cerc: cupola devine 0 înăuntru, deci vârful compusului e al imaginii, 5 mm. Stratul își pierde rețeta (spus înainte):
 * e copt. Harta lui e cea pe care o dă și Node (cupola din rețetă, apoi Zero cu aceleași contururi). Anularea întoarce cupola,
 * cu rețeta.
 */

test.use({ locale: 'ro-RO' });

type Strat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string; readonly reteta?: RetetaStrat };
type Salvat = { piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; nx: number; ny: number; celula: number; straturi?: Strat[] } }> } }> };
const relief = (text: string): { readonly nx: number; readonly ny: number; readonly celula: number; readonly straturi: Strat[] } => {
  const d = JSON.parse(text) as Salvat;
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') return { ...c.forma, straturi: c.forma.straturi ?? [] };
  throw new Error('fără relief');
};
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function alegeReliefulSiCercul(page: Page): Promise<void> {
  await randuri(page).first().click();
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
  const pe = (await ecran(page, await vedere(page)))(85, 50);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
  await expect(randuri(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(2);
}

test('Zero pe cupolă: 0 înăuntru, vârful compusului al imaginii, stratul copt (harta din Node); anularea întoarce cupola', async ({ page }) => {
  await page.goto('/');
  await importaRelief(page, 160);
  await adauga(page, 'cerc');
  await alegeReliefulSiCercul(page);
  const forma = page.getByTestId('prop-relief-forma');
  await forma.locator('[data-camp="relief-forma-profil"]').selectOption('cupola');
  await forma.locator('[data-camp="relief-forma-inaltime"]').fill('6');
  await forma.locator('[data-camp="relief-forma-start"]').fill('0');
  await forma.locator('[data-camp="relief-forma-scara"]').fill('1');
  await forma.locator('[data-camp="relief-forma-limita"]').fill('');
  await forma.locator('[data-buton="relief-din-forma"]').click();
  await expect(page.getByTestId('relief-forma-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect.poll(async () => relief(await documentSalvat(page, 2)).straturi.length).toBe(2);
  const cupola = relief(await documentSalvat(page, 2)).straturi[1]!;
  if (!cupola.reteta) throw new Error('cupola fără rețetă');
  // Zero: stratul ales implicit e cel de sus (cupola), care își pierde rețeta.
  const zero = page.getByTestId('prop-relief-zero');
  await expect(zero.locator('[data-camp="relief-zero-strat"]')).toHaveValue(cupola.id);
  await expect(page.getByTestId('relief-zero-copt')).toContainText('„Cupolă” își pierde rețeta');
  await zero.locator('[data-camp="relief-zero-unde"]').selectOption('inauntru');
  await zero.locator('[data-camp="relief-zero-fel"]').selectOption('zero');
  await zero.locator('[data-buton="relief-zero"]').click();
  await expect(page.getByTestId('relief-zero-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect(page.getByTestId('relief-zero-copt')).toHaveCount(0);
  await expect.poll(async () => relief(await documentSalvat(page, 3)).straturi[1]?.dale).not.toBe(cupola.dale);
  const r = relief(await documentSalvat(page, 3)), copt = r.straturi[1]!;
  expect([copt.id, copt.nume, copt.mod, copt.vizibil, 'reteta' in copt]).toEqual([cupola.id, 'Cupolă', 'aduna', true, false]);
  // Același calcul în Node: cupola din rețetă, apoi Zero cu aceleași contururi.
  const f = formaDinReteta(cupola.reteta);
  const c = await reliefInBazin({ tip: 'din-forma', nx: r.nx, ny: r.ny, celula: r.celula, ...f });
  if (!c.ok || c.tip !== 'din-imagine') throw new Error(JSON.stringify(c));
  expect(c.amprenta).toBe(cupola.dale);
  const z = await reliefInBazin({
    tip: 'zero', nx: r.nx, ny: r.ny, celula: r.celula, celulaFoaie: f.celulaFoaie, contururi: f.contururi,
    strat: { mod: 'aduna', vizibil: true, harta: c.harta, octeti: c.octeti }, unde: 'inauntru', fel: 'zero',
  });
  if (!z.ok || z.tip !== 'din-imagine') throw new Error(JSON.stringify(z));
  expect(copt.dale, 'harta din browser = harta din Node').toBe(z.amprenta);
  // Doar relieful ales: vârful compusului e al imaginii; stratul copt n-are ✎.
  await randuri(page).first().click();
  const inaltimi = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect(inaltimi).toHaveText('de la 0.00 la 5.00 mm');
  await expect(page.getByTestId('prop-relief-straturi').locator('[data-buton="strat-reteta"]')).toHaveCount(0);
  // Anularea întoarce cupola, cu rețeta.
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(inaltimi).toHaveText('de la 0.00 la 11.00 mm');
  await expect(page.getByTestId('prop-relief-straturi').locator('[data-buton="strat-reteta"]')).toHaveCount(1);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
