/**
 * Felia 28.9↑s-3 (ADR 0297, S3): proba în aer, din fereastra „Exportă”. Bifată în „Mașina și fișierul”, programul descărcat e
 * cel adevărat cu fiecare Z urcat cu N mm (implicit 20), cu „-aer” în nume și antetul `(PROBA IN AER +N mm: NU TAIE)`;
 * Rezultatul, fișa de lucru și fereastra Mașina o spun. Câmpul în afara marginilor, sau peste cursa Z din `$$`, oprește Exportă
 * înainte de clic, cu motivul în grupul probei. Pe RichAuto (fără comentarii), bifa e oprită, cu nota. Nu se ține: fereastra
 * redeschisă pornește fără probă.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.use({ locale: 'ro-RO' });

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const STOC = { latime: 300, inaltime: 250, grosime: 18 };

/** Un dreptunghi tăiat pe exterior, cu o gaură Ø6 în el: profil și găurire, două freze de același Ø. */
function document(): unknown {
  return {
    schema: 13, rev: 1,
    piese: [{
      id: 'p', radacina: { tip: 'grup', id: 'r', matrice: I, copii: [
        { tip: 'element', id: 'd', matrice: { ...I, e: 20, f: 20 }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 } },
        { tip: 'element', id: 'g', matrice: { ...I, e: 70, f: 50 }, forma: { tip: 'cerc', raza: 3 } },
      ] },
      operatii: [
        {
          id: 'og', tip: 'gaurire', noduri: ['g'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior', sens: 'urcare',
          adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
        },
        {
          id: 'od', tip: 'profil', noduri: ['d'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
          adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
        },
      ],
    }],
    foi: [{ id: 'f1', stoc: STOC, instante: [{ id: 'p', piesa: 'p', x: 0, y: 0, rotire: 0 }] }],
  };
}

async function deschide(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.evaluate(async (d) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(JSON.stringify(d), ['proiect', 1]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, document());
  await page.reload();
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await deschideFereastra(page);
}

async function deschideFereastra(page: Page): Promise<void> {
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-nav="masina"]')).toBeVisible();
  await page.locator('[data-nav="masina"]').click();
}

async function exporta(page: Page): Promise<{ readonly nume: string; readonly text: string }> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const x = await d;
  return { nume: x.suggestedFilename(), text: readFileSync((await x.path())!, 'utf8') };
}

const zuri = (text: string): number[] => text.split('\n').filter((l) => !l.startsWith('(')).flatMap((l) => [...l.matchAll(/Z(-?\d+(?:\.\d+)?)/g)].map((m) => Number(m[1])));

test('bifată: programul ridicat cu N, „-aer” în nume, antetul; Rezultatul, fișa de lucru și Mașina o spun', async ({ page }) => {
  // Două exporturi, o tipărire și fereastra Mașina: peste 30 s sub încărcare (regula din 3.Ba: limita spusă, cu motivul).
  test.setTimeout(120_000);
  await deschide(page);
  const grup = page.locator('[data-grup="proba"]');
  await expect(grup.locator('[data-camp="proba-aer"]')).not.toBeChecked();
  await expect(grup.locator('[data-camp="proba-aer-mm"]')).toHaveCount(0);
  const adevarat = await exporta(page);
  expect(adevarat.nume).toBe('cncvs2-stanga-jos.nc');
  await expect(page.locator('[data-rezultat="proba-aer"]')).toHaveCount(0);

  await grup.locator('[data-camp="proba-aer"]').check();
  await expect(grup.locator('[data-camp="proba-aer-mm"]')).toHaveValue('20');
  await expect(grup.locator('[data-nota="proba-aer"]')).toContainText('20 mm deasupra programului adevărat');
  // Bifa face vechi rezultatul de dinainte: nu se mai vede.
  await expect(page.locator('[data-fisa="rezultatul"]')).toHaveCount(0);
  const proba = await exporta(page);
  expect(proba.nume).toBe('cncvs2-stanga-jos-aer.nc');
  const a = adevarat.text.split('\n'), p = proba.text.split('\n');
  const titlu = a.indexOf('(CNC Vector Studio)');
  expect(p[titlu + 1]).toBe('(PROBA IN AER +20 mm: NU TAIE)');
  expect(p.length).toBe(a.length + 1);
  // Fiecare Z e cel adevărat plus 20; restul rândurilor, la fel.
  const za = zuri(adevarat.text), zp = zuri(proba.text);
  expect(zp.length).toBe(za.length);
  expect(za.length).toBeGreaterThanOrEqual(8);
  expect(zp.map((z, k) => Math.round((z - za[k]!) * 1000) / 1000)).toEqual(za.map(() => 20));
  await expect(page.locator('[data-rezultat="proba-aer"]')).toContainText('Probă în aer: programul e ridicat cu 20 mm și nu taie.');
  // Fișa de lucru o scrie sus.
  await page.evaluate(() => { window.print = () => undefined; });
  await page.locator('[data-buton="tipareste-fisa"]').click();
  await expect(page.locator('.fisa-lucru-tipar [data-fisa-lucru="proba-aer"]')).toContainText('PROBĂ ÎN AER: programul e ridicat cu 20 mm și nu taie.');
  await page.evaluate(() => { window.dispatchEvent(new Event('afterprint')); });
  // Fereastra Mașina o citește din antet, lângă fișier.
  await page.locator('[data-buton="in-masina"]').click();
  await expect(page.getByTestId('masina-program')).toContainText('cncvs2-stanga-jos-aer.nc');
  await expect(page.getByTestId('masina-proba-aer')).toContainText('Probă în aer: programul e ridicat cu 20 mm și nu taie.');
});

test('câmpul și cursa Z: în afara marginilor și peste $132, Exportă oprit, cu motivul în grup; la margine, trece', async ({ page }) => {
  // Opt valori scrise pe rând în fereastra întreagă și un export: peste 30 s sub încărcare (regula din 3.Ba).
  test.setTimeout(90_000);
  await deschide(page);
  const grup = page.locator('[data-grup="proba"]');
  await grup.locator('[data-camp="proba-aer"]').check();
  const mm = grup.locator('[data-camp="proba-aer-mm"]');
  const exportaBtn = page.locator('[data-buton="exporta"]');
  for (const v of ['4,9', '201', '', 'abc']) {
    await mm.fill(v);
    await expect(grup.locator('[data-greseala]')).toContainText('Proba în aer: scrie cu câți mm se ridică programul, între 5 și 200.');
    await expect(exportaBtn).toBeDisabled();
    await expect(page.locator('[data-nav="masina"]')).toHaveAttribute('data-gresit', '');
  }
  await mm.fill('12,5');
  await expect(grup.locator('[data-greseala]')).toHaveCount(0);
  await expect(exportaBtn).toBeEnabled();
  // Cursa Z de 20 mm: Z-ul sigur (5) plus 20 trece; plus 15, exact la margine, nu.
  await page.locator('.setari-masina summary').click();
  await page.locator('[data-camp="setari-masina"]').fill('$130=800.000\n$131=800.000\n$132=20.000\nok\n');
  await mm.fill('20');
  await expect(grup.locator('[data-greseala]')).toContainText('Proba în aer urcă freza până la 25 mm deasupra lui Z0, peste cursa Z a mașinii (20 mm, $132)');
  await expect(exportaBtn).toBeDisabled();
  await mm.fill('15');
  await expect(grup.locator('[data-greseala]')).toHaveCount(0);
  const proba = await exporta(page);
  expect(proba.nume).toBe('cncvs2-stanga-jos-aer.nc');
  expect(proba.text).toContain('(PROBA IN AER +15 mm: NU TAIE)');
  // Cu Z0 jos, programul pornește de la fața de jos: încă 18 mm, deci peste cursă.
  await page.locator('[data-nav="foaia"]').click();
  await page.locator('[data-camp="z0"]').selectOption('jos');
  await page.locator('[data-nav="masina"]').click();
  await expect(grup.locator('[data-greseala]')).toContainText('până la 38 mm deasupra lui Z0');
  await expect(exportaBtn).toBeDisabled();
});

test('nu se ține: fereastra redeschisă pornește fără probă; pe RichAuto, bifa e oprită, cu nota', async ({ page }) => {
  // Fereastra deschisă de două ori și un export: peste 30 s sub încărcare (regula din 3.Ba).
  test.setTimeout(90_000);
  await deschide(page);
  const grup = page.locator('[data-grup="proba"]');
  await grup.locator('[data-camp="proba-aer"]').check();
  await grup.locator('[data-camp="proba-aer-mm"]').fill('30');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-nav="masina"]')).toHaveCount(0);
  await deschideFereastra(page);
  await expect(grup.locator('[data-camp="proba-aer"]')).not.toBeChecked();
  await expect(grup.locator('[data-camp="proba-aer-mm"]')).toHaveCount(0);
  await grup.locator('[data-camp="proba-aer"]').check();
  await expect(grup.locator('[data-camp="proba-aer-mm"]')).toHaveValue('20');
  await page.locator('[data-camp="post"]').selectOption('richauto');
  await expect(grup.locator('[data-camp="proba-aer"]')).toBeDisabled();
  await expect(grup.locator('[data-camp="proba-aer"]')).not.toBeChecked();
  await expect(grup.locator('[data-nota="proba-fara-comentarii"]')).toContainText('Pe RichAuto, programul n-are comentarii, deci n-ar putea spune că e o probă');
  const r = await exporta(page);
  expect(r.nume).toBe('CNCVS2.NC');
  expect(r.text).not.toContain('PROBA IN AER');
  // Înapoi pe GRBL: alegerea din fereastra deschisă rămâne.
  await page.locator('[data-camp="post"]').selectOption('grbl-11');
  await expect(grup.locator('[data-camp="proba-aer"]')).toBeChecked();
});
