/**
 * Felia 28.9↑g-5 (recenzia lui g-1…g-3): cu „Toate foile”, o piesă pusă pe mai multe foi (comună) are rangul ei, unul pe toate
 * foile, iar fereastra îi arăta rândul doar pe prima foaie. Pe foaia 2, dreptunghiul comun R se tăia atunci înaintea cercului C din
 * el, fără niciun risc spus. Acum rândul piesei comune stă pe fiecare foaie, la locul lui; riscul fiecărei foi se socotește pe
 * ordinea ei reală de tăiere, cu geometria ei; ordinea arătată pe fiecare foaie chiar se taie (citită din programul descărcat), iar
 * două foi cu piesele comune în ordini opuse spun conflictul și cer bifa. La ieșirea din „Toate foile”, foaia activă își păstrează
 * rândurile ei în ordinea lor, cu piesele comune la locul lor (nu primele).
 */
import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { citesteZip } from '../../src/extensii/zip.ts';
import { documentSalvat } from './ajutor-document.ts';

test.use({ locale: 'ro-RO' });

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const LIMITE = { fisiere: 100, octetiFisier: 50_000_000, octetiTotal: 200_000_000 };
const STOC = { latime: 300, inaltime: 200, grosime: 18 };
const op = (nod: string, latura: 'exterior' | 'interior', adancime: number) => ({
  id: 'o', tip: 'profil', noduri: [nod], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura, sens: 'urcare', adancime, pas: 6,
  urechi: null, rampa: null, intrari: null, colturi: null,
});
const dreptunghi = (id: string, x: number) => ({
  id, radacina: { tip: 'element', id: 'a', matrice: { ...I, e: x, f: 20 }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 80, razaColt: 0 } },
  operatii: [op('a', 'exterior', 18)],
});
const cerc = (id: string, x: number) => ({
  id, radacina: { tip: 'element', id: 'b', matrice: { ...I, e: x, f: 60 }, forma: { tip: 'cerc', raza: 15 } }, operatii: [op('b', 'interior', 6)],
});
const inst = (id: string, piesa: string) => ({ id, piesa, x: 0, y: 0, rotire: 0 });

/** R (dreptunghiul) pe foile 1 și 2, C (cercul din R) doar pe foaia 2; cu `d`, și cercul D, în afara lui R, pe foaia 2. */
function docRC(d = false): unknown {
  return {
    schema: 13, rev: 1, piese: [dreptunghi('r', 20), cerc('c', 70), ...(d ? [cerc('d', 220)] : [])],
    foi: [{ id: 'f1', stoc: STOC, instante: [inst('r1', 'r')] }, { id: 'f2', stoc: STOC, instante: [inst('r2', 'r'), inst('c2', 'c'), ...(d ? [inst('d2', 'd')] : [])] }],
  };
}

async function scrieVersiune(page: Page, doc: unknown): Promise<void> {
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.evaluate(async (d) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(JSON.stringify(d), ['proiect', (d as { rev: number }).rev]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, doc);
}

/** Documentul dat, deschis, cu foaia `activa` aleasă și fereastra exportului pe „Toate foile”, cu „A mea”. */
async function deschide(page: Page, doc: unknown, activa = 'f1', aMea = true): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await scrieVersiune(page, doc);
  await page.reload();
  const lista = page.getByTestId('lista-vectori');
  await expect(lista.locator('[data-foaie]')).toHaveCount(2);
  await lista.locator(`[data-foaie="${activa}"]`).click();
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.getByTestId('export-foi-alegere')).toBeVisible();
  await page.locator('[data-foi="toate"]').click();
  if (aMea) await page.locator('[data-ordine="a-mea"]').click();
}

/** Ce arată lista, de sus în jos: capul fiecărei foi (`foaie:<id>`) și rândurile operațiilor (`op:<cheie>`). */
const ceArataLista = (page: Page): Promise<string[]> => page.locator('[data-lista]').evaluate((l) => [...l.querySelectorAll<HTMLElement>('[data-foaie-lista], [data-nav-op]')]
  .map((e) => (e.dataset['foaieLista'] !== undefined ? `foaie:${e.dataset['foaieLista']}` : `op:${e.dataset['navOp'] ?? ''}`)));
const randuri = (page: Page): Promise<string[]> => page.locator('[data-nav-op]').evaluateAll((r) => r.map((x) => x.getAttribute('data-nav-op') ?? ''));

/** Arhiva descărcată: programul fiecărei foi, ca text. */
async function arhiva(page: Page): Promise<Map<string, string>> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const z = await citesteZip(new Uint8Array(readFileSync(await (await d).path())), LIMITE);
  expect(z.ok).toBe(true);
  return new Map(z.ok ? z.intrari.map((x) => [x.nume, new TextDecoder().decode(x.octeti)] as const) : []);
}
/** X-ul fiecărei rapide de pornire (`G0 X… Y…`) a unui program, în ordine. */
const rapideX = (text: string): number[] => text.split('\n').flatMap((l) => ((m) => (m ? [Number(m[1])] : []))(/^G0 X(-?[\d.]+) Y/.exec(l)));

test('piesa comună: rândul ei stă și pe foaia 2, la locul lui; acolo, cercul din ea se taie întâi (citit din program)', async ({ page }) => {
  await deschide(page, docRC());
  expect(await ceArataLista(page)).toEqual(['foaie:f1', 'op:r/o', 'foaie:f2', 'op:c/o', 'op:r/o@1']);
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  const programe = await arhiva(page);
  expect([...programe.keys()]).toEqual(['cncvs2-stanga-jos-foaia-1.nc', 'cncvs2-stanga-jos-foaia-2.nc']);
  // Foaia 2: gaura (centrul la x 70, pornirea pe perete, la 82) întâi, dreptunghiul (pornirea la x 20) după.
  const x2 = rapideX(programe.get('cncvs2-stanga-jos-foaia-2.nc')!);
  expect(x2).toHaveLength(2);
  expect(x2[0]).toBeGreaterThan(50);
  expect(x2[1]).toBeLessThan(50);
  // Rangurile scrise: cercul înaintea dreptunghiului (rangul e al piesei, unul pe toate foile).
  const doc = JSON.parse(await documentSalvat(page, 2)) as { piese: Array<{ id: string; operatii: Array<{ rang?: number }> }> };
  expect(doc.piese.map((p) => [p.id, p.operatii[0]?.rang])).toEqual([['r', 1], ['c', 0]]);
});

test('piesa comună mutată înaintea cercului din ea, pe foaia 2: riscul foii 2 e spus și cere bifa; programul taie cum arată lista', async ({ page }) => {
  await deschide(page, docRC());
  await page.locator('[data-sus="r/o@1"]').click();
  expect(await ceArataLista(page)).toEqual(['foaie:f1', 'op:r/o', 'foaie:f2', 'op:r/o@1', 'op:c/o']);
  await expect(page.getByTestId('risc-ordine')).toContainText('Foaia 2: Exteriorul din rândul 1 se taie înaintea rândului 2');
  await expect(page.locator('[data-camp="confirma-ordine"]')).not.toBeChecked();
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await page.locator('[data-camp="confirma-ordine"]').check();
  const x2 = rapideX((await arhiva(page)).get('cncvs2-stanga-jos-foaia-2.nc')!);
  expect(x2[0]).toBeLessThan(50);
  expect(x2[1]).toBeGreaterThan(50);
});

test('două piese comune în ordini opuse pe două foi: conflictul e spus pe capul foii și în riscuri, cu bifa', async ({ page }) => {
  // R și S, amândouă pe ambele foi.
  await deschide(page, {
    schema: 13, rev: 1, piese: [dreptunghi('r', 20), dreptunghi('s', 160)],
    foi: [{ id: 'f1', stoc: STOC, instante: [inst('r1', 'r'), inst('s1', 's')] }, { id: 'f2', stoc: STOC, instante: [inst('r2', 'r'), inst('s2', 's')] }],
  });
  const vazute = await ceArataLista(page);
  expect(vazute).toHaveLength(6);
  const [a, b] = [vazute[1]!.slice(3), vazute[2]!.slice(3)];
  expect(vazute.slice(3)).toEqual(['foaie:f2', `op:${a}@1`, `op:${b}@1`]);
  await expect(page.locator('[data-foaie-lista="f2"]')).not.toHaveAttribute('data-conflict');
  // Pe foaia 2, al doilea întâi: altă ordine decât pe foaia 1, iar ordinea e a piesei.
  await page.locator(`[data-sus="${b}@1"]`).click();
  await expect(page.locator('[data-foaie-lista="f2"]')).toHaveAttribute('data-conflict', '');
  await expect(page.locator('[data-foaie-lista="f2"]')).toContainText('Nu se poate tăia în ordinea arătată');
  await expect(page.locator('[data-foaie-lista="f1"]')).not.toHaveAttribute('data-conflict');
  await expect(page.getByTestId('risc-ordine')).toContainText('Foaia 2: Piesele comune stau pe altă foaie în altă ordine');
  // Și cum se taie de fapt foaia 2 (felia 28.9↑g-6): în ordinea foii 1, deci rândul 2, apoi rândul 1.
  await expect(page.getByTestId('risc-ordine')).toContainText('rândurile 1–2 se taie în ordinea 2, 1.');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  // Înapoi în aceeași ordine: fără conflict.
  await page.locator(`[data-jos="${b}@1"]`).click();
  await expect(page.locator('[data-foaie-lista="f2"]')).not.toHaveAttribute('data-conflict');
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
});

test('la ieșirea din „Toate foile”, foaia activă își ține rândurile în ordinea lor, cu piesa comună la locul ei, nu prima', async ({ page }) => {
  // Foaia 2 activă: R comun, C în R, D în afara lui R; în „Toate foile”, primele două rânduri ale foii 2 schimbate între ele.
  await deschide(page, docRC(true), 'f2');
  const vazute = await ceArataLista(page);
  const f2 = vazute.slice(vazute.indexOf('foaie:f2') + 1).map((x) => x.slice(3));
  expect(f2).toHaveLength(3);
  expect(f2[2]).toBe('r/o@1');
  await page.locator(`[data-sus="${f2[1]!}"]`).click();
  await page.locator('[data-foi="activa"]').click();
  await expect(page.locator('[data-ordine="a-mea"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await randuri(page)).toEqual([f2[1], f2[0], 'r/o']);
  // Și invers: dreptunghiul mutat primul pe foaia activă stă primul și pe foaia 2 din „Toate foile” (rândul ei comun), nu pe foaia 1.
  await page.locator('[data-sus="r/o"]').click();
  await page.locator('[data-sus="r/o"]').click();
  expect(await randuri(page)).toEqual(['r/o', f2[1], f2[0]]);
  await page.locator('[data-foi="toate"]').click();
  expect(await ceArataLista(page)).toEqual(['foaie:f1', 'op:r/o', 'foaie:f2', 'op:r/o@1', `op:${f2[1]!}`, `op:${f2[0]!}`]);
});

test('o mutare pe altă foaie nu trece foaia activă pe „A mea”: rămâne pe ordinea automată, refăcută la export', async ({ page }) => {
  // Foaia 1 activă (doar R), în automată; în „Toate foile”, „A mea” și o mutare pe foaia 2.
  await deschide(page, docRC(true), 'f1');
  const vazute = await ceArataLista(page);
  const f2 = vazute.slice(vazute.indexOf('foaie:f2') + 1).map((x) => x.slice(3));
  await page.locator(`[data-sus="${f2[1]!}"]`).click();
  await page.locator('[data-foi="activa"]').click();
  await expect(page.locator('[data-ordine="automata"]')).toHaveAttribute('aria-pressed', 'true');
});

/**
 * Cazul REC-1: R și S pe ambele foi, C (o gaură mică, interior) doar pe foaia 2, cu instanțele foii 2 în altă ordine (S, R): ordinea
 * automată a foii 1 e R, S; a foii 2, C, S, R. Cu `ranguri`, toate operațiile cu rangul 0 (schema 19, cu rangul în ea).
 */
function docRS(ranguri = false): unknown {
  const cu = <P extends { operatii: object[] }>(p: P): P => (ranguri ? { ...p, operatii: p.operatii.map((o) => ({ ...o, rang: 0 })) } : p);
  const gaura = { ...cerc('c', 280), radacina: { ...cerc('c', 280).radacina, matrice: { ...I, e: 280, f: 170 }, forma: { tip: 'cerc', raza: 10 } } };
  return {
    schema: ranguri ? 19 : 13, rev: 1, piese: [cu(dreptunghi('r', 20)), cu(dreptunghi('s', 160)), cu(gaura)],
    foi: [{ id: 'f1', stoc: STOC, instante: [inst('r1', 'r'), inst('s1', 's')] }, { id: 'f2', stoc: STOC, instante: [inst('s2', 's'), inst('r2', 'r'), inst('c2', 'c')] }],
  };
}

test('„A mea” fără nicio mutare, cu piesele comune în altă ordine automată pe foaia 2: pornește din ordinea globală, fără conflict (REC-1)', async ({ page }) => {
  await deschide(page, docRS(), 'f1', false);
  // Pe „Automată”, fiecare foaie în ordinea ei: foaia 2, gaura, apoi S, apoi R (programul o taie așa, fără ranguri).
  expect(await ceArataLista(page)).toEqual(['foaie:f1', 'op:r/o', 'op:s/o', 'foaie:f2', 'op:c/o', 'op:s/o@1', 'op:r/o@1']);
  const automat = rapideX((await arhiva(page)).get('cncvs2-stanga-jos-foaia-2.nc')!);
  expect(automat).toHaveLength(3);
  expect(automat[1]).toBeGreaterThan(100);
  expect(automat[2]).toBeLessThan(100);
  await page.locator('[data-ordine="a-mea"]').click();
  // „A mea”: foaia 2 se arată cum se taie cu rangurile piesei (gaura, R, apoi S, ca pe foaia 1): fără conflict, fără risc, fără bifă.
  expect(await ceArataLista(page)).toEqual(['foaie:f1', 'op:r/o', 'op:s/o', 'foaie:f2', 'op:c/o', 'op:r/o@1', 'op:s/o@1']);
  await expect(page.locator('[data-foaie-lista="f2"]')).not.toHaveAttribute('data-conflict');
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  await expect(page.locator('[data-buton="exporta"]')).toBeEnabled();
  // Programul foii 2: chiar lista arătată, gaura (pornirea pe perete, după x 270), R (x 20), apoi S (x 160).
  const x2 = rapideX((await arhiva(page)).get('cncvs2-stanga-jos-foaia-2.nc')!);
  expect(x2).toHaveLength(3);
  expect(x2[0]).toBeGreaterThan(270);
  expect(x2[1]).toBeLessThan(100);
  expect(x2[2]).toBeGreaterThan(100);
  expect(x2[2]).toBeLessThan(270);
});

test('rangurile egale ale pieselor comune, la deschidere: fără conflict (constatarea 7 a recenziei)', async ({ page }) => {
  await deschide(page, docRS(true), 'f1', false);
  await expect(page.locator('[data-ordine="a-mea"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await ceArataLista(page)).toEqual(['foaie:f1', 'op:r/o', 'op:s/o', 'foaie:f2', 'op:c/o', 'op:r/o@1', 'op:s/o@1']);
  await expect(page.locator('[data-foaie-lista="f2"]')).not.toHaveAttribute('data-conflict');
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
});

test('intrarea în „Toate foile” cu foaia activă pe „A mea”, nemutată: fără conflict adus de ea', async ({ page }) => {
  // Foaia 2 activă (ordinea ei automată S, R); „A mea” pe ea, fără mutare, apoi „Toate foile”.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await scrieVersiune(page, docRS());
  await page.reload();
  await page.getByTestId('lista-vectori').locator('[data-foaie="f2"]').click();
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-ordine="a-mea"]').click();
  await page.locator('[data-foi="toate"]').click();
  await expect(page.locator('[data-ordine="a-mea"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-foaie-lista="f2"]')).not.toHaveAttribute('data-conflict');
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
});

test('pe o foaie cu conflict, rândurile legate („cu N”) se socotesc pe ordinea în care se taie de fapt (felia 28.9↑g-6)', async ({ page }) => {
  // V: două cercuri, câte un V-carve pe fiecare, cu aceleași valori (o singură regiune); S, dreptunghiul. Amândouă pe ambele foi.
  const vc = (id: string, nod: string) => ({
    id, tip: 'vcarve', noduri: [nod], latura: 'interior', sens: 'urcare', adancime: 3, pas: 1,
    scula: { numar: 2, nume: 'freza V90', diametru: 6, forma: { tip: 'v', unghi: 90 } }, urechi: null, rampa: null, intrari: null, colturi: null,
  });
  const V = {
    id: 'v', radacina: { tip: 'grup', id: 'g', matrice: { ...I }, copii: [
      { tip: 'element', id: 'a', matrice: { ...I, e: 60, f: 60 }, forma: { tip: 'cerc', raza: 15 } },
      { tip: 'element', id: 'b', matrice: { ...I, e: 120, f: 60 }, forma: { tip: 'cerc', raza: 15 } },
    ] },
    operatii: [vc('va', 'a'), vc('vb', 'b')],
  };
  await deschide(page, {
    schema: 16, rev: 1, piese: [V, dreptunghi('s', 180)],
    foi: [{ id: 'f1', stoc: STOC, instante: [inst('v1', 'v'), inst('s1', 's')] }, { id: 'f2', stoc: STOC, instante: [inst('v2', 'v'), inst('s2', 's')] }],
  });
  expect(await ceArataLista(page)).toEqual(['foaie:f1', 'op:v/va', 'op:v/vb', 'op:s/o', 'foaie:f2', 'op:v/va@1', 'op:v/vb@1', 'op:s/o@1']);
  await expect(page.locator('[data-nav-op="v/vb@1"] [data-legat]')).toHaveText('cu 1');
  // Pe foaia 2, primul V-carve mutat la capăt: lista e vb, s, va, dar foaia se taie ca foaia 1 (va, vb, s), deci regiunea se sapă la
  // va (rândul 3 al listei): vb e „cu 3”, iar va nu e legat de nimic.
  await page.locator('[data-jos="v/va@1"]').click();
  await page.locator('[data-jos="v/va@1"]').click();
  expect((await ceArataLista(page)).slice(4)).toEqual(['foaie:f2', 'op:v/vb@1', 'op:s/o@1', 'op:v/va@1']);
  await expect(page.locator('[data-foaie-lista="f2"]')).toHaveAttribute('data-conflict', '');
  await expect(page.getByTestId('risc-ordine')).toContainText('rândurile 1–3 se taie în ordinea 3, 1, 2.');
  await expect(page.locator('[data-nav-op="v/vb@1"] [data-legat]')).toHaveText('cu 3');
  await expect(page.locator('[data-nav-op="v/va@1"] [data-legat]')).toHaveCount(0);
  // Pe foaia 1, fără conflict, ca înainte.
  await expect(page.locator('[data-nav-op="v/vb"] [data-legat]')).toHaveText('cu 1');
});

test('„Automată” pe foaia activă după „A mea” în „Toate foile”, apoi intrare din nou: fără conflict adus de ordinea automată (felia 28.9↑g-7)', async ({ page }) => {
  // Foaia 2 activă (ordinea ei automată: gaura, S, R; pe foaia 1, R, S). „Toate foile” cu „A mea” (aliniată, fără conflict).
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await scrieVersiune(page, docRS());
  await page.reload();
  await page.getByTestId('lista-vectori').locator('[data-foaie="f2"]').click();
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-foi="toate"]').click();
  await page.locator('[data-ordine="a-mea"]').click();
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
  // Înapoi pe foaia activă, „Automată” acolo, apoi „Toate foile” din nou: foaia 2 ia ordinea automată aliniată, deci fără conflict.
  await page.locator('[data-foi="activa"]').click();
  await page.locator('[data-ordine="automata"]').click();
  await page.locator('[data-foi="toate"]').click();
  await expect(page.locator('[data-foaie-lista="f2"]')).not.toHaveAttribute('data-conflict');
  await expect(page.getByTestId('risc-ordine')).toHaveCount(0);
});
