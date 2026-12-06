/**
 * Două butoane, „Importă” și „Exportă” (ADR 0294, felia 28.8↑v): în grupul fișierelor al barei de sus stau doar ele, cu
 * cuvintele; „Exportă” deschide fereastra exportului, cu cartonașele formatului sub titlu (G-code, DXF, SVG, PDF, EPS). Cu un
 * format de vectori, fereastra arată doar opțiunile lor și descarcă fișierul; formatul ales rămâne la redeschidere. Fără
 * dreptul la G-code (un plan expirat), „Exportă” se deschide, G-code-ul spune motivul, iar vectorii merg.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

/** Un cont cu planul expirat, ținut în browser înaintea pornirii (ca după o logare): fără G-code și fără mașină. */
async function cuPlanExpirat(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('cncvs2.cont', JSON.stringify({
      uid: 'u1', email: 'ana@exemplu.ro', nume: 'Ana',
      drept: { plan: 'expirat', capabilitati: ['desen', 'cam', 'export-vectori'], pana: null, calculatLa: Date.now(), zileOffline: 7 },
    }));
  });
}

/** Fereastra exportului, deschisă din bară. */
const deschide = async (page: Page): Promise<void> => {
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('#export-titlu')).toBeVisible();
};

/** Descarcă vectorii și întoarce numele fișierului. */
const descarcaVectori = async (page: Page): Promise<string> => {
  const d = page.waitForEvent('download');
  await page.locator('[data-vectori="exporta"]').click();
  return (await d).suggestedFilename();
};

test('bara: în grupul fișierelor, doar „Importă” și „Exportă”, cu cuvintele; pe foaia goală, „Exportă” e oprit, cu motivul', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  // Ordinea rea, forțată (felia 28.8↑w, ca 3.Bd): modulul editării vine cu întârziere, ca pe un runner lent. Butoanele
  // fișierelor sunt ale carcasei și se văd înaintea lui; bara măsurată atunci n-are uneltele, deci e mai îngustă.
  await page.route(/\/assets\/Editare-[^/]+\.js$/, async (r) => {
    await new Promise((ok) => setTimeout(ok, 600));
    await r.continue();
  });
  await page.goto('/');
  const grup = page.locator('[data-grup="fisier"]');
  await expect(grup.locator('[data-actiune="export.gcode"]')).toBeVisible();
  const ordine = await grup.locator('button').evaluateAll((b) => b.map((x) => x.getAttribute('data-actiune')));
  expect(ordine).toEqual(['import.svg', 'export.gcode']);
  // Cuvintele se văd (nu doar în sfat): o cutie cât cuvântul, în buton.
  for (const [id, cuvant] of [['import.svg', 'Importă'], ['export.gcode', 'Exportă']] as const) {
    const e = grup.locator(`[data-actiune="${id}"] > .eticheta`);
    await expect(e).toHaveText(cuvant);
    expect((await e.boundingBox())?.width ?? 0).toBeGreaterThan(30);
  }
  // Butonul „Exportă vectori” și panoul lui au plecat, din bară și din extensie.
  await expect(page.locator('[data-editare="vectori"], #loc-vectori, [data-testid="extensie-vectori"]')).toHaveCount(0);
  const exporta = page.locator('[data-actiune="export.gcode"]');
  await expect(exporta).toBeDisabled();
  await expect(exporta).toHaveAttribute('title', 'Desenează întâi ceva.');
  // Bara întreagă încape în fereastră, sub meniul global. Întreagă e abia cu uneltele editării: proba le așteaptă, apoi cere
  // că bara măsurată chiar le are.
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  const bara = await page.locator('.insula.bara').boundingBox();
  expect(await page.locator('.insula.bara [data-editare="lipire"]').count()).toBe(1);
  expect(bara!.x + bara!.width).toBeLessThanOrEqual(1280);
});

test('Exportă: cartonașele formatului; DXF arată doar vectorii și descarcă fișierul; formatul rămâne la redeschidere; paleta pe G-code', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await deschide(page);
  const formate = page.locator('[data-formate] [data-format]');
  await expect(formate).toHaveText(['G-code', 'DXF', 'SVG', 'PDF', 'EPS', 'Laser']);
  await expect(page.locator('[data-format="gcode"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#export-titlu')).toHaveText('Exportă G-code (GRBL 1.1)');
  await expect(page.locator('[data-lista]')).toBeVisible();
  await expect(page.locator('[data-buton="exporta"]')).toBeVisible();

  await page.locator('[data-format="dxf"]').click();
  await expect(page.locator('[data-format="dxf"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#export-titlu')).toHaveText('Exportă vectori (DXF)');
  // Doar vectorii: fără lista operațiilor și fără Exportă-ul programului.
  await expect(page.locator('[data-lista]')).toHaveCount(0);
  await expect(page.locator('[data-buton="exporta"]')).toHaveCount(0);
  await expect(page.locator('[data-fisa-vectori]')).toBeVisible();
  expect(await descarcaVectori(page)).toBe('cncvs2-foaia-1.dxf');
  await expect(page.getByTestId('stare-vectori')).toHaveText('Descărcat cncvs2-foaia-1.dxf (entități: 1, straturi: 1)');
  // Alt format: starea de dinainte pleacă.
  await page.locator('[data-format="svg"]').click();
  await expect(page.getByTestId('stare-vectori')).toHaveCount(0);
  await expect(page.locator('#export-titlu')).toHaveText('Exportă vectori (SVG)');
  await page.locator('[data-vectori="inchide"]').click();
  await expect(page.locator('#export-titlu')).toHaveCount(0);

  // Redeschisă, pe formatul ales ultima oară; Esc o închide și pe vectori.
  await deschide(page);
  await expect(page.locator('[data-format="svg"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('body').focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('#export-titlu')).toHaveCount(0);

  // „Exportă G-code” din paletă o deschide pe G-code.
  await page.locator('[data-actiune="import.svg"]').focus();
  await page.keyboard.press('Control+k');
  await page.locator('[id="paleta-export.program"]').click();
  await expect(page.locator('[data-format="gcode"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-lista]')).toBeVisible();
});

test('cu un plan expirat, „Exportă” se deschide: G-code spune motivul, cu Exportă oprit; DXF se descarcă', async ({ page }) => {
  await cuPlanExpirat(page);
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(page.locator('[data-actiune="export.gcode"]')).toBeEnabled();
  await deschide(page);
  const oprit = page.getByTestId('export-gcode-oprit');
  await expect(oprit).toContainText('Planul contului tău nu include funcția asta');
  // Și ce merge: vectorii și laserul (recenzia 47606388826).
  await expect(oprit).toContainText('Vectorii (DXF, SVG, PDF, EPS) și laserul merg.');
  await expect(page.locator('[data-lista]')).toHaveCount(0);
  await expect(page.locator('[data-buton="exporta"]')).toHaveCount(0);
  await page.locator('[data-format="dxf"]').click();
  await expect(oprit).toHaveCount(0);
  expect(await descarcaVectori(page)).toBe('cncvs2-foaia-1.dxf');
});

test('pe a doua foaie: titlul spune foaia, iar vectorii sunt ai ei (numele fișierului, ca panoul de până acum)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
  await adauga(page, 'dreptunghi');
  await deschide(page);
  await page.locator('[data-format="dxf"]').click();
  await expect(page.locator('#export-titlu')).toHaveText('Exportă vectori (DXF) · Foaia 2');
  expect(await descarcaVectori(page)).toBe('cncvs2-foaia-2.dxf');
  // Doar dreptunghiul foii 2 (cercul stă pe foaia 1).
  await expect(page.getByTestId('stare-vectori')).toHaveText('Descărcat cncvs2-foaia-2.dxf (entități: 1, straturi: 1)');
});
