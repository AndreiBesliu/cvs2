/**
 * Felia 2.8a: carcasa interfeței (prototipul B, „pânza întâi”, cu arborele proiectului și coordonatele din A), așezată
 * după aranjament (`src/ui/aranjament.ts`). Paleta de comenzi, tema ținută minte, panourile strânse, garda barei
 * selecției, arborele și cursorul din bara de jos. Fiecare test are browserul lui, deci baza lui.
 */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { ecran, vedere, adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO' });

const LOGO = 'test/placi/placa-02/logo-80mm.svg';
/** Pixeli CSS pe mm la zoomul de 100 % (mărimea reală pe un ecran de 96 dpi). */
const PX_PE_MM = 96 / 25.4;

const randuri = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

async function centru(l: Locator): Promise<{ x: number; y: number }> {
  const b = await l.boundingBox();
  if (!b) throw new Error('elementul n-are cutie');
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** Culoarea pânzei în centrul foii (150, 100 mm), ca `#rrggbb`, citită din pixelii ei. */
async function pixelFoaie(page: Page): Promise<string> {
  const v = await vedere(page);
  return page.evaluate(([px, py]) => {
    const el = document.querySelector('[data-testid="panza"]') as HTMLCanvasElement;
    const c = document.createElement('canvas');
    c.width = el.width;
    c.height = el.height;
    const g = c.getContext('2d');
    if (!g) return '';
    g.drawImage(el, 0, 0);
    const [r, gr, b] = g.getImageData(Math.round(px), Math.round(py), 1, 1).data;
    return `#${[r, gr, b].map((x) => (x ?? 0).toString(16).padStart(2, '0')).join('')}`;
  }, [(v.tx + 150 * v.scara) * v.dpr, (v.ty - 100 * v.scara) * v.dpr] as const);
}

/** Culoarea foii din tema de acum (tokenul pe care îl citește și workerul). */
const tokenFoaie = (page: Page): Promise<string> =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--panza-foaie').trim().toLowerCase());

/** Două culori `#rrggbb` la cel mult 2 unități pe canal (rotunjirea la citirea pixelilor). */
function aproape(a: string, b: string): boolean {
  const c = (s: string): number[] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [c(a), c(b)];
  return a.length === 7 && b.length === 7 && x.every((v, i) => Math.abs(v - (y[i] ?? -99)) <= 2);
}

test('paleta de comenzi (Ctrl+K): se deschide, filtrează fără diacritice, rulează o acțiune, Esc o închide, focusul se întoarce', async ({ page }) => {
  await page.goto('/');
  // Focusul îl întoarce `focusInapoi`, pus de modulul editării (felia 28.1↑v-5): întâi modulul.
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  // Focusul pe un buton al barei de sus (Importă SVG; „Adaugă” e doar în paletă din ADR 0052): paleta i-l întoarce.
  const dreptunghi = page.locator('[data-actiune="import.svg"]');
  await dreptunghi.focus();
  await page.keyboard.press('Control+k');
  const paleta = page.getByRole('dialog', { name: 'Paleta de comenzi' });
  await expect(paleta).toBeVisible();
  const camp = paleta.getByRole('combobox');
  await expect(camp).toBeFocused();
  // Fără nimic selectat, „sterge” găsește „Șterge selecția”, inactivă și cu motivul ei: Enter n-o rulează.
  await camp.fill('sterge');
  const optiuni = paleta.getByRole('option');
  await expect(optiuni).toHaveCount(1);
  await expect(optiuni).toContainText('Șterge selecția');
  await expect(optiuni).toContainText('Selectează întâi ceva.');
  await expect(optiuni).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Enter');
  await expect(paleta).toBeVisible();
  // „adauga cerc”: Adaugă cerc (fără unealta Cerc, pe care „cerc” o găsește din 28.2↑-2), aleasă, rulată cu Enter prin
  // registru. Paleta se închide, iar focusul se întoarce pe buton.
  await camp.fill('adauga cerc');
  await expect(optiuni).toHaveCount(1);
  await expect(optiuni).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(paleta).toHaveCount(0);
  await expect(randuri(page)).toHaveText(['cerc R15,00 cu centrul la X 70,00, Y 50,00']);
  await expect(dreptunghi).toBeFocused();
  // Escape o închide fără să ruleze nimic; focusul se întoarce tot pe buton.
  await page.keyboard.press('Control+k');
  await expect(paleta).toBeVisible();
  await camp.fill('dreptunghi');
  // Din 28.2↑-2, „dreptunghi” găsește și unealta Dreptunghi, alături de acțiunea documentului.
  await expect(optiuni).toHaveCount(2);
  await expect(page.locator('[id="paleta-unealta.dreptunghi"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(paleta).toHaveCount(0);
  await expect(dreptunghi).toBeFocused();
  await expect(randuri(page)).toHaveCount(1);
  // „Caută o comandă” (sus în dreapta) o deschide și el; deschisă cu mausul, după Escape focusul e pe pagină (28.1↑v-5).
  const cauta = page.locator('[data-actiune="vedere.paleta"]');
  await cauta.click();
  await expect(paleta).toBeVisible();
  await expect(camp).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(paleta).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test.describe('tema', () => {
  test.use({ colorScheme: 'light' });

  test('aleasă din bară, rămâne după reîncărcare, iar pânza se redesenează cu culorile ei', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    const tema = page.locator('[data-actiune="vedere.tema"]');
    await expect(html).toHaveAttribute('data-tema', 'auto');
    await expect(tema).toHaveAccessibleName('Tema: după sistem');
    const luminoasa = await tokenFoaie(page);
    await expect.poll(async () => aproape(await pixelFoaie(page), luminoasa)).toBe(true);
    // După sistem → luminoasă → întunecată.
    await tema.click();
    await expect(html).toHaveAttribute('data-tema', 'luminoasa');
    await tema.click();
    await expect(html).toHaveAttribute('data-tema', 'intunecata');
    await expect(tema).toHaveAccessibleName('Tema: întunecată');
    const intunecata = await tokenFoaie(page);
    expect(aproape(intunecata, luminoasa)).toBe(false);
    await expect.poll(async () => aproape(await pixelFoaie(page), intunecata)).toBe(true);
    // După reîncărcare: aceeași temă, pe pagină și pe pânză (fără să clipească întâi în cealaltă: e pusă înainte de randare).
    await page.reload();
    await expect(html).toHaveAttribute('data-tema', 'intunecata');
    await expect(tema).toHaveAccessibleName('Tema: întunecată');
    await expect.poll(async () => aproape(await pixelFoaie(page), intunecata)).toBe(true);
    // Înapoi la „după sistem”: sistemul e luminos, deci și pânza.
    await tema.click();
    await expect(html).toHaveAttribute('data-tema', 'auto');
    await expect.poll(async () => aproape(await pixelFoaie(page), luminoasa)).toBe(true);
  });
});

test('panourile se strâng și se deschid din colțul lor; foaia se potrivește în locul eliberat; bara selecției deschide proprietățile', async ({ page }) => {
  // Cu meniul global deasupra barei de desen (ADR 0132), la 1280 × 720 foaia e limitată de înălțime: o zonă mai lată n-o mai
  // mărește. La 900 px înălțime decide lățimea, cum cere proba.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await adauga(page, 'cerc');
  const lista = page.locator('[data-actiune="vedere.lista"]');
  const prop = page.locator('[data-actiune="vedere.proprietati"]');
  const arbore = page.getByTestId('lista-vectori');
  const titluProp = page.getByRole('heading', { name: 'Proprietăți', exact: true });
  // La 1280 px, amândouă pornesc deschise.
  await expect(lista).toHaveAttribute('aria-expanded', 'true');
  await expect(prop).toHaveAttribute('aria-expanded', 'true');
  await expect(arbore).toBeVisible();
  await expect(titluProp).toBeVisible();
  const inainte = await vedere(page);

  await lista.click();
  await prop.click();
  await expect(lista).toHaveAttribute('aria-expanded', 'false');
  await expect(prop).toHaveAttribute('aria-expanded', 'false');
  await expect(arbore).toHaveCount(0);
  await expect(titluProp).toHaveCount(0);
  // „Arată toată foaia”: zona liberă dintre panouri e acum mai largă, deci foaia iese mai mare.
  await page.locator('[data-actiune="vedere.potriveste"]').click();
  await expect.poll(async () => (await vedere(page)).scara).toBeGreaterThan(inainte.scara * 1.05);

  // Deschise la loc, cu ce aveau.
  await lista.click();
  await expect(lista).toHaveAttribute('aria-expanded', 'true');
  await expect(randuri(page)).toHaveText(['cerc R15,00 cu centrul la X 70,00, Y 50,00']);
  // Cercul e ales: bara selecției arată, neapăsat, că proprietățile sunt strânse, și le deschide.
  const dinSelectie = page.locator('[data-context="vedere.proprietati"]');
  await expect(dinSelectie).toHaveAttribute('aria-pressed', 'false');
  await dinSelectie.click();
  await expect(titluProp).toBeVisible();
  await expect(dinSelectie).toHaveAttribute('aria-pressed', 'true');
  await expect(prop).toHaveAttribute('aria-expanded', 'true');
  // Și din paletă (tot registrul): „panoul listei” îl strânge din nou.
  await page.keyboard.press('Control+k');
  // Câmpul paletei, după numele lui: panoul de proprietăți are și el o listă (rolul de tăiere, ADR 0112).
  await page.getByRole('combobox', { name: 'Scrie ca să filtrezi comenzile' }).fill('panoul listei');
  await page.keyboard.press('Enter');
  await expect(lista).toHaveAttribute('aria-expanded', 'false');
  await expect(arbore).toHaveCount(0);
});

test('garda barei selecției: al doilea clic al unui dublu-clic pe „Importă” nu apasă „Șterge”, apărut chiar sub cursor', async ({ page }) => {
  await page.goto('/');
  const importa = page.locator('[data-buton="importa"]');
  const sterge = page.locator('[data-context="document.sterge-selectia"]');
  const fisier = page.locator('[data-camp="fisier-svg"]');
  const contine = async (q: { x: number; y: number }): Promise<boolean> => {
    const b = await sterge.boundingBox();
    return b !== null && q.x > b.x + 2 && q.x < b.x + b.width - 2 && q.y > b.y + 2 && q.y < b.y + b.height - 2;
  };

  // Unde stă „Importă” în dialog; un import obișnuit arată unde apare bara selecției (piesa importată e aleasă).
  await fisier.setInputFiles(LOGO);
  await expect(page.getByTestId('import-marime')).toBeVisible();
  const q = await centru(importa);
  await importa.click();
  await expect(randuri(page)).toHaveCount(1);
  await expect(sterge).toBeVisible();
  // Vederea se mută (cu butonul din mijloc, din mijlocul zonei libere) până când „Șterge” stă exact sub „Importă”.
  const z = await centru(page.locator('.zona-libera'));
  for (let i = 0; i < 4 && !(await contine(q)); i++) {
    const p = await centru(sterge);
    await page.mouse.move(z.x, z.y);
    await page.mouse.down({ button: 'middle' });
    await page.mouse.move(z.x + (q.x - p.x) / 2, z.y + (q.y - p.y) / 2, { steps: 3 });
    await page.mouse.move(z.x + q.x - p.x, z.y + q.y - p.y, { steps: 3 });
    await page.mouse.up({ button: 'middle' });
    await vedere(page);
  }
  // Precondiția probei: fără ea, testul n-ar dovedi nimic.
  expect(await contine(q)).toBe(true);

  // Importul se anulează, apoi același fișier, cu un dublu-clic pe „Importă”: piesa apare în același loc, aleasă, cu
  // bara ei sub cursor. Al doilea clic trece prin bară (încă ascunsă de gardă) la pânză: piesa rămâne.
  await page.keyboard.press('Control+z');
  await expect(randuri(page)).toHaveCount(0);
  await fisier.setInputFiles(LOGO);
  await expect(page.getByTestId('import-marime')).toBeVisible();
  const q2 = await centru(importa);
  expect(Math.abs(q2.x - q.x)).toBeLessThan(1);
  expect(Math.abs(q2.y - q.y)).toBeLessThan(1);
  await page.mouse.dblclick(q.x, q.y);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(randuri(page)).toHaveCount(1);
  await page.waitForTimeout(500);
  await expect(randuri(page)).toHaveCount(1);

  // Martorul: după gardă, un clic în același loc chiar apasă „Șterge” (butonul era acolo).
  await randuri(page).first().click();
  await expect(sterge).toBeVisible();
  expect(await contine(q)).toBe(true);
  await page.mouse.click(q.x, q.y);
  await expect(randuri(page)).toHaveCount(0);
});

test('arborele proiectului: foaia, piesa importată și operațiile ei, deschise de selecție, de săgeată și de la tastatură', async ({ page }) => {
  await page.goto('/');
  const arbore = page.getByTestId('lista-vectori');
  // Foaia (ADR 0210 §1): numele; dedesubt, mărimea și câte piese are.
  await expect(arbore.locator('[data-nod="foaie"] .foaie-nume')).toHaveText('Foaia 1');
  await expect(arbore.locator('[data-nod="foaie"] .foaie-detalii')).toHaveText('300 × 200 × 18 mm · 0 piese');
  await expect(arbore).toContainText('Nimic pe foaie încă.');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles(LOGO);
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const rand = arbore.locator('li');
  await expect(rand).toHaveCount(1);
  const instanta = rand.locator('button[data-instanta]');
  const comuta = rand.locator('button[data-comuta]');
  await expect(instanta).toHaveText('logo-80mm');
  await expect(instanta).toHaveAttribute('aria-pressed', 'true');
  // Piesa importată e aleasă, deci rândul ei e deschis: piesa (trei contururi) și cele două operații din imbricare.
  await expect(comuta).toHaveAttribute('aria-expanded', 'true');
  await expect(rand.locator('[data-nod="piesa"]')).toHaveText('Piesa: 3 forme');
  await expect(rand.locator('[data-nod="operatie"]')).toHaveText([
    'Profil exterior pe 1 contur: 3 mm în treceri de 3 mm, T1 Ø6',
    'Profil interior pe 2 contururi: 3 mm în treceri de 3 mm, T1 Ø6',
  ]);

  // Săgeata îl închide; pe rând, săgeata dreapta îl deschide și stânga îl închide.
  await comuta.click();
  await expect(comuta).toHaveAttribute('aria-expanded', 'false');
  await expect(rand.locator('[data-nod]')).toHaveCount(0);
  await instanta.focus();
  await page.keyboard.press('ArrowRight');
  await expect(comuta).toHaveAttribute('aria-expanded', 'true');
  await expect(rand.locator('[data-nod="operatie"]')).toHaveCount(2);
  await page.keyboard.press('ArrowLeft');
  await expect(comuta).toHaveAttribute('aria-expanded', 'false');

  // Selecția de pe pânză se vede în arbore: un clic pe foaie, departe de logo, o golește.
  const la = await ecran(page, await vedere(page));
  const gol = la(250, 150);
  await page.mouse.click(gol.x, gol.y);
  await expect(page.getByTestId('selectie')).toContainText('Nimic selectat');
  await expect(instanta).toHaveAttribute('aria-pressed', 'false');
  // Alegerea din arbore selectează; Ctrl+D face o copie, aleasă, al cărei rând se deschide singur. Rândul închis de mână
  // rămâne închis.
  await instanta.click();
  await expect(page.getByTestId('selectie')).toHaveText('Selectat: logo-80mm');
  await page.keyboard.press('Control+d');
  await expect(rand).toHaveCount(2);
  await expect(rand.nth(1).locator('button[data-instanta]')).toHaveAttribute('aria-pressed', 'true');
  await expect(rand.nth(1).locator('[data-nod="operatie"]')).toHaveCount(2);
  await expect(rand.nth(0).locator('[data-nod]')).toHaveCount(0);
  // Săgețile sus / jos trec de la un rând la altul.
  await rand.nth(1).locator('button[data-instanta]').focus();
  await page.keyboard.press('ArrowUp');
  await expect(instanta.first()).toBeFocused();

  // Ctrl+Z de două ori: copia, apoi importul. Arborele rămâne cu foaia.
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  await expect(arbore).toContainText('Nimic pe foaie încă.');
  await expect(arbore.locator('[data-nod="foaie"]')).toBeVisible();
});

test('bara de jos arată cursorul pe foaie, în mm, și zoomul; fără maus pe pânză, cursorul e „—”', async ({ page }) => {
  await page.goto('/');
  const cursor = page.getByTestId('cursor');
  const zoom = page.getByTestId('zoom');
  await expect(cursor).toHaveText('X —, Y — mm');
  let v = await vedere(page);
  await expect(zoom).toHaveText(`Zoom ${Math.round((v.scara / PX_PE_MM) * 100)} %`);
  const la = await ecran(page, v);
  const citeste = async (): Promise<readonly [number, number] | null> => {
    // În română, virgula zecimală (ca numele elementelor, felia 3.Av; 28.2↑-22).
    const m = /^X (-?\d+,\d\d), Y (-?\d+,\d\d) mm$/.exec((await cursor.textContent()) ?? '');
    return m ? [Number(m[1]!.replace(',', '.')), Number(m[2]!.replace(',', '.'))] : null;
  };
  // Un pixel CSS e 1 / scara mm: cursorul spune punctul de sub maus cu cel mult atât, plus rotunjirea la 0,01.
  const toleranta = 1 / v.scara + 0.01;
  for (const [x, y] of [[100, 50], [250, 150], [0, 0]] as const) {
    const p = la(x, y);
    await page.mouse.move(p.x, p.y);
    await expect.poll(async () => {
      const c = await citeste();
      return c !== null && Math.abs(c[0] - x) <= toleranta && Math.abs(c[1] - y) <= toleranta;
    }, { message: `cursorul la (${x}, ${y}) mm` }).toBe(true);
  }
  // Peste bara de sus (o insulă deasupra pânzei), mausul nu mai e pe pânză.
  await page.getByRole('heading', { level: 1 }).hover();
  await expect(cursor).toHaveText('X —, Y — mm');
  // Un zoom cerut cu mausul în afara pânzei nu aduce cursorul înapoi (28.2↑-27): rămâne „—”.
  await page.locator('.pe-panza [data-actiune="vedere.mareste"]').focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await vedere(page)).scara).toBeGreaterThan(v.scara);
  v = await vedere(page);
  // `vedere()` întoarce după ce pânza a desenat vederea nouă, deci după efectul care ar scrie cursorul; citit fără reîncercări,
  // apoi din nou după încă un cadru și 300 ms, „—” trebuie să fi rămas (recenzia lui 28.2↑-27).
  expect(await cursor.textContent()).toBe('X —, Y — mm');
  await page.evaluate(() => new Promise<void>((ok) => { requestAnimationFrame(() => { setTimeout(ok, 300); }); }));
  expect(await cursor.textContent()).toBe('X —, Y — mm');
  // Zoomul urmează rotița, în procente din mărimea reală.
  const c = (await ecran(page, v))(150, 100);
  await page.mouse.move(c.x, c.y);
  await page.mouse.wheel(0, -400);
  await expect.poll(async () => (await vedere(page)).scara).toBeGreaterThan(v.scara);
  v = await vedere(page);
  await expect(zoom).toHaveText(`Zoom ${Math.round((v.scara / PX_PE_MM) * 100)} %`);
  // Cursorul în română, cu mausul pe loc la (150, 100) mm: virgula zecimală.
  await expect(cursor).toHaveText(/^X -?\d+,\d\d, Y -?\d+,\d\d mm$/);
  // Și chiar punctul de sub maus, socotit din vederea nouă (recenzia lui 28.2↑-26): mausul stă la `c`, pe ecran.
  const box = await page.getByTestId('panza').boundingBox();
  let m = c;
  const subMaus = (w: { scara: number; tx: number; ty: number }): readonly [number, number] =>
    [(m.x - box!.x - w.tx) / w.scara, (w.ty - (m.y - box!.y)) / w.scara];
  const aproape = async (asteptat: readonly [number, number], tol: number): Promise<boolean> => {
    const k = await citeste();
    return k !== null && Math.abs(k[0] - asteptat[0]) <= tol && Math.abs(k[1] - asteptat[1]) <= tol;
  };
  // Rotița e zoom în jurul cursorului, deci punctul de sub maus rămâne același: verificarea aceasta trecea și înainte de 28.2↑-27.
  await expect.poll(() => aproape(subMaus(v), 1 / v.scara + 0.01), { message: 'cursorul după rotiță' }).toBe(true);
  // Zoomul cerut (Mărește, din tastatură) e în jurul mijlocului zonei libere: cu mausul nemișcat pe pânză, punctul de sub el
  // se schimbă, iar cursorul trebuie să-l urmeze (28.2↑-27). Mausul, la o parte din mijloc.
  m = { x: c.x - 120, y: c.y - 80 };
  await page.mouse.move(m.x, m.y);
  await expect.poll(() => aproape(subMaus(v), 1 / v.scara + 0.01)).toBe(true);
  const inainte = subMaus(v);
  const mareste = page.locator('.pe-panza [data-actiune="vedere.mareste"]');
  await mareste.focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await vedere(page)).scara).toBeGreaterThan(v.scara);
  v = await vedere(page);
  const dupa = subMaus(v);
  expect(Math.hypot(dupa[0] - inainte[0], dupa[1] - inainte[1])).toBeGreaterThan(5 / v.scara);
  await expect.poll(() => aproape(dupa, 1 / v.scara + 0.01), { message: 'cursorul după Mărește, cu mausul pe loc' }).toBe(true);
  const inRomana = (await cursor.textContent()) ?? '';
  // În engleză, din tastatură, fără să miști mausul (recenzia lui 28.2↑-22). Aici `App` se re-randează la limba nouă, deci
  // proba nu deosebește `useLimba()` de `limba()` citit la randare; prinde o limbă luată din altă parte, cu întârziere
  // (ca `lang`, scris după randare: otrava C03). ADR 0254, „Implementarea (28.2↑-26)”.
  const en = page.getByRole('button', { name: 'EN', exact: true });
  await en.focus();
  await page.keyboard.press('Enter');
  await expect(zoom).toHaveText(`Zoom ${Math.round((v.scara / PX_PE_MM) * 100)} %`);
  await expect(cursor).toHaveAttribute('title', 'The cursor on the sheet, in mm from its lower left corner');
  // Același punct, aceleași cifre ca în română, cu punctul zecimal (28.2↑-22).
  await expect(cursor).toHaveText(inRomana.replace(/(\d),(\d)/g, '$1.$2'));
});
