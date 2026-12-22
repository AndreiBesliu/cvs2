/**
 * Turația scrisă cu punct (constatarea 1 din auditul din 21.12; felia 28.9↑f). În română, câmpul gol al turației arăta „18.000”,
 * iar cine scria ce vedea primea `M3 S18`: punctul se citea ca zecimală. Acum:
 *
 * - valorile sugerate (câmpurile goale, rezumatul) se scriu fără gruparea miilor, în ambele limbi; scrise cum se văd, dau
 *   programul câmpurilor goale, octet cu octet;
 * - o viteză scrisă cu punct sau cu virgulă între mii („18.000”, „18,000”, „1.000”) e refuzată, cu motivul pe câmp, și oprește
 *   Exportă: nu mai ajunge `M3 S18`;
 * - sub prag (o zecime din `$30`, când `$$`-ul e lipit, altfel 1000 rot/min), fereastra cere o bifă înainte de Exportă: pe un
 *   controler cu `$30=1000`, S e o scară, iar S500 e bun;
 * - în „Frezele mele”, aceleași reguli, la „Salvează”;
 * - o viteză din document sau din bibliotecă cu exact trei zecimale (98,425 mm/min) se arată „98,4250” și, neatinsă, rămâne bună;
 *   motivul spune ambele citiri; bifa turației mici e a frezei din editor; CSV-ul frezelor urmează aceeași regulă (28.9↑f-2).
 */
import { readFileSync } from 'node:fs';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, expect, type Download, type Locator, type Page } from '@playwright/test';
import { adauga, deschideMeniulContului } from './ajutor-panza.ts';

const text = async (d: Download): Promise<string> => readFileSync((await d.path())!, 'utf8');
const exporta = async (page: Page): Promise<string> => {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  return text(await d);
};
/** Fereastra exportului pe un dreptunghi, cu rândul valorilor frezei desfăcut. */
async function fisaCuRegim(page: Page): Promise<Locator> {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const fisa = page.locator('[data-fisa="op"][data-operatie="e1/e1"]');
  await fisa.locator('[data-regim] summary').click();
  await expect(fisa.locator('[data-camp="turatie"]')).toBeVisible();
  return fisa;
}
const SETARI_1000 = '$11=0.010\n$12=0.002\n$30=1000.000\n$100=80.000\n$101=80.000\n$102=400.000\n$110=5000.000\n$111=5000.000\n$112=1000.000\n'
  + '$120=500.000\n$121=500.000\n$122=200.000\nok\n';

test.describe('în română', () => {
  test.use({ locale: 'ro-RO' });

  test('valorile sugerate, fără gruparea miilor: scrise cum se văd, programul câmpurilor goale; „18.000” e refuzat, nu `S18`', async ({ page }) => {
    const fisa = await fisaCuRegim(page);
    const turatie = fisa.locator('[data-camp="turatie"]'), avans = fisa.locator('[data-camp="avans"]'), plonjare = fisa.locator('[data-camp="plonjare"]');
    const rezumat = fisa.locator('[data-regim] summary');
    await expect(rezumat).toHaveText('Turația, avansul și plonjarea: ale lucrării (18000 rot/min, 1000 și 300 mm/min)');
    await expect(turatie).toHaveAttribute('placeholder', '18000');
    await expect(avans).toHaveAttribute('placeholder', '1000');
    await expect(plonjare).toHaveAttribute('placeholder', '300');
    await expect(fisa.locator('label:has([data-camp="turatie"])')).toHaveAttribute('title', /Gol: 18000 rot\/min/u);
    const gol = await exporta(page);
    expect(gol).toMatch(/^M3 S18000$/m);
    // Omul scrie ce vede: aceleași valori, același program, octet cu octet.
    for (const c of [turatie, avans, plonjare]) await c.fill((await c.getAttribute('placeholder')) ?? '');
    await expect(rezumat).toHaveText('Turația, avansul și plonjarea: 18000 rot/min, 1000 și 300 mm/min');
    expect(await exporta(page)).toBe(gol);
    // „18.000”, cum arăta câmpul gol înainte: greșit, cu motivul pe câmp; Exportă oprit, deci nu `M3 S18`.
    // Greșelile grupului Freza (câte una pe câmp greșit).
    const greseli = fisa.locator('[data-grup="freza"]');
    await turatie.fill('18.000');
    await expect(turatie).toHaveAttribute('aria-invalid', 'true');
    // Motivul spune ambele citiri (28.9↑f-2), nu doar mii.
    await expect(greseli).toContainText('Turația: nu se știe dacă „18.000” înseamnă mii sau zecimale. Scrie 18000 sau 18, după cum ai vrut.');
    await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
    await expect(rezumat).toHaveText('Turația, avansul și plonjarea: o valoare e greșită');
    // Și cu virgula (cititorul o primește tot ca zecimală), și pe avans și plonjare.
    await turatie.fill('18,000');
    await expect(greseli).toContainText('Turația: nu se știe dacă „18,000” înseamnă mii sau zecimale. Scrie 18000 sau 18, după cum ai vrut.');
    await turatie.fill('');
    await avans.fill('1.000');
    await plonjare.fill('1,500');
    await expect(avans).toHaveAttribute('aria-invalid', 'true');
    await expect(plonjare).toHaveAttribute('aria-invalid', 'true');
    await expect(greseli).toContainText('Avansul: nu se știe dacă „1.000” înseamnă mii sau zecimale. Scrie 1000 sau 1, după cum ai vrut.');
    await expect(greseli).toContainText('Plonjarea: nu se știe dacă „1,500” înseamnă mii sau zecimale. Scrie 1500 sau 1,5, după cum ai vrut.');
    // O turație care, cu zecimale, n-ar fi întreagă: doar mii.
    await turatie.fill('16,500');
    await expect(greseli).toContainText('Turația: scrie 16500, fără punct sau virgulă între mii.');
    await turatie.fill('');
    // Un avans care, cu mii, ar trece de plafon (100 000): doar citirea cu zecimale (28.9↑f-3).
    await avans.fill('150,500');
    await expect(greseli).toContainText('Avansul: scrie 150,5 („150,500” arată a mii, dar mii ar trece de plafon).');
    await expect(greseli).not.toContainText('150500');
    await avans.fill('1.000');
    await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
    // O zecimală adevărată merge ca până acum.
    await avans.fill('800,5');
    await plonjare.fill('1.5');
    await expect(page.locator('[data-buton="exporta"]')).toBeEnabled();
    const g = await exporta(page);
    expect(g).toMatch(/ F800\.5$/m);
    expect(g).toMatch(/^G1 Z-\d+\.\d+ F1\.5$/m);
  });

  test('un avans din document de 98,425 (din inch): arătat „98,4250”, neatins rămâne bun; „98,425” scris are ambele citiri', async ({ page }) => {
    const fisa = await fisaCuRegim(page);
    const avans = fisa.locator('[data-camp="avans"]');
    const exportBtn = page.locator('[data-buton="exporta"]');
    await avans.fill('98,425');
    await expect(avans).toHaveAttribute('aria-invalid', 'true');
    await expect(fisa.locator('[data-grup="freza"]')).toContainText('Avansul: nu se știe dacă „98,425” înseamnă mii sau zecimale. Scrie 98425 sau 98,4250, după cum ai vrut.');
    await expect(exportBtn).toBeDisabled();
    await avans.fill('98,4250');
    await expect(exportBtn).toBeEnabled();
    const intai = await exporta(page);
    expect(intai).toMatch(/ F98\.4$/m);
    // Exportă a scris avansul în document: fereastra redeschisă îl arată neatins, bun, cu același program.
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-fisa="op"]')).toHaveCount(0);
    await page.locator('[data-actiune="export.gcode"]').click();
    const a2 = page.locator('[data-fisa="op"][data-operatie="e1/e1"] [data-camp="avans"]');
    await expect(a2).toHaveValue('98,4250');
    await expect(a2).not.toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('[data-fisa="op"][data-operatie="e1/e1"] [data-regim] summary')).toHaveText('Turația, avansul și plonjarea: 18000 rot/min, 98,4250 și 300 mm/min');
    await expect(exportBtn).toBeEnabled();
    expect(await exporta(page)).toBe(intai);
  });

  test('turația mică: o bifă înainte de Exportă; pragul e o zecime din `$30` când `$$`-ul e lipit', async ({ page }) => {
    const fisa = await fisaCuRegim(page);
    const turatie = fisa.locator('[data-camp="turatie"]');
    const exportBtn = page.locator('[data-buton="exporta"]');
    const mica = page.getByTestId('turatie-mica');
    const bifa = page.locator('[data-camp="confirma-turatie"]');
    await expect(mica).toHaveCount(0);
    await turatie.fill('500');
    await expect(mica).toContainText('T1: 500 rot/min, sub 1000 rot/min.');
    await expect(mica).toContainText('Fără $30 în setările mașinii');
    await expect(exportBtn).toBeDisabled();
    await bifa.check();
    await expect(exportBtn).toBeEnabled();
    expect(await exporta(page)).toMatch(/^M3 S500$/m);
    // O turație nouă cere o bifă nouă.
    await turatie.fill('600');
    await expect(mica).toContainText('T1: 600 rot/min');
    await expect(bifa).not.toBeChecked();
    await expect(exportBtn).toBeDisabled();
    // Cu `$30=1000` lipit (o scară 0–1000), pragul e 100: S600 e bun, fără bifă.
    await page.locator('.setari-masina summary').click();
    await page.locator('[data-camp="setari-masina"]').fill(SETARI_1000);
    await expect(mica).toHaveCount(0);
    await expect(exportBtn).toBeEnabled();
    await turatie.fill('50');
    await expect(mica).toContainText('T1: 50 rot/min, sub 100 rot/min.');
    await expect(mica).toContainText('o zecime din turația maximă a mașinii ($30 = 1000)');
    await expect(exportBtn).toBeDisabled();
  });

  test('„Frezele mele”: „18.000” e refuzat la turație; o turație mică se salvează doar după bifă', async ({ page }) => {
    await page.goto('/');
    const meniu = await deschideMeniulContului(page);
    await meniu.locator('[data-meniu-cont="freze"]').click();
    const f = page.getByRole('dialog', { name: 'Frezele mele' });
    await expect(f.locator('.freze-rand-nume')).toHaveCount(6);
    await f.locator('.freze-rand-nume').getByText('Plată Ø6', { exact: true }).click();
    await f.locator('[data-freze="fisa"] [data-freze="editeaza"]').click();
    const turatie = f.locator('[data-freze-camp="turatie"]');
    const salveaza = f.locator('[data-freze="salveaza"]');
    await turatie.fill('18.000');
    await salveaza.click();
    await expect(turatie).toHaveAttribute('aria-invalid', 'true');
    await expect(f.locator('#freze-eroare-turatie')).toHaveText('Nu se știe dacă „18.000” înseamnă mii sau zecimale. Scrie 18000 sau 18, după cum ai vrut.');
    // Fără nicio citire bună (28.9↑f-4): 150500 trece de plafon, iar 150,5 nu e o turație întreagă; motivul obișnuit, cu marginile.
    await turatie.fill('150,500');
    await expect(f.locator('#freze-eroare-turatie')).toHaveText('Peste 0 și cel mult 100000.');
    // O turație sub 1000 rot/min: bifa întâi, apoi „Salvează”.
    await turatie.fill('500');
    const mica = f.locator('[data-freze="turatie-mica"]');
    await expect(mica).toContainText('Turația: 500 rot/min, sub 1000 rot/min.');
    // Și pe un set pe material: „20.000” e greșit, cu forma bună în motiv; o turație mică intră în aceeași bifă.
    await f.locator('[data-freze="set-adauga"]').click();
    await f.locator('[data-freze-set="0"] [data-freze-set-camp="material"]').fill('MDF');
    const setTuratie = f.locator('[data-freze-set="0"] [data-freze-set-camp="turatie"]');
    await setTuratie.fill('20.000');
    await expect(f.locator('#freze-eroare-materiale')).toHaveText('Setul 1, turația: nu se știe dacă „20.000” înseamnă mii sau zecimale. Scrie 20000 sau 20, după cum ai vrut.');
    await setTuratie.fill('800');
    await expect(f.locator('#freze-eroare-materiale')).toHaveCount(0);
    await expect(mica).toContainText('MDF: 800 rot/min, sub 1000 rot/min.');
    await salveaza.click();
    await expect(f.locator('[data-freze="mesaj"]')).toHaveText('Bifează întâi că turația de sub prag e cea pe care o vrei.');
    await expect(f.locator('[data-freze="fisa"]')).toHaveCount(0);
    await f.locator('[data-freze-camp="confirma-turatie"]').check();
    await salveaza.click();
    await expect(f.locator('[data-freze="fisa"] [data-freze-valoare="turatie"]')).toHaveText('500 rot/min');
    // Bifa e a frezei din editor (28.9↑f-2): altă freză, cu exact aceeași listă de turații sub prag (500 și MDF 800, deci
    // aceeași cheie a bifei, 28.9↑f-3), cere bifa ei.
    const bifa = f.locator('[data-freze-camp="confirma-turatie"]');
    const aceleasiTuratii = async (): Promise<void> => {
      await turatie.fill('500');
      await f.locator('[data-freze="set-adauga"]').click();
      await f.locator('[data-freze-set="0"] [data-freze-set-camp="material"]').fill('MDF');
      await f.locator('[data-freze-set="0"] [data-freze-set-camp="turatie"]').fill('800');
      await expect(mica).toContainText('Turația: 500 rot/min, sub 1000 rot/min.');
      await expect(mica).toContainText('MDF: 800 rot/min, sub 1000 rot/min.');
    };
    await f.locator('.freze-rand-nume').getByText('Plată Ø12', { exact: true }).click();
    await f.locator('[data-freze="fisa"] [data-freze="editeaza"]').click();
    await aceleasiTuratii();
    await expect(bifa).not.toBeChecked();
    await salveaza.click();
    await expect(f.locator('[data-freze="mesaj"]')).toHaveText('Bifează întâi că turația de sub prag e cea pe care o vrei.');
    await expect(f.locator('[data-freze="fisa"]')).toHaveCount(0);
    // „Freză nouă”, la fel.
    await bifa.check();
    await salveaza.click();
    await expect(f.locator('[data-freze="fisa"] [data-freze-valoare="turatie"]')).toHaveText('500 rot/min');
    await f.locator('[data-freze="noua"]').click();
    await f.locator('[data-freze-camp="nume"]').fill('Nouă');
    await aceleasiTuratii();
    await expect(bifa).not.toBeChecked();
  });

  test('„Frezele mele”: un avans salvat de 98,425 se arată „98,4250” și rămâne bun; CSV-ul cu „18.000” sare rândul, cu motivul', async ({ page }) => {
    await page.goto('/');
    const meniu = await deschideMeniulContului(page);
    await meniu.locator('[data-meniu-cont="freze"]').click();
    const f = page.getByRole('dialog', { name: 'Frezele mele' });
    await f.locator('.freze-rand-nume').getByText('Plată Ø6', { exact: true }).click();
    await f.locator('[data-freze="fisa"] [data-freze="editeaza"]').click();
    const avans = f.locator('[data-freze-camp="avans"]');
    await avans.fill('98,425');
    await f.locator('[data-freze="salveaza"]').click();
    await expect(f.locator('#freze-eroare-avans')).toHaveText('Nu se știe dacă „98,425” înseamnă mii sau zecimale. Scrie 98425 sau 98,4250, după cum ai vrut.');
    // Fără nicio citire bună (28.9↑f-4): „1.000.000” trece de plafon ca mii și nu e un număr zecimal; motivul cu marginile.
    await avans.fill('1.000.000');
    await expect(f.locator('#freze-eroare-avans')).toHaveText('Peste 0 și cel mult 100000.');
    await avans.fill('98,4250');
    // Și pe un set pe material.
    await f.locator('[data-freze="set-adauga"]').click();
    await f.locator('[data-freze-set="0"] [data-freze-set-camp="material"]').fill('MDF');
    const setAvans = f.locator('[data-freze-set="0"] [data-freze-set-camp="avans"]');
    await setAvans.fill('1.000.000');
    await expect(f.locator('#freze-eroare-materiale')).toHaveText('Setul 1, avansul: peste 0 și cel mult 100000.');
    await setAvans.fill('98,4250');
    await f.locator('[data-freze="salveaza"]').click();
    // Fișa arată ce se scrie (28.9↑f-3): „98,4250”, nu „98,425”, pe care editorul l-ar refuza.
    await expect(f.locator('[data-freze="fisa"] [data-freze-valoare="avans"]')).toHaveText('98,4250 mm/min');
    // Redeschisă, neatinsă: bună; cu alt câmp schimbat, „Salvează” trece, cu avansurile neatinse.
    await f.locator('[data-freze="fisa"] [data-freze="editeaza"]').click();
    await expect(avans).toHaveValue('98,4250');
    await expect(avans).not.toHaveAttribute('aria-invalid', 'true');
    await expect(setAvans).toHaveValue('98,4250');
    await f.locator('[data-freze-camp="plonjare"]').fill('250');
    await f.locator('[data-freze="salveaza"]').click();
    await expect(f.locator('[data-freze="mesaj"]')).toHaveText('Salvat');
    await expect(f.locator('[data-freze="fisa"] [data-freze-valoare="avans"]')).toHaveText('98,4250 mm/min');
    // CSV-ul: „18.000”, „+18.000” și „1.000” sar rândul (nu 18 rot/min, nu 1 mm/min), cu motivul; „98.4250” e un avans cu zecimale.
    const dosar = await mkdtemp(join(tmpdir(), 'freze-mii-'));
    const csv = join(dosar, 'freze.csv');
    await writeFile(csv, 'nume;fel;diametru;turatie;avans\nA;plata;6;18.000;1000\nB;plata;6;18000;1.000\nC;plata;6;18000;98.4250\nD;plata;6;+18.000;1000\n');
    await f.locator('[data-freze="fisier"]').setInputFiles(csv);
    const imp = f.locator('[data-freze="import"]');
    await expect(imp).toContainText('Fișierul are o freză. 3 intrări nu sunt freze bune și se sar.');
    await expect(imp.locator('[data-freze="import-mii"]')).toHaveText('3 dintre ele au turația, avansul sau plonjarea scrise cu punct sau virgulă între mii: în fișier scrie 18000, nu 18.000 (și 98.4250, cu punct, pentru un avans cu trei zecimale).');
    await imp.locator('[data-buton="renunta"]').click();
    // Cu virgula ca separator, „98,4250” fără ghilimele se rupe în două: rândul se sare, nu intră cu plonjarea 4250 (28.9↑f-3).
    const virgule = join(dosar, 'virgule.csv');
    await writeFile(virgule, 'nume,fel,diametru,turatie,avans,plonjare\nE,plata,6,18000,98,4250,300\nF,plata,6,18000,98.4250,300\n');
    await f.locator('[data-freze="fisier"]').setInputFiles(virgule);
    await expect(imp).toContainText('Fișierul are o freză. O intrare nu e o freză bună și se sare.');
    const celule = (n: string): string => `${n} mai multe celule decât coloanele cu nume ale antetului sau o valoare sub o coloană fără nume: de obicei un număr cu virgulă într-un CSV cu virgule, rupt în două. Scrie numerele cu punct sau pune-le între ghilimele.`;
    await expect(imp.locator('[data-freze="import-celule"]')).toHaveText(celule('Una dintre ele are'));
    await expect(imp.locator('[data-freze="import-mii"]')).toHaveCount(0);
    // Rândurile rupte care se termină cu o celulă goală se sar și ele (28.9↑f-4): (1) cu nota în antet, „300” ar fi căzut în
    // notă, iar plonjarea ar fi fost 4250; (2) plonjarea lăsată goală, la 98,4250 și la 1,500; (3) separatorul la capătul
    // fiecărui rând și al antetului: nu lărgește rândul (28.9↑f-5), deci nici N nu intră; (4) același fișier ca la (2), cu o
    // virgulă adăugată doar la antet (recenzia lui 28.9↑f-4): I și J tot nu intră deplasate.
    const cazuri: ReadonlyArray<readonly [string, string, string, string]> = [
      ['nota.csv', 'nume,fel,diametru,turatie,avans,plonjare,nota\nG,plata,6,18000,98,4250,300,\nH,plata,6,18000,98.4250,300,ok\n',
        'Fișierul are o freză. O intrare nu e o freză bună și se sare.', 'Una dintre ele are'],
      ['gol.csv', 'nume,fel,diametru,turatie,avans,plonjare\nI,plata,6,18000,98,4250,\nJ,plata,6,18000,1,500,\nK,plata,6,18000,1.5,\n',
        'Fișierul are o freză. 2 intrări nu sunt freze bune și se sar.', '2 dintre ele au'],
      ['capat.csv', 'nume,fel,diametru,turatie,avans,plonjare,\nL,plata,6,18000,98,4250,300,\nN,plata,6,18000,1000,300,\n',
        'Fișierul are 0 freze. 2 intrări nu sunt freze bune și se sar.', '2 dintre ele au'],
      ['gol-antet.csv', 'nume,fel,diametru,turatie,avans,plonjare,\nI,plata,6,18000,98,4250,\nJ,plata,6,18000,1,500,\nK,plata,6,18000,1.5,\n',
        'Fișierul are o freză. 2 intrări nu sunt freze bune și se sar.', '2 dintre ele au'],
    ];
    for (const [nume, text, cate, inceput] of cazuri) {
      await imp.locator('[data-buton="renunta"]').click();
      const fis = join(dosar, nume);
      await writeFile(fis, text);
      await f.locator('[data-freze="fisier"]').setInputFiles(fis);
      await expect(imp).toContainText(cate);
      await expect(imp.locator('[data-freze="import-celule"]')).toHaveText(celule(inceput));
    }
    // Sfatul din mesaj, urmat: numerele între ghilimele (28.9↑f-5) se citesc cu virgula zecimală și intră exact.
    await imp.locator('[data-buton="renunta"]').click();
    const ghilimele = join(dosar, 'ghilimele.csv');
    await writeFile(ghilimele, 'nume,fel,diametru,turatie,avans,plonjare\nQ,plata,"6,35",18000,"98,4250",300\nR,plata,6,18000,"1,5",\n');
    await f.locator('[data-freze="fisier"]').setInputFiles(ghilimele);
    await expect(imp).toContainText('Fișierul are 2 freze.');
    await expect(imp.locator('[data-freze="import-celule"]')).toHaveCount(0);
    await imp.locator('[data-freze="import-confirma"]').click();
    await f.locator('.freze-rand-nume').getByText('Q', { exact: true }).click();
    await expect(f.locator('[data-freze="fisa"] [data-freze-valoare="avans"]')).toHaveText('98,4250 mm/min');
    await expect(f.locator('[data-freze="fisa"] [data-freze-valoare="plonjare"]')).toHaveText('300 mm/min');
    await expect(f.locator('[data-freze="fisa"] [data-freze-valoare="diametru"]')).toHaveText('6,35 mm');
  });
});

test.describe('în engleză', () => {
  test.use({ locale: 'en-US' });

  test('valorile sugerate fără gruparea miilor; „18,000” e refuzat, nu `S18`', async ({ page }) => {
    const fisa = await fisaCuRegim(page);
    const turatie = fisa.locator('[data-camp="turatie"]');
    await expect(turatie).toHaveAttribute('placeholder', '18000');
    await expect(fisa.locator('[data-camp="avans"]')).toHaveAttribute('placeholder', '1000');
    await expect(fisa.locator('[data-regim] summary')).toContainText('18000 rpm');
    await turatie.fill('18,000');
    await expect(turatie).toHaveAttribute('aria-invalid', 'true');
    await expect(fisa.locator('[data-grup="freza"] [data-greseala]')).toContainText('Spindle speed: “18,000” could mean thousands or decimals. Write 18000 or 18, whichever you meant.');
    await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  });
});
