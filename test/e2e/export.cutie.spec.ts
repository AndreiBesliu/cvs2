/**
 * Felia 28.9↑s-2 (ADR 0297, S2): după export, Rezultat › „Unde ajunge freza” arată cutia programului scris (de la, până la,
 * întinderea pe X, Y și Z, în coordonatele programului), iar originea o mută cu exact cât mută programul. Cu `$$` lipit,
 * întinderea care trece de cursa mașinii ($130–$132) e un avertisment (egală cu cursa: nu); fără `$$`, doar nota. Fișa de lucru
 * scrie cutia lângă Z-ul sigur.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.use({ locale: 'ro-RO' });

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const STOC = { latime: 300, inaltime: 250, grosime: 18 };

/** Grila de 5 × 4 găuri Ø6 (cercul cât freza: ciocănit în centru), la 50 mm, de la (20, 20) la (220, 170). */
function grila(): unknown {
  const copii: unknown[] = [];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) copii.push({ tip: 'element', id: `g${String(i)}${String(j)}`, matrice: { ...I, e: 50 * i + 20, f: 50 * j + 20 }, forma: { tip: 'cerc', raza: 3 } });
  return {
    schema: 13, rev: 1,
    piese: [{
      id: 'g', radacina: { tip: 'grup', id: 'r', matrice: I, copii },
      operatii: [{
        id: 'o', tip: 'gaurire', noduri: copii.map((c) => (c as { id: string }).id), scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior', sens: 'urcare',
        adancime: 6, pas: 3, urechi: null, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: STOC, instante: [{ id: 'g', piesa: 'g', x: 0, y: 0, rotire: 0 }] }],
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
  }, grila());
  await page.reload();
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-nav="masina"]')).toBeVisible();
}

async function exporta(page: Page): Promise<string> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  return readFileSync((await (await d).path())!, 'utf8');
}

/** Valorile unui rând al cutiei: de la, până la, întinderea (numerele scrise cu virgula limbii). */
async function rand(page: Page, cheie: string, axa: string): Promise<number[]> {
  const r = page.locator(`[data-rezultat="cutie"] [data-cutie="${cheie}"] tr[data-axa="${axa}"] td`);
  await expect(r).toHaveCount(3);
  return (await r.allTextContents()).map((s) => Number(s.replace(/\s*(mm|in)$/, '').replace(/\s/g, '').replace('−', '-').replace(',', '.')));
}

test('cutia programului, în coordonatele lui: colțul și centrul; cursa din `$$` la limită; fișa de lucru', async ({ page }) => {
  // Trei exporturi și o tipărire, pe aceeași fereastră: peste 30 s sub încărcare (regula din 3.Ba: limita spusă, cu motivul).
  test.setTimeout(120_000);
  await deschide(page);
  const text = await exporta(page);
  // Stânga-jos: găurile de la X 20 la 220 și de la Y 20 la 170; Z de la −6 (fundul găurii) la Z-ul sigur.
  expect(await rand(page, 'foaia', 'X')).toEqual([20, 220, 200]);
  expect(await rand(page, 'foaia', 'Y')).toEqual([20, 170, 150]);
  const z = await rand(page, 'foaia', 'Z');
  expect(z[0]).toBe(-6);
  // Z-ul de sus e cel mai mare Z scris în program.
  const zMax = Math.max(...[...text.matchAll(/Z(-?[\d.]+)/g)].map((m) => Number(m[1])));
  expect(z[1]).toBe(zMax);
  // Fără `$$`: doar nota, niciun avertisment.
  await expect(page.locator('[data-rezultat="cutie"] [data-nota="fara-cursa"]')).toBeVisible();
  await expect(page.locator('[data-avertisment="cursa"]')).toHaveCount(0);

  // Centrul foii: totul mutat cu jumătate de foaie (150, 125).
  await page.locator('[data-nav="foaia"]').click();
  await page.locator('[data-camp="origine"]').selectOption('centru');
  await exporta(page);
  expect(await rand(page, 'foaia', 'X')).toEqual([-130, 70, 200]);
  expect(await rand(page, 'foaia', 'Y')).toEqual([-105, 45, 150]);
  // Fișa de lucru: cutia lângă Z-ul sigur (cu timpul socotit, deci fără un `$$` doar cu cursa, pe care estimarea nu-l primește).
  await page.evaluate(() => { window.print = () => undefined; });
  await page.locator('[data-buton="tipareste-fisa"]').click();
  await expect(page.locator('.fisa-lucru-tipar [data-fisa-lucru="cutie"]')).toContainText(`Unde ajunge freza: X -130…70 · Y -105…45 · Z -6…${String(zMax).replace('.', ',')} mm`);
  await page.evaluate(() => { window.dispatchEvent(new Event('afterprint')); });

  // `$$` cu cursa: X sub întindere (avertisment), Y exact cât întinderea (nimic), Z mult peste.
  await page.locator('[data-nav="masina"]').click();
  await page.locator('.setari-masina summary').click();
  await page.locator('[data-camp="setari-masina"]').fill('$130=150.000\n$131=150.000\n$132=80.000\nok\n');
  await exporta(page);
  const cursa = page.locator('[data-avertisment="cursa"] li');
  await expect(cursa).toHaveCount(1);
  await expect(cursa).toHaveAttribute('data-cursa', 'X');
  await expect(cursa).toContainText('Programul se întinde pe 200 mm pe X; mașina are 150 mm ($130).');
  await expect(page.locator('[data-rezultat="cutie"] [data-nota="fara-cursa"]')).toHaveCount(0);
});
