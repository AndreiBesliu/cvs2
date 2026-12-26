/**
 * Salvarea care nu pierde nimic (felia 3.Bv, auditul din 21.12, felia 6): filă cu muncă nesalvată întreabă înainte de a fi
 * închisă sau reîncărcată (și înaintea lui „Deschide” alt proiect), iar coada salvărilor scrie doar documentul cel mai nou.
 * Fiecare test are browserul lui, deci bazele lui.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const banda = (page: Page) => page.getByTestId('proiect');
const fereastra = (page: Page) => page.getByTestId('dialog-proiecte');

/** Ce ar face browserul la închiderea paginii: un `beforeunload` anulat înseamnă că întreabă întâi. */
const intreabaLaIesire = (page: Page): Promise<boolean> => page.evaluate(() => {
  const e = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
});

/** Cheile versiunilor proiectului de până acum. */
const versiuni = (page: Page): Promise<number[]> => page.evaluate(async () => {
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
  return (k as Array<[string, number]>).filter(([p]) => p === 'proiect').map(([, r]) => r);
});

/** De-acum, orice scriere a unei versiuni cade (ca discul plin). */
const scrierileCad = (page: Page): Promise<void> => page.evaluate(() => {
  const vechi = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: Parameters<typeof vechi>) {
    if (this.name === 'versiuni') throw new DOMException('discul e plin (probă)', 'QuotaExceededError');
    return vechi.apply(this, a);
  };
});

/** Ține magazinul versiunilor ocupat (o tranzacție de scriere vie) până la `__elibereaza()`: salvările stau la coadă. */
const tineVersiunile = (page: Page): Promise<void> => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok, eroare) => {
    const r = indexedDB.open('cncvs2-proiecte', 1);
    r.onsuccess = () => { ok(r.result); };
    r.onerror = () => { eroare(r.error); };
  });
  let liber = false;
  (window as unknown as { __elibereaza: () => void }).__elibereaza = () => { liber = true; };
  const tx = db.transaction('versiuni', 'readwrite');
  const st = tx.objectStore('versiuni');
  const tine = (): void => { if (liber) { db.close(); return; } st.get(['nimic', 0]).onsuccess = tine; };
  tine();
});
const elibereaza = (page: Page): Promise<void> => page.evaluate(() => { (window as unknown as { __elibereaza: () => void }).__elibereaza(); });

test('salvat: fila nu întreabă; cât salvarea e pe drum sau după ce a căzut, întreabă', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  expect(await intreabaLaIesire(page)).toBe(false);
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await expect.poll(() => intreabaLaIesire(page)).toBe(false);
  // Salvarea stă la coadă: nimic n-a ajuns încă în browser.
  await tineVersiunile(page);
  await adauga(page, 'cerc');
  expect(await intreabaLaIesire(page)).toBe(true);
  await elibereaza(page);
  await expect.poll(() => versiuni(page)).toEqual([1, 2]);
  await expect.poll(() => intreabaLaIesire(page)).toBe(false);
  // Salvarea cade: ce e pe planșă nu e în browser.
  await scrierileCad(page);
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  expect(await intreabaLaIesire(page)).toBe(true);
});

test('„Am pornit unul nou”: banda spune că nu se salvează, iar după o schimbare fila întreabă', async ({ page }) => {
  await page.goto('/config.json');
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('versiuni'); };
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put('{"schema":999}', ['proiect', 1]);
      tx.oncomplete = () => { ok(); };
    });
    db.close();
  });
  await page.goto('/');
  await expect(banda(page)).toContainText('nu se salvează');
  expect(await intreabaLaIesire(page)).toBe(false);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(1);
  expect(await intreabaLaIesire(page)).toBe(true);
  // Reîncărcarea adevărată: browserul întreabă, iar „rămân” păstrează desenul.
  const intrebari: string[] = [];
  page.on('dialog', (d) => { intrebari.push(d.type()); void d.dismiss(); });
  await page.evaluate(() => { location.reload(); });
  await expect.poll(() => intrebari).toEqual(['beforeunload']);
  await expect(randuri(page)).toHaveCount(1);
});

test('„Deschide” alt proiect, cu muncă nesalvată: întreabă în fereastră, „Renunță” rămâne, „Deschide oricum” pleacă fără a doua întrebare', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('#proiect-nou-nume').fill('Raft');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  await expect(randuri(page)).toHaveCount(0);
  const id = await page.evaluate(() => location.hash.slice('#proiect='.length));
  // Înapoi la primul (nimic nesalvat: nu întreabă nimic).
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('[data-proiect="proiect"] [data-buton="deschide"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  await scrierileCad(page);
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  const intrebari: string[] = [];
  page.on('dialog', (d) => { intrebari.push(d.type()); void d.dismiss(); });
  await page.keyboard.press('Control+o');
  await fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`).click();
  const intrebare = page.getByTestId('proiecte-pleaca');
  await expect(intrebare).toContainText('nu sunt salvate');
  await intrebare.locator('[data-buton="pleaca-renunta"]').click();
  await expect(intrebare).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(2);
  await fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`).click();
  await intrebare.locator('[data-buton="pleaca-da"]').click();
  await expect(randuri(page)).toHaveCount(0);
  expect(intrebari).toEqual([]);
});

test('coada salvărilor scrie doar documentul cel mai nou, iar după eliberare nimic nu se pierde', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await tineVersiunile(page);
  await adauga(page, 'cerc');
  await adauga(page, 'cerc');
  await adauga(page, 'cerc');
  await elibereaza(page);
  // Prima din coadă e deja pornită (versiunea 2); cele următoare se strâng într-una singură (4).
  await expect.poll(() => versiuni(page)).toEqual([1, 2, 4]);
  await expect.poll(() => intreabaLaIesire(page)).toBe(false);
  await expect(banda(page)).toHaveCount(0);
  await page.reload();
  await expect(randuri(page)).toHaveCount(4);
});

const hex = (c: string): string => c.repeat(64);
const A = 'p0123456789ab';
const H1 = hex('1'), H2 = hex('2'), D1 = hex('d'), D2 = hex('e');

/** Două hărți de relief vechi, nefolosite de vreo versiune, cum le face aplicația (`reliefStocare.ts`). */
const puneReliefuri = (page: Page): Promise<void> => page.evaluate(async ({ H1, H2, D1, D2 }) => {
  const db = await new Promise<IDBDatabase>((ok, eroare) => {
    const r = indexedDB.open('cncvs2-relief', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('dale', { keyPath: 'amprenta' }).createIndex('la', 'la');
      r.result.createObjectStore('harti', { keyPath: 'amprenta' });
    };
    r.onsuccess = () => { ok(r.result); };
    r.onerror = () => { eroare(r.error); };
  });
  const la = Date.now() - 2 * 24 * 60 * 60 * 1000;
  await new Promise<void>((ok) => {
    const tx = db.transaction(['dale', 'harti'], 'readwrite');
    for (const [h, d] of [[H1, D1], [H2, D2]] as const) {
      tx.objectStore('dale').put({ amprenta: d, octeti: new Uint8Array([1]), la });
      tx.objectStore('harti').put({ amprenta: h, text: JSON.stringify({ dale: [d] }), la });
    }
    tx.oncomplete = () => { ok(); };
  });
  db.close();
}, { H1, H2, D1, D2 });

const hartile = (page: Page): Promise<string[]> => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok, eroare) => {
    const r = indexedDB.open('cncvs2-relief', 1);
    r.onsuccess = () => { ok(r.result); };
    r.onerror = () => { eroare(r.error); };
  });
  const k = await new Promise<IDBValidKey[]>((ok) => {
    const r = db.transaction('harti').objectStore('harti').getAllKeys();
    r.onsuccess = () => { ok(r.result); };
  });
  db.close();
  return k as string[];
});

/** Cursoarele deschise pe toate versiunile (fără interval): citirile curățării. */
const numaraCitirile = (): void => {
  const w = window as unknown as { __citiri: number };
  w.__citiri = 0;
  const vechi = IDBObjectStore.prototype.openCursor;
  IDBObjectStore.prototype.openCursor = function (this: IDBObjectStore, ...a: Parameters<typeof vechi>) {
    if (this.name === 'versiuni' && a[0] === undefined) w.__citiri += 1;
    return vechi.apply(this, a);
  };
};
const citiri = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { __citiri: number }).__citiri);

test('curățarea: relieful piesei din clipboard rămâne, iar versiunile se citesc o singură dată', async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(numaraCitirile);
  await page.goto('/');
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await puneReliefuri(page);
  await page.evaluate(({ H2 }) => {
    const fragment = JSON.stringify({ foi: [], piese: [{ radacina: { tip: 'element', forma: { tip: 'relief', straturi: [{ dale: H2 }] } } }] });
    localStorage.setItem('cncvs2.clipboard', JSON.stringify({ v: 1, piese: 1, fragment }));
  }, { H2 });
  await page.reload();
  await expect.poll(() => hartile(page), { timeout: 30_000 }).toEqual([H2]);
  expect(await citiri(page)).toBe(1);
});

test('curățarea se amână cât altă filă scrie un proiect; după închiderea ei, filele de după curăță', async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  const b = await context.newPage();
  await b.goto(`/#proiect=${A}`);
  await expect(b.getByTestId('lista-vectori')).toBeVisible();
  await puneReliefuri(b);
  await b.reload();
  await expect(b.getByTestId('lista-vectori')).toBeVisible();
  // Curățarea vine la 10 s după pornire: cu prima filă deschisă, nimic nu pleacă.
  await b.waitForTimeout(14_000);
  expect(await hartile(b)).toEqual([H1, H2]);
  await page.close();
  await b.reload();
  await expect.poll(() => hartile(b), { timeout: 30_000 }).toEqual([]);
});

test('„Deschide oricum” oprit de alt `beforeunload`: fila rămâne pe proiectul ei, cu adresa lui, și încă întreabă (felia 3.Bv-2)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('#proiect-nou-nume').fill('Raft');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  const id = await page.evaluate(() => location.hash.slice('#proiect='.length));
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('[data-proiect="proiect"] [data-buton="deschide"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  const adresa = await page.evaluate(() => location.hash);
  await scrierileCad(page);
  // Alt ascultător, ca al unei extensii cu lucru nesalvat: el oprește reîncărcarea, iar omul alege „Rămân”.
  await page.evaluate(() => {
    const alt = (e: BeforeUnloadEvent): void => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', alt);
    (window as unknown as { __scoate: () => void }).__scoate = () => { window.removeEventListener('beforeunload', alt); };
  });
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  const intrebari: string[] = [];
  page.on('dialog', (d) => { intrebari.push(d.type()); void d.dismiss(); });
  await page.keyboard.press('Control+o');
  await fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`).click();
  await page.getByTestId('proiecte-pleaca').locator('[data-buton="pleaca-da"]').click();
  await expect.poll(() => intrebari).toEqual(['beforeunload']);
  await expect.poll(() => page.evaluate(() => location.hash)).toBe(adresa);
  expect(await page.evaluate(() => sessionStorage.getItem('cncvs2.proiect'))).not.toBe(id);
  await expect(randuri(page)).toHaveCount(2);
  // Aplicația însăși întreabă din nou (fără celălalt ascultător), deși omul apăsase „Deschide oricum”.
  await page.evaluate(() => { (window as unknown as { __scoate: () => void }).__scoate(); });
  await expect.poll(() => intreabaLaIesire(page)).toBe(true);
});

test('„Creează și deschide” cu muncă nesalvată întreabă înainte de a face proiectul: „Renunță” nu lasă unul gol (felia 3.Bv-2)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await scrierileCad(page);
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  await page.keyboard.press('Control+o');
  const proiecte = fereastra(page).locator('[data-proiect]');
  await expect(proiecte).toHaveCount(1);
  await fereastra(page).locator('#proiect-nou-nume').fill('Raft');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await page.getByTestId('proiecte-pleaca').locator('[data-buton="pleaca-renunta"]').click();
  // Lista recitită (fereastra redeschisă): niciun proiect gol.
  await page.keyboard.press('Escape');
  await expect(fereastra(page)).toHaveCount(0);
  await page.keyboard.press('Control+o');
  await expect(proiecte.first()).toBeVisible();
  await page.waitForTimeout(500);
  await expect(proiecte).toHaveCount(1);
});
