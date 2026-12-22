/**
 * Feliile 28.2↑-41 și -42 (recenziile 51088697021, 51108822043): bara selecției rămâne în zona liberă a pânzei, sub barele de sus, și când forma
 * aleasă e cât foaia (nici sub ea, nici deasupra ei nu mai e loc). Înainte, cei 32 px lăsați mânerului de rotire o urcau
 * sub bara de sus și extensia ei, iar Duplică, Șterge și Proprietăți nu se mai vedeau.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

async function cuAranjament(page: Page, aranjament: 'clasic' | 'modern'): Promise<void> {
  await page.addInitScript((a) => {
    localStorage.setItem('cncvs2.aranjament', `{"v":1,"aranjament":"${a}","densitate":"normala"}`);
    localStorage.setItem('cncvs2.limba', 'ro');
  }, aranjament);
}

async function scrie(page: Page, camp: string, valoare: string): Promise<void> {
  const c = page.locator(`.proprietati [data-camp="${camp}"]`);
  await c.fill(valoare);
  await c.press('Enter');
  await expect(c).toHaveValue(valoare);
}

// Felia 28.2↑-42 (recenzia 51108822043): proba pe proprietate, nu pe un caz. Un dreptunghi lat cât foaia, la Y = 0, cu
// înălțimea de la 10 la 200 mm (și 173, 185, 197, unde -41 punea bara peste mânerul de rotire), cu Selecția și cu
// Transformarea: la fiecare, bara selecției nu atinge niciun mâner și nicio insulă de sus și stă toată în zona liberă.
const INALTIMI = [...Array.from({ length: 20 }, (_, k) => 10 * (k + 1)), 173, 185, 197];
const atinge = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const aranjament of ['modern', 'clasic'] as const) {
  for (const latime of [1280, 1024]) {
    for (const transformare of [false, true]) {
      test(`${aranjament}, ${latime} px${transformare ? ', cu Transformarea' : ''}: bara selecției nu atinge niciun mâner și nicio insulă de sus`, async ({ page }) => {
        test.setTimeout(90_000); // 23 de înălțimi, fiecare scrisă în panou și măsurată
        await cuAranjament(page, aranjament);
        await page.setViewportSize({ width: latime, height: 720 });
        await page.goto('/');
        await expect(page.getByTestId('bara-editare')).toBeVisible();
        await adauga(page, 'dreptunghi');
        await scrie(page, 'forma-latime', '300');
        await scrie(page, 'pozitie-x', '0');
        if (transformare) await page.locator('[data-unealta="transformare"]').click();
        const bara = page.locator('.bara-selectie .insula').first();
        for (const h of INALTIMI) {
          await scrie(page, 'forma-inaltime', String(h));
          await scrie(page, 'pozitie-y', '0');
          await page.keyboard.press('Home');
          await expect(bara).toBeVisible();
          if (transformare) await expect(page.locator('[data-maner="rotire"]')).toHaveCount(1);
          // Locul barei se așază după măsurarea ei: așteptăm să stea pe loc.
          let b = (await bara.boundingBox())!;
          await expect.poll(async () => { const n = (await bara.boundingBox())!; const la = n.y === b.y; b = n; return la; }).toBe(true);
          for (const m of await page.locator('[data-maner]').all()) {
            const r = (await m.boundingBox())!;
            expect(atinge(b, r), `h ${h}: bara peste mânerul ${await m.getAttribute('data-maner')}`).toBe(false);
          }
          for (const sel of ['.insula.bara', '.insula.extensie', '.bara-meniuri', 'footer.jos']) {
            for (const el of await page.locator(sel).all()) {
              if (!(await el.isVisible())) continue;
              expect(atinge(b, (await el.boundingBox())!), `h ${h}: ${sel} peste bara selecției`).toBe(false);
            }
          }
          const peste = await page.evaluate(([x, y, w, hh]) => [[x! + 6, y! + hh! / 2], [x! + w! / 2, y! + hh! / 2], [x! + w! - 6, y! + hh! / 2]]
            .filter(([px, py]) => document.elementFromPoint(px!, py!)?.closest('.bara-selectie') === null).length, [b.x, b.y, b.width, b.height]);
          expect(peste, `h ${h}: bara selecției, acoperită`).toBe(0);
        }
      });
    }
  }
}

// Felia 28.2↑-42: cu „Arată traseul”, sub bara selecției stă bara traseului; locul se socotește pentru amândouă. Același
// dreptunghi, mutat în sus de la marginea foii: nicio poziție nu lasă bara traseului peste bara de jos sau în afara zonei.
test('cu bara traseului dedesubt, bara selecției și bara traseului stau amândouă în zona liberă', async ({ page }) => {
  test.setTimeout(90_000); // 16 poziții, fiecare scrisă în panou și măsurată
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await scrie(page, 'forma-latime', '300');
  await scrie(page, 'pozitie-x', '0');
  await scrie(page, 'forma-inaltime', '40');
  await page.locator('[data-actiune="vedere.traseu"]').click();
  await expect(page.getByTestId('strat-traseu')).toHaveAttribute('data-varfuri', /^[1-9]/);
  const sel = page.locator('.bara-selectie .insula').first();
  const traseu = page.getByTestId('bara-traseu');
  const jos = page.locator('footer.jos').first();
  for (let y = 0; y <= 75; y += 5) {
    await scrie(page, 'pozitie-y', String(y));
    await page.keyboard.press('Home');
    await expect(traseu).toBeVisible();
    let b = (await traseu.boundingBox())!;
    await expect.poll(async () => { const n = (await traseu.boundingBox())!; const la = n.y === b.y; b = n; return la; }).toBe(true);
    const s = (await sel.boundingBox())!;
    expect(b.y, `y ${y}: bara traseului e sub bara selecției`).toBeGreaterThanOrEqual(s.y + s.height - 1);
    if (await jos.isVisible()) {
      expect(atinge(b, (await jos.boundingBox())!), `y ${y}: bara traseului peste bara de jos`).toBe(false);
    }
    const acoperita = await page.evaluate(([x, yy, w, hh]) => document.elementFromPoint(x! + w! / 2, yy! + hh! / 2)?.closest('.bara-selectie') === null,
      [b.x, b.y, b.width, b.height]);
    expect(acoperita, `y ${y}: bara traseului, acoperită`).toBe(false);
  }
});

// Felia 28.2↑-43 (recenzia 51150160226): dacă bucata regulii (`locBara.ts`) nu se încarcă, bara selecției nu rămâne
// ascunsă: stă sub formă, ca înainte de regulă, iar eroarea ajunge în jurnal.
test('fără bucata regulii, bara selecției stă sub formă, iar eroarea ajunge în jurnal', async ({ page }) => {
  await page.route(/\/assets\/locBara-[^/]+\.js$/, (r) => r.abort());
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  const bara = page.locator('.bara-selectie .insula').first();
  await expect(bara).toBeVisible();
  await expect(page.locator('.bara-selectie')).not.toHaveCSS('visibility', 'hidden');
  const unde = await page.evaluate(() => document.elementFromPoint(...(() => {
    const r = document.querySelector('.bara-selectie .insula')!.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2] as [number, number];
  })())?.closest('.bara-selectie') !== null);
  expect(unde, 'bara selecției, acoperită').toBe(true);
  await expect(page.getByTestId('jurnal')).toContainText('eroare');
});
