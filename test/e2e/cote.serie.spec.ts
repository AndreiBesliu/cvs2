import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Lanțul, linia de bază și „Cotează selecția” (ADR 0330 §4, felia 10.4↑d-1), în browser. Dreptunghiul de probă: „Adaugă
 * dreptunghi” (100 × 60 din (20, 20)), deci vârfurile de sus (20, 80) și (120, 80), cu mijlocul laturii de sus în (70, 80).
 */
test.use({ locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
// Cotele puse; cota următoare a seriei, desenată sub maus, nu e una dintre ele.
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]:not(.cota-noua)');

async function clic(page: Page, p: P): Promise<void> {
  const s = (await ecran(page, await vedere(page)))(p.x, p.y);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}

async function cuDreptunghi(page: Page): Promise<void> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
}

async function alegeCote(page: Page): Promise<void> {
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
}

/** Y-ul liniei de cotă a cotei `k` (mm pe foaie), citit din desenul ei pe ecran. */
async function yLinie(page: Page, k: number): Promise<number> {
  const v = await vedere(page);
  const y1 = Number(await cote(page).nth(k).locator('line.cota-linie').first().getAttribute('y1'));
  return (v.ty - y1) / v.scara;
}

test('Lanț: prima cotă din două puncte, apoi fiecare clic pune una din capătul celei dinainte, cu linia pe aceeași dreaptă; Esc încheie, fiecare cotă e un pas', async ({ page }) => {
  await cuDreptunghi(page);
  await alegeCote(page);
  await page.getByTestId('cote-fel-lant').click();
  await expect(strat(page)).toHaveAttribute('data-fel', 'lant');
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 70, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(cote(page)).toHaveCount(1);
  await expect(cote(page).first()).toHaveAttribute('data-fel', 'orizontala');
  await expect(cote(page).first()).toHaveAttribute('data-text', '50');
  await expect(strat(page)).toHaveAttribute('data-serie', 'lant');
  await expect(page.getByTestId('cote-sfat')).toContainText('capătul celei dinainte');
  // Al doilea punct al lanțului: vârful din dreapta-sus.
  await clic(page, { x: 120, y: 80 });
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-fel', 'orizontala');
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '50');
  await expect(cote(page).nth(1)).toHaveAttribute('data-stare', 'legata');
  expect(Math.abs((await yLinie(page, 1)) - (await yLinie(page, 0)))).toBeLessThan(0.01);
  // Un punct cu același X ca ultimul capăt ar măsura zero: refuzat, cu motivul.
  await clic(page, { x: 120, y: 20 });
  await expect(cote(page)).toHaveCount(2);
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toContainText('Cota ar măsura zero');
  await expect(page.getByTestId('mesaj-unealta')).toHaveAttribute('data-fel', 'refuz');
  await expect(page.getByTestId('cote-sfat')).not.toContainText('Cota ar măsura zero');
  // Al treilea: mijlocul laturii de jos, înapoi pe X, din capătul (120, 80) al celei de-a doua: 50.
  await clic(page, { x: 70, y: 20 });
  await expect(cote(page)).toHaveCount(3);
  await expect(cote(page).nth(2)).toHaveAttribute('data-text', '50');
  await page.keyboard.press('Escape');
  await expect(strat(page)).not.toHaveAttribute('data-serie', /.+/);
  await expect(page.locator('[data-unealta="cote"]')).toHaveAttribute('aria-pressed', 'true');
  // Fiecare cotă a lanțului e un pas de anulare.
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(2);
});

test('Linie de bază: toate din primul punct, linia a doua cu două înălțimi de cifră mai departe (24 px pe ecran, la cifrele de 12 px)', async ({ page }) => {
  await cuDreptunghi(page);
  await alegeCote(page);
  await page.getByTestId('cote-fel-baza').click();
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 70, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(strat(page)).toHaveAttribute('data-serie', 'baza');
  // Cota următoare, arătată sub maus înaintea clicului, stă chiar unde ajunge cea pusă.
  const tinta = (await ecran(page, await vedere(page)))(120, 80);
  await page.mouse.move(tinta.x, tinta.y, { steps: 2 });
  const aratata = page.locator('[data-testid="strat-cote"] g.cota-noua line.cota-linie').first();
  await expect(aratata).toHaveCount(1);
  const v0 = await vedere(page);
  const yAratata = (v0.ty - Number(await aratata.getAttribute('y1'))) / v0.scara;
  await page.mouse.click(tinta.x, tinta.y);
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '100');
  expect(Math.abs((await yLinie(page, 1)) - yAratata)).toBeLessThan(0.01);
  // Pasul urmează cifrele de pe ecran (felia 10.4↑h): 2 · 12 px, în mm la scara vederii.
  const pas = (2 * 12) / (await vedere(page)).scara;
  expect(Math.abs((await yLinie(page, 1)) - (await yLinie(page, 0)) - pas)).toBeLessThan(0.01);
});

test('lanțul pornește și dintr-o cotă aleasă: o orizontală pusă cu Automată, aleasă, apoi Lanț', async ({ page }) => {
  await cuDreptunghi(page);
  await alegeCote(page);
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 70, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await expect(cote(page)).toHaveCount(1);
  // Un clic pe linia cotei o alege; apoi felul Lanț pornește seria din al doilea ei capăt.
  const y = await yLinie(page, 0);
  await clic(page, { x: 45, y });
  await expect(strat(page)).toHaveAttribute('data-aleasa', /.+/);
  await page.getByTestId('cote-fel-lant').click();
  await expect(strat(page)).toHaveAttribute('data-serie', 'lant');
  await clic(page, { x: 120, y: 80 });
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '50');
});

test('Cotează selecția (clic dreapta): lățimea 100 și înălțimea 60 ale dreptunghiului ales, legate, într-un singur pas; fără selecție, rândul e oprit', async ({ page }) => {
  await cuDreptunghi(page);
  const meniu = page.getByTestId('meniu-context');
  const rand = meniu.locator('[data-meniu="coteaza-selectia"]');
  const clicDreapta = async (p: P): Promise<void> => {
    const s2 = (await ecran(page, await vedere(page)))(p.x, p.y);
    await page.mouse.click(s2.x, s2.y, { button: 'right' });
  };
  // Fără nimic ales (un clic pe foaie, departe de dreptunghi), rândul e oprit.
  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, { x: 200, y: 150 });
  await clicDreapta({ x: 200, y: 150 });
  await expect(rand).toHaveText('Cotează selecția');
  await expect(rand).toBeDisabled();
  await page.keyboard.press('Escape');
  await clic(page, { x: 70, y: 20 });
  await clicDreapta({ x: 70, y: 20 });
  await expect(rand).toBeEnabled();
  await rand.click();
  await expect(meniu).toHaveCount(0);
  // Unealta Cote pornește (bucata ei vine la cerere), cu cele două cote noi.
  await expect(page.locator('[data-unealta="cote"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(0)).toHaveAttribute('data-fel', 'orizontala');
  await expect(cote(page).nth(0)).toHaveAttribute('data-text', '100');
  await expect(cote(page).nth(1)).toHaveAttribute('data-fel', 'verticala');
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '60');
  await expect(cote(page).nth(0)).toHaveAttribute('data-stare', 'legata');
  // Lățimea stă sub dreptunghi, la distanța liniei de cotă din Setări (10 mm la cifrele de 3,5 mm), pe măsura cifrelor de
  // pe ecran (felia 10.4↑h): 10 / 3,5 din înălțimea de 12 px.
  const d = ((12 / (await vedere(page)).scara) * 10) / 3.5;
  expect(Math.abs((await yLinie(page, 0)) - (20 - d))).toBeLessThan(0.01);
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(0);
});

test('10.4↑t (ADR 0331 §3): Cotează selecția a doua oară nu pune aceleași cote din nou, și spune de ce', async ({ page }) => {
  await cuDreptunghi(page);
  const meniu = page.getByTestId('meniu-context');
  const rand = meniu.locator('[data-meniu="coteaza-selectia"]');
  const coteaza = async (): Promise<void> => {
    await page.locator('[data-unealta="selectie"]').click();
    await clic(page, { x: 70, y: 20 });
    const s2 = (await ecran(page, await vedere(page)))(70, 20);
    await page.mouse.click(s2.x, s2.y, { button: 'right' });
    await rand.click();
    await expect(page.locator('[data-unealta="cote"]')).toHaveAttribute('aria-pressed', 'true');
  };
  await coteaza();
  await expect(cote(page)).toHaveCount(2);
  await coteaza();
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toHaveText('Piesele alese au deja cotele lor.');
  await expect(page.getByTestId('mesaj-unealta')).toHaveAttribute('data-fel', 'refuz');
  await expect(page.getByTestId('cote-sfat')).not.toContainText('Piesele alese au deja cotele lor.');
  await expect(cote(page)).toHaveCount(2);
  // Un singur pas de anulare le scoate pe amândouă: a doua cerere n-a scris nimic.
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(0);
});

test('10.4↑u (ADR 0331 §3): Shift + clic alege mai multe cote; Depărtează le pune la pas, Aliniază le aduce la distanța primei', async ({ page }) => {
  await cuDreptunghi(page);
  await alegeCote(page);
  // Două cote în lanț, pe latura de sus (y = 80), cu liniile pe aceeași dreaptă (y = 95).
  await page.getByTestId('cote-fel-lant').click();
  await clic(page, { x: 20, y: 80 });
  await clic(page, { x: 70, y: 80 });
  await clic(page, { x: 70, y: 95 });
  await clic(page, { x: 120, y: 80 });
  await expect(cote(page)).toHaveCount(2);
  await page.keyboard.press('Escape');
  const y0 = await yLinie(page, 0);
  expect(Math.abs((await yLinie(page, 1)) - y0)).toBeLessThan(0.01);
  // Prima aleasă cu un clic, a doua cu Shift + clic: amândouă alese, panoul spune câte și are cele două butoane.
  await clic(page, { x: 45, y: y0 });
  await expect(page.getByTestId('panou-cota')).toBeVisible();
  await expect(page.getByTestId('cota-ordine')).toHaveCount(0);
  await page.keyboard.down('Shift');
  await clic(page, { x: 95, y: y0 });
  await page.keyboard.up('Shift');
  await expect(page.getByTestId('cota-ordine')).toContainText('2 cote alese');
  await expect(cote(page).nth(0)).toHaveClass(/cota-aleasa(?!-)/);
  await expect(cote(page).nth(1)).toHaveClass(/cota-aleasa-alta/);
  // Depărtează: prima rămâne, a doua iese în afară (în sus) cu pasul liniilor de bază, 2 · 12 px.
  const pas = (2 * 12) / (await vedere(page)).scara;
  await page.locator('[data-buton="cota-departeaza"]').click();
  await expect.poll(async () => (await yLinie(page, 1)) - y0).toBeCloseTo(pas, 2);
  expect(Math.abs((await yLinie(page, 0)) - y0)).toBeLessThan(0.01);
  // Aliniază: a doua ia distanța primei, deci se întoarce pe aceeași dreaptă.
  await page.locator('[data-buton="cota-aliniaza"]').click();
  await expect.poll(async () => Math.abs((await yLinie(page, 1)) - y0)).toBeLessThan(0.01);
  // Fiecare e un pas de anulare: după unul, a doua stă iar depărtată.
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await yLinie(page, 1)) - y0).toBeCloseTo(pas, 2);
  // Shift + clic pe a doua o scoate: rămâne una aleasă, fără butoane.
  await page.keyboard.down('Shift');
  await clic(page, { x: 95, y: y0 + pas });
  await page.keyboard.up('Shift');
  await expect(page.getByTestId('cota-ordine')).toHaveCount(0);
});

test('10.4↑v (ADR 0331 §3): două cote cu cifrele pe același loc: a doua cifră se mută pe linie, fără să se atingă', async ({ page }) => {
  await cuDreptunghi(page);
  await alegeCote(page);
  await page.getByTestId('cote-fel-orizontala').click();
  for (let k = 0; k < 2; k++) {
    await clic(page, { x: 20, y: 80 });
    await clic(page, { x: 120, y: 80 });
    await clic(page, { x: 70, y: 95 });
    await expect(cote(page)).toHaveCount(k + 1);
  }
  await page.keyboard.press('Escape');
  const cutie = async (k: number) => {
    const b = await cote(page).nth(k).locator('text').boundingBox();
    if (!b) throw new Error(`cifra ${k} n-are cutie`);
    return b;
  };
  const a = await cutie(0), b = await cutie(1);
  // Pe același rând, una lângă alta: cutiile nu se ating pe orizontală.
  expect(Math.abs(a.y - b.y)).toBeLessThan(1);
  expect(a.x + a.width <= b.x || b.x + b.width <= a.x).toBe(true);
  // Liniile, una peste alta: nicio linie nu s-a mutat.
  expect(Math.abs((await yLinie(page, 1)) - (await yLinie(page, 0)))).toBeLessThan(0.01);
});

test('10.4↑w (ADR 0331 §6): sfatul începe cu numele felului ales; un motiv rămâne cum e', async ({ page }) => {
  await cuDreptunghi(page);
  await alegeCote(page);
  const sfat = page.getByTestId('cote-sfat');
  await expect(sfat).toHaveText(/^Automată: Alege primul punct/);
  await page.getByTestId('cote-fel-orizontala').click();
  await expect(sfat).toHaveText(/^Orizontală: Alege primul punct/);
  await page.getByTestId('cote-fel-baza').click();
  await expect(sfat).toHaveText(/^Linie de bază: /);
  await page.getByTestId('cote-fel-masoara').click();
  await expect(sfat).toHaveText(/^Măsoară: Clic pe două puncte/);
});

test('10.4↑x (ADR 0331 §5): Măsoară, clic liber într-o formă: aria, perimetrul și cutia; cu Alt, o măsură obișnuită', async ({ page }) => {
  await cuDreptunghi(page);
  await alegeCote(page);
  await page.getByTestId('cote-fel-masoara').click();
  await clic(page, { x: 40, y: 40 });
  const cip = page.getByTestId('masura-forma');
  await expect(cip).toContainText('Aria 6000 mm² · perimetrul 320 mm · cutia 100 × 60 mm');
  await expect(page.getByTestId('masura-linie')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(cip).toHaveCount(0);
  // Cu Alt, același clic pune primul punct al unei măsuri, nu aria.
  await page.keyboard.down('Alt');
  await clic(page, { x: 40, y: 40 });
  await page.keyboard.up('Alt');
  await expect(cip).toHaveCount(0);
  await expect(page.getByTestId('masura-linie')).toHaveCount(1);
  // În afara formei: tot o măsură obișnuită.
  await page.keyboard.press('Escape');
  await clic(page, { x: 200, y: 150 });
  await expect(cip).toHaveCount(0);
});

test('10.4↑z-3 (ADR 0332 §3): Măsoară, Shift + clic pe două forme: distanța dintre ele, cu freza care nu încape; Esc o șterge', async ({ page }) => {
  // Dreptunghiul (20, 20)–(120, 80), cu exteriorul cu Ø6; cercul R15 adăugat în (70, 50), dus cu 10 mm în jos: (70, 40), deci
  // jos la 25, cu 5 mm până la latura de jos a dreptunghiului, sub freza de 6.
  await cuDreptunghi(page);
  await adauga(page, 'cerc');
  // Cercul ales cu un clic pe el, apoi Shift + ↓ (10 mm); lista o spune (centrul, din (70, 50) în (70, 40)).
  await clic(page, { x: 70, y: 50 });
  await page.locator('body').focus();
  await page.keyboard.press('Shift+ArrowDown');
  await expect(page.locator('.lista-vectori').getByText(/^cerc R15,00 cu centrul la X 70,00, Y 40,00$/)).toHaveCount(1);
  await alegeCote(page);
  await page.getByTestId('cote-fel-masoara').click();
  await expect(page.getByTestId('cote-sfat')).toContainText('Shift + clic pe două forme: distanța dintre ele');
  await page.keyboard.down('Shift');
  await clic(page, { x: 70, y: 40 });
  await clic(page, { x: 100, y: 70 });
  await page.keyboard.up('Shift');
  const cip = page.getByTestId('masura-forme');
  await expect(cip).toContainText('Între forme: 5 mm');
  await expect(page.getByTestId('masura-forme-freza')).toHaveText('Sub freza T1 Ø6');
  expect(Math.abs(Number(await cip.getAttribute('data-valoare')) - 5)).toBeLessThan(1e-6);
  await expect(page.getByTestId('masura-forme-linie')).toHaveCount(1);
  // Nicio măsură obișnuită și nicio arie, iar documentul are tot zero cote.
  await expect(page.getByTestId('masura-linie')).toHaveCount(0);
  await expect(page.getByTestId('masura-forma')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(cip).toHaveCount(0);
  await expect(page.getByTestId('masura-forme-linie')).toHaveCount(0);
  // Primul Escape șterge doar distanța: unealta rămâne deschisă, pe Măsoară.
  await expect(page.getByTestId('cote-bara')).toBeVisible();
  await expect(strat(page).locator('[data-cota]')).toHaveCount(0);
});
