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

test('pe relief, atingerea mandrinei oprește exportul fără „Exportă oricum”; tăișul nu mai refuză', async ({ page }) => {
  test.setTimeout(60_000); // relieful, finisarea și judecata coliziunii, în workerul CAM (ca finisare.spec.ts)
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
  await expect(bloc).toContainText('Pe relief și pe model, lemnul e chiar cel din proiect: exportul nu poate trece.');
  // Ce ar ajunge (ADR 0395 §6): pe freza atinsă, cât s-o scoți în plus sau cât de lung ar trebui tăișul.
  const propuneri = bloc.locator('[data-propuneri] li');
  await expect(propuneri).toHaveCount(1);
  await expect(propuneri.first()).toHaveText(/^T\d+: (scoate freza din mandrină cu încă [\d,]+ mm|ia o freză cu tăișul mai lung cu [\d,]+ mm|scoate freza din mandrină cu încă [\d,]+ mm și ia una cu tăișul mai lung cu [\d,]+ mm)\.$/u);
  await expect(bloc.locator('[data-camp="confirma-coliziune"]')).toHaveCount(0);
  await expect(exporta).toBeDisabled();
  await expect(page.getByText(/tăișul de 3\.5 mm/u)).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
