/**
 * Felia 28.2↑-41 (recenzia 51088697021): bara selecției rămâne în zona liberă a pânzei, sub barele de sus, și când forma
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

for (const aranjament of ['modern', 'clasic'] as const) {
  for (const latime of [1280, 1024]) {
    for (const transformare of [false, true]) {
      test(`${aranjament}, ${latime} px${transformare ? ', cu Transformarea' : ''}: bara selecției unei forme cât foaia stă sub barele de sus`, async ({ page }) => {
        await cuAranjament(page, aranjament);
        await page.setViewportSize({ width: latime, height: 720 });
        await page.goto('/');
        await expect(page.getByTestId('bara-editare')).toBeVisible();
        await adauga(page, 'dreptunghi');
        await scrie(page, 'forma-latime', '300');
        await scrie(page, 'forma-inaltime', '200');
        await scrie(page, 'pozitie-x', '0');
        await scrie(page, 'pozitie-y', '0');
        if (transformare) await page.locator('[data-unealta="transformare"]').click();
        await page.keyboard.press('Home');
        const bara = page.locator('.bara-selectie .insula').first();
        await expect(bara).toBeVisible();
        const b = (await bara.boundingBox())!;
        // Nicio insulă de sus (bara, extensia, bara de meniuri a Clasicului, docurile) nu stă peste ea.
        const peste = await page.evaluate(([x, y, w, h]) => {
          const puncte = [[x! + 6, y! + h! / 2], [x! + w! / 2, y! + h! / 2], [x! + w! - 6, y! + h! / 2]];
          return puncte.filter(([px, py]) => document.elementFromPoint(px!, py!)?.closest('.bara-selectie') === null)
            .map(([px, py]) => document.elementFromPoint(px!, py!)?.outerHTML.slice(0, 80));
        }, [b.x, b.y, b.width, b.height]);
        expect(peste, 'bara selecției, acoperită').toEqual([]);
        for (const sel of ['.insula.bara', '.insula.extensie', '.bara-meniuri']) {
          for (const el of await page.locator(sel).all()) {
            if (!(await el.isVisible())) continue;
            const s = (await el.boundingBox())!;
            const seSuprapun = s.x < b.x + b.width && b.x < s.x + s.width && s.y < b.y + b.height && b.y < s.y + s.height;
            expect(seSuprapun, `${sel} peste bara selecției`).toBe(false);
          }
        }
      });
    }
  }
}
