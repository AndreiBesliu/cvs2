import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Ce e pe pânză și nu are rost peste vederea 3D se ascunde cât e deschisă (ADR 0210 §1, completarea din 26.12.2026, cererea
 * owner-ului: „in simularea 3d, se suprapunea meniul de la sheet. cel de sub foaie”): rândul comenzilor de sub fiecare foaie,
 * întreg sau strâns în „⋯”, și semnele urechilor de pe traseu. La închiderea vederii revin. În Insule, Atelier și Clasic.
 */
test.use({ locale: 'ro-RO', viewport: { width: 1400, height: 950 } });

const ARANJAMENTE = [
  ['Insule', null],
  ['Atelier', '{"v":1,"aranjament":"atelier","densitate":"mare"}'],
  ['Clasic', '{"v":1,"aranjament":"clasic","densitate":"normala"}'],
] as const;

const rand = (page: Page, id: string) => page.locator(`[data-controale-foaie="${id}"]`);
const panza3d = (page: Page) => page.getByTestId('panza-3d');

async function cuAranjament(page: Page, a: string | null): Promise<void> {
  if (a) await page.addInitScript((v) => { if (!localStorage.getItem('cncvs2.aranjament')) localStorage.setItem('cncvs2.aranjament', v); }, a);
}

/** Vederea 3D din butonul ei (din extensia barei) sau, unde nu e la vedere, din paletă. */
async function vedere3d(page: Page): Promise<void> {
  const b = page.locator('[data-editare="vedere-3d"]');
  if (await b.isVisible()) await b.click();
  else {
    await page.locator('[data-actiune="import.svg"]').first().focus();
    await page.keyboard.press('Control+k');
    await page.keyboard.type('Vedere 3D');
    await page.keyboard.press('Enter');
  }
}

for (const [nume, aranjament] of ARANJAMENTE) {
  test(`${nume}: cât e deschisă vederea 3D, comenzile de sub foi nu se văd, nici ale foii vecine; la închidere revin`, async ({ page }) => {
    await cuAranjament(page, aranjament);
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    // O a doua foaie: cea activă (f2) și vecina ei (f1), pe aceeași pânză.
    // În Clasic foile au file (cu „+”), în rest „+ Foaie nouă” din listă.
    if (nume === 'Clasic') await page.getByTestId('file-foi').getByRole('button', { name: 'Foaie nouă' }).click();
    else await page.locator('[data-actiune="foaie.adauga"]').click();
    await expect(rand(page, 'f2')).toBeVisible();
    await expect(rand(page, 'f1')).toBeAttached();
    await vedere3d(page);
    await expect(panza3d(page)).toBeVisible();
    await expect(rand(page, 'f2')).toBeHidden();
    await expect(rand(page, 'f1')).toBeHidden();
    await expect(page.locator('.controale-foi')).toBeHidden();
    await vedere3d(page);
    await expect(panza3d(page)).toHaveCount(0);
    await expect(rand(page, 'f2')).toBeVisible();
    await expect(rand(page, 'f2')).toHaveAttribute('data-vizibil', 'da');
    await expect(rand(page, 'f1')).toBeVisible();
  });
}

test('semnele urechilor de pe traseu nu se desenează peste vederea 3D', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('lista-vectori').waitFor();
  const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const doc = {
    schema: 10, rev: 1,
    piese: [{
      id: 'p',
      radacina: { tip: 'element', id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: I },
      operatii: [{
        id: 'o1', tip: 'profil', noduri: ['r'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
        adancime: 18, pas: 6, urechi: { numar: 2, latime: 6, grosime: 2 }, rampa: null, intrari: null, colturi: null,
      }],
    }],
    foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 250, grosime: 18 }, instante: [{ id: 'e1', piesa: 'p', x: 20, y: 20, rotire: 0 }] }],
  };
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
  await page.reload();
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(1);
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-urechi="p/o1"] [data-camp="urechi-mijloc"]').check();
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  await d;
  await page.getByRole('button', { name: 'Închide' }).click();
  await page.locator('[data-actiune="vedere.traseu"]').click();
  const semne = page.getByTestId('semne-urechi');
  await expect(semne.locator('circle.ureche-lemn')).toHaveCount(4);
  await expect(semne).toBeVisible();
  await vedere3d(page);
  await expect(panza3d(page)).toBeVisible();
  await expect(semne).toBeHidden();
  await vedere3d(page);
  await expect(panza3d(page)).toHaveCount(0);
  await expect(semne).toBeVisible();
});

test('banda pieselor puse de mai multe ori nu rămâne peste vederea 3D', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-buton="plus-unu"]').click();
  const banda = page.getByTestId('banda-legata');
  await expect(banda).toBeVisible();
  await vedere3d(page);
  await expect(panza3d(page)).toBeVisible();
  await expect(banda).toBeHidden();
  await vedere3d(page);
  await expect(panza3d(page)).toHaveCount(0);
  await expect(banda).toBeVisible();
});
