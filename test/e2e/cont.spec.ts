import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Contul clientului (ADR 0116), în Edge, pe instanța locală (fără Firebase). Butonul Cont deschide meniul contului (ADR
 * 0120): fără cont, logarea, manualul și sugestia, cu tastele unui meniu; logarea deschide panoul, care spune că contul nu e
 * disponibil aici, cu nota de confidențialitate (locurile operatorului marcate). Cu un cont ținut, butonul arată inițialele și
 * numele, meniul numele și proba, raportările (ADR 0116 §C) și ieșirea, care scoate contul; ferestrele raportărilor spun și
 * ele că nu sunt disponibile aici. Exportul G-code se judecă din contul ținut în browser: un drept expirat îl oprește, cu
 * motivul; unul în probă îl lasă; fără cont, ca până acum.
 */
test.use({ locale: 'ro-RO' });

const ZI = 86_400_000;
const TOATE = ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina'];

/** Contul ținut de aplicație, scris în browser înaintea pornirii (ca după o logare). */
async function cuCont(page: Page, plan: 'proba' | 'expirat', ramase = 0): Promise<void> {
  await page.addInitScript(([p, r, toate]) => {
    const acum = Date.now();
    const capabilitati = p === 'expirat' ? toate.filter((c) => c !== 'export-gcode' && c !== 'masina') : toate;
    localStorage.setItem('cncvs2.cont', JSON.stringify({
      uid: 'u1', email: 'ana@exemplu.ro', nume: 'Ana',
      drept: { plan: p, capabilitati, pana: p === 'proba' ? acum + r : null, calculatLa: acum, zileOffline: 7 },
    }));
  }, [plan, ramase, TOATE] as const);
}

test('butonul Cont deschide meniul: fără cont, logarea, manualul și sugestia; tastele meniului; logarea deschide panoul', async ({ page }) => {
  await page.goto('/');
  const buton = page.locator('[data-editare="cont"]');
  await expect(buton).toHaveText('Cont');
  await expect(buton).toHaveAttribute('title', 'Contul: logarea, planul, raportările și manualul');
  await expect(buton).toHaveAttribute('aria-haspopup', 'menu');
  await expect(buton).toHaveAttribute('aria-expanded', 'false');
  // Lângă butonul temei, sus în dreapta (cererea owner-ului din 01.11), nu în extensia barei: imediat la dreapta lui, pe
  // același rând. Manualul și sugestia nu mai stau în extensie (ADR 0120).
  await expect(page.locator('#loc-cont [data-editare="cont"]')).toHaveCount(1);
  await expect(page.locator('#loc-extensie [data-editare="cont"], #loc-extensie [data-editare="manual"], #loc-extensie [data-editare="sugestie"]')).toHaveCount(0);
  const tema = await page.locator('[data-actiune="vedere.tema"]').boundingBox();
  const cont = await buton.boundingBox();
  expect(tema && cont && cont.x >= tema.x + tema.width && cont.x - (tema.x + tema.width) < 24 && Math.abs(cont.y + cont.height / 2 - (tema.y + tema.height / 2)) < 4)
    .toBe(true);

  // Meniul: sub buton, aliniat la dreapta lui; capul spune că nu e nimeni logat; focusul pe primul rând.
  await buton.click();
  const meniu = page.getByTestId('meniu-cont');
  await expect(buton).toHaveAttribute('aria-expanded', 'true');
  await expect(meniu.locator('[data-testid="meniu-cont-cap"] strong')).toHaveText('Nu ești logat');
  await expect(meniu.locator('[data-testid="meniu-cont-cap"] span')).toHaveText('Un cont nou: 14 zile de probă, fără card');
  await expect(meniu.locator('[role="menuitem"] > span')).toHaveText(['Intră sau creează cont…', 'Proiectele…', 'Frezele mele…', 'Manualul', 'Aspectul…', 'Setări…', 'Trimite o sugestie…']);
  await expect(meniu.locator('[data-meniu-cont="manual"] kbd')).toHaveText('F1');
  await expect(meniu.locator('[data-meniu-cont="setari"] kbd')).toHaveText('Ctrl+,');
  const cutie = await meniu.boundingBox();
  const b = await buton.boundingBox();
  expect(cutie && b && Math.abs(cutie.x + cutie.width - (b.x + b.width)) < 1 && cutie.y >= b.y + b.height && cutie.y - (b.y + b.height) < 8).toBe(true);
  await expect(meniu.locator('[data-meniu-cont="intra"]')).toBeFocused();

  // Săgețile și Home / End trec între rânduri, în cerc; Escape închide meniul și întoarce focusul la buton.
  await page.keyboard.press('ArrowDown');
  await expect(meniu.locator('[data-meniu-cont="proiecte"]')).toBeFocused();
  await expect(meniu.locator('[data-meniu-cont="proiecte"] kbd')).toHaveText('Ctrl+O');
  await page.keyboard.press('ArrowDown');
  await expect(meniu.locator('[data-meniu-cont="freze"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(meniu.locator('[data-meniu-cont="manual"]')).toBeFocused();
  await page.keyboard.press('End');
  await expect(meniu.locator('[data-meniu-cont="sugestie"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(meniu.locator('[data-meniu-cont="intra"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  await expect(buton).toBeFocused();
  await expect(buton).toHaveAttribute('aria-expanded', 'false');
  // Săgeata în sus pe buton: meniul, cu focusul pe ultimul rând; un clic pe buton îl închide, iar unul în afara lui, la fel.
  await page.keyboard.press('ArrowUp');
  await expect(meniu.locator('[data-meniu-cont="sugestie"]')).toBeFocused();
  await buton.click();
  await expect(meniu).toHaveCount(0);
  await buton.click();
  await expect(meniu).toBeVisible();
  await page.getByTestId('selectie').click();
  await expect(meniu).toHaveCount(0);
  // Tab mută focusul mai departe și închide meniul.
  await buton.click();
  await expect(meniu.locator('[data-meniu-cont="intra"]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(meniu).toHaveCount(0);

  // Logarea deschide panoul contului: pe instanța locală, contul nu e disponibil.
  await buton.click();
  await meniu.locator('[data-meniu-cont="intra"]').click();
  await expect(meniu).toHaveCount(0);
  const dialog = page.getByTestId('dialog-cont');
  await expect(dialog.locator('[data-cont="indisponibil"]')).toHaveText('Contul nu e disponibil pe instanța asta (fără configurația Firebase).');
  await dialog.getByTestId('cont-nota').locator('summary').click();
  await expect(dialog.getByTestId('cont-nota')).toContainText('Operatorul datelor: [de completat de owner].');
  // Pașii dinaintea unei erori (ADR 0262 §4, A.11a) sunt spuși în notă.
  await expect(dialog.getByTestId('cont-nota')).toContainText('raportul unei erori poartă și ultimii pași dinaintea ei');
  // Proiectele salvate în cont și coșul contului (ADR 0371 §4, felia 15.C↑e-4) sunt spuse în notă.
  await expect(dialog.getByTestId('cont-nota')).toContainText('un proiect șters din cont mai stă 30 de zile în coșul contului');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('cu un cont ținut: inițialele și numele pe buton; în meniu numele, proba și ieșirea, care scoate contul', async ({ page }) => {
  await cuCont(page, 'proba', 10 * ZI - 3_600_000);
  await page.goto('/');
  const buton = page.locator('[data-editare="cont"]');
  await expect(buton.locator('.cont-initiale')).toHaveText('A');
  await expect(buton.locator('.cont-nume')).toHaveText('Ana');
  await buton.click();
  const meniu = page.getByTestId('meniu-cont');
  await expect(meniu.locator('[data-testid="meniu-cont-cap"] strong')).toHaveText('Ana');
  await expect(meniu.locator('[data-testid="meniu-cont-cap"] span')).toHaveText('Proba: încă 10 zile');
  await expect(meniu.locator('[role="menuitem"] > span')).toHaveText([
    'Contul meu…', 'Abonamentul…', 'Raportările mele', 'Proiectele…', 'Frezele mele…', 'Manualul', 'Aspectul…', 'Setări…', 'Raportează o problemă…', 'Trimite o sugestie…',
    'Ieși din cont',
  ]);
  await expect(meniu.locator('[role="separator"]')).toHaveCount(1);
  // Fără server, niciun răspuns nou: fără semn pe buton și fără număr pe rând.
  await expect(buton.getByTestId('cont-semn')).toHaveCount(0);
  await expect(meniu.getByTestId('meniu-cont-necitite')).toHaveCount(0);
  // Ieșirea, pe instanța locală (fără Firebase): pleacă contul ținut; butonul spune din nou „Cont”, cu focusul pe el.
  await meniu.locator('[data-meniu-cont="iesi"]').click();
  await expect(meniu).toHaveCount(0);
  await expect(buton).toHaveText('Cont');
  await expect(buton).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('cncvs2.cont'))).toBeNull();
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('raportările, cu un cont ținut, pe instanța locală: ambele ferestre spun că nu sunt disponibile; Escape le închide', async ({ page }) => {
  await cuCont(page, 'proba', 10 * ZI);
  await page.goto('/');
  const buton = page.locator('[data-editare="cont"]');
  await buton.click();
  await page.getByTestId('meniu-cont').locator('[data-meniu-cont="raporteaza"]').click();
  const noua = page.getByTestId('dialog-raportare');
  await expect(noua.locator('#raportare-titlu')).toHaveText('Raportează o problemă');
  await expect(noua.locator('[data-raport="indisponibil"]')).toHaveText('Raportările nu sunt disponibile pe instanța asta (fără configurația Firebase).');
  await expect(noua.locator('[data-buton="inchide-raport"]')).toHaveText('Închide');
  await page.keyboard.press('Escape');
  await expect(noua).toHaveCount(0);
  await buton.click();
  await page.getByTestId('meniu-cont').locator('[data-meniu-cont="raportari"]').click();
  const mele = page.getByTestId('dialog-raportarile-mele');
  await expect(mele.locator('#raportari-titlu')).toHaveText('Raportările mele');
  await expect(mele.locator('[data-raport="indisponibil"]')).toBeVisible();
  await mele.locator('[data-buton="inchide-raport"]').click();
  await expect(mele).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('un drept expirat ținut în browser oprește exportul G-code, cu motivul (vectorii rămân, ADR 0294)', async ({ page }) => {
  await cuCont(page, 'expirat');
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  // „Exportă” se deschide (vectorii merg pe orice plan); cu G-code ales, fereastra spune motivul, fără Exportă-ul programului.
  const exporta = page.locator('[data-actiune="export.gcode"]');
  await expect(exporta).toBeEnabled();
  await exporta.click();
  await expect(page.getByTestId('export-gcode-oprit')).toContainText('Planul contului tău nu include funcția asta (vezi Abonamentul…, în meniul contului).');
  await expect(page.locator('[data-buton="exporta"]')).toHaveCount(0);
  // „Abonamentul…” (felia 29.A↑e-2): fereastra exportului se închide, panoul abonamentului se deschide.
  await page.getByTestId('export-abonament').click();
  await expect(page.getByTestId('export-gcode-oprit')).toHaveCount(0);
  await expect(page.getByTestId('dialog-abonament')).toBeVisible();
});

test('un drept fără sender: Mașina spune de ce Pornește e oprit și duce în panoul abonamentului (29.A↑e-2)', async ({ page }) => {
  await cuCont(page, 'expirat');
  await page.goto('/');
  await page.locator('[data-actiune="vedere.masina"]').click();
  const nota = page.locator('[data-masina="fara-plan"]');
  await expect(nota).toContainText('Planul contului tău nu include pornirea unei lucrări.');
  await expect(page.locator('[data-masina="start"]')).toBeDisabled();
  await nota.locator('[data-masina="abonament"]').click();
  await expect(page.getByTestId('dialog-abonament')).toBeVisible();
});

test('fără plan oprit, niciun drum spre abonament lângă export sau Pornește', async ({ page }) => {
  await cuCont(page, 'proba', 10 * ZI);
  await page.goto('/');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.locator('[data-masina="start"]')).toHaveCount(1);
  await expect(page.locator('[data-masina="fara-plan"]')).toHaveCount(0);
});

test('cu dreptul în regulă, fereastra exportului n-are „Abonamentul…”, nici când exportul e oprit din alt motiv (29.A↑e-3)', async ({ page, context }) => {
  await cuCont(page, 'proba', 10 * ZI);
  await page.goto('/');
  await adauga(page, 'cerc');
  // Cercul e salvat (o versiune a proiectului în browser) înainte să se deschidă a doua filă.
  await expect.poll(async () => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    const n = await new Promise<number>((ok, eroare) => {
      const r = db.transaction('versiuni').objectStore('versiuni').count();
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    db.close();
    return n;
  })).toBe(1);
  // A doua filă citește proiectul (prima îl scrie) și ține fereastra exportului deschisă.
  const b = await context.newPage();
  await cuCont(b, 'proba', 10 * ZI);
  await b.goto('/');
  await expect(b.getByTestId('proiect')).toContainText('doar te uiți');
  await b.locator('[data-actiune="export.gcode"]').click();
  await expect(b.locator('[data-operatie]')).toHaveCount(1);
  await expect(b.getByTestId('export-gcode-oprit')).toHaveCount(0);
  await expect(b.getByTestId('export-abonament')).toHaveCount(0);
  // Scriitorul șterge cercul: exportul e oprit acum din alt motiv decât planul, deci fără drumul spre abonament.
  await page.locator('[data-context="document.sterge-selectia"]').click();
  await expect(b.getByTestId('export-gcode-oprit')).toContainText('Desenează întâi ceva.');
  await expect(b.getByTestId('export-abonament')).toHaveCount(0);
});

test('cu proba în curs exportul G-code merge, ca fără cont', async ({ page }) => {
  await cuCont(page, 'proba', 10 * ZI);
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(page.locator('[data-actiune="export.gcode"]')).toBeEnabled();
});
