import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { adauga, ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { RetetaStrat } from '../../src/model/document.ts';
import { cuParametri, formaDinReteta } from '../../src/relief/reteta.ts';

/**
 * Rețeta stratului din formă, în aplicația construită (ADR 0325 §1, răspunsul 1a, felia 19.1↑c): relieful din imagine
 * (160 × 80 mm, celula de 2,5 mm, jumătatea stângă la 5 mm) și cercul R15 din (70, 50), cu o cupolă de 6 mm (vârful 11 mm).
 * Stratul salvat ține rețeta: un contur (cercul, din două semicercuri), celula 2,5, cupola de 6. Redeschisă din ✎, cu înălțimea 3, stratul se reface (vârful
 * 8 mm), cu harta pe care o dă și Node din aceeași rețetă; anularea întoarce cupola de 6. Apoi harta stratului se șterge din
 * browser (ca un proiect adus de pe alt calculator): după reîncărcare, stratul se reface singur din rețetă, cu aceeași hartă.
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

/** Harta din baza reliefurilor a browserului: prezentă, sau ștearsă la cerere. */
const harta = (page: Page, amprenta: string, sterge: boolean): Promise<boolean> => page.evaluate(([a, s]) => new Promise<boolean>((ok, eroare) => {
  const r = indexedDB.open('cncvs2-relief', 1);
  r.onerror = () => { eroare(r.error); };
  r.onsuccess = () => {
    const tx = r.result.transaction('harti', 'readwrite'), st = tx.objectStore('harti');
    const g = st.count(a);
    g.onsuccess = () => { if (s) st.delete(a); };
    tx.oncomplete = () => { r.result.close(); ok(g.result > 0); };
  };
}), [amprenta, sterge] as const);

test('rețeta: redeschisă, refăcută cu altă înălțime (harta din Node), anulată; ștearsă din browser, refăcută singură', async ({ page }) => {
  await page.goto('/');
  await importaRelief(page, 160);
  await adauga(page, 'cerc');
  await randuri(page).first().click();
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
  const pe = (await ecran(page, await vedere(page)))(85, 50);
  await page.keyboard.down('Shift');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Shift');
  const sectiune = page.getByTestId('prop-relief-forma');
  await sectiune.locator('[data-camp="relief-forma-profil"]').selectOption('cupola');
  await sectiune.locator('[data-camp="relief-forma-inaltime"]').fill('6');
  await sectiune.locator('[data-camp="relief-forma-start"]').fill('0');
  await sectiune.locator('[data-camp="relief-forma-scara"]').fill('1');
  await sectiune.locator('[data-camp="relief-forma-limita"]').fill('');
  await sectiune.locator('[data-buton="relief-din-forma"]').click();
  await expect(page.getByTestId('relief-forma-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  // Rețeta, în documentul salvat.
  await expect.poll(async () => relief(await documentSalvat(page, 2)).straturi.length).toBe(2);
  const r0 = relief(await documentSalvat(page, 2)), cupola = r0.straturi[1]!;
  if (!cupola.reteta) throw new Error('stratul n-are rețetă');
  expect([cupola.reteta.tip, cupola.reteta.celula, cupola.reteta.contururi.length, cupola.reteta.contururi[0]?.varfuri.length]).toEqual(['forma', 2.5, 1, 2]);
  expect([cupola.reteta.profil, cupola.reteta.start, cupola.reteta.scara, 'limita' in cupola.reteta]).toEqual([{ fel: 'cupola', inaltime: 6 }, 0, 1, false]);
  // Doar relieful ales: ✎ pe rândul cupolei redeschide rețeta.
  await randuri(page).first().click();
  const z = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect(z).toHaveText('de la 0.00 la 11.00 mm');
  const rand = page.getByTestId('prop-relief-straturi').locator(`li[data-strat="${cupola.id}"]`);
  await expect(page.getByTestId('prop-relief-straturi').locator('[data-buton="strat-reteta"]')).toHaveCount(1);
  await rand.locator('[data-buton="strat-reteta"]').click();
  const ed = page.getByTestId('prop-reteta');
  await expect(ed.locator('[data-camp="strat-reteta-profil"]')).toHaveValue('cupola');
  await expect(ed.locator('[data-camp="strat-reteta-inaltime"]')).toHaveValue('6');
  await ed.locator('[data-camp="strat-reteta-inaltime"]').fill('3');
  await ed.locator('[data-buton="strat-reteta-aplica"]').click();
  await expect(page.getByTestId('strat-reteta-stare')).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect(z).toHaveText('de la 0.00 la 8.00 mm');
  await expect.poll(async () => relief(await documentSalvat(page, 3)).straturi[1]?.reteta?.profil).toEqual({ fel: 'cupola', inaltime: 3 });
  const r1 = relief(await documentSalvat(page, 3)), refacut = r1.straturi[1]!;
  expect([refacut.id, refacut.nume, refacut.mod, refacut.vizibil]).toEqual([cupola.id, 'Cupolă', 'aduna', true]);
  expect(refacut.reteta?.contururi).toEqual(cupola.reteta.contururi);
  // Aceeași hartă și în Node, din rețeta de dinainte cu înălțimea 3.
  const n = await reliefInBazin({
    tip: 'din-forma', nx: r1.nx, ny: r1.ny, celula: r1.celula,
    ...formaDinReteta(cuParametri(cupola.reteta, { profil: { fel: 'cupola', inaltime: 3 }, start: 0, scara: 1 })),
  });
  if (!n.ok || n.tip !== 'din-imagine') throw new Error(JSON.stringify(n));
  expect(refacut.dale, 'harta din browser = harta din Node').toBe(n.amprenta);
  // Anularea întoarce cupola de 6 (harta ei e încă în browser).
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(z).toHaveText('de la 0.00 la 11.00 mm');
  // Harta cupolei ștearsă din browser, apoi reîncărcarea: stratul se reface singur din rețetă, cu aceeași hartă.
  await expect.poll(async () => relief(await documentSalvat(page, 4)).straturi[1]?.dale).toBe(cupola.dale);
  expect(await harta(page, cupola.dale, true)).toBe(true);
  expect(await harta(page, cupola.dale, false)).toBe(false);
  await page.reload();
  await randuri(page).first().click();
  await expect(z).toHaveText('de la 0.00 la 11.00 mm', { timeout: 30_000 });
  await expect(page.getByTestId('prop-relief-lipsa')).toHaveCount(0);
  expect(await harta(page, cupola.dale, false), 'harta refăcută e în browser').toBe(true);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
