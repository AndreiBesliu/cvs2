import { test, expect, type Page } from '@playwright/test';

/**
 * Clasicul, felia 28.2↑-0 (ADR 0254 §1): scheletul. Ales (aici, din stocare; din 28.2↑-4 și din Aspectul), vine
 * înaintea primei randări, cu bara de meniuri, bara de context și bara de stare la mărimea lor; ce se pune în ele după
 * prima randare nu le mută. Proba „scheletul nu se mișcă la încărcare” întârzie anume modulul de după randare (editarea).
 * Pe telefon, Clasicul e Insulele: locurile lui nu se văd. Fără bucata lui, aplicația rămâne pe Insule.
 */
test.use({ locale: 'ro-RO' });

const CHEIE = 'cncvs2.aranjament';
const CLASIC = '{"v":1,"aranjament":"clasic","densitate":"normala"}';
const LOCURI = ['meniuri', 'context', 'stare'] as const;

type Cutie = { x: number; y: number; width: number; height: number };

/**
 * Pune Clasicul în stocare înaintea încărcării și ține minte, la prima apariție a aplicației, aranjamentul ei și cutiile
 * locurilor Clasicului (ca la `DOMContentLoaded`: înaintea oricărui modul adus după randare).
 */
async function pregateste(page: Page, fontLat = false): Promise<void> {
  await page.addInitScript(([cheie, v, locuri, lat]) => {
    localStorage.setItem(cheie, v);
    if (lat) document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
    new MutationObserver((_, o) => {
      const a = document.querySelector('.aplicatie');
      if (!a) return;
      o.disconnect();
      const w = window as unknown as { primaRandare: string | null; cutiiIntai: Record<string, unknown> };
      w.primaRandare = a.getAttribute('data-aranjament');
      w.cutiiIntai = Object.fromEntries(locuri.map((l) => {
        const r = document.querySelector(`[data-loc="${l}"]`)?.getBoundingClientRect();
        return [l, r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null];
      }));
    }).observe(document, { childList: true, subtree: true });
  }, [CHEIE, CLASIC, LOCURI, fontLat] as const);
}

async function cutii(page: Page): Promise<Record<string, Cutie | null>> {
  return page.evaluate((locuri) => Object.fromEntries(locuri.map((l) => {
    const e = document.querySelector(`[data-loc="${l}"]`);
    if (!e || getComputedStyle(e).display === 'none') return [l, null];
    const r = e.getBoundingClientRect();
    return [l, { x: r.x, y: r.y, width: r.width, height: r.height }];
  })), LOCURI);
}

test('ales, Clasicul vine înaintea primei randări, cu bara de meniuri (numele lor), bara de context și bara de stare', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await pregateste(page);
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'clasic');
  expect(await page.evaluate(() => (window as unknown as { primaRandare: string }).primaRandare)).toBe('clasic');
  await expect(page.locator('[data-loc="meniuri"] .titlu-loc')).toHaveText(['Fișier', 'Editare', 'Vectori', 'Trasee', 'Mașina', 'Extensii', 'Ajutor']);
  const c = await cutii(page);
  const meniu = await page.locator('.meniu-global').boundingBox();
  const bara = await page.locator('.insula.bara').boundingBox();
  const jos = await page.locator('footer.jos').boundingBox();
  const zona = await page.locator('.zona-libera').boundingBox();
  if (!meniu || !bara || !jos || !zona || !c.meniuri || !c.context || !c.stare) throw new Error('fără cutii');
  // Ordinea de sus în jos: meniul global, bara de meniuri, bara de sus, bara de context, planșa, bara de stare, rândul de jos.
  expect(c.meniuri.y).toBeGreaterThanOrEqual(meniu.y + meniu.height - 1);
  expect(bara.y).toBeGreaterThanOrEqual(c.meniuri.y + c.meniuri.height);
  expect(c.context.y).toBeGreaterThanOrEqual(bara.y + bara.height);
  expect(zona.y).toBeGreaterThanOrEqual(c.context.y + c.context.height);
  expect(c.stare.y).toBeGreaterThanOrEqual(zona.y + zona.height);
  expect(jos.y).toBeGreaterThanOrEqual(c.stare.y + c.stare.height);
  // Benzile țin toată lățimea ferestrei, cu înălțimea lor de la prima randare: meniurile 2 rem, contextul o țintă (36 px)
  // și marginile ei, starea 1,75 rem. Conținutul de după randare nu le schimbă (proba de mai jos).
  for (const l of LOCURI) expect(c[l]?.width).toBe(1280);
  expect([c.meniuri.height, c.context.height, c.stare.height]).toEqual([32, 44, 28]);
  // Din 28.2↑-3, bara de meniuri ia locul numelor, cu aceleași nume și aceeași înălțime; contextul, încă gol. Din 28.2↑-4,
  // bara de stare are comutatoarele, tot la înălțimea ei (proba ei: `clasic.stare.spec.ts`).
  await expect(page.locator('[data-loc="meniuri"] [role="menubar"] > [role="menuitem"]')).toHaveText(['Fișier', 'Editare', 'Vectori', 'Trasee', 'Mașina', 'Extensii', 'Ajutor']);
  await expect(page.locator('[data-loc="context"] button')).toHaveCount(0);
  await expect(page.locator('[data-loc="stare"] [data-editare="lipire"]')).toBeVisible();
  const dupa = await cutii(page);
  expect([dupa.meniuri?.height, dupa.stare?.height]).toEqual([32, 28]);
});

test('scheletul nu se mișcă la încărcare: locurile au aceleași cutii la prima randare și după ce sosește modulul editării, întârziat anume', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await pregateste(page);
  await page.route(/\/assets\/Editare-[^/]+\.js$/, async (r) => {
    await new Promise((ok) => setTimeout(ok, 800));
    await r.continue();
  });
  await page.goto('/');
  // Din 28.2↑-4, Lipire stă în bara de stare a Clasicului: semnul că modulul editării a sosit.
  await expect(page.locator('[data-loc="stare"] [data-editare="lipire"]')).toBeVisible();
  const intai = await page.evaluate(() => (window as unknown as { cutiiIntai: Record<string, Cutie | null> }).cutiiIntai);
  // Cutiile de la prima randare au fost luate înaintea editării (proba ar trece goală altfel).
  for (const l of LOCURI) expect(intai[l], l).not.toBeNull();
  expect(await cutii(page)).toEqual(intai);
});

test('la 1024 px, cu fontul lat și în engleză, numele meniurilor încap pe rândul lor', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await pregateste(page, true);
  await page.addInitScript(() => { localStorage.setItem('cncvs2.limba', 'en'); });
  await page.goto('/');
  const titluri = page.locator('[data-loc="meniuri"] .titlu-loc');
  await expect(titluri).toHaveText(['File', 'Edit', 'Vectors', 'Toolpaths', 'Machine', 'Extensions', 'Help']);
  const rand = await page.locator('[data-loc="meniuri"]').boundingBox();
  if (!rand) throw new Error('fără bara de meniuri');
  for (const b of await titluri.evaluateAll((es) => es.map((e) => { const r = e.getBoundingClientRect(); return { y: r.y, b: r.bottom, d: r.right }; }))) {
    expect(b.y).toBeGreaterThanOrEqual(rand.y);
    expect(b.b).toBeLessThanOrEqual(rand.y + rand.height + 0.5);
    expect(b.d).toBeLessThanOrEqual(1024);
  }
});

test('pe telefon (sub 40 rem), Clasicul e Insulele: locurile lui nu se văd', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await pregateste(page);
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'clasic');
  for (const l of LOCURI) await expect(page.locator(`[data-loc="${l}"]`)).toBeHidden();
});

/** Ce se vede pe ecran: comutatoarele editării, acțiunile și cipurile, după numele lor, o dată fiecare. */
async function vazute(page: Page): Promise<string[]> {
  await expect(page.locator('[data-editare="lipire"]').first()).toBeVisible();
  await expect(page.locator('[data-editare="grila"]').first()).toBeVisible();
  return page.locator('.aplicatie [data-editare], .aplicatie [data-actiune], .aplicatie [data-testid]').evaluateAll((es) => [...new Set(es
    .filter((e) => e.checkVisibility() && e.getBoundingClientRect().width > 0)
    .map((e) => e.getAttribute('data-editare') ?? e.getAttribute('data-actiune') ?? `#${e.getAttribute('data-testid') ?? ''}`))].sort());
}

test('pe telefon (390 px), Clasicul arată ce arată Insulele: Lipire, Grilă, cursorul, zoomul și comutatoarele vederii (28.2↑-21)', async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'modern');
  const insule = await vazute(page);
  expect(insule).toEqual(expect.arrayContaining(['lipire', 'grila', 'vedere.traseu', '#jurnal']));
  // Alt context (alt proiect în alt browser), ca fila Clasicului să nu fie a doua filă, doar de citit, a aceluiași proiect.
  const alt = await browser.newContext({ locale: 'ro-RO', viewport: { width: 390, height: 800 } });
  const clasic = await alt.newPage();
  await pregateste(clasic);
  await clasic.goto('/');
  await expect(clasic.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'clasic');
  expect(await vazute(clasic)).toEqual(insule);
  // Și așezarea e a Insulelor: grila Clasicului (bara de meniuri, de context, de stare) nu se aplică pe telefon (felia 3.Bs).
  const grila = (p: Page): Promise<string> => p.locator('.aplicatie').evaluate((e) => getComputedStyle(e).gridTemplateAreas);
  expect(await grila(clasic)).toBe(await grila(page));
  // Fereastra lățită peste telefon: bara de stare a Clasicului vine înapoi, cu Lipire în ea.
  await clasic.setViewportSize({ width: 1024, height: 800 });
  await expect(clasic.locator('[data-loc="stare"] [data-editare="lipire"]')).toBeVisible();
  await alt.close();
});

test('fără bucata Clasicului, aplicația pornește pe Insule, iar alegerea ținută rămâne', async ({ page }) => {
  await pregateste(page);
  await page.route('**/assets/clasic-*.js', (r) => r.abort());
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'modern');
  await expect(page.locator('[data-loc]')).toHaveCount(0);
  expect(await page.evaluate((k) => localStorage.getItem(k), CHEIE)).toBe(CLASIC);
});
