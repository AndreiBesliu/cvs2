/**
 * Felia 28.9↑g (auditul ferestrei exportului din 26.12, constatările R1, R2 și M1): ordinea „A mea” a foii active trece în
 * „Toate foile” și înapoi, iar arhiva taie foaia în ordinea omului (citită din programul descărcat: rapidele, apoi poarta pe
 * regiunea documentului); bifa „Taie în ordinea mea” e a riscurilor văzute, deci un risc apărut după ea o scoate; cu mai multe
 * foi, „Deschide în Mașina” și „Trimite la mașină” spun foaia activă, iar programul ei din Mașina are numele ei din arhivă.
 */
import { test, expect, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { citesteZip } from '../../src/extensii/zip.ts';
import { poarta } from '../oracles/poarta.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';
import { adauga } from './ajutor-panza.ts';
import { documentSalvat } from './ajutor-document.ts';

test.use({ locale: 'ro-RO' });

const lista = (page: Page) => page.getByTestId('lista-vectori');
const LIMITE = { fisiere: 100, octetiFisier: 50_000_000, octetiTotal: 200_000_000 };
const fisa = (page: Page, cheie: string) => page.locator(`[data-fisa="op"][data-operatie="${cheie}"]`);
const rapide = (text: string): string[] => text.split('\n').filter((l) => /^G0 X/.test(l));
/** Rândurile operațiilor din listă, în ordinea arătată. */
const randuri = (page: Page): Promise<string[]> => page.locator('[data-nav-op]').evaluateAll((r) => r.map((x) => x.getAttribute('data-nav-op') ?? ''));
/** Ce arată lista, de sus în jos: capul fiecărei foi (`foaie:<id>`) și rândurile operațiilor (`op:<cheie>`). */
const ceArataLista = (page: Page): Promise<string[]> => page.locator('[data-lista]').evaluate((l) => [...l.querySelectorAll<HTMLElement>('[data-foaie-lista], [data-nav-op]')]
  .map((e) => (e.dataset['foaieLista'] !== undefined ? `foaie:${e.dataset['foaieLista']}` : `op:${e.dataset['navOp'] ?? ''}`)));

async function descarca(page: Page): Promise<{ nume: string; octeti: Uint8Array }> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const x = await d;
  return { nume: x.suggestedFilename(), octeti: new Uint8Array(readFileSync(await x.path())) };
}

/** Foaia 1 cu un dreptunghi (e1) și un cerc în el (e2), foaia 2 cu formele date (implicit un cerc); activă, foaia 1. */
async function douaFoi(page: Page, foaia2: ReadonlyArray<'dreptunghi' | 'cerc'> = ['cerc']): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await lista(page).locator('[data-actiune="foaie.adauga"]').click();
  await expect(lista(page).locator('[data-foaie]')).toHaveCount(2);
  for (const f of foaia2) await adauga(page, f);
  await lista(page).locator('[data-foaie="f1"]').click();
  await expect(lista(page).locator('[data-instanta]')).toHaveCount(2);
}

async function deschide(page: Page): Promise<void> {
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.getByTestId('export-foi-alegere')).toBeVisible();
}

test('R1: ordinea „A mea” a foii active trece în „Toate foile”; arhiva taie foaia în ordinea ei, iar înapoi pe „Foaia activă” rămâne', async ({ page }) => {
  await douaFoi(page);
  await deschide(page);
  // Automată: gaura întâi. A mea: dreptunghiul întâi (riscul cere bifa).
  expect(await randuri(page)).toEqual(['e2/e2', 'e1/e1']);
  await page.locator('[data-ordine="a-mea"]').click();
  await page.locator('[data-jos="e2/e2"]').click();
  expect(await randuri(page)).toEqual(['e1/e1', 'e2/e2']);
  await page.locator('[data-camp="confirma-ordine"]').check();
  // „Toate foile”: foaia 1 tot în ordinea mea, „A mea” rămâne apăsat.
  await page.locator('[data-foi="toate"]').click();
  await expect(page.locator('[data-ordine="a-mea"]')).toHaveAttribute('aria-pressed', 'true');
  const vazute = await ceArataLista(page);
  expect(vazute.slice(0, 4)).toEqual(['foaie:f1', 'op:e1/e1', 'op:e2/e2', 'foaie:f2']);
  expect(vazute).toHaveLength(5);
  const cerc2 = vazute[4]!.slice(3);
  // Riscul e acum al foii 1, spus cu numele ei: altă listă, deci bifa cere iar omul.
  await expect(page.getByTestId('risc-ordine')).toContainText('Foaia 1: Exteriorul din rândul 1 se taie înaintea rândului 2');
  await expect(page.locator('[data-camp="confirma-ordine"]')).not.toBeChecked();
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await page.locator('[data-camp="confirma-ordine"]').check();
  const arhiva = await descarca(page);
  const z = await citesteZip(arhiva.octeti, LIMITE);
  expect(z.ok).toBe(true);
  if (!z.ok) return;
  expect(z.intrari.map((x) => x.nume)).toEqual(['cncvs2-stanga-jos-foaia-1.nc', 'cncvs2-stanga-jos-foaia-2.nc']);
  // Programul foii 1, citit: dreptunghiul pornește din (20, 17), gaura din (82, 50), în această ordine (ca placa 1 A, inversată).
  const foaia1 = new TextDecoder().decode(z.intrari[0]!.octeti);
  expect(rapide(foaia1)).toEqual(['G0 X20.000 Y17.000', 'G0 X82.000 Y50.000']);
  // Rangurile scrise în proiect: dreptunghiul, gaura, apoi cercul foii 2; poarta trece pe programul foii 1, cu regiunea ei.
  const doc = JSON.parse(await documentSalvat(page, 5)) as { piese: Array<{ id: string; operatii: Array<{ rang?: number }> }> };
  expect(doc.piese.map((p) => [p.id, p.operatii.map((o) => o.rang)])).toEqual([['e1', [0]], ['e2', [1]], [cerc2.split('/')[0], [2]]]);
  expect(poarta(foaia1, {
    foaie: { latime: 300, inaltime: 200, grosime: 18 }, origine: 'stanga-jos', z0: 'sus', diametruScula: 6, pas: 4,
    supracursa: 0, asteptareAx: 3, avansPlonjare: 300, regiune: regiuneDinDocument(doc as Parameters<typeof regiuneDinDocument>[0]),
  })).toEqual([]);
  // Înapoi pe „Foaia activă”: tot ordinea mea.
  await page.locator('[data-foi="activa"]').click();
  await expect(page.locator('[data-ordine="a-mea"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await randuri(page)).toEqual(['e1/e1', 'e2/e2']);
});

test('R1: o mutare făcută în „Toate foile” pe foaia activă se vede și pe „Foaia activă”; fără mutare, ordinea ei rămâne', async ({ page }) => {
  await douaFoi(page);
  await deschide(page);
  // Dus-întors fără nicio schimbare: tot Automată.
  await page.locator('[data-foi="toate"]').click();
  await expect(page.locator('[data-ordine="automata"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-foi="activa"]').click();
  await expect(page.locator('[data-ordine="automata"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await randuri(page)).toEqual(['e2/e2', 'e1/e1']);
  // În „Toate foile”, A mea și dreptunghiul întâi pe foaia 1.
  await page.locator('[data-foi="toate"]').click();
  await page.locator('[data-ordine="a-mea"]').click();
  await page.locator('[data-sus="e1/e1"]').click();
  expect((await ceArataLista(page)).slice(0, 3)).toEqual(['foaie:f1', 'op:e1/e1', 'op:e2/e2']);
  await page.locator('[data-foi="activa"]').click();
  await expect(page.locator('[data-ordine="a-mea"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await randuri(page)).toEqual(['e1/e1', 'e2/e2']);
  // Automată în „Toate foile” (toate foile automate): și foaia activă.
  await page.locator('[data-foi="toate"]').click();
  expect((await ceArataLista(page)).slice(0, 3)).toEqual(['foaie:f1', 'op:e1/e1', 'op:e2/e2']);
  await page.locator('[data-ordine="automata"]').click();
  await page.locator('[data-foi="activa"]').click();
  await expect(page.locator('[data-ordine="automata"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await randuri(page)).toEqual(['e2/e2', 'e1/e1']);
});

test('R1: ordinea altei foi, schimbată în „Toate foile”, rămâne acolo după un drum pe „Foaia activă”', async ({ page }) => {
  // Foaia 2: un dreptunghi (e3) și un cerc în el (e4).
  await douaFoi(page, ['dreptunghi', 'cerc']);
  await deschide(page);
  await page.locator('[data-foi="toate"]').click();
  await page.locator('[data-ordine="a-mea"]').click();
  expect(await ceArataLista(page)).toEqual(['foaie:f1', 'op:e2/e2', 'op:e1/e1', 'foaie:f2', 'op:e4/e4', 'op:e3/e3']);
  // Pe foaia 2, dreptunghiul întâi; foaia activă (1) rămâne în ordinea ei automată.
  await page.locator('[data-sus="e3/e3"]').click();
  const toate = ['foaie:f1', 'op:e2/e2', 'op:e1/e1', 'foaie:f2', 'op:e3/e3', 'op:e4/e4'];
  expect(await ceArataLista(page)).toEqual(toate);
  await page.locator('[data-foi="activa"]').click();
  expect(await randuri(page)).toEqual(['e2/e2', 'e1/e1']);
  // Și tot pe ordinea automată (felia 28.9↑g-5): o mutare pe altă foaie n-o trece pe „A mea”.
  await expect(page.locator('[data-ordine="automata"]')).toHaveAttribute('aria-pressed', 'true');
  // Înapoi în „Toate foile”: foaia 2, tot cum a lăsat-o omul.
  await page.locator('[data-foi="toate"]').click();
  expect(await ceArataLista(page)).toEqual(toate);
});

test('R2: bifa „Taie în ordinea mea” e a riscurilor văzute: un risc apărut după ea (o latură schimbată) o scoate', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const panou = page.locator('[data-panou="proprietati"]');
  if ((await panou.getAttribute('data-deschis')) !== 'true') await page.locator('[data-actiune="vedere.proprietati"]').first().click();
  const muta = async (x: string): Promise<void> => {
    const px = page.locator('[data-camp="pozitie-x"]');
    await px.fill(x);
    await px.press('Enter');
    await expect(px).toHaveValue(x);
  };
  // Două dreptunghiuri, fiecare cu un cerc înăuntru.
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await adauga(page, 'dreptunghi');
  await muta('150');
  await adauga(page, 'cerc');
  await muta('185');
  await page.locator('[data-actiune="export.gcode"]').click();
  await fisa(page, 'e3/e3').locator('input[data-camp="latura"][value="interior"]').check();
  await page.locator('[data-ordine="a-mea"]').click();
  // Primul exterior pe locul 1, al doilea dreptunghi (acum interior) pe locul 2.
  const sus = async (cheie: string, loc: number): Promise<void> => {
    for (let i = (await randuri(page)).indexOf(cheie); i > loc; i--) await page.locator(`[data-sus="${cheie}"]`).click();
  };
  await sus('e1/e1', 0);
  await sus('e3/e3', 1);
  const risc = page.getByTestId('risc-ordine');
  await expect(risc.locator('p')).toHaveCount(1);
  const bifa = page.locator('[data-camp="confirma-ordine"]');
  const exporta = page.locator('[data-buton="exporta"]');
  await bifa.check();
  await expect(exporta).toBeEnabled();
  // Al doilea dreptunghi, trecut pe exterior: încă un risc (al lui), deci bifa pleacă, iar Exportă cere iar omul.
  await fisa(page, 'e3/e3').locator('input[data-camp="latura"][value="exterior"]').check();
  await expect(risc.locator('p')).toHaveCount(2);
  await expect(bifa).not.toBeChecked();
  await expect(exporta).toBeDisabled();
  // O schimbare care nu atinge riscurile (adâncimea) nu scoate bifa pusă pe ele.
  await bifa.check();
  await expect(exporta).toBeEnabled();
  await fisa(page, 'e1/e1').locator('[data-camp="adancime"]').fill('17');
  await expect(bifa).toBeChecked();
  await expect(exporta).toBeEnabled();
});

test('R2: un al doilea rând pus în pericol de același exterior scoate bifa; riscul numește fiecare rând (felia 28.9↑g-5)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const panou = page.locator('[data-panou="proprietati"]');
  if ((await panou.getAttribute('data-deschis')) !== 'true') await page.locator('[data-actiune="vedere.proprietati"]').first().click();
  // Dreptunghiul (e1) cu două cercuri în el (e2, e3); e3 tăiat întâi pe exterior.
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await adauga(page, 'cerc');
  const px = page.locator('[data-camp="pozitie-x"]');
  await px.fill('40');
  await px.press('Enter');
  await expect(px).toHaveValue('40');
  await page.locator('[data-actiune="export.gcode"]').click();
  await fisa(page, 'e3/e3').locator('input[data-camp="latura"][value="exterior"]').check();
  await page.locator('[data-ordine="a-mea"]').click();
  for (const [cheie, loc] of [['e1/e1', 0], ['e2/e2', 1], ['e3/e3', 2]] as const) {
    for (let i = (await randuri(page)).indexOf(cheie); i > loc; i--) await page.locator(`[data-sus="${cheie}"]`).click();
  }
  expect(await randuri(page)).toEqual(['e1/e1', 'e2/e2', 'e3/e3']);
  const risc = page.getByTestId('risc-ordine');
  await expect(risc.locator('p')).toHaveText(['Exteriorul din rândul 1 se taie înaintea rândului 2, de pe aceeași piesă sau din interiorul ei: piesa se poate desprinde înainte să fie gata.']);
  const bifa = page.locator('[data-camp="confirma-ordine"]');
  await bifa.check();
  await expect(page.locator('[data-buton="exporta"]')).toBeEnabled();
  // Al doilea cerc, trecut pe interior: pus în pericol de același exterior. Același număr de riscuri, dar altul: bifa pleacă.
  await fisa(page, 'e3/e3').locator('input[data-camp="latura"][value="interior"]').check();
  await expect(risc.locator('p')).toHaveText(['Exteriorul din rândul 1 se taie înaintea rândurilor 2 și 3, de pe aceeași piesă sau din interiorul ei: piesa se poate desprinde înainte să fie gata.']);
  await expect(bifa).not.toBeChecked();
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
});

test('M1: cu „Toate foile”, „Deschide în Mașina” spune foaia activă, iar programul ei din Mașina are numele ei din arhivă', async ({ page }) => {
  await douaFoi(page);
  // Foaia 2 (cercul), activă.
  await lista(page).locator('[data-foaie="f2"]').click();
  await deschide(page);
  await page.locator('[data-foi="toate"]').click();
  const arhiva = await descarca(page);
  const z = await citesteZip(arhiva.octeti, LIMITE);
  expect(z.ok).toBe(true);
  if (!z.ok) return;
  const a2 = z.intrari.find((x) => x.nume === 'cncvs2-stanga-jos-foaia-2.nc');
  expect(a2).toBeDefined();
  const buton = page.locator('[data-buton="in-masina"]');
  await expect(buton).toHaveText('Deschide în Mașina: Foaia 2');
  await buton.click();
  await expect(page.getByTestId('masina-program').locator('strong')).toHaveText('cncvs2-stanga-jos-foaia-2.nc');
  await expect(page.locator('.masina-sha')).toHaveAttribute('data-sha', createHash('sha256').update(a2!.octeti).digest('hex'));
});

test('M1: „Trimite la mașină” spune foaia activă; cu „Toate foile”, Mașina primește programul ei, cu numele ei din arhivă', async ({ page }) => {
  await douaFoi(page);
  await lista(page).locator('[data-foaie="f2"]').click();
  // „Trimite la mașină” din paletă (în Insule nu e în bară).
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  await page.locator('[id="paleta-export.trimite"]').click();
  const exporta = page.locator('[data-buton="exporta"]');
  await expect(exporta).toHaveText('Trimite la mașină: Foaia 2');
  await page.locator('[data-foi="toate"]').click();
  await expect(exporta).toHaveText('Trimite la mașină: Foaia 2');
  const d = page.waitForEvent('download');
  await exporta.click();
  const zip = new Uint8Array(readFileSync(await (await d).path()));
  const z = await citesteZip(zip, LIMITE);
  expect(z.ok).toBe(true);
  if (!z.ok) return;
  const a2 = z.intrari.find((x) => x.nume === 'cncvs2-stanga-jos-foaia-2.nc');
  await expect(page.locator('[data-actiune="vedere.masina"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('masina-program').locator('strong')).toHaveText('cncvs2-stanga-jos-foaia-2.nc');
  await expect(page.locator('.masina-sha')).toHaveAttribute('data-sha', createHash('sha256').update(a2!.octeti).digest('hex'));
});
