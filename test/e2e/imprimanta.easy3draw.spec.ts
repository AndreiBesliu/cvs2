import { test, expect, type Page } from '@playwright/test';
import { impacheteaza, scrieZip } from '../../scripts/impacheteaza-extensie.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import { clicCareInchideCadrul, clicDupaReaparitie } from './ajutor-extensii.ts';
import { eroriJurnal } from './ajutor-jurnal.ts';

/**
 * „Din Easy 3Draw” la imprimantă (ADR 0342, răspunsul 3B, felia 3.Cu-2), în Edge, cu extensia de probă `extensii/salut`:
 * - permisiunea `imprimanta` se arată la instalare, cu textul ei;
 * - „Trimite la imprimantă” din extensie (un turn pe bază, de două ori, și același turn întors) duce cvs2 în fereastra
 *   Imprimanta, cu dialogul „Din Easy 3Draw” deschis: turnul e în trepte și se feliază (două bucăți, 30 de straturi pe
 *   6 mm, la 0,2), iar cel întors are o consolă la 4,1 mm și „Descarcă STL”, care descarcă plasa lui ca STL binar;
 * - fără permisiune, cvs2 refuză trimiterea și nu deschide nimic;
 * - piese trimise încă pe drum când extensia se închide nu mai deschid fereastra Imprimanta (felia 3.Bu-6).
 * Valorile, pe hârtie: baza 20 × 20 × 2, turnul 10 × 10 până la 6; întors, turnul de jos până la 4,1 și baza de la 4 la 6,
 * deci primul strat care iese e [4; 4,2], cu mijlocul la 4,1.
 */
test.use({ locale: 'ro-RO' });

const SALUT = impacheteaza('extensii/salut').octeti;

async function varianta(schimbari: Record<string, unknown>): Promise<Buffer> {
  const z = await citesteZip(SALUT, { fisiere: 16, octetiFisier: 1 << 20, octetiTotal: 1 << 22 });
  if (!z.ok) throw new Error('pachetul de probă nu se citește');
  return Buffer.from(scrieZip(z.intrari.map((i) => {
    if (i.nume !== 'extensie.json') return i;
    const m = { ...JSON.parse(new TextDecoder().decode(i.octeti)) as Record<string, unknown>, ...schimbari };
    return { nume: i.nume, octeti: new TextEncoder().encode(JSON.stringify(m)) };
  })));
}

const cadru = (page: Page) => page.frameLocator('iframe.cadru-extensie');

async function instaleazaSiDeschide(page: Page, permisiuni: readonly string[], texte: readonly string[]): Promise<void> {
  await page.goto('/');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-1.0.0.zip', mimeType: 'application/zip', buffer: await varianta({ permisiuni }) });
  await expect(page.getByTestId('extensii-permisiuni').locator('li')).toHaveText([...texte]);
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit');
}

const STOCARE = 'Datele în browser își ține datele în browserul acesta (cel mult 16 MB)';

test('„Trimite la imprimantă” din extensie: fereastra Imprimanta, cu „Din Easy 3Draw”; turnul se feliază, cel întors pleacă ca STL', async ({ page }) => {
  await instaleazaSiDeschide(page, ['stocare', 'imprimanta'], [
    'Piesele la imprimantă trimite piese la imprimanta 3D din cvs2; tu le vezi, le alegi setările și le trimiți (nu vede imprimanta și ce e în ea)',
    STOCARE,
  ]);
  await cadru(page).locator('[data-salut="imprimanta"]').click();
  await expect(cadru(page).locator('[data-proba="imprimanta"]')).toHaveText('imprimanta: deschis');
  const d = page.getByTestId('imprimanta-felie');
  await expect(d).toBeVisible();
  await expect(d.locator('h3')).toHaveText('Din Easy 3Draw');
  const lista = page.getByTestId('imprimanta-e3d');
  await expect(lista.locator('legend')).toHaveText('Piesele trimise din Salut');
  const randuri = lista.locator('li');
  await expect(randuri).toHaveCount(2);
  await expect(randuri.nth(0)).toHaveAttribute('data-e3d', 'bun');
  await expect(randuri.nth(0)).toContainText('Turn');
  await expect(randuri.nth(0)).toContainText('2 bucăți');
  await expect(randuri.nth(0)).toContainText('în trepte: se feliază aici');
  await expect(randuri.nth(1)).toHaveAttribute('data-e3d', 'consola');
  await expect(randuri.nth(1)).toContainText('o consolă la 4,1 mm');
  // felierea: cele două turnuri, 30 de straturi la 0,2 mm
  await expect(d).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(page.getByTestId('imprimanta-felie-strat')).toHaveText(/\/ 30$/);
  // STL-ul turnului întors: 84 + 50 · 24 de octeți, cu numele lui
  const descarcare = page.waitForEvent('download');
  await randuri.nth(1).locator('[data-imprimanta="e3d-stl"]').click();
  const f = await descarcare;
  expect(f.suggestedFilename()).toBe('Turn_intors.stl');
  const cale = await f.path();
  const { statSync } = await import('node:fs');
  expect(statSync(cale).size).toBe(84 + 50 * 24);
  // Renunță închide dialogul; fereastra Imprimanta rămâne
  await d.locator('[data-imprimanta="felie-renunta"]').click();
  await expect(d).toHaveCount(0);
  await expect(page.getByTestId('imprimanta')).toBeVisible();
  expect(await eroriJurnal(page)).toEqual([]);
});

test('cu fereastra Imprimanta deschisă înainte (ținută montată), fiecare trimitere îi deschide dialogul, și după „Renunță”', async ({ page }) => {
  await instaleazaSiDeschide(page, ['stocare', 'imprimanta'], [
    'Piesele la imprimantă trimite piese la imprimanta 3D din cvs2; tu le vezi, le alegi setările și le trimiți (nu vede imprimanta și ce e în ea)',
    STOCARE,
  ]);
  // Mijlocul butonului, cât cadrul se vede: ordinea rea se forțează mai jos, cu un clic acolo.
  const b = (await cadru(page).locator('[data-salut="imprimanta"]').boundingBox())!;
  // fereastra Imprimanta, deschisă o dată: de acum rămâne montată, ascunsă cât e alta în față
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  await expect(page.getByTestId('imprimanta')).toBeVisible();
  await expect(page.getByTestId('imprimanta-felie')).toHaveCount(0);
  for (let i = 0; i < 2; i++) {
    // Clicul, chiar după ce fereastra extensiei reapare (`clicDupaReaparitie`, 3.Cu-4). Ordinea rea se forțează la fiecare
    // rulare: întâi un clic pe buton imediat după fila, care, dat înainte ca cadrul să se deseneze din nou, ajunge la pagina
    // cvs2, nu la cadru (aproape mereu; când ajunge, fereastra trece deja la Imprimanta). Clicul se repetă doar dacă n-a
    // ajuns, deci butonul lucrează o singură dată.
    await clicDupaReaparitie(page, '[data-salut="imprimanta"]', async () => {
      await page.getByTestId('fila-extensie').click();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    });
    // extensia de probă adaugă câte un rând pe clic
    await expect(cadru(page).locator('[data-proba="imprimanta"]')).toHaveText(Array.from({ length: i + 1 }, () => 'imprimanta: deschis'));
    const d = page.getByTestId('imprimanta-felie');
    await expect(d).toBeVisible();
    await expect(d.locator('h3')).toHaveText('Din Easy 3Draw');
    await expect(page.getByTestId('imprimanta-e3d').locator('li')).toHaveCount(2);
    await d.locator('[data-imprimanta="felie-renunta"]').click();
    await expect(d).toHaveCount(0);
  }
  expect(await eroriJurnal(page)).toEqual([]);
});

test('fără permisiunea `imprimanta`, cvs2 refuză trimiterea și nu deschide nimic', async ({ page }) => {
  await instaleazaSiDeschide(page, ['stocare'], [STOCARE]);
  await cadru(page).locator('[data-salut="imprimanta"]').click();
  await expect(cadru(page).locator('[data-proba="imprimanta"]')).toHaveText('imprimanta: imprimanta:permisiune');
  await expect(page.getByTestId('imprimanta-felie')).toHaveCount(0);
  await expect(page.getByTestId('spatiu-extensie')).toBeVisible();
});

test('piese trimise încă pe drum când extensia se închide (plasele se citesc abia după): fereastra Imprimanta nu se mai deschide (felia 3.Bu-6)', async ({ page }) => {
  await instaleazaSiDeschide(page, ['stocare', 'imprimanta'], [
    'Piesele la imprimantă trimite piese la imprimanta 3D din cvs2; tu le vezi, le alegi setările și le trimiți (nu vede imprimanta și ce e în ea)',
    STOCARE,
  ]);
  // Citirea plaselor (`Blob.arrayBuffer`, în pagina cvs2) stă la poartă până o lasă proba: cererea e pe drum cât extensia se
  // închide, ca o citire lentă.
  await page.evaluate(() => {
    const w = window as unknown as { lasaPlasele?: () => void };
    const poarta = new Promise<void>((r) => { w.lasaPlasele = r; });
    const citeste = Blob.prototype.arrayBuffer;
    Blob.prototype.arrayBuffer = function (this: Blob) { return poarta.then(() => citeste.call(this)); };
  });
  await clicCareInchideCadrul(page, '[data-salut="imprimanta-si-inchide"]');
  await expect(page.locator('.aplicatie')).not.toHaveAttribute('data-fereastra', 'extensie');
  await page.evaluate(() => { (window as unknown as { lasaPlasele: () => void }).lasaPlasele(); });
  // Cât ar fi apărut fereastra, dacă cererea ar fi trecut (plasa e mică: citirea și verificarea ei sunt de câteva milisecunde).
  await page.waitForTimeout(500);
  await expect(page.locator('.aplicatie')).not.toHaveAttribute('data-fereastra', 'imprimanta');
  await expect(page.getByTestId('imprimanta-felie')).toHaveCount(0);
  expect(await eroriJurnal(page)).toEqual([]);
});

test('cât rulează o lucrare pe mașină, piesele trimise nu schimbă fereastra: banda extensiilor și semnul de pe fila Imprimanta, „Deschide Imprimanta”, „Renunță”; și din fereastra Imprimanta (felia 3.Bu-8, poarta din 3.Bu-9)', async ({ page }) => {
  await page.goto('/');
  // Extensia, cu permisiunea `imprimanta`, instalată înaintea lucrării: cât mașina se mișcă nu se instalează nimic (felia 3.Bu-12).
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-1.0.0.zip', mimeType: 'application/zip', buffer: await varianta({ permisiuni: ['stocare', 'imprimanta'] }) });
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  // O lucrare lungă pe mașina simulată, la 1×: două mișcări de 50 mm cu 30 mm/min.
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('1');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'lung.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG1 X50 F30\nG1 X0 F30\n', 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/);
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit');
  // Extensia trimite piese singură (un temporizator al ei), cât omul stă în fereastra Mașina.
  const trimite = async (): Promise<void> => {
    await cadru(page).locator('[data-salut="imprimanta"]').evaluate((b) => { setTimeout(() => { (b as HTMLButtonElement).click(); }, 300); });
  };
  await trimite();
  await page.locator('[data-actiune="vedere.masina"]').click();
  const banda = page.getByTestId('extensii-banda').locator('[data-banda="imprimanta"]');
  // Numele extensiei, cu „(extensie)” lângă el: o extensie nu poate vorbi în numele aplicației.
  await expect(banda).toContainText('Salut (extensie) a trimis piese la imprimantă.');
  await expect(page.getByTestId('extensii-semn-imprimanta')).toBeAttached();
  // Fereastra Mașina rămâne în față, cu Oprește; extensia a primit răspunsul obișnuit.
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await expect(page.locator('[data-masina="opreste"]')).toBeVisible();
  await expect(cadru(page).locator('[data-proba="imprimanta"]')).toHaveText('imprimanta: deschis');
  await expect(page.getByTestId('imprimanta-felie')).toHaveCount(0);
  // Butonul arată ca un buton: cu margine și fundal (recenzia lui 3.Bu-8).
  const buton = banda.locator('[data-extensii="banda-deschide"]');
  await expect(buton).toHaveText('Deschide Imprimanta');
  expect(await buton.evaluate((b) => getComputedStyle(b).borderTopWidth)).toBe('1px');
  expect(await buton.evaluate((b) => getComputedStyle(b).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  // „Deschide Imprimanta”: primul clic pregătește piesele (le citește și le verifică; felia 3.Bu-16, fără niciun permis purtat
  // peste așteptare), iar cât mașina se mișcă cererea rămâne în bandă, gata; clicul următor deschide fereastra și dialogul, cu
  // piesele trimise, în chiar pasul lui (cu Oprește în dialog); banda și semnul pleacă.
  await buton.click();
  await expect(banda).toHaveAttribute('data-stare', 'gata', { timeout: 10_000 });
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await buton.click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'imprimanta');
  await expect(page.locator('[data-masina="opreste-dialog"]')).toBeVisible();
  const d = page.getByTestId('imprimanta-felie');
  await expect(d.locator('h3')).toHaveText('Din Easy 3Draw');
  await expect(page.getByTestId('imprimanta-e3d').locator('li')).toHaveCount(2);
  await expect(banda).toHaveCount(0);
  await expect(page.getByTestId('extensii-semn-imprimanta')).toHaveCount(0);
  await d.locator('[data-imprimanta="felie-renunta"]').click();
  await expect(d).toHaveCount(0);
  // Și cu fereastra Imprimanta în față: cât mașina se mișcă, dialogul (modal) nu se deschide singur, iar o a doua trimitere o
  // înlocuiește pe prima și spune asta.
  await trimite();
  await expect(banda).toContainText('Salut (extensie) a trimis piese la imprimantă.');
  await trimite();
  await expect(banda).toContainText('Salut (extensie) a trimis din nou piese la imprimantă; le înlocuiesc pe cele de dinainte.');
  await expect(d).toHaveCount(0);
  await expect(page.locator('.aplicatie')).not.toHaveAttribute('inert');
  // „Renunță la piese”: banda pleacă, fără dialog.
  await banda.locator('[data-extensii="banda-renunta"]').click();
  await expect(banda).toHaveCount(0);
  await expect(d).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/);
  // Lucrarea, oprită.
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="opreste"]').click();
});
