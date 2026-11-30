/**
 * Felia 15.C↑b-2 (ADR 0370 §3, §4): fișierul `.cvs2` în fereastra „Proiectele”. „Salvează ca fișier…” descarcă o copie a
 * proiectului (documentul, chiar octeții ținuți de browser; miniatura; imaginile și reliefurile sub amprenta lor), cu bifa
 * „Fără imagini, reliefuri și modele 3D”; „Deschide un fișier…” îl aduce ca proiect nou, cu resursele puse în bazele lor. Formatul e
 * probat în `test/unit/fisierCvs2.test.ts` și de oracolul Python. Fiecare test are browserul lui, deci bazele lui.
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { citesteCvs2, scrieCvs2 } from '../../src/app/fisierCvs2.ts';
import { jsonCanonic } from '../../src/model/jsonCanonic.ts';
import { adauga } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';

test.use({ locale: 'ro-RO' });

// Fișierul se descarcă și se alege din câmpul paginii: drumul browserelor fără ferestrele de fișiere (Firefox, Safari), luat
// aici și în Edge. Drumul cu ferestrele browserului și cu proiectul legat de fișier e în `proiecte.legat.spec.ts` (15.C↑d).
async function faraFerestre(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    delete w['showSaveFilePicker'];
    delete w['showOpenFilePicker'];
  });
}
test.beforeEach(async ({ context }) => { await faraFerestre(context); });

const sha256 = async (o: Uint8Array): Promise<string> => createHash('sha256').update(o).digest('hex');
const fereastra = (page: Page) => page.getByTestId('dialog-proiecte');
const cartonase = (page: Page) => fereastra(page).locator('[data-proiect]');
const exact = (nume: string): RegExp => new RegExp(`^${nume.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const carton = (page: Page, nume: string) => cartonase(page).filter({ has: page.locator('.proiect-nume', { hasText: exact(nume) }) });
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const panou = (page: Page) => page.getByTestId('proiecte-fisier');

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

/** Textul ultimei versiuni păstrate a proiectului filei (`proiect`), cum îl ține browserul. */
async function textTinut(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const v = await new Promise<unknown>((ok, eroare) => {
      const r = db.transaction('versiuni').objectStore('versiuni').openCursor(IDBKeyRange.bound(['proiect', 0], ['proiect', Number.MAX_SAFE_INTEGER]), 'prev');
      r.onsuccess = () => { ok(r.result?.value); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return String(v);
  });
}

/** Deschide panoul „Salvează ca fișier…” al proiectului filei și descarcă fișierul; cu `fara`, bifează întâi „Fără imagini, reliefuri și modele 3D”. */
async function descarca(page: Page, fara = false): Promise<{ readonly nume: string; readonly octeti: Buffer }> {
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await expect(panou(page)).toBeVisible();
  if (fara) await panou(page).locator('[data-camp="fisier-fara-resurse"]').check();
  const [d] = await Promise.all([page.waitForEvent('download'), panou(page).locator('[data-buton="fisier-salveaza"]').click()]);
  const cale = await d.path();
  await expect(panou(page)).toHaveCount(0);
  return { nume: d.suggestedFilename(), octeti: await readFile(cale) };
}

/** Un proiect cu un dreptunghi și un relief, salvat ca fișier (cu resurse sau fără), dintr-un browser al lui. */
async function fisier(browser: Browser, fara: boolean): Promise<Buffer> {
  const context = await browser.newContext({ locale: 'ro-RO' });
  await faraFerestre(context);
  const page = await context.newPage();
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await importaRelief(page);
  await expect(randuri(page)).toHaveCount(2);
  await deschideFereastra(page);
  const f = await descarca(page, fara);
  await context.close();
  return f.octeti;
}

/** Amprentele hărților și ale dalelor din baza reliefurilor a browserului, sortate. */
async function inBazaReliefului(page: Page): Promise<{ harti: string[]; dale: string[] }> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-relief');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const chei = (magazin: string): Promise<string[]> => new Promise((ok, eroare) => {
      if (!db.objectStoreNames.contains(magazin)) { ok([]); return; }
      const r = db.transaction(magazin).objectStore(magazin).getAllKeys();
      r.onsuccess = () => { ok((r.result as string[]).sort()); };
      r.onerror = () => { eroare(r.error); };
    });
    const rez = { harti: await chei('harti'), dale: await chei('dale') };
    db.close();
    return rez;
  });
}

async function aduce(page: Page, octeti: Buffer, nume = 'adus.cvs2'): Promise<void> {
  await fereastra(page).locator('[data-camp="fisier-proiect"]').setInputFiles({ name: nume, mimeType: 'application/octet-stream', buffer: octeti });
}

test('„Salvează ca fișier…” descarcă proiectul: documentul e chiar textul ținut de browser, cu miniatura și cu relieful sub amprente; bifa lasă resursele afară', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  await adauga(page, 'dreptunghi');
  await importaRelief(page);
  await expect(randuri(page)).toHaveCount(2);
  await deschideFereastra(page);

  // Panoul spune mărimea în ambele feluri; bifa e la vedere fiindcă proiectul are un relief.
  await carton(page, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await expect(panou(page).locator('[data-fisier="marime-cu"]')).toHaveText(/^Cu imagini, reliefuri și modele 3D: [\d,]+ (kB|MB)$/);
  await expect(panou(page).locator('[data-fisier="marime-fara"]')).toHaveText(/^Fără: [\d,]+ (kB|MB)$/);
  await expect(panou(page).locator('[data-camp="fisier-fara-resurse"]')).not.toBeChecked();
  // Bifa își spune tot ce lasă afară: din 20.1↑c-6, și rețelele modelelor 3D (felia 15.C↑d-2).
  await expect(panou(page).locator('label:has([data-camp="fisier-fara-resurse"])')).toContainText('Fără imagini, reliefuri și modele 3D');
  await panou(page).locator('[data-buton="fisier-renunta"]').click();
  await expect(panou(page)).toHaveCount(0);

  const plin = await descarca(page);
  expect(plin.nume).toBe('Proiect 1.cvs2');
  const r = await citesteCvs2(new Uint8Array(plin.octeti), sha256);
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.document).toBe(await textTinut(page));
  expect([r.manifest.nume, r.manifest.schema, r.manifest.faraResurse]).toEqual(['Proiect 1', (JSON.parse(r.document) as { schema: number }).schema, false]);
  expect(r.miniatura).toContain('<svg');
  expect(r.lipsa).toEqual([]);
  expect(r.resurse.filter((x) => x.fel === 'harta')).toHaveLength(1);
  expect(r.resurse.filter((x) => x.fel === 'dala').length).toBeGreaterThan(0);
  // Harta din fișier e chiar cea numită de document.
  expect(r.document).toContain(r.resurse.find((x) => x.fel === 'harta')?.amprenta ?? 'fără hartă');

  const mic = await descarca(page, true);
  const f = await citesteCvs2(new Uint8Array(mic.octeti), sha256);
  expect(f.ok && [f.manifest.faraResurse, f.resurse.length, f.document === r.document]).toEqual([true, 0, true]);
  expect(mic.octeti.length).toBeLessThan(plin.octeti.length);
});

test('„Deschide un fișier…” într-un browser gol aduce proiectul în listă, cu numele lui; deschis, are desenul și relieful, nimic lipsă', async ({ page, browser }) => {
  const octeti = await fisier(browser, false);
  await page.goto('/');
  await pornita(page);
  await expect(randuri(page)).toHaveCount(0);
  await deschideFereastra(page);
  await expect(cartonase(page)).toHaveCount(1);
  await aduce(page, octeti);
  // Numele din fișier e deja folosit aici: copia primește „(2)”. Proiectul filei rămâne cel deschis.
  await expect(carton(page, 'Proiect 1 (2)')).toHaveCount(1);
  await expect(page.getByTestId('proiecte-stare')).toHaveText('Am adus din fișier proiectul „Proiect 1 (2)”.');
  await expect(carton(page, 'Proiect 1').locator('[data-deschis]')).toHaveCount(1);
  await expect(carton(page, 'Proiect 1 (2)').locator('.proiect-miniatura img.proiect-desen')).toHaveCount(1);
  // Harta și dalele reliefului din fișier sunt acum în baza reliefurilor a acestui browser, toate.
  const f = await citesteCvs2(new Uint8Array(octeti), sha256);
  if (!f.ok) throw new Error(f.motiv);
  const dinFisier = (fel: string): string[] => f.resurse.filter((x) => x.fel === fel).map((x) => x.amprenta).sort();
  expect(dinFisier('dala').length).toBeGreaterThan(0);
  expect(await inBazaReliefului(page)).toEqual({ harti: dinFisier('harta'), dale: dinFisier('dala') });

  await carton(page, 'Proiect 1 (2)').locator('[data-buton="deschide"]').click();
  await expect(randuri(page)).toHaveCount(2);
  await expect(page).toHaveTitle('Proiect 1 (2) · CNC Vector Studio');
  // Relieful adus are straturile în browser: panoul lui nu spune „lipsă”.
  await randuri(page).last().click();
  await expect(page.getByTestId('prop-relief')).toBeVisible();
  await expect(page.getByTestId('prop-relief-lipsa')).toHaveCount(0);
});

test('un fișier salvat „Fără imagini, reliefuri și modele 3D” se deschide, iar relieful lui e spus lipsă din browser', async ({ page, browser }) => {
  const octeti = await fisier(browser, true);
  await page.goto('/');
  await pornita(page);
  await deschideFereastra(page);
  await aduce(page, octeti);
  await expect(page.getByTestId('proiecte-stare')).toHaveText('Am adus din fișier proiectul „Proiect 1 (2)”. Fișierul a fost salvat fără imagini, reliefuri și modele 3D: acelea lipsesc aici.');
  await carton(page, 'Proiect 1 (2)').locator('[data-buton="deschide"]').click();
  await expect(randuri(page)).toHaveCount(2);
  await randuri(page).last().click();
  await expect(page.getByTestId('prop-relief-lipsa')).toBeVisible();
});

test('un fișier care nu e un proiect e refuzat cu motivul lui, iar lista rămâne cum era', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  // Un document bun, luat înaintea refuzurilor: fereastra rămâne deschisă între ele și fișierul bun.
  const textBun = await documentGol(page);
  const eroare = fereastra(page).locator('.proiecte-eroare');
  await expect(cartonase(page)).toHaveCount(1);
  await aduce(page, Buffer.from('nu sunt o arhivă'), 'text.cvs2');
  await expect(eroare).toHaveText('„text.cvs2” nu e un fișier de proiect (.cvs2).');
  await expect(cartonase(page)).toHaveCount(1);
  // O arhivă adevărată, cu documentul stricat: refuzul ușii documentului, cu motivul ei.
  const stricat = scrieCvs2({ nume: 'Stricat', data: '2026-11-29T18:30:00.000Z', aplicatie: 'proba', schema: 33, document: '{"schema":33}', resurse: [], miniatura: null, faraResurse: false });
  if (!stricat.ok) throw new Error(stricat.motiv);
  await aduce(page, Buffer.from(stricat.octeti), 'stricat.cvs2');
  await expect(eroare).toHaveText(/^Documentul din „stricat\.cvs2” nu se deschide: .+/);
  await expect(cartonase(page)).toHaveCount(1);
  // Un fișier bun, după refuzuri: eroarea dispare.
  const bun = scrieCvs2({ nume: 'Gol', data: '2026-11-29T18:30:00.000Z', aplicatie: 'proba', schema: 33, document: textBun, resurse: [], miniatura: null, faraResurse: false });
  if (!bun.ok) throw new Error(bun.motiv);
  await aduce(page, Buffer.from(bun.octeti), 'gol.cvs2');
  await expect(carton(page, 'Gol')).toHaveCount(1);
  await expect(eroare).toHaveText('');
});

/** Un document bun, cel al proiectului filei după un dreptunghi adăugat și scos din nou (textul ținut de browser). */
async function documentGol(page: Page): Promise<string> {
  if (await fereastra(page).isVisible()) await fereastra(page).locator('[data-buton="inchide"]').click();
  await adauga(page, 'dreptunghi');
  await expect(randuri(page)).toHaveCount(1);
  await expect.poll(() => textTinut(page)).toContain('"piese":[{');
  const text = await textTinut(page);
  await deschideFereastra(page);
  return text;
}

test('o imagine de pe foaie trece prin fișier în ambele sensuri: deschis, proiectul o are în browser; salvat din nou, fișierul o are, cu aceiași octeți', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  // O imagine PNG adevărată (4 × 2 px), făcută în pagină.
  const png = Buffer.from(await page.evaluate(async () => {
    const c = new OffscreenCanvas(4, 2), g = c.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.fillStyle = '#c33';
    g.fillRect(0, 0, 4, 2);
    return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer())];
  }));
  const sursa = await sha256(png);
  // Documentul: cel al unui proiect cu un dreptunghi, cu imaginea pusă pe foaie.
  const doc = JSON.parse(await documentGol(page)) as { foi: Array<Record<string, unknown>> };
  doc.foi[0] = { ...doc.foi[0], imagini: [{ id: 'img1', sursa, nume: 'poza.png', x: 10, y: 10, latime: 40, inaltime: 20, rotire: 0, opacitate: 0.4, vizibila: true, fixata: true }] };
  const scris = scrieCvs2({
    nume: 'Cu poza', data: '2026-11-29T18:30:00.000Z', aplicatie: 'proba', schema: (doc as unknown as { schema: number }).schema, document: jsonCanonic(doc),
    resurse: [{ fel: 'imagine', amprenta: sursa, octeti: new Uint8Array(png), tip: 'image/png', latimePx: 4, inaltimePx: 2 }], miniatura: null, faraResurse: false,
  });
  if (!scris.ok) throw new Error(scris.motiv);
  await aduce(page, Buffer.from(scris.octeti), 'cu-poza.cvs2');
  await expect(page.getByTestId('proiecte-stare')).toHaveText('Am adus din fișier proiectul „Cu poza”.');

  // Imaginea e în baza imaginilor, cu tipul și mărimea ei din fișier.
  const pastrata = await page.evaluate(async (cheie) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-imagini');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const x = await new Promise<{ tip: string; latimePx: number; inaltimePx: number; octeti: Blob } | undefined>((ok, eroare) => {
      const r = db.transaction('imagini').objectStore('imagini').get(cheie);
      r.onsuccess = () => { ok(r.result as never); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return x ? { tip: x.tip, latimePx: x.latimePx, inaltimePx: x.inaltimePx, marime: x.octeti.size } : null;
  }, sursa);
  expect(pastrata).toEqual({ tip: 'image/png', latimePx: 4, inaltimePx: 2, marime: png.length });

  // Deschis, proiectul își arată imaginea în panoul foii, fără „lipsă”.
  await carton(page, 'Cu poza').locator('[data-buton="deschide"]').click();
  await expect(page).toHaveTitle('Cu poza · CNC Vector Studio');
  await expect(page.getByTestId('prop-imagini')).toBeVisible();
  await expect(page.locator('[data-motiv="imagine-lipsa"]')).toHaveCount(0);

  // Salvat din nou ca fișier: imaginea e în el, cu aceiași octeți.
  await deschideFereastra(page);
  await carton(page, 'Cu poza').locator('[data-buton="fisier"]').click();
  const [d] = await Promise.all([page.waitForEvent('download'), panou(page).locator('[data-buton="fisier-salveaza"]').click()]);
  // Numele cu diacritice e probat în `fisierCvs2.test.ts`: un browser pornit fără UTF-8 le pierde la descărcare.
  expect(d.suggestedFilename()).toBe('Cu poza.cvs2');
  const r = await citesteCvs2(new Uint8Array(await readFile(await d.path())), sha256);
  expect(r.ok).toBe(true);
  if (!r.ok) return;
  expect(r.resurse).toHaveLength(1);
  const i = r.resurse[0];
  expect(i?.fel === 'imagine' && [i.amprenta, i.tip, i.latimePx, i.inaltimePx, Buffer.from(i.octeti).equals(png)]).toEqual([sursa, 'image/png', 4, 2, true]);
});

test('un .cvs2 lăsat pe planșă deschide fereastra Proiectele cu o întrebare: „Adu-l” îl pune în listă, „Renunță” nu schimbă nimic', async ({ page, browser }) => {
  const octeti = await fisier(browser, false);
  await page.goto('/');
  await pornita(page);
  const lasa = async (): Promise<void> => {
    const panza = page.getByTestId('panza');
    await expect(panza).toHaveAttribute('data-scara', /\d/);
    const dt = await page.evaluateHandle((b) => {
      const d = new DataTransfer();
      d.items.add(new File([new Uint8Array(b)], 'raft.cvs2', { type: 'application/octet-stream' }));
      return d;
    }, [...octeti]);
    await panza.dispatchEvent('dragover', { dataTransfer: dt, clientX: 600, clientY: 400 });
    await panza.dispatchEvent('drop', { dataTransfer: dt, clientX: 600, clientY: 400 });
  };
  const intrebare = page.getByTestId('proiecte-lasat');

  await lasa();
  await expect(fereastra(page)).toBeVisible();
  // Nu s-a deschis importul de vectori, iar întrebarea numește fișierul.
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(intrebare).toContainText('Aduci „raft.cvs2” în listă, ca proiect nou?');
  await intrebare.locator('[data-buton="lasat-renunta"]').click();
  await expect(intrebare).toHaveCount(0);
  await expect(cartonase(page)).toHaveCount(1);
  await fereastra(page).locator('[data-buton="inchide"]').click();
  await expect(fereastra(page)).toHaveCount(0);

  // A doua oară, „Adu-l”: proiectul intră în listă; fereastra redeschisă de mână nu mai întreabă.
  await lasa();
  await intrebare.locator('[data-buton="lasat-deschide"]').click();
  await expect(intrebare).toHaveCount(0);
  await expect(carton(page, 'Proiect 1 (2)')).toHaveCount(1);
  await expect(page.getByTestId('proiecte-stare')).toHaveText('Am adus din fișier proiectul „Proiect 1 (2)”.');
  await fereastra(page).locator('[data-buton="inchide"]').click();
  await deschideFereastra(page);
  await expect(intrebare).toHaveCount(0);
  await expect(cartonase(page)).toHaveCount(2);
});

test('documentul simplu (.json) și cel atașat unei raportări (.json.gz) se deschid ca proiecte noi, cu numele fișierului; ce nu e un document e refuzat', async ({ page }) => {
  await page.goto('/');
  await pornita(page);
  const text = await documentGol(page);
  const eroare = fereastra(page).locator('.proiecte-eroare');

  await aduce(page, Buffer.from(text, 'utf8'), 'raft.json');
  await expect(carton(page, 'raft')).toHaveCount(1);
  await expect(page.getByTestId('proiecte-stare')).toHaveText('Am adus din fișier proiectul „raft”.');
  await aduce(page, gzipSync(Buffer.from(text, 'utf8')), 'proiect.json.gz');
  await expect(carton(page, 'proiect')).toHaveCount(1);
  await expect(cartonase(page)).toHaveCount(3);

  // Un gzip stricat, un JSON care nu e un document, un text oarecare: refuzate, fără proiecte noi.
  await aduce(page, Buffer.from([0x1f, 0x8b, 8, 0, 1, 2, 3, 4, 5, 6, 7, 8]), 'stricat.json.gz');
  await expect(eroare).toHaveText('„stricat.json.gz” nu e un fișier de proiect (.cvs2).');
  await aduce(page, Buffer.from('{"schema":33}', 'utf8'), 'altceva.json');
  await expect(eroare).toHaveText(/^Documentul din „altceva\.json” nu se deschide: .+/);
  await aduce(page, gzipSync(Buffer.from('[1,2,3]', 'utf8')), 'lista.json.gz');
  await expect(eroare).toHaveText('„lista.json.gz” nu e un fișier de proiect (.cvs2).');
  await expect(cartonase(page)).toHaveCount(3);

  // Proiectul adus din documentul comprimat are desenul.
  await carton(page, 'proiect').locator('[data-buton="deschide"]').click();
  await expect(page).toHaveTitle('proiect · CNC Vector Studio');
  await expect(randuri(page)).toHaveCount(1);
});


/** Importă `trepte.stl` ca model 3D (ADR 0350, felia 20.1↑c-7) și așteaptă piesa în listă. */
async function importaModel(page: Page): Promise<void> {
  const inainte = await randuri(page).count();
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/trepte.stl');
  await expect(page.getByTestId('model-previz')).toBeVisible();
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(inainte + 1);
}

/** Amprentele rețelelor din baza modelelor a browserului, sortate. */
async function inBazaModelelor(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-modele');
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    if (!db.objectStoreNames.contains('retele')) { db.close(); return []; }
    const k = await new Promise<IDBValidKey[]>((ok, eroare) => {
      const r = db.transaction('retele').objectStore('retele').getAllKeys();
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return (k as string[]).sort();
  });
}

test('un model 3D trece prin fișier: salvat, fișierul are rețeaua lui; deschis într-un browser gol, rețeaua e în bază și panoul arată modelul; fără resurse, fișierul n-o are', async ({ page, browser }) => {
  // Un browser al lui: proiectul cu modelul, salvat cu resurse și fără.
  const context = await browser.newContext({ locale: 'ro-RO' });
  await faraFerestre(context);
  const sursa = await context.newPage();
  await sursa.goto('/');
  await pornita(sursa);
  await importaModel(sursa);
  await deschideFereastra(sursa);
  await carton(sursa, 'Proiect 1').locator('[data-buton="fisier"]').click();
  await expect(panou(sursa).locator('[data-camp="fisier-fara-resurse"]')).toBeVisible();
  await panou(sursa).locator('[data-buton="fisier-renunta"]').click();
  const plin = await descarca(sursa);
  const mic = await descarca(sursa, true);
  await context.close();

  const r = await citesteCvs2(new Uint8Array(plin.octeti), sha256);
  if (!r.ok) throw new Error(r.motiv);
  const modele = r.resurse.filter((x) => x.fel === 'model');
  expect(modele).toHaveLength(1);
  const amprenta = modele[0]?.amprenta ?? '';
  expect(r.document).toContain(`"retea":"${amprenta}"`);
  const f = await citesteCvs2(new Uint8Array(mic.octeti), sha256);
  expect(f.ok && f.resurse.length).toBe(0);

  // Într-un browser gol: deschis, rețeaua e în baza modelelor, iar panoul arată modelul.
  await page.goto('/');
  await pornita(page);
  await deschideFereastra(page);
  await aduce(page, plin.octeti);
  await expect(carton(page, 'Proiect 1 (2)')).toHaveCount(1);
  expect(await inBazaModelelor(page)).toEqual([amprenta]);
  await carton(page, 'Proiect 1 (2)').locator('[data-buton="deschide"]').click();
  await expect(randuri(page)).toHaveCount(1);
  await randuri(page).first().click();
  await expect(page.getByTestId('prop-model')).toContainText('trepte.stl');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
