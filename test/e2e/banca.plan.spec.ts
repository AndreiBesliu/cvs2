/**
 * Câte găuri merg la banca de burghie și în câte coborâri, spus în fereastra exportului înainte de Exportă (ADR 0309 §3, felia
 * 17.C↑e-2). Un șir de cinci găuri Ø5 la 32 mm (piesa pusă de două ori pe foaie), cu o bancă de cinci burghie Ø5 la 32 mm:
 * pe hârtie, zece găuri, câte o coborâre pe copie, deci două. Fereastra o spune lângă post, iar programul descărcat (grblHAL)
 * are exact atâtea coborâri. Schimbate în fereastră, freza (Ø4: găurile merg în elice) sau adâncimea (peste cât încape sub
 * bancă) se văd pe loc; o bancă cu greșeli e spusă ca greșeală.
 */
import { test, expect, type Download, type Page } from '@playwright/test';

test.use({ locale: 'ro-RO' });

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const XS = [30, 62, 94, 126, 158];
const DOC = {
  schema: 13, rev: 1,
  piese: [{
    id: 'p',
    radacina: {
      tip: 'grup', id: 'r', matrice: I,
      copii: XS.map((x, k) => ({ tip: 'element', id: `c${k}`, matrice: { ...I, e: x, f: 30 }, forma: { tip: 'cerc', raza: 2.5 } })),
    },
    operatii: [{
      id: 'g', tip: 'gaurire', noduri: XS.map((_, k) => `c${k}`), scula: { numar: 1, nume: 'plata', diametru: 5 }, latura: 'interior',
      sens: 'urcare', adancime: 12, pas: 6, urechi: null, rampa: null, intrari: null, colturi: null,
    }],
  }],
  foi: [{
    id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 18 },
    instante: [{ id: 'i', piesa: 'p', x: 0, y: 0, rotire: 0 }, { id: 'j', piesa: 'p', x: 0, y: 100, rotire: 0 }],
  }],
};
const burghiu = (n: number, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  numar: n, dx: 32 * (n - 1), dy: 0, dz: -19, diametru: 5, unghi: 118, coboara: `M64 P${n}`, ridica: `M65 P${n}`, ...extra,
});
const BANCA = { v: 1, pornita: true, pauza: 0.5, pornire: '', oprire: '', burghie: [1, 2, 3, 4, 5].map((n) => burghiu(n)) };

async function scrieVersiune(page: Page, doc: { rev: number }): Promise<void> {
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.evaluate(async (d) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(JSON.stringify(d), ['proiect', d.rev]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, doc);
}
const text = async (d: Download): Promise<string> => (await d.createReadStream()).toArray().then((b) => Buffer.concat(b).toString('utf8'));

async function deschide(page: Page, banca: unknown): Promise<ReturnType<Page['locator']>> {
  await page.addInitScript((b) => { localStorage.setItem('cncvs2.banca', JSON.stringify(b)); }, banca);
  await page.goto('/');
  await scrieVersiune(page, DOC);
  await page.reload();
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(2);
  await page.locator('[data-actiune="export.gcode"]').click();
  return page.locator('[data-fisa="op"][data-operatie="p/g"]');
}

test('fereastra spune câte găuri merg la bancă și în câte coborâri, ca programul; freza și adâncimea, pe loc', async ({ page }) => {
  const rand = await deschide(page, BANCA);
  const plan = page.locator('[data-nota="banca-plan"]');
  await expect(plan).toHaveText('10 găuri merg la bancă, în 2 coborâri.');
  // Programul (grblHAL) coboară burghiele de două ori, câte cinci.
  await page.locator('[data-camp="post"]').selectOption('grblhal');
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const program = await text(await d);
  expect(program.match(/^M64 P1$/gm)?.length).toBe(2);
  expect(program.match(/^M64 P5$/gm)?.length).toBe(2);
  // Freza Ø4: cercurile Ø5 merg în elice, nu la bancă.
  await rand.locator('[data-camp="diametru"]').fill('4');
  await expect(plan).toHaveText(/^Nicio gaură nu merge la bancă/);
  await rand.locator('[data-camp="diametru"]').fill('5');
  await expect(plan).toHaveText('10 găuri merg la bancă, în 2 coborâri.');
  // Vârful burghiului e la 19 mm sub ax: o gaură mai adâncă de 19 ar duce scula din ax în material, deci rămâne frezei. Cu
  // supracursa de 1,5 și bifa tăieturilor cât foaia (pusă implicit), gaura de 18 (cât foaia) se taie la 19,5.
  await rand.locator('[data-camp="adancime"]').fill('18');
  await expect(plan).toHaveText('10 găuri merg la bancă, în 2 coborâri.');
  await page.locator('[data-camp="supracursa"]').fill('1,5');
  await expect(page.locator('[data-camp="supracursa-prin-foaie"]')).toBeChecked();
  await expect(plan).toHaveText(/^Nicio gaură nu merge la bancă/);
  await page.locator('[data-camp="supracursa-prin-foaie"]').uncheck();
  await expect(plan).toHaveText('10 găuri merg la bancă, în 2 coborâri.');
});

test('o bancă cu greșeli: avertismentul lângă post, nu numărul', async ({ page }) => {
  await deschide(page, { ...BANCA, burghie: [burghiu(1, { coboara: 'M30' })] });
  await expect(page.locator('[data-nota="banca-gresita"]')).toContainText('Banca de burghie are o greșeală');
  await expect(page.locator('[data-nota="banca-plan"]')).toHaveCount(0);
});
