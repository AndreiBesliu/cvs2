import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { rolRelief3d } from './ajutor-relief.ts';
import { documentSalvat } from './ajutor-document.ts';
import { abatere, amestec, culoarePlansa } from './ajutor-panza.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { CULOARE_PESTE } from '../../src/relief/analiza.ts';
import { CULOARE_ASCUNS } from '../../src/app/inaccesibileCulori.ts';
import { OPACITATE_INACCESIBIL } from '../../src/app/inaccesibilPlansa.ts';

/**
 * „Unde nu ajunge freza” în vederea 3D (ADR 0393 §4, felia 21.B↑c), în Edge, cu WebGL2. Modelul, scris aici ca STL binar
 * (cutii închise, cu fețele spre afară, care se ating):
 *
 * - baza 80 × 40 × 4; două blocuri 20 × 30 × 10 pe ea (x 5–25 și 27–47, y 5–35), cu o fantă de 2 mm între ele;
 * - o ciupercă: piciorul 4 × 4 (x 58–62, y 18–22, z 4–12) și pălăria 20 × 20 × 2 (x 50–70, y 10–30, z 12–14).
 *
 * Pe hârtie, la celula de 0,5 mm (centrele nu cad pe nicio muchie): ascuns de sus e inelul pălăriei, 40² − 8² = 1 536 de celule,
 * 384 mm², cu aerul de 8 mm (de la 12 la 4), deci 3 072 mm³. Cu bila Ø20 a finisării, prea îngust e lemnul de lângă pereții
 * blocurilor (cât bila nu încape în colț: la 4 mm de perete, restul e 2 mm); fanta de 2 mm e mai îngustă decât celula de lucru
 * (q = ⌈10 / 12 / 0,5⌉ = 2, deci 1 mm), deci nu se judecă: banda spune „judecat la 1 mm”.
 */
test.use({ locale: 'ro-RO' });

type V3 = readonly [number, number, number];

/** Cele 12 triunghiuri ale unei cutii, cu fețele spre afară (în sens trigonometric privite din afară). */
function cutie(a: V3, b: V3): V3[][] {
  const p = (i: number, j: number, k: number): V3 => [i ? b[0] : a[0], j ? b[1] : a[1], k ? b[2] : a[2]];
  const patrate: V3[][] = [
    [p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), p(1, 0, 0)], // jos
    [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)], // sus
    [p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)], // față (−y)
    [p(0, 1, 0), p(0, 1, 1), p(1, 1, 1), p(1, 1, 0)], // spate (+y)
    [p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)], // stânga (−x)
    [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)], // dreapta (+x)
  ];
  return patrate.flatMap(([q0, q1, q2, q3]) => [[q0!, q1!, q2!], [q0!, q2!, q3!]]);
}

/** STL binar din triunghiuri (normalele zero: cititorul le socotește din vârfuri). */
function stl(t: readonly V3[][]): Buffer {
  const b = Buffer.alloc(84 + 50 * t.length);
  b.write('cncvs2 proba zonelor inaccesibile', 0, 'ascii');
  b.writeUInt32LE(t.length, 80);
  t.forEach((tr, k) => {
    const o = 84 + 50 * k + 12;
    tr.forEach((v, i) => { for (let a = 0; a < 3; a++) b.writeFloatLE(v[a]!, o + 12 * i + 4 * a); });
  });
  return b;
}

const MODEL = stl([
  ...cutie([0, 0, 0], [80, 40, 4]),
  ...cutie([5, 5, 4], [25, 35, 14]),
  ...cutie([27, 5, 4], [47, 35, 14]),
  ...cutie([58, 18, 4], [62, 22, 12]),
  ...cutie([50, 10, 12], [70, 30, 14]),
]);

const panza3d = (page: Page) => page.getByTestId('panza-3d');

/** Culoarea (RGB) pixelului de sub punctul (x, y, z) al lumii, în mm, după matricea ultimului cadru (ca în `model3d.vedere.spec.ts`). */
async function culoareLa(page: Page, x: number, y: number, z: number): Promise<readonly [number, number, number]> {
  return page.evaluate(([x, y, z]) => {
    const c = document.querySelector<HTMLCanvasElement>('[data-testid="panza-3d"]');
    if (!c?.dataset.pv) throw new Error('fără cadru');
    const m = c.dataset.pv.split(',').map(Number);
    const cx = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, cy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
    const cw = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    const px = Math.floor(((cx / cw + 1) / 2) * c.width), py = Math.floor(((1 - cy / cw) / 2) * c.height);
    const d = document.createElement('canvas');
    d.width = c.width;
    d.height = c.height;
    const g = d.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.drawImage(c, 0, 0);
    const p = g.getImageData(px, py, 1, 1).data;
    return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0] as const;
  }, [x, y, z] as const);
}

const violet = (c: readonly [number, number, number]): boolean => c[2] > c[0] + 20 && c[0] > c[1] + 10;
const rosu = (c: readonly [number, number, number]): boolean => c[0] > 2.5 * c[1] && c[0] > 1.5 * c[2];
const lumina = (c: readonly [number, number, number]): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Modelul pus pe planșă la 0,5 mm (160 × 80 de celule), cu „Model 3D” din Tăierea și bila finisării de Ø20. */
async function pregateste(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'ciuperca-si-blocuri.stl', mimeType: 'model/stl', buffer: MODEL });
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  // Întâi precizia aleasă singură la citire (altfel ar scrie peste cea de mai jos, dacă citirea vine după).
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 1600 × 800 celule de 0,05 mm');
  await page.locator('[data-camp="model-celula"]').fill('0,5');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 160 × 80 celule de 0,5 mm');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await rolRelief3d(page);
  await expect(page.locator('[data-camp="fin-forma"]')).toHaveValue('bila');
  await page.locator('[data-camp="fin-diametru"]').fill('20');
  await page.locator('[data-camp="fin-diametru"]').press('Enter');
  await expect(page.locator('[data-camp="fin-diametru"]')).toHaveValue('20');
}

/**
 * Programul foii, exportat (cu confirmarea ieșirii din foaie: modelul stă în colț), ca text; `schimba`, ce se scrie în fereastră
 * înaintea exportului (Exportă îl pune în document).
 */
async function exporta(page: Page, schimba?: () => Promise<void>): Promise<string> {
  await page.locator('[data-actiune="export.gcode"]').click();
  if (schimba) await schimba();
  await page.locator('[data-buton="exporta"]').click();
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toBeVisible({ timeout: 30_000 });
  await iesire.getByRole('checkbox').check();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-buton="exporta"]')).toHaveCount(0);
  return text;
}

test('pornit, modelul arată inelul de sub pălărie violet și lemnul de lângă pereți roșu; numerele, pe hârtie; programul, același', async ({ page }) => {
  // Importul, rolul, cinci exporturi, câmpul și cele două calcule în workere (de două ori): ~30 s singură, mai mult pe un runner
  // încărcat.
  test.setTimeout(120_000);
  await pregateste(page);
  const inainte = await exporta(page);
  expect(inainte).toContain('finisarea reliefului');

  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(p).toHaveAttribute('data-vedere', 'model');
  // Privit de sus (înclinarea cea mai mare), ca lemnul de lângă pereți să nu fie acoperit de blocuri.
  await p.focus();
  for (let k = 0; k < 4; k++) await page.keyboard.press('Shift+ArrowDown');
  const buton = page.locator('[data-3d="inaccesibil"]');
  await expect(buton).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('stare-3d-inacc')).toHaveCount(0);
  await expect(p).toHaveAttribute('data-inaccesibil', '0');
  const blocOprit = await culoareLa(page, 15, 20, 0), inelOprit = await culoareLa(page, 53, 20, 0), langaOprit = await culoareLa(page, 15, 2, -10);
  expect(violet(inelOprit) || rosu(langaOprit), `oprit, fără culori (${inelOprit.join(' ')} / ${langaOprit.join(' ')})`).toBe(false);

  await buton.click();
  await expect(buton).toHaveAttribute('aria-pressed', 'true');
  const cip = page.getByTestId('stare-3d-inacc');
  await expect(cip).toHaveAttribute('data-stare', 'gata', { timeout: 60_000 });
  await expect(cip).toHaveAttribute('data-aria-ascunsa', '384');
  await expect(cip).toHaveAttribute('data-volum-ascuns', '3072');
  await expect(cip).toHaveAttribute('data-aria-nejudecata', '0');
  await expect(cip).toHaveAttribute('data-freze', '1');
  await expect(cip).toHaveAttribute('data-pas', '1');
  // O singură mască socotită: un model, un loc (felia 21.B↑c-3, recenzia 48098117286).
  await expect(cip).toHaveAttribute('data-masti-socotite', '1');
  const ingust = Number(await cip.getAttribute('data-aria-ingusta'));
  // Cel puțin banda din fața blocurilor (2 × 20 mm, la cel puțin 4 mm de perete) și cel mult baza fără blocuri și pălărie.
  expect(ingust).toBeGreaterThan(160);
  expect(ingust).toBeLessThan(80 * 40 - 2 * 20 * 30 - 20 * 20);
  await expect(cip).toContainText('Ascuns de sus: 384 mm², 3,07 cm³');
  await expect(cip).toContainText(/Prea îngust pentru T\d+ · bilă Ø20: [\d,]+ mm²/);
  await expect(cip).toContainText('judecat la 1 mm');
  await expect(p).toHaveAttribute('data-inaccesibil', '1');
  await expect.poll(async () => violet(await culoareLa(page, 53, 20, 0)), { timeout: 10_000 }).toBe(true);
  expect(rosu(await culoareLa(page, 15, 2, -10)), 'lemnul din fața blocului, roșu').toBe(true);
  // Vârful blocului (ajuns de freză) rămâne cum era.
  expect(Math.abs(lumina(await culoareLa(page, 15, 20, 0)) - lumina(blocOprit))).toBeLessThan(6);
  // Cu analiza pornită și socotită, programul e tot cel de dinainte: analiza citește câmpul ținut în comun cu exportul, dar nu-l
  // schimbă (felia 21.B↑c-2, recenzia 48058245978: exporturile probei erau doar înainte de pornire și după oprire).
  expect(await exporta(page)).toBe(inainte);
  await expect(page.locator('[data-3d="inaccesibil"]')).toHaveAttribute('aria-pressed', 'true');
  // Alt T pe aceeași bilă: banda spune T-ul nou, cu aceeași mască, fără un calcul nou (câmpul, ascunsul și restul ar fi luate din
  // memorie, deci banda n-ar trece neapărat prin „se socotește”: proba numără măștile socotite, felia 21.B↑c-3).
  const cuT7 = await exporta(page, async () => {
    await page.locator('[data-nav-op][data-fel="finisare"] [data-nav]').click();
    const numar = page.locator('[data-fisa="op"][data-fel="finisare"] [data-camp="relief-scula"]');
    await numar.fill('7');
    await expect(numar).toHaveValue('7');
  });
  expect(cuT7).not.toBe(inainte);
  await expect(cip).toContainText(/Prea îngust pentru T7 · bilă Ø20: [\d,]+ mm²/);
  await expect(cip).not.toContainText('T2 ·');
  await expect(cip).toHaveAttribute('data-aria-ascunsa', '384');
  await expect(cip).toHaveAttribute('data-masti-socotite', '1');
  // Piesa pusă încă o dată pe foaie: numerele foii o numără de două ori (ADR 0393 §4, fiecare instanță). Întâi ridicată de pe
  // marginea de jos a foii, ca „+1” s-o pună pe același rând (copiile stau la cel puțin 10 mm de margini), nu pe o foaie nouă.
  const py = page.locator('[data-camp="pozitie-y"]');
  await py.fill('15');
  await py.press('Enter');
  await expect(py).toHaveValue('15');
  await page.locator('[data-buton="plus-unu"]').click();
  await expect(cip).toHaveAttribute('data-aria-ascunsa', '768', { timeout: 30_000 });
  await expect(cip).toHaveAttribute('data-volum-ascuns', '6144');
  await expect(cip).toHaveAttribute('data-aria-ingusta', String(2 * ingust));
  await expect(cip).toHaveAttribute('data-freze', '1');
  // Instanțele împart masca locului: nicio mască nouă.
  await expect(cip).toHaveAttribute('data-masti-socotite', '1');
  const doua = await exporta(page);
  expect(doua).not.toBe(cuT7);

  // Ținut în browser: după reîncărcare, comutatorul e tot pornit, iar numerele vin din nou.
  await page.reload();
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(page.locator('[data-3d="inaccesibil"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('stare-3d-inacc')).toHaveAttribute('data-aria-ascunsa', '768', { timeout: 60_000 });
  await expect(page.getByTestId('stare-3d-inacc')).toHaveAttribute('data-masti-socotite', '1');
  // Oprit: culorile pleacă.
  await page.locator('[data-3d="inaccesibil"]').click();
  await expect(page.getByTestId('stare-3d-inacc')).toHaveCount(0);
  await expect(panza3d(page)).toHaveAttribute('data-inaccesibil', '0');
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveCount(0);

  // Analiza nu intră în program (ADR 0393 §4): același G-code, octet cu octet, cu ea pornită sau oprită.
  expect(await exporta(page)).toBe(doua);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

/** Punctul (u, v) al modelului (mm, din colțul lui stânga-jos), pe foaie. */
async function peFoaieModel(page: Page): Promise<(u: number, v: number) => readonly [number, number]> {
  const d = incarca(JSON.parse(await documentSalvat(page, 1)));
  if (!d.ok) throw new Error(d.motiv);
  const el = elementeFoaie(d.doc, 0).find((e) => e.forma.tip === 'model');
  if (!el) throw new Error('modelul');
  const M = el.matrice;
  return (u, v) => [M.a * u + M.c * v + M.e, M.b * u + M.d * v + M.f];
}

test('pe planșă (felia 21.B↑e): același comutator, din panou; inelul violet și lemnul de lângă pereți roșu, peste imaginea modelului', async ({ page }) => {
  // Importul, rolul, desenul umbrit, câmpul și cele două calcule în workere: ~25 s singură, mai mult pe un runner încărcat.
  test.setTimeout(120_000);
  await pregateste(page);
  const pe = await peFoaieModel(page);
  const [xi, yi] = pe(53, 20), [xl, yl] = pe(15, 2), [xb, yb] = pe(15, 20), [xa, ya] = pe(90, 20);
  // Întâi imaginea umbrită a modelului (pe pălărie, alta decât foaia de lângă model): ea e culoarea de dedesubt.
  await expect.poll(async () => abatere(await culoarePlansa(page, xi, yi), await culoarePlansa(page, xa, ya)), { timeout: 30_000 }).toBeGreaterThan(20);
  const subI = await culoarePlansa(page, xi, yi), subL = await culoarePlansa(page, xl, yl), subB = await culoarePlansa(page, xb, yb);
  const bifa = page.getByTestId('prop-model').locator('[data-camp="inaccesibil"]');
  await expect(bifa).not.toBeChecked();

  await bifa.check();
  await expect(bifa).toBeChecked();
  // Inelul de sub pălărie (ascuns de sus): violet, la 70 % peste umbrire; lemnul din fața blocului: roșu; vârful blocului, la fel.
  await expect.poll(async () => abatere(await culoarePlansa(page, xi, yi), amestec(CULOARE_ASCUNS, subI, OPACITATE_INACCESIBIL)), { timeout: 60_000 })
    .toBeLessThan(6);
  expect(abatere(await culoarePlansa(page, xl, yl), amestec(CULOARE_PESTE, subL, OPACITATE_INACCESIBIL)), 'lemnul din fața blocului').toBeLessThan(6);
  expect(abatere(await culoarePlansa(page, xb, yb), subB), 'vârful blocului, neschimbat').toBeLessThan(4);

  // Același comutator ca pe banda vederii 3D.
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(page.locator('[data-3d="inaccesibil"]')).toHaveAttribute('aria-pressed', 'true');
  await panza3d(page).focus();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('vedere-3d')).toHaveCount(0);

  // Oprit: planșa e cum era.
  await bifa.uncheck();
  await expect.poll(async () => abatere(await culoarePlansa(page, xi, yi), subI), { timeout: 10_000 }).toBeLessThan(4);
  expect(abatere(await culoarePlansa(page, xl, yl), subL)).toBeLessThan(4);
});

test('pe felii (felia 21.C↑c-4): ascunsul din fereastra fiecărei felii (inelul pălăriei: 3 mm pe [0, 7], 5 mm pe [7, 14])', async ({ page }) => {
  // Importul, rolul, tăierea în două felii, apoi vederea 3D a fiecărei felii, cu câmpul și cele două calcule în workere.
  test.setTimeout(150_000);
  await pregateste(page);
  await page.getByTestId('prop-model').locator('[data-buton="felii"]').click();
  const d = page.getByTestId('dialog-felii');
  await d.locator('[data-camp="felii-fel-numar"]').check();
  await d.locator('[data-camp="felii-numar"]').fill('2');
  await expect(d.getByTestId('felii-plan')).toHaveText('2 felii: 7 / 7 mm.');
  await d.locator('[data-buton="felii-taie"]').click();
  await expect(d).toHaveCount(0);
  await expect(page.getByTestId('prop-model').getByTestId('felie-nota')).toContainText('de la 0.00 la 7.00 mm');
  // Pe hârtie: aerul de sub pălărie e de la 4 la 12, deci 3 mm în [0, 7] și 5 mm în [7, 14]; aria, inelul întreg (384 mm²).
  // Prea îngustul e pe z′ al fiecărei felii (pereți de 3 mm pe prima, de 7 mm pe a doua): alt rest pe fiecare, nu cel ținut al primei.
  const ingust: number[] = [];
  const vede = async (volum: string): Promise<void> => {
    await page.locator('[data-editare="vedere-3d"]').click();
    await expect(panza3d(page)).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
    const buton = page.locator('[data-3d="inaccesibil"]');
    if (await buton.getAttribute('aria-pressed') !== 'true') await buton.click();
    const cip = page.getByTestId('stare-3d-inacc');
    await expect(cip).toHaveAttribute('data-stare', 'gata', { timeout: 60_000 });
    await expect(cip).toHaveAttribute('data-aria-ascunsa', '384');
    await expect(cip).toHaveAttribute('data-volum-ascuns', volum);
    await expect(cip).toHaveAttribute('data-freze', '1');
    ingust.push(Number(await cip.getAttribute('data-aria-ingusta')));
    await panza3d(page).focus();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('vedere-3d')).toHaveCount(0);
  };
  await vede(String(384 * 3));
  await page.locator('body').press('PageDown');
  await page.getByTestId('lista-vectori').locator('button[data-instanta]').first().click();
  await expect(page.getByTestId('prop-model').getByTestId('felie-nota')).toContainText('de la 7.00 la 14.00 mm');
  await vede(String(384 * 5));
  expect(ingust[0], `prea îngust: ${ingust.join(' / ')}`).toBeGreaterThan(0);
  expect(ingust[1], `prea îngust: ${ingust.join(' / ')}`).toBeGreaterThan(0);
  expect(ingust[1]).not.toBe(ingust[0]);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
