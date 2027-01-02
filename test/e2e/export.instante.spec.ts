/**
 * Felia 28.9↑g-6 (recenzia lui 28.9↑g-5): ce stă în interiorul unei piese se judeca doar pe prima ei instanță de pe foaie. Cu R
 * (dreptunghiul, exterior prin foaie) pus de două ori pe foaia 2 și cercul C doar în a doua instanță, R mutat înaintea lui C nu
 * spunea niciun risc, iar Exportă scria un program care desprindea placa înaintea găurii. Acum fiecare instanță contează: riscul e
 * spus, cere bifa, iar programul descărcat taie cum arată lista (citit din G-code), cu „Toate foile” și cu foaia activă.
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { citesteZip } from '../../src/extensii/zip.ts';
import { scrieVersiune } from './ajutor-document.ts';

test.use({ locale: 'ro-RO' });

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const LIMITE = { fisiere: 100, octetiFisier: 50_000_000, octetiTotal: 200_000_000 };
const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const op = (nod: string, latura: 'exterior' | 'interior', adancime: number) => ({
  id: 'o', tip: 'profil', noduri: [nod], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura, sens: 'urcare', adancime, pas: 6,
  urechi: null, rampa: null, intrari: null, colturi: null,
});
const R = { id: 'r', radacina: { tip: 'element', id: 'a', matrice: { ...I }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 80, razaColt: 0 } }, operatii: [op('a', 'exterior', 18)] };
const C = { id: 'c', radacina: { tip: 'element', id: 'b', matrice: { ...I }, forma: { tip: 'cerc', raza: 15 } }, operatii: [op('b', 'interior', 6)] };
const inst = (id: string, piesa: string, x: number, y: number) => ({ id, piesa, x, y, rotire: 0 });

/** R pe foaia 1; pe foaia 2, R de două ori (la x 20 și 150) și C doar în a doua (centrul la x 200). */
const DOC_DOUA_R = {
  schema: 13, rev: 1, piese: [R, C], foi: [
    { id: 'f1', stoc: STOC, instante: [inst('r1', 'r', 20, 20)] },
    { id: 'f2', stoc: STOC, instante: [inst('r2a', 'r', 20, 20), inst('r2b', 'r', 150, 20), inst('c2', 'c', 200, 60)] },
  ],
};

async function deschide(page: Page, doc: unknown, foaie: string | null): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await scrieVersiune(page, doc);
  await page.reload();
  const lista = page.getByTestId('lista-vectori');
  if (foaie) await lista.locator(`[data-foaie="${foaie}"]`).click();
  await page.locator('[data-actiune="export.gcode"]').click();
}

/** Programul descărcat la Exportă (cu „Toate foile”, cel al foii date, din arhivă). */
async function program(page: Page, dinArhiva: RegExp | null): Promise<string> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const octeti = new Uint8Array(readFileSync(await (await d).path()));
  if (!dinArhiva) return new TextDecoder().decode(octeti);
  const z = await citesteZip(octeti, LIMITE);
  expect(z.ok).toBe(true);
  const f = z.ok ? z.intrari.find((x) => dinArhiva.test(x.nume)) : undefined;
  expect(f).toBeTruthy();
  return new TextDecoder().decode(f?.octeti ?? new Uint8Array());
}
/** X-ul fiecărei rapide de pornire (`G0 X… Y…`) a unui program, în ordine. */
const rapideX = (text: string): number[] => text.split('\n').flatMap((l) => ((m) => (m ? [Number(m[1])] : []))(/^G0 X(-?[\d.]+) Y/.exec(l)));

/** Mută rândul `cheie` primul în foaia lui, cu săgeata în sus. */
async function primul(page: Page, cheie: string): Promise<void> {
  const sus = page.locator(`[data-sus="${cheie}"]`);
  while (await sus.isEnabled()) await sus.click();
}

test('„Toate foile”: R de două ori pe foaia 2, C doar în a doua; R mutat înaintea lui C spune riscul, cere bifa, iar programul taie așa', async ({ page }) => {
  await deschide(page, DOC_DOUA_R, 'f2');
  await expect(page.getByTestId('export-foi-alegere')).toBeVisible();
  await page.locator('[data-foi="toate"]').click();
  await page.locator('[data-ordine="a-mea"]').click();
  // Pe foaia 2, cercul se taie întâi: fără risc.
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  await primul(page, 'r/o@1');
  await expect(page.getByTestId('risc-ordine')).toContainText('Foaia 2: Exteriorul din rândul 1 se taie înaintea rândului 2');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await page.locator('[data-camp="confirma-ordine"]').check();
  // Programul foii 2: cele două plăci (pornirea pe perete, x 20 și 150), apoi gaura (pornirea pe perete, după x 200).
  const x = rapideX(await program(page, /foaia-2/));
  expect(x).toHaveLength(3);
  expect(Math.max(x[0]!, x[1]!)).toBeLessThan(200);
  expect(x[2]).toBeGreaterThan(200);
});

test('foaia activă: R de două ori, C doar în a doua; R mutat înaintea lui C spune riscul și cere bifa', async ({ page }) => {
  await deschide(page, DOC_DOUA_R, 'f2');
  await expect(page.getByTestId('export-foi-alegere')).toBeVisible();
  await page.locator('[data-ordine="a-mea"]').click();
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  await primul(page, 'r/o');
  await expect(page.getByTestId('risc-ordine')).toContainText('Exteriorul din rândul 1 se taie înaintea rândului 2');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await page.locator('[data-camp="confirma-ordine"]').check();
  const x = rapideX(await program(page, null));
  expect(x).toHaveLength(3);
  expect(x[2]).toBeGreaterThan(200);
});

test('o foaie: C de două ori, prima în afara lui R, a doua în R; R mutat înaintea lui C spune riscul', async ({ page }) => {
  await deschide(page, {
    schema: 13, rev: 1, piese: [R, C], foi: [{ id: 'f1', stoc: STOC, instante: [inst('r1', 'r', 150, 20), inst('c1', 'c', 50, 60), inst('c2', 'c', 200, 60)] }],
  }, null);
  await page.locator('[data-ordine="a-mea"]').click();
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  await primul(page, 'r/o');
  await expect(page.getByTestId('risc-ordine')).toContainText('Exteriorul din rândul 1 se taie înaintea rândului 2');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
});
