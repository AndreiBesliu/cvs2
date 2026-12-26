import { test, expect, type Page } from '@playwright/test';
import { impacheteaza, scrieZip } from '../../scripts/impacheteaza-extensie.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';

/**
 * Poarta extensiilor (ADR 0154, felia 3.Bu-9), din probele celor două recenzii ale lui 3.Bu-8: cât mașina se mișcă (o lucrare
 * pornită), nicio cerere a unei extensii nu schimbă fereastra și nu deschide un dialog: un desen propus, o lucrare trimisă (și la
 * fiecare 300 ms), piese la imprimantă, un răspuns „imprimanta-piese” necerut (portul prins de extensie, și doar cu `stocare`), un
 * răspuns gol întârziat la „Din Easy 3Draw…”, închiderea ferestrei ei. Cererile așteaptă în banda extensiilor (rândul de jos), care
 * nu mută Oprește și nu-l acoperă, cu numele extensiei și „(extensie)”; „Deschide …” și „Renunță” sunt ale omului.
 */
test.use({ locale: 'ro-RO' });
const REA = Buffer.from(impacheteaza('extensii/proba-rea').octeti);
const E3D = Buffer.from(impacheteaza('extensii/proba-e3d').octeti);
const cadru = (page: Page) => page.frameLocator('iframe.cadru-extensie');
const banda = (page: Page, fel: string) => page.getByTestId('extensii-banda').locator(`[data-banda="${fel}"]`);

/** Pachetul extensiei rele cu alte permisiuni (aceeași intrare). */
async function reaCu(permisiuni: readonly string[]): Promise<Buffer> {
  const z = await citesteZip(REA, { fisiere: 16, octetiFisier: 1 << 20, octetiTotal: 1 << 22 });
  if (!z.ok) throw new Error('pachet');
  return Buffer.from(scrieZip(z.intrari.map((i) => {
    if (i.nume !== 'extensie.json') return i;
    const m = { ...JSON.parse(new TextDecoder().decode(i.octeti)) as Record<string, unknown>, permisiuni };
    return { nume: i.nume, octeti: new TextEncoder().encode(JSON.stringify(m)) };
  })));
}
/** O lucrare lungă pe mașina simulată, la 1×: două mișcări de 50 mm cu 30 mm/min (~3 min). */
async function lucrareLunga(page: Page): Promise<void> {
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('1');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'lung.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG1 X50 F30\nG1 X0 F30\n', 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/);
}
async function instaleaza(page: Page, nume: string, octeti: Buffer, id: string): Promise<void> {
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: nume, mimeType: 'application/zip', buffer: octeti });
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator(`[data-extensii="deschide"][data-id="${id}"]`).click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
}
/** Oprește și Pauza din indicator se pot apăsa (nimic modal deasupra, aplicația nu e inertă). */
async function stopulSubMana(page: Page): Promise<void> {
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await expect(page.locator('.aplicatie')).not.toHaveAttribute('inert');
  await page.locator('[data-masina="opreste"]').click({ trial: true, timeout: 2000 });
  await page.locator('[data-masina="indicator-pauza"]').click({ trial: true, timeout: 2000 });
}
/** Ce e sub centrul unui element (cine ar primi un clic acolo). */
async function subCentru(page: Page, selector: string): Promise<string | null> {
  return page.locator(selector).evaluate((e) => {
    const r = e.getBoundingClientRect();
    const sub = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return sub === null ? null : sub.closest('[data-masina]')?.getAttribute('data-masina') ?? sub.tagName;
  });
}

test('un desen propus și o lucrare trimisă cât rulează o lucrare: Oprește rămâne sub mână, cererile așteaptă în bandă (probele D, E, E3, P1, P2)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await lucrareLunga(page);
  await instaleaza(page, 'proba-rea-1.0.0.zip', REA, 'proba-rea');
  await cadru(page).locator('[data-rea="propune"]').click();
  await cadru(page).locator('[data-rea="trimite"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'import')).toContainText('Proba rea (extensie) a propus un desen de importat: „rau.svg”.');
  await expect(banda(page, 'lucrare')).toContainText('Proba rea (extensie) a trimis o lucrare.');
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);
  await expect(page.locator('#import-titlu')).toHaveCount(0);
  await stopulSubMana(page);
  // Extensia a primit răspunsul la desen („deschis”: fișierul a ajuns); lucrarea așteaptă omul.
  await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveText(['propune: "deschis"']);
  // „Vezi lucrarea primită”: dialogul primirii, peste Mașina, abia la clicul omului.
  await banda(page, 'lucrare').locator('[data-extensii="banda-deschide"]').click();
  await expect(page.getByTestId('dialog-lucrare')).toBeVisible();
  await page.locator('[data-masina="lucrare-renunta"]').click();
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);
  // „Deschide Importul”: Proiectarea, cu fereastra importului pe desenul propus.
  await banda(page, 'import').locator('[data-extensii="banda-deschide"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await expect(page.locator('#import-titlu')).toContainText('Importă: rau.svg');
  await expect(page.getByTestId('import-de')).toHaveText('Propus de Proba rea');
  await page.keyboard.press('Escape');
  await expect(page.locator('#import-titlu')).toHaveCount(0);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="opreste"]').click();
  await faraEroriInJurnal(page);
});

test('o lucrare trimisă la fiecare 300 ms cât rulează o lucrare: o singură cerere în bandă, „din nou”, iar Oprește se apasă din prima (probele E2, P2b)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await lucrareLunga(page);
  await instaleaza(page, 'proba-rea-1.0.0.zip', REA, 'proba-rea');
  await cadru(page).locator('[data-rea="bucla-trimite"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'lucrare')).toContainText('Proba rea (extensie) a trimis din nou o lucrare; o înlocuiește pe cea de dinainte.');
  await expect(page.getByTestId('extensii-banda').locator('[data-banda]')).toHaveCount(1);
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);
  await page.locator('[data-masina="opreste"]').click({ timeout: 2000 });
  await expect(page.getByTestId('masina-faza')).not.toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/, { timeout: 10_000 });
  // Cererile înlocuite au primit „renunțat”.
  await expect(cadru(page).locator('[data-rea="jurnal"] li').first()).toContainText('"renuntat":true');
});

for (const [cine, permisiuni] of [['cu toate permisiunile', ['masina', 'forme', 'imprimanta', 'stocare']], ['doar cu `stocare`', ['stocare']]] as const) {
  test(`un răspuns „imprimanta-piese” necerut (portul prins de extensie), ${cine}, cât rulează o lucrare: aruncat, nimic nu se schimbă (probele F, F2)`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/');
    await lucrareLunga(page);
    await instaleaza(page, 'proba-rea-1.0.0.zip', await reaCu(permisiuni), 'proba-rea');
    await cadru(page).locator('[data-rea="fals-gol"]').click();
    await cadru(page).locator('[data-rea="fals-piese"]').click();
    await page.locator('[data-actiune="vedere.masina"]').click();
    await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveText(['fals: true', 'fals: true'], { timeout: 5000 });
    // Cât ar fi apărut fereastra extensiei ori Imprimanta, dacă răspunsul ar fi trecut.
    await page.waitForTimeout(1000);
    await stopulSubMana(page);
    await expect(page.getByTestId('extensii-banda')).toHaveCount(0);
    await expect(page.getByTestId('imprimanta-felie')).toHaveCount(0);
    // Și cu mașina oprită, tot nimic: răspunsul nu fusese cerut.
    await page.locator('[data-masina="opreste"]').click();
    await expect(page.getByTestId('masina-faza')).not.toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/, { timeout: 10_000 });
    await page.locator('[data-extensii="fila"]').click();
    await cadru(page).locator('[data-rea="fals-gol"]').click();
    await page.locator('[data-actiune="vedere.masina"]').click();
    await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveCount(3, { timeout: 5000 });
    await page.waitForTimeout(500);
    await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  });
}

test('răspunsul gol întârziat la „Din Easy 3Draw…”, cu omul trecut între timp în Mașina: fereastra nu se schimbă, vestea așteaptă în bandă (proba P3)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'proba-e3d-1.0.0.zip', mimeType: 'application/zip', buffer: E3D });
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  await lucrareLunga(page);
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  await cadru(page).locator('[data-proba-e3d="lent-gol"]').click();
  await expect(cadru(page).locator('[data-proba-e3d="lent-gol"]')).toHaveAttribute('data-gata', '1');
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  await page.locator('[data-imprimanta="din-e3d"]').click();
  await expect(cadru(page).locator('[data-proba-e3d="cereri"]')).toHaveText('cereri: 1');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'extensie')).toContainText('Easy 3Draw de probă (extensie) n-a trimis nicio piesă la imprimantă.', { timeout: 8000 });
  await stopulSubMana(page);
  // „Arată extensia”: fereastra ei, la cererea omului.
  await banda(page, 'extensie').locator('[data-extensii="banda-deschide"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="opreste"]').click();
});

test('banda rămâne după închiderea extensiei, cu numele ei; după capătul lucrării, piesele trimise trec direct și golesc banda (probele G, P4)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await lucrareLunga(page);
  await instaleaza(page, 'proba-rea-1.0.0.zip', REA, 'proba-rea');
  await cadru(page).locator('[data-rea="imprimanta"]').click();
  await cadru(page).locator('[data-rea="trimite"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'imprimanta')).toContainText('Proba rea (extensie) a trimis piese la imprimantă.');
  await expect(banda(page, 'lucrare')).toContainText('Proba rea (extensie) a trimis o lucrare.');
  await expect(page.getByTestId('extensii-semn-imprimanta')).toBeAttached();
  // Extensia închisă de om: piesele rămân în bandă, cu numele extensiei instalate și „(extensie)”; lucrarea, al cărei răspuns
  // era al extensiei, pleacă odată cu ea.
  await page.locator('[data-extensii="fila"]').click();
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0);
  await expect(banda(page, 'imprimanta')).toContainText('Proba rea (extensie) a trimis piese la imprimantă.');
  await expect(banda(page, 'lucrare')).toHaveCount(0);
  await expect(banda(page, 'imprimanta').locator('[data-extensii="banda-deschide"]')).toHaveText('Deschide Imprimanta');
  await page.locator('[data-actiune="vedere.masina"]').click();
  // Cu lucrarea oprită, o trimitere nouă trece direct (dialogul, cu piesa ei), iar banda veche pleacă cu semnul ei.
  await page.locator('[data-masina="opreste"]').click();
  await expect(page.getByTestId('masina-faza')).not.toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/, { timeout: 10_000 });
  await expect(banda(page, 'imprimanta')).not.toContainText('Cât rulează');
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="proba-rea"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  await cadru(page).locator('[data-rea="imprimanta"]').click();
  const d = page.getByTestId('imprimanta-felie');
  await expect(d).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('extensii-banda')).toHaveCount(0);
  await expect(page.getByTestId('extensii-semn-imprimanta')).toHaveCount(0);
  await d.locator('[data-imprimanta="felie-renunta"]').click();
  await expect(d).toHaveCount(0);
});

test('închisă de ea însăși cât rulează o lucrare, cu fereastra ei în față: după ea vine Mașina, nu Proiectarea', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await lucrareLunga(page);
  await instaleaza(page, 'proba-rea-1.0.0.zip', REA, 'proba-rea');
  await cadru(page).locator('[data-rea="inchide"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0, { timeout: 5000 });
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await page.locator('[data-masina="opreste"]').click();
});

/** Mărimile și aranjamentele la care banda nu mută Oprește (proba G2 și P5). */
const ASEZARI = [
  { nume: 'Insule 1024', latime: 1024, inaltime: 768, aranjament: null, lat: false },
  { nume: 'Insule 1280, fontul lat', latime: 1280, inaltime: 720, aranjament: null, lat: true },
  { nume: 'Insule 1920', latime: 1920, inaltime: 1080, aranjament: null, lat: false },
  { nume: 'Clasic 1280, fontul lat', latime: 1280, inaltime: 800, aranjament: 'clasic', lat: true },
  { nume: 'telefonul 390', latime: 390, inaltime: 800, aranjament: null, lat: false },
] as const;
for (const a of ASEZARI) {
  test(`banda apare fără să mute sau să acopere Oprește și Pauza (${a.nume})`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: a.latime, height: a.inaltime });
    if (a.aranjament) await page.addInitScript((x) => { localStorage.setItem('cncvs2.aranjament', `{"v":1,"aranjament":"${x}","densitate":"normala"}`); }, a.aranjament);
    if (a.lat) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); }); });
    await page.goto('/');
    await lucrareLunga(page);
    await instaleaza(page, 'proba-rea-1.0.0.zip', REA, 'proba-rea');
    await cadru(page).locator('[data-rea="imprimanta"]').click();
    await page.locator('[data-actiune="vedere.masina"]').click();
    await page.locator('[data-masina="opreste"]').scrollIntoViewIfNeeded();
    const inainte = await page.locator('[data-masina="opreste"]').boundingBox();
    const pauza = await page.locator('[data-masina="pauza"]').boundingBox();
    await expect(banda(page, 'imprimanta')).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('extensii-semn-imprimanta')).toBeAttached();
    expect(await page.locator('[data-masina="opreste"]').boundingBox()).toEqual(inainte);
    expect(await page.locator('[data-masina="pauza"]').boundingBox()).toEqual(pauza);
    await page.locator('[data-masina="opreste"]').scrollIntoViewIfNeeded();
    expect(await subCentru(page, '[data-masina="opreste"]')).toBe('opreste');
    await page.locator('[data-masina="pauza"]').scrollIntoViewIfNeeded();
    expect(await subCentru(page, '[data-masina="pauza"]')).toBe('pauza');
    await expect(banda(page, 'imprimanta').locator('[data-extensii="banda-deschide"]')).toBeInViewport();
    await page.locator('[data-masina="opreste"]').click();
  });
}
