/**
 * Șenila în atelierul Easy 3Draw (ADR 0280, felia 3.To), pe pagina de sine stătătoare a planificatorului (din aceleași surse
 * ca pachetul):
 * - tipul nou, în fila Roți: „Zală de șenilă”, ca LEGO 57518, 38,4 × 17,2; găurile de știft, la alegere;
 * - montajul pe două pinioane (al editorului): 10 și 10, cu axele la 8 știfturi, cer 21 de zale; celălalt pinion și distanța
 *   schimbă doar textul, nu piesa; prea aproape, pinioanele s-ar atinge;
 * - pinionul: „Ca LEGO 42529 (14)”, gaura rotundă, STL-ul închis cu raza vârfurilor (R + 1);
 * - „Fă șenila”: zalele și cele două pinioane, în listă.
 */
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { paginiPlanificator } from '../../scripts/construieste-trenulet.ts';
import { intraIn3D, threeDinPachet } from './ajutor-atelier.ts';

async function atelierSenila(page: Page): Promise<void> {
  await threeDinPachet(page);
  await page.setContent(paginiPlanificator().preview);
  await intraIn3D(page);
  await page.locator('#at-tipuri [data-fila="roti"]').click();
  await page.locator('#at-galerie [data-piesa="senila"]').click();
  await expect(page.locator('#at-nume-piesa')).toHaveText('Zală de șenilă');
}
async function seteaza(page: Page, sel: string, v: string): Promise<void> {
  await page.locator(sel).fill(v);
  await page.locator(sel).blur();
}

/** Muchiile fără pereche ale unui STL binar și cea mai mare rază față de mijlocul cutiei (pe x, y). */
function citesteStl(stl: Buffer): { triunghiuri: number; rele: number; raza: number } {
  const n = stl.readUInt32LE(80), m = new Map<string, number>(), pts: number[][] = [];
  const v = (o: number) => [0, 1, 2].map((k) => stl.readFloatLE(o + 4 * k));
  for (let i = 0; i < n; i++) {
    const o = 84 + 50 * i + 12, p = [v(o), v(o + 12), v(o + 24)];
    pts.push(...p);
    const s = p.map((q) => q.map((x) => x.toFixed(3)).join(','));
    for (let k = 0; k < 3; k++) { const e = s[k] + '>' + s[(k + 1) % 3]; m.set(e, (m.get(e) ?? 0) + 1); }
  }
  let rele = 0;
  for (const [e, c] of m) { const [a, b] = e.split('>'); if (c !== 1 || m.get(b + '>' + a) !== 1) rele++; }
  // cu bucle, nu cu Math.min(...): sute de mii de puncte nu încap în stivă
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p[0]!); x1 = Math.max(x1, p[0]!); y0 = Math.min(y0, p[1]!); y1 = Math.max(y1, p[1]!); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let raza = 0;
  for (const p of pts) raza = Math.max(raza, Math.hypot(p[0]! - cx, p[1]! - cy));
  return { triunghiuri: n, rele, raza };
}

test('zala de șenilă, ca LEGO 57518: 38,4 × 17,2; montajul pe două pinioane de 10, cu axele la 8 știfturi: 21 de zale', async ({ page }) => {
  await atelierSenila(page);
  await expect(page.locator('#at-cote')).toContainText('38,4 × 17,2 × 8,4');
  const montaj = page.locator('#at-sn-montaj');
  // pe hârtie: pe fiecare pinion de 10 stau 5 zale, deci 2 · 64 + 120 = 248 mm; 21 de zale, 4 mm de joc, întinsă la 66
  await expect(montaj).toHaveText('Pe pinioanele de 10 și 10, cu axele la 64 mm (8 știfturi), șenila are 21 de zale (252 mm) și rămân 4 mm de joc; întinsă, axele ar sta la 66 mm.');
  // celălalt pinion și distanța sunt ale editorului: montajul se schimbă, piesa nu
  await seteaza(page, '#at-sn-pereche', '14');
  await seteaza(page, '#at-sn-distanta', '10');
  await expect(montaj).toHaveText('Pe pinioanele de 10 și 14, cu axele la 80 mm (10 știfturi), șenila are 26 de zale (312 mm) și rămân 7,3 mm de joc; întinsă, axele ar sta la 83,65 mm.');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Zală de șenilă');
  // prea aproape, pinioanele s-ar atinge
  await seteaza(page, '#at-sn-distanta', '5');
  await expect(montaj).toHaveText('Pinioanele de 10 și 14 s-ar atinge cu axele la 40 mm: depărtează-le.');
  // fără găurile de știft
  await page.locator('#at-sn-gauri [data-v="nu"]').click();
  await expect(page.locator('#at-nume-piesa')).toHaveText('Zală de șenilă, fără găuri');
  await expect(page.locator('#at-avert')).toBeHidden();
});

test('pinionul de șenilă „Ca LEGO 42529 (14)”, cu gaură rotundă: STL-ul închis, cu raza vârfurilor', async ({ page }) => {
  await atelierSenila(page);
  await page.locator('#at-sn-piesa [data-v="pinion"]').click();
  await expect(page.locator('#at-nume-piesa')).toHaveText('Pinion de șenilă 10');
  await page.locator('#at-sn-repede [data-v="14"]').click();
  await page.locator('#at-sn-gaura [data-v="r"]').click();
  await expect(page.locator('#at-nume-piesa')).toHaveText('Pinion de șenilă 14, gaură rotundă');
  await expect(page.locator('#at-sn-montaj')).toContainText('Pe pinioanele de 14 și 10');
  const descarcare = page.waitForEvent('download');
  await page.locator('#at-stl').click();
  const { triunghiuri, rele, raza } = citesteStl(readFileSync(await (await descarcare).path()));
  expect(triunghiuri).toBeGreaterThan(1_000);
  expect(rele).toBe(0);
  // vârfurile: R + 1, cu R = 6 / sin(π / 14) = 26,96 (42529: 28,28 în afara scobiturilor)
  expect(raza).toBeCloseTo(6 / Math.sin(Math.PI / 14) + 1, 1);
});

test('„Se prinde cu” la pinion (ADR 0345): gaura de ax și cele 10 scobituri; în scobituri, bara (bolțul unei zale e o bară)', async ({ page }) => {
  await atelierSenila(page);
  await page.locator('#at-sn-piesa [data-v="pinion"]').click();
  await expect(page.locator('#at-nume-piesa')).toHaveText('Pinion de șenilă 10');
  await expect(page.locator('#at-prinde-are')).toHaveText('1 gaură de ax · 10 scobituri');
  await page.locator('#at-prinde summary').click();
  const rand = page.locator('#at-prinde-lista [data-rand="scobitura"]');
  await expect(rand.locator('.at-prinde-unde')).toHaveText('În scobituri');
  await expect(rand.locator('[data-prinde="bara"]')).toHaveText('Bară');
  await rand.locator('[data-prinde="bara"]').click();
  await expect(page.locator('#at-nume-piesa')).toContainText('Bară');
});

test('„Fă șenila”: zalele câte cere montajul și cele două pinioane, în listă, cu zala din editor ca aceeași piesă', async ({ page }) => {
  await atelierSenila(page);
  // zala din editor (montajul schimbat întâi: e doar al editorului), apoi „Fă șenila”: același rând de zale, 1 + 21
  await seteaza(page, '#at-sn-distanta', '9');
  await page.locator('#at-sn-gauri [data-v="da"]').click();
  await page.locator('#at-adauga').click();
  await seteaza(page, '#at-sn-distanta', '8');
  await page.locator('#at-sn-fa').click();
  await expect(page.locator('#at-lista tr td:first-child')).toHaveText(['Zală de șenilă', 'Pinion de șenilă 10']);
  await expect(page.locator('#at-lista tr[data-id] .pas-n')).toHaveText(['22', '2']);
});

/**
 * Lanțul tipărit dintr-o bucată (ADR 0286, felia 3.Co): piesa „Lanțul”, cu zalele și jocul încheieturilor; un lanț mai lung
 * decât încape pe pat o spune; „Fă șenila” în lanț pune bucățile cât încap pe pat (patul implicit, 180 × 180 cu marginea 5).
 */
test('lanțul: 10 zale cu jocul 0,4 au 38,4 × 121,6; STL-ul închis; mai multe zale decât încap pe pat, spus în editor', async ({ page }) => {
  await atelierSenila(page);
  await page.locator('#at-sn-piesa [data-v="lant"]').click();
  await expect(page.locator('#at-nume-piesa')).toHaveText('Lanț de șenilă, 10 zale, jocul 0,4 mm');
  // pe hârtie: 9 · 11,6 + 17,2 = 121,6
  await expect(page.locator('#at-cote')).toContainText('38,4 × 121,6');
  const descarcare = page.waitForEvent('download');
  await page.locator('#at-stl').click();
  const { triunghiuri, rele } = citesteStl(readFileSync(await (await descarcare).path()));
  expect(triunghiuri).toBeGreaterThan(10_000);
  expect(rele).toBe(0);
  // 20 de zale: 19 · 11,6 + 17,2 = 237,6 mm; pe latura de 170 încap 14
  await seteaza(page, '#at-sn-zale', '20');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Lanț de șenilă, 20 de zale, jocul 0,4 mm');
  await expect(page.locator('#at-avert')).toContainText('Lanțul are 20 de zale (237,6 mm) și nu încape pe patul de 180 × 180 mm: pe el încap cel mult 14 zale.');
  // 12 zale: 11 · 11,6 + 17,2 = 144,8; cu jocul 0,6, 11 · 11,4 + 17,2 = 142,6 (piesa se reface)
  await seteaza(page, '#at-sn-zale', '12');
  await expect(page.locator('#at-cote')).toContainText('38,4 × 144,8');
  await seteaza(page, '#at-sn-joc', '0.6');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Lanț de șenilă, 12 zale, jocul 0,6 mm');
  await expect(page.locator('#at-cote')).toContainText('38,4 × 142,6');
  await expect(page.locator('#at-avert')).toBeHidden();
  await page.locator('#at-sn-gauri [data-v="nu"]').click();
  await expect(page.locator('#at-nume-piesa')).toHaveText('Lanț de șenilă, 12 zale, jocul 0,6 mm, fără găuri');
});

test('„Fă șenila” în lanț: bucățile cât încap pe pat, cât mai egale, și cele două pinioane', async ({ page }) => {
  await atelierSenila(page);
  // implicit, zalele una câte una (ca până acum)
  await expect(page.locator('#at-sn-zalele [aria-pressed="true"]')).toHaveAttribute('data-v', 'una');
  // 10 cu 10 la 8 știfturi: 21 de zale; pe pat încap cel mult 14, deci 11 + 10
  await page.locator('#at-sn-zalele [data-v="lant"]').click();
  await expect(page.locator('#at-sn-montaj')).toContainText('În lanț, pe pat încap cel mult 14 zale: 2 bucăți (11 + 10).');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Zală de șenilă');
  await page.locator('#at-sn-fa').click();
  await expect(page.locator('#at-lista tr td:first-child')).toHaveText(['Lanț de șenilă, 11 zale, jocul 0,4 mm', 'Lanț de șenilă, 10 zale, jocul 0,4 mm', 'Pinion de șenilă 10']);
  await expect(page.locator('#at-lista tr[data-id] .pas-n')).toHaveText(['1', '1', '2']);
  // axele la 6 știfturi: 2 · 48 + 120 = 216, 18 zale, deci 9 + 9
  await seteaza(page, '#at-sn-distanta', '6');
  await expect(page.locator('#at-sn-montaj')).toContainText('2 bucăți (9 + 9)');
  // pinioanele de 6 la 4 știfturi: 2 · 32 + 72 = 136, 12 zale, dintr-o bucată
  await seteaza(page, '#at-sn-dinti', '6');
  await seteaza(page, '#at-sn-pereche', '6');
  await seteaza(page, '#at-sn-distanta', '4');
  await expect(page.locator('#at-sn-montaj')).toContainText('Lanțul încape pe pat dintr-o bucată.');
});

/**
 * Placa de întindere (ADR 0287, felia 3.Cp): o grindă groasă scurtă cu două găuri de știft pe grilă și gaura axului mutată
 * cât lipsește grilei ca șenila să stea întinsă (pe hârtie: 10 cu 10 la 8 știfturi, întinsă la 66 mm, deci gaura axului la
 * 18 mm de prima gaură a plăcii, 25,2 mm lungă), plus strângerea; „Fă șenila” cu plăcile pune și două plăci.
 */
test('placa de întindere: 10 cu 10 la 8 știfturi, gaura axului la 18 mm (25,2 × 7,2 × 7,8); strângerea și distanța o refac', async ({ page }) => {
  await atelierSenila(page);
  await page.locator('#at-sn-piesa [data-v="intindere"]').click();
  await expect(page.locator('#at-nume-piesa')).toHaveText('Placă de întindere pentru șenilă, 10 + 10 la 8 știfturi');
  await expect(page.locator('#at-cote')).toContainText('25,2 × 7,2 × 7,8');
  await expect(page.locator('#at-sn-montaj')).toContainText('Cu placa de întindere, prinsă în găurile grinzii de la 6 și 7 știfturi de axul primului pinion, axul celui de-al doilea stă la 66 mm: gaura lui e la 18 mm de prima gaură a plăcii (pe grilă ar fi la 16).');
  const descarcare = page.waitForEvent('download');
  await page.locator('#at-stl').click();
  const { triunghiuri, rele } = citesteStl(readFileSync(await (await descarcare).path()));
  expect(triunghiuri).toBeGreaterThan(200);
  expect(rele).toBe(0);
  // strânsă cu 0,5: gaura la 18,5, placa de 25,7
  await seteaza(page, '#at-sn-strangere', '0.5');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Placă de întindere pentru șenilă, 10 + 10 la 8 știfturi, strânsă cu 0,5 mm');
  await expect(page.locator('#at-cote')).toContainText('25,7 × 7,2 × 7,8');
  await expect(page.locator('#at-sn-montaj')).toContainText('axul celui de-al doilea stă la 66,5 mm (strânsă cu 0,5 mm): gaura lui e la 18,5 mm');
  // la 9 știfturi, 22 de zale fără joc: placa nu mută axul decât cu strângerea (gaura la 16,5, placa de 23,7)
  await seteaza(page, '#at-sn-distanta', '9');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Placă de întindere pentru șenilă, 10 + 10 la 9 știfturi, strânsă cu 0,5 mm');
  await expect(page.locator('#at-cote')).toContainText('23,7 × 7,2 × 7,8');
  await seteaza(page, '#at-sn-strangere', '-0.3');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Placă de întindere pentru șenilă, 10 + 10 la 9 știfturi, lăsată cu 0,3 mm');
  await seteaza(page, '#at-sn-strangere', '0');
  await expect(page.locator('#at-sn-montaj')).toContainText('Cu placa de întindere, șenila stă întinsă chiar pe grilă: axul celui de-al doilea pinion rămâne la 72 mm, iar gaura lui, la 16 mm de prima gaură a plăcii.');
  // celălalt pinion o reface și el
  await seteaza(page, '#at-sn-pereche', '14');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Placă de întindere pentru șenilă, 10 + 14 la 9 știfturi');
  await expect(page.locator('#at-avert')).toBeHidden();
});

test('„Fă șenila” cu plăcile de întindere: zalele, pinioanele și două plăci, cu placa din editor ca aceeași piesă', async ({ page }) => {
  await atelierSenila(page);
  // implicit, fără plăci (ca până acum)
  await expect(page.locator('#at-sn-intinderea [aria-pressed="true"]')).toHaveAttribute('data-v', 'fara');
  await page.locator('#at-sn-piesa [data-v="intindere"]').click();
  await page.locator('#at-adauga').click();
  await page.locator('#at-sn-piesa [data-v="zala"]').click();
  await expect(page.locator('#at-sn-montaj')).not.toContainText('placa de întindere');
  await page.locator('#at-sn-intinderea [data-v="cu"]').click();
  await expect(page.locator('#at-sn-montaj')).toContainText('axul celui de-al doilea stă la 66 mm');
  await expect(page.locator('#at-nume-piesa')).toHaveText('Zală de șenilă');
  await page.locator('#at-sn-fa').click();
  await expect(page.locator('#at-lista tr td:first-child')).toHaveText(['Placă de întindere pentru șenilă, 10 + 10 la 8 știfturi', 'Zală de șenilă', 'Pinion de șenilă 10']);
  await expect(page.locator('#at-lista tr[data-id] .pas-n')).toHaveText(['3', '21', '2']);
});
