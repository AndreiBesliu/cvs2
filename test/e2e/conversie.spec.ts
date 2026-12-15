import { test, expect, type Page } from '@playwright/test';
import { dxf, lwpolilinie } from '../unit/ajutor-dxf.ts';
import { documentSalvat } from './ajutor-document.ts';
import { ecran, vedere } from './ajutor-panza.ts';

/**
 * Conversia vectorilor (felia 10.3↑d, ADR 0180 §8, §10), în Edge, pe DXF-uri importate:
 * - **În cerc, doar dacă e:** poligonul cu 64 de laturi R50 (un cerc dintr-un DXF) devine cercul Ø100, cu abaterea 0,06 mm
 *   (săgeata laturilor, pe hârtie: 50·(1 − cos(π/64)) = 0,0602), deci găuribil: în fereastra exportului, rândul lui primește
 *   „găurire”. Anulează îl pune la loc (fără „găurire”); la 0,05 mm, refuzul spune abaterea.
 * - **Netezește** (felia 10.3↑e): poligonul cu 200 de laturi R30 devine 14 curbe netede, la 0,008 mm (cifrele aplicației,
 *   măsurate în Node pe același poligon); Arce le face apoi 32 de arce; „Păstrează” 0 oprește butonul, cu motivul; Anulează.
 * - **Arce:** o polilinie de 32 de linii pe un semicerc R50 rămâne la 0,01 mm (săgeata 0,06 nu încape) și devine un arc la 0,1;
 *   o toleranță în afara 0,001 … 1 mm oprește butonul, cu motivul; „În dreptunghi” sare calea deschisă, numărată.
 * - **Anvelopa** (felia 10.6↑a, ADR 0184): un dreptunghi și două linii orizontale alese ultimele (Shift + clic, în listă) ca
 *   ghiduri: dreptunghiul ajunge între ele (pe hârtie: 200 × 20, doar linii, abaterea 0); cu două forme alese, butonul stă oprit,
 *   cu motivul; Anulează îl pune la loc. Pe un text (felia 10.6↑b): textul rămâne text, cu anvelopa în bloc (ghidurile în
 *   sistemul textului); unealta Text îl editează și spune anvelopa; „Scoate din anvelopă” și Aplică îl pun drept.
 */
test.use({ locale: 'ro-RO' });

const fisierDxf = (nume: string, text: string) => ({ name: nume, mimeType: 'application/dxf', buffer: Buffer.from(text, 'utf8') });
const POLIGON = lwpolilinie(Array.from({ length: 64 }, (_, k) => [100 + 50 * Math.cos((2 * Math.PI * k) / 64), 100 + 50 * Math.sin((2 * Math.PI * k) / 64)] as const), true, { strat: 'CERC64' });
const POLIGON200 = lwpolilinie(Array.from({ length: 200 }, (_, k) => [100 + 30 * Math.cos((2 * Math.PI * k) / 200), 100 + 30 * Math.sin((2 * Math.PI * k) / 200)] as const), true, { strat: 'CERC200' });
const SEMICERC = lwpolilinie(Array.from({ length: 33 }, (_, k) => [100 + 50 * Math.cos((Math.PI * k) / 32), 100 + 50 * Math.sin((Math.PI * k) / 32)] as const), false, { strat: 'ARC32' });

const panou = (page: Page) => page.getByTestId('panou-conversie');
const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const stare = (page: Page) => page.getByTestId('conversie-stare');
const zona = (page: Page) => page.getByTestId('mesaj-unealta');

/** Rezultatul conversiei, în zona mesajelor (felia 28.1↑p): reușita cu „Anulează”, „nimic de convertit” ca refuz; panoul nu-l mai spune. */
async function rezultat(page: Page, text: string | RegExp, fel: 'actiune' | 'refuz'): Promise<void> {
  await expect(zona(page).getByTestId('mesaj-text')).toHaveText(text);
  await expect(zona(page)).toHaveAttribute('data-fel', fel);
  await expect(zona(page).getByTestId('mesaj-anuleaza')).toHaveCount(fel === 'actiune' ? 1 : 0);
  await expect(stare(page)).toHaveCount(0);
}

async function importa(page: Page, entitati: string): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(fisierDxf('conversie.dxf', dxf({ antet: [['$INSUNITS', 70, 4]], entitati })));
  await page.click('[data-buton="importa"]');
  await expect(page.locator('.dialog')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(1);
}

/** Câte alegeri „găurire” are rândul operației (`e1/exterior`, a importului) în fereastra exportului (doar pe un rând numai cu cercuri). */
async function gaurire(page: Page): Promise<number> {
  await page.locator('[data-actiune="export.gcode"]').click();
  // Rândul operației (fereastra vine la cerere): numărate înainte de el, alegerile ar fi zero și fără conversie.
  const latura = page.locator('[data-fisa="op"][data-operatie="e1/exterior"]').locator('[data-alegere="latura"]');
  await expect(latura.locator('input').first()).toBeAttached();
  // Găurirea e pe cartonaș și pe un rând fără cercuri, dar oprită: se numără doar cea care se poate alege (ADR 0290, 28.8↑b-3).
  const n = await latura.locator('input[value="gaurire"]:enabled').count();
  await page.getByRole('button', { name: 'Închide' }).click();
  await expect(page.locator('.dialog')).toHaveCount(0);
  return n;
}

test('În cerc: poligonul cu 64 de laturi devine cercul Ø100, găuribil; Anulează; la 0,05 mm refuzul spune abaterea', async ({ page }) => {
  await importa(page, POLIGON);
  expect(await gaurire(page)).toBe(0);
  await page.locator('[data-editare="conversie"]').click();
  await expect(panou(page)).toBeVisible();
  await expect(panou(page).locator('.stare-taiere').first()).toHaveText('Forme alese: 1.');
  // Valorile implicite ale schiței.
  await expect(page.locator('[data-conversie="toleranta-arce"]')).toHaveValue('0,01');
  await expect(page.locator('[data-conversie="linii"]')).toBeChecked();
  await expect(page.locator('[data-conversie="cerc-daca"]')).toBeChecked();
  await expect(page.locator('[data-conversie="toleranta-cerc"]')).toHaveValue('0,1');
  await expect(page.locator('[data-conversie="diametru"]')).toHaveValue('8');
  await expect(page.locator('[data-conversie="dreptunghi-daca"]')).toBeChecked();
  await expect(page.locator('[data-conversie="latime"]')).toHaveValue('40');
  await expect(page.locator('[data-conversie="inaltime"]')).toHaveValue('20');

  await page.locator('[data-conversie="cerc"]').click();
  await rezultat(page, 'Forme convertite: 1; abaterea cea mai mare: 0,06 mm.', 'actiune');
  // Rezultatul stă în zona mesajelor, jos pe pânză, la vedere (95 %: sub-pixelii).
  await expect(zona(page)).toBeInViewport({ ratio: 0.95 });
  await expect(randuri(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(panou(page)).toHaveCount(0);
  expect(await gaurire(page)).toBe(1);

  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  expect(await gaurire(page)).toBe(0);
  await page.locator('[data-editare="conversie"]').click();
  await page.locator('[data-conversie="toleranta-cerc"]').fill('0,05');
  await page.locator('[data-conversie="cerc"]').click();
  await rezultat(page, 'Nimic de convertit. Nu sunt cercuri, la toleranța dată: 1. Cea mai mică abatere a lor: 0,06 mm.', 'refuz');
});

test('Arce: semicercul din 32 de linii rămâne la 0,01 și devine un arc la 0,1; toleranța greșită oprește butonul; „În dreptunghi” sare calea deschisă', async ({ page }) => {
  await importa(page, SEMICERC);
  await page.locator('[data-editare="conversie"]').click();
  await page.locator('[data-conversie="arce"]').click();
  await rezultat(page, 'Nimic de convertit: formele alese n-au curbe și nici șiruri de linii care să stea pe un cerc.', 'refuz');
  await page.locator('[data-conversie="toleranta-arce"]').fill('0,1');
  await page.locator('[data-conversie="arce"]').click();
  await rezultat(page, 'Forme schimbate: 1; curbe înlocuite: 0; arce noi: 1, linii noi: 0; abaterea cea mai mare: 0,06 mm.', 'actiune');

  await page.locator('[data-conversie="toleranta-arce"]').fill('2');
  await expect(page.locator('[data-conversie="arce"]')).toBeDisabled();
  await expect(panou(page).getByText('Toleranța e între 0,001 și 1 mm.')).toBeVisible();

  await page.locator('[data-conversie="dreptunghi-marime"]').check();
  await page.locator('[data-conversie="dreptunghi"]').click();
  await rezultat(page, 'Nimic de convertit. Sărite: 1 (căi deschise sau șabloane de plăcuțe).', 'refuz');
  await page.locator('[data-conversie="inchide-panoul"]').click();
  await expect(panou(page)).toHaveCount(0);
});

test('Netezește: poligonul cu 200 de laturi devine 14 curbe netede, la 0,008 mm; Arce le face 32 de arce; „Păstrează” 0 oprește butonul; Anulează', async ({ page }) => {
  await importa(page, POLIGON200);
  await page.locator('[data-editare="conversie"]').click();
  await expect(page.locator('[data-conversie="toleranta-netezire"]')).toHaveValue('0,01');
  await expect(page.locator('[data-conversie="pastreaza"]')).toHaveValue('5');
  await page.locator('[data-conversie="netezire"]').click();
  await rezultat(page, 'Forme schimbate: 1; linii înlocuite: 200; curbe noi: 14; abaterea cea mai mare: 0,008 mm.', 'actiune');
  await expect(zona(page)).toBeInViewport({ ratio: 0.95 });
  // Curbele sunt în document: Arce le găsește pe toate 14.
  await page.locator('[data-conversie="arce"]').click();
  await rezultat(page, /^Forme schimbate: 1; curbe înlocuite: 14; arce noi: 32, linii noi: 0; abaterea cea mai mare: 0,0\d+ mm\.$/, 'actiune');

  await page.locator('[data-conversie="pastreaza"]').fill('0');
  await expect(page.locator('[data-conversie="netezire"]')).toBeDisabled();
  await expect(panou(page).getByText('Scrie mărimea în mm, mai mare decât 0.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  // Înapoi la poligon: netezirea dă din nou aceleași cifre.
  await page.locator('[data-editare="conversie"]').click();
  await page.locator('[data-conversie="netezire"]').click();
  await rezultat(page, 'Forme schimbate: 1; linii înlocuite: 200; curbe noi: 14; abaterea cea mai mare: 0,008 mm.', 'actiune');
});

test('Anvelopa: dreptunghiul ales întâi ajunge între cele două linii alese ultimele; cu două forme, butonul stă oprit; Anulează', async ({ page }) => {
  await importa(page, lwpolilinie([[10, 150], [110, 150], [110, 200], [10, 200]], true, { strat: 'FORMA' }));
  for (const [nume, y] of [['JOS', 10], ['SUS', 30]] as const) {
    await page.locator('[data-camp="fisier-svg"]').setInputFiles(fisierDxf(`${nume}.dxf`, dxf({ antet: [['$INSUNITS', 70, 4]], entitati: lwpolilinie([[10, y], [210, y]], false, { strat: nume }) })));
    await page.click('[data-buton="importa"]');
    await expect(page.locator('.dialog')).toHaveCount(0);
  }
  await expect(randuri(page)).toHaveCount(3);
  // Dreptunghiul din listă, apoi ghidurile cu Shift + clic pe pânză (ordinea alegerii: ghidurile la urmă).
  await randuri(page).nth(0).click();
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
  const la = await ecran(page, await vedere(page));
  const shiftClic = async (x: number, y: number): Promise<void> => {
    const p = la(x, y);
    await page.keyboard.down('Shift');
    await page.mouse.click(p.x, p.y);
    await page.keyboard.up('Shift');
  };
  await shiftClic(110, 10);
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(2);
  await page.locator('[data-editare="conversie"]').click();
  await expect(page.locator('[data-conversie="anvelopa"]')).toBeDisabled();
  await expect(panou(page)).toContainText('Alege formele de deformat, apoi cele două ghiduri (Shift + clic).');
  await expect(page.locator('[data-conversie="anvelopa-lungime"]')).toBeChecked();
  await shiftClic(110, 30);
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(3);
  await page.locator('[data-conversie="anvelopa"]').click();
  await rezultat(page, 'Forme deformate: 1; curbe: 0, linii: 4; abaterea cea mai mare: 0 mm.', 'actiune');
  await expect(randuri(page)).toHaveCount(3);
  // În documentul salvat (a patra versiune), vârfurile dreptunghiului, pe foaie, sunt colțurile dintre ghiduri.
  const colturi = async (rev: number): Promise<string[]> => {
    type M = { a: number; b: number; c: number; d: number; e: number; f: number };
    type Nod = { tip: string; matrice: M; forma?: { varfuri?: Array<{ p: { x: number; y: number } }> }; copii?: Nod[] };
    type Doc = { piese: Array<{ id: string; radacina: Nod }>; foi: Array<{ instante: Array<{ piesa: string; x: number; y: number }> }> };
    const d = JSON.parse(await documentSalvat(page, rev)) as Doc;
    const inst = d.foi[0]?.instante[0];
    const piesa = d.piese.find((p) => p.id === inst?.piesa);
    if (!inst || !piesa) return [];
    const ori = (m: M, n: M): M => ({ a: m.a * n.a + m.c * n.b, b: m.b * n.a + m.d * n.b, c: m.a * n.c + m.c * n.d, d: m.b * n.c + m.d * n.d, e: m.a * n.e + m.c * n.f + m.e, f: m.b * n.e + m.d * n.f + m.f });
    const rez: string[] = [];
    const umbla = (n: Nod, m: M): void => {
      const k = ori(m, n.matrice);
      for (const { p } of n.forma?.varfuri ?? []) rez.push(`${(k.a * p.x + k.c * p.y + k.e).toFixed(6)},${(k.b * p.x + k.d * p.y + k.f).toFixed(6)}`);
      for (const c of n.copii ?? []) umbla(c, k);
    };
    umbla(piesa.radacina, { a: 1, b: 0, c: 0, d: 1, e: inst.x, f: inst.y });
    return rez.sort();
  };
  expect(await colturi(4)).toEqual(['10.000000,10.000000', '10.000000,30.000000', '210.000000,10.000000', '210.000000,30.000000']);
  await page.keyboard.press('Escape');
  await page.locator('[data-actiune="istoric.anuleaza"]').click();
  expect(await colturi(5)).toEqual(['10.000000,150.000000', '10.000000,200.000000', '110.000000,150.000000', '110.000000,200.000000']);
});

test('Anvelopa pe normală (felia 10.6↑d): cu ghidul de sus mai scurt, refuzul cu motiv; pe lungime, aceleași ghiduri merg', async ({ page }) => {
  await importa(page, lwpolilinie([[10, 150], [110, 150], [110, 200], [10, 200]], true, { strat: 'FORMA' }));
  for (const [nume, x0, x1, y] of [['JOS', 10, 210, 10], ['SUS', 60, 160, 30]] as const) {
    await page.locator('[data-camp="fisier-svg"]').setInputFiles(fisierDxf(`${nume}.dxf`, dxf({ antet: [['$INSUNITS', 70, 4]], entitati: lwpolilinie([[x0, y], [x1, y]], false, { strat: nume }) })));
    await page.click('[data-buton="importa"]');
    await expect(page.locator('.dialog')).toHaveCount(0);
  }
  await expect(randuri(page)).toHaveCount(3);
  await randuri(page).nth(0).click();
  await expect(page.locator('[data-editare="lipire"]')).toBeAttached();
  const la = await ecran(page, await vedere(page));
  for (const [x, y] of [[110, 10], [110, 30]] as const) {
    const p = la(x, y);
    await page.keyboard.down('Shift');
    await page.mouse.click(p.x, p.y);
    await page.keyboard.up('Shift');
  }
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(3);
  await page.locator('[data-editare="conversie"]').click();
  await page.locator('[data-conversie="anvelopa-normala"]').check();
  await page.locator('[data-conversie="anvelopa"]').click();
  // Rezultatul, în zona mesajelor (felia 28.1↑p): refuzul fără „Anulează”, reușita cu el.
  await rezultat(page, 'Pe normală, perpendiculara pe ghidul de jos trebuie să întâlnească peste tot ghidul de sus, fără să sară de pe o bucată a lui pe alta: lungește ghidul de sus sau alege „Pe lungimea ghidurilor”.', 'refuz');
  await page.locator('[data-conversie="anvelopa-lungime"]').check();
  await page.locator('[data-conversie="anvelopa"]').click();
  await rezultat(page, 'Forme deformate: 1; curbe: 0, linii: 4; abaterea cea mai mare: 0 mm.', 'actiune');
});

test('Anvelopa pe un text (felia 10.6↑b): textul rămâne text, panoul Text spune anvelopa; „Scoate din anvelopă” îl pune drept', async ({ page }) => {
  type Nod = { tip: string; matrice: { e: number; f: number }; text?: { anvelopa?: { ghidare: string; jos: Array<{ p: { x: number; y: number } }> } }; copii?: Nod[]; forma?: { varfuri?: Array<{ p: { x: number; y: number } }> } };
  type Doc = { piese: Array<{ id: string; radacina: Nod }>; foi: Array<{ instante: Array<{ piesa: string; x: number; y: number }> }> };
  // Ghidurile: două linii, la y = 10 și y = 40.
  await importa(page, lwpolilinie([[10, 10], [210, 10]], false, { strat: 'JOS' }));
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(fisierDxf('SUS.dxf', dxf({ antet: [['$INSUNITS', 70, 4]], entitati: lwpolilinie([[10, 40], [210, 40]], false, { strat: 'SUS' }) })));
  await page.click('[data-buton="importa"]');
  await expect(page.locator('.dialog')).toHaveCount(0);
  // Textul „HI” de 10 mm, din (160, 20) (panoul Text stă în colțul din stânga-sus al pânzei).
  await page.locator('[data-unealta="text"]').click();
  await page.locator('[data-text="continut"]').fill('HI');
  await page.locator('[data-text="inaltime"]').fill('10');
  const la = await ecran(page, await vedere(page));
  const a = la(160, 20);
  await page.mouse.click(a.x, a.y);
  await page.click('[data-text="adauga"]');
  await expect(randuri(page)).toHaveCount(3);
  // Textul din listă, apoi ghidurile cu Shift + clic pe pânză.
  await page.locator('[data-unealta="selectie"]').click();
  await randuri(page).nth(2).click();
  for (const y of [10, 40]) {
    const p = la(60, y);
    await page.keyboard.down('Shift');
    await page.mouse.click(p.x, p.y);
    await page.keyboard.up('Shift');
  }
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="true"]')).toHaveCount(3);
  await page.locator('[data-editare="conversie"]').click();
  await page.locator('[data-conversie="anvelopa"]').click();
  await rezultat(page, /^Forme deformate:/, 'actiune');
  // În documentul salvat, textul are anvelopa: ghidul de jos e linia de la y = 10, în sistemul textului (mutată cu instanța).
  const text = async (rev: number): Promise<{ readonly anvelopa: unknown; readonly varf: { x: number; y: number }; readonly inst: { x: number; y: number }; readonly minY: number }> => {
    const d = JSON.parse(await documentSalvat(page, rev)) as Doc;
    const p = d.piese.find((x) => x.radacina.text);
    const inst = d.foi[0]?.instante.find((i) => i.piesa === p?.id);
    // Un vârf al literelor departe de ghiduri (la mijlocul dintre ele, y = 25: un clic pe ghid ar pune textul pe curbă) și de
    // panoul Text (în stânga pânzei): cel mai aproape de (190, 25). Pe foaie, cu matricele grupurilor și ale elementelor (doar
    // mutări: textul nu e întors).
    const ix = inst?.x ?? 0, iy = inst?.y ?? 0;
    const toate = (p?.radacina.copii ?? []).flatMap((g) => (g.copii ?? []).flatMap((e) => (e.forma?.varfuri ?? [])
      .map((q) => ({ x: ix + g.matrice.e + e.matrice.e + q.p.x, y: iy + g.matrice.f + e.matrice.f + q.p.y }))));
    const dist = (q: { x: number; y: number }): number => Math.hypot(q.x - 190, q.y - 25);
    const varf = toate.reduce((m, q) => (dist(q) < dist(m) ? q : m), toate[0] ?? { x: 0, y: 0 });
    return { anvelopa: p?.radacina.text?.anvelopa ?? null, varf, inst: { x: ix, y: iy }, minY: Math.min(...toate.map((q) => q.y)) };
  };
  const dupa = await text(4);
  const { x, y } = dupa.inst;
  expect(dupa.anvelopa).toMatchObject({ ghidare: 'lungime', jos: [{ p: { x: 10 - x, y: 10 - y } }, { p: { x: 210 - x, y: 10 - y } }] });
  // Unealta Text, pe text: panoul îl editează și spune anvelopa; „Scoate din anvelopă” și Aplică îl pun drept.
  await page.keyboard.press('Escape');
  await page.locator('[data-unealta="text"]').click();
  const pe = la(dupa.varf.x, dupa.varf.y);
  await page.mouse.click(pe.x, pe.y);
  await expect(page.locator('[data-text="continut"]')).toHaveValue('HI');
  await expect(page.getByTestId('text-anvelopa')).toContainText('Textul stă într-o anvelopă');
  // Aplică fără nicio schimbare: textul se reașază prin anvelopă, deci literele coboară tot până la ghidul de jos (y = 10).
  expect(dupa.minY).toBeCloseTo(10, 2);
  await page.click('[data-text="aplica"]');
  const reasezat = await text(5);
  expect(reasezat.anvelopa).not.toBeNull();
  expect(reasezat.minY).toBeCloseTo(10, 2);
  await page.locator('[data-text="fara-anvelopa"]').check();
  await page.click('[data-text="aplica"]');
  // Scos din anvelopă: drept, din ancoră, deci literele încep pe linia de bază (y = 20).
  await expect.poll(async () => (await text(6)).anvelopa).toBeNull();
  expect((await text(6)).minY).toBeCloseTo(20, 0);
});
