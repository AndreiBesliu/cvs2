/**
 * Construcțiile omului printre cele gata (ADR 0346 §4, felia 3.Yd), în vederea „Modelul” a atelierului Easy 3Draw:
 * - „Salvează ca șablon” (lângă „Salvează ca fișier”, oprit cât construcția n-are piese) pune construcția aleasă în
 *   „Construcții gata”, în grupul „Ale mele” al listei „Felul”, cu numele ei (al doilea cu același nume: „… 2”);
 * - aleasă, n-are câmpuri: textul spune câte piese are; „Fă construcția” o face ca pe cele gata, o construcție nouă cu
 *   numele următor și aceleași piese, prinse între ele;
 * - „Scoate din ale mele” (după „Sigur?”) o șterge, iar „Felul” se întoarce la prima construcție gata;
 * - șabloanele stau în stocarea atelierului, în cheia lor (`atelier.sabloane.v1`), în formatul fișierului din ADR 0344, și
 *   rămân după o reîncărcare;
 * - „Redenumește” (felia 3.Yd-2) deschide un câmp cu numele, scris la Enter sau la „Gata” (primul liber printre ale
 *   celorlalte; unul gol se refuză), închis la Escape; ↑ și ↓ mută șablonul ales cu un loc, oprite la capete; ordinea și
 *   numele rămân după o reîncărcare, iar „Fă construcția” ia numele nou;
 * - „Deschide un fișier… ca șablon” (felia 3.Cx-3, completarea lui ADR 0344) pune un fișier de construcție direct în „Ale
 *   mele”, ales, fără o construcție nouă: cu numele din fișier sau, fără el, cu numele fișierului; un fișier rău nu schimbă
 *   nimic, cu motivul lui, iar o piesă pe care acest Easy 3Draw n-o știe rămâne afară, spusă.
 * Pe pagina de sine stătătoare (din aceleași surse ca pachetul). Șasiul gata are 13 piese (ADR 0284, 3.Ci).
 */
import { test, expect, type Page } from '@playwright/test';
import { paginiPlanificator } from '../../scripts/construieste-trenulet.ts';
import { intraIn3D, threeDinPachet } from './ajutor-atelier.ts';

test.use({ locale: 'ro-RO' });

const PAGINA = 'http://easy3draw.test/';
const CHEIE_SABLOANE = 'atelier.sabloane.v1';
const BINE = 'Verificare: nicio piesă nu plutește și niciuna nu intră în alta. Toate piesele se țin între ele.';
type Sablon = { id: string; nume: string; fisier: string };

async function deschide(page: Page, reincarca = false): Promise<void> {
  if (!reincarca) {
    const { preview } = paginiPlanificator();
    await page.route(PAGINA, (r) => r.fulfill({ body: preview, contentType: 'text/html; charset=utf-8' }));
    await threeDinPachet(page);
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.goto(PAGINA);
  } else await page.reload();
  await intraIn3D(page);
  await page.locator('#at-vedere-mod [data-v="model"]').click();
}
const sabloane = (page: Page) => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? '{}') as { sabloane?: Sablon[] }).sabloane ?? [], CHEIE_SABLOANE);
/** Opțiunile grupului „Ale mele” din lista „Felul”. */
const aleMele = (page: Page) => page.locator('#at-cg-fel optgroup[data-ale-mele] option');

test('„Salvează ca șablon” pune construcția în „Ale mele”; „Fă construcția” o face din nou; „Scoate din ale mele” o șterge', async ({ page }) => {
  await deschide(page);
  await expect(page.locator('#at-c-sablon')).toHaveText('Salvează ca șablon');
  await expect(page.locator('#at-c-sablon')).toBeDisabled();
  // fără șabloane, lista „Felul” n-are grupul „Ale mele”
  await page.locator('#at-cg > summary').click();
  await expect(page.locator('#at-cg-fel optgroup[data-ale-mele]')).toHaveCount(0);
  // șasiul gata, cu numele schimbat
  await page.locator('#at-cg-fa').click();
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
  await page.locator('#at-c-nume').fill('Mașinuța mea');
  await page.locator('#at-c-nume').press('Enter');
  await expect(page.locator('#at-c-alege option:checked')).toHaveText('Mașinuța mea');
  await page.locator('#at-c-sablon').click();
  await expect(page.locator('#at-toast')).toHaveText('„Mașinuța mea” e la „Construcții gata”, în „Ale mele”.');
  await expect(page.locator('#at-cg-fel optgroup[data-ale-mele]')).toHaveAttribute('label', 'Ale mele');
  await expect(aleMele(page)).toHaveText(['Mașinuța mea']);
  let tinute = await sabloane(page);
  expect(tinute.map((s) => s.nume)).toEqual(['Mașinuța mea']);
  const f = JSON.parse(tinute[0]!.fisier) as { format: string; v: number; nume: string; piese: unknown[] };
  expect([f.format, f.v, f.nume, f.piese.length]).toEqual(['easy3draw-constructie', 1, 'Mașinuța mea', 13]);
  // al doilea, cu același nume: „Mașinuța mea 2”
  await page.locator('#at-c-sablon').click();
  await expect(aleMele(page)).toHaveText(['Mașinuța mea', 'Mașinuța mea 2']);

  // aleasă: fără câmpuri, cu piesele spuse; „Fă construcția” face o construcție nouă, cu aceleași piese, prinse între ele
  await page.locator('#at-cg-fel').selectOption({ label: 'Mașinuța mea' });
  await expect(page.locator('#at-cg-campuri [data-cg]')).toHaveCount(0);
  await expect(page.locator('#at-cg-text')).toHaveText('O construcție a ta, cu 13 piese: se face cum ai salvat-o, fără câmpuri.');
  await page.locator('#at-cg-fa').click();
  await expect(page.locator('#at-c-alege option:checked')).toHaveText('Mașinuța mea 2');
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
  await expect(page.locator('#at-m-verificare')).toHaveText(BINE);
  await expect(page.locator('#at-c-alege option')).toHaveText(['Construcția 1', 'Mașinuța mea', 'Mașinuța mea 2']);

  // după o reîncărcare, șabloanele sunt tot acolo
  await deschide(page, true);
  await page.locator('#at-cg > summary').click();
  await expect(aleMele(page)).toHaveText(['Mașinuța mea', 'Mașinuța mea 2']);

  // „Scoate din ale mele”, după „Sigur?”: pleacă, iar „Felul” se întoarce la prima construcție gata
  await page.locator('#at-cg-fel').selectOption({ label: 'Mașinuța mea 2' });
  await expect(page.locator('#at-cg-scoate')).toHaveText('Scoate din ale mele');
  await expect(page.locator('#at-cg-scoate-confirma')).toBeHidden();
  await page.locator('#at-cg-scoate').click();
  await expect(page.locator('#at-cg-scoate-confirma')).toBeVisible();
  await page.locator('#at-cg-scoate-da').click();
  await expect(aleMele(page)).toHaveText(['Mașinuța mea']);
  await expect(page.locator('#at-cg-fel')).toHaveValue('sasiu');
  await expect(page.locator('#at-cg-scoate')).toHaveCount(0);
  tinute = await sabloane(page);
  expect(tinute.map((s) => s.nume)).toEqual(['Mașinuța mea']);
  // construcțiile făcute din el rămân
  await expect(page.locator('#at-c-alege option')).toHaveText(['Construcția 1', 'Mașinuța mea', 'Mașinuța mea 2']);
});

test('un șablon pe care acest Easy 3Draw nu-l poate face spune de ce, fără să schimbe nimic', async ({ page }) => {
  await page.addInitScript((k) => {
    localStorage.setItem(k, JSON.stringify({ v: 1, sabloane: [{ id: 'v9', nume: 'Din viitor', fisier: '{"format":"easy3draw-constructie","v":9,"nume":"Din viitor","piese":[]}' }] }));
  }, CHEIE_SABLOANE);
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  await expect(aleMele(page)).toHaveText(['Din viitor']);
  await page.locator('#at-cg-fel').selectOption({ label: 'Din viitor' });
  await expect(page.locator('#at-cg-text')).toHaveText('Construcția e dintr-o versiune mai nouă a lui Easy 3Draw: actualizează extensia, apoi deschide-o din nou.');
  await expect(page.locator('#at-cg-fa')).toBeDisabled();
  await expect(page.locator('#at-c-alege option')).toHaveText(['Construcția 1']);
});

test('„Redenumește” și ↑ / ↓ schimbă numele și locul unui șablon din „Ale mele” (3.Yd-2)', async ({ page }) => {
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  await page.locator('#at-cg-fa').click();
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
  // trei șabloane, A, B și C, din aceeași construcție, redenumită între ele
  for (const n of ['A', 'B', 'C']) {
    await page.locator('#at-c-nume').fill(n);
    await page.locator('#at-c-nume').press('Enter');
    await expect(page.locator('#at-c-alege option:checked')).toHaveText(n);
    await page.locator('#at-c-sablon').click();
    await expect(page.locator('#at-toast')).toHaveText(`„${n}” e la „Construcții gata”, în „Ale mele”.`);
  }
  await expect(aleMele(page)).toHaveText(['A', 'B', 'C']);
  // o construcție gata n-are butoanele șablonului
  await expect(page.locator('#at-cg-redenumeste, #at-cg-sus, #at-cg-jos')).toHaveCount(0);

  // ↑ și ↓: un loc; șablonul rămâne ales, iar butonul de la capăt se oprește
  await page.locator('#at-cg-fel').selectOption({ label: 'B' });
  const idB = await page.locator('#at-cg-fel').inputValue();
  await expect(page.locator('#at-cg-sus')).toHaveAttribute('aria-label', 'Mută mai sus în „Ale mele”');
  await expect(page.locator('#at-cg-jos')).toHaveAttribute('aria-label', 'Mută mai jos în „Ale mele”');
  await page.locator('#at-cg-sus').click();
  await expect(aleMele(page)).toHaveText(['B', 'A', 'C']);
  await expect(page.locator('#at-cg-fel')).toHaveValue(idB);
  await expect(page.locator('#at-cg-sus')).toBeDisabled();
  // primul: focusul trece pe ↓
  await expect(page.locator('#at-cg-jos')).toBeFocused();
  await page.locator('#at-cg-jos').click();
  await expect(page.locator('#at-cg-jos')).toBeFocused();
  await page.locator('#at-cg-jos').click();
  await expect(aleMele(page)).toHaveText(['A', 'C', 'B']);
  await expect(page.locator('#at-cg-jos')).toBeDisabled();
  await expect(page.locator('#at-cg-sus')).toBeFocused();
  expect((await sabloane(page)).map((x) => x.nume)).toEqual(['A', 'C', 'B']);

  // „Redenumește”: câmpul, cu numele de acum; numele altuia dă următorul liber; locul rămâne
  await expect(page.locator('#at-cg-nume-rand')).toBeHidden();
  await page.locator('#at-cg-redenumeste').click();
  await expect(page.locator('#at-cg-nume-rand')).toBeVisible();
  await expect(page.locator('#at-cg-nume')).toBeFocused();
  await expect(page.locator('#at-cg-nume')).toHaveValue('B');
  // numele de acum e selectat: scrisul îl înlocuiește
  expect(await page.locator('#at-cg-nume').evaluate((e: HTMLInputElement) => [e.selectionStart, e.selectionEnd])).toEqual([0, 1]);
  // Escape închide câmpul fără să schimbe nimic
  await page.locator('#at-cg-nume').fill('Nimic');
  await page.locator('#at-cg-nume').press('Escape');
  await expect(page.locator('#at-cg-nume-rand')).toBeHidden();
  await expect(page.locator('#at-cg-redenumeste')).toBeFocused();
  await expect(aleMele(page)).toHaveText(['A', 'C', 'B']);
  // gol: refuzat, câmpul rămâne
  await page.locator('#at-cg-redenumeste').click();
  await page.locator('#at-cg-nume').fill('   ');
  await page.locator('#at-cg-nume').press('Enter');
  await expect(page.locator('#at-toast')).toHaveText('Un șablon are nevoie de un nume.');
  await expect(page.locator('#at-cg-nume-rand')).toBeVisible();
  await expect(aleMele(page)).toHaveText(['A', 'C', 'B']);
  await page.locator('#at-cg-nume').fill('a');
  await page.locator('#at-cg-nume-da').click();
  await expect(page.locator('#at-toast')).toHaveText('„B” se numește acum „a 2”.');
  await expect(aleMele(page)).toHaveText(['A', 'C', 'a 2']);
  await expect(page.locator('#at-cg-fel')).toHaveValue(idB);
  await expect(page.locator('#at-cg-nume-rand')).toBeHidden();
  await expect(page.locator('#at-cg-redenumeste')).toBeFocused();
  const tinute = await sabloane(page);
  expect(tinute.map((x) => x.nume)).toEqual(['A', 'C', 'a 2']);
  // fișierul nu se schimbă: își păstrează numele cu care a fost salvat
  expect((JSON.parse(tinute[2]!.fisier) as { nume: string }).nume).toBe('B');

  // după o reîncărcare, ordinea și numele sunt tot acolo; „Fă construcția” ia numele nou
  await deschide(page, true);
  await page.locator('#at-cg > summary').click();
  await expect(aleMele(page)).toHaveText(['A', 'C', 'a 2']);
  await page.locator('#at-cg-fel').selectOption({ label: 'a 2' });
  await page.locator('#at-cg-fa').click();
  await expect(page.locator('#at-c-alege option:checked')).toHaveText('a 2');
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
});

test('„Deschide un fișier… ca șablon” pune fișierul direct în „Ale mele”, fără o construcție nouă (3.Cx-3)', async ({ page }) => {
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  await expect(page.locator('#at-cg-deschide')).toHaveText('Deschide un fișier… ca șablon');
  // un fișier de construcție (ADR 0344), din piesele șasiului gata
  await page.locator('#at-cg-fa').click();
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
  const tinut = await page.evaluate(() => JSON.parse(localStorage.getItem('atelier.caramizi.v1') ?? '{}') as { constructii?: { model: unknown[] }[] });
  const model = tinut.constructii![1]!.model;
  const fisier = (nume: string, piese: unknown[]) => JSON.stringify({ format: 'easy3draw-constructie', v: 1, nume, piese });
  const da = (nume: string, text: string) => page.locator('#at-cg-fisier').setInputFiles({ name: nume, mimeType: 'application/json', buffer: Buffer.from(text, 'utf8') });
  const constructii = await page.locator('#at-c-alege option').allTextContents();

  // primul, prin butonul însuși: deschide fereastra de alegere a câmpului lui
  const [alege] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#at-cg-deschide').click()]);
  expect(await (await alege.element()).getAttribute('id')).toBe('at-cg-fisier');
  await alege.setFiles({ name: 'oricum.json', mimeType: 'application/json', buffer: Buffer.from(fisier('Mașinuța din fișier', model), 'utf8') });
  await expect(page.locator('#at-toast')).toHaveText('„Mașinuța din fișier” e la „Construcții gata”, în „Ale mele”.');
  await expect(aleMele(page)).toHaveText(['Mașinuța din fișier']);
  // e aleasă, cu piesele spuse; construcțiile rămân cum erau
  await expect(page.locator('#at-cg-fel option:checked')).toHaveText('Mașinuța din fișier');
  await expect(page.locator('#at-cg-text')).toHaveText('O construcție a ta, cu 13 piese: se face cum ai salvat-o, fără câmpuri.');
  await expect(page.locator('#at-c-alege option')).toHaveText(constructii);
  expect((await sabloane(page)).map((x) => x.nume)).toEqual(['Mașinuța din fișier']);

  // fără nume în fișier: numele fișierului, fără „.json”
  await da('turnul meu.json', fisier('', model));
  await expect(page.locator('#at-toast')).toHaveText('„turnul meu” e la „Construcții gata”, în „Ale mele”.');
  await expect(aleMele(page)).toHaveText(['Mașinuța din fișier', 'turnul meu']);

  // un fișier rău nu schimbă nimic, cu motivul lui
  await da('rupt.json', '{"format":"easy3draw-constructie"');
  await expect(page.locator('#at-toast')).toHaveText('Fișierul e stricat: textul lui nu e un JSON întreg (poate s-a tăiat la copiere).');
  await da('plan.json', '{"versiune":3,"circuit":[]}');
  await expect(page.locator('#at-toast')).toHaveText('Fișierul nu e o construcție Easy 3Draw.');
  await expect(aleMele(page)).toHaveText(['Mașinuța din fișier', 'turnul meu']);

  // o piesă pe care acest Easy 3Draw n-o știe rămâne afară, spusă
  const strain = { id: 'n1', def: { tip: 'nava-spatiala' }, x: 0, y: 0, z: 0, rot: 0, culoare: '#000000' };
  await da('cu.json', fisier('Cu o piesă străină', [...model, strain]));
  await expect(page.locator('#at-toast')).toHaveText('„Cu o piesă străină” e la „Construcții gata”, în „Ale mele”. O piesă din fișier nu se poate face aici și a rămas afară.');
  await expect(page.locator('#at-cg-text')).toHaveText('O construcție a ta, cu 13 piese: se face cum ai salvat-o, fără câmpuri.');

  // „Fă construcția” pe cel deschis din fișier: o construcție nouă, cu numele lui și piesele prinse între ele
  await page.locator('#at-cg-fel').selectOption({ label: 'Mașinuța din fișier' });
  await page.locator('#at-cg-fa').click();
  await expect(page.locator('#at-c-alege option:checked')).toHaveText('Mașinuța din fișier');
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
  await expect(page.locator('#at-m-verificare')).toHaveText(BINE);

  // cu „Ale mele” plin (24), fișierul se refuză, cu motivul listei
  await page.evaluate(([k, f]) => {
    localStorage.setItem(k, JSON.stringify({ v: 1, sabloane: Array.from({ length: 24 }, (_, i) => ({ id: `t${i}`, nume: `Șablonul ${i + 1}`, fisier: f })) }));
  }, [CHEIE_SABLOANE, fisier('Plin', model)] as const);
  await deschide(page, true);
  await page.locator('#at-cg > summary').click();
  await expect(aleMele(page)).toHaveCount(24);
  await da('oricum.json', fisier('Încă unul', model));
  await expect(page.locator('#at-toast')).toHaveText('Ai deja 24 de construcții în „Ale mele”: scoate una ca să pui alta.');
  await expect(aleMele(page)).toHaveCount(24);
});
