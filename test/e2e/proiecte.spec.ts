/**
 * Felia 15.C↑a-2 (ADR 0370 §1, §2, §6): lista proiectelor și fereastra „Proiectele”. Proiect nou, deschide (fila se
 * reîncarcă pe el), în filă nouă, redenumește; lista se reface din versiunile păstrate. Depozitul e probat în
 * `proiecte.depozit.spec.ts`. Fiecare test are browserul lui, deci bazele lui.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const A = 'p0123456789ab';
const fereastra = (page: Page) => page.getByTestId('dialog-proiecte');
const cartonase = (page: Page) => fereastra(page).locator('[data-proiect]');
/** Numele întreg, ca text: semnele unei expresii regulate din el („(2)”) se iau ca atare. */
const exact = (nume: string): RegExp => new RegExp(`^${nume.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const carton = (page: Page, nume: string) => cartonase(page).filter({ has: page.locator('.proiect-nume', { hasText: exact(nume) }) });
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function pornita(page: Page): Promise<void> {
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
}

async function deschideFereastra(page: Page): Promise<void> {
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+o');
  await expect(fereastra(page)).toBeVisible();
  await expect(cartonase(page).first()).toBeVisible();
}

/** Cheile versiunilor din bază, în ordinea lor. */
async function chei(page: Page): Promise<Array<[string, number]>> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const k = await new Promise<IDBValidKey[]>((ok, eroare) => {
      const r = db.transaction('versiuni').objectStore('versiuni').getAllKeys();
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return k as Array<[string, number]>;
  });
}

test('fereastra se deschide din meniul contului, din paletă și cu Ctrl+O; proiectul de până acum e în listă, deschis aici', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  // Din meniul contului, cu tasta pe rând.
  const meniu = await deschideMeniulContului(page);
  await expect(meniu.locator('[data-meniu-cont="proiecte"]')).toHaveText(/^Proiectele…\s*Ctrl\+O$/);
  await meniu.locator('[data-meniu-cont="proiecte"]').click();
  await expect(fereastra(page)).toBeVisible();
  await expect(fereastra(page).getByRole('heading', { level: 2 })).toHaveText('Proiectele');
  // Browserul de dinaintea listei: proiectul de până acum apare ca „Proiect 1”, cu semnul că e cel deschis în filă.
  await expect(cartonase(page)).toHaveCount(1);
  await expect(carton(page, 'Proiect 1')).toHaveAttribute('data-proiect', 'proiect');
  await expect(carton(page, 'Proiect 1').locator('[data-deschis]')).toHaveText('deschis aici');
  // „Înapoi la el” doar închide fereastra: nimic nu se reîncarcă (un semn pus pe pagină rămâne).
  await page.evaluate(() => { (window as unknown as { semn?: number }).semn = 1; });
  await carton(page, 'Proiect 1').locator('[data-buton="deschide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { semn?: number }).semn)).toBe(1);
  // Din paletă.
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  await page.locator('[id="paleta-vedere.proiecte"]').click();
  await expect(fereastra(page)).toBeVisible();
  await fereastra(page).locator('[data-buton="inchide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  // Cu Ctrl+O; Escape o închide, și cu focusul căzut pe pagină, iar focusul se întoarce de unde a plecat.
  await deschideFereastra(page);
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('Escape');
  await expect(fereastra(page)).toHaveCount(0);
  await expect(page.locator('[data-actiune="import.svg"]')).toBeFocused();
  // Și din fereastra Mașina (acțiunea merge de oriunde, ADR 0132 §3).
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.keyboard.press('Control+o');
  await expect(fereastra(page)).toBeVisible();
  await expect(carton(page, 'Proiect 1')).toHaveCount(1);
});

test('Proiect nou: se deschide gol în fila aceasta; cel dinainte rămâne în listă cu desenul lui și se redeschide', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await deschideFereastra(page);
  // Numele propus e următorul liber; cel scris de om câștigă.
  const nume = fereastra(page).locator('#proiect-nou-nume');
  await expect(nume).toHaveAttribute('placeholder', 'Proiect 2');
  await nume.fill('  Raft  de colț ');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  // Fila s-a reîncărcat pe proiectul nou: planșa e goală, iar fila scrie.
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await expect(randuri(page)).toHaveCount(0);
  await expect(page.getByTestId('proiect')).toHaveCount(0);
  await adauga(page, 'dreptunghi');
  await expect.poll(async () => (await chei(page)).map(([id]) => id === 'proiect')).toEqual([false, true]);
  // În listă: cel nou, deschis aici, primul (schimbat ultimul); cel dinainte, dedesubt.
  await deschideFereastra(page);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Raft de colț', 'Proiect 1']);
  await expect(carton(page, 'Raft de colț').locator('[data-deschis]')).toHaveText('deschis aici');
  await expect(carton(page, 'Proiect 1').locator('[data-deschis]')).toHaveCount(0);
  // Înapoi la primul: desenul lui e neatins.
  await carton(page, 'Proiect 1').locator('[data-buton="deschide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).first()).toContainText('cerc');
  // Și după o reîncărcare obișnuită, fila rămâne pe el.
  await page.reload();
  await expect(randuri(page).first()).toContainText('cerc');
  // O salvare îl urcă în capul listei: lista ține minte când a fost schimbat fiecare.
  await adauga(page, 'cerc');
  await expect.poll(async () => (await chei(page)).filter(([id]) => id === 'proiect').length).toBe(2);
  await deschideFereastra(page);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Proiect 1', 'Raft de colț']);
  await expect(carton(page, 'Proiect 1').locator('.proiect-cand')).toHaveText(/^Schimbat: /);
  await expect(carton(page, 'Raft de colț').locator('.proiect-cand')).toHaveText(/^Schimbat: /);
});

test('un proiect nou fără nume primește numele propus; unul cu numele altuia primește „(2)”', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  await deschideFereastra(page);
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await deschideFereastra(page);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Proiect 2', 'Proiect 1']);
  await fereastra(page).locator('#proiect-nou-nume').fill('proiect 1');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await deschideFereastra(page);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['proiect 1 (2)', 'Proiect 2', 'Proiect 1']);
});

test('„În filă nouă” deschide proiectul în altă filă; fila aceasta rămâne pe proiectul ei', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  // Un al doilea proiect, cu o versiune, pus direct în bază: lista îl găsește.
  await page.evaluate(async (A) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const sursa = await new Promise<string>((ok, eroare) => {
      const r = db.transaction('versiuni').objectStore('versiuni').get(['proiect', 1]);
      r.onsuccess = () => { ok(r.result as string); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(sursa, [A, 1]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, A);
  await deschideFereastra(page);
  // Lista se reface din versiunile păstrate: proiectul fără înregistrare primește numele următor.
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Proiect 1', 'Proiect 2']);
  await expect(carton(page, 'Proiect 2')).toHaveAttribute('data-proiect', A);
  const [noua] = await Promise.all([context.waitForEvent('page'), carton(page, 'Proiect 2').locator('[data-buton="fila-noua"]').click()]);
  await pornita(noua);
  await expect(noua).toHaveURL(new RegExp(`#proiect=${A}$`));
  await expect(randuri(noua)).toHaveCount(1);
  await expect(noua.getByTestId('proiect')).toHaveCount(0);
  // Fila aceasta n-a plecat nicăieri: fereastra e încă deschisă, pe proiectul ei.
  await expect(fereastra(page)).toBeVisible();
  await expect(carton(page, 'Proiect 1').locator('[data-deschis]')).toHaveText('deschis aici');
  // Din fila nouă (cu proiectul ei în adresă), „Deschide” pe celălalt o trece pe el: adresa îl urmează, iar proiectul pe
  // care îl scrie prima filă se deschide aici doar de citit.
  await deschideFereastra(noua);
  await expect(carton(noua, 'Proiect 2').locator('[data-deschis]')).toHaveText('deschis aici');
  await carton(noua, 'Proiect 1').locator('[data-buton="deschide"]').click();
  await expect(noua).toHaveURL(/#proiect=proiect$/);
  await expect(noua.getByTestId('proiect')).toHaveText('Proiectul e deschis în altă filă: aici doar te uiți, iar nimic nu se salvează.');
  await expect(randuri(noua)).toHaveCount(1);
});

test('Redenumește: numele nou rămâne după reîncărcare; unul gol sau prea lung e refuzat, cu motivul', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="redenumeste"]').click();
  const camp = fereastra(page).locator('[data-proiect="proiect"] input[data-camp="nume"]');
  await expect(camp).toBeFocused();
  await expect(camp).toHaveValue('Proiect 1');
  // Gol: refuzat, cu motivul lângă câmp; numele rămâne.
  await camp.fill('   ');
  await camp.press('Enter');
  await expect(fereastra(page).locator('[data-proiect="proiect"] [role="alert"]')).toHaveText('Scrie un nume, de cel mult 80 de caractere.');
  await camp.fill('x'.repeat(81));
  await camp.press('Enter');
  await expect(fereastra(page).locator('[data-proiect="proiect"] [role="alert"]')).toHaveText('Scrie un nume, de cel mult 80 de caractere.');
  // Escape în câmp renunță la redenumire, nu închide fereastra.
  await camp.press('Escape');
  await expect(camp).toHaveCount(0);
  await expect(fereastra(page)).toBeVisible();
  await expect(carton(page, 'Proiect 1')).toHaveCount(1);
  // Un nume bun: se vede pe loc și după reîncărcare.
  await carton(page, 'Proiect 1').locator('[data-buton="redenumeste"]').click();
  await camp.fill(' Ușa  de la intrare ');
  await camp.press('Enter');
  await expect(camp).toHaveCount(0);
  await expect(carton(page, 'Ușa de la intrare')).toHaveAttribute('data-proiect', 'proiect');
  await expect(carton(page, 'Ușa de la intrare').locator('[data-buton="redenumeste"]')).toBeFocused();
  // Același nume, salvat din nou, rămâne cum e: un proiect nu-și ocupă singur numele.
  await carton(page, 'Ușa de la intrare').locator('[data-buton="redenumeste"]').click();
  await camp.press('Enter');
  await expect(camp).toHaveCount(0);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Ușa de la intrare']);
  await page.reload();
  await pornita(page);
  await deschideFereastra(page);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Ușa de la intrare']);
});

test('titlul filei poartă numele proiectului: la pornire, după redenumire pe loc, și pe alt proiect', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  await expect(page).toHaveTitle('Proiect 1 · CNC Vector Studio');
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="redenumeste"]').click();
  const camp = fereastra(page).locator('[data-proiect="proiect"] input[data-camp="nume"]');
  await camp.fill('Raft');
  await camp.press('Enter');
  await expect(camp).toHaveCount(0);
  await expect(page).toHaveTitle('Raft · CNC Vector Studio');
  // Un proiect nou: fila se reîncarcă pe el, cu numele lui în titlu.
  await fereastra(page).locator('#proiect-nou-nume').fill('Ușă');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await expect(page).toHaveTitle('Ușă · CNC Vector Studio');
  // Redenumirea altui proiect decât al filei nu-i schimbă titlul.
  await deschideFereastra(page);
  await carton(page, 'Raft').locator('[data-buton="redenumeste"]').click();
  await camp.fill('Raft mare');
  await camp.press('Enter');
  await expect(carton(page, 'Raft mare')).toHaveCount(1);
  await expect(page).toHaveTitle('Ușă · CNC Vector Studio');
});

/** Un program lent pe mașina simulată la 1×: 200 mm la 60 mm/min, deci lucrarea ține câteva minute. */
const LENT = Buffer.from('G21\nG90\nG54\nG1 X200 F60\n', 'ascii');

test('cu o lucrare pornită pe mașină, fila nu trece pe alt proiect: Deschide și Creează sunt oprite, cu motivul; „În filă nouă” rămâne', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  // Un al doilea proiect, din versiunile păstrate.
  await page.evaluate(async (A) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      const m = tx.objectStore('versiuni');
      const r = m.get(['proiect', 1]);
      r.onsuccess = () => { m.put(r.result, [A, 1]); };
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, A);
  // Fără lucrare, nimic nu e oprit și nu e nicio notă.
  await deschideFereastra(page);
  await expect(carton(page, 'Proiect 2').locator('[data-buton="deschide"]')).toBeEnabled();
  await expect(fereastra(page).locator('[data-buton="creeaza"]')).toBeEnabled();
  await expect(fereastra(page).getByTestId('proiecte-lucrare')).toHaveCount(0);
  // Fără lucrare, butoanele n-au niciun motiv de spus.
  expect(await carton(page, 'Proiect 2').locator('[data-buton="deschide"]').getAttribute('title')).toBeNull();
  expect(await fereastra(page).locator('[data-buton="creeaza"]').getAttribute('title')).toBeNull();
  await page.keyboard.press('Escape');
  // Lucrarea, pe mașina simulată.
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('1');
  await page.locator('[data-masina="simulata"]').click();
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'lent.nc', mimeType: 'text/plain', buffer: LENT });
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('indicator-lucrare')).toHaveAttribute('data-fel', 'ruleaza');
  await page.keyboard.press('Control+o');
  await expect(fereastra(page)).toBeVisible();
  const nota = 'O lucrare e pornită pe mașină din fila aceasta. Proiectul filei nu se schimbă cât merge lucrarea: deschide-l pe celălalt în filă nouă.';
  await expect(fereastra(page).getByTestId('proiecte-lucrare')).toHaveText(nota);
  const deschide = carton(page, 'Proiect 2').locator('[data-buton="deschide"]');
  await expect(deschide).toBeDisabled();
  await expect(deschide).toHaveAttribute('title', nota);
  await expect(fereastra(page).locator('[data-buton="creeaza"]')).toBeDisabled();
  await expect(fereastra(page).locator('[data-buton="creeaza"]')).toHaveAttribute('title', nota);
  // „Înapoi la el” și redenumirea nu schimbă proiectul filei: rămân.
  await expect(carton(page, 'Proiect 1').locator('[data-buton="deschide"]')).toBeEnabled();
  await expect(carton(page, 'Proiect 2').locator('[data-buton="redenumeste"]')).toBeEnabled();
  // „În filă nouă” merge: lucrarea rămâne în fila ei.
  const [noua] = await Promise.all([context.waitForEvent('page'), carton(page, 'Proiect 2').locator('[data-buton="fila-noua"]').click()]);
  await pornita(noua);
  await expect(randuri(noua)).toHaveCount(1);
  await expect(page.getByTestId('indicator-lucrare')).toHaveAttribute('data-fel', 'ruleaza');
});

test('foaia activă se ține pe fiecare proiect: întors pe primul, e tot pe foaia lui', async ({ page }) => {
  const foaie = (id: string) => page.getByTestId('lista-vectori').locator(`[data-foaie="${id}"]`);
  await page.goto('/');
  await pornita(page);
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await expect(foaie('f2')).toHaveAttribute('data-activa', 'da');
  await adauga(page, 'cerc');
  await expect.poll(async () => (await chei(page)).length).toBeGreaterThan(0);
  // Un proiect nou are o singură foaie, f1, și o ține minte ca foaia lui.
  await deschideFereastra(page);
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await expect(foaie('f1')).toHaveAttribute('data-activa', 'da');
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await expect(foaie('f2')).toHaveAttribute('data-activa', 'da');
  await foaie('f1').locator('.foaie-nume').click();
  await expect(foaie('f1')).toHaveAttribute('data-activa', 'da');
  // La reîncărcare, proiectul nou e pe foaia lui (prima), nu pe a doua, ținută de celălalt proiect.
  await expect.poll(async () => (await chei(page)).some(([id]) => id !== 'proiect')).toBe(true);
  await page.reload();
  await pornita(page);
  await expect(foaie('f1')).toHaveAttribute('data-activa', 'da');
  await expect(foaie('f2')).toHaveAttribute('data-activa', 'nu');
  // Înapoi pe primul: foaia lui activă e tot a doua, nu cea aleasă în celălalt proiect.
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="deschide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await expect(foaie('f2')).toHaveAttribute('data-activa', 'da');
  await expect(randuri(page)).toHaveCount(1);
});

// ---- „Duplică” și coșul de 30 de zile (ADR 0370 §8, felia 15.C↑a-4) ----

const stare = (page: Page) => fereastra(page).getByTestId('proiecte-stare');
const cos = (page: Page) => fereastra(page).getByTestId('proiecte-sterse');
const sters = (page: Page, nume: string) => cos(page).locator('[data-proiect-sters]').filter({ has: page.locator('.proiect-nume', { hasText: exact(nume) }) });

/** Un proiect nou, făcut din fereastră: fila se reîncarcă pe el. */
async function proiectNou(page: Page, nume: string): Promise<void> {
  await deschideFereastra(page);
  await fereastra(page).locator('#proiect-nou-nume').fill(nume);
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
}

test('Duplică: copia are desenul și numele cu „(2)”; ce desenezi apoi într-una nu ajunge în cealaltă', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await adauga(page, 'dreptunghi');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1], ['proiect', 2]]);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="duplica"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1 (2)” e copia lui „Proiect 1”.');
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Proiect 1 (2)', 'Proiect 1']);
  // Copia are desenul și foaia pe scurt ale originalului, de la început.
  await expect(carton(page, 'Proiect 1 (2)').locator('.proiect-foaie')).toHaveText('Foaia 1 · 300 × 200 × 18 mm · 2 piese');
  expect(await carton(page, 'Proiect 1 (2)').locator('img.proiect-desen').getAttribute('src')).toBe(await carton(page, 'Proiect 1').locator('img.proiect-desen').getAttribute('src'));
  // Copia are doar ultima versiune a originalului (a doua), sub id-ul ei.
  const k = await chei(page);
  const copie = await carton(page, 'Proiect 1 (2)').getAttribute('data-proiect');
  expect(copie).toMatch(/^p[0-9a-f]{12}$/);
  expect(k.filter(([id]) => id === copie)).toEqual([[copie, 2]]);
  expect(k.filter(([id]) => id === 'proiect')).toEqual([['proiect', 1], ['proiect', 2]]);
  // Deschisă, copia are cercul și dreptunghiul; un cerc desenat în ea nu ajunge în original.
  await carton(page, 'Proiect 1 (2)').locator('[data-buton="deschide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await expect(randuri(page)).toHaveCount(2);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(3);
  await expect.poll(async () => (await chei(page)).filter(([id]) => id === copie)).toEqual([[copie, 2], [copie, 3]]);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="deschide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await expect(randuri(page)).toHaveCount(2);
});

test('Șterge mută proiectul în „Proiecte șterse”; „Readu-l” îl aduce înapoi cu desenul lui; un nume luat între timp primește „(2)”', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await proiectNou(page, 'Altul');
  await deschideFereastra(page);
  // Fără proiecte șterse, secțiunea lor nu apare.
  await expect(cos(page)).toHaveCount(0);
  await carton(page, 'Proiect 1').locator('[data-buton="sterge"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1” e în Proiecte șterse. Îl poți readuce 30 de zile.');
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Altul']);
  // Butonul apăsat a plecat cu rândul lui: focusul rămâne în fereastră, nu cade pe pagină.
  await expect(fereastra(page).locator(':focus')).toHaveCount(1);
  await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)');
  await cos(page).locator('summary').click();
  await expect(sters(page, 'Proiect 1').locator('.proiect-cand')).toHaveText('Mai poate fi readus 30 de zile');
  // Și șters, își arată desenul: după el îl recunoști.
  await expect(sters(page, 'Proiect 1').locator('img.proiect-desen')).toHaveCount(1);
  // Versiunile lui au rămas în browser.
  expect((await chei(page)).filter(([id]) => id === 'proiect')).toEqual([['proiect', 1]]);
  // Numele lui e liber cât e șters: alt proiect îl poate lua.
  await carton(page, 'Altul').locator('[data-buton="redenumeste"]').click();
  const camp = fereastra(page).locator('input[data-camp="nume"]');
  await camp.fill('Proiect 1');
  await camp.press('Enter');
  await expect(camp).toHaveCount(0);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Proiect 1']);
  // Readus, primește „(2)”, fiindcă numele e luat; secțiunea dispare.
  await sters(page, 'Proiect 1').locator('[data-buton="readu"]').click();
  await expect(stare(page)).toHaveText('„Proiect 1 (2)” e din nou în listă.');
  await expect(cos(page)).toHaveCount(0);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Proiect 1', 'Proiect 1 (2)']);
  // Readus, are tot desenul și foaia pe scurt.
  await expect(carton(page, 'Proiect 1 (2)').locator('img.proiect-desen')).toHaveCount(1);
  await expect(carton(page, 'Proiect 1 (2)').locator('.proiect-foaie')).toHaveText('Foaia 1 · 300 × 200 × 18 mm · 1 piesă');
  await carton(page, 'Proiect 1 (2)').locator('[data-buton="deschide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).first()).toContainText('cerc');
});

test('„Șterge de tot…” cere confirmarea, cu numele proiectului; după ea, versiunile lui pleacă din browser', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await proiectNou(page, 'Altul');
  await adauga(page, 'dreptunghi');
  await expect.poll(async () => (await chei(page)).length).toBe(2);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="sterge"]').click();
  await cos(page).locator('summary').click();
  await sters(page, 'Proiect 1').locator('[data-buton="sterge-de-tot"]').click();
  const intrebare = cos(page).locator('[data-intrebare]');
  await expect(intrebare).toContainText('Ștergi de tot „Proiect 1”? Nu se mai poate readuce.');
  // „Renunță” nu șterge nimic.
  await intrebare.locator('[data-buton="nu-sterge"]').click();
  await expect(intrebare).toHaveCount(0);
  await expect(sters(page, 'Proiect 1')).toHaveCount(1);
  expect((await chei(page)).some(([id]) => id === 'proiect')).toBe(true);
  // Cu „Șterge de tot”: rândul pleacă, secțiunea la fel, iar versiunile lui nu mai sunt; celălalt proiect e neatins.
  await sters(page, 'Proiect 1').locator('[data-buton="sterge-de-tot"]').click();
  await intrebare.locator('[data-buton="da-sterge"]').click();
  await expect(cos(page)).toHaveCount(0);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Altul']);
  const ramase = await chei(page);
  expect(ramase.some(([id]) => id === 'proiect')).toBe(false);
  expect(ramase).toHaveLength(1);
  // După reîncărcare, proiectul șters de tot nu se reface din nimic.
  await page.reload();
  await pornita(page);
  await deschideFereastra(page);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Altul']);
  await expect(cos(page)).toHaveCount(0);
});

test('proiectul deschis aici nu se șterge de aici; unul deschis în altă filă e refuzat, cu motivul, până se închide acolo', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await deschideFereastra(page);
  const aici = carton(page, 'Proiect 1').locator('[data-buton="sterge"]');
  await expect(aici).toBeDisabled();
  await expect(aici).toHaveAttribute('title', 'E deschis aici: deschide alt proiect, apoi șterge-l.');
  // O copie, deschisă în altă filă, care o scrie.
  await carton(page, 'Proiect 1').locator('[data-buton="duplica"]').click();
  await expect(carton(page, 'Proiect 1 (2)')).toHaveCount(1);
  const [noua] = await Promise.all([context.waitForEvent('page'), carton(page, 'Proiect 1 (2)').locator('[data-buton="fila-noua"]').click()]);
  await pornita(noua);
  await carton(page, 'Proiect 1 (2)').locator('[data-buton="sterge"]').click();
  await expect(fereastra(page).locator('.proiecte-eroare')).toHaveText('„Proiect 1 (2)” e deschis în altă filă: închide-l acolo, apoi șterge-l.');
  await expect(carton(page, 'Proiect 1 (2)')).toHaveCount(1);
  await expect(cos(page)).toHaveCount(0);
  // Închis acolo, se poate șterge.
  await noua.close();
  await expect(async () => {
    await carton(page, 'Proiect 1 (2)').locator('[data-buton="sterge"]').click();
    await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)', { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await expect(fereastra(page).locator('.proiecte-eroare')).toHaveText('');
});

test('după 30 de zile, un proiect șters pleacă singur, cu versiunile lui; unul șters de curând rămâne în „Proiecte șterse”', async ({ page }) => {
  test.setTimeout(90_000);
  const VECHI = 'p00000000aaaa', RECENT = 'p00000000bbbb';
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await page.evaluate(async ({ VECHI, RECENT }) => {
    const deschide = (nume: string, creeaza: (db: IDBDatabase) => void): Promise<IDBDatabase> => new Promise((ok, eroare) => {
      const r = indexedDB.open(nume, 1);
      r.onupgradeneeded = () => { creeaza(r.result); };
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const scris = (tx: IDBTransaction): Promise<void> => new Promise((ok, eroare) => {
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    const zi = 24 * 60 * 60 * 1000;
    // Două proiecte cu câte o versiune (copia celei de acum), amândouă în coș: unul de 31 de zile, altul de 5.
    const proiecte = await deschide('cncvs2-proiecte', () => undefined);
    let tx = proiecte.transaction('versiuni', 'readwrite');
    const m = tx.objectStore('versiuni');
    const r = m.get(['proiect', 1]);
    r.onsuccess = () => { m.put(r.result, [VECHI, 1]); m.put(r.result, [RECENT, 1]); };
    await scris(tx);
    proiecte.close();
    // Lista, cum o face aplicația (`proiecteBaza.ts`).
    const lista = await deschide('cncvs2-proiecte-lista', (db) => { db.createObjectStore('proiecte', { keyPath: 'id' }); db.createObjectStore('versiuni'); });
    tx = lista.transaction('proiecte', 'readwrite');
    tx.objectStore('proiecte').put({ id: VECHI, nume: 'Vechi', creat: null, schimbat: null, sters: Date.now() - 31 * zi });
    tx.objectStore('proiecte').put({ id: RECENT, nume: 'Recent', creat: null, schimbat: null, sters: Date.now() - 5 * zi });
    await scris(tx);
    lista.close();
  }, { VECHI, RECENT });
  // Fila care scrie își face curățarea la zece secunde după pornire.
  await page.reload();
  await pornita(page);
  await expect.poll(async () => (await chei(page)).map(([id]) => id).sort(), { timeout: 40_000 }).toEqual([RECENT, 'proiect']);
  await deschideFereastra(page);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Proiect 1']);
  await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)');
  await cos(page).locator('summary').click();
  await expect(sters(page, 'Recent').locator('.proiect-cand')).toHaveText('Mai poate fi readus 25 de zile');
  await expect(sters(page, 'Vechi')).toHaveCount(0);
});

test('un proiect șters nu mai e „ultimul deschis”: o filă nouă se deschide pe proiectul din care a fost șters', async ({ page, context }) => {
  const ultimul = (): Promise<string | null> => page.evaluate(() => localStorage.getItem('cncvs2.proiect'));
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="duplica"]').click();
  await expect(carton(page, 'Proiect 1 (2)')).toHaveCount(1);
  const copie = await carton(page, 'Proiect 1 (2)').getAttribute('data-proiect');
  // Copia, deschisă în altă filă, devine ultimul proiect deschis în browser; apoi fila ei se închide.
  const [noua] = await Promise.all([context.waitForEvent('page'), carton(page, 'Proiect 1 (2)').locator('[data-buton="fila-noua"]').click()]);
  await pornita(noua);
  expect(await ultimul()).toBe(copie);
  await noua.close();
  await expect(async () => {
    await carton(page, 'Proiect 1 (2)').locator('[data-buton="sterge"]').click();
    await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)', { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  expect(await ultimul()).toBe('proiect');
  // O filă nouă, fără proiect în adresă, se deschide pe „Proiect 1”; copia rămâne în „Proiecte șterse”.
  const alta = await context.newPage();
  await alta.goto('/');
  await expect(alta).toHaveTitle('Proiect 1 · CNC Vector Studio');
  await alta.close();
  await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)');
  expect((await chei(page)).some(([id]) => id === copie)).toBe(true);
});

test('ștergerea altui proiect lasă „ultimul deschis” cum era', async ({ page, context }) => {
  // Trei proiecte: cel al filei, o copie deschisă ultima (în altă filă) și a doua copie, care se șterge.
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="duplica"]').click();
  await expect(carton(page, 'Proiect 1 (2)')).toHaveCount(1);
  await carton(page, 'Proiect 1').locator('[data-buton="duplica"]').click();
  await expect(carton(page, 'Proiect 1 (3)')).toHaveCount(1);
  const copie = await carton(page, 'Proiect 1 (2)').getAttribute('data-proiect');
  const [noua] = await Promise.all([context.waitForEvent('page'), carton(page, 'Proiect 1 (2)').locator('[data-buton="fila-noua"]').click()]);
  await pornita(noua);
  expect(await page.evaluate(() => localStorage.getItem('cncvs2.proiect'))).toBe(copie);
  await carton(page, 'Proiect 1 (3)').locator('[data-buton="sterge"]').click();
  await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)');
  // Ultimul deschis e tot prima copie: nici proiectul șters, nici cel al filei din care s-a șters.
  expect(await page.evaluate(() => localStorage.getItem('cncvs2.proiect'))).toBe(copie);
});

test('numele unui proiect șters e liber și pentru un proiect nou: cel propus îl ia, fără să-l sară', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await proiectNou(page, 'Altul');
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="sterge"]').click();
  await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)');
  // Cu „Proiect 1” în „Proiecte șterse”, numele propus e iar „Proiect 1”, iar proiectul făcut fără nume îl primește.
  await expect(fereastra(page).locator('#proiect-nou-nume')).toHaveAttribute('placeholder', 'Proiect 1');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await deschideFereastra(page);
  await expect(carton(page, 'Proiect 1').locator('[data-deschis]')).toHaveText('deschis aici');
  await expect(carton(page, 'Proiect 1')).not.toHaveAttribute('data-proiect', 'proiect');
  await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)');
});

test('un proiect șters, deschis din nou din adresa lui, se întoarce în listă, cu desenul lui', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await proiectNou(page, 'Altul');
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="sterge"]').click();
  await expect(cos(page).locator('summary')).toHaveText('Proiecte șterse (1)');
  // Adresa proiectului șters: un semn de carte, o filă readusă de browser.
  await page.goto('/#proiect=proiect');
  await page.reload();
  await pornita(page);
  await expect(randuri(page)).toHaveCount(1);
  await expect(page).toHaveTitle('Proiect 1 · CNC Vector Studio');
  await deschideFereastra(page);
  await expect(carton(page, 'Proiect 1').locator('[data-deschis]')).toHaveText('deschis aici');
  await expect(carton(page, 'Altul')).toHaveCount(1);
  await expect(cos(page)).toHaveCount(0);
});

// ---- Miniatura și foaia pe scurt (ADR 0370 §1, §6, felia 15.C↑a-5) ----

const desen = (page: Page, nume: string) => carton(page, nume).locator('img.proiect-desen');
/** SVG-ul din adresa `data:` a unei miniaturi. */
async function svgDin(img: ReturnType<typeof desen>): Promise<string> {
  const src = await img.getAttribute('src');
  expect(src).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
  return decodeURIComponent((src ?? '').slice((src ?? '').indexOf(',') + 1));
}
/** Înregistrarea unui proiect din baza listei, deschisă cum o face aplicația. */
async function inregistrare(page: Page, id: string): Promise<Record<string, unknown> | null> {
  return page.evaluate(async (id) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte-lista', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('proiecte', { keyPath: 'id' }); r.result.createObjectStore('versiuni'); };
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const p = await new Promise<unknown>((ok, eroare) => {
      const r = db.transaction('proiecte').objectStore('proiecte').get(id);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return (p ?? null) as Record<string, unknown> | null;
  }, id);
}

test('cartonașul arată desenul foii active și foaia pe scurt; un proiect nou, doar foaia goală', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await deschideFereastra(page);
  await expect(carton(page, 'Proiect 1').locator('.proiect-foaie')).toHaveText('Foaia 1 · 300 × 200 × 18 mm · 1 piesă');
  const svg = await svgDin(desen(page, 'Proiect 1'));
  expect(svg).toContain('viewBox="0 0 300 200"');
  expect(svg.split('<circle').length - 1).toBe(1);
  // Imaginea chiar se desenează (un SVG stricat ar rămâne fără mărime).
  await expect.poll(() => desen(page, 'Proiect 1').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  // Un proiect nou: foaia goală, fără nicio formă; cel dinainte își păstrează desenul.
  await fereastra(page).locator('#proiect-nou-nume').fill('Gol');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await deschideFereastra(page);
  await expect(carton(page, 'Gol').locator('.proiect-foaie')).toHaveText('Foaia 1 · 300 × 200 × 18 mm · 0 piese');
  const gol = await svgDin(desen(page, 'Gol'));
  expect(gol).not.toContain('<circle');
  expect(gol).toContain('<path');
  expect(await svgDin(desen(page, 'Proiect 1'))).toBe(svg);
});

test('într-un browser proaspăt, înaintea oricărei salvări, proiectul filei își arată deja foaia goală', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  expect(await chei(page)).toEqual([]);
  await deschideFereastra(page);
  await expect(carton(page, 'Proiect 1').locator('.proiect-foaie')).toHaveText('Foaia 1 · 300 × 200 × 18 mm · 0 piese');
  const svg = await svgDin(desen(page, 'Proiect 1'));
  expect(svg).toContain('viewBox="0 0 300 200"');
  expect(svg.split('<path').length - 1).toBe(1);
});

test('foaia pe scurt e a foii active și spune câte foi are proiectul, când are mai multe', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await pornita(page);
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await expect(page.getByTestId('lista-vectori').locator('[data-foaie="f2"]')).toHaveAttribute('data-activa', 'da');
  await adauga(page, 'cerc');
  await adauga(page, 'dreptunghi');
  await expect.poll(async () => (await chei(page)).length).toBeGreaterThan(1);
  // Și fără fereastră: desenul ținut după salvare e al foii active, a doua.
  await expect.poll(async () => (await inregistrare(page, 'proiect'))?.['foaie'], { timeout: 20_000 })
    .toEqual({ id: 'f2', index: 1, latime: 300, inaltime: 200, grosime: 18, piese: 2, foi: 2 });
  await deschideFereastra(page);
  await expect(carton(page, 'Proiect 1').locator('.proiect-foaie')).toHaveText('Foaia 2 · 300 × 200 × 18 mm · 2 piese · 2 foi');
  const svg = await svgDin(desen(page, 'Proiect 1'));
  expect(svg.split('<circle').length - 1).toBe(1);
});

test('miniatura se ține singură după salvare, fără fereastră, și urmează desenul', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(async () => String((await inregistrare(page, 'proiect'))?.['miniatura'] ?? ''), { timeout: 20_000 }).toContain('<circle');
  expect((await inregistrare(page, 'proiect'))?.['foaie']).toEqual({ id: 'f1', index: 0, latime: 300, inaltime: 200, grosime: 18, piese: 1, foi: 1 });
  await adauga(page, 'dreptunghi');
  await expect.poll(async () => ((await inregistrare(page, 'proiect'))?.['foaie'] as { piese?: number } | undefined)?.piese, { timeout: 20_000 }).toBe(2);
  // Numele și clipa salvării au rămas ale proiectului.
  const p = await inregistrare(page, 'proiect');
  expect(p?.['nume']).toBe('Proiect 1');
  expect(typeof p?.['schimbat']).toBe('number');
});

test('la deschidere, focusul e pe proiectul filei, și când nu e primul în listă', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  // „Altul”, salvat mai târziu, stă primul în listă; fila se întoarce apoi pe „Proiect 1”.
  await proiectNou(page, 'Altul');
  await adauga(page, 'dreptunghi');
  await expect.poll(async () => (await chei(page)).length).toBe(2);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="deschide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await pornita(page);
  await deschideFereastra(page);
  await expect(cartonase(page).locator('.proiect-nume')).toHaveText(['Altul', 'Proiect 1']);
  await expect(carton(page, 'Proiect 1').locator('[data-buton="deschide"]')).toBeFocused();
});

test('un proiect de dinaintea miniaturii are locul desenului gol, fără foaia pe scurt', async ({ page }) => {
  const VECHI = 'p00000000cccc';
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => chei(page)).toEqual([['proiect', 1]]);
  await page.evaluate(async (VECHI) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const tx = db.transaction('versiuni', 'readwrite');
    const m = tx.objectStore('versiuni');
    const r = m.get(['proiect', 1]);
    r.onsuccess = () => { m.put(r.result, [VECHI, 1]); };
    await new Promise<void>((ok, eroare) => { tx.oncomplete = () => { ok(); }; tx.onerror = () => { eroare(tx.error); }; });
    db.close();
  }, VECHI);
  await deschideFereastra(page);
  const vechi = fereastra(page).locator(`[data-proiect="${VECHI}"]`);
  await expect(vechi).toHaveCount(1);
  await expect(vechi.locator('.proiect-miniatura')).toHaveAttribute('data-gol', '');
  await expect(vechi.locator('img')).toHaveCount(0);
  await expect(vechi.locator('.proiect-foaie')).toHaveCount(0);
  await expect(desen(page, 'Proiect 1')).toHaveCount(1);
});

for (const latime of [390, 360, 320]) {
  test(`pe telefon (${latime} px), cu fontul lat și un nume lung, nimic nu iese din fereastră`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: 700 });
    await page.addInitScript(() => { document.documentElement.style.setProperty('--font', 'Verdana, "DejaVu Sans", sans-serif'); });
    await page.goto('/');
    await pornita(page);
    await deschideFereastra(page);
    await carton(page, 'Proiect 1').locator('[data-buton="redenumeste"]').click();
    const camp = fereastra(page).locator('[data-proiect="proiect"] input[data-camp="nume"]');
    await camp.fill('Dulapul cel mare din sufragerie, varianta a treia, cu sertare');
    await camp.press('Enter');
    await expect(camp).toHaveCount(0);
    // Și cu o copie în „Proiecte șterse”, cu întrebarea ei la vedere.
    const lung = 'Dulapul cel mare din sufragerie, varianta a treia, cu sertare';
    await carton(page, lung).locator('[data-buton="duplica"]').click();
    await carton(page, `${lung} (2)`).locator('[data-buton="sterge"]').click();
    await cos(page).locator('summary').click();
    await sters(page, `${lung} (2)`).locator('[data-buton="sterge-de-tot"]').click();
    await expect(cos(page).locator('[data-intrebare]')).toBeVisible();
    const cutie = fereastra(page).locator('.dialog-cutie');
    const iesite = await cutie.evaluate((el) => {
      const c = el.getBoundingClientRect();
      const rele: string[] = [];
      if (c.left < 0 || c.right > innerWidth + 0.5) rele.push(`cutia: ${c.left}…${c.right}`);
      // Nimic nu se derulează în lat: nici fereastra, nici numele (un text care nu se rupe iese din cutia lui fără s-o lățească).
      if (el.scrollWidth > el.clientWidth + 1) rele.push(`cutia se derulează în lat: ${el.scrollWidth} > ${el.clientWidth}`);
      for (const n of el.querySelectorAll<HTMLElement>('.proiect-nume')) {
        if (n.scrollWidth > n.clientWidth + 1) rele.push(`numele iese din cutia lui: ${n.scrollWidth} > ${n.clientWidth}`);
      }
      for (const x of el.querySelectorAll<HTMLElement>('button, input, .proiect-nume, h2, h3, summary, .proiect-cand, .proiect-intrebare p, .proiecte-stare, .proiect-miniatura, .proiect-foaie')) {
        const r = x.getBoundingClientRect();
        if (r.width === 0) continue;
        if (r.left < c.left - 0.5 || r.right > c.right + 0.5) rele.push(`${x.tagName} „${(x.textContent ?? '').slice(0, 20)}”: ${r.left}…${r.right}`);
      }
      return rele;
    });
    expect(iesite).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
