import { test, expect, type Locator, type Page } from '@playwright/test';

/**
 * Opțiunile tăierii și ale legării cu două file deschise în același browser (felia 3.Bz-2, aceeași scăpare ca a celorlalte setări,
 * 3.Bz): se citeau din browser o singură dată pe filă și se țineau în memorie. O schimbare făcută într-o filă nu ajungea în
 * cealaltă, care tăia sau lega cu opțiunile ei vechi; legarea scria întregi opțiunile vechi peste cele noi, iar tăierea scria
 * pasul, înălțimea și raza îmbinării vechi odată cu modelul. Aici: a doua filă are panoul deschis de dinainte (a citit
 * opțiunile), prima schimbă câteva, a doua le vede fără reîncărcare, apoi schimbă alta, iar în browser rămân toate. Fiecare filă
 * are proiectul ei (opțiunile sunt ale browserului, pentru toate proiectele): cu același proiect, a doua filă ar fi doar de
 * citit, iar panoul Taie ar fi oprit.
 */
test.use({ locale: 'ro-RO', viewport: { width: 1400, height: 900 } });

const tinut = (page: Page, cheie: string): Promise<unknown> => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null') as unknown, cheie);

/** Proiectul celeilalte file: alt proiect decât al primei, deci amândouă se pot scrie. */
const ALT_PROIECT = '/#proiect=p0123456789ab';

/** O filă cu aplicația pornită (pe proiectul de la `adresa`) și panoul deschis din butonul lui din extensia barei. */
async function cuPanou(page: Page, adresa: string, buton: string, panou: Locator): Promise<void> {
  await page.goto(adresa);
  // Modulul editării pune uneltele în bară; abia apoi extensia barei are secțiunile lui.
  await expect(page.locator('.insula.bara [data-editare="lipire"]')).toBeVisible();
  await page.locator(`[data-editare="${buton}"]`).click();
  await expect(panou).toBeVisible();
}

test('Tăierea: îmbinarea aleasă într-o filă se vede în cealaltă; înălțimea schimbată acolo nu întoarce pasul; „Închide bucățile” scoasă acolo se vede aici', async ({ page, context }) => {
  const b = await context.newPage();
  const taiere = (p: Page, x: string): Locator => p.getByTestId('panou-taiere').locator(`[data-taiere="${x}"]`);
  await cuPanou(b, '/', 'taiere', b.getByTestId('panou-taiere'));
  await expect(taiere(b, 'inchide')).toBeChecked();
  await expect(taiere(b, 'imbinare')).toHaveValue('dreapta');
  await page.bringToFront();
  await cuPanou(page, ALT_PROIECT, 'taiere', page.getByTestId('panou-taiere'));
  await taiere(page, 'imbinare').selectOption('val');
  await taiere(page, 'imbinare-pas').fill('55');
  await expect(taiere(page, 'imbinare-pas')).toHaveValue('55');
  await b.bringToFront();
  await expect(taiere(b, 'imbinare')).toHaveValue('val');
  await expect(taiere(b, 'imbinare-pas')).toHaveValue('55');
  await taiere(b, 'imbinare-inaltime').fill('12');
  await expect.poll(() => tinut(b, 'cncvs2.taiere-imbinare')).toMatchObject({ imbinare: 'val', pas: 55, inaltime: 12 });
  await expect(taiere(page, 'imbinare-inaltime')).toHaveValue('12');
  await taiere(b, 'inchide').uncheck();
  await expect(taiere(page, 'inchide')).not.toBeChecked();
  await expect(taiere(page, 'imbinare')).toBeDisabled();
});

test('Legarea: golul și lipirea schimbate într-o filă se văd în cealaltă, în panou; capetele schimbate acolo nu le întorc', async ({ page, context }) => {
  const b = await context.newPage();
  const legare = (p: Page, x: string): Locator => p.getByTestId('panou-legare').locator(`[data-legare="${x}"]`);
  await cuPanou(b, '/', 'optiuni-legare', b.getByTestId('panou-legare'));
  await expect(legare(b, 'gol-linie')).toHaveAttribute('aria-checked', 'true');
  await expect(legare(b, 'toleranta')).toHaveValue('0,01');
  await page.bringToFront();
  await cuPanou(page, ALT_PROIECT, 'optiuni-legare', page.getByTestId('panou-legare'));
  await legare(page, 'gol-lipire').click();
  await legare(page, 'toleranta').fill('0,5');
  await b.bringToFront();
  await expect(legare(b, 'gol-lipire')).toHaveAttribute('aria-checked', 'true');
  await expect(legare(b, 'toleranta')).toHaveValue('0,5');
  await legare(b, 'capete-mijloc').click();
  expect(await tinut(b, 'cncvs2.legare')).toMatchObject({ gol: 'lipire', toleranta: 0.5, capete: 'mijloc' });
  await expect(legare(page, 'capete-mijloc')).toHaveAttribute('aria-checked', 'true');
});
