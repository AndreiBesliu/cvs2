import { test, expect, type Locator, type Page } from '@playwright/test';
import { adauga, vedere } from './ajutor-panza.ts';

/**
 * Felia 28.1↑f (cele două lucruri rămase deschise la 28.1↑e):
 * - în Atelier, foaia potrivită („Arată toată foaia”, prima vedere) stă, cu riglele ei, pe lângă Lipire și Grilă, nu sub
 *   ele: începutul riglei de sus (0–50 mm) nu mai e acoperit;
 * - meniul de clic dreapta nu mai e închis în zona liberă: plutește peste panouri, deci la 1280 × 720 (și pe telefon) își
 *   arată toate rândurile fără derulare și nu iese din fereastră.
 */
test.use({ locale: 'ro-RO' });

const ATELIER = '{"v":1,"aranjament":"atelier","densitate":"mare"}';

type Cutie = { x: number; y: number; width: number; height: number };

async function cutie(l: Locator): Promise<Cutie> {
  const c = await l.boundingBox();
  if (c === null) throw new Error('fără cutie');
  return c;
}

const seAting = (a: Cutie, b: Cutie): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const ajutoare = (page: Page): Locator => page.locator('.pe-panza [data-grup="ajutoare"]');

async function deschide(page: Page, latime: number, inaltime: number, limba: 'ro' | 'en'): Promise<void> {
  await page.setViewportSize({ width: latime, height: inaltime });
  await page.addInitScript(([a, l]) => {
    localStorage.setItem('cncvs2.aranjament', a);
    localStorage.setItem('cncvs2.limba', l);
    // Fontul lat al probelor de așezare (13.A↑c), pus înaintea primei randări: pastilele au de la început lățimea lor.
    document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  }, [ATELIER, limba] as const);
  await page.goto('/');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-aranjament', 'atelier');
  await expect(ajutoare(page).locator('[data-editare="lipire"]')).toBeVisible();
  await expect(page.getByTestId('rigla-sus')).toBeVisible();
}

/** Riglele (amândouă) nu ating Lipire și Grilă; până la potrivire, vederea poate întârzia o clipă după grupul venit. */
async function riglelePeLangaPastile(page: Page): Promise<void> {
  await expect(async () => {
    const p = await cutie(ajutoare(page));
    expect(p.width, 'pastilele au mărime').toBeGreaterThan(100);
    expect(seAting(await cutie(page.getByTestId('rigla-sus')), p), 'rigla de sus sub Lipire și Grilă').toBe(false);
    expect(seAting(await cutie(page.getByTestId('rigla-stanga')), p), 'rigla din stânga sub Lipire și Grilă').toBe(false);
  }).toPass({ timeout: 5_000 });
}

for (const limba of ['ro', 'en'] as const) {
  for (const [latime, inaltime] of [[1280, 720], [1024, 768], [1920, 1080], [390, 844]] as const) {
    test(`Atelier, ${latime} × ${inaltime}, în ${limba}, cu fontul lat: foaia potrivită stă cu riglele pe lângă Lipire și Grilă`, async ({ page }) => {
      await deschide(page, latime, inaltime, limba);
      await riglelePeLangaPastile(page);
      // Și după un zoom și „Arată toată foaia”.
      await page.locator('.pe-panza [data-actiune="vedere.mareste"]').click();
      await page.locator('.pe-panza [data-actiune="vedere.potriveste"]').click();
      await riglelePeLangaPastile(page);
      // Capătul riglei de sus (mărimea foii) se vede, deci foaia încape întreagă în lățime.
      await expect(page.getByTestId('rigla-capat-sus')).toBeVisible();
    });
  }
}

test('Atelier: o fereastră mai mică și o formă nouă nu mută foaia; doar o mărime nouă a pastilelor o face', async ({ page }) => {
  await deschide(page, 1280, 720, 'ro');
  await riglelePeLangaPastile(page);
  await adauga(page, 'dreptunghi');
  const inainte = await vedere(page);
  // Fereastra (deci pânza și zona liberă) se schimbă, iar observatorul pastilelor se reface și raportează la prima
  // observare; pastilele au aceeași mărime, deci foaia rămâne unde era (ca înainte de felie: o fereastră nouă nu o mută).
  await page.setViewportSize({ width: 1180, height: 700 });
  await page.evaluate(() => new Promise<void>((ok) => { setTimeout(ok, 300); }));
  expect(await vedere(page), 'o fereastră mai mică nu mută foaia').toEqual(inainte);
  await adauga(page, 'cerc');
  await page.evaluate(() => new Promise<void>((ok) => { setTimeout(ok, 300); }));
  expect(await vedere(page), 'o formă adăugată nu mută foaia').toEqual(inainte);
  // Pastilele mai mari (textul mărit, ca o limbă cu nume mai lungi) o potrivesc din nou, cât vederea e cea automată.
  await page.evaluate(() => { document.documentElement.style.setProperty('font-size', '22px'); });
  await expect.poll(async () => JSON.stringify(await vedere(page)), { timeout: 5_000 }).not.toBe(JSON.stringify(inainte));
});

test('Insulele (doar zoomul pe planșă, neocolit, ca în Atelier; felia 28.5↑) își potrivesc foaia ca înainte, în mijlocul zonei libere', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('rigla-sus')).toBeVisible();
  await expect(page.locator('.pe-panza [data-grup="zoom"]')).toBeVisible();
  await expect(page.locator('[data-ocolit-potrivirea]')).toHaveCount(0);
  const zona = await cutie(page.locator('.zona-libera'));
  const sus = await cutie(page.getByTestId('rigla-sus'));
  // Foaia (de sub riglă) e centrată pe orizontală în zona liberă.
  expect(Math.abs(sus.x + sus.width / 2 - (zona.x + zona.width / 2))).toBeLessThan(2);
});

type Pct = { x: number; y: number };

/**
 * Punctele zonei libere (o grilă de 15 × 15) în care stă chiar pânza (nu o riglă, un buton de pe planșă sau o bară): acolo
 * deschide clicul dreapta meniul. Întoarce cele din mijloc, de sus, de jos, din stânga și din dreapta.
 */
async function capetePePanza(page: Page, zona: Cutie): Promise<{ mijloc: Pct; sus: Pct; jos: Pct; stanga: Pct; dreapta: Pct }> {
  const puncte = await page.evaluate((z) => {
    const p: { x: number; y: number }[] = [];
    for (let i = 0; i < 15; i += 1) for (let j = 0; j < 15; j += 1) {
      const x = z.x + 4 + ((z.width - 8) * i) / 14, y = z.y + 4 + ((z.height - 8) * j) / 14;
      if (document.elementFromPoint(x, y)?.classList.contains('panza') === true) p.push({ x, y });
    }
    return p;
  }, zona);
  expect(puncte.length, 'pânza se vede în zona liberă').toBeGreaterThan(10);
  const cx = zona.x + zona.width / 2, cy = zona.y + zona.height / 2;
  const cel = (f: (a: Pct) => number): Pct => puncte.reduce((a, b) => (f(b) < f(a) ? b : a));
  return {
    mijloc: cel((a) => Math.hypot(a.x - cx, a.y - cy)), sus: cel((a) => a.y), jos: cel((a) => -a.y),
    stanga: cel((a) => a.x), dreapta: cel((a) => -a.x + Math.abs(a.y - cy) / 10),
  };
}

/**
 * Zona liberă, după ce s-a așezat. Pe telefon, la ~230 ms după o selecție nouă, zona se micșorează cu ~60 px, cât rulează
 * animația `apare` a barei selecției (felia 28.1↑f-3): măsurată chiar după selecție, zona e cea veche, iar un punct ales „pe
 * pânză” din ea ajunge sub bară (un buton al ei, un grup de unelte) la clic, deci meniul nu se deschide. Se așteaptă
 * animațiile, apoi două măsurători egale, la două cadre distanță.
 */
async function zonaAsezata(page: Page): Promise<Cutie> {
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))));
  let z = await cutie(page.locator('.zona-libera'));
  await expect(async () => {
    await page.evaluate(() => new Promise((ok) => { requestAnimationFrame(() => { requestAnimationFrame(ok); }); }));
    const acum = await cutie(page.locator('.zona-libera'));
    const la = z;
    z = acum;
    expect(acum, 'zona liberă nu se mai mișcă').toEqual(la);
  }).toPass({ timeout: 5_000 });
  return z;
}

/**
 * Clicul dreapta pe un capăt al pânzei, în zona liberă așezată (`zonaAsezata`), pe care o și întoarce. Punctul se caută din
 * nou chiar înaintea clicului, iar zona trebuie să fie aceeași la clic; dacă meniul tot nu apare, căderea spune cine a primit
 * `contextmenu` (pânza, deci aplicația; altceva, deci punctul).
 */
async function clicDreaptaPePanza(page: Page, loc: 'mijloc' | 'sus' | 'jos' | 'stanga' | 'dreapta'): Promise<Cutie> {
  const zona = await zonaAsezata(page);
  const p = (await capetePePanza(page, zona))[loc];
  const peste = await page.evaluate(([x, y]) => {
    (window as unknown as { tintaMeniu: string }).tintaMeniu = '(niciun contextmenu)';
    window.addEventListener('contextmenu', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      (window as unknown as { tintaMeniu: string }).tintaMeniu = `${t?.tagName ?? '?'}.${t?.getAttribute('class') ?? ''}`;
    }, { capture: true, once: true });
    return document.elementFromPoint(x, y)?.classList.contains('panza') === true;
  }, [p.x, p.y] as const);
  expect(peste, `punctul ${loc} e încă pe pânză chiar înaintea clicului`).toBe(true);
  expect(await cutie(page.locator('.zona-libera')), 'zona liberă de la alegerea punctului e și cea de la clic').toEqual(zona);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  const meniu = page.getByTestId('meniu-context');
  await expect(meniu).toBeVisible().catch(async (err: unknown) => {
    const tinta = await page.evaluate(() => (window as unknown as { tintaMeniu: string }).tintaMeniu);
    throw new Error(`meniul nu s-a deschis la ${loc} (${Math.round(p.x)}, ${Math.round(p.y)}); contextmenu: ${tinta}`, { cause: err });
  });
  return zona;
}

for (const [limba, latime, inaltime] of [['ro', 1280, 720], ['en', 1280, 720], ['ro', 390, 844]] as const) {
  test(`Atelier, ${latime} × ${inaltime}, în ${limba}, cu fontul lat: meniul de clic dreapta își arată toate rândurile, în fereastră, nimic peste el`, async ({ page }) => {
    await deschide(page, latime, inaltime, limba);
    await adauga(page, 'dreptunghi');
    const meniu = page.getByTestId('meniu-context');
    // În mijloc, sus, jos, în stânga și în dreapta zonei libere, pe pânză. Punctele se caută din nou înaintea fiecărui clic: pe
    // telefon, forma aleasă la primul clic schimbă ce stă peste pânză.
    for (const loc of ['mijloc', 'sus', 'jos', 'stanga', 'dreapta'] as const) {
      await clicDreaptaPePanza(page, loc);
      await expect(meniu).toBeVisible();
      const r = await meniu.evaluate((e) => {
        const b = e.getBoundingClientRect();
        const rele: string[] = [];
        for (let i = 0; i < 5; i += 1) for (let j = 0; j < 9; j += 1) {
          const x = b.left + 3 + ((b.width - 6) * i) / 4, y = b.top + 3 + ((b.height - 6) * j) / 8;
          const sus = document.elementFromPoint(x, y);
          if (sus === null || !(sus === e || e.contains(sus))) rele.push(`${Math.round(x)},${Math.round(y)}: ${sus?.getAttribute('class') ?? ''}`);
        }
        return { stanga: b.left, sus: b.top, dreapta: b.right, jos: b.bottom, derulare: e.scrollHeight - e.clientHeight, rele };
      });
      expect(r.derulare, 'meniul nu cere derulare').toBeLessThanOrEqual(1);
      expect(r.rele, 'nimic peste meniu').toEqual([]);
      expect(r.stanga).toBeGreaterThanOrEqual(0);
      expect(r.sus).toBeGreaterThanOrEqual(0);
      expect(r.dreapta).toBeLessThanOrEqual(latime);
      expect(r.jos).toBeLessThanOrEqual(inaltime);
      // Rândul de jos se poate apăsa (nu e sub altceva și nu e tăiat).
      const ultimul = meniu.locator('[role="menuitem"]').last();
      await expect(ultimul).toBeInViewport({ ratio: 1 });
      await page.keyboard.press('Escape');
      await expect(meniu).toHaveCount(0);
    }
  });
}

test('meniul de clic dreapta, peste panouri: un clic pe un rând îl rulează, iar un clic pe un panou îl închide', async ({ page }) => {
  await deschide(page, 1280, 720, 'ro');
  await adauga(page, 'dreptunghi');
  const meniu = page.getByTestId('meniu-context');
  const zona = await clicDreaptaPePanza(page, 'dreapta');
  expect((await cutie(meniu)).x + (await cutie(meniu)).width, 'meniul trece de zona liberă, peste panoul din dreapta').toBeGreaterThan(zona.x + zona.width);
  // Meniul trece de zona liberă (peste panoul din dreapta sau cel de jos): rândul „Duplică” se apasă oriunde ar sta.
  const inainte = await page.locator('.lista-vectori [data-instanta]').count();
  await meniu.locator('[data-meniu="duplica"]').click();
  await expect(meniu).toHaveCount(0);
  await expect(page.locator('.lista-vectori [data-instanta]')).toHaveCount(inainte + 1);
  // Deschis din nou, un clic pe panoul Proprietăți îl închide.
  await clicDreaptaPePanza(page, 'stanga');
  await page.mouse.click(1270, 150);
  await expect(meniu).toHaveCount(0);
});
