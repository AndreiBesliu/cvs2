/**
 * Setul pe material, pe foaia fiecărui rând (ADR 0305 §3, felia 16.A↑g-4), în Edge: foaia 1 e „MDF alb 18”, foaia 2 (activă)
 * „Fag aburit 20”, iar „Plată Ø6” are seturile „MDF” și „Fag”. Cu „Toate foile”, freza aleasă pe rândul fiecărei foi ia setul
 * foii lui (înainte, al foii active pe toate rândurile): nota rândului îl spune, nicio notă „s-a schimbat în bibliotecă”, iar în
 * arhivă fiecare program are turația și avansul materialului lui. Programul foii active e același, octet cu octet, exportat cu
 * „Foaia activă” și luat din arhiva „Toate foile”. Cu seturile schimbate în bibliotecă, „Pe toate (N)” dă fiecărui rând
 * valorile noi ale materialului foii lui.
 */
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { citesteZip } from '../../src/extensii/zip.ts';
import { adauga, deschideMeniulContului } from './ajutor-panza.ts';
import { importaRelief, rolRelief3d } from './ajutor-relief.ts';

test.use({ locale: 'ro-RO' });

const LIMITE = { fisiere: 100, octetiFisier: 50_000_000, octetiTotal: 200_000_000 };
const lista = (page: Page): Locator => page.getByTestId('lista-vectori');
const fisa = (page: Page, cheie: string): Locator => page.locator(`[data-fisa="op"][data-operatie="${cheie}"]`);
const campSet = (f: Locator, i: number, c: string): Locator => f.locator(`[data-freze-set="${i}"] [data-freze-set-camp="${c}"]`);

/** Seturile „MDF” și „Fag” puse pe „Plată Ø6” din frezele standard, în „Frezele mele”; fereastra se închide. */
async function seturi(page: Page): Promise<void> {
  const meniu = await deschideMeniulContului(page);
  await meniu.locator('[data-meniu-cont="freze"]').click();
  const f = page.getByRole('dialog', { name: 'Frezele mele' });
  await expect(f.locator('.freze-rand-nume')).toHaveCount(6);
  await f.locator('.freze-rand-nume').getByText('Plată Ø6', { exact: true }).click();
  await f.locator('[data-freze="fisa"] [data-freze="editeaza"]').click();
  const valori = [['MDF', '20000', '2500', '600', '4', '45'], ['Fag', '16000', '1200', '250', '2', '35']] as const;
  for (const [i, v] of valori.entries()) {
    await f.locator('[data-freze="set-adauga"]').click();
    for (const [k, c] of ['material', 'turatie', 'avans', 'plonjare', 'pas', 'pasLateral'].entries()) await campSet(f, i, c).fill(v[k]!);
  }
  await f.locator('[data-freze="salveaza"]').click();
  await expect(f.locator('[data-freze="fisa"] [data-freze-fisa-set]')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(f).toBeHidden();
}

/** Materialul foii `id`, din panoul Proprietăți deschis din meniul foii. */
async function material(page: Page, id: string, m: string): Promise<void> {
  await lista(page).locator(`[data-foaie-meniu="${id}"]`).click();
  await lista(page).locator(`[data-meniu-foaie="${id}"] [data-meniu-foaie-articol="proprietati"]`).click();
  const camp = page.locator('[data-camp="foaie-material"]');
  await camp.fill(m);
  await camp.press('Enter');
  await camp.blur();
}

/** Foaia 1 de MDF cu un dreptunghi, foaia 2 (activă) de fag cu un dreptunghi; întoarce cheile celor două rânduri. */
async function douaFoi(page: Page): Promise<{ readonly mdf: string; readonly fag: string }> {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await seturi(page);
  await material(page, 'f1', 'MDF alb 18');
  await adauga(page, 'dreptunghi');
  await lista(page).locator('[data-actiune="foaie.adauga"]').click();
  await expect(lista(page).locator('[data-foaie]')).toHaveCount(2);
  await material(page, 'f2', 'Fag aburit 20');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.getByTestId('export-foi-alegere')).toBeVisible();
  const fag = await page.locator('[data-lista] [data-nav-op]').first().getAttribute('data-nav-op');
  await page.locator('[data-foi="toate"]').click();
  const chei = await page.locator('[data-lista] [data-nav-op]').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset['navOp'] ?? ''));
  expect(chei).toHaveLength(2);
  expect(fag).not.toBeNull();
  const mdf = chei.find((k) => k !== fag);
  expect(mdf).toBeDefined();
  return { mdf: mdf!, fag: fag! };
}

async function descarca(page: Page): Promise<Uint8Array> {
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  return new Uint8Array(readFileSync((await (await d).path())!));
}

test('cu „Toate foile”, freza aleasă pe rândul fiecărei foi ia setul foii lui; arhiva are turația și avansul fiecăruia', async ({ page }) => {
  const { mdf, fag } = await douaFoi(page);
  for (const [cheie, set] of [[mdf, 'MDF'], [fag, 'Fag']] as const) {
    const f = fisa(page, cheie);
    await f.locator('[data-camp="freza-biblioteca"]').selectOption({ label: 'Plată Ø6' });
    await expect(f.locator('[data-nota="freza-material"]')).toHaveText(`Cu valorile pentru „${set}”, materialul foii.`);
  }
  // Fiecare copie e la zi față de biblioteca foii ei: nicio notă „s-a schimbat în bibliotecă”.
  await expect(page.locator('[data-nota="biblioteca-schimbata"]')).toHaveCount(0);
  await expect(fisa(page, mdf).locator('[data-camp="pas"]')).toHaveValue('4');
  await expect(fisa(page, fag).locator('[data-camp="pas"]')).toHaveValue('2');
  const z = await citesteZip(await descarca(page), LIMITE);
  expect(z.ok).toBe(true);
  if (!z.ok) return;
  const nume = z.intrari.map((x) => x.nume);
  expect(nume).toEqual(['cncvs2-stanga-jos-foaia-1.nc', 'cncvs2-stanga-jos-foaia-2.nc']);
  const [unu, doi] = z.intrari.map((x) => new TextDecoder().decode(x.octeti));
  expect(unu).toMatch(/^M3 S20000$/m);
  expect(unu).toMatch(/ F2500(\.0)?$/m);
  expect(unu).not.toMatch(/S16000|F1200(\.0)?$/m);
  expect(doi).toMatch(/^M3 S16000$/m);
  expect(doi).toMatch(/ F1200(\.0)?$/m);
  expect(doi).not.toMatch(/S20000|F2500(\.0)?$/m);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('seturile schimbate în bibliotecă: „Pe toate (2)” dă fiecărui rând valorile noi ale materialului foii lui', async ({ page }) => {
  const { mdf, fag } = await douaFoi(page);
  for (const cheie of [mdf, fag]) await fisa(page, cheie).locator('[data-camp="freza-biblioteca"]').selectOption({ label: 'Plată Ø6' });
  await descarca(page);
  await page.getByRole('button', { name: 'Închide' }).click();
  // Avansul fiecărui set, schimbat în „Frezele mele”.
  const meniu = await deschideMeniulContului(page);
  await meniu.locator('[data-meniu-cont="freze"]').click();
  const f = page.getByRole('dialog', { name: 'Frezele mele' });
  await f.locator('.freze-rand-nume').getByText('Plată Ø6', { exact: true }).click();
  await f.locator('[data-freze="fisa"] [data-freze="editeaza"]').click();
  await campSet(f, 0, 'avans').fill('2600');
  await campSet(f, 1, 'avans').fill('1300');
  await f.locator('[data-freze="salveaza"]').click();
  await page.keyboard.press('Escape');
  await expect(f).toBeHidden();
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-foi="toate"]').click();
  const nota = (cheie: string): Locator => fisa(page, cheie).locator('[data-nota="biblioteca-schimbata"]');
  await expect(nota(mdf)).toContainText('avansul 2.600 (aici 2.500)');
  await expect(nota(fag)).toContainText('avansul 1.300 (aici 1.200)');
  await expect(nota(mdf).locator('[data-buton="ia-valorile-noi-toate"]')).toHaveText('Pe toate (2)');
  // Apăsat pe rândul de MDF: și rândul de fag își ia valorile lui, nu pe ale MDF-ului.
  await nota(mdf).locator('[data-buton="ia-valorile-noi-toate"]').click();
  await expect(page.locator('[data-nota="biblioteca-schimbata"]')).toHaveCount(0);
  const z = await citesteZip(await descarca(page), LIMITE);
  expect(z.ok).toBe(true);
  if (!z.ok) return;
  const [unu, doi] = z.intrari.map((x) => new TextDecoder().decode(x.octeti));
  expect(unu).toMatch(/ F2600(\.0)?$/m);
  expect(unu).not.toMatch(/ F1300(\.0)?$/m);
  expect(doi).toMatch(/ F1300(\.0)?$/m);
  expect(doi).not.toMatch(/ F2600(\.0)?$/m);
});

test('pe foaia activă, același set și același program, octet cu octet, cu „Foaia activă” și din arhiva „Toate foile”', async ({ page }) => {
  const { fag } = await douaFoi(page);
  await page.locator('[data-foi="activa"]').click();
  const f = fisa(page, fag);
  await f.locator('[data-camp="freza-biblioteca"]').selectOption({ label: 'Plată Ø6' });
  await expect(f.locator('[data-nota="freza-material"]')).toHaveText('Cu valorile pentru „Fag”, materialul foii.');
  const singura = await descarca(page);
  await page.locator('[data-foi="toate"]').click();
  // Rândul foii active își păstrează copia (setul „Fag”), deci nicio notă pe el.
  await expect(fisa(page, fag).locator('[data-nota="biblioteca-schimbata"]')).toHaveCount(0);
  const z = await citesteZip(await descarca(page), LIMITE);
  expect(z.ok).toBe(true);
  if (!z.ok) return;
  const doi = z.intrari.find((x) => x.nume === 'cncvs2-stanga-jos-foaia-2.nc');
  expect(doi).toBeDefined();
  expect(Buffer.from(doi!.octeti).equals(Buffer.from(singura))).toBe(true);
  expect(new TextDecoder().decode(singura)).toMatch(/^M3 S16000$/m);
});

test('o piesă pe ambele foi: „Ia valorile noi” cu setul foii ei de pe listă face două turații pe T2; fereastra o spune, „Dă-i T1” o repară', async ({ page }) => {
  // Recenzia lui 16.A↑g-4: foaia 1 e de MDF, foaia 2 (activă) de fag; dreptunghiul P stă pe amândouă (foaia duplicată cu
  // aceleași piese), cercul Q doar pe a doua. Pe „Foaia activă”, P și Q primesc „Plată Ø6” cu setul „Fag” (16 000), pe T2 (al
  // bibliotecii, liber). Cu „Toate foile”, rândul lui P stă la foaia 1, iar „Ia valorile noi” îi dă setul „MDF” (20 000), tot pe
  // T2: programul foii 2 ar avea T2 cu două turații, deci lucrarea l-ar refuza. Fereastra o spune înainte, cu „Dă-i T1”, ca la
  // două diametre.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await seturi(page);
  await material(page, 'f1', 'MDF alb 18');
  await adauga(page, 'dreptunghi');
  await lista(page).locator('[data-foaie-meniu="f1"]').click();
  await lista(page).locator('[data-meniu-foaie="f1"] [data-meniu-foaie-articol="foaie.duplica-legat"]').click();
  await expect(lista(page).locator('[data-foaie]')).toHaveCount(2);
  const foi = await lista(page).locator('[data-foaie]').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset['foaie'] ?? ''));
  const f2 = foi.find((x) => x !== 'f1')!;
  await material(page, f2, 'Fag aburit 20');
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.getByTestId('export-foi-alegere')).toBeVisible();
  const activa = await page.locator('[data-lista] [data-nav-op]').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset['navOp'] ?? ''));
  expect(activa).toHaveLength(2);
  for (const cheie of activa) {
    const f = fisa(page, cheie);
    await f.locator('[data-camp="freza-biblioteca"]').selectOption({ label: 'Plată Ø6' });
    await expect(f.locator('[data-nota="freza-material"]')).toHaveText('Cu valorile pentru „Fag”, materialul foii.');
    await expect(f.locator('[data-camp="scula"]')).toHaveValue('2');
  }
  await page.locator('[data-foi="toate"]').click();
  // Doar rândul lui P (al foii 1) are nota: copia „Fag” față de setul „MDF” al foii lui.
  const note = page.locator('[data-nota="biblioteca-schimbata"]');
  await expect(note).toHaveCount(1);
  // Fișa lui P, după cheia ei: după „Ia valorile noi”, nota pleacă, deci filtrul după ea n-ar mai găsi fișa.
  const cheieP = await page.locator('[data-fisa="op"]').filter({ has: note }).getAttribute('data-operatie');
  expect(cheieP).not.toBeNull();
  const p = fisa(page, cheieP!);
  await p.locator('[data-buton="ia-valorile-noi"]').click();
  await expect(note).toHaveCount(0);
  await expect(p.locator('[data-camp="scula"]')).toHaveValue('2');
  // Același T, două turații: greșeala, „Dă-i T1” și Exportă oprit, înainte de clic.
  const greseala = page.locator('[data-grup="freza"] [data-greseala]').first();
  await expect(greseala).toContainText('T2 are două freze');
  // Cele două freze se scriu la fel: motivul le spune turația.
  await expect(greseala).toContainText('Ø6 mm la 20000 rot/min');
  await expect(greseala).toContainText('Ø6 mm la 16000 rot/min');
  await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  await expect(p.locator('[data-grup="freza"] [data-da-t]')).toHaveText('Dă-i T1');
  await p.locator('[data-grup="freza"] [data-da-t]').click();
  await expect(page.locator('[data-greseala]')).toHaveCount(0);
  const z = await citesteZip(await descarca(page), LIMITE);
  expect(z.ok).toBe(true);
  if (!z.ok) return;
  const doi = new TextDecoder().decode(z.intrari[1]!.octeti);
  expect(doi).toMatch(/S20000/);
  expect(doi).toMatch(/S16000/);
});

test('rândul reliefului ia setul materialului foii și pe „Foaia activă” (recenzia lui 16.A↑g-4: nicio probă nu-l ținea)', async ({ page }) => {
  // O singură foaie, de MDF, cu un relief și rolul „Relief 3D”. „Plată Ø6” are 18 000 rot/min, iar setul „MDF” 20 000: aleasă pe
  // degroșare, copia ia setul foii, iar programul pornește axul la 20 000 (fără material, la 18 000).
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await seturi(page);
  await material(page, 'f1', 'MDF alb 18');
  await importaRelief(page);
  await rolRelief3d(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  await page.locator('[data-nav-op][data-fel="degrosare"] [data-nav]').click();
  const deg = page.locator('[data-fisa="op"][data-fel="degrosare"]');
  await deg.locator('[data-camp="relief-biblioteca"]').selectOption({ label: 'Plată Ø6' });
  await expect(deg.locator('[data-camp="relief-pas"]')).toHaveValue('4');
  await page.locator('[data-buton="exporta"]').click();
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toBeVisible();
  await iesire.getByRole('checkbox').check();
  const text = new TextDecoder().decode(await descarca(page));
  expect(text).toMatch(/^M3 S20000$/m);
});
