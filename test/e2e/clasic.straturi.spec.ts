/**
 * Clasicul, felia 28.2↑-14 (ADR 0254 §2): docul din stânga are filele Proiect și Vectori. Pe Vectori, straturile foii active
 * după felul tăieturii, cu ochiul (pânza nu le mai desenează) și lacătul (clicul și cadrul nu le mai aleg), doar pe ecran:
 * documentul și arborele rămân neatinse. Cu un dreptunghi (exterior) și un cerc în el (interior).
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga, culoarePlansa, ecran, vedere, abatere } from './ajutor-panza.ts';

const CHEIE = 'cncvs2.aranjament';

test.use({ locale: 'ro-RO' });

async function cuAranjament(page: Page, aranjament: 'clasic' | 'modern', lat = false, limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.addInitScript(([cheie, a, l, fl]) => {
    localStorage.setItem(cheie, `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
    localStorage.setItem('cncvs2.limba', l);
    if (fl) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [CHEIE, aranjament, limba, lat] as const);
}

/** Dreptunghiul de 100 × 60 din (20, 20) și cercul de rază 15 din (70, 50), în el. */
async function douaForme(page: Page): Promise<void> {
  await expect(page.locator('[data-loc="stare"] [data-editare="lipire"]')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.keyboard.press('Escape');
}

const lista = (page: Page) => page.locator('.doc-stanga [data-panou="lista"]');
const fila = (page: Page, nume: string) => lista(page).getByRole('tab', { name: nume, exact: true });

test('filele Proiect și Vectori: Proiect e arborele de azi; Vectori arată straturile după rol, cu numărul pieselor', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await douaForme(page);
  await expect(fila(page, 'Proiect')).toHaveAttribute('aria-selected', 'true');
  await expect(lista(page).getByTestId('lista-vectori')).toBeVisible();
  await expect(page.getByTestId('straturi-ecran')).toHaveCount(0);
  await fila(page, 'Vectori').click();
  await expect(fila(page, 'Vectori')).toHaveAttribute('aria-selected', 'true');
  await expect(lista(page).getByTestId('lista-vectori')).toBeHidden();
  const s = page.getByTestId('straturi-ecran');
  await expect(s.locator('tr[data-strat]')).toHaveCount(2);
  await expect(s.locator('tr[data-strat="exterior"]')).toContainText('Exterior');
  await expect(s.locator('tr[data-strat="exterior"]')).toContainText('o piesă');
  await expect(s.locator('tr[data-strat="interior"]')).toContainText('Interior');
  // Săgețile trec între file (focusul merge cu fila).
  await fila(page, 'Vectori').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(fila(page, 'Proiect')).toHaveAttribute('aria-selected', 'true');
  await expect(fila(page, 'Proiect')).toBeFocused();
  await expect(lista(page).getByTestId('lista-vectori')).toBeVisible();
  // Strâns, panoul nu-și arată filele.
  await page.locator('[data-actiune="vedere.lista"]').click();
  await expect(lista(page).locator('.file-stanga')).toBeHidden();
});

test('ochiul ascunde stratul doar pe pânză: cercul dispare și nu se mai alege, iar arborele îl are în continuare', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await douaForme(page);
  const v = await vedere(page);
  const pe = await ecran(page, v);
  const foaie = await culoarePlansa(page, 70, 30, 3);
  // Pe linia cercului, pânza are culoarea liniei, nu a foii.
  expect(abatere(await culoarePlansa(page, 85, 50, 1), foaie)).toBeGreaterThan(40);
  // Un clic în cerc alege cercul (forma cea mai mică care cuprinde punctul).
  let c = pe(70, 50);
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId('selectie')).toContainText('cerc');
  await fila(page, 'Vectori').click();
  const ochi = page.locator('[data-strat-ochi="interior"]');
  await expect(ochi).toHaveAttribute('aria-pressed', 'true');
  await ochi.click();
  await expect(ochi).toHaveAttribute('aria-pressed', 'false');
  // Cercul ales iese din selecție când i se ascunde stratul.
  await expect(page.getByTestId('selectie')).not.toContainText('cerc');
  await vedere(page);
  await expect.poll(async () => abatere(await culoarePlansa(page, 85, 50, 1), foaie)).toBeLessThan(12);
  // Același clic alege acum dreptunghiul de sub el.
  c = pe(70, 50);
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId('selectie')).toContainText('dreptunghi');
  // Documentul n-a pierdut nimic: arborele are tot două piese.
  await fila(page, 'Proiect').click();
  await expect(lista(page).locator('button[data-instanta]')).toHaveCount(2);
  // Ochiul pornit din nou îl desenează la loc.
  await fila(page, 'Vectori').click();
  await ochi.click();
  await vedere(page);
  await expect.poll(async () => abatere(await culoarePlansa(page, 85, 50, 1), foaie)).toBeGreaterThan(40);
});

test('lacătul: stratul se vede, dar clicul și cadrul nu-l mai aleg', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await douaForme(page);
  const pe = await ecran(page, await vedere(page));
  await fila(page, 'Vectori').click();
  await page.locator('[data-strat-lacat="exterior"]').click();
  await expect(page.locator('[data-strat-lacat="exterior"]')).toHaveAttribute('aria-pressed', 'true');
  // Pe latura dreptunghiului, clicul nu-l mai alege.
  const l = pe(20, 50);
  await page.mouse.click(l.x, l.y);
  await expect(page.getByTestId('selectie')).toContainText('Nimic selectat');
  // Un cadru peste tot desenul prinde doar cercul.
  const a = pe(5, 95), b = pe(140, 5);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('selectie')).toContainText('cerc');
  const gol = pe(180, 120);
  await page.mouse.click(gol.x, gol.y);
  await expect(page.getByTestId('selectie')).toContainText('Nimic selectat');
  // Un cadru pornit din interiorul dreptunghiului blocat pornește ca pe gol (nu-l ia drept clic pe formă) și prinde cercul.
  const c = pe(30, 25), d = pe(140, 95);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move((c.x + d.x) / 2, (c.y + d.y) / 2, { steps: 4 });
  await page.mouse.move(d.x, d.y, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByTestId('selectie')).toContainText('cerc');
  await expect(page.getByTestId('selectie')).not.toContainText('dreptunghi');
  await page.mouse.click(gol.x, gol.y);
  await expect(page.getByTestId('selectie')).toContainText('Nimic selectat');
  // Clicul dreapta pe latura lui nu-l alege nici el.
  await page.mouse.click(l.x, l.y, { button: 'right' });
  await expect(page.getByTestId('selectie')).toContainText('Nimic selectat');
  await page.keyboard.press('Escape');
  // Deblocat, clicul îl alege din nou.
  await page.locator('[data-strat-lacat="exterior"]').click();
  await page.mouse.click(l.x, l.y);
  await expect(page.getByTestId('selectie')).toContainText('dreptunghi');
});

for (const care of ['ascuns', 'blocat'] as const) {
  test(`o formă aleasă care trece, prin rolul ei, într-un strat ${care} iese din selecție (felia 28.2↑-30, cerută ca -14b)`, async ({ page }) => {
    await cuAranjament(page, 'clasic');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await douaForme(page);
    const pe = await ecran(page, await vedere(page));
    await fila(page, 'Vectori').click();
    // Stratul Interior (al cercului), ascuns sau blocat.
    await page.locator(care === 'ascuns' ? '[data-strat-ochi="interior"]' : '[data-strat-lacat="interior"]').click();
    // Dreptunghiul (Exterior) se alege, apoi primește din panou rolul „interior”: trece în stratul ascuns / blocat.
    const l = pe(20, 50);
    await page.mouse.click(l.x, l.y);
    await expect(page.getByTestId('selectie')).toContainText('dreptunghi');
    await page.getByTestId('prop-taierea').locator('[data-camp="rol"]').selectOption('interior');
    await expect(page.locator('[data-strat="exterior"]')).toHaveCount(0);
    // Nu mai rămâne ales: nici cutia, nici Delete nu lucrează pe o formă pe care n-o vezi sau n-o poți apuca.
    await expect(page.getByTestId('selectie')).toContainText('Nimic selectat');
    await page.keyboard.press('Delete');
    await fila(page, 'Proiect').click();
    await expect(lista(page).locator('button[data-instanta]')).toHaveCount(2);
  });
}

test('Insulele n-au filele; pe telefon nici Clasicul', async ({ page }) => {
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await expect(lista(page).getByTestId('lista-vectori')).toBeVisible();
  await expect(page.locator('.file-stanga')).toHaveCount(0);
});

for (const limba of ['ro', 'en'] as const) {
  test(`la 1024 px, cu fontul lat (${limba}): filele încap în panou, lângă butonul care îl strânge`, async ({ page }) => {
    await cuAranjament(page, 'clasic', true, limba);
    await page.setViewportSize({ width: 1024, height: 700 });
    await page.goto('/');
    await douaForme(page);
    const file = lista(page).locator('.file-stanga');
    await expect(file).toBeVisible();
    const m = await file.evaluate((el) => {
      const p = el.parentElement?.getBoundingClientRect(), r = el.getBoundingClientRect();
      const buton = el.parentElement?.querySelector(':scope > button')?.getBoundingClientRect();
      return { lat: el.scrollWidth - el.clientWidth, st: r.left - (p?.left ?? 0), dr: (p?.right ?? 0) - r.right, peste: buton ? r.right > buton.left : true };
    });
    expect(m.lat).toBeLessThanOrEqual(0);
    expect(m.st).toBeGreaterThanOrEqual(0);
    expect(m.peste).toBe(false);
    await lista(page).getByRole('tab').nth(1).click();
    const s = page.getByTestId('straturi-ecran');
    await expect(s.locator('tr[data-strat]')).toHaveCount(2);
    const ies = await s.evaluate((el) => [...el.querySelectorAll('tr')].some((tr) => tr.getBoundingClientRect().right > el.getBoundingClientRect().right + 0.5));
    expect(ies).toBe(false);
  });
}

/** Ce scrie arborele despre al treilea rând (dreptunghiul desenat), ca lățimea lui în mm. */
async function latimeaNoului(page: Page): Promise<number> {
  const rand = lista(page).getByTestId('lista-vectori').locator('button[data-instanta]').nth(2);
  await expect(rand).toContainText('dreptunghi');
  const m = /dreptunghi ([\d,]+) ×/.exec((await rand.textContent()) ?? '');
  const v = m?.[1];
  if (v === undefined) throw new Error('rândul n-are lățimea');
  return Number(v.replace(',', '.'));
}

// Recenzia lui 28.2↑-30: o formă de pe un strat ascuns nu dă ținte de lipire, una de pe un strat blocat da (se vede).
for (const fel of ['ascuns', 'blocat'] as const) {
  test(`desenul nu se lipește de un strat ${fel === 'ascuns' ? 'ascuns' : 'blocat (ba da: se vede)'}`, async ({ page }) => {
    await cuAranjament(page, 'clasic');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await douaForme(page);
    await fila(page, 'Vectori').click();
    await page.locator(fel === 'ascuns' ? '[data-strat-ochi="interior"]' : '[data-strat-lacat="interior"]').click();
    await fila(page, 'Proiect').click();
    await page.locator('[data-unealta="dreptunghi"]').click();
    const la = await ecran(page, await vedere(page));
    // Colțul din dreapta tras la 84,6: marginea cercului e la 85 (nimic altceva nu e aproape pe X).
    const a = la(42.2, 43.7);
    const b = la(84.6, 72.3);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
    await page.mouse.move(b.x, b.y, { steps: 4 });
    await page.mouse.up();
    const w = await latimeaNoului(page);
    if (fel === 'ascuns') expect(Math.abs(w - 42.8)).toBeGreaterThan(0.2);
    else expect(w).toBeCloseTo(42.8, 2);
  });
}

// Recenzia lui -30: alegerea din arbore a unei forme de pe un strat ascuns sau blocat se golește cu un mesaj, nu în tăcere;
// ascunderea stratului formei alese (straturile se schimbă) nu spune nimic.
test('arborele: forma de pe un strat ascuns sau blocat nu se alege, iar zona „mesaj” spune de ce', async ({ page }) => {
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await douaForme(page);
  const cerc = lista(page).getByTestId('lista-vectori').locator('button[data-instanta]').nth(1);
  await cerc.click();
  await expect(page.getByTestId('selectie')).toContainText('cerc');
  await fila(page, 'Vectori').click();
  await page.locator('[data-strat-ochi="interior"]').click();
  await expect(page.getByTestId('selectie')).not.toContainText('cerc');
  await expect(page.locator('[data-testid="mesaj-unealta"][data-fel="refuz"]')).toHaveCount(0);
  await fila(page, 'Proiect').click();
  await cerc.click();
  await expect(page.getByTestId('mesaj-text')).toHaveText('Forma e pe un strat ascuns: arată stratul ca s-o alegi.');
  await expect(page.getByTestId('mesaj-unealta')).toHaveAttribute('data-fel', 'refuz');
  await expect(page.getByTestId('selectie')).not.toContainText('cerc');
  await fila(page, 'Vectori').click();
  await page.locator('[data-strat-ochi="interior"]').click();
  await page.locator('[data-strat-lacat="interior"]').click();
  await fila(page, 'Proiect').click();
  await cerc.click();
  await expect(page.getByTestId('mesaj-text')).toHaveText('Forma e pe un strat blocat: deblochează stratul ca s-o alegi.');
  await expect(page.getByTestId('selectie')).not.toContainText('cerc');
});
