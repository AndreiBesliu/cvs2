import { test, expect, type Page } from '@playwright/test';
import { adauga, ecran, vedere } from './ajutor-panza.ts';

/**
 * Raza, diametrul și unghiul (ADR 0330 §4, felia 10.4↑b), în browser. Cercul de probă: „Adaugă cerc” (raza 15, centrul în
 * (70, 50)); dreptunghiul: „Adaugă dreptunghi” (100 × 60 din (20, 20)). Rază și Diametru pe cerc, legate (cercul mărit, cifra
 * nouă); Automată pe cerc (diametrul) și pe un colț rotunjit (raza); refuzul pe o latură; unghiul din trei vârfuri și din două
 * laturi, cu sectorul ales de cursor; la Automată, două laturi paralele dau distanța dintre ele; prefixele și unghiurile din
 * Setări.
 */
test.use({ locale: 'ro-RO' });

type P = { readonly x: number; readonly y: number };
const strat = (page: Page) => page.getByTestId('strat-cote');
const cote = (page: Page) => page.locator('[data-testid="strat-cote"] g[data-cota]');
const sfat = (page: Page) => page.getByTestId('cote-sfat');

async function peEcran(page: Page, p: P): Promise<P> {
  return (await ecran(page, await vedere(page)))(p.x, p.y);
}
async function clic(page: Page, p: P): Promise<void> {
  const s = await peEcran(page, p);
  await page.mouse.move(s.x, s.y, { steps: 2 });
  await page.mouse.click(s.x, s.y);
}
const pePolar = (c: P, r: number, grade: number): P => ({ x: c.x + r * Math.cos((grade * Math.PI) / 180), y: c.y + r * Math.sin((grade * Math.PI) / 180) });
const C = { x: 70, y: 50 };

async function alegeCote(page: Page, fel: string): Promise<void> {
  await page.locator('[data-unealta="cote"]').click();
  await expect(strat(page)).toHaveAttribute('data-fel', /.+/);
  await page.getByTestId(`cote-fel-${fel}`).click();
  await expect(strat(page)).toHaveAttribute('data-fel', fel);
}

test('Rază pe cerc: un clic oriunde pe el, cifra afară, pe punctul numit cel mai apropiat; legată, urmează raza nouă', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await alegeCote(page, 'raza');
  await expect(sfat(page)).toContainText('Alege un cerc sau un arc');
  // Esc renunță la cercul ales.
  await clic(page, pePolar(C, 15, 30));
  await expect(strat(page)).toHaveAttribute('data-cerc', '');
  await page.keyboard.press('Escape');
  await expect(strat(page)).not.toHaveAttribute('data-cerc', '');
  await clic(page, pePolar(C, 15, 30));
  await expect(strat(page)).toHaveAttribute('data-cerc', '');
  await expect(sfat(page)).toContainText('Du cifra unde vrei');
  // Cursorul la 60°, afară: punctul de pe cerc e cadranul de sus (90°), cel mai apropiat ca unghi.
  await clic(page, pePolar(C, 28, 60));
  await expect(cote(page)).toHaveCount(1);
  const c = cote(page).first();
  await expect(c).toHaveAttribute('data-fel', 'raza');
  await expect(c).toHaveAttribute('data-text', 'R15');
  await expect(c).toHaveAttribute('data-stare', 'legata');
  await expect(strat(page)).not.toHaveAttribute('data-cerc', '');
  // Linia razei e verticală (prin cadranul de sus), nu spre alt punct al cercului.
  const l = c.locator('line.cota-linie').first();
  expect(Math.abs(Number(await l.getAttribute('x1')) - Number(await l.getAttribute('x2')))).toBeLessThan(0.5);

  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, pePolar(C, 15, 200));
  const raza = page.locator('[data-camp="forma-raza"]');
  await raza.fill('20');
  await raza.press('Enter');
  await expect(c).toHaveAttribute('data-text', 'R20');
  await expect(c).toHaveAttribute('data-stare', 'legata');
});

test('Diametru pe cerc și Automată pe cerc (diametrul) și pe un colț rotunjit (raza); pe o latură, refuzat cu motivul', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await alegeCote(page, 'diametru');
  await clic(page, pePolar(C, 15, 150));
  await clic(page, pePolar(C, 6, 150));
  await expect(cote(page).first()).toHaveAttribute('data-fel', 'diametru');
  await expect(cote(page).first()).toHaveAttribute('data-text', 'Ø30');

  await page.getByTestId('cote-fel-automata').click();
  await clic(page, pePolar(C, 15, 330));
  await expect(strat(page)).toHaveAttribute('data-fix', 'diametru');
  await clic(page, pePolar(C, 30, 330));
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-fel', 'diametru');

  // Dreptunghiul cu colțurile rotunjite (20): un colț e un arc, deci Automată dă raza; pe o latură, Diametru refuză.
  await adauga(page, 'dreptunghi');
  const colt = page.locator('[data-camp="forma-raza-colt"]');
  await colt.fill('20');
  await colt.press('Enter');
  await page.locator('[data-unealta="cote"]').click();
  await page.getByTestId('cote-fel-automata').click();
  await clic(page, pePolar({ x: 40, y: 40 }, 20, 205));
  await expect(strat(page)).toHaveAttribute('data-fix', 'raza');
  await clic(page, pePolar({ x: 40, y: 40 }, 30, 225));
  await expect(cote(page)).toHaveCount(3);
  await expect(cote(page).nth(2)).toHaveAttribute('data-text', 'R20');

  await page.getByTestId('cote-fel-diametru').click();
  await clic(page, { x: 120, y: 50 });
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toContainText('Raza și diametrul se pun pe un cerc sau pe un arc');
  await expect(page.getByTestId('mesaj-unealta')).toHaveAttribute('data-fel', 'refuz');
  await expect(page.getByTestId('cote-sfat')).not.toContainText('Raza și diametrul se pun pe un cerc sau pe un arc');
  await expect(strat(page)).not.toHaveAttribute('data-cerc', '');
  await expect(cote(page)).toHaveCount(3);
});

test('Unghi din trei vârfuri: vârful, apoi câte un punct pe fiecare latură, apoi arcul în sectorul cursorului; grade-minute-secunde din Setări', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await alegeCote(page, 'unghi');
  await expect(sfat(page)).toContainText('Alege o latură, sau vârful unghiului');
  await clic(page, { x: 20.5, y: 20.5 });
  await expect(sfat(page)).toContainText('Alege un punct pe prima latură');
  await clic(page, { x: 119.5, y: 20.5 });
  await expect(sfat(page)).toContainText('pe a doua latură');
  await clic(page, { x: 119.5, y: 79.5 });
  await expect(sfat(page)).toContainText('Du arcul');
  // Între laturi (spre (120, 20) și spre (120, 80)): atan(60 / 100) = 30,9637…°.
  await clic(page, { x: 60, y: 28 });
  const c = cote(page).first();
  await expect(c).toHaveAttribute('data-fel', 'unghi');
  await expect(c).toHaveAttribute('data-text', '30,96°');
  await expect(c.locator('path.cota-arc')).toHaveCount(1);
  // Arcul desenat trece prin sector: mijlocul căii SVG e mijlocul arcului (la 15,48°, pe raza cursorului).
  const R0 = Math.hypot(40, 8);
  // În coordonatele stratului (ale vederii pânzei: x = tx + X · scara, y = ty − Y · scara).
  const mijloc = await c.locator('path.cota-arc').evaluate((el) => {
    const p = el as SVGPathElement, q = p.getPointAtLength(p.getTotalLength() / 2);
    return { x: q.x, y: q.y };
  });
  const v = await vedere(page), m = pePolar({ x: 20, y: 20 }, R0, (Math.atan2(60, 100) * 90) / Math.PI);
  const asteptat = { x: v.tx + m.x * v.scara, y: v.ty - m.y * v.scara };
  expect(Math.hypot(mijloc.x - asteptat.x, mijloc.y - asteptat.y)).toBeLessThan(2);
  // Aleasă (clic pe arc, la raza cursorului de la punere): panoul spune raza arcului, iar o rază nouă nu schimbă unghiul.
  const R = Math.hypot(40, 8);
  await clic(page, pePolar({ x: 20, y: 20 }, R, 15));
  const panou = page.getByTestId('panou-cota');
  await expect(panou).toContainText('Raza arcului');
  await expect(page.getByTestId('cota-valoare')).toContainText('30,96');
  const raza = page.locator('[data-camp="cota-distanta"]');
  await raza.fill('25');
  await raza.press('Enter');
  await expect(c).toHaveAttribute('data-text', '30,96°');
  // Săgeata în sus duce arcul cu 1 mm mai departe: alegerea îl găsește la raza 26.
  await raza.blur();
  await clic(page, pePolar({ x: 20, y: 20 }, 25, 15));
  await expect(panou).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await expect(raza).toHaveValue('26');
  // Tras de arc în sectorul de lângă prelungirea laturii de jos: unghiul suplementar, 180 − 30,96 = 149,04.
  const s0 = await peEcran(page, pePolar({ x: 20, y: 20 }, 26, 15));
  const s1 = await peEcran(page, { x: 5, y: 25 });
  await page.mouse.move(s0.x, s0.y);
  await page.mouse.down();
  await page.mouse.move(s1.x, s1.y, { steps: 6 });
  await page.mouse.up();
  await expect(c).toHaveAttribute('data-text', '149,04°');

  // Setări › Raza, diametrul, unghiul: grade, minute, secunde (149,0362…° = 149°2′10,48″).
  await page.locator('[data-unealta="selectie"]').focus();
  await page.keyboard.press('Control+,');
  const dialog = page.getByTestId('dialog-setari');
  await expect(dialog).toBeVisible();
  await dialog.locator('[data-setare="raza.unghiuri"]').selectOption('gms');
  await expect(c).toHaveAttribute('data-text', '149°2′10,48″');
  await dialog.locator('[data-setare="raza.zecimaleUnghi"]').selectOption('0');
  await expect(c).toHaveAttribute('data-text', '149°2′10″');
});

test('Unghi din două laturi, cu sectorul din cursor; la Automată, o latură apoi alta: unghiul, iar la laturi paralele distanța dintre ele', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await alegeCote(page, 'unghi');
  // Latura de sus, apoi cea de jos: paralele, deci fără unghi (refuzat, cu motivul); Esc renunță.
  await clic(page, { x: 50, y: 80 });
  await clic(page, { x: 50, y: 20 });
  await expect(page.getByTestId('mesaj-unealta').getByTestId('mesaj-text')).toContainText('Laturile sunt paralele');
  await expect(page.getByTestId('mesaj-unealta')).toHaveAttribute('data-fel', 'refuz');
  await expect(page.getByTestId('cote-sfat')).not.toContainText('Laturile sunt paralele');
  await page.keyboard.press('Escape');
  await expect(sfat(page)).toContainText('Alege o latură, sau vârful unghiului');
  // Latura de jos, apoi cea din dreapta (departe de vârfuri și de mijloace, care încep un punct): unghiul dintre ele, 90, în
  // sectorul de lângă colț. Un al doilea clic pe aceeași latură nu face nimic.
  await clic(page, { x: 60, y: 20 });
  await expect(sfat(page)).toContainText('Alege a doua latură');
  await clic(page, { x: 60, y: 20 });
  await expect(sfat(page)).toContainText('Alege a doua latură');
  await clic(page, { x: 120, y: 40 });
  await expect(sfat(page)).toContainText('Du arcul');
  await clic(page, { x: 112, y: 28 });
  await expect(cote(page).first()).toHaveAttribute('data-text', '90°');
  await expect(cote(page).first()).toHaveAttribute('data-stare', 'legata');

  // Automată: latura de sus, apoi cea de jos (paralele): distanța verticală dintre ele, 60, legată.
  await page.getByTestId('cote-fel-automata').click();
  await clic(page, { x: 50, y: 80 });
  await expect(sfat(page)).toContainText('sau alege a doua latură');
  await clic(page, { x: 50, y: 20 });
  await expect(strat(page)).toHaveAttribute('data-fix', 'verticala');
  await clic(page, { x: 5, y: 50 });
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-fel', 'verticala');
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', '60');
  await expect(cote(page).nth(1)).toHaveAttribute('data-stare', 'legata');

  // Automată: latura din stânga, apoi cea de jos: unghiul (90).
  await clic(page, { x: 20, y: 40 });
  await clic(page, { x: 60, y: 20 });
  await expect(strat(page)).toHaveAttribute('data-fix', 'unghi');
  await clic(page, { x: 30, y: 30 });
  await expect(cote(page)).toHaveCount(3);
  await expect(cote(page).nth(2)).toHaveAttribute('data-fel', 'unghi');
  await expect(cote(page).nth(2)).toHaveAttribute('data-text', '90°');
});

test('Setări: prefixele razei și diametrului, linia razei, inch în fracții; cota de probă le arată', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await alegeCote(page, 'raza');
  await clic(page, pePolar(C, 15, 30));
  await clic(page, pePolar(C, 28, 60));
  const c = cote(page).first();
  await expect(c).toHaveAttribute('data-text', 'R15');
  await page.locator('[data-unealta="selectie"]').focus();
  await page.keyboard.press('Control+,');
  const dialog = page.getByTestId('dialog-setari');
  const proba = dialog.getByTestId('setari-proba');
  await expect(proba.locator('[data-text]')).toHaveCount(4);
  await expect(proba.locator('[data-fel="raza"]')).toHaveAttribute('data-text', 'R14');
  await expect(proba.locator('[data-fel="unghi"]')).toHaveAttribute('data-text', '25°');
  // Arcul unghiului de probă, în sectorul lui: vârful în (10, −30), laturile la 0° și 25°, raza 40; mijlocul arcului, la 12,5°
  // (în viewBox-ul probei, Y e întors).
  const m = await proba.locator('[data-fel="unghi"] path').first().evaluate((el) => {
    const p = el as SVGPathElement, q = p.getPointAtLength(p.getTotalLength() / 2);
    return { x: q.x, y: q.y };
  });
  const u = (12.5 * Math.PI) / 180;
  expect(Math.hypot(m.x - (10 + 40 * Math.cos(u)), m.y + (-30 + 40 * Math.sin(u)))).toBeLessThan(0.5);
  const prefix = dialog.locator('[data-setare="raza.prefixR"]');
  await prefix.fill('r=');
  await expect(c).toHaveAttribute('data-text', 'r=15');
  await expect(proba.locator('[data-fel="raza"]')).toHaveAttribute('data-text', 'r=14');
  await prefix.fill('');
  await expect(c).toHaveAttribute('data-text', '15');
  await dialog.locator('[data-setare="raza.linia"]').selectOption('centru');
  await expect(dialog.locator('[data-setari-implicit="raza"]')).toBeEnabled();
  await dialog.locator('[data-setari-implicit="raza"]').click();
  await expect(c).toHaveAttribute('data-text', 'R15');
  // Inch în fracții, la 1/16: 15 mm = 0,5906 in → 9/16; zecimalele și rotunjirea nu se mai arată.
  await dialog.locator('[data-setare="cifre.unitate"]').selectOption('fractii');
  await expect(dialog.locator('[data-setare="cifre.zecimale"]')).toHaveCount(0);
  await expect(dialog.locator('[data-setare="cifre.rotunjire"]')).toHaveCount(0);
  await expect(c).toHaveAttribute('data-text', 'R9/16');
  await dialog.locator('[data-setare="cifre.fractie"]').selectOption('64');
  await expect(c).toHaveAttribute('data-text', 'R19/32');
  await expect(proba.locator('[data-fel="orizontala"]')).toHaveAttribute('data-text', '4 3/4');
});

/**
 * Cererea owner-ului din 05.12.2026 (felia 10.4↑n): „am trasat o raza, dar, daca rotesc cercul ea nu se pastreaza”. La
 * Automată, centrul cercului și cadranul lui dădeau o cotă orizontală, care la rotirea cercului cu 30° arăta r · cos 30°.
 * Acum dau raza: legată, urmează cercul rotit și rămâne R15. Orizontala aleasă anume rămâne orizontală (12,99 la 30°).
 */
test('Automată din centrul cercului la cadranul lui: raza, care rămâne R15 după rotirea cercului cu 30° și cu 90°', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await alegeCote(page, 'automata');
  await clic(page, C);
  await clic(page, { x: C.x + 15, y: C.y });
  await expect(strat(page)).toHaveAttribute('data-fix', 'raza');
  await expect(sfat(page)).toContainText('Du cifra unde vrei');
  await clic(page, { x: C.x + 25, y: C.y + 4 });
  await expect(cote(page)).toHaveCount(1);
  const raza = cote(page).first();
  await expect(raza).toHaveAttribute('data-fel', 'raza');
  await expect(raza).toHaveAttribute('data-text', 'R15');
  // În ordinea cealaltă (cadranul de sus, apoi centrul): tot raza, cu săgeata pe cerc, nu în centru.
  await clic(page, { x: C.x, y: C.y + 15 });
  await clic(page, C);
  await expect(strat(page)).toHaveAttribute('data-fix', 'raza');
  await clic(page, { x: C.x + 4, y: C.y + 25 });
  await expect(cote(page)).toHaveCount(2);
  const sus = cote(page).nth(1);
  await expect(sus).toHaveAttribute('data-fel', 'raza');
  const varf = (await sus.locator('polygon.cota-capat').first().getAttribute('points'))?.split(' ')[0]?.split(',').map(Number) ?? [];
  const peCerc = await peEcran(page, { x: C.x, y: C.y + 15 });
  expect(Math.hypot((varf[0] ?? 0) - peCerc.x, (varf[1] ?? 0) - peCerc.y)).toBeLessThan(1);
  await page.keyboard.press('Control+z');
  await expect(cote(page)).toHaveCount(1);

  // Martorul: orizontala aleasă anume, între aceleași puncte.
  await page.getByTestId('cote-fel-orizontala').click();
  await clic(page, C);
  await clic(page, { x: C.x + 15, y: C.y });
  await clic(page, { x: C.x + 7, y: C.y - 8 });
  await expect(cote(page)).toHaveCount(2);
  const oriz = cote(page).nth(1);
  await expect(oriz).toHaveAttribute('data-fel', 'orizontala');
  await expect(oriz).toHaveAttribute('data-text', '15');

  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, pePolar(C, 15, 200));
  const rotire = page.locator('[data-camp="rotire"]');
  for (const [grade, orizontala] of [['30', '12,99'], ['90', '0']] as const) {
    await rotire.fill(grade);
    await rotire.press('Enter');
    await expect(rotire).toHaveValue(grade);
    await expect(raza).toHaveAttribute('data-text', 'R15');
    await expect(raza).toHaveAttribute('data-stare', 'legata');
    await expect(oriz).toHaveAttribute('data-text', orizontala);
  }
});

/**
 * Recenzia independentă a feliei 10.4↑n: un capăt lipit pe contur (Ctrl) e liber, nu legat. Din el, Automată nu face raza:
 * o rază cu capătul liber ar arăta altă valoare după mutarea cercului, fără nicio marcă. Rămâne felul de până acum (după
 * locul liniei), cinstit liber. Martorul: centrul și cadranul, legate, tot raza, care urmează și mutarea.
 */
test('Automată: centrul și un punct liber de pe cerc (Ctrl, pe contur) nu fac raza; centrul și cadranul, legate, da, și la mutare', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await alegeCote(page, 'automata');
  await clic(page, C);
  const pe = await peEcran(page, pePolar(C, 15, 200));
  await page.mouse.move(pe.x, pe.y, { steps: 2 });
  await page.keyboard.down('Control');
  await page.mouse.click(pe.x, pe.y);
  await page.keyboard.up('Control');
  await expect(strat(page)).toHaveAttribute('data-puse', '2');
  await expect(strat(page)).not.toHaveAttribute('data-fix', 'raza');
  await page.keyboard.press('Escape');

  await clic(page, C);
  await clic(page, { x: C.x + 15, y: C.y });
  await expect(strat(page)).toHaveAttribute('data-fix', 'raza');
  await clic(page, { x: C.x + 25, y: C.y + 4 });
  const raza = cote(page).first();
  await expect(raza).toHaveAttribute('data-text', 'R15');
  // Cercul mutat cu 10 mm la dreapta: raza, legată la amândouă capetele, rămâne R15.
  await page.locator('[data-unealta="selectie"]').click();
  await clic(page, pePolar(C, 15, 200));
  const x = page.locator('[data-camp="pozitie-x"]');
  const x0 = Number((await x.inputValue()).replace(',', '.'));
  await x.fill(String(x0 + 10).replace('.', ','));
  await x.press('Enter');
  await expect(raza).toHaveAttribute('data-text', 'R15');
  await expect(raza).toHaveAttribute('data-stare', 'legata');
});

/**
 * Felia 10.4↑n-2 (recenzia lui 10.4↑n): Shift dă cota aliniată oricum, și între centrul cercului și cadranul lui, unde
 * Automată pune altfel raza. Martorul: același al treilea clic, fără Shift, dă raza.
 */
test('Automată: centrul și cadranul, cu Shift la al treilea clic: aliniata 15, nu raza; fără Shift, raza', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'cerc');
  await alegeCote(page, 'automata');
  await clic(page, C);
  await clic(page, { x: C.x + 15, y: C.y });
  await expect(strat(page)).toHaveAttribute('data-fix', 'raza');
  const loc = await peEcran(page, { x: C.x + 7, y: C.y - 8 });
  await page.mouse.move(loc.x, loc.y, { steps: 2 });
  await page.keyboard.down('Shift');
  await page.mouse.click(loc.x, loc.y);
  await page.keyboard.up('Shift');
  await expect(cote(page)).toHaveCount(1);
  const aliniata = cote(page).first();
  await expect(aliniata).toHaveAttribute('data-fel', 'aliniata');
  await expect(aliniata).toHaveAttribute('data-text', '15');

  await clic(page, C);
  await clic(page, { x: C.x + 15, y: C.y });
  await clic(page, { x: C.x + 25, y: C.y + 4 });
  await expect(cote(page)).toHaveCount(2);
  await expect(cote(page).nth(1)).toHaveAttribute('data-fel', 'raza');
  await expect(cote(page).nth(1)).toHaveAttribute('data-text', 'R15');
});
