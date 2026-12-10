import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { deschideMeniulContului } from './ajutor-panza.ts';
import { importaRelief, rolFinisare } from './ajutor-relief.ts';

/**
 * Coliziunea pe relief (ADR 0392 §3, §5, felia 21.A↑c-2), în Edge: relieful de 64 × 32 px (5 mm înălțime) cu rolul „finisarea
 * reliefului”; o bilă Ø6 din catalog, ieșită doar 4 mm din mandrină (tăișul 3,5), aleasă pe rândul finisării. Mandrina de pornire
 * coboară în lemnul de lângă treapta reliefului: Exportă se oprește cu lista, fără „Exportă oricum” (pe relief, lemnul atins e
 * chiar cel din desen), cu Exportă oprit. Refuzul tăișului (adâncimea peste tăiș) nu mai apare: coada se judecă exact.
 */
test.use({ locale: 'ro-RO' });

async function bilaScurta(page: Page): Promise<void> {
  const meniu = await deschideMeniulContului(page);
  await meniu.locator('[data-meniu-cont="freze"]').click();
  const f = page.getByRole('dialog', { name: 'Frezele mele' });
  await expect(f.locator('[data-freze="stare"]')).not.toContainText(/Se citește/u);
  await f.locator('[data-freze="catalog-arata"]').click();
  await f.locator('[data-catalog="cat-bila-6"]').click();
  await f.locator('[data-freze="fisa"] [data-freze="catalog-pune"]').click();
  await expect(f.locator('[data-freze="mesaj"]')).toHaveText('Puse: 1 · erau deja: 0');
  await f.locator('[data-freze="catalog-arata"]').click();
  await f.locator('.freze-rand-nume').getByText('Bilă Ø6', { exact: true }).click();
  await f.locator('[data-freze="fisa"] [data-freze="editeaza"]').click();
  await f.locator('[data-freze-camp="tais"]').fill('3.5');
  await f.locator('[data-freze-camp="lungimeLibera"]').fill('4');
  await f.locator('[data-freze="salveaza"]').click();
  await expect(f.locator('[data-freze="mesaj"]')).toHaveText('Salvat');
  await page.keyboard.press('Escape');
  await expect(f).toHaveCount(0);
}

/** Relieful cu finisarea pe bila scurtă, exportat până la refuzul coliziunii: blocul ei și butonul Exportă. */
async function panaLaRefuz(page: Page): Promise<{ bloc: ReturnType<Page['getByTestId']>; exporta: ReturnType<Page['locator']> }> {
  await page.goto('/');
  await importaRelief(page);
  await rolFinisare(page);
  await bilaScurta(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-nav-op][data-fel="finisare"] [data-nav]').click();
  const fin = page.locator('[data-fisa="op"][data-fel="finisare"]');
  await fin.locator('[data-camp="relief-biblioteca"]').selectOption({ label: 'Bilă Ø6' });
  const exporta = page.locator('[data-buton="exporta"]');
  await exporta.click();
  // Relieful stă în colțul foii: întâi confirmarea ieșirii din foaie.
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toBeVisible();
  await iesire.getByRole('checkbox').check();
  await exporta.click();
  const bloc = page.getByTestId('coliziune');
  await expect(bloc).toBeVisible({ timeout: 30_000 });
  await expect(bloc.locator('[data-coliziune][data-trei-d]').first()).toBeVisible();
  return { bloc, exporta };
}

test('pe relief, atingerea mandrinei oprește exportul fără „Exportă oricum”; tăișul nu mai refuză', async ({ page }) => {
  test.setTimeout(60_000); // relieful, finisarea și judecata coliziunii, în workerul CAM (ca finisare.spec.ts)
  const { bloc, exporta } = await panaLaRefuz(page);
  await expect(bloc).toContainText('Pe relief și pe model, lemnul e chiar cel din proiect: așa, exportul nu poate trece.');
  await expect(bloc.locator('[data-buton="ocoleste"]')).toHaveText('Ocolește (lasă lemn)');
  // „Du-mă la …” și pe finisarea reliefului (rândurile ei nu sunt printre operațiile 2D ale ferestrei).
  await expect(bloc.locator('[data-du-coliziune]')).toHaveText(/^Du-mă la .+/u);
  // Ce ar ajunge (ADR 0395 §6): pe freza atinsă, cât s-o scoți în plus sau cât de lung ar trebui tăișul.
  const propuneri = bloc.locator('[data-propuneri] li');
  await expect(propuneri).toHaveCount(1);
  await expect(propuneri.first()).toHaveText(/^T\d+: (scoate freza din mandrină cu încă [\d,]+ mm|ia o freză cu tăișul mai lung cu [\d,]+ mm|scoate freza din mandrină cu încă [\d,]+ mm și ia una cu tăișul mai lung cu [\d,]+ mm)\.$/u);
  await expect(bloc.locator('[data-camp="confirma-coliziune"]')).toHaveCount(0);
  await expect(exporta).toBeDisabled();
  await expect(page.getByText(/tăișul de 3\.5 mm/u)).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('„Ocolește (lasă lemn)” (ADR 0395): programul ridicat se descarcă, cu linia ocolirii în antet și locurile în Rezultat', async ({ page }) => {
  test.setTimeout(90_000); // relieful, finisarea, judecata, apoi ocolirea și judecata din nou, în workerul CAM
  const { bloc } = await panaLaRefuz(page);
  const descarcare = page.waitForEvent('download');
  await bloc.locator('[data-buton="ocoleste"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('coliziune')).toHaveCount(0);
  // Antetul spune ocolirea, iar Rezultat, fiecare loc (freza, ce atingea, cât urcă), cu „Du-mă la …” la finisare.
  const linie = text.split('\n').find((l) => l.startsWith('(ocolire: '));
  expect(linie).toMatch(/^\((ocolire: \d+ (loc|locuri|de locuri), cel mult \d+\.\d{3} mm)\)$/u);
  const locuri = page.locator('[data-rezultat="ocolite"] li');
  await expect(locuri.first()).toBeVisible();
  const n = await locuri.count();
  expect(linie).toContain(n === 1 ? '1 loc,' : `${n} `);
  await expect(locuri.first()).toHaveText(/T\d+ \((mandrina|coada|motorul)[^)]*\): urcă cu [\d,]+ mm, la X [\d,]+, Y [\d,]+/u);
  // Ridicarea cea mai mare din listă e cea din antet.
  const ridicari = await locuri.evaluateAll((li) => li.map((e) => Number(e.getAttribute('data-ridicare'))));
  expect(linie).toContain(`cel mult ${Math.max(...ridicari).toFixed(3)} mm`);
  const du = locuri.first().locator('[data-du-ocolit]');
  await expect(du).toBeVisible();
  // Butonul duce la fișa finisării, cu focusul pe titlul ei.
  await du.click();
  await expect(page.locator('[data-fisa="op"][data-fel="finisare"] > h3')).toBeFocused();
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
