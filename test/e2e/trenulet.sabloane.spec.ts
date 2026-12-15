/**
 * Construcțiile gata din atelierul Easy 3Draw (ADR 0284, partea E; felia 3.Ci), pe pagina de sine stătătoare a
 * planificatorului (din aceleași surse ca pachetul). În vederea „Modelul”, panoul „Construcții gata”:
 * - felul (șasiul cu patru roți, cutia de angrenaje, brațul de macara, barca cu elice, ventilatorul, podul, macaraua pe
 *   șenile) și câmpurile lui, în margini;
 * - ce iese, pe hârtie: mărimile mecanismului și câte piese are, cu avertismentul motorului când lungește șasiul;
 * - „Fă construcția”: o construcție nouă, cu numele felului (cu numărul următor, dacă e luat), cu piesele prinse între ele;
 *   verificarea din 3.Cg spune că nicio piesă nu plutește, niciuna nu intră în alta și toate se țin între ele.
 * Valorile, pe hârtie: șasiul 8 × 6 cu roțile de Ø30,4 are axele la 8 · (8 − 2) = 48 mm și roțile de pe un ax la
 * 8 · 6 + 26,2 = 74,2 mm; 13 piese (placa, 2 șine, 2 axe, 4 roți, 4 bucșe). Cu Ø56, cel puțin 10 știfturi (axele la 64).
 * Ventilatorul (ADR 0341, felia 3.Cn): Ø40, grinda de 2 · 3 + 1 = 7 găuri, axul de 3; Ø48, grinda de 9; 7 piese (grinda,
 * 2 știfturi, carcasa, axul, bucșa, rotorul), și din editorul ventilatorului, cu „Fă-l în model”.
 */
import { test, expect, type Page } from '@playwright/test';
import { paginiPlanificator } from '../../scripts/construieste-trenulet.ts';
import { intraIn3D, threeDinPachet } from './ajutor-atelier.ts';

const PAGINA = 'http://easy3draw.test/';
const CHEIE = 'atelier.caramizi.v1';
type Tinut = { constructii?: { id: string; nume: string; nr: number; model: { id: string; def: { tip: string }; prins?: { de: string; a: number; b: number } }[] }[]; activa?: string };

async function deschide(page: Page): Promise<void> {
  const { preview } = paginiPlanificator();
  await page.route(PAGINA, (r) => r.fulfill({ body: preview, contentType: 'text/html; charset=utf-8' }));
  await threeDinPachet(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(PAGINA);
  await intraIn3D(page);
  await page.locator('#at-vedere-mod [data-v="model"]').click();
}
const panou = (page: Page) => page.locator('#at-cg');
const text = (page: Page) => page.locator('#at-cg-text');
const optiuni = (page: Page) => page.locator('#at-c-alege option');
const tinut = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as Tinut, CHEIE);
const verificare = (page: Page) => page.locator('#at-m-verificare');
const BINE = 'Verificare: nicio piesă nu plutește și niciuna nu intră în alta. Toate piesele se țin între ele.';
/** Piesele macaralei pe șenile 8 × 6, cu stâlpul de 4 și brațul de 9 (3.Yb), în ordinea în care apar. */
const RANDURI_SENILE: [string, number][] = [['Placă 6×8', 1], ['Cărămidă Technic 1×8', 2], ['Ax 10', 2], ['Pinion de șenilă 10', 4],
  ['Bucșă ½', 5], ['Zală de șenilă', 36], ['Cărămidă 1×2', 3], ['Cărămidă Technic 1×2', 1], ['Știft Technic', 1], ['Grindă 9', 1], ['Ax 3', 1],
  ['Fulie Ø 24 × 3,5', 1]];
/** Rândurile tabelului „Piesele construcției”: numele piesei și câte bucăți are. */
const randuri = (page: Page) => page.locator('#at-c-piese tbody tr').evaluateAll((e) => e.map((tr) => [tr.querySelector('td')!.textContent!.trim(), +tr.querySelector('[data-bucati]')!.textContent!] as [string, number]));

test('panoul e strâns la deschidere; desfăcut, arată șasiul 8 × 6 cu ce iese pe hârtie; „Fă construcția” îl pune, prins și verificat', async ({ page }) => {
  await deschide(page);
  await expect(panou(page)).not.toHaveAttribute('open', '');
  await page.locator('#at-cg > summary').click();
  await expect(page.locator('#at-cg-fel')).toHaveValue('sasiu');
  await expect(page.locator('#at-cg-fel option')).toHaveText(['Șasiu cu patru roți', 'Cutie de angrenaje', 'Braț de macara', 'Barcă cu elice', 'Ventilator', 'Pod cu arce', 'Macara pe șenile']);
  await expect(page.locator('#at-cg-lung')).toHaveValue('8');
  await expect(page.locator('#at-cg-lat')).toHaveValue('6');
  await expect(page.locator('#at-cg-roata option')).toHaveText(['Ø30,4', 'Ø43,2', 'Ø56']);
  await expect(page.locator('#at-cg-roata')).toHaveValue('30.4');
  await expect(text(page)).toHaveText('Între axe: 48 mm; între roțile de pe un ax: 74,2 mm. 13 piese.');
  await expect(page.locator('[data-avert-gata]')).toHaveCount(0);
  await page.locator('#at-cg-fa').click();
  // o construcție nouă, după cea de la început (goală), aleasă, cu numele felului
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Șasiu cu patru roți']);
  await expect(page.locator('#at-c-alege')).toHaveValue((await tinut(page)).activa!);
  await expect(page.locator('#at-toast')).toHaveText('„Șasiu cu patru roți” e în model.');
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
  await expect(verificare(page)).toHaveText(BINE);
  expect(await randuri(page)).toEqual([['Placă 6×8', 1], ['Cărămidă Technic 1×8', 2], ['Ax 11', 2], ['Roată 30,4 × 13,6', 4], ['Bucșă ½', 4]]);
  // piesele sunt completate ca în editor: o roată pusă din editor (cu valorile de la pornire) e aceeași piesă cu cele ale
  // șasiului, deci se adună pe rândul lor
  await page.locator('#at-vedere-mod [data-v="piesa"]').click();
  await page.locator('#at-tipuri [data-fila="roti"]').click();
  await page.locator('#at-galerie [data-piesa="roata"]').click();
  await page.locator('#at-in-model').click();
  await expect(page.locator('#at-m-lista li')).toHaveCount(14);
  expect(await randuri(page)).toEqual([['Placă 6×8', 1], ['Cărămidă Technic 1×8', 2], ['Ax 11', 2], ['Roată 30,4 × 13,6', 5], ['Bucșă ½', 4]]);
  await page.locator('#at-m-scoate').click();
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
  // ținută: prima piesă pe grilă, celelalte prinse de piese ale aceleiași construcții, de dinaintea lor
  const t = await tinut(page), c = t.constructii!.find((x) => x.id === t.activa)!;
  expect(c.nume).toBe('Șasiu cu patru roți');
  expect(c.model[0]!.prins).toBeUndefined();
  c.model.slice(1).forEach((m, k) => expect(c.model.slice(0, k + 1).map((x) => x.id)).toContain(m.prins!.de));
  // panoul rămâne desfăcut după ce editorul se face din nou; a doua oară, numele are numărul următor
  await expect(panou(page)).toHaveAttribute('open', '');
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Șasiu cu patru roți', 'Șasiu cu patru roți 2']);
});

test('câmpurile: un număr în afara marginilor se întoarce în ele; cu roțile de Ø56, șasiul se lungește la 10, cu avertismentul', async ({ page }) => {
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  await page.locator('#at-cg-lat').fill('10');
  await page.locator('#at-cg-lat').press('Enter');
  await expect(text(page)).toHaveText('Între axe: 48 mm; între roțile de pe un ax: 106,2 mm. 13 piese.');
  await page.locator('#at-cg-lung').fill('30');
  await page.locator('#at-cg-lung').press('Enter');
  await expect(page.locator('#at-cg-lung')).toHaveValue('16');
  await expect(text(page)).toHaveText('Între axe: 112 mm; între roțile de pe un ax: 106,2 mm. 13 piese.');
  await page.locator('#at-cg-lung').fill('2');
  await page.locator('#at-cg-lung').press('Enter');
  await expect(page.locator('#at-cg-lung')).toHaveValue('6');
  await page.locator('#at-cg-roata').selectOption('56');
  await expect(text(page)).toHaveText('Între axe: 64 mm; între roțile de pe un ax: 106,2 mm. 13 piese.');
  await expect(page.locator('[data-avert-gata]')).toHaveText(['Cu roțile de Ø56 mm, șasiul are cel puțin 10 știfturi, ca roțile să nu se atingă: l-am lungit.']);
  await page.locator('#at-cg-fa').click();
  await expect(verificare(page)).toHaveText(BINE);
  expect(await randuri(page)).toEqual([['Placă 10×10', 1], ['Cărămidă Technic 1×10', 2], ['Ax 15', 2], ['Roată 56 × 13,6', 4], ['Bucșă ½', 4]]);
});

test('cutia de angrenaje, brațul de macara și barca: ce iese pe hârtie, iar construcția pusă e prinsă și verificată', async ({ page }) => {
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  // cutia 1 : 9: două trepte de 8 / 24; pereții de o cărămidă și una Technic, axele de 6, roțile, bucșele; implicit, cu
  // manivela pe axul de intrare (3.Cy): axul de intrare de 7, încă o bucșă, grinda și știftul de 3 (mânerul)
  await page.locator('#at-cg-fel').selectOption('angrenaje');
  await expect(page.locator('#at-cg-fel')).toBeFocused();
  await expect(page.locator('#at-cg-raport')).toHaveValue('1:3');
  await expect(page.locator('#at-cg-manivela')).toHaveValue('da');
  await expect(page.locator('#at-cg-manivela option')).toHaveText(['Cu manivelă', 'Fără']);
  const MANIVELA_8 = 'Manivela, pe axul de intrare, are brațul de 8 mm.';
  await expect(text(page)).toHaveText(`Axul de ieșire se rotește de 3 ori mai încet decât cel de intrare (o treaptă). ${MANIVELA_8} 16 piese.`);
  await page.locator('#at-cg-raport').selectOption('1:9');
  await expect(text(page)).toHaveText(`Axul de ieșire se rotește de 9 ori mai încet decât cel de intrare (două trepte). ${MANIVELA_8} 21 de piese.`);
  await page.locator('#at-cg-raport').selectOption('1:1');
  await expect(text(page)).toHaveText(`Axul de ieșire se rotește la fel de repede ca cel de intrare, în sens opus. ${MANIVELA_8} 16 piese.`);
  // cu roata de 40, pereții au două cărămizi: axul de intrare stă mai sus, deci încape brațul de 16 (3 găuri)
  await page.locator('#at-cg-raport').selectOption('1:5');
  await expect(text(page)).toHaveText('Axul de ieșire se rotește de 5 ori mai încet decât cel de intrare (o treaptă). Manivela, pe axul de intrare, are brațul de 16 mm. 18 piese.');
  // la 1 : 15, prima treaptă e 8 / 24, deci axul vecin e la 16 mm: brațul rămâne de 8, ca grinda rotită să treacă pe lângă
  // capătul lui (3.Cy-2, recenzia 47943573318)
  await page.locator('#at-cg-raport').selectOption('1:15');
  await expect(text(page)).toHaveText(`Axul de ieșire se rotește de 15 ori mai încet decât cel de intrare (două trepte). ${MANIVELA_8} 23 de piese.`);
  // fără manivelă, cutia de dinainte: 13 piese, fără fraza manivelei
  await page.locator('#at-cg-raport').selectOption('1:3');
  await page.locator('#at-cg-manivela').selectOption('nu');
  await expect(text(page)).toHaveText('Axul de ieșire se rotește de 3 ori mai încet decât cel de intrare (o treaptă). 13 piese.');
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Cutie de angrenaje']);
  await expect(verificare(page)).toHaveText(BINE);
  expect(await randuri(page)).toEqual([['Placă 3×4', 1], ['Cărămidă 1×4', 2], ['Cărămidă Technic 1×4', 2], ['Ax 5', 2], ['Bucșă ½', 4], ['Roată dințată 8', 1], ['Roată dințată 24', 1]]);
  await page.locator('#at-cg-manivela').selectOption('da');
  await page.locator('#at-cg-raport').selectOption('1:9');
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Cutie de angrenaje', 'Cutie de angrenaje 2']);
  await expect(verificare(page)).toHaveText(BINE);
  expect(await randuri(page)).toEqual([['Placă 4×6', 1], ['Cărămidă 1×6', 2], ['Cărămidă Technic 1×6', 2], ['Ax 7', 1], ['Bucșă ½', 7], ['Ax 6', 2], ['Roată dințată 8', 2], ['Roată dințată 24', 2],
    ['Grindă 2 cu găuri de ax', 1], ['Știft Technic 3', 1]]);
  // brațul de macara 4 / 9 / 45°: pivotul la 3,2 + 3 · 9,6 + 5,8 = 37,8; vârful, cu 64 · sin 45° = 45,25 mai sus și în față
  await page.locator('#at-cg-fel').selectOption('macara');
  await expect(text(page)).toHaveText('Pivotul, la 37,8 mm de masă; vârful brațului, la 83,1 mm înălțime și 45,3 mm în față. 10 piese.');
  await page.locator('#at-cg-unghi').fill('0');
  await page.locator('#at-cg-unghi').press('Enter');
  // cu brațul culcat, pe placa de 4 × 4 s-ar răsturna: placa crește sub braț, la 4 × 5 (ADR 0347, 3.Cg-4)
  await expect(text(page)).toHaveText('Pivotul, la 37,8 mm de masă; vârful brațului, la 37,8 mm înălțime și 64 mm în față. Placa e de 4 × 5 știfturi, ca macaraua să nu se răstoarne. 10 piese.');
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Cutie de angrenaje', 'Cutie de angrenaje 2', 'Braț de macara']);
  await expect(verificare(page)).toHaveText(BINE);
  // barca 10 × 6, elicea de 32: axul de 3; corpul, cabina, blocul, axul, elicea, bucșa
  await page.locator('#at-cg-fel').selectOption('barca');
  await expect(text(page)).toHaveText('Axul elicei are 3 știfturi; elicea stă în spatele pupei. 6 piese.');
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Cutie de angrenaje', 'Cutie de angrenaje 2', 'Braț de macara', 'Barcă cu elice']);
  await expect(verificare(page)).toHaveText(BINE);
  await expect(page.locator('#at-m-lista li')).toHaveCount(6);
  // valorile fiecărui fel rămân cât fereastra e deschisă: înapoi la macara, unghiul e tot 0
  await page.locator('#at-cg-fel').selectOption('macara');
  await expect(page.locator('#at-cg-unghi')).toHaveValue('0');
});

test('podul cu arce (3.Cz): câmpurile, ce iese pe hârtie, marginile; „Fă construcția” îl pune, prins și verificat', async ({ page }) => {
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  await page.locator('#at-cg-fel').selectOption('pod');
  await expect(page.locator('#at-cg-campuri label')).toHaveText([/^Lungimea \(știfturi\)/, /^Lățimea \(știfturi\)/, /^Înălțimea \(cărămizi\)/, /^Bolta/]);
  await expect(page.locator('#at-cg-bolta option')).toHaveText(['Înaltă', 'Joasă']);
  // implicit 8 × 4, două cărămizi, bolta înaltă: între picioare 8 · 6 + 0,2 = 48,2; bolta, min(24,1; 19,2 − 1,6) = 17,6;
  // puntea, la 19,2 + 3,2 = 22,4; patru arce, puntea și două cărămizi de parapet
  await expect(text(page)).toHaveText('Sub boltă: 48,2 mm lățime și 17,6 mm înălțime; puntea, la 22,4 mm de masă. 7 piese.');
  await page.locator('#at-cg-bolta').selectOption('joasa');
  await expect(text(page)).toHaveText('Sub boltă: 48,2 mm lățime și 8,8 mm înălțime; puntea, la 22,4 mm de masă. 7 piese.');
  // o lățime în afara marginilor se întoarce în ele (3–8)
  await page.locator('#at-cg-lat').fill('12');
  await page.locator('#at-cg-lat').press('Enter');
  await expect(page.locator('#at-cg-lat')).toHaveValue('8');
  await expect(text(page)).toHaveText('Sub boltă: 48,2 mm lățime și 8,8 mm înălțime; puntea, la 22,4 mm de masă. 11 piese.');
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Pod cu arce']);
  await expect(verificare(page)).toHaveText(BINE);
  expect(await randuri(page)).toEqual([['Arc 1×8×2, boltă joasă', 8], ['Placă 8×8', 1], ['Cărămidă 1×8', 2]]);
});

test('macaraua pe șenile (ADR 0345, 3.Yb): câmpurile, ce iese pe hârtie, marginile; „Fă construcția” o pune, prinsă și verificată', async ({ page }) => {
  test.setTimeout(60_000); // verificarea a 58 de piese, cu zalele, pe plase: câteva secunde în CI
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  await page.locator('#at-cg-fel').selectOption('senile');
  await expect(page.locator('#at-cg-campuri label')).toHaveText([/^Pinioanele/, /^Lungimea/, /^Lățimea \(știfturi\)/, /^Stâlpul \(cărămizi\)/, /^Brațul \(găuri\)/,
    /^Unghiul brațului \(°\)/, /^Cabina/, /^Rotirea cabinei \(°\)/]);
  await expect(page.locator('#at-cg-dinti')).toHaveValue('10');
  await expect(page.locator('#at-cg-lung option')).toHaveText(['8 știfturi', '11 știfturi', '14 știfturi', '17 știfturi']);
  await expect(page.locator('#at-cg-lung')).toHaveValue('11');
  // implicit 11 × 6: axele la 8 · 9 = 72 mm, 10 + 72 / 6 = 22 de zale pe șenilă; solul, la R + 2,8 · sin 18° + 5,6 · cos 18° =
  // 25,61 sub axe; pivotul, la 25,61 + 3,8 + 3,2 + 9,6 · 3 + 5,8 = 67,2; brațul de 9 la 45°: vârful, cu 64 · cos 45° = 45,3 în
  // spatele pivotului (brațul se întinde spre +x, spre pinionul din spate) și cu 64 · sin 45° = 45,3 mai sus, la 112,5; placa,
  // 2 șine, 2 axe, 4 pinioane, 4 bucșe, 44 de zale și 9 piese ale macaralei
  await expect(text(page)).toHaveText('Șenilele au câte 22 de zale, pe pinioane de 10 dinți, cu axele la 72 mm. Pivotul, la 67,2 mm de sol; vârful brațului, la 112,5 mm înălțime și 45,3 mm în spatele pivotului. 66 de piese.');
  // cel mai scurt șasiu, brațul culcat: 18 zale, axele la 48 mm; vârful, la înălțimea pivotului
  await page.locator('#at-cg-lung').selectOption('8');
  await page.locator('#at-cg-unghi').fill('0');
  await page.locator('#at-cg-unghi').press('Enter');
  await expect(text(page)).toHaveText('Șenilele au câte 18 zale, pe pinioane de 10 dinți, cu axele la 48 mm. Pivotul, la 67,2 mm de sol; vârful brațului, la 67,2 mm înălțime și 64 mm în spatele pivotului. 58 de piese.');
  // o lățime în afara marginilor se întoarce în ele (6–10)
  await page.locator('#at-cg-lat').fill('4');
  await page.locator('#at-cg-lat').press('Enter');
  await expect(page.locator('#at-cg-lat')).toHaveValue('6');
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Macara pe șenile']);
  await expect(verificare(page)).toHaveText(BINE, { timeout: 30_000 });
  expect(await randuri(page)).toEqual(RANDURI_SENILE);
});

test('pinioanele de 14 dinți pe macaraua pe șenile (3.Ye): fără lungimea 8, stâlpul cu cabina rotitoare de cel puțin 4, ce iese pe hârtie; „Fă construcția” o pune, prinsă și verificată', async ({ page }) => {
  test.setTimeout(60_000); // verificarea a 74 de piese, cu zalele, pe plase: câteva secunde în CI
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  await page.locator('#at-cg-fel').selectOption('senile');
  await expect(page.locator('#at-cg-dinti option')).toHaveText(['10 dinți', '14 dinți']);
  // pe 8 știfturi, cu stâlpul de 3 și cabina rotitoare: cu pinioanele de 14, lungimea trece la 11 (la 8, vârfurile
  // pinioanelor s-ar atinge), iar stâlpul la 4 (șenila e cu 7,55 mm mai sus)
  await page.locator('#at-cg-lung').selectOption('8');
  await page.locator('#at-cg-cabina').selectOption('rotitoare');
  await page.locator('#at-cg-inalt').fill('3');
  await page.locator('#at-cg-inalt').press('Enter');
  await expect(page.locator('#at-cg-inalt')).toHaveValue('3');
  await page.locator('#at-cg-dinti').selectOption('14');
  await expect(page.locator('#at-cg-dinti')).toBeFocused();
  await expect(page.locator('#at-cg-lung option')).toHaveText(['11 știfturi', '14 știfturi', '17 știfturi']);
  await expect(page.locator('#at-cg-lung')).toHaveValue('11');
  await expect(page.locator('#at-cg-inalt')).toHaveValue('4');
  await page.locator('#at-cg-inalt').fill('3');
  await page.locator('#at-cg-inalt').press('Enter');
  await expect(page.locator('#at-cg-inalt')).toHaveValue('4');
  // înapoi la cabina fixă: 11 × 6, stâlpul de 4, brațul de 9 la 45°. Pe hârtie, R = 6 / sin(π / 14) = 26,96: solul, la
  // R + 2,8 · sin(π / 14) + 5,6 · cos(π / 14) = 33,05 sub axe; pivotul, la 33,05 + 41,6 = 74,6; vârful, la 74,6 + 45,25 =
  // 119,9; 14 + 72 / 6 = 26 de zale pe șenilă; 66 de piese, ca pe pinioanele de 10, plus 2 × 4 zale
  await page.locator('#at-cg-cabina').selectOption('fixa');
  await expect(text(page)).toHaveText('Șenilele au câte 26 de zale, pe pinioane de 14 dinți, cu axele la 72 mm. Pivotul, la 74,6 mm de sol; vârful brațului, la 119,9 mm înălțime și 45,3 mm în spatele pivotului. 74 de piese.');
  await expect(page.locator('[data-avert-gata]')).toHaveCount(0);
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Macara pe șenile']);
  await expect(verificare(page)).toHaveText(BINE, { timeout: 30_000 });
  expect(await randuri(page)).toEqual([['Placă 6×11', 1], ['Cărămidă Technic 1×11', 2], ['Ax 10', 2], ['Pinion de șenilă 14', 4], ['Bucșă ½', 5], ['Zală de șenilă', 52],
    ['Cărămidă 1×2', 3], ['Cărămidă Technic 1×2', 1], ['Știft Technic', 1], ['Grindă 9', 1], ['Ax 3', 1], ['Fulie Ø 24 × 3,5', 1]]);
  // înapoi la 10 dinți: lungimea 8 se poate alege din nou, iar lungimea aleasă rămâne
  await page.locator('#at-cg-dinti').selectOption('10');
  await expect(page.locator('#at-cg-lung option')).toHaveText(['8 știfturi', '11 știfturi', '14 știfturi', '17 știfturi']);
  await expect(page.locator('#at-cg-lung')).toHaveValue('11');
  await expect(text(page)).toHaveText(/^Șenilele au câte 22 de zale, pe pinioane de 10 dinți, cu axele la 72 mm\./);
});

test('cabina rotitoare (ADR 0346, 3.Yc): „Cabina” pornește „Rotirea cabinei”, stâlpul pe șenile urcă la 3, ce iese pe hârtie; „Fă construcția” o pune, prinsă și verificată', async ({ page }) => {
  test.setTimeout(60_000); // verificarea a 60 de piese, cu zalele, pe plase: câteva secunde în CI
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  // brațul de macara, cu cabina rotitoare la 45°: placa turnantă (două plăci, 6,4 mm) sub stâlp, deci pivotul la
  // 37,8 + 6,4 = 44,2, vârful la 83,05 + 6,4 = 89,5, tot la 45,3 mm de pivot; două piese în plus
  await page.locator('#at-cg-fel').selectOption('macara');
  await expect(page.locator('#at-cg-cabina')).toHaveValue('fixa');
  await expect(page.locator('#at-cg-cabina option')).toHaveText(['Fixă', 'Pe placă turnantă']);
  await expect(page.locator('#at-cg-rotire')).toBeDisabled();
  await page.locator('#at-cg-cabina').selectOption('rotitoare');
  await expect(page.locator('#at-cg-cabina')).toBeFocused();
  await expect(page.locator('#at-cg-rotire')).toBeEnabled();
  await page.locator('#at-cg-rotire').fill('45');
  await page.locator('#at-cg-rotire').press('Enter');
  await expect(text(page)).toHaveText('Pivotul, la 44,2 mm de masă; vârful brațului, la 89,5 mm înălțime și 45,3 mm de pivot. Cabina stă pe o placă turnantă, rotită cu 45°. 12 piese.');
  // o rotire în afara marginilor se întoarce în ele (0–359)
  await page.locator('#at-cg-rotire').fill('400');
  await page.locator('#at-cg-rotire').press('Enter');
  await expect(page.locator('#at-cg-rotire')).toHaveValue('359');
  // pe șenile (8 × 6), un stâlp de 2 urcă la 3 când cabina devine rotitoare și nu mai coboară sub 3
  await page.locator('#at-cg-fel').selectOption('senile');
  await page.locator('#at-cg-lung').selectOption('8');
  await page.locator('#at-cg-inalt').fill('2');
  await page.locator('#at-cg-inalt').press('Enter');
  await expect(page.locator('#at-cg-inalt')).toHaveValue('2');
  await page.locator('#at-cg-cabina').selectOption('rotitoare');
  await expect(page.locator('#at-cg-inalt')).toHaveValue('3');
  await page.locator('#at-cg-inalt').fill('2');
  await page.locator('#at-cg-inalt').press('Enter');
  await expect(page.locator('#at-cg-inalt')).toHaveValue('3');
  // stâlpul de 4, rotirea 90°: pivotul, la 67,2 + 6,4 = 73,6 de sol; vârful, la 112,46 + 6,4 = 118,9; 58 + 2 piese
  await page.locator('#at-cg-inalt').fill('4');
  await page.locator('#at-cg-inalt').press('Enter');
  await page.locator('#at-cg-rotire').fill('90');
  await page.locator('#at-cg-rotire').press('Enter');
  await expect(text(page)).toHaveText('Șenilele au câte 18 zale, pe pinioane de 10 dinți, cu axele la 48 mm. Pivotul, la 73,6 mm de sol; vârful brațului, la 118,9 mm înălțime și 45,3 mm de pivot. Cabina stă pe o placă turnantă, rotită cu 90°. 60 de piese.');
  await expect(page.locator('[data-avert-gata]')).toHaveCount(0);
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Macara pe șenile']);
  await expect(verificare(page)).toHaveText(BINE, { timeout: 30_000 });
  const cuCabina = [...RANDURI_SENILE];
  cuCabina.splice(6, 0, ['Placă turnantă 2×2, baza', 1], ['Placă turnantă 2×2, partea de sus', 1]);
  expect(await randuri(page)).toEqual(cuCabina);
  // înapoi la cabina fixă: rotirea se oprește (își ține valoarea), iar textul e cel fix
  await page.locator('#at-cg-cabina').selectOption('fixa');
  await expect(page.locator('#at-cg-rotire')).toBeDisabled();
  await expect(page.locator('#at-cg-rotire')).toHaveValue('90');
  await expect(text(page)).toHaveText('Șenilele au câte 18 zale, pe pinioane de 10 dinți, cu axele la 48 mm. Pivotul, la 67,2 mm de sol; vârful brațului, la 112,5 mm înălțime și 45,3 mm în spatele pivotului. 58 de piese.');
});

test('ventilatorul (ADR 0341): din panou, Ø40 și grinda de 7; din editor, „Fă-l în model” îl pune cu valorile lui, prins și verificat', async ({ page }) => {
  await deschide(page);
  await page.locator('#at-cg > summary').click();
  await page.locator('#at-cg-fel').selectOption('ventilator');
  await expect(page.locator('#at-cg-diametru')).toHaveValue('40');
  await expect(page.locator('#at-cg-palete')).toHaveValue('7');
  await expect(page.locator('#at-cg-urechi')).toHaveValue('2');
  await expect(text(page)).toHaveText('Grinda are 7 găuri, axul 3 știfturi; rotorul stă pe ax, în mijlocul carcasei. 7 piese.');
  await page.locator('#at-cg-fa').click();
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Ventilator']);
  await expect(page.locator('#at-m-lista li')).toHaveCount(7);
  await expect(verificare(page)).toHaveText(BINE);
  // aceeași piesă pe un rând: știfturile, două; celelalte, câte una
  expect((await randuri(page)).map(([, n]) => n).sort()).toEqual([1, 1, 1, 1, 1, 2]);
  // panoul lăsat pe șasiu: butonul din editor își alege singur felul (otrava A08 din 3.Cn)
  await page.locator('#at-cg-fel').selectOption('sasiu');
  await expect(page.locator('#at-cg-fel')).toHaveValue('sasiu');
  // din editorul ventilatorului: Ø48, cu 4 urechi la carcasă, apoi „Fă-l în model”: o construcție nouă, cu grinda de 9
  await page.locator('#at-vedere-mod [data-v="piesa"]').click();
  await page.locator('#at-tipuri [data-fila="propulsie"]').click();
  await page.locator('#at-galerie [data-piesa="ventilator"]').click();
  await page.locator('#at-ve-repede [data-v="48"]').click();
  await page.locator('#at-ve-piesa [data-v="carcasa"]').click();
  await page.locator('#at-ve-urechi [data-v="4"]').click();
  await page.locator('#at-ve-model').click();
  await expect(page.locator('#at-vedere-mod [data-v="model"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(optiuni(page)).toHaveText(['Construcția 1', 'Ventilator', 'Ventilator 2']);
  await expect(page.locator('#at-toast')).toHaveText('„Ventilator 2” e în model.');
  await expect(page.locator('#at-m-lista li')).toHaveCount(7);
  await expect(verificare(page)).toHaveText(BINE);
  await expect(page.locator('#at-cg-fel')).toHaveValue('ventilator');
  await expect(page.locator('#at-cg-diametru')).toHaveValue('48');
  await expect(page.locator('#at-cg-urechi')).toHaveValue('4');
  await expect(text(page)).toHaveText('Grinda are 9 găuri, axul 3 știfturi; rotorul stă pe ax, în mijlocul carcasei. 7 piese.');
  // ținută: carcasa cu 4 urechi, rotorul de Ø48, prinse de piese ale aceleiași construcții
  const t = await tinut(page), c = t.constructii!.find((x) => x.id === t.activa)!;
  expect(c.nume).toBe('Ventilator 2');
  const def = (piesa: string) => c.model.find((m) => (m.def as { piesa?: string }).piesa === piesa)!.def as Record<string, unknown>;
  expect([def('carcasa').diametru, def('carcasa').urechi, def('rotor').diametru]).toEqual([48, 4, 48]);
});
