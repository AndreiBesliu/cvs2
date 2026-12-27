/**
 * Felia 15.C↑c (ADR 0370 §5): versiunile proiectului deschis, în fereastra „Proiectele”. Fiecare versiune păstrată are
 * revizia, clipa scrierii și acțiunea care a scris-o (în limba de acum); cea mai nouă e „cea de acum”. O versiune veche nu
 * se pune peste proiect: „Deschide ca proiect nou” o aduce alături, în listă. Partea pură e în
 * `test/unit/proiecte.versiuni.test.ts`. Fiecare test are browserul lui, deci bazele lui.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const fereastra = (page: Page) => page.getByTestId('dialog-proiecte');
const cartonase = (page: Page) => fereastra(page).locator('[data-proiect]');
const exact = (nume: string): RegExp => new RegExp(`^${nume.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const carton = (page: Page, nume: string) => cartonase(page).filter({ has: page.locator('.proiect-nume', { hasText: exact(nume) }) });
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const panou = (page: Page) => page.getByTestId('proiecte-versiuni');
const versiuni = (page: Page) => panou(page).locator('[data-versiune]');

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

async function deschideVersiunile(page: Page): Promise<void> {
  await deschideFereastra(page);
  await fereastra(page).locator('[data-buton="versiuni"]').click();
  await expect(panou(page)).toBeVisible();
}

/** Ce ține browserul: versiunile (cheia și textul) și notele lor din lista proiectelor (cheia și nota). */
async function inBaze(page: Page): Promise<{ versiuni: Array<{ cheie: [string, number]; text: string }>; note: Array<{ cheie: [string, number]; nota: unknown }> }> {
  return page.evaluate(async () => {
    const tot = async (baza: string, magazin: string): Promise<Array<{ cheie: [string, number]; valoare: unknown }>> => {
      const db = await new Promise<IDBDatabase>((ok, eroare) => {
        const r = indexedDB.open(baza);
        r.onsuccess = () => { ok(r.result); };
        r.onerror = () => { eroare(r.error); };
      });
      try {
        if (!db.objectStoreNames.contains(magazin)) return [];
        const m = db.transaction(magazin).objectStore(magazin);
        const cere = <T,>(r: IDBRequest<T>): Promise<T> => new Promise((ok, eroare) => {
          r.onsuccess = () => { ok(r.result); };
          r.onerror = () => { eroare(r.error); };
        });
        const [chei, valori] = await Promise.all([cere(m.getAllKeys()), cere(m.getAll())]);
        return chei.map((k, i) => ({ cheie: k as [string, number], valoare: valori[i] as unknown }));
      } finally {
        db.close();
      }
    };
    const v = await tot('cncvs2-proiecte', 'versiuni'), n = await tot('cncvs2-proiecte-lista', 'versiuni');
    return { versiuni: v.map((x) => ({ cheie: x.cheie, text: String(x.valoare) })), note: n.map((x) => ({ cheie: x.cheie, nota: x.valoare })) };
  });
}

const reviziile = async (page: Page, id = 'proiect'): Promise<number[]> => (await inBaze(page)).versiuni.filter((v) => v.cheie[0] === id).map((v) => v.cheie[1]);
const noteleLui = async (page: Page, id = 'proiect'): Promise<number[]> => (await inBaze(page)).note.filter((v) => v.cheie[0] === id).map((v) => v.cheie[1]);
/**
 * Ultima revizie păstrată în browser a proiectului de până acum (−∞ cât nu e niciuna). Citește doar baza versiunilor și n-o
 * creează (`inBaze` deschide și lista proiectelor, care înaintea primei salvări poate lipsi: deschisă de probă, ar ieși goală).
 */
const ultimaRevizie = (page: Page): Promise<number> => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase | null>((ok, eroare) => {
    const r = indexedDB.open('cncvs2-proiecte');
    r.onupgradeneeded = () => { r.transaction?.abort(); };
    r.onsuccess = () => { ok(r.result); };
    r.onerror = () => { if (r.error?.name === 'AbortError') ok(null); else eroare(r.error); };
  });
  if (!db) return -Infinity;
  try {
    if (!db.objectStoreNames.contains('versiuni')) return -Infinity;
    const chei = await new Promise<IDBValidKey[]>((ok, eroare) => {
      const q = db.transaction('versiuni').objectStore('versiuni').getAllKeys();
      q.onsuccess = () => { ok(q.result); };
      q.onerror = () => { eroare(q.error); };
    });
    return Math.max(-Infinity, ...chei.filter((k): k is [string, number] => Array.isArray(k) && k[0] === 'proiect').map((k) => k[1]));
  } finally {
    db.close();
  }
});

/**
 * Disc lent, anume: sfârșitul fiecărei scrieri în baza versiunilor vine cu 400 ms mai târziu. Așa, o acțiune care nu și-ar
 * aștepta versiunea s-ar strânge sigur cu cea de după ea (ordinea rea e forțată, nu așteptată de la ceas; felia 3.Bz).
 */
async function discLent(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const orig = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete')!;
    Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
      configurable: true,
      get() { return orig.get!.call(this) as unknown; },
      set(f: ((this: IDBTransaction, e: Event) => unknown) | null) {
        const tx = this as IDBTransaction;
        const lent = f !== null && tx.mode === 'readwrite' && tx.db.name === 'cncvs2-proiecte';
        orig.set!.call(this, lent ? function (this: IDBTransaction, e: Event) { setTimeout(() => { f.call(this, e); }, 400); } : f);
      },
    });
  });
}

/**
 * Face o acțiune și așteaptă versiunea ei. Cât o scriere e pe drum, cele cerute între timp se strâng într-una singură, cu
 * documentul cel mai nou (felia 3.Bv), deci două acțiuni repezi pot lăsa o singură versiune: o probă care numără versiunile
 * pe acțiuni așteaptă salvarea fiecăreia înaintea celei următoare (felia 3.Bz).
 */
async function cuVersiune(page: Page, fapta: () => Promise<unknown>): Promise<void> {
  const inainte = await ultimaRevizie(page);
  await fapta();
  await expect.poll(() => ultimaRevizie(page)).toBeGreaterThan(inainte);
}

test('versiunile proiectului deschis: cea mai nouă întâi, cu „cea de acum”, clipa scrierii și acțiunea care a scris-o', async ({ page }) => {
  const inainte = Date.now();
  await page.goto('/');
  await pornita(page);
  await cuVersiune(page, () => adauga(page, 'dreptunghi'));
  await cuVersiune(page, () => adauga(page, 'cerc'));
  await expect(randuri(page)).toHaveCount(2);
  await page.locator('[data-actiune="import.svg"]').focus();
  await cuVersiune(page, () => page.keyboard.press('Control+z'));
  await expect(randuri(page)).toHaveCount(1);

  await deschideVersiunile(page);
  // Fereastra a așteptat salvarea și nota ei: trei versiuni, în ordinea reviziilor, cea mai nouă sus.
  const rev = await reviziile(page);
  expect(rev).toHaveLength(3);
  await expect(versiuni(page)).toHaveCount(3);
  expect(await versiuni(page).evaluateAll((e) => e.map((x) => Number(x.getAttribute('data-versiune'))))).toEqual([...rev].sort((a, b) => b - a));
  await expect(panou(page).getByRole('heading')).toHaveText('Versiunile proiectului „Proiect 1”');

  // Acțiunea fiecăreia, cu numele ei din registru, în limba de acum.
  await expect(versiuni(page).locator('[data-versiune-actiune]')).toHaveText(['Anulează', 'Adaugă cerc', 'Adaugă dreptunghi']);
  // Clipa scrierii: fiecare rând are data lui, de acum (nu a deschiderii ferestrei: cresc odată cu reviziile).
  const clipe = await versiuni(page).locator('time').evaluateAll((e) => e.map((x) => Date.parse(x.getAttribute('datetime') ?? '')));
  expect(clipe).toHaveLength(3);
  for (const c of clipe) {
    expect(c).toBeGreaterThanOrEqual(inainte);
    expect(c).toBeLessThanOrEqual(Date.now());
  }
  expect(clipe[0]).toBeGreaterThanOrEqual(clipe[1] ?? Infinity);
  expect(clipe[1]).toBeGreaterThanOrEqual(clipe[2] ?? Infinity);
  // E chiar clipa ținută în nota fiecărei versiuni, nu a deschiderii ferestrei.
  const note = (await inBaze(page)).note.filter((n) => n.cheie[0] === 'proiect').sort((x, y) => y.cheie[1] - x.cheie[1]);
  expect(note.map((n) => n.cheie[1])).toEqual([...rev].sort((x, y) => y - x));
  expect(clipe).toEqual(note.map((n) => (n.nota as { la: number }).la));
  expect(note.map((n) => (n.nota as { actiune: string }).actiune)).toEqual(['istoric.anuleaza', 'document.adauga-cerc', 'document.adauga-dreptunghi']);
  await expect(versiuni(page).first().locator('time')).toHaveText(/\d/);

  // Doar cea mai nouă e „cea de acum”, și doar celelalte se pot deschide alături.
  await expect(versiuni(page).first()).toHaveAttribute('data-acum', '');
  await expect(versiuni(page).first().locator('[data-versiune-acum]')).toHaveText('cea de acum');
  await expect(panou(page).locator('[data-acum]')).toHaveCount(1);
  await expect(versiuni(page).first().locator('[data-buton="versiune-deschide"]')).toHaveCount(0);
  await expect(panou(page).locator('[data-buton="versiune-deschide"]')).toHaveCount(2);
  await expect(panou(page).locator('[data-buton="versiune-deschide"]').first()).toHaveText('Deschide ca proiect nou');

  // Butonul „Versiunile” le închide la loc și rămân închise (nu se citesc din nou); „Închide” al panoului, la fel.
  await expect(fereastra(page).locator('[data-buton="versiuni"]')).toHaveAttribute('aria-expanded', 'true');
  await fereastra(page).locator('[data-buton="versiuni"]').click();
  await expect(panou(page)).toHaveCount(0);
  // O recitire pornită de clic ar fi adus panoul înapoi până acum: bazele au fost citite încă o dată între timp.
  await inBaze(page);
  await page.evaluate(() => new Promise<void>((ok) => { requestAnimationFrame(() => { requestAnimationFrame(() => { ok(); }); }); }));
  await expect(panou(page)).toHaveCount(0);
  await expect(fereastra(page).locator('[data-buton="versiuni"]')).toHaveAttribute('aria-expanded', 'false');
  await fereastra(page).locator('[data-buton="versiuni"]').click();
  await expect(versiuni(page)).toHaveCount(3);
  await panou(page).locator('[data-buton="versiuni-inchide"]').click();
  await expect(panou(page)).toHaveCount(0);
});

test('o versiune veche se deschide alături, ca proiect nou: proiectul de acum rămâne neatins', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  await cuVersiune(page, () => adauga(page, 'dreptunghi'));
  await cuVersiune(page, () => adauga(page, 'cerc'));
  await expect(randuri(page)).toHaveCount(2);
  await deschideVersiunile(page);
  await expect(versiuni(page)).toHaveCount(2);
  const inainte = await inBaze(page);
  const [veche, noua] = inainte.versiuni.map((v) => v.cheie[1]).sort((a, b) => a - b) as [number, number];
  const textVechi = inainte.versiuni.find((v) => v.cheie[1] === veche)?.text ?? '';
  expect(JSON.parse(textVechi).rev).toBe(veche);

  await panou(page).locator(`[data-versiune="${veche}"] [data-buton="versiune-deschide"]`).click();
  const numeNou = `Proiect 1 (versiunea ${veche})`;
  await expect(fereastra(page).getByTestId('proiecte-stare')).toHaveText(`Versiunea ${veche} e acum proiectul „${numeNou}”. Proiectul „Proiect 1” a rămas cum era.`);
  // Proiectul nou e în listă, lângă cel de acum, care e tot cel deschis în filă.
  await expect(cartonase(page)).toHaveCount(2);
  await expect(carton(page, numeNou)).toHaveCount(1);
  await expect(carton(page, 'Proiect 1').locator('[data-deschis]')).toHaveCount(1);
  // Versiunile sunt doar ale proiectului deschis: celălalt n-are butonul.
  await expect(fereastra(page).locator('[data-buton="versiuni"]')).toHaveCount(1);
  await expect(carton(page, numeNou).locator('[data-buton="versiuni"]')).toHaveCount(0);

  // În baze: versiunile proiectului de acum, aceleași (cheile și octeții); proiectul nou are o singură versiune, chiar textul celei vechi.
  const dupa = await inBaze(page);
  expect(dupa.versiuni.filter((v) => v.cheie[0] === 'proiect')).toEqual(inainte.versiuni);
  const idNou = await carton(page, numeNou).getAttribute('data-proiect') ?? '';
  expect(idNou).toMatch(/^p[0-9a-f]{12}$/);
  expect(dupa.versiuni.filter((v) => v.cheie[0] === idNou)).toEqual([{ cheie: [idNou, veche], text: textVechi }]);

  // Aceeași versiune, încă o dată: un proiect nou, cu „(2)”; nimic nu se acoperă.
  await fereastra(page).locator('[data-buton="versiuni"]').click();
  await panou(page).locator(`[data-versiune="${veche}"] [data-buton="versiune-deschide"]`).click();
  await expect(carton(page, `${numeNou} (2)`)).toHaveCount(1);
  await expect(cartonase(page)).toHaveCount(3);
  expect(await reviziile(page)).toEqual([veche, noua]);

  // Fila are tot desenul de acum; deschis, proiectul nou are desenul versiunii vechi.
  await carton(page, numeNou).locator('[data-buton="deschide"]').click();
  await pornita(page);
  await expect(page).toHaveTitle(`${numeNou} · CNC Vector Studio`);
  await expect(randuri(page)).toHaveCount(1);
  await expect(randuri(page).first()).toContainText('dreptunghi');
  // Proiectul din care a venit, deschis din nou: tot cu cele două forme.
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="deschide"]').click();
  await pornita(page);
  await expect(randuri(page)).toHaveCount(2);
});

test('o versiune fără notă (scrisă înaintea listei versiunilor) se vede doar cu revizia; fără nicio versiune, panoul o spune', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  // Proiectul gol: nicio versiune.
  await deschideVersiunile(page);
  await expect(versiuni(page)).toHaveCount(0);
  await expect(panou(page).locator('[data-versiuni-gol]')).toHaveText('În proiect încă nu s-a desenat nimic, deci n-are nicio versiune păstrată.');
  await page.keyboard.press('Escape');
  await expect(fereastra(page)).toHaveCount(0);

  await cuVersiune(page, () => adauga(page, 'dreptunghi'));
  await cuVersiune(page, () => adauga(page, 'cerc'));
  await deschideVersiunile(page);
  await expect(versiuni(page)).toHaveCount(2);
  await page.keyboard.press('Escape');
  const [veche, noua] = (await reviziile(page)).sort((a, b) => a - b) as [number, number];
  // Nota versiunii vechi pleacă din bază, ca la o versiune scrisă de aplicația de dinainte; a celei noi se strică.
  await page.evaluate(async ([veche, noua]) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte-lista');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const tx = db.transaction('versiuni', 'readwrite');
    tx.objectStore('versiuni').delete(['proiect', veche]);
    tx.objectStore('versiuni').put({ la: 'ieri', actiune: '<b>x</b>' }, ['proiect', noua]);
    await new Promise<void>((ok, eroare) => {
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, [veche, noua] as const);

  await deschideVersiunile(page);
  await expect(versiuni(page)).toHaveCount(2);
  for (const r of [veche, noua]) {
    const rand = panou(page).locator(`[data-versiune="${r}"]`);
    await expect(rand.locator('[data-versiune-rev]')).toHaveText(`Versiunea ${r}`);
    await expect(rand.locator('time')).toHaveCount(0);
    await expect(rand.locator('[data-versiune-actiune]')).toHaveCount(0);
  }
  // Tot se poate deschide alături.
  await expect(panou(page).locator(`[data-versiune="${veche}"] [data-buton="versiune-deschide"]`)).toBeEnabled();
});

test('o versiune care nu mai e păstrată sau nu trece de ușa documentului își spune refuzul; nimic nu intră în listă', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  await cuVersiune(page, () => adauga(page, 'dreptunghi'));
  await cuVersiune(page, () => adauga(page, 'cerc'));
  await page.locator('[data-actiune="import.svg"]').focus();
  await cuVersiune(page, () => page.keyboard.press('Control+z'));
  await expect(randuri(page)).toHaveCount(1);
  await deschideVersiunile(page);
  await expect(versiuni(page)).toHaveCount(3);
  const [prima, a_doua] = (await reviziile(page)).sort((a, b) => a - b) as [number, number, number];
  // Cu panoul deschis, prima versiune pleacă din bază, iar a doua nu mai e un document.
  await page.evaluate(async ([prima, a_doua]) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const tx = db.transaction('versiuni', 'readwrite');
    tx.objectStore('versiuni').delete(['proiect', prima]);
    tx.objectStore('versiuni').put('{"schema":1,"nu":"e un document"}', ['proiect', a_doua]);
    await new Promise<void>((ok, eroare) => {
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, [prima, a_doua] as const);
  const inainte = await inBaze(page);

  await panou(page).locator(`[data-versiune="${prima}"] [data-buton="versiune-deschide"]`).click();
  await expect(fereastra(page).locator('.proiecte-eroare')).toHaveText(`Versiunea ${prima} nu mai e păstrată.`);
  await expect(cartonase(page)).toHaveCount(1);

  await fereastra(page).locator('[data-buton="versiuni"]').click();
  await expect(versiuni(page)).toHaveCount(2);
  await panou(page).locator(`[data-versiune="${a_doua}"] [data-buton="versiune-deschide"]`).click();
  await expect(fereastra(page).locator('.proiecte-eroare')).toHaveText(new RegExp(`^Versiunea ${a_doua} nu se deschide: .{5,}$`));
  await expect(fereastra(page).getByTestId('proiecte-stare')).toHaveText('');
  await expect(cartonase(page)).toHaveCount(1);
  expect(await inBaze(page)).toEqual(inainte);
});

test('notele se țin cât versiunile: după mai mult de 20 de salvări, 20 de versiuni și notele lor, pe aceleași revizii', async ({ page }) => {
  // 24 de salvări, fiecare așteptată pe discul încetinit: ~25 s în CI.
  test.setTimeout(90_000);
  await discLent(page);
  await page.goto('/');
  await pornita(page);
  await cuVersiune(page, () => adauga(page, 'dreptunghi'));
  await page.locator('[data-actiune="import.svg"]').focus();
  // Anulează și refă, pe rând: fiecare scrie o versiune nouă.
  for (let i = 0; i < 12; i++) {
    await cuVersiune(page, () => page.keyboard.press('Control+z'));
    await expect(randuri(page)).toHaveCount(0);
    await cuVersiune(page, () => page.keyboard.press('Control+Shift+z'));
    await expect(randuri(page)).toHaveCount(1);
  }
  await expect.poll(async () => (await reviziile(page)).length).toBe(20);
  await expect.poll(async () => {
    const [v, n] = await Promise.all([reviziile(page), noteleLui(page)]);
    return JSON.stringify(n) === JSON.stringify(v);
  }).toBe(true);
  await deschideVersiunile(page);
  await expect(versiuni(page)).toHaveCount(20);
  // Toate cele 20 au acțiunea lor: una da, una nu, Reface și Anulează.
  await expect(versiuni(page).locator('[data-versiune-actiune]')).toHaveText(Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? 'Reface' : 'Anulează')));
  await expect(panou(page).locator('[data-versiuni-nota]')).toContainText('ultimele 20');
});

test('un proiect șters de tot își ia și notele versiunilor', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  await cuVersiune(page, () => adauga(page, 'dreptunghi'));
  // Un al doilea proiect, cu o versiune și nota ei.
  await deschideFereastra(page);
  await fereastra(page).locator('#proiect-nou-nume').fill('De șters');
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await pornita(page);
  await expect(page).toHaveTitle('De șters · CNC Vector Studio');
  await adauga(page, 'cerc');
  await deschideFereastra(page);
  const idSters = await carton(page, 'De șters').getAttribute('data-proiect') ?? '';
  await expect.poll(async () => (await noteleLui(page, idSters)).length).toBe(1);
  // Înapoi pe primul proiect; al doilea, șters, apoi șters de tot.
  await carton(page, 'Proiect 1').locator('[data-buton="deschide"]').click();
  await pornita(page);
  await expect(page).toHaveTitle('Proiect 1 · CNC Vector Studio');
  await deschideFereastra(page);
  await carton(page, 'De șters').locator('[data-buton="sterge"]').click();
  const sterse = fereastra(page).getByTestId('proiecte-sterse');
  await sterse.locator('summary').click();
  await sterse.locator('[data-buton="sterge-de-tot"]').click();
  await sterse.locator('[data-buton="da-sterge"]').click();
  await expect(sterse).toHaveCount(0);
  const b = await inBaze(page);
  expect(b.versiuni.filter((v) => v.cheie[0] === idSters)).toEqual([]);
  expect(b.note.filter((v) => v.cheie[0] === idSters)).toEqual([]);
  // Notele celuilalt proiect au rămas.
  expect(b.note.filter((v) => v.cheie[0] === 'proiect')).toHaveLength(1);
});

test('în engleză, acțiunile și panoul sunt în engleză', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-US' });
  const page = await context.newPage();
  await page.goto('/');
  await pornita(page);
  await cuVersiune(page, () => adauga(page, 'dreptunghi'));
  await page.locator('[data-actiune="import.svg"]').focus();
  await cuVersiune(page, () => page.keyboard.press('Control+z'));
  await expect(randuri(page)).toHaveCount(0);
  await deschideFereastra(page);
  await fereastra(page).locator('[data-buton="versiuni"]').click();
  await expect(panou(page).getByRole('heading')).toHaveText('Versions of the project “Project 1”');
  await expect(versiuni(page).locator('[data-versiune-actiune]')).toHaveText(['Undo', 'Add rectangle']);
  await expect(versiuni(page).first().locator('[data-versiune-acum]')).toHaveText('the current one');
  await expect(panou(page).locator('[data-buton="versiune-deschide"]')).toHaveText('Open as a new project');
  const veche = Math.min(...await reviziile(page));
  await panou(page).locator('[data-buton="versiune-deschide"]').click();
  await expect(carton(page, `Project 1 (version ${veche})`)).toHaveCount(1);
  await context.close();
});

for (const latime of [390, 360, 320]) {
  test(`pe telefon (${latime} px), cu fontul lat și un nume lung, panoul versiunilor nu iese din fereastră`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: 700 });
    await page.addInitScript(() => { document.documentElement.style.setProperty('--font', 'Verdana, "DejaVu Sans", sans-serif'); });
    await page.goto('/');
    await pornita(page);
    await cuVersiune(page, () => adauga(page, 'dreptunghi'));
    await cuVersiune(page, () => adauga(page, 'cerc'));
    await deschideFereastra(page);
    await carton(page, 'Proiect 1').locator('[data-buton="redenumeste"]').click();
    const camp = fereastra(page).locator('[data-proiect="proiect"] input[data-camp="nume"]');
    await camp.fill('Dulapul cel mare din sufragerie, varianta a treia, cu sertare');
    await camp.press('Enter');
    await expect(camp).toHaveCount(0);
    await fereastra(page).locator('[data-buton="versiuni"]').click();
    await expect(versiuni(page)).toHaveCount(2);
    const iesite = await fereastra(page).locator('.dialog-cutie').evaluate((el) => {
      const c = el.getBoundingClientRect();
      const rele: string[] = [];
      if (c.left < 0 || c.right > innerWidth + 0.5) rele.push(`cutia: ${c.left}…${c.right}`);
      if (el.scrollWidth > el.clientWidth + 1) rele.push(`cutia se derulează în lat: ${el.scrollWidth} > ${el.clientWidth}`);
      const p = el.querySelector<HTMLElement>('[data-testid="proiecte-versiuni"]');
      if (!p) return ['panoul lipsește'];
      const cp = p.getBoundingClientRect();
      for (const x of p.querySelectorAll<HTMLElement>('h4, p, li, strong, time, span, button')) {
        const r = x.getBoundingClientRect();
        if (r.width === 0) rele.push(`${x.tagName} fără lățime`);
        if (r.left < cp.left - 0.5 || r.right > cp.right + 0.5) rele.push(`${x.tagName} „${(x.textContent ?? '').slice(0, 30)}”: ${r.left}…${r.right} în ${cp.left}…${cp.right}`);
      }
      return rele;
    });
    expect(iesite).toEqual([]);
    // Butonul unei versiuni se poate apăsa și aici: versiunea veche intră în listă.
    await panou(page).locator('[data-buton="versiune-deschide"]').click();
    await expect(cartonase(page)).toHaveCount(2);
  });
}
