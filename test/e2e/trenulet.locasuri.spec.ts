import { test, expect, type FrameLocator, type Page } from '@playwright/test';
import { pachetTrenulet } from '../../scripts/construieste-trenulet.ts';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';

/**
 * Locașurile dedesubt pe forma din cvs2 (ADR 0289, felia 3.Cv), în aplicația construită, cu pachetul construit aici din
 * sursele lui: la „Din cvs2”, „Dedesubt: Plin / Cu locașuri” (implicit Plin); cu locașuri, numele piesei, numărul spus de
 * editor și „Se prinde cu” (locașurile, cu știfturile peste ele); grila comună; pe o formă prea subțire, niciun locaș, cu
 * grosimea cerută, și refăcut la o grosime nouă; fără locașuri, piesa de până acum (lista salvată fără câmpul nou); în engleză.
 * Valorile, pe hârtie: un dreptunghi de 16 × 32 mm are 8 locașuri (ca o placă 2 × 4); un locaș cere 2 · (2,5 + 0,8) = 6,6 mm,
 * deci un pătrat de 6,5 mm are un știft, dar niciun locaș; un locaș de 2,1 mm cere cel puțin 2,9 mm de formă.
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

test('„Dedesubt: Cu locașuri” pe un dreptunghi de 16 × 32 mm: 8 locașuri, sub știfturi; prea subțire, niciunul', async ({ page }) => {
  const c = await trimiteForma(page, 'placa', '<svg xmlns="http://www.w3.org/2000/svg" width="16mm" height="32mm" viewBox="0 0 16 32"><path d="M0 0 H16 V32 H0 Z"/></svg>');
  await expect(c.locator('#at-forma-info')).toHaveText('1 contur închis, 16 × 32 mm');
  // implicit, plin dedesubt: grila nu se arată, piesa nu se prinde de nimic
  await expect(c.locator('#at-f-locasuri [aria-pressed="true"]')).toHaveText('Plin');
  await expect(c.locator('#at-f-grila')).toHaveCount(0);
  await expect(c.locator('#at-prinde')).toBeHidden();
  // cu locașuri: grila se arată, centrată; 8 locașuri
  await c.locator('#at-f-locasuri [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,2 mm, cu locașuri');
  await expect(c.locator('#at-f-grila [aria-pressed="true"]')).toHaveText('Centrată pe formă');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('8 locașuri pe grila de 8 mm, doar unde încap întregi, cu 0,8 mm de material în jur.');
  await expect(c.locator('#at-prinde-are')).toHaveText('8 locașuri');
  // și știfturile, pe aceeași grilă: peste locașuri
  await c.locator('#at-f-stifturi [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,2 mm, cu știfturi și locașuri');
  await expect(c.locator('#at-prinde-are')).toHaveText('8 știfturi · 8 locașuri');
  await c.locator('#at-adauga').click();
  // prea subțire: niciun locaș, cu grosimea cerută, în editor și în avertismentul piesei
  await grosime(c, '2.8');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('Forma e prea subțire pentru locașuri: cere cel puțin 2,9 mm.');
  await expect(c.locator('#at-avert')).toContainText('Forma e prea subțire pentru locașuri: un locaș are 2,1 mm adâncime și cere 0,8 mm de material deasupra, deci forma trebuie să aibă cel puțin 2,9 mm.');
  await expect(c.locator('#at-prinde-are')).toHaveText('8 știfturi');
  await grosime(c, '2.9');
  await expect(c.locator('#at-prinde-are')).toHaveText('8 știfturi · 8 locașuri');
  // grila foii, pentru amândouă
  await c.locator('#at-f-grila [data-v="foaie"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 2,9 mm, cu știfturi și locașuri pe grila foii');
  // fără nimic: grila pleacă, iar piesa e cea de până acum
  await c.locator('#at-f-stifturi [data-v="nu"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 2,9 mm, cu locașuri pe grila foii');
  await c.locator('#at-f-locasuri [data-v="nu"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 2,9 mm');
  await expect(c.locator('#at-f-grila')).toHaveCount(0);
  await c.locator('#at-adauga').click();
  // în lista salvată: cea cu locașuri ține câmpul, cea fără nu (se adună cu o listă salvată de dinainte)
  await expect.poll(() => formeSalvate(page)).toEqual([['da', 'da', 1], [null, null, 1]]);
  await faraEroriInJurnal(page);
});

test('pe un pătrat de 6,5 mm încape un știft, dar niciun locaș (un locaș cere 6,6 mm)', async ({ page }) => {
  const c = await trimiteForma(page, 'patrat', '<svg xmlns="http://www.w3.org/2000/svg" width="6.5mm" height="6.5mm" viewBox="0 0 6.5 6.5"><path d="M0 0 H6.5 V6.5 H0 Z"/></svg>');
  await c.locator('#at-f-stifturi [data-v="da"]').click();
  await c.locator('#at-f-locasuri [data-v="da"]').click();
  await expect(c.locator('#at-f-stifturi-info')).toHaveText('1 știft pe grila de 8 mm, doar unde încap întregi, cu 0,8 mm de material în jur.');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('Niciun locaș nu încape sub formă.');
  await expect(c.locator('#at-avert')).toContainText('Niciun locaș nu încape sub formă: un locaș cere un loc de 6,6 mm, cu 0,8 mm de material în jur.');
  await expect(c.locator('#at-prinde-are')).toHaveText('1 știft');
  await faraEroriInJurnal(page);
});

test('în engleză: „Underside: With sockets”, numele, numărul și grosimea cerută', async ({ page }) => {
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
  await c.locator('#at-f-locasuri [data-v="da"]').click();
  await c.locator('#at-f-stifturi [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Shape from cvs2, 3.2 mm, with studs and sockets');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('8 sockets on the 8 mm grid, only where they fit whole, with 0.8 mm of material around them.');
  await expect(c.locator('#at-f-locasuri-info + p')).toHaveText(/^Round sockets in the bottom face, on the same grid as the studs/);
  await c.locator('#at-f-grila [data-v="foaie"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Shape from cvs2, 3.2 mm, with studs and sockets on the sheet grid');
  await grosime(c, '2.8');
  await expect(c.locator('#at-f-locasuri-info')).toHaveText('The shape is too thin for sockets: it needs at least 2.9 mm.');
  await expect(c.locator('#at-avert')).toContainText('The shape is too thin for sockets: a socket is 2.1 mm deep and needs 0.8 mm of material above it, so the shape must be at least 2.9 mm thick.');
  await faraEroriInJurnal(page);
});
