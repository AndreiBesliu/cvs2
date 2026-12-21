/**
 * Verificarea din vederea „Modelul” a atelierului Easy 3Draw (ADR 0284, partea D; felia 3.Cg), pe pagina de sine
 * stătătoare a planificatorului (din aceleași surse ca pachetul). Pentru fiecare piesă, modelul spune dacă e prinsă, dacă
 * plutește sau dacă intră în alta:
 * - în listă, un semn pe rândul piesei („plutește”, „intră în alta”); deasupra listei, rezumatul;
 * - la piesa aleasă, de cine e prinsă, în cine intră și de ce plutește;
 * - în vederea 3D, piesa care intră în alta e roșie, iar cea care plutește, galbenă (peste culoarea ei);
 * - e un avertisment, nu un refuz: piesa rămâne unde a fost pusă.
 * Valorile sunt pe hârtie, din cotele pieselor: cărămida 2 × 4 are corpul de 9,6 mm (3 plăci) și știfturile de 1,9; placa
 * 2 × 2 stă pe știfturile ei la z = 3 plăci; o placă mai sus e în aer, o placă mai jos e în pereții cărămizii. Axul intrat
 * până la capăt în gaura grinzii (7,8) își ține roata (3,8) în grindă, la z 4 … 7,8; glisat cu 4 mm, roata e la 0,2 mm
 * deasupra grinzii; glisat cu 32 mm, axul (31,8) a ieșit din gaură.
 */
import { test, expect, type Page } from '@playwright/test';
import { paginiPlanificator } from '../../scripts/construieste-trenulet.ts';
import { citestePng } from '../unit/ajutor-png.ts';
import { intraIn3D, threeDinPachet } from './ajutor-atelier.ts';

const PAGINA = 'http://easy3draw.test/';
const CHEIE = 'atelier.caramizi.v1';
const CARAMIDA = 'Cărămidă 2×4', PLACA = 'Placă 2×2', AX = 'Ax 4', ROATA = 'Roată dințată 24';
const baza = { stifturi: true, fund: 'tuburi', gauri: [], laterale: [], goale: false, mod: 'forma' };
const DEF_CARAMIDA = { tip: 'caramida', celule: [0, 1, 2, 3].flatMap((i) => [[i, 0], [i, 1]]), placi: 3, ...baza };
const DEF_PLACA = { tip: 'caramida', celule: [[0, 0], [1, 0], [0, 1], [1, 1]], placi: 1, ...baza };
/** Piesele probei sunt albe: roșul și galbenul din vedere sunt atunci doar ale avertismentelor. */
const ALB = '#f1f1ee';
const caramida = (id: string, x: number, y: number, z: number) => ({ id, def: DEF_CARAMIDA, x, y, z, rot: 0, culoare: ALB });
const placa = (id: string, x: number, y: number, z: number) => ({ id, def: DEF_PLACA, x, y, z, rot: 0, culoare: ALB });
const BINE = 'Verificare: nicio piesă nu plutește și niciuna nu intră în alta.';

type Tinut = { id: string; x: number; y: number; z: number; rot: number; prins?: { de: string; alunec: number } };
/** O cărămidă liberă, mutată cu (x, y, z) mm față de grilă: pe grilă, la (0, 0, 0), cărămida stă cu colțul la 0,1, 0,1. */
const libera = (id: string, x: number, y: number, z: number) => ({ ...caramida(id, 0, 0, 0), liber: { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0.1 + x, 0.1 + y, z] } });

async function deschide(page: Page, stocat?: unknown): Promise<void> {
  const { preview } = paginiPlanificator();
  await page.route(PAGINA, (r) => r.fulfill({ body: preview, contentType: 'text/html; charset=utf-8' }));
  await threeDinPachet(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (stocat !== undefined) await page.addInitScript(([k, s]) => { localStorage.setItem(k, s); }, [CHEIE, JSON.stringify(stocat)] as const);
  await page.goto(PAGINA);
  await intraIn3D(page);
}
async function piesa(page: Page, fila: string, tip: string): Promise<void> {
  await page.locator('#at-vedere-mod [data-v="piesa"]').click();
  await page.locator(`#at-tipuri [data-fila="${fila}"]`).click();
  await page.locator(`#at-galerie [data-piesa="${tip}"]`).click();
  await expect(page.locator(`#at-galerie [data-piesa="${tip}"]`)).toHaveAttribute('aria-pressed', 'true');
}
const inModel = async (page: Page) => { await page.locator('#at-in-model').click(); await expect(page.locator('#at-vedere-mod [data-v="model"]')).toHaveAttribute('aria-pressed', 'true'); };
const modelul = (page: Page) => page.locator('#at-vedere-mod [data-v="model"]').click();
const lista = (page: Page) => page.locator('#at-m-lista li');
const alege = (page: Page, k: number) => lista(page).nth(k).locator('button').click();
const muta = (page: Page, op: string) => page.locator(`#at-m-mutari [data-m="${op}"]`).click();
/** Semnul fiecărui rând al listei: „”, „pluteste” sau „intra”. */
const semne = (page: Page) => lista(page).evaluateAll((e) => e.map((li) => (li as HTMLElement).dataset['avert'] ?? '(lipsă)'));
/** Rezumatul verificării, de deasupra listei. */
const rezumat = (page: Page) => page.locator('#at-m-verificare');
/** Ce spune verificarea despre piesa aleasă: rândurile ei, în ordine. */
const stare = (page: Page) => page.locator('#at-m-stare [data-stare]');
const feluri = (page: Page) => stare(page).evaluateAll((e) => e.map((p) => (p as HTMLElement).dataset['stare']));
const tinut = (page: Page) => page.evaluate((k) => (JSON.parse(localStorage.getItem(k) ?? '{}') as { model?: Tinut[] }).model ?? [], CHEIE);
/**
 * Câți pixeli ai vederii 3D sunt roșii și câți galbeni. Piesele probei sunt albe (r ≈ g ≈ b, oricum ar cădea lumina), deci:
 * roșul avertismentului dă r mult peste g și b, cu g ≈ b; galbenul, r și g mult peste b. `contur`: câți dintre ei au chiar
 * culoarea avertismentului (conturul din jurul piesei; vălul de peste ea e amestecat cu albul piesei).
 */
async function culori(page: Page): Promise<{ rosu: number; galben: number; contur: number }> {
  const pix = citestePng(await page.locator('#at-vedere canvas').screenshot()).date;
  const aproape = (r: number, g: number, b: number, c: readonly number[]) => Math.abs(r - c[0]!) < 14 && Math.abs(g - c[1]!) < 14 && Math.abs(b - c[2]!) < 14;
  let rosu = 0, galben = 0, contur = 0;
  for (let i = 0; i < pix.length; i += 4) {
    const r = pix[i]!, g = pix[i + 1]!, b = pix[i + 2]!;
    if (r - g > 50 && r - b > 50 && g - b < 25) rosu++;
    else if (r - b > 70 && g - b > 40) galben++;
    if (aproape(r, g, b, [0xe5, 0x48, 0x4d]) || aproape(r, g, b, [0xf5, 0xa5, 0x24])) contur++;
  }
  return { rosu, galben, contur };
}
const CURAT = { rosu: 0, galben: 0, contur: 0 };

test('placa pe cărămidă e prinsă; cu o placă mai sus, plutește; cu o placă mai jos, intră în cărămidă. Piesa rămâne unde e pusă', async ({ page }) => {
  await deschide(page, { model: [caramida('a', 0, 0, 0), placa('b', 1, 0, 3)] });
  await modelul(page);
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${PLACA} 1, 0, 3`]);
  expect(await semne(page)).toEqual(['', '']);
  await expect(rezumat(page)).toHaveText(`${BINE} Toate piesele se țin între ele.`);
  expect(await culori(page)).toEqual(CURAT);
  // fără nicio piesă aleasă, nu e nimic de spus despre una
  await expect(page.locator('#at-m-stare')).toHaveCount(0);
  // pagina spune ce face verificarea
  await expect(page.locator('#at-editor')).toContainText('Modelul verifică piesele: îți spune care plutește (nu stă pe masă sau pe altă piesă și nu e prinsă de nimic), care stă pe alta fără prindere, care ar cădea de pe ea (centrul ei de greutate iese din locul pe care stă, iar aplecată cu cel mult 15° nu se sprijină pe o piesă vecină), care se răstoarnă de pe masă (centrul ei de greutate iese din locul pe care stă pe masă, iar aplecată cu cel mult 15° nu se sprijină pe alt loc, pe masă sau pe o piesă vecină) și care intră în alta. Piesele de deasupra apasă: una care ar sta singură poate cădea sau se poate răsturna sub greutatea lor. Și o piesă sprijinită de o vecină apasă pe ea, cu o parte din greutatea ei; dacă vecina nu ține, cade și piesa sprijinită. Iar o piesă care stă pe una care cade, sau se sprijină de ea, cade odată cu ea. E un avertisment: piesa rămâne unde ai pus-o.');
  await alege(page, 1);
  await expect(stare(page)).toHaveText([`Prinsă de ${CARAMIDA}.`]);
  expect(await feluri(page)).toEqual(['prinsa']);
  // un rând liniștit, ca rezumatul fără probleme
  await expect(stare(page)).toHaveClass(['mic']);
  await expect(rezumat(page)).toHaveClass('mic');
  await alege(page, 0);
  await expect(stare(page)).toHaveText([`Prinsă de ${PLACA}.`]);

  // cu o placă mai sus (3,2 mm), placa e în aer
  await alege(page, 1);
  await muta(page, 'z+');
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${PLACA} plutește 1, 0, 4`]);
  expect(await semne(page)).toEqual(['', 'pluteste']);
  await expect(lista(page).nth(1).locator('.semn')).toHaveText('plutește');
  await expect(stare(page)).toHaveText(['Plutește: nu stă pe masă și nu e prinsă de nimic.']);
  expect(await feluri(page)).toEqual(['pluteste']);
  await expect(rezumat(page)).toHaveText('Verificare: o piesă plutește.');
  // în vedere: placa are un văl galben peste ea și un contur galben în jur; nimic roșu
  let c = await culori(page);
  expect(c.contur).toBeGreaterThan(2000);
  expect(c.galben - c.contur).toBeGreaterThan(5000);
  expect(c.rosu).toBe(0);
  // vălul și conturul nu intră în mărimea modelului: cărămida (11,5) și placa de la 12,8 la 17,9
  await expect(page.locator('#at-cote')).toContainText('Mărime 31,8 × 15,8 × 17,9 mm');
  // avertismentele sunt ale vederii „Modelul”: în vederea „Piesa” nu rămâne nimic galben (piesa de acolo e roșie)
  await page.locator('#at-vedere-mod [data-v="piesa"]').click();
  expect((await culori(page)).galben).toBe(0);
  await modelul(page);
  expect((await culori(page)).galben).toBeGreaterThan(5000);
  // semnul și rândul piesei alese au culoarea atenției; rezumatul, la fel
  await expect(lista(page).nth(1).locator('.semn')).not.toHaveClass(/rau/);
  await expect(stare(page)).toHaveClass(['avert']);
  await expect(rezumat(page)).toHaveClass('at-avert');
  // cărămida, de pe masă, nu mai e prinsă de nimic: i se spune, fără semn
  await alege(page, 0);
  await expect(stare(page)).toHaveText(['Nu e prinsă de alte piese.']);
  expect(await feluri(page)).toEqual(['neprinsa']);

  // cu o placă mai jos decât pe știfturi, corpul plăcii e în pereții cărămizii: intră una în alta (și placa e tot în aer)
  await alege(page, 1);
  await muta(page, 'z-');
  await muta(page, 'z-');
  await expect(lista(page)).toHaveText([`${CARAMIDA} intră în alta 0, 0, 0`, `${PLACA} intră în alta 1, 0, 2`]);
  expect(await semne(page)).toEqual(['intra', 'intra']);
  await expect(stare(page)).toHaveText([`Intră în ${CARAMIDA}.`, 'Plutește: nu stă pe masă și nu e prinsă de nimic.']);
  expect(await feluri(page)).toEqual(['intra', 'pluteste']);
  await expect(rezumat(page)).toHaveText('Verificare: 2 piese intră una în alta · o piesă plutește.');
  // în vedere: amândouă sunt roșii (vălul și conturul); roșul trece înaintea galbenului
  c = await culori(page);
  expect(c.contur).toBeGreaterThan(2000);
  expect(c.rosu - c.contur).toBeGreaterThan(5000);
  expect(c.galben).toBe(0);
  // semnul „intră în alta” are culoarea pericolului, alta decât a lui „plutește”
  await expect(lista(page).nth(1).locator('.semn')).toHaveClass(/rau/);
  await expect(stare(page)).toHaveClass(['avert rau', 'avert']);
  // e un avertisment, nu un refuz: placa e unde a fost pusă, și în modelul ținut
  await expect(page.locator('.model-ales')).toContainText(`${PLACA} · x 1, y 0, z 2 plăci`);
  expect((await tinut(page))[1]).toMatchObject({ x: 1, y: 0, z: 2 });
  await alege(page, 0);
  await expect(stare(page)).toHaveText([`Intră în ${PLACA}.`]);

  // înapoi pe știfturi: nimic de spus
  await alege(page, 1);
  await muta(page, 'z+');
  expect(await semne(page)).toEqual(['', '']);
  await expect(rezumat(page)).toHaveText(`${BINE} Toate piesele se țin între ele.`);
  expect(await culori(page)).toEqual(CURAT);
});

test('„Dublează” pune copia peste original: intră una în alta până e mutată alături; pe masă, neprinse, sunt două bucăți', async ({ page }) => {
  await deschide(page);
  await piesa(page, 'caramizi', 'caramida');
  await inModel(page);
  // o singură piesă: nimic de verificat
  await expect(rezumat(page)).toHaveCount(0);
  await expect(page.locator('#at-m-stare')).toHaveCount(0);
  expect(await semne(page)).toEqual(['']);
  await page.locator('#at-m-dubla').click();
  await expect(lista(page)).toHaveText([`${CARAMIDA} intră în alta 0, 0, 0`, `${CARAMIDA} intră în alta 1, 0, 0`]);
  await expect(rezumat(page)).toHaveText('Verificare: 2 piese intră una în alta.');
  // mutată cu trei știfturi mai la dreapta, copia e lângă original (la 0,2 mm): nu se mai ating
  await alege(page, 1);
  for (let k = 0; k < 2; k++) await muta(page, 'x+');
  expect(await semne(page)).toEqual(['intra', 'intra']);
  await muta(page, 'x+');
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${CARAMIDA} 4, 0, 0`]);
  expect(await semne(page)).toEqual(['', '']);
  await expect(rezumat(page)).toHaveText(`${BINE} Modelul e din 2 bucăți care nu se țin între ele.`);
  await expect(stare(page)).toHaveText(['Nu e prinsă de alte piese.']);
});

test('plutește tot grupul care nu ajunge la masă; fără nimic pe masă, piesa cea mai de jos ține loc de masă', async ({ page }) => {
  // o cărămidă pe masă; departe de ea, la 6 plăci în sus, alta cu o placă pe știfturile ei
  await deschide(page, { model: [caramida('a', 0, 0, 0), caramida('b', 6, 0, 6), placa('p', 7, 0, 9)] });
  await modelul(page);
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${CARAMIDA} plutește 6, 0, 6`, `${PLACA} plutește 7, 0, 9`]);
  await expect(rezumat(page)).toHaveText('Verificare: 2 piese plutesc.');
  await alege(page, 1);
  await expect(stare(page)).toHaveText(['Plutește, cu piesele de care e prinsă: niciuna nu ajunge la masă.', `Prinsă de ${PLACA}.`]);
  expect(await feluri(page)).toEqual(['pluteste', 'prinsa']);
  const c = await culori(page);
  expect(c.galben - c.contur).toBeGreaterThan(5000);
  expect(c.rosu).toBe(0);
  // fără cărămida de pe masă, cele două rămân singure: cea de jos ține loc de masă
  await alege(page, 0);
  await page.locator('#at-m-scoate').click();
  await expect(lista(page)).toHaveText([`${CARAMIDA} 6, 0, 6`, `${PLACA} 7, 0, 9`]);
  await expect(rezumat(page)).toHaveText(`${BINE} Toate piesele se țin între ele.`);
  expect(await culori(page)).toEqual(CURAT);
});

test('pe o tijă: axul intrat până la capăt își ține roata în grindă; glisat, roata iese; scos din gaură, axul plutește, deși e legat', async ({ page }) => {
  await deschide(page);
  await piesa(page, 'caramizi', 'grinda');
  await inModel(page);
  // gura de sus a găurii din mijloc a grinzii de 5
  await page.locator('#at-m-prinderi [data-pk="4"]').click();
  await piesa(page, 'legaturi', 'ax');
  await inModel(page);
  await expect(lista(page).nth(1)).toHaveText(`${AX} prinsă`);
  await expect(stare(page)).toHaveText([/^Prinsă de Grindă/]);
  // roata, pe capătul de sus al axului (rădăcina lui e la gura găurii): stă în grindă, la z 4 … 7,8
  await page.locator('#at-m-prinderi [data-pk="0"]').click();
  await piesa(page, 'roti', 'rotita');
  await inModel(page);
  await expect(lista(page).nth(2)).toHaveText(`${ROATA} intră în alta prinsă`);
  expect(await semne(page)).toEqual(['intra', '', 'intra']);
  await expect(stare(page)).toHaveText([/^Intră în Grindă/, `Prinsă de ${AX}.`]);
  await expect(rezumat(page)).toHaveText('Verificare: 2 piese intră una în alta.');
  // axul glisat cu 4 mm în sus: roata e deasupra grinzii
  await alege(page, 1);
  await muta(page, 'pg+');
  await expect(page.locator('.model-ales')).toContainText('· glisată 4 mm');
  expect(await semne(page)).toEqual(['', '', '']);
  await expect(rezumat(page)).toHaveText(`${BINE} Toate piesele se țin între ele.`);
  await expect(stare(page)).toHaveText([/^Prinsă de Grindă.*, Roată dințată 24\.$/]);
  // glisat cu 28 mm, axul (31,8) mai are 3,8 mm în gaură: ține; cu 32, a ieșit din ea
  for (let k = 0; k < 6; k++) await muta(page, 'pg+');
  await expect(page.locator('.model-ales')).toContainText('· glisată 28 mm');
  expect(await semne(page)).toEqual(['', '', '']);
  await muta(page, 'pg+');
  await expect(page.locator('.model-ales')).toContainText('· glisată 32 mm');
  expect(await semne(page)).toEqual(['', 'pluteste', 'pluteste']);
  await expect(lista(page).nth(1)).toHaveText(`${AX} plutește prinsă`);
  await expect(stare(page)).toHaveText([/^Legată de Grindă.*, dar prinderea lor nu mai ține\.$/, 'Plutește, cu piesele de care e prinsă: niciuna nu ajunge la masă.', `Prinsă de ${ROATA}.`]);
  expect(await feluri(page)).toEqual(['desfacuta', 'pluteste', 'prinsa']);
  await expect(rezumat(page)).toHaveText('Verificare: 2 piese plutesc.');
  // legătura din model a rămas: avertismentul nu schimbă nimic
  expect((await tinut(page))[1]!.prins).toMatchObject({ alunec: 32 });
});

test('stă pe alta, fără prindere (ADR 0346 §3): cărămida pusă pe vârful știfturilor nu plutește; are un semn neutru, fără văl', async ({ page }) => {
  // a doua cărămidă, la o jumătate de știft pe x și pe y, cu fundul pe vârful știfturilor primei (11,5 mm): pereții ei cad pe
  // știfturi, dar știfturile nu-i intră în locașuri, deci nu e prinsă
  await deschide(page, { model: [caramida('a', 0, 0, 0), libera('b', 4, 4, 11.5)] });
  await modelul(page);
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${CARAMIDA} stă pe alta liberă`]);
  expect(await semne(page)).toEqual(['', 'stape']);
  await expect(rezumat(page)).toHaveText(`${BINE} O piesă stă pe alta, fără prindere. Modelul e din 2 bucăți care nu se țin între ele.`);
  await expect(rezumat(page)).toHaveClass('mic');
  // în vedere, „stă pe” n-are nici văl, nici contur
  expect(await culori(page)).toEqual(CURAT);
  // semnul e neutru: nici culoarea atenției („plutește”), nici a pericolului
  const semn = lista(page).nth(1).locator('.semn');
  await expect(semn).toHaveText('stă pe alta');
  await expect(semn).toHaveClass(/neutru/);
  const fundalNeutru = await semn.evaluate((e) => getComputedStyle(e).backgroundColor);
  await alege(page, 1);
  await expect(stare(page)).toHaveText([`Stă pe ${CARAMIDA}, fără prindere.`]);
  expect(await feluri(page)).toEqual(['stape']);
  await expect(stare(page)).toHaveClass(['mic']);
  // cea de jos nu stă pe nimic: e pe masă, neprinsă
  await alege(page, 0);
  await expect(stare(page)).toHaveText(['Nu e prinsă de alte piese.']);
  // ridicată cu o placă, nu mai atinge nimic: plutește
  await alege(page, 1);
  await muta(page, 'z+');
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${CARAMIDA} plutește liberă`]);
  // fundalul semnului „plutește” (al atenției) nu e al semnului neutru
  expect(await lista(page).nth(1).locator('.semn').evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(fundalNeutru);
  await expect(stare(page)).toHaveText(['Plutește: nu stă pe masă și nu e prinsă de nimic.']);
  await expect(rezumat(page)).toHaveText('Verificare: o piesă plutește.');
  // pusă la loc, stă din nou; verificarea nu se ține în model
  await muta(page, 'z-');
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${CARAMIDA} stă pe alta liberă`]);
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE)).not.toMatch(/stape|staPe|pluteste/);
});

test('stă pe o piesă care plutește: plutește și ea, iar rândul ei spune de ce; „stă pe” nu leagă bucățile', async ({ page }) => {
  // b plutește cu o placă deasupra lui a; c stă pe vârful știfturilor lui b, la o jumătate de știft
  await deschide(page, { model: [caramida('a', 0, 0, 0), libera('b', 4, 4, 14.7), libera('c', 8, 8, 26.2)] });
  await modelul(page);
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${CARAMIDA} plutește liberă`, `${CARAMIDA} plutește liberă`]);
  expect(await semne(page)).toEqual(['', 'pluteste', 'pluteste']);
  await expect(rezumat(page)).toHaveText('Verificare: 2 piese plutesc.');
  await alege(page, 2);
  await expect(stare(page)).toHaveText(['Plutește: stă pe piese care nu ajung la masă.', `Stă pe ${CARAMIDA}, fără prindere.`]);
  expect(await feluri(page)).toEqual(['pluteste', 'stape']);
  // b coborâtă cu o placă, pe vârful știfturilor lui a: b stă; c a rămas cu o placă deasupra lui b, deci plutește
  await alege(page, 1);
  await muta(page, 'z-');
  expect(await semne(page)).toEqual(['', 'stape', 'pluteste']);
  // și c coborâtă cu o placă: toate trei stau, din aproape în aproape; trei bucăți
  await alege(page, 2);
  await muta(page, 'z-');
  expect(await semne(page)).toEqual(['', 'stape', 'stape']);
  await expect(rezumat(page)).toHaveText(`${BINE} 2 piese stau pe altele, fără prindere. Modelul e din 3 bucăți care nu se țin între ele.`);
});

test('ar cădea (ADR 0347): cărămida pusă pe vârful știfturilor, cu centrul în afara lor, are semnul galben și vălul; dusă înapoi, stă', async ({ page }) => {
  // b pe vârful știfturilor lui a (11,5), dusă cu 20 mm pe x și 4 pe y: stă pe știfturile de la x ≤ 30,3, dar centrul ei e la
  // 36: ar cădea
  await deschide(page, { model: [caramida('a', 0, 0, 0), libera('b', 20, 4, 11.5)] });
  await modelul(page);
  await expect(lista(page)).toHaveText([`${CARAMIDA} 0, 0, 0`, `${CARAMIDA} ar cădea liberă`]);
  expect(await semne(page)).toEqual(['', 'cade']);
  await expect(rezumat(page)).toHaveText('Verificare: o piesă ar cădea.');
  await expect(rezumat(page)).toHaveClass('at-avert');
  // în vedere, vălul și conturul galben, ca la „plutește”; nimic roșu
  const c = await culori(page);
  expect(c.galben).toBeGreaterThan(300);
  expect(c.contur).toBeGreaterThan(30);
  expect(c.rosu).toBe(0);
  // semnul are culorile atenției, ca „plutește”
  const semn = lista(page).nth(1).locator('.semn');
  await expect(semn).toHaveText('ar cădea');
  await expect(semn).not.toHaveClass(/neutru|rau/);
  await alege(page, 1);
  await expect(stare(page)).toHaveText([`Ar cădea de pe ${CARAMIDA}: centrul ei de greutate iese din locul pe care stă.`]);
  expect(await feluri(page)).toEqual(['cade']);
  await expect(stare(page)).toHaveClass(['avert']);
  // dusă înapoi, la o jumătate de știft (x = 4), stă; verificarea nu se ține în model
  await muta(page, 'x-');
  await muta(page, 'x-');
  expect(await semne(page)).toEqual(['', 'stape']);
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE)).not.toMatch(/cade|staPe|pluteste/);
});

test('ar cădea se judecă pe bucată (ADR 0347): două cărămizi prinse între ele stau sau cad împreună, după centrul lor comun', async ({ page }) => {
  // b ca mai sus (centrul la 36, în afara știfturilor lui a, până la 30,3); c prinsă pe b, cu trei știfturi spre stânga (de
  // la −3,9): centrul lor comun, la 24, e deasupra știfturilor lui a, deci stau amândouă
  await deschide(page, { model: [caramida('a', 0, 0, 0), libera('b', 20, 4, 11.5), libera('c', -4, 4, 21.1)] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', 'stape', '']);
  await expect(rezumat(page)).toHaveText(`${BINE} O piesă stă pe alta, fără prindere. Modelul e din 2 bucăți care nu se țin între ele.`);
  await alege(page, 1);
  await expect(stare(page)).toHaveText([`Prinsă de ${CARAMIDA}.`, `Stă pe ${CARAMIDA}, fără prindere.`]);
  // c dusă cu un știft spre dreapta (de la 4,1): centrul comun, la 28, e tot deasupra știfturilor (până la 30,3); cu încă un
  // știft (de la 12,1), la 32, trece de ele: cad amândouă
  await alege(page, 2);
  await muta(page, 'x+');
  expect(await semne(page)).toEqual(['', 'stape', '']);
  await muta(page, 'x+');
  expect(await semne(page)).toEqual(['', 'cade', 'cade']);
  await expect(rezumat(page)).toHaveText('Verificare: 2 piese ar cădea.');
  await expect(stare(page)).toHaveText(['Ar cădea, cu piesele de care e prinsă: centrul lor de greutate iese din locul pe care stau.', `Prinsă de ${CARAMIDA}.`]);
  // c dusă înapoi: stau din nou
  await muta(page, 'x-');
  await muta(page, 'x-');
  expect(await semne(page)).toEqual(['', 'stape', '']);
});

test('se răstoarnă (ADR 0347, 3.Cg-4): o scară de cărămizi prinse, scăpată spre dreapta, are semnul galben și vălul; strânsă, stă', async ({ page }) => {
  // a pe masă; b prinsă pe a, cu trei știfturi spre dreapta; c prinsă pe b, cu încă trei: centrul lor comun, la 40, iese din
  // locul lui a pe masă (până la 31,9), iar până să atingă masa cu b s-ar apleca 21,8°: se răstoarnă toate trei
  await deschide(page, { model: [caramida('a', 0, 0, 0), caramida('b', 3, 0, 3), caramida('c', 6, 0, 6)] });
  await modelul(page);
  await expect(lista(page)).toHaveText([`${CARAMIDA} se răstoarnă 0, 0, 0`, `${CARAMIDA} se răstoarnă 3, 0, 3`, `${CARAMIDA} se răstoarnă 6, 0, 6`]);
  expect(await semne(page)).toEqual(['rastoarna', 'rastoarna', 'rastoarna']);
  await expect(rezumat(page)).toHaveText('Verificare: 3 piese se răstoarnă.');
  await expect(rezumat(page)).toHaveClass('at-avert');
  // în vedere, vălul și conturul galben, ca la „ar cădea”; nimic roșu
  const c = await culori(page);
  expect(c.galben).toBeGreaterThan(300);
  expect(c.contur).toBeGreaterThan(30);
  expect(c.rosu).toBe(0);
  // semnul are culorile atenției, ca „ar cădea”
  const semn = lista(page).nth(0).locator('.semn');
  await expect(semn).toHaveText('se răstoarnă');
  await expect(semn).not.toHaveClass(/neutru|rau/);
  await alege(page, 0);
  await expect(stare(page)).toHaveText(['Se răstoarnă, cu piesele de care e prinsă: centrul lor de greutate iese din locul pe care stau pe masă.', `Prinsă de ${CARAMIDA}.`]);
  expect(await feluri(page)).toEqual(['rastoarna', 'prinsa']);
  await expect(stare(page).first()).toHaveClass('avert');
  // c dusă cu șase știfturi înapoi, deasupra lui a: centrul comun, la 24, e deasupra lui a; stau toate
  await alege(page, 2);
  for (let k = 0; k < 6; k++) await muta(page, 'x-');
  expect(await semne(page)).toEqual(['', '', '']);
  await expect(rezumat(page)).toHaveText(`${BINE} Toate piesele se țin între ele.`);
  // verificarea nu se ține în model
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE)).not.toMatch(/rastoarna|cade|pluteste/);
});

test('se răstoarnă: două cărămizi prinse, cu centrul comun deasupra celei de jos, stau', async ({ page }) => {
  // b prinsă pe a cu un singur știft, spre dreapta (de la 24 la 56): centrul comun, la 28, e deasupra lui a; stau
  await deschide(page, { model: [caramida('a', 0, 0, 0), caramida('b', 3, 0, 3)] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', '']);
  await alege(page, 0);
  await expect(stare(page)).toHaveText([`Prinsă de ${CARAMIDA}.`]);
});

test('greutatea de deasupra (ADR 0348, 3.Cg-5): o cărămidă care stă singură pe vârful știfturilor cade sub cea pusă pe ea; mutată spre ea, stă', async ({ page }) => {
  // b pe vârful știfturilor lui a (11,5), dusă cu 12 mm pe x: centrul ei, la 28,1, e deasupra știfturilor lui a (până la
  // 30,3), deci stă singură; c pe vârful știfturilor lui b (23), dusă cu 24 mm: centrul ei, la 40,1, e deasupra știfturilor
  // lui b, deci stă pe b; cu c, centrul comun al lui b și c (la 34,1) trece de știfturile lui a: b ar cădea sub greutatea lui c
  await deschide(page, { model: [caramida('a', 0, 0, 0), libera('b', 12, 4, 11.5), libera('c', 24, 4, 23)] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', 'cade', 'cade']);
  await expect(rezumat(page)).toHaveText(/^Verificare: 2 piese ar cădea\./);
  await alege(page, 1);
  await expect(stare(page)).toHaveText([`Ar cădea de pe ${CARAMIDA}, sub greutatea pieselor de deasupra: centrul de greutate, cu ele, iese din locul pe care stă.`]);
  await expect(stare(page)).toHaveAttribute('data-greutate', '');
  await expect(stare(page)).not.toHaveAttribute('data-trasa');
  // c stă pe b, deci cade odată cu ea (ADR 0415, 3.Cg-16; până atunci rămânea „stă pe”), iar rândul ei spune cu care
  await alege(page, 2);
  await expect(stare(page)).toHaveText([`Ar cădea odată cu ${CARAMIDA}.`]);
  await expect(stare(page)).toHaveAttribute('data-trasa', '');
  await expect(stare(page)).not.toHaveAttribute('data-greutate');
  // c dusă cu două știfturi spre a (de la 8,1, centrul la 24,1): centrul comun, la 26,1, e deasupra știfturilor lui a; stau
  await muta(page, 'x-');
  await muta(page, 'x-');
  expect(await semne(page)).toEqual(['', 'stape', 'stape']);
  // martorul: fără c, b stă (ADR 0347, judecată singură)
  await deschide(page, { model: [caramida('a', 0, 0, 0), libera('b', 12, 4, 11.5)] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', 'stape']);
  // verificarea nu se ține în model
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE)).not.toMatch(/greutate|cade|staPe/);
});

test('greutatea de deasupra: două cărămizi prinse stau pe masă singure, dar se răstoarnă sub una pusă pe capătul lor', async ({ page }) => {
  // a pe masă, b prinsă pe a cu trei știfturi spre dreapta (de la 24 la 56): centrul lor comun, la 28,1, e deasupra lui a
  // (stau); c pe vârful știfturilor lui b (21,1), dusă cu 36 mm pe x și 4 pe y (o jumătate de știft: pe grilă, tuburile ei
  // ar cădea între știfturi, deci s-ar prinde): centrul ei, la 52,1, e deasupra știfturilor lui b, deci stă pe b; cu ea,
  // centrul comun, la 36,1, iese din locul lui a pe masă (până la 31,9), iar aplecate cu 15° nu ating masa: a și b se
  // răstoarnă sub greutatea lui c
  await deschide(page, { model: [caramida('a', 0, 0, 0), caramida('b', 3, 0, 3), libera('c', 36, 4, 21.1)] });
  await modelul(page);
  // c, pe b, cade odată cu a și b (ADR 0415, 3.Cg-16)
  expect(await semne(page)).toEqual(['rastoarna', 'rastoarna', 'cade']);
  await alege(page, 0);
  await expect(stare(page).first()).toHaveText('Se răstoarnă, cu piesele de care e prinsă, sub greutatea pieselor de deasupra: centrul de greutate, cu ele, iese din locul pe care stau pe masă.');
  await expect(stare(page).first()).toHaveAttribute('data-greutate', '');
  // c dusă cu trei știfturi înapoi (de la 12,1, centrul la 28,1): centrul comun, la 28,1, e deasupra lui a; stau toate
  await alege(page, 2);
  for (let k = 0; k < 3; k++) await muta(page, 'x-');
  expect(await semne(page)).toEqual(['', '', 'stape']);
});

test('așezarea pe piesele vecine (ADR 0349, 3.Cg-6): scara care se răstoarnă singură se sprijină, aplecată, pe un stâlp vecin și stă', async ({ page }) => {
  // scara din 3.Cg-4 (a, b, c prinse, cu centrul comun în afara lui a) și, sub capătul ei, un stâlp neprins de ea: d pe masă,
  // cu e prinsă pe ea. Aplecată spre dreapta, c atinge e înainte să atingă scara masa: centrul comun cade între a și locul
  // în care c atinge e, deci scara stă, deși nu e prinsă de stâlp
  await deschide(page, { model: [caramida('a', 0, 0, 0), caramida('b', 3, 0, 3), caramida('c', 6, 0, 6), caramida('d', 8, 0, 0), placa('e', 8, 0, 3)] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', '', '', '', '']);
  await alege(page, 0);
  await expect(stare(page)).toHaveText([`Prinsă de ${CARAMIDA}.`]);
  // stâlpul dus cu trei știfturi pe y, în afara scării: scara nu mai are pe ce se sprijini și se răstoarnă, ca în 3.Cg-4
  await alege(page, 3);
  for (let k = 0; k < 3; k++) await muta(page, 'y+');
  await alege(page, 4);
  for (let k = 0; k < 3; k++) await muta(page, 'y+');
  expect(await semne(page)).toEqual(['rastoarna', 'rastoarna', 'rastoarna', '', '']);
  // martorul: fără stâlp, scara se răstoarnă (3.Cg-4)
  await deschide(page, { model: [caramida('a', 0, 0, 0), caramida('b', 3, 0, 3), caramida('c', 6, 0, 6)] });
  await modelul(page);
  expect(await semne(page)).toEqual(['rastoarna', 'rastoarna', 'rastoarna']);
  // verificarea nu se ține în model
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE)).not.toMatch(/rastoarna|vecin/);
});

test('aplecarea bucăților de pe piese (ADR 0410, 3.Cg-7): cărămida care ar cădea de pe știfturi se sprijină pe două plăci de alături și stă', async ({ page }) => {
  // b, ca în proba lui „ar cădea”: pe vârful știfturilor lui a, dusă cu 20 mm, cu centrul în afara lor. Alături, două plăci
  // prinse (x 40 … 56, cu știfturile până la 8,3): aplecată peste știfturile lui a, b le atinge după câteva grade, iar
  // centrul ei cade între știfturile lui a și plăci: stă pe a
  await deschide(page, { model: [caramida('a', 0, 0, 0), libera('b', 20, 4, 11.5), placa('p', 5, 0, 0), placa('q', 5, 0, 1)] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', 'stape', '', '']);
  await alege(page, 1);
  await expect(stare(page)).toHaveText([`Stă pe ${CARAMIDA}, fără prindere.`]);
  // martorul: cu o singură placă (știfturile până la 5,1), b ar trebui să se aplece peste 15°: ar cădea
  await deschide(page, { model: [caramida('a', 0, 0, 0), libera('b', 20, 4, 11.5), placa('p', 5, 0, 0)] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', 'cade', '']);
  // verificarea nu se ține în model
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE)).not.toMatch(/cade|staPe|vecin/);
});

test('a doua aplecare (ADR 0411, 3.Cg-8): placa lată de pe un stâlp atinge întâi stâlpul de sub un colț, apoi, rotită pe linia dintre ei, pe al doilea, și stă', async ({ page }) => {
  // c: un stâlp 1 × 2, înalt de șase plăci, cu p prinsă deasupra (o placă 6 × 4, cu colțul pe el): centrul lor comun e
  // departe de c, deci se răstoarnă. Doi stâlpi 1 × 1, cu o placă mai scunzi, neprinși: a sub marginea din față a lui p, b
  // sub cea din spate. Aplecată, p atinge întâi a; centrul comun iese din locul nou (c și locul în care atinge a), deci se
  // apleacă din nou, în jurul liniei dintre ele, până pe b: stă (până la 3.Cg-8, oprită pe a, se răstoarna)
  const def = (w: number, d: number, placi: number) => ({ tip: 'caramida', celule: [...Array(w).keys()].flatMap((i) => [...Array(d).keys()].map((j) => [i, j])), placi, ...baza });
  const bloc = (id: string, w: number, d: number, placi: number, x: number, y: number, z: number) => ({ id, def: def(w, d, placi), x, y, z, rot: 0, culoare: ALB });
  const sus = [bloc('c', 1, 2, 6, 0, 0, 0), bloc('p', 6, 4, 1, 0, 0, 6)], a = bloc('a', 1, 1, 5, 4, 0, 0), b = bloc('b', 1, 1, 5, 3, 3, 0);
  await deschide(page, { model: [...sus, a, b] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', '', '', '']);
  // martorii: cu fiecare stâlp singur, placa se răstoarnă
  await deschide(page, { model: [...sus, a] });
  await modelul(page);
  expect(await semne(page)).toEqual(['rastoarna', 'rastoarna', '']);
  await deschide(page, { model: [...sus, b] });
  await modelul(page);
  expect(await semne(page)).toEqual(['rastoarna', 'rastoarna', '']);
  // verificarea nu se ține în model
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE)).not.toMatch(/rastoarna|vecin/);
});

test('greutatea dată vecinelor (ADR 0414, 3.Cg-12): stâlpul cu consolă se răstoarnă sub piesa sprijinită de ea, iar piesa odată cu el; cu consola mai scurtă, ține', async ({ page }) => {
  // n: un stâlp 1 × 1, înalt de șase plăci, cu o consolă 3 × 1 prinsă deasupra; singur stă. u, alături: un stâlp 1 × 1 de
  // opt plăci, cu un braț 4 × 1 gros de două plăci prins deasupra, spre n: centrul lor comun iese din stâlp, deci singur se
  // răstoarnă. Împreună, u se apleacă până își sprijină capătul brațului pe consola lui n; n primește o parte din greutatea
  // lui u, într-un loc din afara stâlpului, și se răstoarnă din cauza ei (până la 3.Cg-12, n „stătea”), iar u, care stătea
  // doar sprijinit de n, se răstoarnă odată cu el (până la 3.Cg-13, u „stătea”)
  const def = (w: number, placi: number) => ({ tip: 'caramida', celule: [...Array(w).keys()].map((i) => [i, 0]), placi, ...baza });
  const bloc = (id: string, w: number, placi: number, x: number, z: number) => ({ id, def: def(w, placi), x, y: 0, z, rot: 0, culoare: ALB });
  const n = [bloc('n', 1, 6, 0, 0), bloc('k', 3, 1, 0, 6)], u = [bloc('u', 1, 8, 5, 0), bloc('b', 4, 2, 2, 8)];
  await deschide(page, { model: [...n, ...u] });
  await modelul(page);
  expect(await semne(page)).toEqual(['rastoarna', 'rastoarna', 'rastoarna', 'rastoarna']);
  await alege(page, 0);
  await expect(stare(page).first()).toHaveText('Se răstoarnă, cu piesele de care e prinsă, sub greutatea pieselor sprijinite de ele: centrul de greutate, cu ele, iese din locul pe care stau pe masă.');
  await expect(stare(page).first()).toHaveAttribute('data-sprijinita', '');
  await expect(stare(page).first()).not.toHaveAttribute('data-greutate');
  await expect(stare(page).first()).not.toHaveAttribute('data-vecina');
  await alege(page, 2);
  await expect(stare(page).first()).toHaveText('Se răstoarnă, cu piesele de care e prinsă: piesa vecină de care se sprijină nu ține greutatea pe care i-o dau.');
  await expect(stare(page).first()).toHaveAttribute('data-vecina', '');
  await expect(stare(page).first()).not.toHaveAttribute('data-sprijinita');
  // martorii: fiecare singur (n stă, u se răstoarnă); cu consola de 2 (același braț), u se oprește pe ea mai aproape de
  // stâlp, iar n ține; doar consola se schimbă
  await deschide(page, { model: n });
  await modelul(page);
  expect(await semne(page)).toEqual(['', '']);
  await deschide(page, { model: u });
  await modelul(page);
  expect(await semne(page)).toEqual(['rastoarna', 'rastoarna']);
  await deschide(page, { model: [bloc('n', 1, 6, 0, 0), bloc('k', 2, 1, 0, 6), ...u] });
  await modelul(page);
  expect(await semne(page)).toEqual(['', '', '', '']);
  // verificarea nu se ține în model
  expect(await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE)).not.toMatch(/rastoarna|sprijinit|vecin/);
});

test('un model ținut de dinainte se verifică la deschidere; verificarea nu se ține în model', async ({ page }) => {
  await deschide(page, { model: [caramida('a', 0, 0, 0), caramida('b', 0, 0, 0), placa('p', 9, 9, 4)] });
  await modelul(page);
  await expect(lista(page)).toHaveText([`${CARAMIDA} intră în alta 0, 0, 0`, `${CARAMIDA} intră în alta 0, 0, 0`, `${PLACA} plutește 9, 9, 4`]);
  await expect(rezumat(page)).toHaveText('Verificare: 2 piese intră una în alta · o piesă plutește.');
  const c = await culori(page);
  expect(c.rosu).toBeGreaterThan(300);
  expect(c.galben).toBeGreaterThan(300);
  // în modelul ținut sunt doar piesele și așezările lor
  await alege(page, 2);
  await muta(page, 'x+');
  const scris = await page.evaluate((k) => localStorage.getItem(k) ?? '', CHEIE);
  expect(scris).not.toMatch(/pluteste|intra|prinsa/);
});

test('semnele au culorile lor: „intră în alta”, a pericolului; „plutește”, a atenției; încap pe rând și pe telefon', async ({ page }) => {
  await deschide(page, { model: [caramida('a', 0, 0, 0), caramida('b', 0, 0, 0), placa('p', 9, 9, 4)] });
  await modelul(page);
  const fundal = (k: number) => lista(page).nth(k).locator('.semn').evaluate((e) => getComputedStyle(e).backgroundColor);
  const text = (k: number) => lista(page).nth(k).locator('.semn').evaluate((e) => getComputedStyle(e).color);
  expect(await fundal(0)).toBe(await fundal(1));
  expect(await fundal(0)).not.toBe(await fundal(2));
  expect(await text(0)).not.toBe(await text(2));
  // pe telefon (390 px): semnul stă pe rândul piesei, întreg, iar locul rămâne la dreapta lui
  await page.setViewportSize({ width: 390, height: 844 });
  for (let k = 0; k < 3; k++) {
    const rand = (await lista(page).nth(k).boundingBox())!, semn = (await lista(page).nth(k).locator('.semn').boundingBox())!, loc = (await lista(page).nth(k).locator('.mic').boundingBox())!;
    expect(semn.x).toBeGreaterThanOrEqual(rand.x);
    expect(semn.x + semn.width).toBeLessThanOrEqual(loc.x + 1);
    expect(loc.x + loc.width).toBeLessThanOrEqual(rand.x + rand.width + 1);
    // pe un singur rând (nu rupt pe două)
    expect(semn.height).toBeLessThan(30);
  }
});

test('o piesă pusă deasupra celei alese nu intră în ea: roata de 3,8 mm ține două plăci, deci a doua roată stă pe a doua placă', async ({ page }) => {
  await deschide(page);
  await piesa(page, 'roti', 'rotita');
  await page.locator('#at-r-repede [data-v="24"]').click();
  await inModel(page);
  await expect(lista(page)).toHaveText([`${ROATA} ax 1, 1, 0`]);
  // a doua, pe axul celei alese, pe prima placă liberă de deasupra ei (cu o singură placă, 3,2 mm, ar intra 0,6 mm în ea)
  await piesa(page, 'roti', 'rotita');
  await inModel(page);
  await expect(lista(page)).toHaveText([`${ROATA} ax 1, 1, 0`, `${ROATA} plutește ax 1, 1, 2`]);
  expect(await semne(page)).toEqual(['', 'pluteste']);
  // între ele nu e niciun ax: cea de sus nu e ținută de nimic
  await expect(stare(page)).toHaveText(['Plutește: nu stă pe masă și nu e prinsă de nimic.']);
  await expect(page.locator('#at-cote')).toContainText('Mărime 26 × 26 × 10,2 mm');
  // coborâtă cu o placă, intră în cea de jos
  await muta(page, 'z-');
  await expect(lista(page)).toHaveText([`${ROATA} intră în alta ax 1, 1, 0`, `${ROATA} intră în alta ax 1, 1, 1`]);
});
