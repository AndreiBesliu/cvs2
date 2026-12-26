import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { adauga, ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { conturElement, esteContur } from '../../src/model/forme.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';

/**
 * Stratul din formă, în aplicația construită (ADR 0325 §1, felia 19.1↑b): relieful din imagine (160 × 80 mm, celula de 2,5 mm,
 * jumătatea stângă la 5 mm, cea dreaptă la 0) și cercul R15 din (70, 50), aleși împreună (cercul cu Shift + clic). „Fă stratul”,
 * cu o cupolă de 6 mm, pune un strat nou, vizibil, „adună”, numit „Cupolă”: centrul cercului e în jumătatea de 5 mm, deci vârful
 * compusului e 5 + 6 = 11 mm. Harta stratului (amprenta lui) e aceeași cu a aceluiași calcul în Node, din documentul salvat:
 * aceeași hartă în browser și în Node (ADR 0310 §3). Un pas de anulare scoate stratul.
 */

test.use({ locale: 'ro-RO' });

type Strat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string };
type Salvat = { piese: Array<{ radacina: { tip: string; copii?: Array<{ forma: { tip: string; straturi?: Strat[] } }> } }> };
const straturi = (text: string): Strat[] => {
  const d = JSON.parse(text) as Salvat;
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') return c.forma.straturi ?? [];
  return [];
};

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

test('relieful și cercul, aleși: cupola din cerc e un strat vizibil, „adună”, cu harta din Node; anularea îl scoate', async ({ page }) => {
  await page.goto('/');
  await importaRelief(page, 160);
  // Doar relieful ales: secțiunea spune cum se face un strat din formă.
  await expect(page.getByTestId('relief-forma-alege')).toBeVisible();
  await expect(page.getByTestId('prop-relief-forma')).toHaveCount(0);
  // Celula fracționară, cu virgula limbii (felia 28.1↑v-4; în română, „2.5 mm” ar sta lângă mm-urile cu virgulă ale panoului).
  await expect(page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Celula' }).locator('dd')).toHaveText('2,5 mm');
  await adauga(page, 'cerc');
  await randuri(page).first().click();
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
  const pe = (await ecran(page, await vedere(page)))(85, 50);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
  await expect(randuri(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(2);
  const sectiune = page.getByTestId('prop-relief-forma');
  await expect(sectiune).toBeVisible();
  await expect(page.getByTestId('relief-forma-alese')).toHaveText('Regiunea: 1 contur închis (par-impar).');
  await sectiune.locator('[data-camp="relief-forma-profil"]').selectOption('cupola');
  await sectiune.locator('[data-camp="relief-forma-inaltime"]').fill('6');
  await sectiune.locator('[data-camp="relief-forma-start"]').fill('0');
  await sectiune.locator('[data-camp="relief-forma-scara"]').fill('1');
  await sectiune.locator('[data-camp="relief-forma-limita"]').fill('');
  await expect(sectiune.locator('[data-camp="relief-forma-mod"]')).toHaveValue('aduna');
  // Un câmp greșit se spune înaintea calculului.
  await sectiune.locator('[data-camp="relief-forma-scara"]').fill('0');
  await sectiune.locator('[data-buton="relief-din-forma"]').click();
  await expect(page.getByTestId('relief-forma-stare')).toHaveAttribute('data-stare', 'camp');
  await expect(page.getByTestId('relief-forma-stare')).toHaveText('„Scara” trebuie să fie mai mare decât 0.');
  await sectiune.locator('[data-camp="relief-forma-scara"]').fill('1');
  await sectiune.locator('[data-buton="relief-din-forma"]').click();
  await expect(page.getByTestId('relief-forma-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect(page.getByTestId('relief-forma-stare')).toContainText('Stratul „Cupolă” e gata');
  // În documentul salvat: stratul imaginii, apoi cel nou, vizibil, „adună”.
  await expect.poll(async () => straturi(await documentSalvat(page, 2)).map((s) => [s.nume ?? null, s.mod, s.vizibil]))
    .toEqual([['jumatati.png', 'aduna', true], ['Cupolă', 'aduna', true]]);
  const text = await documentSalvat(page, 2), sus = straturi(text)[1]!;
  // Același calcul în Node, din documentul salvat: aceeași hartă (amprenta stratului).
  const r = incarca(JSON.parse(text));
  if (!r.ok) throw new Error(r.motiv);
  const lume = elementeFoaie(r.doc, 0), rel = lume.find((e) => e.forma.tip === 'relief');
  if (!rel || rel.forma.tip !== 'relief') throw new Error('fără relief');
  const g = contururiPeGrila(lume.filter(esteContur).map(conturElement), rel.matrice);
  if (!g.ok) throw new Error(g.motiv);
  const f = rel.forma;
  const n = await reliefInBazin({
    tip: 'din-forma', nx: f.nx, ny: f.ny, celula: f.celula, celulaFoaie: f.celula * g.scara, contururi: g.contururi,
    parametri: { profil: { fel: 'cupola', inaltime: 6 }, start: 0, scara: 1 },
  });
  if (!n.ok || n.tip !== 'din-imagine') throw new Error(JSON.stringify(n));
  expect(sus.dale, 'harta din browser = harta din Node').toBe(n.amprenta);
  // Doar relieful ales: vârful compusului e 5 + 6.
  await randuri(page).first().click();
  const z = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect(z).toHaveText('de la 0,00 la 11,00 mm');
  await expect(page.getByTestId('prop-relief-straturi').locator('li')).toHaveCount(2);
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(page.getByTestId('prop-relief-straturi').locator('li')).toHaveCount(1);
  await expect(z).toHaveText('de la 0,00 la 5,00 mm');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
