import { test, expect, type FrameLocator, type Page } from '@playwright/test';
import { pachetTrenulet } from '../../scripts/construieste-trenulet.ts';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';

/**
 * Fundul gol, cu tuburi, sub forma din cvs2 (ADR 0343, felia 3.Cw), în aplicația construită, cu pachetul construit aici din
 * sursele lui: la „Din cvs2”, „Dedesubt: Plin / Cu locașuri / Gol, cu tuburi” (implicit Plin); cu fundul gol, numele piesei,
 * numărul celulelor spus de editor și „Se prinde cu” (câte un locaș pe celulă, cu știfturile peste ele); grila comună; pe o
 * formă prea subțire, nicio celulă, cu grosimea cerută, refăcut la o grosime nouă; lista salvată ține „tuburi”; în engleză.
 * Valorile, pe hârtie: un dreptunghi de 16 × 32 mm are 8 celule (ca o placă 2 × 4); o celulă cere un pătrat de 7,8 mm, deci
 * un pătrat de 7,7 mm are un știft, dar nicio celulă; golul de 2,1 mm sub capacul de 1 mm cere cel puțin 3,1 mm de formă.
 */
test.use({ locale: 'ro-RO' });

const PACHETUL = pachetTrenulet();
const ZIP = { name: `trenulet-${String(PACHETUL.manifest['versiune'])}.zip`, mimeType: 'application/zip', buffer: Buffer.from(PACHETUL.octeti) };
const cadru = (page: Page): FrameLocator => page.frameLocator('iframe.cadru-extensie');

/** Instalează Easy 3Draw, îl deschide, apoi trimite din cvs2 forma din SVG (alesă în listă după nume). */
async function trimiteForma(page: Page, nume: string, svg: string): Promise<FrameLocator> {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 20_000 });
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  await page.locator('[data-actiune="vedere.proiectare"]').click();
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: `${nume}.svg`, mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await page.getByTestId('lista-vectori').locator('li').getByText(nume).click();
  await page.locator('[data-context="extensii.trimite-selectia"]').click();
  await expect(c.locator('#at-tipuri [data-fila="dinCvs2"]')).toHaveAttribute('aria-pressed', 'true');
  return c;
}
const grosime = (c: FrameLocator, v: string) => c.locator('#at-f-grosime').evaluate((e, x) => {
  (e as HTMLInputElement).value = x;
  e.dispatchEvent(new Event('change', { bubbles: true }));
}, v);

/** Formele din cvs2 din lista salvată a atelierului (stocarea extensiei): ce câmpuri noi țin și câte bucăți. */
const formeSalvate = (page: Page) => page.evaluate(() => new Promise<unknown>((ok, nu) => {
  const r = indexedDB.open('cncvs2-extensii');
  r.onerror = () => { nu(r.error); };
  r.onsuccess = () => {
    const s = r.result.transaction('date').objectStore('date'), q = s.get(['trenulet', 'db:atelier/curent']);
    q.onsuccess = () => {
      type Lista = { lista?: { def: Record<string, unknown>; bucati?: number }[] };
      const d = q.result as (Lista & { valoare?: Lista }) | undefined, l = d?.valoare?.lista ?? d?.lista ?? [];
      ok(l.filter((x) => x.def['tip'] === 'dinCvs2').map((x) => [x.def['locasuri'] ?? null, x.def['stifturi'] ?? null, x.bucati]));
      r.result.close();
    };
    q.onerror = () => { nu(q.error); };
  };
}));

test('„Dedesubt: Gol, cu tuburi” pe un dreptunghi de 16 × 32 mm: 8 celule, sub știfturi; prea subțire, niciuna', async ({ page }) => {
  const c = await trimiteForma(page, 'placa', '<svg xmlns="http://www.w3.org/2000/svg" width="16mm" height="32mm" viewBox="0 0 16 32"><path d="M0 0 H16 V32 H0 Z"/></svg>');
  await expect(c.locator('#at-f-locasuri button')).toHaveText(['Plin', 'Cu locașuri', 'Gol, cu tuburi']);
  await expect(c.locator('#at-f-locasuri [aria-pressed="true"]')).toHaveText('Plin');
  await expect(c.locator('#at-f-grila')).toHaveCount(0);
  // fundul gol: grila se arată, centrată; 8 celule, câte un locaș pe fiecare
  await c.locator('#at-f-locasuri [data-v="tuburi"]').click();
  await expect(c.locator('#at-f-locasuri [aria-pressed="true"]')).toHaveText('Gol, cu tuburi');
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,2 mm, cu fundul gol');
  await expect(c.locator('#at-f-grila [aria-pressed="true"]')).toHaveText('Centrată pe formă');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('8 celule de 8 × 8 mm, doar unde încap întregi: știfturile de dedesubt stau între pereți și tuburi, ca la o cărămidă.');
  await expect(c.locator('#at-f-locasuri-info + p')).toHaveText(/^Fundul unei cărămizi LEGO, sub celulele de 8 × 8 mm/);
  await expect(c.locator('#at-prinde-are')).toHaveText('8 locașuri');
  // și știfturile, pe aceeași grilă: peste celule
  await c.locator('#at-f-stifturi [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,2 mm, cu știfturi și fundul gol');
  await expect(c.locator('#at-prinde-are')).toHaveText('8 știfturi · 8 locașuri');
  // prea subțire: nicio celulă, cu grosimea cerută, în editor și în avertismentul piesei
  await grosime(c, '3');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('Forma e prea subțire pentru fundul gol: cere cel puțin 3,1 mm.');
  await expect(c.locator('#at-avert')).toContainText('Forma e prea subțire pentru fundul gol: golul are cel puțin 2,1 mm (adâncimea locașului) și 1 mm de capac deasupra, deci forma trebuie să aibă cel puțin 3,1 mm.');
  await expect(c.locator('#at-prinde-are')).toHaveText('8 știfturi');
  await grosime(c, '3.1');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText(/^8 celule/);
  await expect(c.locator('#at-prinde-are')).toHaveText('8 știfturi · 8 locașuri');
  // grila foii, pentru amândouă
  await c.locator('#at-f-grila [data-v="foaie"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,1 mm, cu știfturi și fundul gol pe grila foii');
  await c.locator('#at-adauga').click();
  // fără știfturi, grila rămâne a fundului gol
  await c.locator('#at-f-stifturi [data-v="nu"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,1 mm, cu fundul gol pe grila foii');
  // de la fundul gol la locașuri și înapoi la plin: alegerea e una singură
  await c.locator('#at-f-locasuri [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,1 mm, cu locașuri pe grila foii');
  await c.locator('#at-f-locasuri [data-v="nu"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,1 mm');
  await expect(c.locator('#at-f-grila')).toHaveCount(0);
  await c.locator('#at-adauga').click();
  // în lista salvată: cea cu fundul gol ține „tuburi”, cea plină nu ține câmpul
  await expect.poll(() => formeSalvate(page)).toEqual([['tuburi', 'da', 1], [null, null, 1]]);
  await faraEroriInJurnal(page);
});

test('pe un pătrat de 7,7 mm încape un știft, dar nicio celulă (o celulă cere 7,8 mm)', async ({ page }) => {
  const c = await trimiteForma(page, 'patrat', '<svg xmlns="http://www.w3.org/2000/svg" width="7.7mm" height="7.7mm" viewBox="0 0 7.7 7.7"><path d="M0 0 H7.7 V7.7 H0 Z"/></svg>');
  await c.locator('#at-f-stifturi [data-v="da"]').click();
  await c.locator('#at-f-locasuri [data-v="tuburi"]').click();
  await expect(c.locator('#at-f-stifturi-info')).toHaveText('1 știft pe grila de 8 mm, doar unde încap întregi, cu 0,8 mm de material în jur.');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('Nicio celulă de 7,8 × 7,8 mm nu încape sub formă.');
  await expect(c.locator('#at-avert')).toContainText('Fundul gol nu încape sub formă: o celulă cere un pătrat de 7,8 × 7,8 mm, întreg în formă.');
  await expect(c.locator('#at-prinde-are')).toHaveText('1 știft');
  await faraEroriInJurnal(page);
});

test('în engleză: „Underside: Hollow, with tubes”, numele, numărul celulelor și grosimea cerută', async ({ page }) => {
  // limba lui cvs2 întâi (cadrul se reface, în engleză), apoi forma trimisă
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 20_000 });
  await page.getByRole('navigation', { name: 'Limba' }).getByRole('button', { name: 'EN', exact: true }).click();
  const c = cadru(page);
  await expect(c.locator('#btn-circuite')).toHaveText('Layouts', { timeout: 20_000 });
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 20_000 });
  await page.locator('[data-actiune="vedere.proiectare"]').click();
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'placa.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="16mm" height="32mm" viewBox="0 0 16 32"><path d="M0 0 H16 V32 H0 Z"/></svg>', 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await page.getByTestId('lista-vectori').locator('li').getByText('placa').click();
  await page.locator('[data-context="extensii.trimite-selectia"]').click();
  await expect(c.locator('#at-tipuri [data-fila="dinCvs2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(c.locator('#at-f-locasuri button')).toHaveText(['Solid', 'With sockets', 'Hollow, with tubes']);
  await c.locator('#at-f-locasuri [data-v="tuburi"]').click();
  await c.locator('#at-f-stifturi [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Shape from cvs2, 3.2 mm, with studs and a hollow underside');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('8 cells of 8 × 8 mm, only where they fit whole: the studs underneath sit between walls and tubes, as on a brick.');
  await expect(c.locator('#at-f-locasuri-info + p')).toHaveText(/^The underside of a LEGO brick, under the 8 × 8 mm cells/);
  await grosime(c, '3');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('The shape is too thin for a hollow underside: it needs at least 3.1 mm.');
  await expect(c.locator('#at-avert')).toContainText('The shape is too thin for a hollow underside: the hollow is at least 2.1 mm deep (the socket depth) with a 1 mm top above it, so the shape must be at least 3.1 mm thick.');
  await faraEroriInJurnal(page);
});
