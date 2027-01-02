/**
 * Felia 15.C↑d (ADR 0370 §4): proiectul legat de un fișier, în Chrome și Edge. „Salvează ca fișier…” și „Deschide un fișier…”
 * trec prin ferestrele de fișiere ale browserului (File System Access), iar proiectul rămâne legat de fișierul ales:
 * Ctrl+S îl scrie din nou acolo. Proiectul stă tot în browser (răspunsul 2a al owner-ului).
 *
 * Ferestrele native nu se pot apăsa dintr-o probă: aici ele întorc fișiere adevărate din sistemul de fișiere privat al
 * originii (OPFS), cu aceleași mânere (`FileSystemFileHandle`) ca fișierele de pe disc: se scriu, se citesc, se țin în
 * IndexedDB și trec de reîncărcare. Fiecare test are browserul lui, deci fișierele și bazele lui.
 */
import { createHash } from 'node:crypto';
import { test, expect, type Page } from '@playwright/test';
import { citesteCvs2, scrieCvs2 } from '../../src/app/fisierCvs2.ts';
import { adauga } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';

test.use({ locale: 'ro-RO' });

const sha256 = async (o: Uint8Array): Promise<string> => createHash('sha256').update(o).digest('hex');
const fereastra = (page: Page) => page.getByTestId('dialog-proiecte');
const cartonase = (page: Page) => fereastra(page).locator('[data-proiect]');
const exact = (nume: string): RegExp => new RegExp(`^${nume.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const carton = (page: Page, nume: string) => cartonase(page).filter({ has: page.locator('.proiect-nume', { hasText: exact(nume) }) });
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const panou = (page: Page) => page.getByTestId('proiecte-fisier');
const stare = (page: Page) => page.getByTestId('proiecte-stare');
const cip = (page: Page) => page.getByTestId('proiect-fisier');
const intrebare = (page: Page) => page.getByTestId('proiecte-schimbat');

/**
 * Ferestrele de fișiere ale browserului, puse pe OPFS. `__numeSalvat` și `__numeDeschis` sunt fișierul „ales de om”
 * (fără ele, salvarea ia numele propus); `__renunta` e omul care închide fereastra fără să aleagă.
 */
async function cuFerestre(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const renuntat = (): never => { throw new DOMException('Omul a închis fereastra.', 'AbortError'); };
    w['__ferestre'] = { salvare: 0, deschidere: 0 };
    const numara = w['__ferestre'] as { salvare: number; deschidere: number };
    w['showSaveFilePicker'] = async (opt?: { suggestedName?: string }) => {
      numara.salvare += 1;
      if (w['__renunta']) renuntat();
      const d = await navigator.storage.getDirectory();
      return d.getFileHandle(typeof w['__numeSalvat'] === 'string' ? w['__numeSalvat'] : opt?.suggestedName ?? 'fara-nume.cvs2', { create: true });
    };
    w['showOpenFilePicker'] = async () => {
      numara.deschidere += 1;
      if (w['__renunta']) renuntat();
      const d = await navigator.storage.getDirectory();
      return [await d.getFileHandle(String(w['__numeDeschis']))];
    };
  });
}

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

async function inchideFereastra(page: Page): Promise<void> {
  await fereastra(page).locator('.butoane [data-buton="inchide"]').click();
  await expect(fereastra(page)).toHaveCount(0);
}

/** Ctrl+S, cu focusul pe un buton al barei (ca omul după un clic pe bară). */
async function ctrlS(page: Page): Promise<void> {
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+s');
}

/** Proiectul filei: cel din adresă, altfel cel de la pornire. */
const idFila = (page: Page): string => /#proiect=([^&]+)/.exec(page.url())?.[1] ?? 'proiect';

/** Textul ultimei versiuni păstrate a unui proiect, cum îl ține browserul. */
async function textTinut(page: Page, id = 'proiect'): Promise<string> {
  return page.evaluate(async (id) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const v = await new Promise<unknown>((ok, eroare) => {
      const r = db.transaction('versiuni').objectStore('versiuni').openCursor(IDBKeyRange.bound([id, 0], [id, Number.MAX_SAFE_INTEGER]), 'prev');
      r.onsuccess = () => { ok(r.result?.value); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return String(v);
  }, id);
}

/** Octeții unui fișier „de pe disc” (din OPFS); null dacă nu există. */
async function peDisc(page: Page, nume: string): Promise<Uint8Array | null> {
  const o = await page.evaluate(async (nume) => {
    const d = await navigator.storage.getDirectory();
    try {
      const f = await (await d.getFileHandle(nume)).getFile();
      return [...new Uint8Array(await f.arrayBuffer())];
    } catch {
      return null;
    }
  }, nume);
  return o === null ? null : new Uint8Array(o);
}

/** Scrie un fișier „pe disc” din afara aplicației (alt program, alt calculator prin Drive). */
async function scriePeDisc(page: Page, nume: string, octeti: Uint8Array): Promise<void> {
  await page.evaluate(async ([nume, o]) => {
    const d = await navigator.storage.getDirectory();
    const w = await (await d.getFileHandle(nume as string, { create: true })).createWritable();
    await w.write(new Uint8Array(o as number[]));
    await w.close();
  }, [nume, [...octeti]] as const);
}

/** Documentul din fișierul de pe disc și felul în care a fost scris; aruncă dacă fișierul nu e un proiect întreg. */
async function dinFisier(page: Page, nume: string): Promise<{ readonly document: string; readonly faraResurse: boolean; readonly proiect: string }> {
  const o = await peDisc(page, nume);
  if (!o) throw new Error(`„${nume}” nu e pe disc`);
  const r = await citesteCvs2(o, sha256);
  if (!r.ok) throw new Error(`„${nume}” nu e un proiect: ${r.motiv}`);
  return { document: r.document, faraResurse: r.manifest.faraResurse, proiect: r.manifest.nume };
}

/** Legăturile ținute de browser: proiectul și numele fișierului. Baza care nu există nu se creează. */
async function legaturi(page: Page): Promise<Array<{ id: string; fisier: string; faraResurse: boolean }>> {
  return page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((b) => b.name === 'cncvs2-proiecte-fisiere')) return [];
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte-fisiere');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const toate = await new Promise<Array<{ id: string; fisier: string; faraResurse: boolean }>>((ok, eroare) => {
      const r = db.transaction('legaturi').objectStore('legaturi').getAll();
      r.onsuccess = () => { ok((r.result as Array<{ id: string; fisier: string; faraResurse: boolean }>).map((l) => ({ id: l.id, fisier: l.fisier, faraResurse: l.faraResurse }))); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return toate;
  });
}

/** Proiectul filei, cu un dreptunghi, salvat ca fișier prin fereastra browserului: rămâne legat de fișierul ales. */
async function salveazaCa(page: Page, numeProiect = 'Proiect 1'): Promise<void> {
  await carton(page, numeProiect).locator('[data-buton="fisier"]').click();
  await expect(panou(page)).toBeVisible();
  await panou(page).locator('[data-buton="fisier-salveaza"]').click();
  await expect(panou(page)).toHaveCount(0);
}

async function legatLaPornire(page: Page): Promise<void> {
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  await deschideFereastra(page);
  await salveazaCa(page);
  await expect(carton(page, 'Proiect 1').locator('[data-legat]')).toBeVisible();
}

test('„Salvează ca fișier…” scrie fișierul unde alege omul și leagă proiectul de el; Ctrl+S îl scrie din nou acolo, fără nicio fereastră', async ({ page }) => {
  const descarcari: string[] = [];
  page.on('download', (d) => { descarcari.push(d.suggestedFilename()); });
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  await deschideFereastra(page);
  // Nelegat: cartonașul nu spune niciun fișier.
  await expect(carton(page, 'Proiect 1').locator('[data-legat]')).toHaveCount(0);
  await salveazaCa(page);

  // Fișierul e pe disc, cu documentul ținut de browser; nimic nu s-a descărcat.
  await expect(stare(page)).toHaveText('Am salvat „Proiect 1.cvs2”. Proiectul e legat de fișier: Ctrl+S îl scrie din nou acolo.');
  const scris = await dinFisier(page, 'Proiect 1.cvs2');
  expect([scris.document === await textTinut(page), scris.proiect, scris.faraResurse]).toEqual([true, 'Proiect 1', false]);
  expect(descarcari).toEqual([]);
  expect(await legaturi(page)).toEqual([{ id: 'proiect', fisier: 'Proiect 1.cvs2', faraResurse: false }]);
  const rand = carton(page, 'Proiect 1').locator('[data-legat]');
  await expect(rand.locator('[data-legat-fisier]')).toHaveText('Proiect 1.cvs2');
  await expect(rand.locator('[data-legat-stare]')).toHaveAttribute('data-legat-stare', 'la-zi');
  await expect(rand.locator('[data-legat-stare]')).toHaveText('la zi');
  await inchideFereastra(page);

  // O schimbare, apoi Ctrl+S: fișierul are documentul nou; fereastra „Proiectele” nu se deschide.
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  await expect(cip(page)).toHaveAttribute('data-fel', 'ok');
  await expect(fereastra(page)).toHaveCount(0);
  const dupa = await dinFisier(page, 'Proiect 1.cvs2');
  expect(dupa.document).toBe(await textTinut(page));
  expect(dupa.document).not.toBe(scris.document);
  expect((await page.evaluate(() => (window as unknown as { __ferestre: { salvare: number; deschidere: number } }).__ferestre))).toEqual({ salvare: 1, deschidere: 0 });

  // Încă o schimbare: mesajul nu mai e adevărat, deci pleacă; cartonașul spune că fișierul a rămas în urmă.
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(3);
  await expect(cip(page)).toHaveCount(0);
  await deschideFereastra(page);
  await expect(rand.locator('[data-legat-stare]')).toHaveAttribute('data-legat-stare', 'in-urma');
  await expect(rand.locator('[data-legat-stare]')).toHaveText('are schimbări mai noi decât fișierul');
  // Fișierul de pe disc e tot cel de la ultimul Ctrl+S.
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(dupa.document);
});

test('legătura ține după reîncărcare: Ctrl+S scrie în același fișier', async ({ page }) => {
  await legatLaPornire(page);
  await page.reload();
  await pornita(page);
  await expect(randuri(page)).toHaveCount(1);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));

  // Văzut din alt proiect, cel legat e judecat după ultima lui versiune păstrată (are mai multe): fișierul e la zi.
  await deschideFereastra(page);
  await fereastra(page).locator('[data-buton="creeaza"]').click();
  await expect(page).toHaveURL(/#proiect=/);
  await pornita(page);
  await expect(randuri(page)).toHaveCount(0);
  await deschideFereastra(page);
  await expect(carton(page, 'Proiect 1').locator('[data-legat-stare]')).toHaveAttribute('data-legat-stare', 'la-zi');
  await expect(carton(page, 'Proiect 2').locator('[data-legat]')).toHaveCount(0);
});

test('„Deschide un fișier…” leagă proiectul adus de fișierul lui: deschis și schimbat, Ctrl+S scrie în fișier; celelalte proiecte rămân nelegate', async ({ page }) => {
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  // Un fișier făcut în altă parte: documentul de acum, sub alt nume.
  const text = await textTinut(page);
  const f = scrieCvs2({ nume: 'Raft', data: '2026-11-30T08:00:00.000Z', aplicatie: 'proba', schema: (JSON.parse(text) as { schema: number }).schema, document: text, resurse: [], miniatura: null, faraResurse: false });
  if (!f.ok) throw new Error(f.motiv);
  await scriePeDisc(page, 'raft-de-perete.cvs2', f.octeti);
  await deschideFereastra(page);
  await page.evaluate(() => { (window as unknown as Record<string, unknown>)['__numeDeschis'] = 'raft-de-perete.cvs2'; });
  await fereastra(page).locator('[data-buton="deschide-fisier"]').click();
  await expect(stare(page)).toHaveText('Am adus din fișier proiectul „Raft”. E legat de „raft-de-perete.cvs2”: Ctrl+S îl scrie din nou acolo.');
  await expect(carton(page, 'Raft').locator('[data-legat-fisier]')).toHaveText('raft-de-perete.cvs2');
  await expect(carton(page, 'Raft').locator('[data-legat-stare]')).toHaveAttribute('data-legat-stare', 'la-zi');
  await expect(carton(page, 'Proiect 1').locator('[data-legat]')).toHaveCount(0);
  // Copia unui proiect legat nu e legată: ar scrie peste fișierul celuilalt.
  await carton(page, 'Raft').locator('[data-buton="duplica"]').click();
  await expect(carton(page, 'Raft (2)')).toHaveCount(1);
  await expect(carton(page, 'Raft (2)').locator('[data-legat]')).toHaveCount(0);

  // Proiectul adus, deschis în filă și schimbat.
  await carton(page, 'Raft').locator('[data-buton="deschide"]').click();
  await expect(page).toHaveURL(/#proiect=/);
  await pornita(page);
  await expect(randuri(page)).toHaveCount(1);
  const id = idFila(page);
  expect(id).not.toBe('proiect');
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „raft-de-perete.cvs2”');
  const dupa = await dinFisier(page, 'raft-de-perete.cvs2');
  expect([dupa.document === await textTinut(page, id), dupa.proiect]).toEqual([true, 'Raft']);
  expect(dupa.document).not.toBe(text);
  // Proiectul din care a pornit fișierul e neatins.
  expect(await textTinut(page, 'proiect')).toBe(text);
});

test('Ctrl+S pe un proiect nelegat deschide „Proiectele” cu panoul „Salvează ca fișier…”; fără nimic desenat, spune că n-are ce salva', async ({ page }) => {
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await ctrlS(page);
  await expect(fereastra(page)).toBeVisible();
  await expect(fereastra(page).getByRole('alert').filter({ hasText: 'nu s-a desenat încă nimic' })).toHaveText('În „Proiect 1” nu s-a desenat încă nimic: n-are ce salva.');
  await expect(panou(page)).toHaveCount(0);
  await inchideFereastra(page);

  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  await ctrlS(page);
  await expect(fereastra(page)).toBeVisible();
  await expect(panou(page).locator('strong').first()).toHaveText('Fișierul proiectului „Proiect 1”');
  await expect(cip(page)).toHaveCount(0);
  // Un proiect nelegat are doar „Salvează”; nimic nu s-a scris până nu alege omul, iar baza legăturilor nici nu există.
  await expect(panou(page).locator('[data-buton="fisier-salveaza"]')).toHaveText('Salvează');
  await expect(panou(page).locator('[data-buton="fisier-salveaza-legat"]')).toHaveCount(0);
  expect(await peDisc(page, 'Proiect 1.cvs2')).toBeNull();
  expect(await legaturi(page)).toEqual([]);
  expect(await page.evaluate(async () => (await indexedDB.databases()).some((b) => b.name === 'cncvs2-proiecte-fisiere'))).toBe(false);
  // Cererea lui Ctrl+S e a acelei deschideri: fereastra deschisă apoi cu Ctrl+O nu mai vine cu panoul.
  await inchideFereastra(page);
  await deschideFereastra(page);
  await expect(cartonase(page)).toHaveCount(1);
  await expect(panou(page)).toHaveCount(0);
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  // De aici, salvarea leagă proiectul; al doilea Ctrl+S scrie direct.
  await panou(page).locator('[data-buton="fisier-salveaza"]').click();
  await expect(carton(page, 'Proiect 1').locator('[data-legat]')).toBeVisible();
  await inchideFereastra(page);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  await expect(fereastra(page)).toHaveCount(0);
});

test('fișierul schimbat pe disc nu se acoperă pe tăcute: Ctrl+S întreabă; „Renunță” îl lasă, „Scrie peste” îl scrie', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  // Alt program a scris fișierul între timp.
  const strain = new TextEncoder().encode('alt program a scris aici, cu altă mărime');
  await scriePeDisc(page, 'Proiect 1.cvs2', strain);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await ctrlS(page);
  await expect(intrebare(page)).toBeVisible();
  await expect(intrebare(page).locator('p').first()).toHaveText('Fișierul „Proiect 1.cvs2” s-a schimbat pe disc de la ultima salvare făcută de aici. Dacă scriu peste el, ce e în el acum se pierde.');
  await expect(cip(page)).toHaveCount(0);
  expect(await peDisc(page, 'Proiect 1.cvs2')).toEqual(strain);
  await intrebare(page).locator('[data-buton="schimbat-renunta"]').click();
  await expect(intrebare(page)).toHaveCount(0);
  expect(await peDisc(page, 'Proiect 1.cvs2')).toEqual(strain);
  await inchideFereastra(page);

  // A doua oară, „Scrie peste”: fișierul are proiectul, iar legătura e din nou la zi.
  await ctrlS(page);
  await expect(intrebare(page)).toBeVisible();
  await intrebare(page).locator('[data-buton="schimbat-scrie"]').click();
  await expect(intrebare(page)).toHaveCount(0);
  await expect(stare(page)).toHaveText('Am salvat în „Proiect 1.cvs2”.');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
  await expect(carton(page, 'Proiect 1').locator('[data-legat-stare]')).toHaveAttribute('data-legat-stare', 'la-zi');
  await inchideFereastra(page);
  // De acum, Ctrl+S scrie iar fără întrebare.
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(3);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  await expect(fereastra(page)).toHaveCount(0);
});

test('un fișier șters de pe disc se scrie din nou la Ctrl+S, fără întrebare', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  await page.evaluate(async () => { await (await navigator.storage.getDirectory()).removeEntry('Proiect 1.cvs2'); });
  expect(await peDisc(page, 'Proiect 1.cvs2')).toBeNull();
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
});

test('fără voia browserului de a scrie, Ctrl+S spune refuzul și nu atinge fișierul; cu voia dată, scrie', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  // Cât browserul are deja voia (aceeași sesiune), nu se cere nimic: o cerere ar fi aici refuzată.
  await page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>;
    w['__cereri'] = 0;
    w['__raspuns'] = 'denied';
    const p = FileSystemFileHandle.prototype as unknown as Record<string, unknown>;
    p['requestPermission'] = async (o?: { mode?: string }) => {
      if (o?.mode !== 'readwrite') throw new Error('voia cerută nu e de scriere');
      w['__cereri'] = (w['__cereri'] as number) + 1;
      return w['__raspuns'];
    };
  });
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>)['__cereri'])).toBe(0);
  const inainte = (await dinFisier(page, 'Proiect 1.cvs2')).document;

  // După o reîncărcare, browserul cere din nou voia de scriere pentru un fișier de pe disc; aici, omul o refuză.
  await page.evaluate(() => {
    (FileSystemFileHandle.prototype as unknown as Record<string, unknown>)['queryPermission'] = async (o?: { mode?: string }) => {
      if (o?.mode !== 'readwrite') throw new Error('voia întrebată nu e de scriere');
      return 'prompt';
    };
  });
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(3);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Browserul nu mi-a dat voie să scriu în „Proiect 1.cvs2”. Apasă din nou Ctrl+S și alege „Permite”, sau salvează-l din „Proiectele”.');
  await expect(cip(page)).toHaveAttribute('data-fel', 'refuz');
  await expect(fereastra(page)).toHaveCount(0);
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(inainte);
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>)['__cereri'])).toBe(1);

  await page.evaluate(() => { (window as unknown as Record<string, unknown>)['__raspuns'] = 'granted'; });
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  await expect(cip(page)).toHaveAttribute('data-fel', 'ok');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>)['__cereri'])).toBe(2);
});

test('din panou, „Salvează în …” pe un fișier schimbat pe disc întreabă la fel; „Scrie peste” îl scrie', async ({ page }) => {
  await legatLaPornire(page);
  const strain = new TextEncoder().encode('alt program a scris aici');
  await scriePeDisc(page, 'Proiect 1.cvs2', strain);
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await panou(page).locator('[data-buton="fisier-salveaza-legat"]').click();
  await expect(intrebare(page)).toBeVisible();
  await expect(panou(page)).toHaveCount(0);
  await expect(fereastra(page).locator('.proiecte-eroare')).toHaveText('');
  expect(await peDisc(page, 'Proiect 1.cvs2')).toEqual(strain);
  // Focusul e pe răspunsul care nu pierde nimic.
  await expect(intrebare(page).locator('[data-buton="schimbat-renunta"]')).toBeFocused();
  await intrebare(page).locator('[data-buton="schimbat-scrie"]').click();
  await expect(stare(page)).toHaveText('Am salvat în „Proiect 1.cvs2”.');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
});

test('bifa „Fără imagini, reliefuri și modele 3D” ține de legătură: Ctrl+S scrie fișierul cum a fost salvat ultima oară, iar panoul o poate schimba', async ({ page }) => {
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await importaRelief(page);
  await expect(randuri(page)).toHaveCount(2);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await expect(panou(page).locator('[data-camp="fisier-fara-resurse"]')).not.toBeChecked();
  await panou(page).locator('[data-camp="fisier-fara-resurse"]').check();
  await panou(page).locator('[data-buton="fisier-salveaza"]').click();
  await expect(carton(page, 'Proiect 1').locator('[data-legat]')).toBeVisible();
  expect((await dinFisier(page, 'Proiect 1.cvs2')).faraResurse).toBe(true);
  expect(await legaturi(page)).toEqual([{ id: 'proiect', fisier: 'Proiect 1.cvs2', faraResurse: true }]);
  const mic = (await peDisc(page, 'Proiect 1.cvs2'))?.length ?? 0;
  await inchideFereastra(page);

  // Ctrl+S: tot fără imagini, reliefuri și modele 3D.
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(3);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  const f1 = await dinFisier(page, 'Proiect 1.cvs2');
  expect([f1.faraResurse, f1.document === await textTinut(page)]).toEqual([true, true]);

  // Panoul pornește cu bifa legăturii; scoasă, „Salvează în …” scrie fișierul întreg, iar legătura o ține minte.
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await expect(panou(page).locator('[data-camp="fisier-fara-resurse"]')).toBeChecked();
  await panou(page).locator('[data-camp="fisier-fara-resurse"]').uncheck();
  await panou(page).locator('[data-buton="fisier-salveaza-legat"]').click();
  await expect(stare(page)).toHaveText('Am salvat în „Proiect 1.cvs2”.');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).faraResurse).toBe(false);
  expect(((await peDisc(page, 'Proiect 1.cvs2'))?.length ?? 0)).toBeGreaterThan(mic);
  expect(await legaturi(page)).toEqual([{ id: 'proiect', fisier: 'Proiect 1.cvs2', faraResurse: false }]);
  await inchideFereastra(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(4);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).faraResurse).toBe(false);
});

test('o legătură stricată din bază nu e o legătură: proiectul se vede nelegat, iar Ctrl+S deschide panoul', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  for (const stricata of ['fara-scris', 'fara-maner'] as const) {
    // Înregistrarea legăturii, stricată pe loc: fără ce s-a scris, apoi cu un obiect oarecare în locul mânerului de fișier.
    await page.evaluate(async (stricata) => {
      const db = await new Promise<IDBDatabase>((ok, eroare) => {
        const r = indexedDB.open('cncvs2-proiecte-fisiere');
        r.onsuccess = () => { ok(r.result); };
        r.onerror = () => { eroare(r.error); };
      });
      const m = (mod: IDBTransactionMode) => db.transaction('legaturi', mod).objectStore('legaturi');
      const l = await new Promise<Record<string, unknown>>((ok, eroare) => {
        const r = m('readonly').get('proiect');
        r.onsuccess = () => { ok(r.result as Record<string, unknown>); };
        r.onerror = () => { eroare(r.error); };
      });
      const rea = stricata === 'fara-scris' ? { ...l, scris: null } : { ...l, scris: { rev: 1, la: 1, modificat: 1, marime: 1 }, maner: { kind: 'file', name: 'fals.cvs2' } };
      await new Promise<void>((ok, eroare) => {
        const tx = db.transaction('legaturi', 'readwrite');
        tx.objectStore('legaturi').put(rea);
        tx.oncomplete = () => { ok(); };
        tx.onerror = () => { eroare(tx.error); };
      });
      db.close();
    }, stricata);
    await deschideFereastra(page);
    await expect(carton(page, 'Proiect 1').locator('[data-legat]'), stricata).toHaveCount(0);
    await expect(fereastra(page).locator('.proiecte-eroare'), stricata).toHaveText('');
    await inchideFereastra(page);
    await ctrlS(page);
    await expect(panou(page), stricata).toBeVisible();
    await expect(panou(page).locator('[data-buton="fisier-salveaza-legat"]'), stricata).toHaveCount(0);
    await expect(cip(page), stricata).toHaveCount(0);
    await inchideFereastra(page);
  }
});

test('„Dezleagă”: proiectul nu mai e legat, fișierul rămâne pe disc, iar Ctrl+S deschide din nou panoul', async ({ page }) => {
  await legatLaPornire(page);
  const inainte = await peDisc(page, 'Proiect 1.cvs2');
  await carton(page, 'Proiect 1').locator('[data-buton="dezleaga"]').click();
  await expect(carton(page, 'Proiect 1').locator('[data-legat]')).toHaveCount(0);
  await expect(stare(page)).toHaveText('„Proiect 1” nu mai e legat de „Proiect 1.cvs2”. Fișierul rămâne pe disc, cum era.');
  expect(await legaturi(page)).toEqual([]);
  expect(await peDisc(page, 'Proiect 1.cvs2')).toEqual(inainte);
  // Focusul rămâne în fereastră, deși butonul apăsat a plecat.
  expect(await page.evaluate(() => document.querySelector('[data-testid="dialog-proiecte"]')?.contains(document.activeElement))).toBe(true);
  await inchideFereastra(page);
  await ctrlS(page);
  await expect(panou(page)).toBeVisible();
  expect(await peDisc(page, 'Proiect 1.cvs2')).toEqual(inainte);
});

test('panoul unui proiect legat: „Salvează în …” scrie în fișierul lui; „Salvează ca alt fișier…” mută legătura, iar fișierul vechi rămâne', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await deschideFereastra(page);
  const vechi = (await dinFisier(page, 'Proiect 1.cvs2')).document;
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await expect(panou(page).locator('[data-buton="fisier-salveaza-legat"]')).toHaveText('Salvează în „Proiect 1.cvs2”');
  await expect(panou(page).locator('[data-buton="fisier-salveaza"]')).toHaveText('Salvează ca alt fișier…');
  await panou(page).locator('[data-buton="fisier-salveaza-legat"]').click();
  await expect(panou(page)).toHaveCount(0);
  await expect(stare(page)).toHaveText('Am salvat în „Proiect 1.cvs2”.');
  const nou = (await dinFisier(page, 'Proiect 1.cvs2')).document;
  expect([nou === await textTinut(page), nou === vechi]).toEqual([true, false]);

  // Alt fișier: legătura trece la el.
  await page.evaluate(() => { (window as unknown as Record<string, unknown>)['__numeSalvat'] = 'pentru-atelier.cvs2'; });
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await panou(page).locator('[data-buton="fisier-salveaza"]').click();
  await expect(panou(page)).toHaveCount(0);
  await expect(carton(page, 'Proiect 1').locator('[data-legat-fisier]')).toHaveText('pentru-atelier.cvs2');
  expect(await legaturi(page)).toEqual([{ id: 'proiect', fisier: 'pentru-atelier.cvs2', faraResurse: false }]);
  await inchideFereastra(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(3);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „pentru-atelier.cvs2”');
  expect((await dinFisier(page, 'pentru-atelier.cvs2')).document).toBe(await textTinut(page));
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(nou);
});

test('omul închide fereastra de fișiere a browserului fără să aleagă: nimic nu se schimbă și nimic nu e spus ca eroare', async ({ page }) => {
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  await deschideFereastra(page);
  await page.evaluate(() => { (window as unknown as Record<string, unknown>)['__renunta'] = true; });
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await panou(page).locator('[data-buton="fisier-salveaza"]').click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __ferestre: { salvare: number } }).__ferestre.salvare)).toBe(1);
  // Panoul rămâne, ca omul să poată alege din nou.
  await expect(panou(page)).toBeVisible();
  await expect(fereastra(page).locator('.proiecte-eroare')).toHaveText('');
  await panou(page).locator('[data-buton="fisier-renunta"]').click();
  await fereastra(page).locator('[data-buton="deschide-fisier"]').click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __ferestre: { deschidere: number } }).__ferestre.deschidere)).toBe(1);
  await expect(fereastra(page).locator('.proiecte-eroare')).toHaveText('');
  await expect(stare(page)).toHaveText('');
  await expect(cartonase(page)).toHaveCount(1);
  expect(await legaturi(page)).toEqual([]);
  expect(await peDisc(page, 'Proiect 1.cvs2')).toBeNull();
});

test('un document simplu (.json) adus prin fereastra browserului nu se leagă: Ctrl+S nu-l scrie înapoi ca arhivă', async ({ page }) => {
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  const text = await textTinut(page);
  await scriePeDisc(page, 'de-la-client.json', new TextEncoder().encode(text));
  await deschideFereastra(page);
  await page.evaluate(() => { (window as unknown as Record<string, unknown>)['__numeDeschis'] = 'de-la-client.json'; });
  await fereastra(page).locator('[data-buton="deschide-fisier"]').click();
  await expect(stare(page)).toHaveText('Am adus din fișier proiectul „de-la-client”.');
  await expect(carton(page, 'de-la-client').locator('[data-legat]')).toHaveCount(0);
  expect(await legaturi(page)).toEqual([]);
  expect(new TextDecoder().decode((await peDisc(page, 'de-la-client.json')) ?? new Uint8Array())).toBe(text);
});

test('un proiect șters de tot își ia și legătura cu fișierul; fișierul rămâne pe disc', async ({ page }) => {
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  const text = await textTinut(page);
  const f = scrieCvs2({ nume: 'De șters', data: '2026-11-30T08:00:00.000Z', aplicatie: 'proba', schema: (JSON.parse(text) as { schema: number }).schema, document: text, resurse: [], miniatura: null, faraResurse: false });
  if (!f.ok) throw new Error(f.motiv);
  await scriePeDisc(page, 'de-sters.cvs2', f.octeti);
  await deschideFereastra(page);
  await page.evaluate(() => { (window as unknown as Record<string, unknown>)['__numeDeschis'] = 'de-sters.cvs2'; });
  await fereastra(page).locator('[data-buton="deschide-fisier"]').click();
  await expect(carton(page, 'De șters').locator('[data-legat]')).toBeVisible();
  expect((await legaturi(page)).map((l) => l.fisier)).toEqual(['de-sters.cvs2']);
  // În „Proiecte șterse”, legătura rămâne: proiectul readus e tot legat.
  await carton(page, 'De șters').locator('[data-buton="sterge"]').click();
  await expect(carton(page, 'De șters')).toHaveCount(0);
  expect((await legaturi(page)).map((l) => l.fisier)).toEqual(['de-sters.cvs2']);
  const sterse = page.getByTestId('proiecte-sterse');
  await sterse.locator('summary').click();
  await sterse.locator('[data-buton="sterge-de-tot"]').click();
  await sterse.locator('[data-buton="da-sterge"]').click();
  await expect(sterse).toHaveCount(0);
  await expect.poll(() => legaturi(page)).toEqual([]);
  expect((await peDisc(page, 'de-sters.cvs2'))?.length).toBe(f.octeti.length);
});

test('fără ferestrele de fișiere ale browserului (Firefox, Safari), salvarea descarcă, deschiderea ia fișierul din câmp, nimic nu se leagă', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    delete w['showSaveFilePicker'];
    delete w['showOpenFilePicker'];
  });
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  await deschideFereastra(page);
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  const [d] = await Promise.all([page.waitForEvent('download'), panou(page).locator('[data-buton="fisier-salveaza"]').click()]);
  expect(d.suggestedFilename()).toBe('Proiect 1.cvs2');
  await expect(stare(page)).toHaveText('Am descărcat „Proiect 1.cvs2”. Proiectul rămâne și aici, în browser.');
  await expect(carton(page, 'Proiect 1').locator('[data-legat]')).toHaveCount(0);
  expect(await legaturi(page)).toEqual([]);
  // „Deschide un fișier…” deschide alegerea de fișiere a paginii, nu a browserului.
  const [alegere] = await Promise.all([page.waitForEvent('filechooser'), fereastra(page).locator('[data-buton="deschide-fisier"]').click()]);
  expect(alegere.isMultiple()).toBe(false);
  await inchideFereastra(page);
  // Ctrl+S: tot panoul, de unde se descarcă.
  await ctrlS(page);
  await expect(panou(page)).toBeVisible();
  await expect(panou(page).locator('[data-buton="fisier-salveaza-legat"]')).toHaveCount(0);
});

test('Ctrl+S scrie și din fereastra Mașina, iar mesajul se vede și acolo', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.locator('.fereastra-masina')).toBeVisible();
  await page.locator('[data-actiune="vedere.masina"]').focus();
  await page.keyboard.press('Control+s');
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  await expect(cip(page)).toBeInViewport();
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
});

test('Ctrl+S salvează și cu focusul într-un câmp al panoului: tasta nu rămâne a browserului („Salvează pagina”)', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  const x = page.locator('[data-camp="pozitie-x"]');
  await x.focus();
  await expect(x).toBeFocused();
  // Întâi ascultătorul (pus înaintea tastei, citit după ce au rulat toți ceilalți), apoi tasta.
  await page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>;
    w['__oprita'] = null;
    window.addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 's' && e.ctrlKey) setTimeout(() => { w['__oprita'] = e.defaultPrevented; }, 0); }, { capture: true });
  });
  await page.keyboard.press('Control+s');
  await expect.poll(() => page.evaluate(() => (window as unknown as Record<string, unknown>)['__oprita'])).toBe(true);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
  // Celelalte taste rămân ale câmpului: Ctrl+O nu deschide „Proiectele”, iar Delete șterge din câmp, nu forma aleasă.
  await x.focus();
  await page.keyboard.press('Control+o');
  await expect(fereastra(page)).toHaveCount(0);
  await page.keyboard.press('End');
  await page.keyboard.press('Delete');
  await page.evaluate(() => new Promise<void>((ok) => { requestAnimationFrame(() => { requestAnimationFrame(() => { ok(); }); }); }));
  await expect(randuri(page)).toHaveCount(2);
});

test('în paleta de comenzi, „Salvează în fișier” are tasta ei și face ce face Ctrl+S', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  const optiune = page.locator('[id="paleta-vedere.salveaza-fisier"]');
  await expect(optiune).toContainText('Salvează în fișier');
  await expect(optiune.locator('kbd')).toHaveText('Ctrl+S');
  await optiune.click();
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
});

test('în engleză, legătura, întrebarea și mesajele sunt în engleză', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'en-US' });
  const page = await context.newPage();
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  await deschideFereastra(page);
  await salveazaCa(page, 'Project 1');
  await expect(stare(page)).toHaveText('Saved “Project 1.cvs2”. The project is linked to the file: Ctrl+S writes it there again.');
  const rand = carton(page, 'Project 1').locator('[data-legat]');
  await expect(rand).toHaveText(/^Linked to “Project 1\.cvs2” · up to date/);
  await expect(rand.locator('[data-buton="dezleaga"]')).toHaveText('Unlink');
  await inchideFereastra(page);
  await scriePeDisc(page, 'Project 1.cvs2', new TextEncoder().encode('someone else wrote this'));
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await ctrlS(page);
  await expect(intrebare(page).locator('p').first()).toHaveText('The file “Project 1.cvs2” has changed on disk since the last save made from here. If I write over it, what is in it now is lost.');
  await expect(intrebare(page).locator('[data-buton="schimbat-scrie"]')).toHaveText('Write over it');
  await intrebare(page).locator('[data-buton="schimbat-scrie"]').click();
  await expect(stare(page)).toHaveText('Saved to “Project 1.cvs2”.');
  await inchideFereastra(page);
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(3);
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Saved to “Project 1.cvs2”');
  await context.close();
});

for (const latime of [390, 360, 320]) {
  test(`pe telefon (${latime} px), cu fontul lat și un nume lung de fișier, rândul legăturii și întrebarea nu ies din fereastră`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: 700 });
    await page.addInitScript(() => { document.documentElement.style.setProperty('--font', 'Verdana, "DejaVu Sans", sans-serif'); });
    await cuFerestre(page);
    await page.addInitScript(() => { (window as unknown as Record<string, unknown>)['__numeSalvat'] = 'dulapul-cel-mare-din-sufragerie-varianta-a-treia-cu-sertare.cvs2'; });
    await page.goto('/');
    await pornita(page);
    await adauga(page, 'dreptunghi');
    await deschideFereastra(page);
    await salveazaCa(page);
    await expect(carton(page, 'Proiect 1').locator('[data-legat]')).toBeVisible();
    await inchideFereastra(page);
    await scriePeDisc(page, 'dulapul-cel-mare-din-sufragerie-varianta-a-treia-cu-sertare.cvs2', new TextEncoder().encode('altcineva'));
    await adauga(page, 'cerc');
    await ctrlS(page);
    await expect(intrebare(page)).toBeVisible();
    const iesite = await fereastra(page).locator('.dialog-cutie').evaluate((el) => {
      const c = el.getBoundingClientRect();
      const rele: string[] = [];
      if (c.left < 0 || c.right > innerWidth + 0.5) rele.push(`cutia: ${c.left}…${c.right}`);
      if (el.scrollWidth > el.clientWidth + 1) rele.push(`cutia se derulează în lat: ${el.scrollWidth} > ${el.clientWidth}`);
      for (const sel of ['[data-legat]', '[data-testid="proiecte-schimbat"]']) {
        const p = el.querySelector<HTMLElement>(sel);
        if (!p) {
          rele.push(`${sel} lipsește`);
          continue;
        }
        const cp = p.getBoundingClientRect();
        if (cp.left < c.left - 0.5 || cp.right > c.right + 0.5) rele.push(`${sel}: ${cp.left}…${cp.right} în ${c.left}…${c.right}`);
        for (const x of p.querySelectorAll<HTMLElement>('p, span, strong, button')) {
          const r = x.getBoundingClientRect();
          if (r.width === 0) rele.push(`${sel} ${x.tagName} fără lățime`);
          if (r.left < cp.left - 0.5 || r.right > cp.right + 0.5) rele.push(`${sel} ${x.tagName} „${(x.textContent ?? '').slice(0, 30)}”: ${r.left}…${r.right} în ${cp.left}…${cp.right}`);
        }
      }
      return rele;
    });
    expect(iesite).toEqual([]);
    // Butoanele întrebării se pot apăsa și aici.
    await intrebare(page).locator('[data-buton="schimbat-scrie"]').click();
    await expect(intrebare(page)).toHaveCount(0);
    await expect(carton(page, 'Proiect 1').locator('[data-legat-stare]')).toHaveAttribute('data-legat-stare', 'la-zi');
  });
}

/** Reliefurile pleacă din baza browserului (ca o curățare sau un browser cu datele șterse): documentul le numește mai departe. */
const faraRelieful = (page: Page): Promise<void> => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok, eroare) => {
    const r = indexedDB.open('cncvs2-relief');
    r.onsuccess = () => { ok(r.result); };
    r.onerror = () => { eroare(r.error); };
  });
  await new Promise<void>((ok) => {
    const tx = db.transaction(['harti', 'dale'], 'readwrite');
    tx.objectStore('harti').clear();
    tx.objectStore('dale').clear();
    tx.oncomplete = () => { ok(); };
  });
  db.close();
});

/** Amprentele resurselor din fișierul de pe disc. */
async function resurseDinFisier(page: Page, nume: string): Promise<string[]> {
  const o = await peDisc(page, nume);
  if (!o) throw new Error(`„${nume}” nu e pe disc`);
  const r = await citesteCvs2(o, sha256);
  if (!r.ok) throw new Error(r.motiv);
  return r.resurse.map((x) => `${x.fel}:${x.amprenta}`).sort();
}

test('Ctrl+S cu relieful lipsă din browser îl ia din fișierul legat: copia rămâne întreagă, fără întrebare (felia 3.Bv)', async ({ page }) => {
  await cuFerestre(page);
  await page.goto('/');
  await pornita(page);
  await importaRelief(page);
  await deschideFereastra(page);
  await salveazaCa(page);
  await inchideFereastra(page);
  const intregi = await resurseDinFisier(page, 'Proiect 1.cvs2');
  expect(intregi.length).toBeGreaterThan(1);
  await faraRelieful(page);
  await adauga(page, 'cerc');
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  expect(await resurseDinFisier(page, 'Proiect 1.cvs2')).toEqual(intregi);
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
});

test('Ctrl+S cu relieful lipsă și din fișier întreabă; „Renunță” lasă fișierul neatins, „Salvează fără ele” îl scrie (felia 3.Bv)', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  await importaRelief(page);
  await faraRelieful(page);
  const vechi = await peDisc(page, 'Proiect 1.cvs2');
  await ctrlS(page);
  const intreaba = page.getByTestId('proiecte-lipsa');
  await expect(intreaba).toContainText('nu e în acest browser');
  await expect(cip(page)).toHaveCount(0);
  await intreaba.locator('[data-buton="lipsa-renunta"]').click();
  await expect(intreaba).toHaveCount(0);
  expect(await peDisc(page, 'Proiect 1.cvs2')).toEqual(vechi);
  await inchideFereastra(page);
  await ctrlS(page);
  await intreaba.locator('[data-buton="lipsa-da"]').click();
  await expect(stare(page)).toHaveText('Am salvat în „Proiect 1.cvs2”.');
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
  // Aceeași lipsă, aleasă deja: următorul Ctrl+S scrie fără să mai întrebe (felia 3.Bv-2).
  await inchideFereastra(page);
  await adauga(page, 'cerc');
  await ctrlS(page);
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
  await expect(intreaba).toHaveCount(0);
  expect((await dinFisier(page, 'Proiect 1.cvs2')).document).toBe(await textTinut(page));
});

test('Ctrl+S cu fereastra „Proiectele” deschisă scrie fișierul legat, iar bara de jos o spune (felia 3.Bv-4)', async ({ page }) => {
  await legatLaPornire(page);
  await inchideFereastra(page);
  await adauga(page, 'cerc');
  await expect(randuri(page)).toHaveCount(2);
  await deschideFereastra(page);
  await page.keyboard.press('Control+s');
  await expect(cip(page)).toHaveText('Salvat în „Proiect 1.cvs2”');
});
