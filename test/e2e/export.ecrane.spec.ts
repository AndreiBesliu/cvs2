/**
 * Tastatura și ecranele mici ale ferestrei exportului (audit, felia 28.9↑h-5): M11 (modul urechilor alese primește focusul,
 * iar la ieșire focusul se întoarce pe „Alege pe desen…”), M12 (pe atingere, ținte de 44 px la orice densitate, decizia 6a),
 * M13 (la densitatea mare, pe ecrane mici, nimic nu iese pe orizontală și titlul nu e tăiat). Cu fontul lat.
 */
import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';
import { alege } from './ajutor-export.ts';

async function deschide(page: Page, densitate: 'normala' | 'mare' = 'normala'): Promise<void> {
  if (densitate === 'mare') await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', JSON.stringify({ v: 1, aranjament: 'insule', densitate: 'mare' })); });
  await page.goto('/');
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-nav="foaia"]')).toBeVisible();
}

test.describe('cu tastatura', () => {
  test.use({ locale: 'ro-RO' });
  test('M11: modul urechilor alese primește focusul; la ieșire, focusul e pe „Alege pe desen…”', async ({ page }) => {
    await deschide(page);
    const rand = page.locator('[data-fisa="op"][data-operatie="e1/e1"]');
    await rand.locator('[data-camp="urechi"]').check();
    await rand.locator('[data-camp="urechi-alese"]').check();
    const buton = rand.locator('[data-buton="urechi-alege"]');
    for (const iesire of ['gata', 'Escape']) {
      await buton.focus();
      await page.keyboard.press('Enter');
      const banda = page.locator('.banda-urechi');
      await expect(banda).toBeVisible();
      await expect(banda).toBeFocused();
      if (iesire === 'gata') {
        await page.keyboard.press('Tab');
        await expect(page.locator('[data-buton="urechi-renunta"]')).toBeFocused();
        await page.locator('[data-buton="urechi-gata"]').click();
      } else {
        await page.keyboard.press('Escape');
      }
      await expect(banda).toHaveCount(0);
      await expect(buton).toBeFocused();
    }
  });
});

test.describe('cu tastatura, încrucișările', () => {
  test.use({ locale: 'ro-RO' });
  test('M11: la fel în modul încrucișărilor', async ({ page }) => {
    await page.goto('/');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="200mm" viewBox="0 0 200 200">'
      + '<path d="M20 100 H120" fill="none" stroke="black"/><path d="M70 50 V150" fill="none" stroke="black"/></svg>';
    await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'cruce.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') });
    await page.locator('[data-buton="importa"]').click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.locator('[data-actiune="export.gcode"]').click();
    const grup = page.locator('[data-fisa="op"]').first().locator('[data-grup="incrucisari"]');
    await grup.locator('input[data-camp="incrucisari"]').check();
    const buton = grup.locator('[data-buton="incrucisari-alege"]');
    await buton.focus();
    await page.keyboard.press('Enter');
    const banda = page.locator('.banda-urechi');
    await expect(banda).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(banda).toHaveCount(0);
    await expect(buton).toBeFocused();
  });
});

/** Câmpurile, listele, bifele (cu eticheta lor) și rezumatele vizibile ale ferestrei, mai scunde de `min`. */
function tinteMici(page: Page, min: number): Promise<string[]> {
  return page.evaluate((min) => [...document.querySelectorAll<HTMLElement>('.dialog-export input[type="text"], .dialog-export select, .dialog-export label:has(> input[type="checkbox"]), .dialog-export .setari-masina summary')]
    .filter((e) => e.checkVisibility() && e.getBoundingClientRect().width > 0)
    .filter((e) => e.getBoundingClientRect().height < min - 0.5)
    .map((e) => `${e.tagName.toLowerCase()} ${e.dataset['camp'] ?? e.querySelector('input')?.dataset['camp'] ?? e.textContent?.slice(0, 30) ?? ''} ${String(Math.round(e.getBoundingClientRect().height))}`), min);
}

test.describe('pe atingere, la densitatea normală', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'ro-RO' });
  test('M12: câmpurile, listele, bifele și „Setările mașinii ($$)” au cel puțin 44 px', async ({ page }) => {
    await deschide(page);
    for (const nav of ['foaia', 'masina', 'e1/e1']) {
      await page.locator(`[data-nav="${nav}"]`).tap();
      expect(await tinteMici(page, 44), nav).toEqual([]);
    }
  });
});

/** Ce trece de fereastră sau de panoul fișelor pe orizontală, și titlul tăiat. */
function iesePeOrizontala(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const rau: string[] = [];
    const cutie = document.querySelector<HTMLElement>('.dialog-cutie')!, fise = document.querySelector<HTMLElement>('[data-fise]')!;
    const c = cutie.getBoundingClientRect(), f = fise.getBoundingClientRect();
    if (c.left < -1 || c.right > innerWidth + 1) rau.push(`fereastra ${String(Math.round(c.left))}..${String(Math.round(c.right))}`);
    if (fise.scrollWidth > fise.clientWidth + 1) rau.push(`fișele se derulează ${String(fise.scrollWidth)} > ${String(fise.clientWidth)}`);
    for (const e of cutie.querySelectorAll<HTMLElement>('[data-card], [data-grup], [data-campuri] select, [data-campuri] input, .dx-cap > h2')) {
      if (!e.checkVisibility()) continue;
      const r = e.getBoundingClientRect(), m = fise.contains(e) ? f : c;
      if (r.right > m.right + 1 || r.left < m.left - 1) rau.push(`iese ${e.tagName} ${e.dataset['card'] ?? e.dataset['grup'] ?? e.dataset['camp'] ?? ''}`);
    }
    const t = cutie.querySelector<HTMLElement>('.dx-cap > h2');
    if (t && t.scrollWidth > t.clientWidth + 1) rau.push('titlul tăiat');
    return rau;
  });
}

for (const [locale, limba] of [['ro-RO', 'română'], ['en-GB', 'engleză']] as const) {
  for (const [w, h] of [[640, 360], [844, 390], [1024, 768]] as const) {
    test.describe(`densitatea mare, ${String(w)} × ${String(h)}, în ${limba}`, () => {
      test.use({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, locale });
      test('M13: nimic nu iese pe orizontală, titlul întreg', async ({ page }) => {
        await deschide(page, 'mare');
        for (const nav of ['foaia', 'masina', 'e1/e1']) {
          await page.locator(`[data-nav="${nav}"]`).tap();
          expect(await iesePeOrizontala(page), nav).toEqual([]);
        }
        const rand = page.locator('[data-fisa="op"][data-operatie="e1/e1"]');
        await alege(rand, 'latura', 'buzunar');
        expect(await iesePeOrizontala(page), 'buzunar').toEqual([]);
      });
    });
  }
}
