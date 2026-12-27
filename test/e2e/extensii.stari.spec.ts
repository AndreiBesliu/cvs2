import { test, expect, type Locator, type Page } from '@playwright/test';
import { impacheteaza, scrieZip } from '../../scripts/impacheteaza-extensie.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import { biblioteca, bibliotecaDeProba, deschideMeniul, inchideBiblioteca, pachetVechi, pagina, paginaDinCatalog } from './ajutor-biblioteca.ts';

/**
 * Stările de lângă drumul bun al extensiilor (ADR 0232 §A, felia 3.Xi-1), în Edge:
 * - o extensie care aruncă la pornire are starea ei („… n-a pornit”), cu trei ieșiri și detaliile pliate; „Încearcă din nou”
 *   o repornește, „Vezi în bibliotecă” îi deschide pagina, „Închide” o închide; o pornire care trece de 10 s arată aceleași
 *   ieșiri, fără s-o oprească;
 * - o versiune nouă peste extensia deschisă o redeschide: din meniu („Actualizează”), din pagina bibliotecii și dintr-un
 *   fișier; cu lucru nesalvat, întrebarea vine înaintea instalării, iar „Rămân” o oprește; cât vine pachetul, fila extensiei
 *   spune „se actualizează…”;
 * - extensia deschisă se ține minte la reîncărcarea paginii; una închisă sau una care n-a pornit, nu; un link al bibliotecii
 *   are întâietate;
 * - un fișier care nu e pachet are fereastra refuzului, cu numele lui, motivul pe înțeles și „Alege alt fișier…”; un pachet
 *   din bibliotecă a cărui descărcare a căzut, „Încearcă din nou”;
 * - la „Închizi …?”, „Rămân” e primul și are focusul, iar „Închide oricum” e roșu.
 *
 * Extensiile de probă sunt în `test/fixtures/extensii/` (`cade`, `sovaie`, `incet`) și `extensii/salut`.
 */
test.use({ locale: 'ro-RO' });

const SALUT = impacheteaza('extensii/salut').octeti;
const pachet = (dosar: string): Buffer => Buffer.from(impacheteaza(`test/fixtures/extensii/${dosar}`).octeti);

/** Pachetul „Salut”, cu altă versiune în manifest (și, la cerere, cu alte permisiuni). */
async function salut(versiune: string, permisiuni?: readonly string[]): Promise<Buffer> {
  const z = await citesteZip(SALUT, { fisiere: 16, octetiFisier: 1 << 20, octetiTotal: 1 << 22 });
  if (!z.ok) throw new Error('pachetul de probă nu se citește');
  return Buffer.from(scrieZip(z.intrari.map((i) => {
    if (i.nume !== 'extensie.json') return i;
    const m = { ...JSON.parse(new TextDecoder().decode(i.octeti)) as Record<string, unknown>, versiune, ...(permisiuni ? { permisiuni } : {}) };
    return { nume: i.nume, octeti: new TextEncoder().encode(JSON.stringify(m)) };
  })));
}

const cadru = (page: Page) => page.frameLocator('iframe.cadru-extensie');
const spatiu = (page: Page): Locator => page.getByTestId('spatiu-extensie');
const stare = (page: Page): Locator => page.getByTestId('stare-pornire');
const fila = (page: Page): Locator => page.getByTestId('fila-extensie');
const intrebare = (page: Page): Locator => page.getByTestId('extensii-inchidere');
const confirmare = (page: Page): Locator => page.getByTestId('extensii-instalare');

async function alegeFisier(page: Page, nume: string, octeti: Buffer): Promise<void> {
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: nume, mimeType: 'application/zip', buffer: octeti });
  await expect(confirmare(page)).toBeVisible();
}
async function instaleaza(page: Page, nume: string, octeti: Buffer): Promise<void> {
  await alegeFisier(page, nume, octeti);
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(confirmare(page)).toHaveCount(0);
}
async function deschide(page: Page, id: string): Promise<void> {
  await (await deschideMeniul(page)).locator(`[data-extensii="deschide"][data-id="${id}"]`).click();
  await expect(fila(page)).toBeVisible();
}
/** Rândurile meniului (numele lipit de versiune), cu meniul închis la loc. */
async function instalate(page: Page): Promise<string[]> {
  const m = await deschideMeniul(page);
  const randuri = await m.locator('[data-extensii="deschide"]').allTextContents();
  await page.keyboard.press('Escape');
  await expect(m).toHaveCount(0);
  return randuri;
}
const IESIRI = ['Încearcă din nou', 'Vezi în bibliotecă', 'Închide'];

test('o extensie care aruncă la pornire: starea ei, cu trei ieșiri și detaliile pliate; „Închide” o închide', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await instaleaza(page, 'cade-0.3.0.zip', pachet('cade'));
  await deschide(page, 'cade');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'esuat');
  const s = stare(page);
  await expect(s).toBeVisible();
  await expect(s).toHaveAttribute('data-fel', 'esuat');
  await expect(s.locator('h2')).toHaveText('„Cade la pornire” n-a pornit');
  await expect(s.getByTestId('stare-text')).toHaveText('S-a oprit la pornire. Desenul și proiectele tale nu sunt atinse.');
  await expect(s.locator('.butoane button')).toHaveText(IESIRI);
  await expect(s.locator('[data-extensii="porneste-din-nou"]')).toHaveText('Încearcă din nou');
  await expect(s.locator('[data-extensii="vezi-in-biblioteca"]')).toHaveText('Vezi în bibliotecă');
  await expect(s.locator('[data-extensii="inchide-extensia"]')).toHaveText('Închide');
  // Eroarea brută nu mai stă pe pagină: e sub „Detalii”, pliată, cu versiunea și de unde a venit pachetul.
  await expect(spatiu(page)).not.toContainText('Extensia n-a pornit:');
  const detalii = s.locator('details');
  await expect(detalii).not.toHaveAttribute('open', '');
  await expect(s.getByTestId('stare-mesaj')).toBeHidden();
  await detalii.locator('summary').click();
  await expect(s.getByTestId('stare-mesaj')).toHaveText('pornirea cade anume');
  await expect(s.getByTestId('stare-pachet')).toHaveText('Versiunea 0.3.0, din fișierul cade-0.3.0.zip');
  await expect(s.locator('[data-extensii="copiaza-detalii"]')).toHaveText('Copiază');
  // „Copiază” pune în clipboard numele, pachetul și eroarea, de trimis autorului.
  await s.locator('[data-extensii="copiaza-detalii"]').click();
  await expect(s.locator('[data-extensii="copiaza-detalii"]')).toHaveText('Copiat');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Cade la pornire\nVersiunea 0.3.0, din fișierul cade-0.3.0.zip\npornirea cade anume');
  // Starea stă la mijlocul ferestrei extensiei, peste cadru, și încape în ea.
  const cutii = await page.evaluate(() => {
    const a = document.querySelector('[data-testid="stare-pornire"]')?.getBoundingClientRect();
    const b = document.querySelector('[data-testid="spatiu-extensie"]')?.getBoundingClientRect();
    if (!a || !b) return null;
    return {
      inauntru: a.top >= b.top && a.bottom <= b.bottom && a.left >= b.left && a.right <= b.right,
      laMijloc: Math.abs((a.left + a.right) / 2 - (b.left + b.right) / 2) <= 2 && Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) <= 2,
    };
  });
  expect(cutii).toEqual({ inauntru: true, laMijloc: true });

  await s.locator('[data-extensii="inchide-extensia"]').click();
  await expect(fila(page)).toHaveCount(0);
  await expect(spatiu(page)).toHaveCount(0);
});

test('„Vezi în bibliotecă” deschide pagina extensiei, la Instalate; „Încearcă din nou” o pornește a doua oară', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'sovaie-1.2.0.zip', pachet('sovaie'));
  await deschide(page, 'sovaie');
  await expect(stare(page).locator('h2')).toHaveText('„Șovăie” n-a pornit');

  await stare(page).locator('[data-extensii="vezi-in-biblioteca"]').click();
  await expect(biblioteca(page)).toBeVisible();
  await expect(biblioteca(page).locator('[data-extensii="fila-instalate"]')).toHaveAttribute('aria-selected', 'true');
  await expect(pagina(page)).toHaveAttribute('data-id', 'sovaie');
  await page.keyboard.press('Escape');
  await expect(biblioteca(page)).toHaveCount(0);
  // Extensia a rămas cum era: căzută, cu ieșirile ei.
  await expect(stare(page)).toBeVisible();

  await stare(page).locator('[data-extensii="porneste-din-nou"]').click();
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await expect(cadru(page).locator('[data-sovaie="pornit"]')).toHaveText('Pornirea 2');
  await expect(stare(page)).toHaveCount(0);
});

test('o pornire care trece de 10 secunde: „pornește greu”, cu aceleași ieșiri, fără s-o oprească', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await instaleaza(page, 'incet-1.0.0.zip', pachet('incet'));
  await deschide(page, 'incet');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'porneste');
  await expect(spatiu(page)).toContainText('Pornesc extensia…');
  // Până la 10 s, doar „Pornesc extensia…”.
  await page.waitForTimeout(2000);
  await expect(stare(page)).toHaveCount(0);

  const s = stare(page);
  await expect(s).toBeVisible({ timeout: 15_000 });
  await expect(s).toHaveAttribute('data-fel', 'greu');
  await expect(s.locator('h2')).toHaveText('„Pornește încet” pornește greu…');
  await expect(s.getByTestId('stare-text')).toHaveText('Încă nu a pornit. Poți aștepta, o poți porni din nou sau o poți închide.');
  await expect(s.locator('.butoane button')).toHaveText(IESIRI);
  await expect(s.locator('details')).toHaveCount(0);
  // Pornirea nu e oprită: cadrul e tot acolo, în aceeași stare.
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(1);
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'porneste');

  await s.locator('[data-extensii="inchide-extensia"]').click();
  await expect(fila(page)).toHaveCount(0);
});

test('„Actualizează” din meniu, cu extensia deschisă: se redeschide singură, la versiunea nouă', async ({ page }) => {
  test.slow();
  await page.goto('/');
  await instaleaza(page, 'trenulet-18.0.0.zip', await pachetVechi('18.0.0'));
  await deschide(page, 'trenulet');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit', { timeout: 20_000 });
  await page.evaluate(() => { (window as unknown as { cadruVechi: Element | null }).cadruVechi = document.querySelector('iframe.cadru-extensie'); });

  const m = await deschideMeniul(page);
  await m.locator('[data-extensii="biblioteca-actualizeaza"]').click();
  await expect(m.locator('[data-extensii="deschide"][data-id="trenulet"] small')).toHaveText(/ · actualizată$/, { timeout: 20_000 });
  // Extensia e tot deschisă, în fereastra ei, cu un cadru nou (codul versiunii noi), pornit.
  await expect(fila(page)).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const c = document.querySelector('iframe.cadru-extensie');
    return c !== null && c !== (window as unknown as { cadruVechi: Element | null }).cadruVechi;
  }), { timeout: 20_000 }).toBe(true);
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit', { timeout: 20_000 });
  await expect(page.locator('[data-extensii="fila"]')).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
});

test('o versiune nouă peste extensia deschisă, cu lucru nesalvat: întrebarea vine înaintea instalării; „Rămân” nu instalează nimic', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await cadru(page).locator('[data-salut="modifica"]').click();
  await expect(cadru(page).locator('[data-salut="lucru"]')).toHaveText('Lucrul: nesalvat');

  // „Rămân”: confirmarea se închide, nimic nu s-a instalat, extensia e cum era.
  await alegeFisier(page, 'salut-1.0.1.zip', await salut('1.0.1'));
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(intrebare(page)).toBeVisible();
  await expect(intrebare(page)).toContainText('Închizi „Salut”?');
  await page.locator('[data-extensii="inchidere-ramai"]').click();
  await expect(intrebare(page)).toHaveCount(0);
  await expect(confirmare(page)).toHaveCount(0);
  expect(await instalate(page)).toEqual(['Salut1.0.0 · deschisă']);
  await expect(cadru(page).locator('[data-salut="lucru"]')).toHaveText('Lucrul: nesalvat');
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 1');

  // „Închide oricum”: abia acum se instalează, iar extensia se redeschide la versiunea nouă, fără altă întrebare.
  await alegeFisier(page, 'salut-1.0.1.zip', await salut('1.0.1'));
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(intrebare(page)).toBeVisible();
  await page.locator('[data-extensii="inchidere-inchide"]').click();
  await expect(intrebare(page)).toHaveCount(0);
  await expect(confirmare(page)).toHaveCount(0);
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 2');
  await expect(cadru(page).locator('[data-salut="lucru"]')).toHaveText('Lucrul: salvat');
  await expect(intrebare(page)).toHaveCount(0);
  await expect(fila(page)).toBeVisible();
  expect(await instalate(page)).toEqual(['Salut1.0.1 · deschisă']);
});

test('o versiune nouă peste extensia deschisă, fără lucru nesalvat: se instalează și se redeschide, fără întrebare', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 1');
  await instaleaza(page, 'salut-1.0.1.zip', await salut('1.0.1'));
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 2');
  await expect(intrebare(page)).toHaveCount(0);
  await expect(fila(page)).toBeVisible();
  expect(await instalate(page)).toEqual(['Salut1.0.1 · deschisă']);
});

test('o versiune nouă instalată din fereastra Mașina, peste extensia deschisă în spate: extensia se redeschide, fereastra rămâne Mașina (felia 3.Bu-11)', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 1');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await instaleaza(page, 'salut-1.0.1.zip', await salut('1.0.1'));
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 2');
  await page.waitForTimeout(300);
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  expect(await instalate(page)).toEqual(['Salut1.0.1 · deschisă']);
});

test('„Actualizează” din meniu, cu lucru nesalvat: întrebarea vine întâi, iar „Rămân” nu instalează; cât vine pachetul, fila spune „se actualizează…”', async ({ page }) => {
  const descarcarea = await bibliotecaDeProba(page, { id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare'], octeti: await salut('1.0.1') });
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await cadru(page).locator('[data-salut="modifica"]').click();

  let m = await deschideMeniul(page);
  const rand = m.locator('[data-extensii="deschide"][data-id="salut"] small');
  await expect(rand).toHaveText('1.0.0 → 1.0.1');
  await m.locator('[data-extensii="biblioteca-actualizeaza"]').click();
  await expect(intrebare(page)).toBeVisible();
  await page.locator('[data-extensii="inchidere-ramai"]').click();
  await expect(intrebare(page)).toHaveCount(0);
  // Nimic instalat: rândul oferă tot actualizarea, iar extensia e cum era.
  m = await deschideMeniul(page);
  await expect(rand).toHaveText('1.0.0 → 1.0.1');
  await expect(m.locator('[data-extensii="biblioteca-actualizeaza"]')).toBeVisible();
  // După „Rămân”, focusul e în meniul din care a pornit actualizarea: Escape îl închide.
  await page.keyboard.press('Escape');
  await expect(m).toHaveCount(0);
  await expect(cadru(page).locator('[data-salut="lucru"]')).toHaveText('Lucrul: nesalvat');
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 1');

  // Cu salvarea făcută la cerere, fără întrebare: cât vine pachetul, fila extensiei o spune; apoi extensia se redeschide.
  await cadru(page).locator('[data-salut="la-inchidere"]').click();
  let lasa = (): void => {};
  descarcarea(new Promise<void>((gata) => { lasa = gata; }));
  m = await deschideMeniul(page);
  await m.locator('[data-extensii="biblioteca-actualizeaza"]').click();
  await expect(page.getByTestId('fila-actualizare')).toHaveText('se actualizează…');
  await expect(intrebare(page)).toHaveCount(0);
  lasa();
  await expect(rand).toHaveText('1.0.1 · actualizată');
  await expect(page.getByTestId('fila-actualizare')).toHaveCount(0);
  // Butonul „Actualizează” a plecat din rând: focusul a rămas în meniu, deci Escape îl închide.
  await expect(m.locator('[data-extensii="deschide"][data-id="salut"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(m).toHaveCount(0);
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 2');
  await expect(intrebare(page)).toHaveCount(0);
  // Până la următoarea încărcare a paginii, rândul din meniu spune ce s-a întâmplat.
  expect(await instalate(page)).toEqual(['Salut1.0.1 · actualizată']);
});

test('„Actualizează la …” din pagina bibliotecii, cu extensia deschisă: cu lucru nesalvat întreabă întâi; altfel o redeschide la versiunea nouă', async ({ page }) => {
  await bibliotecaDeProba(page, { id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare'], octeti: await salut('1.0.1') });
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await cadru(page).locator('[data-salut="modifica"]').click();

  const p = await paginaDinCatalog(page, 'salut');
  await expect(p).toHaveAttribute('data-stare', 'actualizeaza');
  await p.locator('[data-extensii="pagina-actualizeaza"]').click();
  // Întrebarea stă peste bibliotecă, iar biblioteca de sub ea e inertă.
  await expect(intrebare(page)).toBeVisible();
  await expect(biblioteca(page)).toHaveAttribute('inert', '');
  await page.locator('[data-extensii="inchidere-ramai"]').click();
  await expect(intrebare(page)).toHaveCount(0);
  await expect(p).toHaveAttribute('data-stare', 'actualizeaza');
  await expect(p.locator('[data-extensii="pagina-actualizeaza"]')).toBeEnabled();

  await p.locator('[data-extensii="pagina-actualizeaza"]').click();
  await page.locator('[data-extensii="inchidere-inchide"]').click();
  await expect(p).toHaveAttribute('data-stare', 'instalata');
  await expect(intrebare(page)).toHaveCount(0);
  await inchideBiblioteca(page);
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 2');
  await expect(cadru(page).locator('[data-salut="lucru"]')).toHaveText('Lucrul: salvat');
  expect(await instalate(page)).toEqual(['Salut1.0.1 · deschisă']);
});

test('o versiune care cere ceva în plus, peste extensia deschisă cu lucru nesalvat: după confirmare, întrebarea; „Rămân” nu instalează nimic', async ({ page }) => {
  await bibliotecaDeProba(page, {
    id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare', 'cont'], octeti: await salut('1.0.1', ['stocare', 'cont']),
  });
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await cadru(page).locator('[data-salut="modifica"]').click();

  await (await deschideMeniul(page)).locator('[data-extensii="biblioteca-actualizeaza"]').click();
  await confirmare(page).locator('[data-extensii="actualizeaza"]').click();
  await expect(intrebare(page)).toBeVisible();
  await page.locator('[data-extensii="inchidere-ramai"]').click();
  await expect(intrebare(page)).toHaveCount(0);
  await expect(confirmare(page)).toHaveCount(0);
  expect(await instalate(page)).toEqual(['Salut1.0.0 → 1.0.1']);
  await expect(cadru(page).locator('[data-salut="lucru"]')).toHaveText('Lucrul: nesalvat');
});

test('un pachet din bibliotecă a cărui descărcare a căzut: fereastra refuzului, cu „Încearcă din nou”', async ({ page }) => {
  const descarcarea = await bibliotecaDeProba(page, {
    id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare', 'cont'], octeti: await salut('1.0.1', ['stocare', 'cont']),
  });
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  // Versiunea nouă cere ceva în plus: confirmarea; descărcarea cade.
  descarcarea('cade');
  await (await deschideMeniul(page)).locator('[data-extensii="biblioteca-actualizeaza"]').click();
  const f = confirmare(page);
  await f.locator('[data-extensii="actualizeaza"]').click();
  await expect(f.locator('h2')).toHaveText('Pachetul nu se poate instala');
  await expect(f.getByTestId('extensii-refuz-sursa')).toHaveText('Salut 1.0.1');
  await expect(f.getByTestId('extensii-refuz')).toHaveAttribute('data-motiv', 'retea');
  await expect(f.getByTestId('extensii-refuz')).toHaveText('Nu e legătură la internet.');
  await expect(f.locator('.butoane button')).toHaveText(['Încearcă din nou', 'Închide']);

  // Cu legătura la loc, „Încearcă din nou” o aduce.
  descarcarea('ok');
  await f.locator('[data-extensii="instaleaza-din-nou"]').click();
  await expect(page.getByTestId('extensii-gata')).toBeVisible();
  await page.locator('[data-extensii="inchide-instalata"]').click();
  await expect(confirmare(page)).toHaveCount(0);
  expect(await instalate(page)).toEqual(['Salut1.0.1']);
});

test('reîncărcarea paginii: extensia deschisă se redeschide; una închisă sau una care n-a pornit, nu; un link al bibliotecii are întâietate', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await instaleaza(page, 'cade-0.3.0.zip', pachet('cade'));
  await deschide(page, 'salut');
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 1');
  expect(await page.evaluate(() => localStorage.getItem('cncvs2.extensie-deschisa'))).toBe('salut');

  await page.reload();
  await expect(fila(page)).toBeVisible();
  await expect(page.getByTestId('extensie-deschisa')).toHaveText('Salut');
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 2');
  await expect(page.locator('[data-extensii="fila"]')).toHaveAttribute('aria-current', 'page');

  // Un link al bibliotecii are întâietate: la această încărcare, extensia nu se redeschide; la următoarea, da.
  await page.goto('about:blank');
  await page.goto('/#biblioteca=trenulet');
  await expect(biblioteca(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(biblioteca(page)).toHaveCount(0);
  expect(await instalate(page)).toEqual(['Cade la pornire0.3.0', 'Salut1.0.0']);
  await expect(fila(page)).toHaveCount(0);
  await page.reload();
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 3');

  // Închisă de om: nu se mai redeschide.
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(fila(page)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('cncvs2.extensie-deschisa'))).toBeNull();
  await page.reload();
  expect(await instalate(page)).toEqual(['Cade la pornire0.3.0', 'Salut1.0.0']);
  await expect(fila(page)).toHaveCount(0);

  // Una care n-a pornit nu se ține minte, nici cea de dinaintea ei: omul nu mai era în „Salut”.
  await deschide(page, 'salut');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  expect(await page.evaluate(() => localStorage.getItem('cncvs2.extensie-deschisa'))).toBe('salut');
  await deschide(page, 'cade');
  await expect(stare(page)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('cncvs2.extensie-deschisa'))).toBeNull();
  await page.reload();
  expect(await instalate(page)).toEqual(['Cade la pornire0.3.0', 'Salut1.0.0']);
  await expect(fila(page)).toHaveCount(0);
});

test('un fișier care nu e pachet: fereastra refuzului, cu numele lui, motivul pe înțeles, „Alege alt fișier…” și „Închide”', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-extensii="buton"]')).toBeVisible();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'poza-de-vacanta.zip', mimeType: 'application/zip', buffer: Buffer.from('nu e o arhivă') });
  const f = confirmare(page);
  await expect(f.locator('h2')).toHaveText('Pachetul nu se poate instala');
  await expect(f.getByTestId('extensii-refuz-sursa')).toHaveText('poza-de-vacanta.zip');
  await expect(f.getByTestId('extensii-refuz')).toHaveAttribute('data-motiv', 'nu-e-zip');
  await expect(f.getByTestId('extensii-refuz')).toHaveText('Fișierul nu e o arhivă .zip.');
  await expect(f.locator('.butoane button')).toHaveText(['Alege alt fișier…', 'Închide']);
  await expect(f).not.toContainText('Instalezi o extensie?');
  await expect(f).not.toContainText('Renunță');

  // „Alege alt fișier…” deschide alegerea fișierului; un pachet bun ajunge la confirmarea lui.
  const [alegere] = await Promise.all([page.waitForEvent('filechooser'), f.locator('[data-extensii="alt-fisier"]').click()]);
  await alegere.setFiles({ name: 'salut-1.0.0.zip', mimeType: 'application/zip', buffer: Buffer.from(SALUT) });
  await expect(confirmare(page).locator('h2')).toHaveText('Instalezi „Salut”?');
  await page.locator('[data-extensii="renunta"]').click();
  await expect(confirmare(page)).toHaveCount(0);

  // „Închide” (și Escape) închide fereastra refuzului; nimic nu s-a instalat.
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'alta.zip', mimeType: 'application/zip', buffer: Buffer.from('tot nu') });
  await confirmare(page).locator('[data-extensii="inchide-refuz"]').click();
  await expect(confirmare(page)).toHaveCount(0);
  expect(await instalate(page)).toEqual([]);
});

test('„Închizi …?”: „Rămân” e primul și are focusul; „Închide oricum” e roșu, ca „Scoate”', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await cadru(page).locator('[data-salut="modifica"]').click();
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  const q = intrebare(page);
  await expect(q.locator('.butoane button')).toHaveText(['Rămân', 'Închide oricum']);
  await expect(page.locator('[data-extensii="inchidere-ramai"]')).toBeFocused();
  // Culorile, cu mausul dat la o parte (un buton sub maus e în starea „hover”).
  await page.mouse.move(2, 2);
  const culori = await page.evaluate(() => {
    const fond = (sel: string): string => getComputedStyle(document.querySelector(sel) as Element).backgroundColor;
    const martor = document.createElement('i');
    document.body.append(martor);
    martor.style.background = 'var(--rosu)';
    const rosu = getComputedStyle(martor).backgroundColor;
    martor.style.background = 'var(--s-panou)';
    const panou = getComputedStyle(martor).backgroundColor;
    martor.remove();
    return { ramai: fond('[data-extensii="inchidere-ramai"]'), inchide: fond('[data-extensii="inchidere-inchide"]'), rosu, panou };
  });
  expect(culori.inchide).toBe(culori.rosu);
  // „Rămân” e butonul plin al dialogului: nici roșu, nici de culoarea panoului.
  expect(culori.ramai).not.toBe(culori.rosu);
  expect(culori.ramai).not.toBe(culori.panou);
  await page.locator('[data-extensii="inchidere-ramai"]').click();
  await expect(q).toHaveCount(0);
});

/** Pachetul „proba-rea”, cu altă versiune în manifest (aceleași fișiere). */
async function rea(versiune: string): Promise<Buffer> {
  const z = await citesteZip(impacheteaza('extensii/proba-rea').octeti, { fisiere: 16, octetiFisier: 1 << 20, octetiTotal: 1 << 22 });
  if (!z.ok) throw new Error('pachetul de probă nu se citește');
  return Buffer.from(scrieZip(z.intrari.map((i) => {
    if (i.nume !== 'extensie.json') return i;
    const m = { ...JSON.parse(new TextDecoder().decode(i.octeti)) as Record<string, unknown>, versiune };
    return { nume: i.nume, octeti: new TextEncoder().encode(JSON.stringify(m)) };
  })));
}
/** O lucrare lungă pe mașina simulată (1×): mașina se mișcă cât ține proba. */
async function lucrareLunga(page: Page): Promise<void> {
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('1');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'lung.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG1 X50 F30\nG1 X0 F30\n', 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/);
}

test('„Actualizează” din meniu cât mașina se mișcă, cu lucru nesalvat: refuzul „după lucrare”, fără întrebare și fără nimic în bandă; aplicația nu rămâne blocată (felia 3.Bu-12)', async ({ page }) => {
  test.setTimeout(90_000);
  await bibliotecaDeProba(page, { id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare'], octeti: await salut('1.0.1', ['stocare']) });
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await cadru(page).locator('[data-salut="modifica"]').click();
  await expect(cadru(page).locator('[data-salut="lucru"]')).toHaveText('Lucrul: nesalvat');
  await lucrareLunga(page);
  const m = await deschideMeniul(page);
  await m.locator('[data-extensii="biblioteca-actualizeaza"]').click();
  // Motivul stă lângă rând; nicio întrebare nu așteaptă în bandă (o fereastră care aștepta o cerere din bandă bloca aplicația).
  await expect(m).toContainText('Cât mașina se mișcă, nicio extensie nu se instalează și nu se actualizează');
  await expect(intrebare(page)).toHaveCount(0);
  await expect(page.getByTestId('extensii-banda').locator('[data-banda]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(m).toHaveCount(0);
  await expect(page.locator('.aplicatie')).not.toHaveAttribute('inert');
  await page.locator('[data-masina="opreste"]').click({ trial: true, timeout: 2000 });
  expect(await instalate(page)).toEqual(['Salut1.0.0 → 1.0.1']);
  // Un pachet ales din fișier, tot cât mașina se mișcă: fereastra refuzului, în locul confirmării; Escape o închide.
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-1.0.2.zip', mimeType: 'application/zip', buffer: await salut('1.0.2') });
  await expect(page.getByTestId('extensii-dupa-lucrare')).toBeVisible();
  await expect(confirmare(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('extensii-dupa-lucrare')).toHaveCount(0);
  await page.locator('[data-masina="opreste"]').click();
});

test('fereastra unui rând din bibliotecă, cât se descarcă pachetul: Renunță și Escape o închid, iar nimic nu se instalează după (felia 3.Bu-12)', async ({ page }) => {
  let elibereaza = (): void => {};
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  const cum = await bibliotecaDeProba(page, {
    id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare', 'cont'], octeti: await salut('1.0.1', ['stocare', 'cont']),
  });
  cum(tinut);
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await (await deschideMeniul(page)).locator('[data-extensii="biblioteca-actualizeaza"]').click();
  await confirmare(page).locator('[data-extensii="actualizeaza"]').click();
  await expect(confirmare(page)).toContainText('Descarc');
  await page.keyboard.press('Escape');
  await expect(confirmare(page)).toHaveCount(0);
  elibereaza();
  await page.waitForTimeout(800);
  expect(await instalate(page)).toEqual(['Salut1.0.0 → 1.0.1']);
  // Lista din meniu e a filei: după reîncărcare se citește din bază, deci o scriere plecată după Escape s-ar vedea aici.
  await page.reload();
  await expect.poll(() => instalate(page), { timeout: 10_000 }).toEqual(['Salut1.0.0 → 1.0.1']);
  // Și cu butonul: Renunță, cât se descarcă.
  cum(new Promise<void>(() => {}));
  await (await deschideMeniul(page)).locator('[data-extensii="biblioteca-actualizeaza"]').click();
  await confirmare(page).locator('[data-extensii="actualizeaza"]').click();
  await confirmare(page).locator('[data-extensii="renunta"]').click();
  await expect(confirmare(page)).toHaveCount(0);
});

test('un pachet peste extensia deschisă, renunțat cât se așteaptă salvările ei: nicio întrebare după și nimic instalat (felia 3.Bu-12)', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'proba-rea-1.0.0.zip', await rea('1.0.0'));
  await deschide(page, 'proba-rea');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await cadru(page).locator('[data-rea="nesalvat"]').click();
  await expect(cadru(page).locator('[data-rea="jurnal"]')).toContainText('nesalvat: true');
  // Salvările extensiei țin 1,5 s: între timp, omul renunță. Întrebarea nu mai vine, iar versiunea nouă nu se scrie.
  await alegeFisier(page, 'proba-rea-2.0.0.zip', await rea('2.0.0'));
  await page.locator('[data-extensii="instaleaza"]').click();
  await page.locator('[data-extensii="renunta"]').click();
  await expect(confirmare(page)).toHaveCount(0);
  await page.waitForTimeout(2500);
  await expect(intrebare(page)).toHaveCount(0);
  expect((await instalate(page))[0]).toMatch(/^Proba rea.*1\.0\.0/);
  // Și cu Escape, în același loc.
  await alegeFisier(page, 'proba-rea-2.0.0.zip', await rea('2.0.0'));
  await page.locator('[data-extensii="instaleaza"]').click();
  await page.keyboard.press('Escape');
  await expect(confirmare(page)).toHaveCount(0);
  await page.waitForTimeout(2500);
  await expect(intrebare(page)).toHaveCount(0);
  expect((await instalate(page))[0]).toMatch(/^Proba rea.*1\.0\.0/);
});

test('„Deschide” după o versiune nouă instalată din Mașina, peste extensia deschisă: extensia vine în față, la cererea omului (felia 3.Bu-12)', async ({ page }) => {
  await bibliotecaDeProba(page, {
    id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare', 'cont'], octeti: await salut('1.0.1', ['stocare', 'cont']),
  });
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await deschide(page, 'salut');
  await expect(spatiu(page)).toHaveAttribute('data-stare', 'pornit');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await (await deschideMeniul(page)).locator('[data-extensii="biblioteca-actualizeaza"]').click();
  await confirmare(page).locator('[data-extensii="actualizeaza"]').click();
  await confirmare(page).locator('[data-extensii="deschide-instalata"]').click();
  await expect(confirmare(page)).toHaveCount(0);
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 2');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');
});

test('pagina bibliotecii, instalarea dintr-un clic: Escape cât se descarcă închide fereastra, iar nimic nu se scrie după (felia 3.Bu-13)', async ({ page }) => {
  let elibereaza = (): void => {};
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  const cum = await bibliotecaDeProba(page, { id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare'], octeti: await salut('1.0.1', ['stocare']) });
  cum(tinut);
  await page.goto('/');
  await (await deschideMeniul(page)).locator('[data-extensii="biblioteca"]').click();
  await expect(biblioteca(page)).toBeVisible();
  await page.getByTestId('biblioteca-lista').locator('[data-extensii="rand-biblioteca"][data-id="salut"]').click();
  await pagina(page).locator('[data-extensii="pagina-instaleaza"]').click();
  await expect(pagina(page).locator('[data-extensii="pagina-instaleaza"]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(biblioteca(page)).toHaveCount(0);
  elibereaza();
  await page.waitForTimeout(800);
  // Lista din meniu e a filei: după reîncărcare se citește din bază.
  await page.reload();
  const m = await deschideMeniul(page);
  await expect(m.locator('[data-extensii="deschide"]')).toHaveCount(0);
});

test('Renunță cât se scrie extensia: scrierea se oprește înaintea încheierii, iar nimic nu rămâne instalat (felia 3.Bu-13)', async ({ page }) => {
  // Scrierea ținută: cât `__tineScrierea` e pus, tranzacția rămâne deschisă (cereri mărunte una după alta), deci Renunță vine
  // cât se scrie.
  await page.addInitScript(() => {
    const w = window as unknown as { __tineScrierea?: boolean; __scrie?: boolean };
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: Parameters<IDBObjectStore['put']>) {
      const r = put.apply(this, a);
      if (this.name === 'extensii' && w.__tineScrierea === true) {
        w.__scrie = true;
        const store = this;
        const tine = (): void => { if (w.__tineScrierea === true) store.count().onsuccess = tine; };
        tine();
      }
      return r;
    };
  });
  await page.goto('/');
  await page.evaluate(() => { (window as unknown as { __tineScrierea: boolean }).__tineScrierea = true; });
  await alegeFisier(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  await confirmare(page).locator('[data-extensii="instaleaza"]').click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __scrie?: boolean }).__scrie === true)).toBe(true);
  await confirmare(page).locator('[data-extensii="renunta"]').click();
  await expect(confirmare(page)).toHaveCount(0);
  await page.evaluate(() => { (window as unknown as { __tineScrierea: boolean }).__tineScrierea = false; });
  await page.waitForTimeout(500);
  await page.reload();
  const m = await deschideMeniul(page);
  await expect(m.locator('[data-extensii="deschide"]')).toHaveCount(0);
});

test('„Actualizează” din meniu, pornit cu mașina oprită: o lucrare pornită cât se descarcă oprește scrierea (felia 3.Bu-13)', async ({ page }) => {
  test.setTimeout(90_000);
  let elibereaza = (): void => {};
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  const cum = await bibliotecaDeProba(page, { id: 'salut', nume: 'Salut', versiune: '1.0.1', permisiuni: ['stocare'], octeti: await salut('1.0.1', ['stocare']) });
  await page.goto('/');
  await instaleaza(page, 'salut-1.0.0.zip', Buffer.from(SALUT));
  cum(tinut);
  const m = await deschideMeniul(page);
  await m.locator('[data-extensii="biblioteca-actualizeaza"]').click();
  await page.keyboard.press('Escape');
  await lucrareLunga(page);
  elibereaza();
  const m2 = await deschideMeniul(page);
  await expect(m2).toContainText('Cât mașina se mișcă, nicio extensie nu se instalează și nu se actualizează');
  await page.keyboard.press('Escape');
  await page.locator('[data-masina="opreste"]').click();
  expect(await instalate(page)).toEqual(['Salut1.0.0 → 1.0.1']);
  await page.reload();
  await expect.poll(() => instalate(page), { timeout: 10_000 }).toEqual(['Salut1.0.0 → 1.0.1']);
});
