import { test, expect, type Locator, type Page } from '@playwright/test';
import { deschideMeniulContului } from './ajutor-panza.ts';

/**
 * Culorile categoriilor din extensia barei (felia 3.Be, cererea owner-ului din 30.11.2026: „elementele din submeniu sa poata
 * avea culori pe fundal in functie de categorie […] Ca sa fie usor de recunoscut. Asta vreau sa fie configurabil de catre
 * user.”), în browser: fiecare grup al extensiei are fundalul categoriei lui; din Setări › Bara, omul oprește culorile,
 * schimbă culoarea unei categorii sau o lasă fără, alege tăria; totul se ține după reîncărcare.
 */
test.use({ locale: 'ro-RO', viewport: { width: 1400, height: 900 } });

const CATEGORII = ['aliniere', 'oglindire', 'copiere', 'forme', 'taiere', 'verificare', 'vedere'];
const IMPLICIT: Readonly<Record<string, string>> = { aliniere: 'albastru', oglindire: 'violet', copiere: 'verde', forme: 'portocaliu', taiere: 'rosu', verificare: 'galben', vedere: 'turcoaz' };
const FARA = 'rgba(0, 0, 0, 0)';

const grup = (page: Page, c: string): Locator => page.locator(`#loc-extensie .grup-extensie[data-categorie="${c}"]`);
const fundal = (l: Locator): Promise<string> => l.evaluate((e) => getComputedStyle(e).backgroundColor);
const dialog = (page: Page): Locator => page.getByTestId('dialog-setari');
const setare = (page: Page, s: string): Locator => dialog(page).locator(`[data-setare="${s}"]`);

async function porneste(page: Page): Promise<void> {
  await page.goto('/');
  // Extensia o umple modulul editării: întâi bara întreagă, apoi grupurile ei.
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await expect(page.locator('#loc-extensie .grup-extensie')).toHaveCount(CATEGORII.length);
}

async function setarileBarei(page: Page): Promise<void> {
  await (await deschideMeniulContului(page)).locator('[data-meniu-cont="setari"]').click();
  await expect(dialog(page)).toBeVisible();
  await dialog(page).locator('[data-setari-sectiune="bara"]').click();
  await expect(dialog(page).locator('[data-sectiune="bara"]')).toBeVisible();
}

test('implicit: fiecare grup al extensiei are fundalul categoriei lui, diferit de al celorlalte; secțiunile stau în grupul lor; extensia încape pe un rând', async ({ page }) => {
  await porneste(page);
  const culori: string[] = [];
  for (const c of CATEGORII) {
    await expect(grup(page, c)).toHaveAttribute('data-culoare', IMPLICIT[c]!);
    await expect(grup(page, c)).toHaveAttribute('data-tarie', 'normala');
    culori.push(await fundal(grup(page, c)));
  }
  for (const x of culori) expect(x).not.toBe(FARA);
  expect(new Set(culori).size).toBe(CATEGORII.length);
  // Ce secțiune stă în ce categorie: copierea cu offsetul; tăierea cu conversia și cotele.
  const loc: Readonly<Record<string, string>> = {
    'extensie-aliniere': 'aliniere', 'extensie-oglindire': 'oglindire', 'extensie-copiere': 'copiere', 'extensie-offset': 'copiere', 'extensie-boolean': 'forme',
    'extensie-taiere': 'taiere', 'extensie-conversie': 'taiere', 'extensie-cote': 'taiere', 'extensie-verificare': 'verificare', 'extensie-vedere': 'vedere',
  };
  for (const [sectiune, c] of Object.entries(loc)) await expect(grup(page, c).getByTestId(sectiune), sectiune).toHaveCount(1);
  // Grupurile nu lățesc extensia: la 1400 px rămâne pe un rând, în fereastră.
  const cutie = await page.locator('#loc-extensie').boundingBox();
  expect(cutie!.height).toBeLessThan(60);
  expect(cutie!.x + cutie!.width).toBeLessThanOrEqual(1400);
});

test('Setări › Bara: bifa oprește culorile; o categorie își schimbă culoarea sau rămâne fără; tăria; se țin după reîncărcare; „Înapoi la implicit”', async ({ page }) => {
  await porneste(page);
  const albastru = await fundal(grup(page, 'aliniere'));
  await setarileBarei(page);
  await expect(setare(page, 'bara.culori')).toBeChecked();
  await expect(setare(page, 'bara.culoare.aliniere')).toHaveValue('albastru');
  await expect(dialog(page).locator('[data-setari-implicit="bara"]')).toBeDisabled();

  // Oprite: niciun grup nu mai are fundal, iar alegerile culorilor se sting (rămân ținute).
  await setare(page, 'bara.culori').uncheck();
  for (const c of CATEGORII) {
    await expect(grup(page, c)).not.toHaveAttribute('data-culoare', /.+/);
    expect(await fundal(grup(page, c)), c).toBe(FARA);
  }
  await expect(setare(page, 'bara.culoare.aliniere')).toBeDisabled();
  await expect(setare(page, 'bara.tarie')).toBeDisabled();
  await setare(page, 'bara.culori').check();
  await expect(grup(page, 'aliniere')).toHaveAttribute('data-culoare', 'albastru');

  // Alinierea, roșie; vederea 3D, fără culoare; restul, neatinse.
  await setare(page, 'bara.culoare.aliniere').selectOption('rosu');
  await expect(grup(page, 'aliniere')).toHaveAttribute('data-culoare', 'rosu');
  const rosu = await fundal(grup(page, 'aliniere'));
  expect(rosu).not.toBe(albastru);
  expect(rosu).toBe(await fundal(grup(page, 'taiere')));
  await setare(page, 'bara.culoare.vedere').selectOption('fara');
  await expect(grup(page, 'vedere')).not.toHaveAttribute('data-culoare', /.+/);
  expect(await fundal(grup(page, 'vedere'))).toBe(FARA);
  await expect(grup(page, 'oglindire')).toHaveAttribute('data-culoare', 'violet');
  // Mostra de lângă listă arată culoarea aleasă.
  await expect(dialog(page).locator('[data-mostra="aliniere"]')).toHaveAttribute('data-culoare', 'rosu');
  await expect(dialog(page).locator('[data-mostra="vedere"]')).not.toHaveAttribute('data-culoare', /.+/);

  // Tăria: aceeași culoare, alt fundal, la toate grupurile.
  await setare(page, 'bara.tarie').selectOption('puternica');
  await expect(grup(page, 'aliniere')).toHaveAttribute('data-tarie', 'puternica');
  const tare = await fundal(grup(page, 'aliniere'));
  expect(tare).not.toBe(rosu);
  await setare(page, 'bara.tarie').selectOption('discreta');
  await expect(grup(page, 'oglindire')).toHaveAttribute('data-tarie', 'discreta');
  expect(await fundal(grup(page, 'aliniere'))).not.toBe(tare);

  // Se țin în browser, cu versiunea, și după reîncărcare.
  const tinut = await page.evaluate(() => JSON.parse(localStorage.getItem('cncvs2.bara') ?? 'null') as { v: number; culori: boolean; tarie: string; categorii: Record<string, string> });
  expect(tinut.v).toBe(1);
  expect(tinut.culori).toBe(true);
  expect(tinut.tarie).toBe('discreta');
  expect(tinut.categorii['aliniere']).toBe('rosu');
  expect(tinut.categorii['vedere']).toBe('fara');
  await porneste(page);
  await expect(grup(page, 'aliniere')).toHaveAttribute('data-culoare', 'rosu');
  await expect(grup(page, 'aliniere')).toHaveAttribute('data-tarie', 'discreta');
  await expect(grup(page, 'vedere')).not.toHaveAttribute('data-culoare', /.+/);

  // „Înapoi la implicit” le pune la loc pe toate.
  await setarileBarei(page);
  await expect(setare(page, 'bara.culoare.aliniere')).toHaveValue('rosu');
  await dialog(page).locator('[data-setari-implicit="bara"]').click();
  await expect(dialog(page).locator('[data-setari-implicit="bara"]')).toBeDisabled();
  for (const c of CATEGORII) await expect(grup(page, c)).toHaveAttribute('data-culoare', IMPLICIT[c]!);
  await expect(grup(page, 'aliniere')).toHaveAttribute('data-tarie', 'normala');
  expect(await fundal(grup(page, 'aliniere'))).toBe(albastru);
});

/**
 * Contrastul (WCAG) dintre culoarea iconițelor și fundalul fiecărui grup, așa cum se văd: fundalul grupului e amestecat peste
 * al insulei, pe un canvas de un pixel. Întoarce și dacă fundalul grupului chiar diferă de al insulei.
 */
async function contraste(page: Page): Promise<readonly { readonly categorie: string | null; readonly contrast: number; readonly colorat: boolean }[]> {
  return page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    const rgb = (straturi: readonly string[]): readonly [number, number, number] => {
      x.clearRect(0, 0, 1, 1);
      for (const s of straturi) {
        x.fillStyle = s;
        x.fillRect(0, 0, 1, 1);
      }
      const d = x.getImageData(0, 0, 1, 1).data;
      return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0];
    };
    const lum = (k: readonly [number, number, number]): number => {
      const f = (v: number): number => { const u = v / 255; return u <= 0.03928 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(k[0]) + 0.7152 * f(k[1]) + 0.0722 * f(k[2]);
    };
    const insula = getComputedStyle(document.querySelector('#loc-extensie')!).backgroundColor;
    const fond = rgb([insula]);
    return Array.from(document.querySelectorAll('#loc-extensie .grup-extensie')).map((g) => {
      const fundal = rgb([insula, getComputedStyle(g).backgroundColor]);
      const text = rgb([insula, getComputedStyle(g.querySelector('button')!).color]);
      const a = lum(fundal), b = lum(text);
      return { categorie: g.getAttribute('data-categorie'), contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), colorat: fundal.join() !== fond.join() };
    });
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`tema ${tema === 'dark' ? 'întunecată' : 'luminoasă'}: la orice tărie, fiecare grup își are fundalul, iar iconițele rămân lizibile pe el (contrast de cel puțin 4,5)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    for (const tarie of ['discreta', 'normala', 'puternica']) {
      await page.addInitScript((t) => { localStorage.setItem('cncvs2.bara', JSON.stringify({ v: 1, culori: true, tarie: t, categorii: {} })); }, tarie);
      await porneste(page);
      await expect(grup(page, 'aliniere')).toHaveAttribute('data-tarie', tarie);
      const m = await contraste(page);
      expect(m.map((k) => k.categorie)).toEqual(CATEGORII);
      for (const k of m) {
        expect(k.colorat, `${tarie}, ${k.categorie}: fundalul se vede`).toBe(true);
        expect(k.contrast, `${tarie}, ${k.categorie}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
}
