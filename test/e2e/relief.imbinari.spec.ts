import { test, expect, type Page } from '@playwright/test';
import { dxf, lwpolilinie } from '../unit/ajutor-dxf.ts';
import { documentSalvat } from './ajutor-document.ts';
import { adauga, ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import type { Imbinare, RaspunsRelief } from '../../src/jobs/calculRelief.ts';
import { incarca } from '../../src/model/incarcare.ts';
import { conturElement, esteContur } from '../../src/model/forme.ts';
import { elementeFoaie } from '../../src/model/lume.ts';
import { contururiPeGrila } from '../../src/relief/formaPeGrila.ts';
import { stratDinGrila } from '../../src/relief/strat.ts';

/**
 * Îmbinările reliefului, în aplicația construită (ADR 0382): relieful din imagine (160 × 80 mm, 64 × 32 de celule de 2,5 mm,
 * cele 32 de coloane din stânga la 5 mm, restul la 0).
 * - **Oglindirea**, stânga peste dreapta: tot stratul la 5 mm, harta egală cu cea din Node; compusul pe hârtie; anularea.
 * - **Decuparea** teșită la 45°, cu cercul implicit (R15 din (70, 50)): fără vectori, butonul oprit, cu nota; un unghi în afara
 *   lui (0°, 90°) și o înălțime la contur peste plafon, mesajul câmpului; cu cercul ales alături, harta din Node (cercul dus în
 *   grilă din documentul salvat), înălțimile pe hârtie.
 * - **Anvelopa**, între două linii dintr-un DXF (jos la y = 10, sus la y = 60, de la x = 20 la 140): harta din Node; fără al
 *   doilea ghid, butonul oprit; cu o piesă care are o cale deschisă și un pătrat, refuzul ghidurilor.
 */

test.use({ locale: 'ro-RO' });

type Strat = { readonly id: string; readonly nume?: string; readonly mod: string; readonly vizibil: boolean; readonly dale: string; readonly reteta?: unknown };
type Salvat = { piese: Array<{ radacina: { copii?: Array<{ forma: { tip: string; nx: number; ny: number; celula: number; straturi?: Strat[] } }> } }> };
const straturi = (text: string): Strat[] => {
  const d = JSON.parse(text) as Salvat;
  for (const p of d.piese) for (const c of p.radacina.copii ?? []) if (c.forma.tip === 'relief') return c.forma.straturi ?? [];
  throw new Error('fără relief');
};
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const fisierDxf = (nume: string, text: string) => ({ name: nume, mimeType: 'application/dxf', buffer: Buffer.from(text, 'utf8') });

/** Relieful din documentul salvat: elementele foii, relieful (cu matricea lui pe foaie) și grila. */
function reliefPeFoaie(text: string) {
  const d = incarca(JSON.parse(text));
  if (!d.ok) throw new Error(d.motiv);
  const lume = elementeFoaie(d.doc, 0), el = lume.find((e) => e.forma.tip === 'relief');
  if (!el || el.forma.tip !== 'relief') throw new Error('relieful');
  return { lume, el, g: { nx: el.forma.nx, ny: el.forma.ny, celula: el.forma.celula } };
}

/** Stratul din imagine, refăcut în Node (5 mm în stânga, 0 în dreapta): aceeași hartă cu cea din browser. */
async function stratImagine(nx: number, ny: number) {
  const s = await stratDinGrila(Float64Array.from({ length: nx * ny }, (_, k) => (k % nx < nx / 2 ? 5 : 0)), nx, ny);
  return { amprenta: s.amprenta, harta: s.text, octeti: Object.fromEntries(s.octeti) };
}
const amprenta = (r: RaspunsRelief): string => {
  if (!r.ok || r.tip !== 'din-imagine') throw new Error(JSON.stringify(r));
  return r.amprenta;
};

test('oglindirea și decuparea teșită: hărțile din Node, compusul pe hârtie, butonul fără vectori, anularea', async ({ page }) => {
  // Importul reliefului, două îmbinări în workerul reliefului și documentul salvat citit de patru ori: ~17 s singură, ~26 s
  // sub încărcare (două probe în paralel, mașina plină).
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page, 160);
  await randuri(page).first().click();
  const imb = page.getByTestId('prop-relief-imbinari'), stare = page.getByTestId('relief-imb-stare');
  const inaltimi = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect(inaltimi).toHaveText('de la 0,00 la 5,00 mm');
  const t1 = await documentSalvat(page, 1), { el, g } = reliefPeFoaie(t1), s1 = straturi(t1)[0]!, sursa = await stratImagine(g.nx, g.ny);
  expect(s1.dale, 'stratul din imagine, refăcut în Node').toBe(sursa.amprenta);

  // Oglindirea, implicit stânga peste dreapta: tot stratul la 5 mm.
  await expect(imb.locator('[data-camp="relief-imb-fel"]')).toHaveValue('oglinda');
  await expect(imb.locator('[data-camp="relief-imb-directie"]')).toHaveValue('stanga-dreapta');
  await imb.locator('[data-buton="relief-imb-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  await expect(inaltimi).toHaveText('de la 5,00 la 5,00 mm');
  await expect.poll(async () => straturi(await documentSalvat(page, 2))[0]!.dale).not.toBe(s1.dale);
  const s2 = straturi(await documentSalvat(page, 2))[0]!;
  const og: Imbinare = { fel: 'oglinda', directie: 'stanga-dreapta' };
  const nodOg = amprenta(await reliefInBazin({ tip: 'imbinare', ...g, celulaFoaie: g.celula, strat: { mod: 'aduna', vizibil: true, harta: sursa.harta, octeti: { ...sursa.octeti } }, imbinare: og }));
  expect(s2.dale, 'oglindirea: harta din browser = harta din Node').toBe(nodOg);
  expect([s2.id, s2.mod, 'reteta' in s2]).toEqual([s1.id, 'aduna', false]);

  // Decuparea, fără vectori aleși: butonul oprit, cu nota.
  await imb.locator('[data-camp="relief-imb-fel"]').selectOption('decupare');
  await expect(page.getByTestId('relief-imb-regiune')).toContainText('Aleși acum: 0');
  await expect(imb.locator('[data-buton="relief-imb-aplica"]')).toBeDisabled();
  // Cu cercul implicit (R15 din (70, 50)) ales alături de relief.
  await adauga(page, 'cerc');
  await randuri(page).first().click();
  const la = await ecran(page, await vedere(page)), p = la(85, 50);
  await page.keyboard.down('Shift');
  await page.mouse.click(p.x, p.y);
  await page.keyboard.up('Shift');
  await expect(page.getByTestId('relief-imb-regiune')).toContainText('Aleși acum: 1');
  await expect(imb.locator('[data-camp="relief-imb-margine"]')).toHaveValue('tesita');
  await expect(imb.locator('[data-camp="relief-imb-unghi"]')).toHaveValue('45');
  // Unghiul în afara lui (0°, 90°) și o înălțime la contur peste plafon: mesajul câmpului, nimic trimis.
  for (const unghi of ['0', '-5', '90']) {
    await imb.locator('[data-camp="relief-imb-unghi"]').fill(unghi);
    await imb.locator('[data-buton="relief-imb-aplica"]').click();
    await expect(stare).toHaveAttribute('data-stare', 'camp');
    await expect(stare).toHaveText('„Unghiul teșiturii (°)” trebuie să fie între 0° și 90°, fără capete.');
  }
  await imb.locator('[data-camp="relief-imb-fel"]').selectOption('contur');
  await imb.locator('[data-camp="relief-imb-inaltime"]').fill('2000');
  await imb.locator('[data-buton="relief-imb-aplica"]').click();
  await expect(stare).toHaveText('„Înălțimea la contur (mm)” trebuie să fie între −1000 și 1000 mm.');
  await imb.locator('[data-camp="relief-imb-inaltime"]').fill('0');
  await imb.locator('[data-camp="relief-imb-fel"]').selectOption('decupare');
  await imb.locator('[data-camp="relief-imb-unghi"]').fill('45');
  await imb.locator('[data-buton="relief-imb-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  // Pe hârtie: în cerc, min(5, (15 − r) · tan 45°), 5 spre centru; în afară, golul (planul zero). Înălțimile se văd cu relieful
  // ales singur.
  await randuri(page).first().click();
  await expect(inaltimi).toHaveText('de la 0,00 la 5,00 mm');
  const t4 = await documentSalvat(page, 4), s4 = straturi(t4)[0]!, f4 = reliefPeFoaie(t4);
  const cerc = f4.lume.filter((e) => e.forma.tip !== 'relief').filter(esteContur).map(conturElement);
  expect(cerc).toHaveLength(1);
  const gr = contururiPeGrila(cerc, f4.el.matrice);
  if (!gr.ok) throw new Error('grila');
  const s2n = await stratDinGrila(new Float64Array(g.nx * g.ny).fill(5), g.nx, g.ny);
  expect(s2n.amprenta, 'stratul oglindit, refăcut în Node').toBe(s2.dale);
  const nodDec = amprenta(await reliefInBazin({
    tip: 'imbinare', ...g, celulaFoaie: g.celula * gr.scara, strat: { mod: 'aduna', vizibil: true, harta: s2n.text, octeti: Object.fromEntries(s2n.octeti) },
    imbinare: { fel: 'decupare', contururi: gr.contururi, margine: 'tesita', unghi: 45 },
  }));
  expect(s4.dale, 'decuparea: harta din browser = harta din Node').toBe(nodDec);
  expect(el.matrice).toEqual(f4.el.matrice);

  // Anularea pune la loc stratul oglindit.
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await expect(inaltimi).toHaveText('de la 5,00 la 5,00 mm');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('anvelopa între două linii dintr-un DXF: harta din Node; cu un singur ghid, butonul oprit; o piesă cu o cale și un pătrat, refuzul ghidurilor', async ({ page }) => {
  // Două importuri DXF, anvelopa în worker și un al treilea import: ~13 s singură, ~16 s sub încărcare.
  test.setTimeout(90_000);
  await page.goto('/');
  await importaRelief(page, 160);
  for (const [nume, y] of [['JOS', 10], ['SUS', 60]] as const) {
    await page.locator('[data-camp="fisier-svg"]').setInputFiles(fisierDxf(`${nume}.dxf`, dxf({ antet: [['$INSUNITS', 70, 4]], entitati: lwpolilinie([[20, y], [140, y]], false, { strat: nume }) })));
    await page.click('[data-buton="importa"]');
    await expect(page.locator('.dialog')).toHaveCount(0);
  }
  await expect(randuri(page)).toHaveCount(3);
  await randuri(page).first().click();
  const la = await ecran(page, await vedere(page));
  const shiftClic = async (x: number, y: number): Promise<void> => {
    const p = la(x, y);
    await page.keyboard.down('Shift');
    await page.mouse.click(p.x, p.y);
    await page.keyboard.up('Shift');
  };
  await shiftClic(100, 10);
  const imb = page.getByTestId('prop-relief-imbinari'), stare = page.getByTestId('relief-imb-stare');
  await imb.locator('[data-camp="relief-imb-fel"]').selectOption('anvelopa');
  await expect(page.getByTestId('relief-imb-cai')).toContainText('Alese acum: 1');
  await expect(imb.locator('[data-buton="relief-imb-aplica"]')).toBeDisabled();
  await shiftClic(100, 60);
  await expect(page.getByTestId('relief-imb-cai')).toContainText('Alese acum: 2');
  await expect(imb.locator('[data-camp="relief-imb-ghidare"]')).toHaveValue('lungime');
  await imb.locator('[data-buton="relief-imb-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ok', { timeout: 30_000 });
  // Înălțimile, cu relieful ales singur: în fâșie, stânga la 5 mm, dreapta la 0; în afara ei, golul (planul zero).
  await randuri(page).first().click();
  const inaltimi = page.getByTestId('prop-relief').locator('.prop-rand').filter({ hasText: 'Înălțimile' }).locator('dd');
  await expect(inaltimi).toHaveText('de la 0,00 la 5,00 mm');
  const t4 = await documentSalvat(page, 4), s4 = straturi(t4)[0]!, { lume, el, g } = reliefPeFoaie(t4);
  const linii = lume.filter((e) => e.forma.tip !== 'relief').filter(esteContur).map(conturElement);
  expect(linii.map((c) => c.inchis)).toEqual([false, false]);
  const gr = contururiPeGrila(linii, el.matrice);
  if (!gr.ok) throw new Error('grila');
  const sursa = await stratImagine(g.nx, g.ny);
  const nod = amprenta(await reliefInBazin({
    tip: 'imbinare', ...g, celulaFoaie: g.celula * gr.scara, strat: { mod: 'aduna', vizibil: true, harta: sursa.harta, octeti: { ...sursa.octeti } },
    imbinare: { fel: 'anvelopa', ghiduri: [gr.contururi[0]!, gr.contururi[1]!], ghidare: 'lungime' },
  }));
  expect(s4.dale, 'anvelopa: harta din browser = harta din Node').toBe(nod);
  // O piesă cu o cale deschisă și un pătrat (un singur DXF): panoul numără două căi deschise (JOS și linia ei), dar ghidul
  // trebuie să fie o singură cale, deci anvelopa se refuză cu motivul ghidurilor, nu în worker.
  const mix = lwpolilinie([[20, 35], [140, 35]], false, { strat: 'MIX' }) + lwpolilinie([[145, 30], [155, 30], [155, 40], [145, 40]], true, { strat: 'MIX' });
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(fisierDxf('MIX.dxf', dxf({ antet: [['$INSUNITS', 70, 4]], entitati: mix })));
  await page.click('[data-buton="importa"]');
  await expect(page.locator('.dialog')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(4);
  await randuri(page).first().click();
  await shiftClic(100, 10);
  await shiftClic(100, 35);
  await imb.locator('[data-camp="relief-imb-fel"]').selectOption('anvelopa');
  await expect(page.getByTestId('relief-imb-cai')).toContainText('Alese acum: 2');
  await imb.locator('[data-buton="relief-imb-aplica"]').click();
  await expect(stare).toHaveAttribute('data-stare', 'ghiduri', { timeout: 30_000 });
  await expect(stare).toContainText('fiecare o singură cale');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});
