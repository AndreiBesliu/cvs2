/**
 * Fila Trasee a docului din stânga al Clasicului (ADR 0254, felia 28.2↑-29), pe build-ul servit: fără traseu, un buton îl
 * arată; cu traseul la zi, ordinea tăierii cu timpul fiecărei operații, totalul (același cu cipul timpului), frezele și
 * „Animează”; un clic pe rând alege piesa; o schimbare a documentului o pune pe „se calculează”, apoi revine.
 */
import { test, expect, type Page } from '@playwright/test';
const CHEIE = 'cncvs2.aranjament';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

async function cuAranjament(page: Page, lat = false, limba: 'ro' | 'en' = 'ro'): Promise<void> {
  await page.addInitScript(([cheie, l, fl]) => {
    localStorage.setItem(cheie, '{"v":1,"aranjament":"clasic","densitate":"normala"}');
    localStorage.setItem('cncvs2.limba', l);
    if (fl) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [CHEIE, limba, lat] as const);
}

async function douaForme(page: Page): Promise<void> {
  await expect(page.locator('[data-loc="stare"] [data-editare="lipire"]')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await adauga(page, 'cerc');
  await page.keyboard.press('Escape');
}

const lista = (page: Page) => page.locator('.doc-stanga [data-panou="lista"]');
const fila = (page: Page, nume: string) => lista(page).getByRole('tab', { name: nume, exact: true });
const panou = (page: Page) => page.getByTestId('trasee-ecran');

test('fila Trasee: fără traseu, butonul îl arată; apoi ordinea tăierii, totalul, frezele, alegerea și Animează', async ({ page }) => {
  await cuAranjament(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await douaForme(page);
  await fila(page, 'Trasee').click();
  await expect(fila(page, 'Trasee')).toHaveAttribute('aria-selected', 'true');
  await expect(lista(page).getByTestId('lista-vectori')).toBeHidden();
  await expect(panou(page)).toHaveAttribute('data-stare', 'ascuns');
  await panou(page).locator('[data-trasee-arata]').click();
  await expect(panou(page)).toHaveAttribute('data-stare', 'gata');
  // Două operații, în ordinea tăierii: golul cercului înaintea exteriorului dreptunghiului (interiorul întâi).
  const randuri = panou(page).locator('tr[data-trasee-rand]');
  await expect(randuri).toHaveCount(2);
  await expect(randuri.nth(0)).toContainText('cerc');
  await expect(randuri.nth(0)).toContainText('Interior');
  await expect(randuri.nth(1)).toContainText('dreptunghi');
  await expect(randuri.nth(1)).toContainText('Exterior');
  for (const r of await randuri.all()) await expect(r.locator('td.nr-strat').last()).toHaveText(/\d s$|\d min \d+ s$/);
  // Totalul e cel al cipului timpului de lângă traseu.
  const cip = (await page.getByTestId('traseu-timp').textContent()) ?? '';
  const total = (await panou(page).locator('[data-trasee-total] .nr-strat').textContent()) ?? '';
  expect(total.length).toBeGreaterThan(0);
  expect(cip).toContain(total);
  await expect(panou(page).locator('[data-trasee-freza]')).toHaveCount(1);
  await expect(panou(page).locator('[data-trasee-freza]')).toContainText(/^T\d/);
  // Un clic pe numele rândului alege piesa lui.
  await randuri.nth(1).getByRole('button').click();
  await expect(page.getByTestId('selectie')).toContainText('dreptunghi');
  // Animează deschide animația traseului.
  await panou(page).locator('[data-trasee-animeaza]').click();
  await expect(page.getByTestId('animatie')).toBeVisible();
  // Încă o dată, o închide (ca butonul din cipul timpului).
  await panou(page).locator('[data-trasee-animeaza]').click();
  await expect(page.getByTestId('animatie')).toHaveCount(0);
  // Săgețile ocolesc filele: din Proiect, stânga duce pe Trasee.
  await fila(page, 'Proiect').click();
  await fila(page, 'Proiect').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(fila(page, 'Trasee')).toHaveAttribute('aria-selected', 'true');
  await expect(fila(page, 'Trasee')).toBeFocused();
  // Traseul ascuns din nou: fila revine la buton.
  await page.locator('[data-actiune="vedere.traseu"]').click();
  await expect(panou(page)).toHaveAttribute('data-stare', 'ascuns');
});

test('o schimbare a documentului: un refuz al traseului se spune în filă, iar anularea aduce ordinea înapoi', async ({ page }) => {
  await cuAranjament(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await douaForme(page);
  await page.locator('[data-actiune="vedere.traseu"]').click();
  await fila(page, 'Trasee').click();
  await expect(panou(page).locator('tr[data-trasee-rand]')).toHaveCount(2);
  // Un cerc pus peste cel de acum: contururile se suprapun, traseul se refuză, iar fila spune de ce.
  await adauga(page, 'cerc');
  await page.keyboard.press('Escape');
  await expect(panou(page)).toHaveAttribute('data-stare', 'refuz', { timeout: 15000 });
  await expect(panou(page)).toContainText('Traseul nu se poate calcula: ');
  await expect(panou(page).locator('tr[data-trasee-rand]')).toHaveCount(0);
  // Anulat, traseul se calculează din nou și ordinea revine.
  await page.keyboard.press('Control+z');
  await expect(panou(page)).toHaveAttribute('data-stare', 'gata', { timeout: 15000 });
  await expect(panou(page).locator('tr[data-trasee-rand]')).toHaveCount(2);
});

test('estimarea timpului care cade (workerul n-a pornit): fila spune că timpul lipsește, cu motivul nostru, nu „se calculează” (recenzia lotului -15…-33)', async ({ page }) => {
  // Prima încărcare a workerului CAM e a traseului; de la a doua (timpul), workerul nu mai pornește: promisiunea e respinsă.
  let cereri = 0;
  await page.route(/lucratorCam-[^/]*\.js$/, (r) => { cereri++; return cereri === 1 ? r.continue() : r.abort(); });
  await cuAranjament(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await douaForme(page);
  await fila(page, 'Trasee').click();
  await panou(page).locator('[data-trasee-arata]').click();
  await expect(panou(page).locator('.trasee-refuz')).toHaveText(/^Timpul nu se poate estima: estimarea s-a oprit înainte de capăt/, { timeout: 15000 });
  expect(cereri).toBeGreaterThanOrEqual(2);
});

for (const limba of ['ro', 'en'] as const) {
  test(`la 1024 px, cu fontul lat (${limba}): rândurile filei Trasee încap în panou`, async ({ page }) => {
    await cuAranjament(page, true, limba);
    await page.setViewportSize({ width: 1024, height: 720 });
    await page.goto('/');
    await douaForme(page);
    await page.locator('[data-actiune="vedere.traseu"]').click();
    await fila(page, limba === 'ro' ? 'Trasee' : 'Toolpaths').click();
    await expect(panou(page).locator('tr[data-trasee-rand]')).toHaveCount(2);
    // Cele trei file stau pe un singur rând.
    const sus = await lista(page).getByRole('tab').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
    expect(sus).toHaveLength(3);
    expect(new Set(sus).size).toBe(1);
    // Un nume lung se taie cu „…”, cu numele întreg ca sfat.
    // Numele formelor de probă („dreptunghi … la X …, Y …”) trec de lățimea coloanei la 1024 px.
    const alege = panou(page).locator('tr[data-trasee-rand] .trasee-alege').first();
    const t = await alege.evaluate((e) => {
      const s = getComputedStyle(e);
      return { ov: s.textOverflow, ws: s.whiteSpace, taiat: e.scrollWidth > e.clientWidth, text: e.textContent ?? '', sfat: e.getAttribute('title') ?? '' };
    });
    expect(t.ov).toBe('ellipsis');
    expect(t.ws).toBe('nowrap');
    expect(t.taiat).toBe(true);
    expect(t.sfat.length).toBeGreaterThan(0);
    expect(t.text.startsWith(t.sfat.slice(0, 5))).toBe(true);
    const p = await lista(page).boundingBox();
    expect(p).not.toBeNull();
    for (const el of await panou(page).locator('tr, li, [data-trasee-animeaza]').all()) {
      const b = await el.boundingBox();
      if (!b || !p) continue;
      expect(b.x + b.width).toBeLessThanOrEqual(p.x + p.width + 1);
    }
    const sw = await panou(page).evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(sw).toBeLessThanOrEqual(1);
  });
}
