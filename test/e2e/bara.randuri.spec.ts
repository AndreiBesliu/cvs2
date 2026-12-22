import { test, expect, type Page } from '@playwright/test';
import { adauga, vedere } from './ajutor-panza.ts';

/**
 * Bara de sus și extensia ei trec pe două rânduri când nu mai încap în fereastră (felia 3.Az, cererea owner-ului din
 * 29.11.2026, cu o captură la ~1280 px: extensia ieșea în dreapta, cu „3D” tăiat). Până acum, extensia se rupea pe rânduri
 * doar între 40 și 75 rem (640–1200 px), iar bara de sus niciodată: între 1200 și ~1310 px extensia (1286 px) ieșea din
 * fereastră, iar sub ~1180 px ieșea și bara, cu opțiunile Transformării.
 *
 * Reparația: peste telefon, amândouă se rup pe rânduri când nu încap; sub 95 rem, butoanele extensiei au 36 px (ca ale
 * barei de sus), deci la 1280 px extensia încape pe un rând; foaia se potrivește din nou când extensia iese pe două rânduri.
 *
 * Proba: niciun control al celor două bare nu iese din fereastră, la mai multe lățimi; unde încap, rămân pe un rând (la
 * 1280 px, extensia și bara de sus cu fiecare unealtă); cu extensia pe două rânduri, foaia nu rămâne sub ea.
 */
test.use({ locale: 'ro-RO' });

type Cutie = { readonly st: number; readonly dr: number; readonly sus: number; readonly jos: number };
type Masura = {
  /** Cutia barei. */
  readonly bara: Cutie;
  /** Controalele vizibile care ies din fereastră, în stânga sau în dreapta (numele lor). */
  readonly afara: readonly string[];
  /** Controalele vizibile acoperite de altceva în mijlocul lor (numele lor). */
  readonly acoperite: readonly string[];
  /** Câte controale vizibile are bara. */
  readonly cate: number;
  /** Lățimea paginii, dacă s-ar derula pe orizontală. */
  readonly pagina: number;
  readonly fereastra: number;
};

/** Măsoară controalele vizibile ale unei bare (butoane, câmpuri, liste) față de fereastră. */
async function masoara(page: Page, selector: string): Promise<Masura> {
  return page.evaluate((sel) => {
    const bara = document.querySelector<HTMLElement>(sel);
    if (!bara) throw new Error(`lipsește ${sel}`);
    const cutie = (e: Element): { st: number; dr: number; sus: number; jos: number } => {
      const r = e.getBoundingClientRect();
      return { st: r.left, dr: r.right, sus: r.top, jos: r.bottom };
    };
    const nume = (e: Element): string =>
      e.getAttribute('data-testid') ?? e.getAttribute('data-editare') ?? e.getAttribute('data-unealta') ?? e.getAttribute('data-actiune')
      ?? e.getAttribute('aria-label') ?? e.tagName;
    const afara: string[] = [], acoperite: string[] = [];
    let cate = 0;
    for (const c of Array.from(bara.querySelectorAll<HTMLElement>('button, input, select'))) {
      const r = c.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || getComputedStyle(c).visibility === 'hidden') continue;
      cate++;
      if (r.left < -0.5 || r.right > window.innerWidth + 0.5) { afara.push(nume(c)); continue; }
      const sub = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
      if (!sub || !(c === sub || c.contains(sub) || sub.contains(c))) acoperite.push(nume(c));
    }
    return { bara: cutie(bara), afara, acoperite, cate, pagina: document.documentElement.scrollWidth, fereastra: window.innerWidth };
  }, selector);
}

const EXTENSIE = '#loc-extensie';
const BARA = '.sus > .bara';
/** Un rând al extensiei are 44 px, al barei 46–48; două rânduri trec de 75. */
const UN_RAND = 60;

async function cuDreptunghi(page: Page, latime: number, inaltime = 720): Promise<void> {
  await page.setViewportSize({ width: latime, height: inaltime });
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await expect(page.getByTestId('extensie-vedere')).toBeVisible();
}

function intreaga(m: Masura, ce: string): void {
  expect(m.cate, `${ce}: are controale`).toBeGreaterThan(5);
  expect(m.afara, `${ce}: controale ieșite din fereastra de ${m.fereastra} px`).toEqual([]);
  expect(m.acoperite, `${ce}: controale acoperite`).toEqual([]);
  expect(m.bara.st, `${ce}: marginea din stânga`).toBeGreaterThanOrEqual(0);
  expect(m.bara.dr, `${ce}: marginea din dreapta`).toBeLessThanOrEqual(m.fereastra);
  expect(m.pagina, `${ce}: pagina nu se derulează pe orizontală`).toBeLessThanOrEqual(m.fereastra);
}

test('la 1280 px, extensia barei încape pe un rând, cu butoanele strânse la 36 px: niciun buton nu iese din fereastră, iar „3D” se apasă', async ({ page }) => {
  await cuDreptunghi(page, 1280);
  const m = await masoara(page, EXTENSIE);
  intreaga(m, 'extensia la 1280');
  expect(m.bara.jos - m.bara.sus, 'extensia are un rând la 1280').toBeLessThan(UN_RAND);
  expect(Math.abs((m.bara.st + m.bara.dr) / 2 - 640), 'centrată pe fereastră').toBeLessThanOrEqual(1);
  // Butoanele cu iconiță au cât ținta (36 px), nu mai puțin.
  const latimi = await page.locator(`${EXTENSIE} button`).evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().width).filter((w) => w > 0));
  expect(Math.min(...latimi), 'niciun buton sub ținta de 36 px').toBeGreaterThanOrEqual(36);
  // Bara de acțiuni stă la mijlocul ferestrei (înainte, extensia prea lată o împingea în stânga).
  const bara = await masoara(page, BARA);
  expect(Math.abs((bara.bara.st + bara.bara.dr) / 2 - 640), 'bara de acțiuni, la mijloc').toBeLessThanOrEqual(1);
  // Ultimul buton, cel care ieșea: vederea 3D se deschide din el.
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(page.getByTestId('vedere-3d')).toBeVisible();
});

test('într-o fereastră în care nu încape (1100 × 600), extensia are două rânduri, iar foaia e potrivită sub ea, nu sub rândul al doilea', async ({ page }) => {
  await cuDreptunghi(page, 1100, 600);
  const m = await masoara(page, EXTENSIE);
  intreaga(m, 'extensia la 1100');
  expect(m.bara.jos - m.bara.sus, 'extensia are două rânduri').toBeGreaterThan(UN_RAND);
  // Foaia s-a potrivit din nou după ce extensia a ieșit mai înaltă decât locul ei: rigla de sus (pe marginea foii) e sub ea.
  await expect.poll(async () => {
    await vedere(page);
    const rigla = await page.getByTestId('rigla-sus').boundingBox();
    return rigla ? rigla.y - (await masoara(page, EXTENSIE)).bara.jos : -1000;
  }, { message: 'rigla de sus, sub extensie' }).toBeGreaterThanOrEqual(0);
});

test('unde încape (1600 px), extensia rămâne pe un rând, centrată; pe măsură ce fereastra se îngustează, nimic nu iese din ea', async ({ page }) => {
  await cuDreptunghi(page, 1600);
  const lat = await masoara(page, EXTENSIE);
  intreaga(lat, 'extensia la 1600');
  expect(lat.bara.jos - lat.bara.sus, 'un rând la 1600').toBeLessThan(UN_RAND);
  expect(Math.abs((lat.bara.st + lat.bara.dr) / 2 - 800), 'centrată pe fereastră').toBeLessThanOrEqual(1);
  for (const latime of [1530, 1400, 1366, 1320, 1300, 1280, 1250, 1210, 1200, 1100, 1024, 800, 700]) {
    await page.setViewportSize({ width: latime, height: 720 });
    await expect.poll(async () => (await masoara(page, EXTENSIE)).fereastra).toBe(latime);
    intreaga(await masoara(page, EXTENSIE), `extensia la ${latime}`);
  }
});

test('cu un font lat, extensia rămâne în fereastră la 1280 și la 1320 px', async ({ page }) => {
  await cuDreptunghi(page, 1320);
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  intreaga(await masoara(page, EXTENSIE), 'extensia la 1320, fontul lat');
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(async () => (await masoara(page, EXTENSIE)).fereastra).toBe(1280);
  intreaga(await masoara(page, EXTENSIE), 'extensia la 1280, fontul lat');
});

// Felia 28.2↑-39: „Arată traseul” a trecut în extensie, lângă Verifică și 3D (cererea owner-ului din 22.12). Extensia rămâne
// pe un rând la 1280 px cu fontul lat, în ambele limbi, iar la 1024 px nimic nu iese din fereastră.
for (const limba of ['ro', 'en'] as const) {
  test(`cu „Arată traseul” în extensie: un rând la 1280 px cu fontul lat, nimic afară la 1024 px (${limba})`, async ({ page }) => {
    await page.addInitScript((l) => { localStorage.setItem('cncvs2.limba', l); }, limba);
    await cuDreptunghi(page, 1280);
    await expect(page.locator(`${EXTENSIE} [data-actiune="vedere.traseu"]`)).toBeVisible();
    await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
    const m = await masoara(page, EXTENSIE);
    intreaga(m, `extensia la 1280, fontul lat (${limba})`);
    expect(m.bara.jos - m.bara.sus, `extensia are un rând la 1280, fontul lat (${limba})`).toBeLessThan(UN_RAND);
    await page.setViewportSize({ width: 1024, height: 720 });
    await expect.poll(async () => (await masoara(page, EXTENSIE)).fereastra).toBe(1024);
    intreaga(await masoara(page, EXTENSIE), `extensia la 1024, fontul lat (${limba})`);
    intreaga(await masoara(page, BARA), `bara la 1024, fontul lat (${limba})`);
  });
}

test('cu densitatea mare (butoane de 48 px), la 1440 px extensia nu încape pe un rând: trece pe două, în fereastră, iar bara de acțiuni rămâne la mijloc', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('cncvs2.aranjament', '{"v":1,"aranjament":"modern","densitate":"mare"}'); });
  await cuDreptunghi(page, 1440, 900);
  await expect(page.locator('html')).toHaveAttribute('data-densitate', 'mare');
  const m = await masoara(page, EXTENSIE);
  intreaga(m, 'extensia la 1440, densitatea mare');
  expect(m.bara.jos - m.bara.sus, 'extensia are două rânduri').toBeGreaterThan(80);
  const bara = await masoara(page, BARA);
  intreaga(bara, 'bara la 1440, densitatea mare');
  expect(Math.abs((bara.bara.st + bara.bara.dr) / 2 - 720), 'bara de acțiuni, la mijloc').toBeLessThanOrEqual(1);
});

/** Uneltele cu cele mai late opțiuni în bara de sus. */
const UNELTE = ['selectie', 'transformare', 'cerc', 'arc', 'cutit', 'noduri'] as const;

test('bara de sus: la 1280 px rămâne pe un rând cu fiecare unealtă; mai îngust, trece pe două rânduri și nimic nu iese din fereastră', async ({ page }) => {
  await cuDreptunghi(page, 1280);
  await page.locator('[data-unealta="selectie"]').click();
  await page.keyboard.press('Control+a');
  for (const unealta of UNELTE) {
    await page.locator(`[data-unealta="${unealta}"]`).click();
    await expect(page.locator(`[data-unealta="${unealta}"]`)).toHaveAttribute('aria-pressed', 'true');
    const m = await masoara(page, BARA);
    intreaga(m, `bara la 1280, ${unealta}`);
    expect(m.bara.jos - m.bara.sus, `bara pe un rând la 1280, ${unealta}`).toBeLessThan(UN_RAND);
  }
  // Transformarea are cele mai multe opțiuni (1152 px): cu un font lat încă încape pe un rând la 1280 px (are toată lățimea
  // ferestrei, fără marginile ei), iar sub 1180 px nu mai încape.
  await page.locator('[data-unealta="transformare"]').click();
  await page.evaluate(() => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); });
  const lat = await masoara(page, BARA);
  intreaga(lat, 'bara la 1280, transformare, fontul lat');
  expect(lat.bara.jos - lat.bara.sus, 'bara pe un rând la 1280, cu fontul lat').toBeLessThan(UN_RAND);
  // Noduri, cu „Leagă” lângă Desparte (felia 10.3↑p): tot pe un rând, cu fontul lat.
  await page.locator('[data-unealta="noduri"]').click();
  await expect(page.locator(`${BARA} [data-editare="nod-leaga"]`)).toBeVisible();
  const latNoduri = await masoara(page, BARA);
  intreaga(latNoduri, 'bara la 1280, noduri, fontul lat');
  expect(latNoduri.bara.jos - latNoduri.bara.sus, 'bara pe un rând la 1280, noduri, cu fontul lat').toBeLessThan(UN_RAND);
  await page.locator('[data-unealta="transformare"]').click();
  // Bara are toată lățimea ferestrei, fără marginile ei (12 px de fiecare parte): într-o fereastră doar cu 26 px mai lată decât
  // ea (dar peste 75 rem), încă încape pe un rând. Cu coloane și goluri între ele pe rândul barei, ar pierde 24 px.
  const latimeBara = Math.ceil(lat.bara.dr - lat.bara.st);
  const stramt = Math.max(1201, latimeBara + 26);
  await page.setViewportSize({ width: stramt, height: 720 });
  await expect.poll(async () => (await masoara(page, BARA)).fereastra).toBe(stramt);
  const laLimita = await masoara(page, BARA);
  intreaga(laLimita, `bara la ${stramt}, transformare, fontul lat`);
  expect(laLimita.bara.jos - laLimita.bara.sus, `bara pe un rând la ${stramt} (lată de ${latimeBara})`).toBeLessThan(UN_RAND);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => { document.documentElement.style.removeProperty('--font'); });
  for (const latime of [1100, 1024, 800, 700]) {
    await page.setViewportSize({ width: latime, height: 720 });
    await expect.poll(async () => (await masoara(page, BARA)).fereastra).toBe(latime);
    const m = await masoara(page, BARA);
    intreaga(m, `bara la ${latime}, transformare`);
    expect(m.bara.jos - m.bara.sus, `bara pe două rânduri la ${latime}`).toBeGreaterThan(UN_RAND);
    // Grupul care nu mai încape trece întreg pe rândul următor: „Exportă” stă sub unelte, nu lângă un grup îngustat
    // și rupt pe mai multe rânduri.
    const [unelte, exporta] = await Promise.all(['[data-unealta="selectie"]', '[data-actiune="export.gcode"]'].map(async (s) => {
      const b = await page.locator(`${BARA} ${s}`).boundingBox();
      if (!b) throw new Error(`${s} n-are cutie`);
      return b;
    }));
    expect(exporta!.y, `„Exportă” pe un rând de sub unelte, la ${latime}`).toBeGreaterThanOrEqual(unelte!.y + unelte!.height - 2);
    // Extensia stă sub bară, nu peste ea.
    const ext = await masoara(page, EXTENSIE);
    intreaga(ext, `extensia la ${latime}, sub bara pe două rânduri`);
    expect(ext.bara.sus, 'extensia începe sub bară').toBeGreaterThanOrEqual(m.bara.jos - 4);
  }
});

test('pe telefon (390 px), bara de sus se derulează pe un rând, ca până acum', async ({ page }) => {
  await cuDreptunghi(page, 390, 800);
  const m = await masoara(page, BARA);
  expect(m.bara.jos - m.bara.sus, 'un rând').toBeLessThan(UN_RAND);
  expect(m.bara.dr, 'bara nu trece de fereastră: se derulează în ea').toBeLessThanOrEqual(390);
  expect(await page.locator(BARA).evaluate((e) => e.scrollWidth > e.clientWidth), 'bara se derulează').toBe(true);
});
