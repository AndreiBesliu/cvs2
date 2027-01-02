import { test, expect, type Page } from '@playwright/test';
import { impacheteaza } from '../../scripts/impacheteaza-extensie.ts';

/**
 * „Oprește peste tot” (felia 3.Bu-16, decizia owner-ului din 02.01.2027; ADR 0154, ADR 0132): cât mașina se mișcă, fiecare
 * fereastră deschisă prin poarta extensiilor (confirmarea, „Din Easy 3Draw” la imprimantă, lucrarea primită, fereastra Importă,
 * întrebarea de la închidere, fereastra unui link al extensiilor) are Oprește, sus, la vedere, iar indicatorul lucrării are
 * Oprește în orice fereastră; cu mașina oprită, indicatorul nu-l arată. Fiecare Oprește oprește emulatorul (mașina simulată),
 * la 1280 și la 360 × 640 cu fontul lat. Ferestrele se deschid de clicul omului în bandă: una care are de pregătit (programul,
 * plasele) se deschide la clicul de după pregătire, cât mașina încă se mișcă.
 */
test.use({ locale: 'ro-RO' });
const REA = Buffer.from(impacheteaza('extensii/proba-rea').octeti);
// Axul pornit și trei mișcări de 50 mm cu 30 mm/min la 1×: lucrarea ține cât toată proba.
const PROGRAM = 'G90\nG54\nM3 S1000\nG1 X50 F30\nG1 X0 F30\nG1 X50 F30\n';
const cadru = (p: Page) => p.frameLocator('iframe.cadru-extensie');
const apasa = (p: Page, ce: string) => cadru(p).locator(`[data-rea="${ce}"]`).evaluate((e) => { (e as HTMLButtonElement).click(); });
const din = (p: Page, fel: string) => p.getByTestId('extensii-banda').locator(`[data-banda="${fel}"]`);
const RULEAZA = /^(trimite|golire|terminare)$/;

/** Banda strânsă (pe telefon, ori de la două cereri): omul o desface. */
async function deschideBanda(p: Page): Promise<void> {
  const arata = p.getByTestId('extensii-banda').locator('[data-extensii="banda-arata"]');
  if (await arata.count() > 0 && await arata.getAttribute('aria-expanded') !== 'true') await arata.click();
}
/**
 * Clicul omului pe cererea din bandă; una cu pregătire („Se pregătește…”) rămâne în bandă, gata, cât mașina se mișcă: atunci
 * clicul următor o deschide.
 */
async function dinBanda(p: Page, fel: string): Promise<void> {
  await deschideBanda(p);
  await din(p, fel).locator('[data-extensii="banda-deschide"]').click();
  await expect.poll(async () => (await din(p, fel).count()) === 0 || await din(p, fel).getAttribute('data-stare') === 'gata', { timeout: 15_000 }).toBe(true);
  if (await din(p, fel).count() === 0) return;
  await deschideBanda(p);
  await din(p, fel).locator('[data-extensii="banda-deschide"]').click();
}
/** Pagina din nou (mașina simulată pornește oprită), extensia deschisă, lucrarea pornită pe mașina simulată, omul în Mașina. */
async function cuLucrare(p: Page): Promise<void> {
  await p.goto('/');
  if (await p.getByTestId('spatiu-extensie').count() === 0) {
    await p.locator('[data-extensii="buton"]').click();
    await p.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="proba-rea"]').click();
  }
  await expect(p.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  await apasa(p, 'rapid');
  await p.locator('[data-actiune="vedere.masina"]').click();
  await p.locator('[data-masina="viteza"]').selectOption('1');
  await p.locator('[data-masina="simulata"]').click();
  await expect(p.getByTestId('masina-stare')).toHaveText('Idle');
  // Mașina oprită, raportul proaspăt: indicatorul fără Oprește.
  await expect(p.getByTestId('indicator-lucrare')).toBeVisible();
  await expect(p.locator('[data-masina="indicator-opreste"]')).toHaveCount(0);
  await p.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'lung.nc', mimeType: 'text/plain', buffer: Buffer.from(PROGRAM, 'ascii') });
  await p.locator('[data-masina="start"]').click();
  await expect(p.getByTestId('masina-faza')).toHaveAttribute('data-faza', RULEAZA);
}
/** Butonul e întreg în ecran și primește clicul (nimic deasupra lui), apoi îl apasă: emulatorul se oprește. */
async function oprestePrin(p: Page, selector: string, ce: string): Promise<void> {
  const b = p.locator(selector);
  await expect(b, `${ce}: Oprește`).toBeVisible();
  await expect(b, `${ce}: Oprește, întreg în ecran`).toBeInViewport({ ratio: 1 });
  expect(await b.evaluate((e) => {
    const r = e.getBoundingClientRect();
    return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-masina]') === e;
  }), `${ce}: Oprește primește clicul`).toBe(true);
  await b.click();
  await expect(p.getByTestId('masina-faza'), `${ce}: emulatorul s-a oprit`).not.toHaveAttribute('data-faza', RULEAZA, { timeout: 10_000 });
}

type Fereastra = { readonly nume: string; readonly ceri: (p: Page) => Promise<void>; readonly fel: string; readonly fereastra: (p: Page) => ReturnType<Page['locator']> };
const FERESTRE: readonly Fereastra[] = [
  {
    // Cât rulează o lucrare, încărcarea cerută de extensie se refuză pe loc („in-lucru”); reluarea, în pauză, cere confirmarea.
    nume: 'confirmarea reluării', fel: 'confirmare', fereastra: (p) => p.getByTestId('confirmare-masina'),
    ceri: async (p) => {
      await p.locator('[data-masina="pauza"]').click();
      await expect(p.locator('[data-masina="eliberare"]')).toBeVisible({ timeout: 10_000 });
      await apasa(p, 'reia');
    },
  },
  { nume: '„Din Easy 3Draw” la imprimantă', fel: 'imprimanta', ceri: (p) => apasa(p, 'imprimanta'), fereastra: (p) => p.getByTestId('imprimanta-felie') },
  { nume: 'lucrarea primită', fel: 'lucrare', ceri: (p) => apasa(p, 'trimite'), fereastra: (p) => p.getByTestId('dialog-lucrare') },
  { nume: 'fereastra Importă', fel: 'import', ceri: (p) => apasa(p, 'propune'), fereastra: (p) => p.locator('[role="dialog"]:has(#import-titlu)') },
  {
    nume: 'întrebarea de la închidere', fel: 'inchidere', fereastra: (p) => p.getByTestId('extensii-inchidere'),
    ceri: async (p) => {
      await apasa(p, 'nesalvat');
      await expect.poll(async () => (await cadru(p).locator('[data-rea="jurnal"] li').allTextContents()).includes('nesalvat: true')).toBe(true);
      await p.locator('[data-extensii="fila"]').click();
      await p.locator('[data-extensii="inchide-fereastra"]').click();
      await p.locator('[data-actiune="vedere.masina"]').click();
    },
  },
  {
    nume: 'linkul de instalare', fel: 'link', fereastra: (p) => p.locator('[aria-modal="true"]'),
    ceri: (p) => p.evaluate((h) => { location.hash = h; }, `#instaleaza=${encodeURIComponent('https://extensii.test/rea-2.0.0.zip')}`),
  },
];

const ASEZARI = [
  { nume: '1280 × 800', latime: 1280, inaltime: 800, lat: false },
  { nume: 'telefonul 360 × 640, fontul lat', latime: 360, inaltime: 640, lat: true },
] as const;

for (const a of ASEZARI) {
  test(`Oprește în fiecare fereastră a porții și în indicator, din orice fereastră, oprește emulatorul (${a.nume})`, async ({ page, context }) => {
    test.setTimeout(300_000);
    if (a.lat) await context.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); }); });
    await page.setViewportSize({ width: a.latime, height: a.inaltime });
    await page.goto('/');
    await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'proba-rea-1.0.0.zip', mimeType: 'application/zip', buffer: REA });
    await page.locator('[data-extensii="instaleaza"]').click();
    await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);

    for (const f of FERESTRE) {
      await cuLucrare(page);
      await f.ceri(page);
      await expect(din(page, f.fel), `${f.nume}: în bandă`).toBeAttached({ timeout: 15_000 });
      await dinBanda(page, f.fel);
      await expect(f.fereastra(page), `${f.nume}: deschisă`).toBeVisible({ timeout: 10_000 });
      // Focusul nu e pe Oprește (Escape și focusul rămân ale ferestrei: „Nu”).
      expect(await page.evaluate(() => document.activeElement?.getAttribute('data-masina') ?? null), `${f.nume}: focusul`).not.toBe('opreste-dialog');
      await oprestePrin(page, '[data-masina="opreste-dialog"]', f.nume);
      // Mașina oprită: Oprește pleacă din fereastră (cât nu se mai mișcă).
      await expect(page.locator('[data-masina="opreste-dialog"]'), `${f.nume}: Oprește după oprire`).toHaveCount(0, { timeout: 10_000 });
    }

    // Indicatorul, în fiecare fereastră: Mașina, Proiectarea, Imprimanta, fereastra extensiei; apăsat din Proiectare, oprește.
    await cuLucrare(page);
    for (const [fila, fereastra] of [['vedere.imprimanta', 'imprimanta'], ['vedere.masina', 'masina']] as const) {
      await page.locator(`[data-actiune="${fila}"]`).click();
      await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', fereastra);
      await expect(page.locator('[data-masina="indicator-opreste"]'), `indicatorul în ${fereastra}`).toBeInViewport({ ratio: 1 });
    }
    await page.locator('[data-extensii="fila"]').click();
    await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');
    await expect(page.locator('[data-masina="indicator-opreste"]'), 'indicatorul în fereastra extensiei').toBeInViewport({ ratio: 1 });
    await page.locator('[data-actiune="vedere.proiectare"]').click();
    await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
    await oprestePrin(page, '[data-masina="indicator-opreste"]', 'indicatorul, din Proiectare');
    await expect(page.locator('[data-masina="indicator-opreste"]')).toHaveCount(0, { timeout: 10_000 });
  });
}
