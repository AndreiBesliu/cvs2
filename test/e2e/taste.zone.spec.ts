import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Felia 28.1↑g (ADR 0250, ideile turei a opta și a noua), doar tastatura:
 * - F6 trece prin zonele aranjamentului, în ordinea scrisă în el (`regiuni`), iar Shift + F6 înapoi; o zonă care nu se
 *   vede, e inertă sau n-are nimic de apăsat se sare; „desenul” e focusul pe pagină (tastele editării);
 * - Shift + F10 și tasta Meniu deschid meniul de clic dreapta pe selecție (pe gol, în mijlocul zonei libere), cu focusul pe
 *   primul rând; dintr-un câmp, nu.
 */
test.use({ locale: 'ro-RO' });

const ATELIER = '{"v":1,"aranjament":"atelier","densitate":"mare"}';

async function deschide(page: Page, aranjament: 'modern' | 'atelier'): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 800 });
  if (aranjament === 'atelier') await page.addInitScript((a) => { localStorage.setItem('cncvs2.aranjament', a); }, ATELIER);
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', aranjament);
  await expect(page.locator('.insula.bara [data-editare="lipire"], .pe-panza [data-editare="lipire"]').first()).toBeVisible();
}

/** Regiunea focusului de acum: „desen” pe pagină, altfel `data-f6` al celei mai apropiate regiuni (sau ce e). */
const regiunea = (page: Page): Promise<string> => page.evaluate(() => {
  const a = document.activeElement;
  if (!a || a === document.body) return 'desen';
  return (a.closest('[data-f6]') as HTMLElement | null)?.dataset['f6'] ?? `în afara regiunilor: ${a.outerHTML.slice(0, 80)}`;
});

/**
 * Regiunile care se văd și au ceva de apăsat, în ordinea paginii, judecate aici din nou (fără codul aplicației): un element
 * cu `data-f6`, nici ascuns, nici inert, cu un buton sau câmp vizibil și activ. „Desenul” e prezent cât Proiectarea nu e
 * acoperită.
 */
const prezente = (page: Page): Promise<string[]> => page.evaluate(() => {
  const vizibil = (e: Element): boolean => e.getClientRects().length > 0 && !e.closest('[hidden],[inert]');
  const r = new Set<string>();
  for (const el of document.querySelectorAll<HTMLElement>('[data-f6]')) {
    if (!vizibil(el)) continue;
    const ceva = [...el.querySelectorAll('button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), a[href]')].some(vizibil);
    if (ceva) r.add(el.dataset['f6'] ?? '');
  }
  const lucru = document.querySelector('.lucru');
  if (lucru && !lucru.closest('[inert]')) r.add('desen');
  return [...r];
});

/**
 * Regiunea după o apăsare a lui F6, care nu e cea de dinainte: modulul lui F6 vine la prima apăsare (nu în pornire), deci
 * focusul se mută o clipă după tastă.
 */
async function pas(page: Page, inainte: string): Promise<string> {
  await expect.poll(() => regiunea(page), { timeout: 5_000 }).not.toBe(inainte);
  return regiunea(page);
}

/** Drumul lui F6 (sau Shift + F6) pornit din desen, până la întoarcerea în desen (cel mult 20 de pași). */
async function drum(page: Page, tasta: 'F6' | 'Shift+F6'): Promise<string[]> {
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  const pasi: string[] = [];
  let r = 'desen';
  for (let k = 0; k < 20; k++) {
    await page.keyboard.press(tasta);
    r = await pas(page, r);
    if (r === 'desen') return pasi;
    pasi.push(r);
  }
  throw new Error(`F6 nu s-a întors în desen: ${pasi.join(' → ')}`);
}

const ORDINE = {
  // Insulele au din felia 28.5↑ zoomul pe planșă, deci și regiunea `panza`, după desen.
  modern: ['meniu', 'fereastra', 'sus', 'extensie', 'desen', 'panza', 'selectie', 'stanga', 'dreapta', 'jos'],
  atelier: ['meniu', 'fereastra', 'sus', 'extensie', 'unelte', 'desen', 'panza', 'selectie', 'dreapta', 'stanga', 'jos'],
} as const;

for (const aranjament of ['modern', 'atelier'] as const) {
  test(`${aranjament}: F6 trece prin toate zonele care se văd, în ordinea aranjamentului, iar Shift + F6 înapoi`, async ({ page }) => {
    await deschide(page, aranjament);
    await adauga(page, 'dreptunghi');
    await expect(page.locator('[data-f6="selectie"]')).toBeVisible();
    const vazute = await prezente(page);
    // Ordinea, începând după desen, ca o roată: zonele de după desen, apoi cele de dinainte.
    const ordine: readonly string[] = ORDINE[aranjament];
    const k = ordine.indexOf('desen');
    const asteptat = [...ordine.slice(k + 1), ...ordine.slice(0, k)].filter((r) => vazute.includes(r));
    // Plasa nu e vidă: zonele pe care le are orice ecran de lucru sunt în drum.
    // În Insule, bara de jos n-are butoane din felia 28.2↑-39 („Arată traseul” a urcat în extensie), deci F6 o sare.
    const sigure = aranjament === 'modern' ? ['meniu', 'sus', 'panza', 'selectie', 'stanga', 'dreapta'] : ['meniu', 'sus', 'unelte', 'panza', 'selectie', 'dreapta', 'jos'];
    for (const r of sigure) expect(asteptat, `zona ${r} se vede`).toContain(r);
    expect(await drum(page, 'F6')).toEqual(asteptat);
    expect(await drum(page, 'Shift+F6')).toEqual([...asteptat].reverse());
    // Focusul stă pe un buton sau câmp din zonă, nu pe zona însăși.
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
    await page.keyboard.press('F6');
    await pas(page, 'desen');
    expect(await page.evaluate(() => document.activeElement?.matches('button, input, select, textarea, a[href]') ?? false)).toBe(true);
  });
}

test('în fereastra Mașina, F6 trece doar prin meniu și fereastră (Proiectarea acoperită nu primește focusul)', async ({ page }) => {
  await deschide(page, 'modern');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.locator('section.fereastra-masina [data-f6], section.fereastra-masina').first()).toBeVisible();
  await expect(page.locator('section.fereastra-masina button').first()).toBeVisible();
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  const pasi: string[] = [];
  let r = 'desen';
  for (let k = 0; k < 4; k++) {
    await page.keyboard.press('F6');
    r = await pas(page, r);
    pasi.push(r);
  }
  expect(pasi).toEqual(['meniu', 'fereastra', 'meniu', 'fereastra']);
});

test('Shift + F10 și tasta Meniu deschid meniul de clic dreapta pe selecție, cu focusul pe primul rând; dintr-un câmp, nu', async ({ page }) => {
  await deschide(page, 'modern');
  await adauga(page, 'dreptunghi');
  const meniu = page.getByTestId('meniu-context');
  for (const tasta of ['Shift+F10', 'ContextMenu']) {
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
    await page.keyboard.press(tasta);
    await expect(meniu, `${tasta} deschide meniul`).toBeVisible();
    await expect(meniu.locator('[role="menuitem"]:not(:disabled)').first()).toBeFocused();
    // Meniul selecției (Grupează, Degrupează, Șterge…), nu doar al golului.
    await expect(meniu.locator('[data-meniu]')).not.toHaveCount(0);
    // Se deschide în mijlocul selecției: dreptunghiul de 100 × 60 mm din (20, 20) are mijlocul în (70, 50) mm.
    const mijloc = (await ecran(page, await vedere(page)))(70, 50);
    const m = await meniu.boundingBox();
    if (!m) throw new Error('fără cutie');
    expect(Math.abs(m.x - mijloc.x), `${tasta}: meniul stă în mijlocul selecției (x)`).toBeLessThan(2);
    // Pe verticală, ca la clicul dreapta: un meniu care n-ar încăpea sub punct urcă până încape în fereastră.
    const sus = Math.max(4, Math.min(mijloc.y, (page.viewportSize()?.height ?? 0) - m.height - 4));
    expect(Math.abs(m.y - sus), `${tasta}: meniul stă în mijlocul selecției (y)`).toBeLessThan(2);
    await page.keyboard.press('Escape');
    await expect(meniu).toHaveCount(0);
  }
  // Dintr-un câmp al panoului, tastele sunt ale câmpului.
  const camp = page.locator('[data-panou="proprietati"] input').first();
  await camp.focus();
  await page.keyboard.press('Shift+F10');
  await page.evaluate(() => new Promise<void>((ok) => { setTimeout(ok, 200); }));
  await expect(meniu).toHaveCount(0);
  // Pe gol (nimic ales), meniul golului se deschide tot.
  await page.keyboard.press('Escape');
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.locator('[data-context="document.sterge-selectia"], [data-actiune="document.sterge-selectia"]').first().click();
  await expect(page.locator('[data-f6="selectie"]')).toHaveCount(0);
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('Shift+F10');
  await expect(meniu).toBeVisible();
});

test('clicul dreapta din prima secundă a paginii deschide meniul (oprirea meniului nativ ține doar după tastă)', async ({ page }) => {
  // Completul 49047095462: oprirea meniului nativ de după Shift + F10 pornea de la 0, iar `performance.now()` începe de la 0
  // la încărcare, deci clicul dreapta de după `page.reload()` era înghițit. Aici, ceasul paginii e ținut în prima secundă
  // cât ține clicul, ca proba să nu depindă de cât de repede s-a încărcat pagina.
  await deschide(page, 'modern');
  await adauga(page, 'dreptunghi');
  await page.reload();
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  const meniu = page.getByTestId('meniu-context');
  const la = await ecran(page, await vedere(page));
  const punct = la(70, 50);
  await page.evaluate(() => { Object.defineProperty(performance, 'now', { value: () => 1, configurable: true }); });
  try {
    await page.mouse.click(punct.x, punct.y, { button: 'right' });
    await expect(meniu, 'clicul dreapta, la 1 ms de la încărcare, deschide meniul').toBeVisible();
  } finally {
    await page.evaluate(() => { delete (performance as unknown as { now?: unknown }).now; });
  }
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  // Și după Shift + F10 (meniul închis cu Escape), clicul dreapta de peste o secundă se deschide.
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  await page.keyboard.press('Shift+F10');
  await expect(meniu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(meniu).toHaveCount(0);
  await page.evaluate(() => new Promise<void>((ok) => { setTimeout(ok, 1100); }));
  await page.mouse.click(punct.x, punct.y, { button: 'right' });
  await expect(meniu).toBeVisible();
});
