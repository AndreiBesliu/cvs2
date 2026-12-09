import { test, expect, type Page } from '@playwright/test';
import { adauga } from './ajutor-panza.ts';

/**
 * Cererea owner-ului din 09.12.2026 (felia 10.4↑q, ADR 0330): „submeniul cotelor ar trebui sa se deschida langa butonul
 * cotelor”. Felurile (Automată … Măsoară, ⚙) stau în secțiunea butonului Cote din extensia barei, imediat după el, pe același
 * rând, nu pe rândul de sus după uneltele de desen. La 1280 px, cu fontul lat, în ambele limbi și în Atelier: întregi în
 * fereastră, fără să acopere alt buton sau pânza.
 */
const LAT = "Verdana, 'DejaVu Sans', sans-serif";
type Cutie = { x: number; y: number; width: number; height: number };
const peste = (a: Cutie, b: Cutie): boolean => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;

async function verifica(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 760 });
  await page.goto('/');
  await page.evaluate((f) => { document.documentElement.style.setProperty('--font', f); }, LAT);
  await adauga(page, 'dreptunghi');
  const buton = page.locator('[data-unealta="cote"]');
  await buton.click();
  await expect(page.getByTestId('cote-setari')).toBeVisible();
  const rez = await page.evaluate(() => {
    const cutie = (e: Element): Cutie => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
    const b = document.querySelector('[data-unealta="cote"]'), bara = document.querySelector('[data-testid="cote-bara"]');
    if (!b || !bara) throw new Error('lipsește butonul sau bara');
    const felurile = [...bara.querySelectorAll('button')];
    const sectiune = b.closest('[data-testid="extensie-cote"]');
    const alte = [...document.querySelectorAll('.sus button, .sus [role="toolbar"] button')].filter((x) => !felurile.includes(x as HTMLButtonElement) && x !== b && (x as HTMLElement).offsetParent !== null);
    const zona = document.querySelector('.zona-libera');
    const extensie = document.getElementById('loc-extensie');
    // Panourile de pe margini (uneltele, Proprietăți): niciun fel nu trece peste ele.
    const panouri = [...document.querySelectorAll('.doc-dreapta, .doc-stanga, .unelte')].filter((x) => (x as HTMLElement).offsetParent !== null);
    return {
      extensie: extensie ? cutie(extensie) : null, panouri: panouri.map(cutie),
      inSectiune: felurile.every((x) => sectiune?.contains(x) ?? false),
      buton: cutie(b), felurile: felurile.map(cutie), alte: alte.map((x) => ({ c: cutie(x), id: (x as HTMLElement).dataset['unealta'] ?? (x as HTMLElement).dataset['editare'] ?? x.getAttribute('aria-label') ?? '' })),
      zona: zona ? cutie(zona) : null,
    };
  });
  expect(rez.inSectiune, 'felurile stau în secțiunea butonului Cote').toBe(true);
  const [primul] = rez.felurile;
  if (!primul) throw new Error('bara n-are butoane');
  // Primul fel e chiar lângă buton: pe același rând (centrele la aceeași înălțime) și la cel mult 8 px la dreapta lui; sau, dacă
  // rândul s-a rupt chiar după buton, la începutul rândului de dedesubt, sub el.
  const randAcelasi = Math.abs((primul.y + primul.height / 2) - (rez.buton.y + rez.buton.height / 2)) < 2;
  const lipit = randAcelasi ? primul.x - (rez.buton.x + rez.buton.width) : 0;
  expect(randAcelasi ? lipit >= -0.5 && lipit <= 8 : primul.y >= rez.buton.y + rez.buton.height - 0.5, `primul fel ${JSON.stringify(primul)} lângă butonul ${JSON.stringify(rez.buton)}`).toBe(true);
  for (const f of rez.felurile) {
    expect(f.x, 'în fereastră').toBeGreaterThanOrEqual(0);
    expect(f.x + f.width, 'în fereastră').toBeLessThanOrEqual(1280);
    for (const a of rez.alte) expect(peste(f, a.c), `felul ${JSON.stringify(f)} peste „${a.id}” ${JSON.stringify(a.c)}`).toBe(false);
    if (rez.zona) expect(f.y + f.height, 'deasupra pânzei libere').toBeLessThanOrEqual(rez.zona.y + 0.5);
    // În cutia extensiei, deci nici peste panourile de alături.
    if (!rez.extensie) throw new Error('lipsește extensia');
    expect(f.x + f.width, `felul ${JSON.stringify(f)} în extensia ${JSON.stringify(rez.extensie)}`).toBeLessThanOrEqual(rez.extensie.x + rez.extensie.width + 0.5);
    expect(f.y + f.height, 'în extensie').toBeLessThanOrEqual(rez.extensie.y + rez.extensie.height + 0.5);
    for (const p of rez.panouri) expect(peste(f, p), `felul ${JSON.stringify(f)} peste panoul ${JSON.stringify(p)}`).toBe(false);
  }
}

test('felurile cotelor se deschid lângă butonul Cote (1280 px, fontul lat)', async ({ page }) => {
  await verifica(page);
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-US' });
  test('felurile cotelor se deschid lângă butonul Cote (1280 px, fontul lat, engleză)', async ({ page }) => {
    await verifica(page);
  });
});

test.describe('în Atelier', () => {
  test('felurile cotelor se deschid lângă butonul Cote (1280 px, fontul lat, Atelier)', async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"atelier","densitate":"mare"}'); });
    await verifica(page);
  });
});
