/**
 * „Pune-o înapoi în bibliotecă” pentru o freză profilată (ADR 0304 §5, felia 16.A↑f-6), în Edge: o rotunjire R3 Ø12 din „Frezele
 * mele”, aleasă pe canelura dreptunghiului și exportată, apoi ștearsă din bibliotecă, își spune pe rând „nu mai e în bibliotecă”,
 * cu butonul care o pune la loc; nota pleacă (copia și freza pusă înapoi sunt aceeași siluetă), forma rămâne profilată, iar
 * programul exportat apoi e același, octet cu octet. În „Frezele mele” intră ca freză „Desenată”, cu diametrul, T-ul și valorile
 * copiei; aleasă pe alt rând, stă pe același T cu copia, fără ciocnire.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { adauga, deschideMeniulContului } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const ROTUNJIRE = {
  id: 'r3', rev: 1, schimbatLa: 1_000, nume: 'Rotunjire R3', fel: 'rotunjire', diametru: 12, raza: 3, numar: 7,
  turatie: 18000, avans: 1000, plonjare: 300, pas: 3, pasLateral: 40,
};

async function bibliotecaCuRotunjire(page: Page): Promise<void> {
  await page.evaluate((f) => new Promise<void>((rezolva, respinge) => {
    const r = indexedDB.open('cncvs2-freze', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('biblioteci'); };
    r.onerror = () => { respinge(r.error ?? new Error('IndexedDB')); };
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction('biblioteci', 'readwrite');
      tx.objectStore('biblioteci').put({ v: 1, freze: [f], standard: true }, 'local');
      tx.oncomplete = () => { db.close(); rezolva(); };
      tx.onerror = () => { respinge(tx.error ?? new Error('IndexedDB')); };
    };
  }), ROTUNJIRE);
  await page.reload();
}

const fisa = (page: Page, cheie: string): Locator => page.locator(`[data-fisa="op"][data-operatie="${cheie}"]`);
const lista = (f: Locator): Locator => f.locator('[data-camp="freza-biblioteca"]');

/** Exportă, cu textul programului descărcat; fereastra se închide. */
async function exporta(page: Page): Promise<string> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await d).path(), 'ascii');
  await page.getByRole('button', { name: 'Închide' }).click();
  return text;
}

/** Fereastra „Frezele mele”, deschisă din meniul contului, cu biblioteca citită. */
async function frezele(page: Page): Promise<Locator> {
  const meniu = await deschideMeniulContului(page);
  await meniu.locator('[data-meniu-cont="freze"]').click();
  const f = page.getByRole('dialog', { name: 'Frezele mele' });
  await expect(f.locator('[data-freze="stare"]')).not.toContainText(/Se citește/u);
  return f;
}

test('o rotunjire ștearsă din bibliotecă se pune înapoi ca „Desenată”; nota pleacă, iar programul rămâne același, octet cu octet', async ({ page }) => {
  await page.goto('/');
  await bibliotecaCuRotunjire(page);
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const e1 = fisa(page, 'e1/e1');
  await e1.locator('input[data-camp="latura"][value="pe-linie"]').check();
  await lista(e1).selectOption({ label: 'Rotunjire R3' });
  await e1.locator('[data-camp="adancime"]').fill('2');
  const inainte = await exporta(page);
  expect(inainte).toContain('Rotunjire R3');

  // Ștearsă din „Frezele mele”.
  const f = await frezele(page);
  await f.locator('.freze-rand-nume').getByText('Rotunjire R3', { exact: true }).click();
  await f.locator('[data-freze="fisa"] [data-freze="sterge"]').click();
  await f.locator('[data-freze="sterge-da"]').click();
  await expect(f.locator('.freze-rand-nume').getByText('Rotunjire R3', { exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(f).toHaveCount(0);

  // Rândul spune că nu mai e în bibliotecă, cu butonul care o pune înapoi.
  await page.locator('[data-actiune="export.gcode"]').click();
  const nota = e1.locator('[data-nota="biblioteca-stearsa"]');
  await expect(nota).toContainText('„Rotunjire R3” nu mai e în bibliotecă');
  await nota.locator('[data-buton="pune-inapoi"]').click();
  // Pusă înapoi: nicio notă (nici „s-a schimbat”: e aceeași siluetă), forma rămâne profilată, cu diametrul ei.
  await expect(e1.locator('[data-nota^="biblioteca-"]')).toHaveCount(0);
  await expect(lista(e1).locator('option:checked')).toHaveText('Rotunjire R3');
  await expect(e1.locator('[data-camp="forma-scula"]')).toHaveValue('profil');
  await expect(e1.locator('[data-camp="diametru"]')).toHaveValue('12');
  const dupa = await exporta(page);
  expect(dupa).toBe(inainte);

  // În „Frezele mele”, ca freză „Desenată”, cu valorile copiei.
  const g = await frezele(page);
  await g.locator('.freze-rand-nume').getByText('Rotunjire R3', { exact: true }).click();
  const v = (k: string): Locator => g.locator(`[data-freze="fisa"] [data-freze-valoare="${k}"]`);
  await expect(v('fel')).toHaveText('Desenată');
  await expect(v('diametru')).toHaveText('12 mm');
  await expect(v('numar')).toHaveText('T7');
  await expect(v('turatie')).toHaveText('18000 rot/min');
  await expect(v('pas')).toHaveText('3 mm');
  await page.keyboard.press('Escape');
  await expect(g).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('freza pusă înapoi, aleasă pe al doilea rând, stă pe același T cu copia: fără ciocnirea numărului', async ({ page }) => {
  await page.goto('/');
  await bibliotecaCuRotunjire(page);
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const e1 = fisa(page, 'e1/e1');
  await e1.locator('input[data-camp="latura"][value="pe-linie"]').check();
  await lista(e1).selectOption({ label: 'Rotunjire R3' });
  await exporta(page);
  const f = await frezele(page);
  await f.locator('.freze-rand-nume').getByText('Rotunjire R3', { exact: true }).click();
  await f.locator('[data-freze="fisa"] [data-freze="sterge"]').click();
  await f.locator('[data-freze="sterge-da"]').click();
  await expect(f.locator('.freze-rand-nume').getByText('Rotunjire R3', { exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(f).toHaveCount(0);
  await page.locator('[data-actiune="export.gcode"]').click();
  await e1.locator('[data-nota="biblioteca-stearsa"] [data-buton="pune-inapoi"]').click();
  await expect(e1.locator('[data-nota^="biblioteca-"]')).toHaveCount(0);
  // Al doilea rând (cercul) ia freza pusă înapoi: același T, fără greșeala „T7 are două freze”.
  const e2 = fisa(page, 'e2/e2');
  await page.locator('[data-nav-op="e2/e2"]').click();
  await e2.locator('input[data-camp="latura"][value="pe-linie"]').check();
  await lista(e2).selectOption({ label: 'Rotunjire R3' });
  await expect(e2.locator('[data-camp="scula"]')).toHaveValue('7');
  await expect(e1.locator('[data-camp="scula"]')).toHaveValue('7');
  await expect(page.locator('[data-buton="exporta"]')).toBeEnabled();
  await expect(page.getByText(/T7 are două freze/u)).toHaveCount(0);
  // Și lucrarea le primește pe amândouă sub T7 (aceeași siluetă ținută): programul se descarcă, fără schimbare de sculă.
  const text = await exporta(page);
  expect(text).toContain('Rotunjire R3');
  expect(text).not.toMatch(/M0?6\b/u);
});
