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
  // În Clasic, Transformarea aduce fila Unealta (felia 28.2↑-50): câmpurile formei stau pe fila Proprietăți.
  const fila = page.locator('[data-fila-dreapta="proprietati"]');
  if (await fila.isVisible() && await fila.getAttribute('aria-selected') !== 'true') await fila.click();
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

// Felia 28.2↑-44 (recenzia 51180487419): cu bara selecției sub formă, eticheta gestului stă chiar sub formă (16 px sub
// latura de jos), nu sărită sub barele de sus. Browserul măsoară bara în trepte de 1/64 px: pe o latură fracționară, golul
// de 8 px fix nu ajungea.
test('cu bara sub formă, eticheta gestului stă chiar sub formă, și pe laturi fracționare', async ({ page }) => {
  test.setTimeout(90_000); // nouă locuri, fiecare cu un gest pe mânerul din dreapta
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  // Fontul lat (ca pe Linux, unde `system-ui` e lat): locurile se socotesc din ecran, deci și barele mai înalte le schimbă.
  await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); }); });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="transformare"]').click();
  let verificate = 0;
  // Locurile se socotesc din ecran (fonturile și barele diferă între sisteme): scara foii, din mânerele unei forme de
  // 100 mm, apoi o formă cu latura de sus aproape de barele de sus (eticheta n-are loc deasupra mânerului de rotire) și cu
  // loc pentru bară dedesubt, mutată cu fracțiuni de pixel.
  const num = (x: number): string => String(Number(x.toFixed(2))).replace('.', ',');
  await scrie(page, 'forma-inaltime', '100');
  await scrie(page, 'pozitie-y', '50');
  await page.keyboard.press('Home');
  const cy = async (m: string): Promise<number> => { const r = (await page.locator(`[data-maner="${m}"]`).boundingBox())!; return r.y + r.height / 2; };
  await expect(page.locator('[data-maner="se"]')).toBeVisible();
  const scara = ((await cy('se')) - (await cy('ne'))) / 100;
  const origine = (await cy('se')) + scara * 50;
  const susBare = (await page.locator('.sus').boundingBox())!;
  const josBara = (await page.locator('footer.jos').boundingBox())!.y;
  const inaltimeBara = (await page.locator('.bara-selectie').boundingBox())!.height;
  const susEcran = susBare.y + susBare.height + 8 + 30;
  for (let k = 0; k < 9; k++) {
    const josEcran = josBara - 8 - inaltimeBara - 60 - 12 - k * 1.37;
    await scrie(page, 'forma-inaltime', num((josEcran - susEcran) / scara));
    const h = num((origine - josEcran) / scara);
    await scrie(page, 'pozitie-y', h);
    const bara = page.locator('.bara-selectie');
    await expect(bara).toBeVisible();
    let b = (await bara.boundingBox())!;
    await expect.poll(async () => { const n = (await bara.boundingBox())!; const la = n.y === b.y; b = n; return la; }).toBe(true);
    const se = (await page.locator('[data-maner="se"]').boundingBox())!;
    const latura = se.y + se.height / 2; // latura de jos a formei, înaintea gestului
    const e = (await page.locator('[data-maner="e"]').boundingBox())!;
    await page.mouse.move(e.x + e.width / 2, e.y + e.height / 2);
    await page.mouse.down();
    await page.mouse.move(e.x + e.width / 2 + 3, e.y + e.height / 2, { steps: 2 });
    const eticheta = page.getByTestId('manere-eticheta');
    await expect(eticheta).toBeVisible();
    const bb = (await bara.boundingBox())!;
    const m = (await eticheta.boundingBox())!;
    if (bb.y > latura) {
      verificate++;
      expect(Math.abs(m.y - (latura + 16)), `h ${h}: eticheta la ${m.y}, latura de jos la ${latura}`).toBeLessThanOrEqual(1);
      expect(m.y + m.height, `h ${h}: eticheta peste bară`).toBeLessThanOrEqual(bb.y);
    }
    await page.keyboard.press('Escape');
    await page.mouse.up();
  }
  expect(verificate, 'prea puține locuri cu bara sub formă').toBeGreaterThan(3);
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
  // Sub formă, cu Transformarea: sub locul etichetei gestului (16 + 34 + 10 px sub latura de jos, centrul mânerului de colț),
  // ca regula (28.2↑-44, -45).
  // Forma, urcată de la marginea foii: jos, bara ar fi ținută deasupra barei de jos și n-ar mai spune regula ramurii.
  await scrie(page, 'pozitie-y', '80');
  await page.keyboard.press('Home');
  await page.locator('[data-unealta="transformare"]').click();
  await expect.poll(async () => (await page.locator('.bara-selectie').boundingBox())!.y).toBeLessThan(720 - 66 - 46 - 20);
  const se = (await page.locator('[data-maner="se"]').boundingBox())!;
  const b = (await page.locator('.bara-selectie').boundingBox())!;
  expect(Math.abs(b.y - (se.y + se.height / 2 + 60)), `bara la ${b.y}, latura de jos la ${se.y + se.height / 2}`).toBeLessThanOrEqual(1);
  await expect(page.getByTestId('jurnal')).toContainText('eroare');
});

// Felia 28.2↑-45 (recenzia 51209132910): rezerva nu e definitivă: bucata regulii se cere din nou la selecția următoare.
// Felia 28.2↑-46 (recenzia 51223283971): Edge din Windows ține eșecul unui `import()` până la reîncărcare (ADR 0042), deci
// pe Windows proba acceptă 1 sau 2 cereri, ca `la-cerere.spec.ts` (în rest cere 2); cere însă bara la vedere pe rezervă, și în timpul reîncercării, și
// o singură eroare în jurnal.
test('bucata regulii căzută se cere din nou la selecția următoare, cu bara la vedere și o singură eroare', async ({ page }) => {
  let cereri = 0;
  await page.route(/\/assets\/locBara-[^/]+\.js$/, (r) => { cereri++; return cereri === 1 ? r.abort() : r.continue(); });
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await expect(page.locator('.bara-selectie .insula').first()).toBeVisible();
  await expect(page.getByTestId('jurnal')).toHaveText(/^1 /);
  // Locul pe rezervă, cu Transformarea: forma stă jos pe foaie, deci sub ea (16 + 34 + 10 px) nu încape bara; rezerva o ține
  // la marginea zonei, peste formă, iar regula o pune deasupra.
  await page.locator('[data-unealta="transformare"]').click();
  await expect(page.locator('[data-maner="rotire"]')).toHaveCount(1);
  const peRezerva = (await page.locator('.bara-selectie').boundingBox())!;
  // Nimic ales (forma ștearsă), apoi o selecție nouă: bara se vede din prima randare (rezerva ține cât se reîncearcă).
  await page.keyboard.press('Delete');
  await expect(page.locator('.bara-selectie')).toHaveCount(0);
  await page.evaluate(() => {
    (window as unknown as { ascunsa: boolean }).ascunsa = false;
    new MutationObserver(() => {
      const b = document.querySelector<HTMLElement>('.bara-selectie');
      if (b && b.style.visibility === 'hidden') (window as unknown as { ascunsa: boolean }).ascunsa = true;
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
  });
  await adauga(page, 'dreptunghi');
  await expect(page.locator('.bara-selectie .insula').first()).toBeVisible();
  await page.locator('[data-unealta="transformare"]').click();
  // Doar Edge din Windows ține eșecul (o cerere); în rest, reîncercarea chiar cere bucata din nou.
  if (process.platform === 'win32') {
    await expect.poll(() => cereri).toBeGreaterThanOrEqual(1);
    expect(cereri).toBeLessThanOrEqual(2);
  } else {
    await expect.poll(() => cereri).toBe(2);
    // După reîncercare, locul îl dă regula: deasupra formei, departe de locul de pe rezervă.
    await expect.poll(async () => (await page.locator('.bara-selectie').boundingBox())!.y).toBeLessThan(peRezerva.y - 100);
  }
  expect(await page.evaluate(() => (window as unknown as { ascunsa: boolean }).ascunsa), 'bara, ascunsă cât se reîncearcă').toBe(false);
  await expect(page.getByTestId('jurnal')).toHaveText(/^1 /);
});

// Cu bucata căzută la fiecare cerere (ca pe Edge, unde eșecul rămâne până la reîncărcare): bara rămâne pe rezervă, iar
// jurnalul are tot o singură eroare, oricâte selecții.
test('bucata regulii căzută mereu: bara rămâne pe rezervă, iar jurnalul are o singură eroare', async ({ page }) => {
  await page.route(/\/assets\/locBara-[^/]+\.js$/, (r) => r.abort());
  await cuAranjament(page, 'modern');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  for (let k = 0; k < 3; k++) {
    await adauga(page, 'dreptunghi');
    await expect(page.locator('.bara-selectie .insula').first()).toBeVisible();
    await expect(page.locator('.bara-selectie')).not.toHaveCSS('visibility', 'hidden');
    await page.keyboard.press('Delete');
    await expect(page.locator('.bara-selectie')).toHaveCount(0);
  }
  await expect(page.getByTestId('jurnal')).toHaveText(/^1 /);
});

// Pe rezervă, sus, bara stă în zona liberă (sub bara de meniuri a Clasicului), nu la 72 px fix.
test('pe rezervă, cu forma deasupra zonei libere, bara stă sub barele de sus', async ({ page }) => {
  await page.route(/\/assets\/locBara-[^/]+\.js$/, (r) => r.abort());
  await cuAranjament(page, 'clasic');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await expect(page.getByTestId('bara-editare')).toBeVisible();
  await adauga(page, 'dreptunghi');
  await page.locator('[data-unealta="transformare"]').click();
  // Forma, dusă mult deasupra vederii (fără Home): latura ei de jos iese din ecran, sus.
  await scrie(page, 'pozitie-y', '2000');
  const bara = page.locator('.bara-selectie');
  await expect(bara).toBeVisible();
  let jos = 0;
  for (const sel of ['.insula.bara', '.insula.extensie', '.bara-meniuri']) {
    for (const el of await page.locator(sel).all()) {
      const r = await el.boundingBox();
      if (r) jos = Math.max(jos, r.y + r.height);
    }
  }
  const b = (await bara.boundingBox())!;
  expect(b.y, `bara la ${b.y}, barele de sus până la ${jos}`).toBeGreaterThanOrEqual(jos + 8 - 1);
});

