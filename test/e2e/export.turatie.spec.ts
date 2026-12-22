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
 * - în „Frezele mele”, aceleași reguli, la „Salvează”.
 */
import { readFileSync } from 'node:fs';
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
    await expect(greseli).toContainText('Turația: scrie 18000, fără punct sau virgulă între mii');
    await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
    await expect(rezumat).toHaveText('Turația, avansul și plonjarea: o valoare e greșită');
    // Și cu virgula (cititorul o primește tot ca zecimală), și pe avans și plonjare.
    await turatie.fill('18,000');
    await expect(greseli).toContainText('Turația: scrie 18000, fără punct sau virgulă între mii');
    await turatie.fill('');
    await avans.fill('1.000');
    await plonjare.fill('1,500');
    await expect(avans).toHaveAttribute('aria-invalid', 'true');
    await expect(plonjare).toHaveAttribute('aria-invalid', 'true');
    await expect(greseli).toContainText('Avansul: scrie 1000, fără punct sau virgulă între mii');
    await expect(greseli).toContainText('Plonjarea: scrie 1500, fără punct sau virgulă între mii');
    await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
    // O zecimală adevărată merge ca până acum.
    await avans.fill('800,5');
    await plonjare.fill('1.5');
    await expect(page.locator('[data-buton="exporta"]')).toBeEnabled();
    const g = await exporta(page);
    expect(g).toMatch(/ F800\.5$/m);
    expect(g).toMatch(/^G1 Z-\d+\.\d+ F1\.5$/m);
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
    await expect(f.locator('#freze-eroare-turatie')).toHaveText('Scrie 18000, fără punct sau virgulă între mii (un punct sau o virgulă înseamnă zecimale).');
    // O turație sub 1000 rot/min: bifa întâi, apoi „Salvează”.
    await turatie.fill('500');
    const mica = f.locator('[data-freze="turatie-mica"]');
    await expect(mica).toContainText('Turația: 500 rot/min, sub 1000 rot/min.');
    // Și pe un set pe material: „20.000” e greșit, cu forma bună în motiv; o turație mică intră în aceeași bifă.
    await f.locator('[data-freze="set-adauga"]').click();
    await f.locator('[data-freze-set="0"] [data-freze-set-camp="material"]').fill('MDF');
    const setTuratie = f.locator('[data-freze-set="0"] [data-freze-set-camp="turatie"]');
    await setTuratie.fill('20.000');
    await expect(f.locator('#freze-eroare-materiale')).toHaveText('Setul 1, turația: scrie 20000, fără punct sau virgulă între mii (un punct sau o virgulă înseamnă zecimale).');
    await setTuratie.fill('800');
    await expect(f.locator('#freze-eroare-materiale')).toHaveCount(0);
    await expect(mica).toContainText('MDF: 800 rot/min, sub 1000 rot/min.');
    await salveaza.click();
    await expect(f.locator('[data-freze="mesaj"]')).toHaveText('Bifează întâi că turația de sub prag e cea pe care o vrei.');
    await expect(f.locator('[data-freze="fisa"]')).toHaveCount(0);
    await f.locator('[data-freze-camp="confirma-turatie"]').check();
    await salveaza.click();
    await expect(f.locator('[data-freze="fisa"] [data-freze-valoare="turatie"]')).toHaveText('500 rot/min');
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
    await expect(fisa.locator('[data-grup="freza"] [data-greseala]')).toContainText('Spindle speed: write 18000, without a dot or comma between thousands');
    await expect(page.locator('[data-buton="exporta"]')).toBeDisabled();
  });
});
