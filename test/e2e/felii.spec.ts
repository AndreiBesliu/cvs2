import { test, expect, type Page } from '@playwright/test';
import { documentSalvat } from './ajutor-document.ts';
import { importaRelief } from './ajutor-relief.ts';

/**
 * „Taie în felii…” în aplicația construită (ADR 0394 §3, felia 21.C↑c-2): semisfera de corpus (30 × 30 × 15 mm, vârful 15),
 * pusă pe planșă, se taie din panou în felii de 6 mm: fereastra spune „3 felii: 6 / 6 / 3 mm” înainte de clic; „Taie în
 * felii” face trei foi noi (6, 6, 3), cu câte o piesă pe fiecare (felia, cu fereastra ei în document, și conturul), modelul
 * întreg pleacă, iar foaia primei felii devine activă, cu felia aleasă. Găurile de centrare lângă colțul foii se refuză, cu
 * motivul. Un pas de anulare întoarce totul.
 */

test.use({ locale: 'ro-RO' });

type Doc = {
  foi: Array<{ stoc: { grosime: number }; instante: Array<{ piesa: string }> }>;
  piese: Array<{ id: string; nume?: string; operatii: Array<{ tip: string; latura: string }>; radacina: { copii: Array<{ forma: Record<string, unknown> }> } }>;
};

async function cuSemisfera(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/semisfera.stl');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  // O precizie grosieră (0,5 mm), ca proba să fie scurtă; întâi cea aleasă singură la citire.
  await expect(page.getByTestId('model-grila')).toContainText('celule de');
  await page.locator('[data-camp="model-celula"]').fill('0,5');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 60 × 60 celule de 0,5 mm');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await expect(page.getByTestId('prop-model')).toBeVisible();
}

test('semisfera în felii de 6 mm: planul înainte de clic, trei foi noi (6, 6, 3) cu felia și conturul, modelul pleacă; anularea', async ({ page }) => {
  // Importul, câmpul modelului în worker și trei foi noi: câteva secunde singură, mai mult pe un runner încărcat.
  test.setTimeout(90_000);
  await cuSemisfera(page);
  await page.getByTestId('prop-model').locator('[data-buton="felii"]').click();
  const d = page.getByTestId('dialog-felii');
  await expect(d).toBeVisible();
  // Implicit, grosimea foii (18): vârful e la 15, deci o singură felie.
  await expect(d.getByTestId('felii-plan')).toHaveText('O felie: 15 mm.');
  await d.locator('[data-camp="felii-grosime"]').fill('6');
  await expect(d.getByTestId('felii-plan')).toHaveText('3 felii: 6 / 6 / 3 mm.');
  // După număr: două felii egale.
  await d.locator('[data-camp="felii-fel-numar"]').check();
  await d.locator('[data-camp="felii-numar"]').fill('2');
  await expect(d.getByTestId('felii-plan')).toHaveText('2 felii: 7,5 / 7,5 mm.');
  await d.locator('[data-camp="felii-numar"]').fill('0');
  await expect(d.locator('[data-motiv="numar"]')).toBeVisible();
  await expect(d.locator('[data-buton="felii-taie"]')).toBeDisabled();
  await d.locator('[data-camp="felii-fel-grosime"]').check();
  await expect(d.getByTestId('felii-plan')).toHaveText('3 felii: 6 / 6 / 3 mm.');
  // Găurile de centrare: piesa stă în colțul foii, deci gaura din stânga-jos ar ieși din ea.
  await d.locator('[data-camp="felii-gauri"]').check();
  await d.locator('[data-buton="felii-taie"]').click();
  await expect(d.getByTestId('felii-motiv')).toHaveText('O gaură de centrare ar ieși din foaie: mută piesa spre mijloc.');
  await d.locator('[data-camp="felii-gauri"]').uncheck();
  await d.locator('[data-buton="felii-taie"]').click();
  await expect(d).toHaveCount(0);
  // Documentul: foaia modelului, goală, și cele trei foi ale feliilor, cu grosimea lor.
  const doc = JSON.parse(await documentSalvat(page, 2)) as Doc;
  expect(doc.foi.map((f) => f.stoc.grosime)).toEqual([18, 6, 6, 3]);
  expect(doc.foi[0]?.instante).toEqual([]);
  const felii = doc.foi.slice(1).map((f) => doc.piese.find((p) => p.id === f.instante[0]?.piesa)!);
  expect(felii.map((p) => p.radacina.copii[0]?.forma['felie'])).toEqual([{ jos: 0, sus: 6 }, { jos: 6, sus: 12 }, { jos: 12, sus: 15 }]);
  for (const p of felii) {
    expect(p.radacina.copii[1]?.forma['tip']).toBe('cale');
    expect(p.operatii.map((o) => [o.tip, o.latura])).toContainEqual(['profil', 'exterior']);
  }
  // Foaia primei felii e activă, cu felia aleasă: panoul îi spune fereastra, fără butonul feliilor.
  const m = page.getByTestId('prop-model');
  await expect(m.getByTestId('felie-nota')).toContainText('de la 0,00 la 6,00 mm');
  await expect(m.locator('[data-buton="felii"]')).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
  // Un pas de anulare: o singură foaie, cu modelul întreg.
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (JSON.parse(await documentSalvat(page, 3)) as Doc).foi.length).toBe(1);
  // Modelul ales din nou, după anulare: fereastra nu se redeschide singură (s-a închis la tăiere), iar butonul e acolo.
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await expect(page.getByTestId('prop-model').locator('[data-buton="felii"]')).toBeVisible();
  await expect(page.getByTestId('dialog-felii')).toHaveCount(0);
});

test('un relief (jumătatea albă la 5 mm) în felii de 2 mm: fereastra citește grila reliefului; două felii întregi și una de 1 mm', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page);
  await page.getByTestId('prop-relief').locator('[data-buton="felii"]').click();
  const d = page.getByTestId('dialog-felii');
  await expect(d.getByTestId('felii-plan')).toHaveText('O felie: 5 mm.');
  await d.locator('[data-camp="felii-grosime"]').fill('2');
  await expect(d.getByTestId('felii-plan')).toHaveText('3 felii: 2 / 2 / 1 mm.');
  await d.locator('[data-buton="felii-taie"]').click();
  await expect(d).toHaveCount(0);
  const doc = JSON.parse(await documentSalvat(page, 2)) as Doc;
  expect(doc.foi.map((f) => f.stoc.grosime)).toEqual([18, 2, 2, 1]);
  const felii = doc.foi.slice(1).map((f) => doc.piese.find((p) => p.id === f.instante[0]?.piesa)!);
  expect(felii.map((p) => p.radacina.copii[0]?.forma['felie'])).toEqual([{ jos: 0, sus: 2 }, { jos: 2, sus: 4 }, { jos: 4, sus: 5 }]);
  // Conturul feliei e al jumătății albe (stânga, 32 × 32 mm, în sistemul reliefului), nu al celei negre.
  const varfuri = (felii[0]?.radacina.copii[1]?.forma['varfuri'] ?? []) as Array<{ p: { x: number; y: number } }>;
  const xs = varfuri.map((v) => v.p.x), ys = varfuri.map((v) => v.p.y);
  expect([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v) => Math.round(v))).toEqual([0, 32, 0, 32]);
  await expect(page.getByTestId('prop-relief').getByTestId('felie-nota')).toContainText('de la 0,00 la 2,00 mm');
  // Măsura feliei (felia 21.C↑c-5): urma ei e doar jumătatea albă (32 × 32 mm, jumătatea neagră are 0, deci n-are lemn în
  // felie), cu 2 mm de lemn: 2 048 mm³, nu 5 120 cât relieful întreg (19.1↑j: 2 048 mm² și 5,12 cm³ pe toată grila). Fața plăcii
  // e la vârful ferestrei (2 mm), deci lemnul scos e cel de pe jumătatea neagră, tot 2 048 mm³.
  await expect(page.getByTestId('relief-masura-proiectata')).toHaveText('1.024,0 mm²', { timeout: 30_000 });
  await expect(page.getByTestId('relief-masura-volum')).toHaveText('2,05 cm³');
  await expect(page.getByTestId('relief-masura-scos')).toHaveText('2,05 cm³');
  await expect(page.getByTestId('relief-masura-felie')).toHaveText('Felia de la 0,00 la 2,00 mm a modelului: se măsoară doar lemnul ei, cum îl taie lucrarea.');
  // Felia de sus (4–5 mm): un singur mm de lemn pe aceeași urmă.
  await page.locator('body').press('PageDown');
  await page.locator('body').press('PageDown');
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await expect(page.getByTestId('prop-relief').getByTestId('felie-nota')).toContainText('de la 4,00 la 5,00 mm');
  await expect(page.getByTestId('relief-masura-felie')).toContainText('de la 4,00 la 5,00 mm', { timeout: 30_000 });
  await expect(page.getByTestId('relief-masura-volum')).toHaveText('1,02 cm³');
  await expect(page.getByTestId('relief-masura-proiectata')).toHaveText('1.024,0 mm²');
});

test('un model scalat pe foaie (mânerul tras cu Shift): planul urmează modelul mărit, pe mm adevărați', async ({ page }) => {
  test.setTimeout(90_000);
  await cuSemisfera(page);
  await page.locator('[data-unealta="transformare"]').click();
  const b = await page.locator('[data-maner="ne"]').boundingBox();
  if (!b) throw new Error('mânerul ne n-are cutie');
  const a = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await page.mouse.move(a.x, a.y);
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(a.x + 40, a.y - 40, { steps: 4 });
  await page.mouse.move(a.x + 80, a.y - 80, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  // Modelul e mai mare (scara s > 1, pusă în așezarea lui: câmpul crește, matricea rămâne): vârful e la 15 · s mm, deci
  // feliile de 6 mm sunt ⌈15 · s / 6⌉.
  // Cutia instanței (cu scara ei), din panou: „L × H mm”, iar modelul întreg are 30 × 30.
  const cutie = await page.locator('.prop-rand').filter({ hasText: 'Cutia' }).first().locator('dd').innerText();
  const s = Number(cutie.split('×')[0]!.trim().replace(',', '.')) / 30;
  expect(s).toBeGreaterThan(1.2);
  await page.getByTestId('prop-model').locator('[data-buton="felii"]').click();
  const d = page.getByTestId('dialog-felii');
  await d.locator('[data-camp="felii-grosime"]').fill('6');
  const n = Math.ceil(15 * s / 6 - 1e-6);
  await expect(d.getByTestId('felii-plan')).toHaveText(new RegExp(`^${n} (de )?felii: 6 / 6 / `));
});

test('vederea 3D a unei felii (felia 21.C↑c-3): „Modelul” arată fereastra ei z′, nu modelul întreg (15 mm întreg, 6 și 3 mm feliile)', async ({ page }) => {
  // Importul, câmpul modelului și trei foi noi, apoi trei deschideri ale vederii 3D: mai mult pe un runner încărcat.
  test.setTimeout(120_000);
  await cuSemisfera(page);
  const adanc = (mm: number): string => `Modelul: vârful fiecărui relief și model 3D la fața plăcii; cel mai adânc punct la ${mm} mm sub ea`;
  const vede = async (mm: number): Promise<void> => {
    await page.locator('[data-editare="vedere-3d"]').click();
    await expect(page.getByTestId('panza-3d')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
    await expect(page.getByTestId('panza-3d')).toHaveAttribute('data-vedere', 'model');
    await expect(page.getByTestId('stare-3d-text')).toHaveText(adanc(mm));
    await page.getByTestId('panza-3d').focus();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('vedere-3d')).toHaveCount(0);
  };
  // Modelul întreg: vârful semisferei la 15 mm deasupra bazei lui.
  await vede(15);
  await page.getByTestId('prop-model').locator('[data-buton="felii"]').click();
  const d = page.getByTestId('dialog-felii');
  await d.locator('[data-camp="felii-grosime"]').fill('6');
  await expect(d.getByTestId('felii-plan')).toHaveText('3 felii: 6 / 6 / 3 mm.');
  await d.locator('[data-buton="felii-taie"]').click();
  await expect(d).toHaveCount(0);
  // Foaia primei felii e activă: fereastra [0, 6], deci cel mult 6 mm sub fața plăcii ei.
  await expect(page.getByTestId('prop-model').getByTestId('felie-nota')).toContainText('de la 0,00 la 6,00 mm');
  await vede(6);
  // A treia felie, [12, 15]: 3 mm.
  await page.locator('body').press('PageDown');
  await page.locator('body').press('PageDown');
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await expect(page.getByTestId('prop-model').getByTestId('felie-nota')).toContainText('de la 12,00 la 15,00 mm');
  await vede(3);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
