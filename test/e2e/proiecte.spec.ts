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
const carton = (page: Page, nume: string) => cartonase(page).filter({ has: page.locator('.proiect-nume', { hasText: new RegExp(`^${nume}$`) }) });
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
      for (const x of el.querySelectorAll<HTMLElement>('button, input, .proiect-nume, h2, h3')) {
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
