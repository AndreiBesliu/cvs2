/**
 * Felia 11.3↑d (ADR 0211, varianta a): urechile la locuri alese, cu mausul. Aceleași trei dreptunghiuri 100 × 60 ca la 11.3↑c
 * (`export-urechi.spec.ts`), la 9 mm unul de altul, tăiate cu Ø6: cu două urechi la distanțe egale (sus și jos), cel din
 * mijloc se desprinde. Pe desen, urechile trec pe laturile scurte, spre marginile foii: în fereastra exportului, „Locurile:
 * alese pe desen”, apoi „Alege pe desen…”: pânza intră în modul urechilor (fereastra stă ascunsă), un clic pe contur pune o
 * ureche pe toate copiile, un clic pe ea o scoate, trasă se mută, una prea aproape de alta nu se pune; „Renunță” lasă totul
 * cum era, „Gata” scrie locurile și aduce fereastra înapoi, cu tot ce era scris în ea. Exportul nu mai are piese desprinse.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO', viewport: { width: 1400, height: 950 } });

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

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const STRANSE = {
  schema: 10, rev: 1,
  piese: [{
    id: 'p',
    radacina: { tip: 'element', id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: I },
    operatii: [{
      id: 'o1', tip: 'profil', noduri: ['r'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
      adancime: 18, pas: 6, urechi: { numar: 2, latime: 6, grosime: 2 }, rampa: null, intrari: null, colturi: null,
    }],
  }],
  foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 250, grosime: 18 }, instante: [20, 89, 158].map((y, k) => ({ id: `e${k + 1}`, piesa: 'p', x: 20, y, rotire: 0 })) }],
};

/** Cutia de pe ecran a conturului unei copii (în mod, conturul operației e desenat pe fiecare). */
async function cutie(contur: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const b = await contur.boundingBox();
  if (!b) throw new Error('conturul nu se vede');
  return b;
}

test('urechile alese pe desen: pune, scoate, mută, refuză aproape, Renunță, Gata; exportul nu mai are piese desprinse', async ({ page }) => {
  const erori: string[] = [];
  page.on('pageerror', (e) => { erori.push(e.message); });
  await page.goto('/');
  await scrieVersiune(page, STRANSE);
  await page.reload();
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(3);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-urechi="p/o1"]');
  // Lungimea scrisă în fereastră (8) trebuie să rămână după mod: fereastra stă ascunsă, nu se închide.
  await rand.locator('[data-camp="urechi-latime"]').fill('8');
  await rand.locator('[data-camp="urechi-alese"]').check();
  await expect(rand.locator('[data-camp="urechi-numar"]')).toBeDisabled();
  await expect(rand.locator('[data-nota="urechi-alese"]')).toHaveText('0 urechi alese');

  // „Renunță”: ce s-a pus nu rămâne.
  await rand.locator('[data-buton="urechi-alege"]').click();
  const mod = page.getByTestId('mod-urechi');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  await expect(page.locator('[aria-labelledby="export-titlu"]')).toBeHidden();
  const contururi = mod.locator('path.urechi-contur');
  await expect(contururi).toHaveCount(3);
  let b = await cutie(contururi.first());
  await page.mouse.click(b.x + 1, b.y + b.height / 2);
  await expect(mod.locator('circle.ureche-aleasa')).toHaveCount(3);
  await mod.locator('[data-buton="urechi-renunta"]').click();
  await expect(mod).toHaveCount(0);
  await expect(rand.locator('[data-nota="urechi-alese"]')).toHaveText('0 urechi alese');
  await expect(rand.locator('[data-camp="urechi-latime"]')).toHaveValue('8');

  // Din nou: pune pe laturile scurte (pe o copie: apar pe toate trei). Cutia conturului desenat cuprinde și linia lui
  // groasă, deci clicurile de punere cad lângă contur (în prinderea lui), iar locurile urechilor se iau din cercuri.
  await rand.locator('[data-buton="urechi-alege"]').click();
  await expect(mod.getByRole('toolbar')).toBeVisible();
  b = await cutie(contururi.first());
  const mijloc = b.y + b.height / 2;
  await page.mouse.click(b.x + 1, mijloc);
  await page.mouse.click(b.x + b.width - 1, mijloc);
  const cercuri = mod.locator('circle.ureche-aleasa');
  await expect(cercuri).toHaveCount(6);
  await expect(mod.getByTestId('urechi-numar')).toHaveText('2 urechi');
  // Primele două cercuri sunt ale primei copii: stânga, apoi dreapta; între ele, 100 mm.
  const centru = async (k: number): Promise<{ x: number; y: number }> => {
    const c = await cutie(cercuri.nth(k));
    return { x: c.x + c.width / 2, y: c.y + c.height / 2 };
  };
  const st = await centru(0), dr = await centru(1);
  const mmPx = (dr.x - st.x) / 100;
  expect(Math.abs(dr.y - st.y)).toBeLessThan(0.5);
  // La 4 mm de urechea din stânga (sub 8 / 0,9 = 8,89): nu se pune, iar banda spune de ce.
  await page.mouse.click(st.x, st.y - 4 * mmPx);
  await expect(cercuri).toHaveCount(6);
  await expect(mod.getByTestId('urechi-motiv')).toHaveText('Prea aproape de altă ureche: între centre, cel puțin 8,89 mm.');
  // Un clic pe urechea din dreapta o scoate; alta pusă la loc.
  await page.mouse.click(dr.x, dr.y);
  await expect(cercuri).toHaveCount(3);
  await page.mouse.click(b.x + b.width - 1, mijloc);
  await expect(cercuri).toHaveCount(6);
  // Trasă, urechea din stânga alunecă pe latura ei cu 10 mm (în sus pe ecran), oricât de departe ar fi mausul de contur.
  await page.mouse.move(st.x, st.y);
  await page.mouse.down();
  await page.mouse.move(st.x - 20, st.y - 5 * mmPx, { steps: 4 });
  await page.mouse.move(st.x - 20, st.y - 10 * mmPx, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await centru(0)).y).toBeLessThan(st.y - 9.5 * mmPx);
  expect(Math.abs((await centru(0)).x - st.x)).toBeLessThan(0.5);
  await expect(cercuri).toHaveCount(6);
  // Înapoi la mijloc, apoi Gata: fereastra revine, cu lungimea ei și cu cele două urechi alese.
  const sus = await centru(0);
  await page.mouse.move(sus.x, sus.y);
  await page.mouse.down();
  await page.mouse.move(st.x - 20, st.y, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await centru(0)).y - st.y)).toBeLessThan(0.5);
  await mod.locator('[data-buton="urechi-gata"]').click();
  await expect(mod).toHaveCount(0);
  await expect(page.locator('[aria-labelledby="export-titlu"]')).toBeVisible();
  await expect(rand.locator('[data-nota="urechi-alese"]')).toHaveText('2 urechi alese');
  await expect(rand.locator('[data-camp="urechi-latime"]')).toHaveValue('8');
  await expect(rand.locator('[data-camp="urechi-alese"]')).toBeChecked();

  // Exportul: urechile țin de lemnul dinspre marginile foii, deci nicio piesă nu se desprinde.
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const fisier = await d;
  await expect(page.getByTestId('export-rezumat')).toBeVisible();
  await expect(page.getByText('se desprinde', { exact: false })).toHaveCount(0);
  // Palierul urechii din stânga a primei copii: X 20 − 3 = 17, la Z −16 (18 − 2).
  const program = await (await fisier.createReadStream()).toArray().then((b) => Buffer.concat(b).toString('utf8'));
  expect(program).toMatch(/X17(\.0+)? Y\d+(\.\d+)? Z-16/);
  expect(erori).toEqual([]);
});

test('în modul urechilor, butoanele barei editării (Lipire, Grilă) merg ca tastele (felia 28.2↑-9)', async ({ page }) => {
  await page.goto('/');
  await scrieVersiune(page, STRANSE);
  await page.reload();
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(3);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-urechi="p/o1"]');
  await rand.locator('[data-camp="urechi-alese"]').check();
  await rand.locator('[data-buton="urechi-alege"]').click();
  const mod = page.getByTestId('mod-urechi');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  const grila = page.locator('.insula.bara [data-editare="grila"]');
  const g = await grila.getAttribute('aria-pressed');
  await grila.click();
  await expect(grila).toHaveAttribute('aria-pressed', g === 'true' ? 'false' : 'true');
  const lipire = page.locator('.insula.bara [data-editare="lipire"]');
  const l = await lipire.getAttribute('aria-pressed');
  await lipire.click();
  await expect(lipire).toHaveAttribute('aria-pressed', l === 'true' ? 'false' : 'true');
  // Niciun refuz rămas din urmă după „Gata”.
  await mod.locator('[data-buton="urechi-renunta"]').click();
  await expect(mod).toHaveCount(0);
  await expect(page.getByTestId('mesaj-unealta')).toHaveCount(0);
});

test('în modul urechilor nu se schimbă desenul: foaia nouă și alegerea din listă sunt refuzate; Lipire și Grilă merg (felia 28.2↑-10)', async ({ page }) => {
  await page.goto('/');
  await scrieVersiune(page, STRANSE);
  await page.reload();
  const randuri = page.getByTestId('lista-vectori').locator('button[data-instanta]');
  await expect(randuri).toHaveCount(3);
  await randuri.nth(0).click();
  await expect(randuri.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-urechi="p/o1"]');
  await rand.locator('[data-camp="urechi-alese"]').check();
  await rand.locator('[data-buton="urechi-alege"]').click();
  const mod = page.getByTestId('mod-urechi');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  const foi = page.getByTestId('lista-vectori').locator('[data-foaie]');
  await expect(foi).toHaveCount(1);
  // „+ Foaie nouă” și un clic pe alt rând al listei: refuzate (o foaie, aceeași alegere).
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await randuri.nth(2).click();
  // Lipire și Grilă merg.
  const grila = page.locator('.insula.bara [data-editare="grila"]');
  const g = await grila.getAttribute('aria-pressed');
  await grila.click();
  await expect(grila).toHaveAttribute('aria-pressed', g === 'true' ? 'false' : 'true');
  const lipire = page.locator('.insula.bara [data-editare="lipire"]');
  const l = await lipire.getAttribute('aria-pressed');
  await lipire.click();
  await expect(lipire).toHaveAttribute('aria-pressed', l === 'true' ? 'false' : 'true');
  await expect(foi).toHaveCount(1);
  await expect(randuri.nth(2)).toHaveAttribute('aria-pressed', 'false');
  await expect(randuri.nth(0)).toHaveAttribute('aria-pressed', 'true');
  // După „Renunță” și fereastra închisă, același buton face o foaie: refuzul era doar al modului.
  await mod.locator('[data-buton="urechi-renunta"]').click();
  await expect(mod).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('[aria-labelledby="export-titlu"]')).toHaveCount(0);
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await expect(foi).toHaveCount(2);
});

test('în modul urechilor, meniul foii nu schimbă foaia activă și nu deschide „Așază pe foi” (felia 28.2↑-11)', async ({ page }) => {
  // A doua foaie, goală: „Proprietăți” ar face-o activă, iar modul ar trece pe o foaie fără piesă.
  const douaFoi = { ...STRANSE, foi: [...STRANSE.foi, { id: 'f2', stoc: { latime: 300, inaltime: 250, grosime: 18 }, instante: [] }] };
  await page.goto('/');
  await scrieVersiune(page, douaFoi);
  await page.reload();
  const lista = page.getByTestId('lista-vectori');
  await expect(lista.locator('[data-foaie="f1"]')).toHaveAttribute('data-activa', 'da');
  // Dialogul „Așază pe foi” se aduce la cerere: îl deschidem o dată înainte, ca bucata lui să fie încărcată. Așa, mai jos,
  // un „Așază” care n-ar fi refuzat l-ar arăta în aceeași randare cu închiderea meniului (recenzia lui 28.2↑-11).
  await lista.locator('[data-foaie-meniu="f1"]').click();
  await lista.locator('[role="menu"] [data-meniu-foaie-articol="aseaza"]').click();
  await expect(page.getByTestId('dialog-asezare')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-asezare')).toHaveCount(0);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-urechi="p/o1"]');
  await rand.locator('[data-camp="urechi-alese"]').check();
  await rand.locator('[data-buton="urechi-alege"]').click();
  const mod = page.getByTestId('mod-urechi');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  // „Proprietăți” din meniul foii a doua: foaia activă rămâne prima.
  await lista.locator('[data-foaie-meniu="f2"]').click();
  await lista.locator('[role="menu"] [data-meniu-foaie-articol="proprietati"]').click();
  // „Așază pe foi…” din meniul foii întâi: dialogul nu se deschide.
  await lista.locator('[data-foaie-meniu="f1"]').click();
  await lista.locator('[role="menu"] [data-meniu-foaie-articol="aseaza"]').click();
  // Gestul s-a terminat: meniul s-a închis și au trecut două cadre; abia apoi cerem că dialogul lipsește.
  await expect(lista.locator('[role="menu"]')).toHaveCount(0);
  await page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => { requestAnimationFrame(r); }); }));
  await expect(page.getByTestId('dialog-asezare')).toHaveCount(0);
  await expect(lista.locator('[data-foaie="f1"]')).toHaveAttribute('data-activa', 'da');
  await expect(lista.locator('[data-foaie="f2"]')).toHaveAttribute('data-activa', 'nu');
  await expect(mod).toBeVisible();
  // După „Renunță” și fereastra închisă, „Proprietăți” face foaia a doua activă: refuzul era doar al modului.
  await mod.locator('[data-buton="urechi-renunta"]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[aria-labelledby="export-titlu"]')).toHaveCount(0);
  await lista.locator('[data-foaie-meniu="f2"]').click();
  await lista.locator('[role="menu"] [data-meniu-foaie-articol="proprietati"]').click();
  await expect(lista.locator('[data-foaie="f2"]')).toHaveAttribute('data-activa', 'da');
});

/**
 * Felia 28.9↑h-6: urechile scrise în rând (numărul, lungimea, grosimea) sunt cele pe care modul le scrie în proiect, la o
 * operație fără urechi și la una care are deja; banda modului spune piesa pe nume.
 */
const RAND = {
  schema: 10, rev: 1,
  piese: [{
    id: 'p', nume: 'Raft de sus',
    radacina: { tip: 'element', id: 'r', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: I },
    operatii: [
      { id: 'o1', tip: 'profil', noduri: ['r'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', sens: 'urcare',
        adancime: 18, pas: 6, urechi: null, rampa: null, intrari: null, colturi: null },
      { id: 'o2', tip: 'profil', noduri: ['r'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior', sens: 'urcare',
        adancime: 18, pas: 6, urechi: { numar: 2, latime: 6, grosime: 2 }, rampa: null, intrari: null, colturi: null },
    ],
  }],
  foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 250, grosime: 18 }, instante: [{ id: 'e1', piesa: 'p', x: 50, y: 60, rotire: 0 }] }],
};
type Urechi = { numar: number; latime: number; grosime: number; mod?: string };

test('urechile din rând ajung în proiect la „Gata”: numărul, lungimea și grosimea scrise, cu piesa pe nume pe banda modului', async ({ page }) => {
  await page.goto('/');
  await scrieVersiune(page, RAND);
  await page.reload();
  await page.locator('[data-actiune="export.gcode"]').click();
  for (const [op, numar, latime, grosime] of [['o1', '3', '7.5', '2.5'], ['o2', '5', '7', '3']] as const) {
    const fisa = page.locator(`[data-fisa="op"][data-operatie="p/${op}"]`);
    await page.locator(`[data-nav-op="p/${op}"]`).click();
    if (op === 'o1') await fisa.locator('[data-camp="urechi"]').check();
    const rand = page.locator(`[data-urechi="p/${op}"]`);
    await rand.locator('[data-camp="urechi-numar"]').fill(numar);
    await rand.locator('[data-camp="urechi-latime"]').fill(latime);
    await rand.locator('[data-camp="urechi-grosime"]').fill(grosime);
    await rand.locator('[data-camp="urechi-alese"]').check();
    await rand.locator('[data-buton="urechi-alege"]').click();
    const mod = page.getByTestId('mod-urechi');
    await expect(mod.getByRole('toolbar')).toHaveAttribute('aria-label', /Raft de sus/);
    const b = await cutie(mod.locator('path.urechi-contur').first());
    await page.mouse.click(b.x + 1, b.y + b.height / 2);
    await mod.locator('[data-buton="urechi-gata"]').click();
    await expect(mod).toHaveCount(0);
  }
  const doc = JSON.parse(await documentSalvat(page, 3)) as { piese: Array<{ operatii: Array<{ urechi: Urechi | null }> }> };
  const ureche = (k: number): unknown => {
    const u = doc.piese[0]!.operatii[k]!.urechi!;
    return [u.numar, u.latime, u.grosime, u.mod];
  };
  expect(ureche(0)).toEqual([3, 7.5, 2.5, 'alese']);
  expect(ureche(1)).toEqual([5, 7, 3, 'alese']);
});

/**
 * Felia 28.9↑h-7 (recenziile lui 28.9↑h-6): „Alege pe desen…” cere urechile fără greșeli, ca Exportă; un număr nevalid scris
 * nu ajunge în proiect; o cheie necunoscută a urechilor vechi rămâne; refuzul lui „Gata” se spune.
 */
async function deschideRand(page: Page, doc: { rev: number }): Promise<void> {
  await page.goto('/');
  await scrieVersiune(page, doc);
  await page.reload();
  await page.locator('[data-actiune="export.gcode"]').click();
}

async function randAles(page: Page, op: string): Promise<Locator> {
  await page.locator(`[data-nav-op="p/${op}"]`).click();
  const bifa = page.locator(`[data-fisa="op"][data-operatie="p/${op}"] [data-camp="urechi"]`);
  if (!(await bifa.isChecked())) await bifa.check();
  return page.locator(`[data-urechi="p/${op}"]`);
}

test('„Alege pe desen…” e oprit, cu motivul în sfat, când urechile din rând nu încap (ca Exportă)', async ({ page }) => {
  await deschideRand(page, RAND);
  const rand = await randAles(page, 'o1');
  await rand.locator('[data-camp="urechi-alese"]').check();
  const buton = rand.locator('[data-buton="urechi-alege"]');
  await expect(buton).toBeEnabled();
  await rand.locator('[data-camp="urechi-grosime"]').fill('20');
  await expect(buton).toBeDisabled();
  await expect(buton).toHaveAttribute('title', /20 mm.*18 mm/);
  await rand.locator('[data-camp="urechi-grosime"]').fill('2');
  await expect(buton).toBeEnabled();
  await rand.locator('[data-camp="urechi-latime"]').fill('4');
  await expect(buton).toBeDisabled();
  await expect(buton).toHaveAttribute('title', /4 mm.*6 mm/);
});

test('un număr de urechi nevalid scris în rând nu ajunge în proiect prin „Alege pe desen…”: al documentului, ori 4', async ({ page }) => {
  await deschideRand(page, RAND);
  for (const [op, numar] of [['o1', '0'], ['o2', '1000']] as const) {
    const rand = await randAles(page, op);
    await rand.locator('[data-camp="urechi-numar"]').fill(numar);
    await rand.locator('[data-camp="urechi-alese"]').check();
    await rand.locator('[data-buton="urechi-alege"]').click();
    const mod = page.getByTestId('mod-urechi');
    const b = await cutie(mod.locator('path.urechi-contur').first());
    await page.mouse.click(b.x + 1, b.y + b.height / 2);
    await mod.locator('[data-buton="urechi-gata"]').click();
    await expect(mod).toHaveCount(0);
  }
  const doc = JSON.parse(await documentSalvat(page, 3)) as { piese: Array<{ operatii: Array<{ urechi: Urechi }> }> };
  expect(doc.piese[0]!.operatii.map((o) => o.urechi.numar)).toEqual([4, 2]);
});

test('„Gata” păstrează cheile necunoscute ale urechilor vechi', async ({ page }) => {
  const cu = structuredClone(RAND);
  Object.assign(cu.piese[0]!.operatii[1]!.urechi!, { nota: 'a mea' });
  await deschideRand(page, cu);
  const rand = await randAles(page, 'o2');
  await rand.locator('[data-camp="urechi-alese"]').check();
  await rand.locator('[data-buton="urechi-alege"]').click();
  const mod = page.getByTestId('mod-urechi');
  await mod.locator('[data-buton="urechi-gata"]').click();
  await expect(mod).toHaveCount(0);
  const doc = JSON.parse(await documentSalvat(page, 2)) as { piese: Array<{ operatii: Array<{ urechi: Record<string, unknown> }> }> };
  expect(doc.piese[0]!.operatii[1]!.urechi['nota']).toBe('a mea');
});

test('„Gata” refuzat (altă filă a salvat între timp) o spune pe banda modului, care rămâne deschis', async ({ page }) => {
  await page.goto('/');
  await scrieVersiune(page, RAND);
  await page.reload();
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(1);
  // O tranzacție ținută deschisă: salvarea formei noi așteaptă după ea, iar la capăt ea scrie o versiune mai nouă decât a filei.
  await page.evaluate((doc) => new Promise<void>((gata) => {
    const r = indexedDB.open('cncvs2-proiecte', 1);
    r.onsuccess = () => {
      const tx = r.result.transaction('versiuni', 'readwrite');
      const s = tx.objectStore('versiuni');
      const w = window as unknown as { elibereaza?: boolean };
      const tine = (): void => {
        s.count().onsuccess = () => {
          if (w.elibereaza) s.put(JSON.stringify({ ...doc, rev: 1000 }), ['proiect', 1000]);
          else tine();
        };
      };
      tine();
      gata();
    };
  }), RAND);
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = await randAles(page, 'o1');
  await rand.locator('[data-camp="urechi-alese"]').check();
  await rand.locator('[data-buton="urechi-alege"]').click();
  const mod = page.getByTestId('mod-urechi');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  await page.evaluate(() => { (window as unknown as { elibereaza: boolean }).elibereaza = true; });
  await expect(page.getByTestId('proiect')).toContainText('Altă filă');
  await mod.locator('[data-buton="urechi-gata"]').click();
  await expect(mod.getByTestId('urechi-refuz')).toBeVisible();
  await expect(mod.getByRole('toolbar')).toBeVisible();
  await mod.locator('[data-buton="urechi-renunta"]').click();
  await expect(mod).toHaveCount(0);
});

test('refuzul traseului spune forma pe nume, nu id-ul ei', async ({ page }) => {
  const inalte = structuredClone(RAND);
  Object.assign(inalte.piese[0]!.operatii[1]!.urechi!, { grosime: 20 });
  await page.goto('/');
  await scrieVersiune(page, inalte);
  await page.reload();
  await page.locator('[data-actiune="vedere.traseu"]').click();
  const cip = page.getByTestId('traseu-stare');
  await expect(cip).toContainText('dreptunghi 100,00 × 60,00');
  await expect(cip).not.toContainText('e1/r');
});
