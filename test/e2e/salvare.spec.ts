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
/** Ca `tineVersiunile`, pe orice magazin al unei baze. */
const tine = (page: Page, baza: string, magazin: string): Promise<void> => page.evaluate(async ({ baza, magazin }) => {
  const db = await new Promise<IDBDatabase>((ok, eroare) => {
    const r = indexedDB.open(baza);
    r.onsuccess = () => { ok(r.result); };
    r.onerror = () => { eroare(r.error); };
  });
  let liber = false;
  (window as unknown as { __elibereaza: () => void }).__elibereaza = () => { liber = true; };
  const st = db.transaction(magazin, 'readwrite').objectStore(magazin);
  const viu = (): void => { if (liber) { db.close(); return; } st.get('nimic').onsuccess = viu; };
  viu();
}, { baza, magazin });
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

test('o scriere strânsă din mai multe schimbări care cade intră în jurnal o singură dată', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await tineVersiunile(page);
  await adauga(page, 'cerc');
  await adauga(page, 'cerc');
  await adauga(page, 'cerc');
  await adauga(page, 'cerc');
  await scrierileCad(page);
  await elibereaza(page);
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  const caderile = (): Promise<number> => page.evaluate(() => (JSON.parse(localStorage.getItem('cncvs2.jurnalErori.v1') ?? '[]') as Array<{ tip: string }>).filter((x) => x.tip === 'salvare').length);
  // Două scrieri: cea pornită și cea strânsă din celelalte trei schimbări.
  await expect.poll(caderile).toBe(2);
  await page.waitForTimeout(500);
  expect(await caderile()).toBe(2);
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

for (const gest of ['clic', 'tastă'] as const) {
test(`„Deschide oricum” oprit de alt \`beforeunload\`: fila rămâne pe proiectul ei, cu adresa lui, și încă întreabă (felia 3.Bv-2; ${gest})`, async ({ page }) => {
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
  // Fila a rămas: abia un gest al omului pe ea o spune (felia 3.Bv-3), atunci adresa și proiectul filei se pun la loc.
  if (gest === 'clic') await fereastra(page).locator('#proiecte-titlu').click();
  else await page.keyboard.press('Shift');
  await expect.poll(() => page.evaluate(() => location.hash)).toBe(adresa);
  expect(await page.evaluate(() => sessionStorage.getItem('cncvs2.proiect'))).not.toBe(id);
  await expect(randuri(page)).toHaveCount(2);
  // Aplicația însăși întreabă din nou (fără celălalt ascultător), deși omul apăsase „Deschide oricum”.
  await page.evaluate(() => { (window as unknown as { __scoate: () => void }).__scoate(); });
  await expect.poll(() => intreabaLaIesire(page)).toBe(true);
});
}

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

test('„Creează și deschide” lent, după „Deschide oricum”: acordul de plecare ține până pleacă pagina, fără întrebare (felia 3.Bv-3)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await scrierileCad(page);
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  const intrebari: string[] = [];
  page.on('dialog', (d) => { intrebari.push(d.type()); void d.dismiss(); });
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('#proiect-nou-nume').fill('Raft');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  // Lista proiectelor ține ocupată: proiectul nou se face abia după eliberare, mai târziu de o secundă.
  await tine(page, 'cncvs2-proiecte-lista', 'proiecte');
  await page.getByTestId('proiecte-pleaca').locator('[data-buton="pleaca-da"]').click();
  await page.waitForTimeout(2500);
  await elibereaza(page);
  await expect(randuri(page)).toHaveCount(0);
  expect(intrebari).toEqual([]);
});

/** Un al doilea proiect („Raft”), apoi înapoi la primul; întoarce id-ul lui. */
async function alDoileaProiect(page: Page): Promise<string> {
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
  return id;
}

test('o salvare care nu se mai termină nu ține „Deschide” ocupat: după câteva secunde se întreabă (felia 3.Bv-3)', async ({ page }) => {
  const id = await alDoileaProiect(page);
  // Scrierea nu se mai termină niciodată (ca IndexedDB blocat), dar citirile merg.
  await page.evaluate(() => {
    const vechi = IDBObjectStore.prototype.openCursor;
    IDBObjectStore.prototype.openCursor = function (this: IDBObjectStore, ...a: Parameters<typeof vechi>) {
      if (this.name === 'versiuni' && this.transaction.mode === 'readwrite') return {} as ReturnType<typeof vechi>;
      return vechi.apply(this, a);
    };
  });
  await adauga(page, 'cerc');
  await page.keyboard.press('Control+o');
  await fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`).click();
  await expect(page.getByTestId('proiecte-pleaca')).toBeVisible({ timeout: 8000 });
});

test('reîncărcarea oprită fără muncă nesalvată lasă butoanele ferestrei folosibile (felia 3.Bv-3)', async ({ page }) => {
  const id = await alDoileaProiect(page);
  await page.evaluate(() => { window.addEventListener('beforeunload', (e) => { e.preventDefault(); e.returnValue = ''; }); });
  const intrebari: string[] = [];
  page.on('dialog', (d) => { intrebari.push(d.type()); void d.dismiss(); });
  await page.keyboard.press('Control+o');
  await fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`).click();
  await expect.poll(() => intrebari).toEqual(['beforeunload']);
  await expect(fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`)).toBeEnabled();
});

test('Ctrl+S cu fereastra „Proiectele” deja deschisă aduce panoul salvării (felia 3.Bv-3)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await page.keyboard.press('Control+o');
  await expect(fereastra(page).locator('[data-proiect]').first()).toBeVisible();
  await page.keyboard.press('Control+s');
  await expect(page.getByTestId('proiecte-fisier')).toBeVisible();
});

test('Ctrl+S repetat, cu fereastra deschisă, aduce panoul de fiecare dată (felia 3.Bv-3)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await page.keyboard.press('Control+o');
  await expect(fereastra(page).locator('[data-proiect]').first()).toBeVisible();
  const panou = page.getByTestId('proiecte-fisier');
  for (let k = 0; k < 2; k++) {
    await page.keyboard.press('Control+s');
    await expect(panou).toBeVisible();
    await panou.locator('[data-buton="fisier-renunta"]').click();
    await expect(panou).toHaveCount(0);
  }
});

test('proiectul nou care nu se poate face ia înapoi acordul de plecare (felia 3.Bv-3)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await scrierileCad(page);
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('#proiect-nou-nume').fill('Raft');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await page.evaluate(() => {
    const vechi = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...a: Parameters<typeof vechi>) {
      if (this.name === 'proiecte') throw new DOMException('discul e plin (probă)', 'QuotaExceededError');
      return vechi.apply(this, a);
    };
  });
  await page.getByTestId('proiecte-pleaca').locator('[data-buton="pleaca-da"]').click();
  await expect(fereastra(page).getByRole('alert').first()).toBeVisible();
  expect(await intreabaLaIesire(page)).toBe(true);
});

/** Bucata textului salvat nu mai e de găsit (ca după o publicare care i-a schimbat numele real). */
const textulVersiunii = (p: Page, rev: number): Promise<string> => p.evaluate(async (r) => {
  const db = await new Promise<IDBDatabase>((ok) => { const c = indexedDB.open('cncvs2-proiecte', 1); c.onsuccess = () => { ok(c.result); }; });
  const t = await new Promise<string>((ok) => { const c = db.transaction('versiuni').objectStore('versiuni').get(['proiect', r]); c.onsuccess = () => { ok(c.result as string); }; });
  db.close();
  return t;
}, rev);
/** Forma canonică, scrisă din nou în probă (chei ordonate, fără `undefined`). */
const canonic = (x: unknown): string => {
  if (Array.isArray(x)) return `[${x.map(canonic).join(',')}]`;
  if (x !== null && typeof x === 'object') {
    const o = x as Record<string, unknown>;
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonic(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(x);
};

const faraBucata = async (p: Page): Promise<void> => { await p.route(/textDocument/, (r) => r.abort()); };

test('fila care preia scrierea salvează și fără bucata textului (felia 3.Bv-4)', async ({ page, context }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  const b = await context.newPage();
  await faraBucata(b);
  await b.goto('/');
  await expect(banda(b)).toContainText('doar te uiți');
  await page.close();
  await expect(banda(b)).toHaveCount(0);
  await expect(b.locator('[data-actiune="import.svg"]')).toBeEnabled();
  await adauga(b, 'cerc');
  await expect.poll(() => versiuni(b)).toEqual([1, 2]);
  await expect(banda(b)).toHaveCount(0);
  const t = await textulVersiunii(b, 2);
  expect(t).toBe(canonic(JSON.parse(t)));
  await b.reload();
  await expect(randuri(b)).toHaveCount(2);
});

/** Versiunea 1 salvată primește revizia `rev` (de pe o altă pagină a aceleiași origini, fără aplicația pornită). */
async function puneRevizia(page: Page, rev: number): Promise<void> {
  await page.goto('/config.json');
  await page.evaluate(async (rev) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const st = db.transaction('versiuni', 'readwrite').objectStore('versiuni');
    await new Promise<void>((ok) => {
      const r = st.get(['proiect', 1]);
      r.onsuccess = () => {
        st.put((r.result as string).replace('"rev":1,', `"rev":${rev},`), ['proiect', rev]);
        st.delete(['proiect', 1]).onsuccess = () => { ok(); };
      };
    });
    db.close();
  }, rev);
}

for (const bucata of ['cu', 'fără']) test(`${bucata} bucata textului, o versiune peste 2⁵² revizii nu se scrie, cu motivul pe înțeles (felia 3.Bv-5)`, async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await puneRevizia(page, 2 ** 52);
  if (bucata === 'fără') await faraBucata(page);
  await page.goto('/');
  await expect(randuri(page)).toHaveCount(1);
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('prea multe revizii');
  expect(await versiuni(page)).toEqual([2 ** 52]);
});

/** „Creează și deschide” cu muncă nesalvată, lista ținută ocupată, apoi „Deschide oricum”: proiectul nou e încă pe drum. */
async function creeazaLentOricum(page: Page): Promise<string[]> {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await scrierileCad(page);
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  const intrebari: string[] = [];
  page.on('dialog', (d) => { intrebari.push(d.type()); void d.dismiss(); });
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('#proiect-nou-nume').fill('Raft');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await tine(page, 'cncvs2-proiecte-lista', 'proiecte');
  await page.getByTestId('proiecte-pleaca').locator('[data-buton="pleaca-da"]').click();
  return intrebari;
}

test('fereastra închisă înaintea proiectului nou: nu se mai pleacă, iar ce s-a desenat apoi rămâne (felia 3.Bv-4)', async ({ page }) => {
  const intrebari = await creeazaLentOricum(page);
  await page.keyboard.press('Escape');
  await expect(fereastra(page)).toHaveCount(0);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(3);
  const adresa = await page.evaluate(() => location.hash);
  await elibereaza(page);
  await page.waitForTimeout(3000);
  await expect(randuri(page)).toHaveCount(3);
  expect(await page.evaluate(() => location.hash)).toBe(adresa);
  expect(intrebari).toEqual([]);
  expect(await intreabaLaIesire(page)).toBe(true);
});

for (const gest of ['clic', 'tastă']) test(`un gest al omului după „Deschide oricum” ia acordul înapoi: browserul întreabă înainte de plecare (felia 3.Bv-4; ${gest})`, async ({ page }) => {
  const intrebari = await creeazaLentOricum(page);
  if (gest === 'clic') await fereastra(page).locator('#proiecte-titlu').click();
  else await page.keyboard.press('Shift');
  await elibereaza(page);
  await expect.poll(() => intrebari).toEqual(['beforeunload']);
  await expect(randuri(page)).toHaveCount(2);
});

test('„Creează și deschide” oprit de alt `beforeunload` lasă butoanele ferestrei folosibile (felia 3.Bv-4)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await page.evaluate(() => { window.addEventListener('beforeunload', (e) => { e.preventDefault(); e.returnValue = ''; }); });
  const intrebari: string[] = [];
  page.on('dialog', (d) => { intrebari.push(d.type()); void d.dismiss(); });
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('#proiect-nou-nume').fill('Raft');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect.poll(() => intrebari).toEqual(['beforeunload']);
  await expect(fereastra(page).locator('[data-buton="creeaza"]')).toBeEnabled();
  await expect(fereastra(page).locator('[data-buton="deschide"]').first()).toBeEnabled();
});

/**
 * Salvarea ținută pe loc fără să țină baza ocupată: bucata textului întârziată, iar termenul ei de 2 s (felia 3.Bv-5)
 * împins departe. Întoarce funcția care o lasă să vină.
 */
async function tineBucata(page: Page): Promise<() => void> {
  let lasa = (): void => undefined;
  const asteapta = new Promise<void>((r) => { lasa = () => { r(); }; });
  await page.route(/textDocument/, async (r) => { await asteapta; await r.continue(); });
  await page.evaluate(() => {
    const vechi = window.setTimeout.bind(window) as (f: TimerHandler, ms?: number, ...a: unknown[]) => number;
    window.setTimeout = ((f: TimerHandler, ms?: number, ...a: unknown[]) => vechi(f, ms === 2000 ? 600_000 : ms, ...a)) as typeof window.setTimeout;
  });
  return lasa;
}

test('întrebarea de la 3 s se închide singură când salvarea se termină, iar „Deschide” pleacă (felia 3.Bv-5)', async ({ page }) => {
  // Două proiecte, așteptarea de 3 s și o reîncărcare: peste 15 s sub încărcare.
  test.setTimeout(90_000);
  const id = await alDoileaProiect(page);
  const lasa = await tineBucata(page);
  await adauga(page, 'cerc');
  await page.keyboard.press('Control+o');
  await fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`).click();
  await expect(page.getByTestId('proiecte-pleaca')).toBeVisible({ timeout: 8000 });
  lasa();
  await expect(page).toHaveURL(new RegExp(`#proiect=${id}$`));
  // „Raft” e gol: fila a trecut pe el.
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  await expect(randuri(page)).toHaveCount(0);
});

test('„Renunță” la întrebarea de la 3 s: salvarea terminată apoi nu mai mută fila (felia 3.Bv-5)', async ({ page }) => {
  test.setTimeout(90_000);
  const id = await alDoileaProiect(page);
  const lasa = await tineBucata(page);
  await adauga(page, 'cerc');
  const adresa = await page.evaluate(() => location.hash);
  await page.keyboard.press('Control+o');
  await fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`).click();
  await page.getByTestId('proiecte-pleaca').locator('[data-buton="pleaca-renunta"]').click({ timeout: 8000 });
  lasa();
  await expect.poll(() => versiuni(page), { timeout: 20_000 }).toHaveLength(2);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => location.hash)).toBe(adresa);
  await expect(randuri(page)).toHaveCount(2);
});

test('bucata textului care nu răspunde deloc nu oprește salvarea (felia 3.Bv-5)', async ({ page }) => {
  await page.route(/textDocument/, () => { /* nu răspunde niciodată */ });
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page), { timeout: 12_000 }).toEqual([1]);
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page), { timeout: 12_000 }).toEqual([1, 2]);
  await expect(banda(page)).toHaveCount(0);
});

test('fereastra închisă cât „Deschide” așteaptă salvarea: fila nu pleacă (felia 3.Bv-5)', async ({ page }) => {
  // Două proiecte, apoi salvarea ținută: peste 15 s sub încărcare.
  test.setTimeout(90_000);
  const id = await alDoileaProiect(page);
  const lasa = await tineBucata(page);
  await adauga(page, 'cerc');
  const adresa = await page.evaluate(() => location.hash);
  await page.keyboard.press('Control+o');
  await fereastra(page).locator(`[data-proiect="${id}"] [data-buton="deschide"]`).click();
  await page.keyboard.press('Escape');
  await expect(fereastra(page)).toHaveCount(0);
  lasa();
  await expect.poll(() => versiuni(page), { timeout: 20_000 }).toHaveLength(2);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => location.hash)).toBe(adresa);
  await expect(randuri(page)).toHaveCount(2);
});

test('planșa căzută în ErrorBoundary, cu muncă nesalvată: fila tot întreabă la plecare (felia 3.Bv-5)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await scrierileCad(page);
  await adauga(page, 'cerc');
  await expect(banda(page)).toContainText('Salvarea n-a mers');
  // Randarea următoare cade: formatarea numerelor din planșă aruncă.
  await page.evaluate(() => {
    Number.prototype.toFixed = () => { throw new Error('probă: randare căzută'); };
    Object.defineProperty(Intl.NumberFormat.prototype, 'format', { configurable: true, get: () => { throw new Error('probă: randare căzută'); } });
  });
  await randuri(page).first().click();
  await expect(page.getByRole('alert').getByRole('heading')).toHaveText('Ceva n-a mers');
  expect(await intreabaLaIesire(page)).toBe(true);
});

test('fereastra închisă fără niciun gest al omului (de aplicație) ia și ea acordul de plecare înapoi (felia 3.Bv-4)', async ({ page }) => {
  await creeazaLentOricum(page);
  // Un clic făcut din program: fără `pointerdown` și fără tastă, deci doar închiderea ferestrei poate lua acordul.
  await page.evaluate(() => { document.querySelector<HTMLElement>('[data-testid="dialog-proiecte"] .butoane [data-buton="inchide"]')?.click(); });
  await expect(fereastra(page)).toHaveCount(0);
  expect(await intreabaLaIesire(page)).toBe(true);
  await elibereaza(page);
});

/** Proiectul implicit (cu un cerc), plus „Raft” și „Masa”, goale; fila rămâne pe cel implicit. */
async function treiProiecte(page: Page): Promise<[string, string]> {
  const raft = await alDoileaProiect(page);
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('#proiect-nou-nume').fill('Masa');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(fereastra(page)).toHaveCount(0);
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  const masa = await page.evaluate(() => location.hash.slice('#proiect='.length));
  await page.keyboard.press('Control+o');
  await fereastra(page).locator('[data-proiect="proiect"] [data-buton="deschide"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
  return [raft, masa];
}

/** Fiecare `treciPeProiect` scrie întâi proiectul cerut în `sessionStorage`: cererile, în ordine. */
async function spion(page: Page): Promise<string[]> {
  const cereri: string[] = [];
  await page.exposeFunction('__cerere', (v: string) => { cereri.push(v); });
  await page.evaluate(() => {
    const vechi = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, k: string, v: string) {
      if (k === 'cncvs2.proiect' && this === sessionStorage) void (window as unknown as { __cerere: (v: string) => Promise<void> }).__cerere(v);
      vechi.call(this, k, v);
    };
  });
  return cereri;
}

for (const fel of ['„Deschide” pe alt proiect', '„Creează și deschide”']) test(`întrebarea veche pentru „Raft” nu mai pleacă după ${fel} (felia 3.Bv-6)`, async ({ page }) => {
  // Trei proiecte, așteptarea de 3 s și o reîncărcare: peste 15 s sub încărcare.
  test.setTimeout(90_000);
  const [raft, masa] = await treiProiecte(page);
  const lasa = await tineBucata(page);
  await adauga(page, 'cerc');
  await page.keyboard.press('Control+o');
  await fereastra(page).locator(`[data-proiect="${raft}"] [data-buton="deschide"]`).click();
  await expect(page.getByTestId('proiecte-pleaca')).toBeVisible({ timeout: 10_000 });
  if (fel === '„Creează și deschide”') {
    await fereastra(page).locator('#proiect-nou-nume').fill('Zebra');
    await fereastra(page).locator('[data-buton="creeaza"]').click();
  } else {
    await fereastra(page).locator(`[data-proiect="${masa}"] [data-buton="deschide"]`).click();
  }
  const cereri = await spion(page);
  // Salvarea se termină în cele 3 s ale cererii noi.
  lasa();
  if (fel === '„Creează și deschide”') {
    await expect(page).not.toHaveURL(/#proiect=proiect$/, { timeout: 20_000 });
    await expect(page.locator('[data-actiune="import.svg"]')).toBeEnabled();
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => location.hash)).not.toBe(`#proiect=${raft}`);
    await page.keyboard.press('Control+o');
    await expect(fereastra(page).locator('.proiect').filter({ hasText: 'Zebra' })).toHaveCount(1);
  } else {
    await expect(page).toHaveURL(new RegExp(`#proiect=${masa}$`), { timeout: 20_000 });
    await page.waitForTimeout(1500);
    await expect(page).toHaveURL(new RegExp(`#proiect=${masa}$`));
  }
  // Nicio trecere pe „Raft”, nici măcar urmată de alta.
  expect(cereri).not.toContain(raft);
});

test('revizia 2⁵² e cea mai mare care se scrie (felia 3.Bv-6)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([1]);
  await puneRevizia(page, 2 ** 52 - 1);
  await page.goto('/');
  await expect(randuri(page)).toHaveCount(1);
  await adauga(page, 'cerc');
  await expect.poll(() => versiuni(page)).toEqual([2 ** 52 - 1, 2 ** 52]);
  await expect(banda(page)).toHaveCount(0);
});
