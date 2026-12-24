import { test, expect, type Page } from '@playwright/test';
import { impacheteaza, scrieZip } from '../../scripts/impacheteaza-extensie.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import { biblioteca, deschideBiblioteca, inchideBiblioteca, paginaInstalatei } from './ajutor-biblioteca.ts';
import { clicCareInchideCadrul, clicDupaReaparitie } from './ajutor-extensii.ts';
import { eroriJurnal } from './ajutor-jurnal.ts';
import { adauga } from './ajutor-panza.ts';

/**
 * Extensiile (ADR 0127, felia 3.Xa), în Edge, cu extensia de probă `extensii/salut`, împachetată aici:
 * - instalarea din fișier, cu confirmarea; meniul de lângă marcă; fereastra extensiei (ADR 0160 §A), cu Proiectarea acoperită
 *   (o comandă a desenului din paletă întoarce la ea); ce primește extensia (limba, tema, fișierul pachetului, stilurile ca
 *   foi construite);
 * - izolarea, încercată din cadru (pagina lui cvs2, stocarea, rețeaua, portul) și din afara lui; serviciul cerut, refuzat;
 *   eroarea extensiei în jurnalul local; închiderea cu × (pe filă) și din extensie; păstrarea după reîncărcare; scoaterea;
 * - instalarea de la o adresă (o gazdă servită de Playwright), descărcarea căzută spusă omului, un pachet stricat refuzat cu
 *   motivul lui, linkul de instalare (`#instaleaza=`) cu versiunea nouă, care o înlocuiește pe cea veche.
 */
test.use({ locale: 'ro-RO' });

const SALUT = impacheteaza('extensii/salut').octeti;

/** Același pachet, cu manifestul schimbat (versiunea, o amprentă stricată). */
async function varianta(schimba: (m: Record<string, unknown>) => void): Promise<Buffer> {
  const z = await citesteZip(SALUT, { fisiere: 16, octetiFisier: 1 << 20, octetiTotal: 1 << 22 });
  if (!z.ok) throw new Error('pachetul de probă nu se citește');
  return Buffer.from(scrieZip(z.intrari.map((i) => {
    if (i.nume !== 'extensie.json') return i;
    const m = JSON.parse(new TextDecoder().decode(i.octeti)) as Record<string, unknown>;
    schimba(m);
    return { nume: i.nume, octeti: new TextEncoder().encode(JSON.stringify(m)) };
  })));
}

const meniul = async (page: Page) => {
  await page.locator('[data-extensii="buton"]').click();
  const m = page.getByTestId('meniu-extensii');
  await expect(m).toBeVisible();
  return m;
};
const cadru = (page: Page) => page.frameLocator('iframe.cadru-extensie');
const forme = (page: Page) => page.getByTestId('lista-vectori').locator('button[data-instanta]');

test('din fișier: confirmarea, meniul, fereastra izolată peste Proiectare, ×, reîncărcarea, scoaterea', async ({ page }) => {
  await page.goto('/');
  await expect((await meniul(page)).locator('.meniu-extensii-cap')).toContainText('Nicio extensie instalată încă');
  await page.getByTestId('meniu-extensii').locator('[data-extensii="biblioteca"]').focus();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('meniu-extensii')).toHaveCount(0);

  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-1.0.0.zip', mimeType: 'application/zip', buffer: Buffer.from(SALUT) });
  const dialog = page.getByTestId('extensii-instalare');
  // Fereastra de confirmare (ADR 0231 §B.3): numele în titlu, de unde vine, ce poate face ca listă, izolarea, butoanele.
  await expect(dialog.locator('h2')).toHaveText('Instalezi „Salut”?');
  await expect(page.getByTestId('extensii-despre')).toHaveText(/^1\.0\.0 · din fișierul salut-1\.0\.0\.zip · 3 fișiere, [\d,]+ kB$/);
  await expect(page.getByTestId('extensii-din-afara')).toHaveText('Vine din afara bibliotecii cvs2: instaleaz-o doar dacă știi de unde e.');
  await expect(dialog.locator('h3')).toHaveText(['Ce poate face']);
  await expect(page.getByTestId('extensii-permisiuni').locator('li')).toHaveText(['Datele în browser își ține datele în browserul acesta (cel mult 16 MB)']);
  await expect(page.getByTestId('extensii-izolare')).toHaveText('Rulează izolată: poate doar ce scrie mai sus. Nu-ți vede desenul, proiectele, adresa sau parola și nu ajunge singură la mașină. Browserul nu-i poate opri însă legăturile directe între browsere (WebRTC), deci instalează doar extensii în care ai încredere.');
  // Fără semn în pachet, piesa de puzzle; întâi gestul, apoi Renunță.
  await expect(dialog.locator('.confirmare-cap [data-fara-semn]')).toBeVisible();
  await expect(dialog.locator('.butoane button')).toHaveText(['Instalează', 'Renunță']);
  await expect(page.locator('.aplicatie')).toHaveAttribute('inert', '');
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(dialog).toHaveCount(0);

  await adauga(page, 'dreptunghi');
  await adauga(page, 'dreptunghi');
  await expect(forme(page)).toHaveCount(2);
  // Un rând nealeas din lista vectorilor: alegerea din listă merge direct la acțiunile documentului (fără bara sau paletă).
  const nealeasa = await page.getByTestId('lista-vectori').locator('button[data-instanta][aria-pressed="false"]').first().getAttribute('data-instanta');
  const randul = page.getByTestId('lista-vectori').locator(`button[data-instanta="${nealeasa ?? ''}"]`);
  await (await meniul(page)).locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit');
  await expect(page.getByTestId('extensie-deschisa')).toHaveText('Salut');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');
  await expect(page.locator('.lucru')).toHaveCSS('visibility', 'hidden');

  const c = cadru(page);
  await expect(c.locator('[data-salut="titlu"]')).toHaveText('Salut din extensie');
  await expect(c.locator('[data-salut="limba"]')).toHaveText('Limba: română');
  await expect(c.locator('[data-salut="fisier"]')).toHaveText('Fișierul pachetului: Un fișier al pachetului, citit prin host.fisier().');
  await expect(c.locator('[data-salut="tema"]')).toContainText('Variabilele temei primite: 16');
  // Stilurile pachetului (salut.css), puse ca foi construite: CSP-ul moștenit nu le oprește.
  await expect(c.locator('body')).toHaveCSS('padding-top', '24px');
  // Stocarea extensiei (ADR 0128): deschiderile numărate; peste plafon, refuzul.
  await expect(c.locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 1');
  await c.locator('[data-salut="prea-mult"]').click();
  await expect(c.locator('[data-proba="stocare"]')).toHaveText('stocare: stocare:plin');

  // Izolarea, din cadru: nimic din cvs2 și nicio rețea.
  await c.locator('[data-salut="izolare"]').click();
  // WebRTC trece de CSP (Chromium nu știe `webrtc 'block'`): limita e spusă la instalare (felia 3.Bu, ADR 0154). Dacă browserul
  // începe să-l oprească, proba cade, iar fraza instalării se poate scurta.
  await expect(c.locator('[data-proba]')).toHaveText(['pagina: refuzat', 'localStorage: refuzat', 'indexedDB: refuzat', 'retea: refuzat', 'serial: refuzat', 'webrtc: PERMIS']);
  await c.locator('[data-salut="serviciu"]').click();
  // Senderul există (ADR 0160), dar „Salut” nu i-a cerut permisiunea.
  await expect(c.locator('[data-proba="serviciu"]')).toHaveText('masina: masina:permisiune');
  // Un serviciu pe care gazda nu-l are: refuzul ajunge la extensie (felia 3.Bs: E02 și E02b din `3.Xa.py` trec fără el).
  await c.locator('[data-salut="necunoscut"]').click();
  await expect(c.locator('[data-proba="necunoscut"]')).toHaveText('nimic.x: serviciu-necunoscut:nimic.x');
  await c.locator('[data-salut="descarca"]').click();
  await expect(c.locator('[data-proba="descarcari"]')).toHaveText('descarcari: descarcari:permisiune');
  const sandbox = await page.locator('iframe.cadru-extensie').getAttribute('sandbox');
  expect(sandbox).toBe('allow-scripts');

  // Fereastra extensiei acoperă Proiectarea, ca Mașina (ADR 0132 §3): docurile sunt inerte; tema nouă ajunge și în cadru; o
  // comandă a desenului din paletă întoarce întâi la Proiectare, unde se face, iar cadrul rămâne pornit.
  await expect(page.locator('.doc-stanga')).toHaveAttribute('inert', '');
  const temaInainte = await c.locator('[data-salut="tema"]').textContent();
  await page.locator('[data-actiune="vedere.tema"]').click();
  await page.locator('[data-actiune="vedere.tema"]').click();
  await expect(c.locator('[data-salut="tema"]')).not.toHaveText(temaInainte ?? '');
  await page.locator('[data-actiune="vedere.paleta"]').click();
  await page.locator('[id="paleta-document.adauga-dreptunghi"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await expect(forme(page)).toHaveCount(3);
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(1);
  await page.locator('[data-extensii="fila"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');

  // Eroarea extensiei ajunge în jurnalul local, cu id-ul ei (primul clic în cadru după ce fereastra lui reapare).
  await clicDupaReaparitie(page, '[data-salut="eroare"]');
  await expect.poll(async () => (await eroriJurnal(page)).map((x) => x.mesaj)).toEqual([expect.stringContaining('extensia salut: eroare de probă din extensie')]);

  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0);
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
  await expect(page.locator('[data-extensii="fila"]')).toHaveCount(0);
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await expect(page.locator('.lucru')).toHaveCSS('visibility', 'visible');
  await randul.click();
  await expect(randul).toHaveAttribute('aria-pressed', 'true');
  await adauga(page, 'dreptunghi');
  await expect(forme(page)).toHaveCount(4);

  // Din extensie: host.inchide(); deschiderea a doua e numărată.
  await (await meniul(page)).locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 2');
  await clicCareInchideCadrul(page, '[data-salut="inchide"]');
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0);

  // După reîncărcare, extensia și datele ei sunt tot acolo; din gestionare se scoate, cu datele ei.
  await page.reload();
  await expect((await meniul(page)).locator('[data-extensii="deschide"]')).toHaveText(['Salut1.0.0']);
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"]').click();
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 3');
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  // În bibliotecă, la „Instalate”: pagina extensiei, cu sursa și datele ei; de aici se scoate.
  const p = await paginaInstalatei(page, 'salut');
  await expect(p.getByTestId('pagina-sursa')).toHaveText(/^de la salut-1\.0\.0\.zip, [\d.]+ · datele ei: sub 1 kB$/);
  await expect(p.getByTestId('pagina-stare')).toHaveText('Instalată din afara bibliotecii');
  await expect(p.locator('.pagina-cap [data-semn]')).toHaveCount(1);
  // „Scoate” întreabă întâi și spune ce se pierde (ADR 0231 §B.4); Escape și „Păstrează” se întorc la pagină.
  await p.locator('[data-extensii="pagina-scoate"]').click();
  const intrebare = page.getByTestId('extensii-scoatere');
  await expect(intrebare.locator('h2')).toHaveText('Scoți „Salut”?');
  await expect(page.getByTestId('extensii-scoatere-text')).toHaveText(
    '„Salut” se șterge din browserul acesta. Se șterg și datele ei (sub 1 kB): nu se pot aduce înapoi.');
  await expect(intrebare.locator('[data-extensii="scoate-pastreaza"]')).toBeFocused();
  await expect(biblioteca(page)).toHaveAttribute('inert', '');
  // Gestul care șterge nu arată ca un gest obișnuit: roșul temei, nu accentul (mausul dat la o parte: sub el, butonul e mai închis).
  await page.mouse.move(0, 0);
  const culori = await intrebare.locator('[data-extensii="scoate-confirma"]').evaluate((e) => {
    const martor = document.createElement('span');
    martor.style.background = 'var(--rosu)';
    e.append(martor);
    const rosu = getComputedStyle(martor).backgroundColor;
    martor.remove();
    return { buton: getComputedStyle(e).backgroundColor, rosu };
  });
  expect(culori.buton).toBe(culori.rosu);
  await page.keyboard.press('Escape');
  await expect(intrebare).toHaveCount(0);
  await expect(biblioteca(page)).toBeVisible();
  await expect(p.locator('[data-extensii="pagina-scoate"]')).toBeFocused();
  await p.locator('[data-extensii="pagina-scoate"]').click();
  await intrebare.locator('[data-extensii="scoate-pastreaza"]').click();
  await expect(biblioteca(page).locator('[role="tab"]').nth(1)).toHaveText('Instalate · 1');
  await p.locator('[data-extensii="pagina-scoate"]').click();
  await intrebare.locator('[data-extensii="scoate-confirma"]').click();
  await expect(page.getByTestId('biblioteca-lista')).toContainText('Nicio extensie instalată încă');
  await expect(biblioteca(page).locator('[role="tab"]').nth(1)).toHaveText('Instalate · 0');
  await inchideBiblioteca(page);
  await expect((await meniul(page)).locator('[data-extensii="deschide"]')).toHaveCount(0);

  // Instalată din nou, numără de la 1: scoaterea i-a șters datele.
  await page.keyboard.press('Escape');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-1.0.0.zip', mimeType: 'application/zip', buffer: Buffer.from(SALUT) });
  await page.locator('[data-extensii="instaleaza"]').click();
  await (await meniul(page)).locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 1');
});

test('un clic care nu ajunge la butonul de închidere din cadru (primul, înghițit, ca în completul de pe main din 24.11) nu lasă proba agățată: ajutorul îl repetă', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-1.0.0.zip', mimeType: 'application/zip', buffer: Buffer.from(SALUT) });
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  await (await meniul(page)).locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit');
  // Primul clic pe „Închide” e oprit înainte să ajungă la extensie, o singură dată: ce s-a văzut în CI (cadrul rămas deschis).
  await cadru(page).locator('[data-salut="inchide"]').evaluate((b) => {
    b.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); b.setAttribute('data-clic-inghitit', ''); }, { capture: true, once: true });
  });
  await clicCareInchideCadrul(page, '[data-salut="inchide"]');
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0);
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
  expect(await eroriJurnal(page)).toEqual([]);
});

test('plafonul stocării ține și la scrieri trimise deodată: din 20 de valori de 1 MB, încap 15 în 16 MB (felia 3.Bu)', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-extensii="buton"]')).toBeVisible();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-1.0.0.zip', mimeType: 'application/zip', buffer: Buffer.from(SALUT) });
  await page.locator('[data-extensii="instaleaza"]').click();
  await (await meniul(page)).locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: 1');
  await cadru(page).locator('[data-salut="deodata"]').click();
  await expect(cadru(page).locator('[data-proba="deodata"]')).toHaveText('deodata: 15/20, ținute 15', { timeout: 20_000 });
});

test('fără permisiunea stocării, extensia nu-și poate ține datele; fereastra instalării spune că nu cere nimic', async ({ page }) => {
  const fara = await varianta((m) => { m.permisiuni = []; });
  await page.goto('/');
  await expect(page.locator('[data-extensii="buton"]')).toBeVisible();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'salut-fara.zip', mimeType: 'application/zip', buffer: fara });
  await expect(page.getByTestId('extensii-permisiuni')).toHaveText('Nu cere nimic în plus: doar spațiul ei.');
  await page.locator('[data-extensii="instaleaza"]').click();
  await (await meniul(page)).locator('[data-extensii="deschide"][data-id="salut"]').click();
  await expect(cadru(page).locator('[data-salut="deschideri"]')).toHaveText('Deschideri: stocare:permisiune');
});

test('de la adresă și prin link: descărcarea căzută spusă, pachet stricat refuzat cu motivul, versiunea nouă o înlocuiește pe cea veche', async ({ page }) => {
  const v11 = await varianta((m) => { m.versiune = '1.1.0'; });
  const stricat = await varianta((m) => { (m.fisiere as Record<string, string>)['salut.txt'] = '0'.repeat(64); });
  const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/zip' };
  await page.route('https://extensii.test/**', (r) => {
    const cale = new URL(r.request().url()).pathname;
    if (cale === '/salut.zip') return r.fulfill({ headers: cors, body: Buffer.from(SALUT) });
    if (cale === '/salut-1.1.0.zip') return r.fulfill({ headers: cors, body: v11 });
    if (cale === '/stricat.zip') return r.fulfill({ headers: cors, body: stricat });
    // Playwright ocolește CORS-ul la `fulfill`; o gazdă fără CORS dă în browser aceeași respingere a lui `fetch` ca o cădere.
    if (cale === '/cazuta.zip') return r.abort('failed');
    return r.fulfill({ status: 404, headers: cors, body: '' });
  });
  await page.goto('/');

  const adresa = async (url: string): Promise<void> => {
    await (await deschideBiblioteca(page)).locator('[data-extensii="din-adresa"]').click();
    await page.locator('[data-extensii="adresa"]').fill(url);
    await page.locator('[data-extensii="descarca"]').click();
  };
  await adresa('http://extensii.test/salut.zip');
  await expect(page.getByTestId('extensii-adresa-eroare')).toHaveText('Scrie o adresă HTTPS.');
  await page.locator('[data-extensii="adresa"]').fill('https://extensii.test/cazuta.zip');
  await page.locator('[data-extensii="descarca"]').click();
  // Mesajele pe înțeles (ADR 0231 §B.5): fără textul browserului („Failed to fetch”) și fără „CORS”.
  await expect(page.getByTestId('extensii-adresa-eroare')).toHaveText(
    'Descărcarea n-a mers. Verifică adresa și legătura la internet. Dacă gazda nu lasă alte pagini să descarce de la ea, descarcă tu fișierul și instalează-l din fișier.');
  await page.locator('[data-extensii="adresa"]').fill('https://extensii.test/lipseste.zip');
  await page.locator('[data-extensii="descarca"]').click();
  await expect(page.getByTestId('extensii-adresa-eroare')).toHaveText('Serverul n-a trimis pachetul (răspunsul 404). Verifică adresa.');
  await page.locator('[data-extensii="adresa"]').fill('https://extensii.test/stricat.zip');
  await page.locator('[data-extensii="descarca"]').click();
  await expect(page.getByTestId('extensii-refuz')).toHaveAttribute('data-motiv', 'amprenta');
  // Fereastra refuzului (ADR 0232 §A.4): ce s-a întâmplat, de la ce adresă, de ce, și drumul înapoi la adresă.
  await expect(page.getByTestId('extensii-instalare').locator('h2')).toHaveText('Pachetul nu se poate instala');
  await expect(page.getByTestId('extensii-refuz-sursa')).toHaveText('https://extensii.test/stricat.zip');
  await expect(page.getByTestId('extensii-refuz')).toHaveText(
    'Un fișier a fost schimbat după împachetare (SHA-256). Cere pachetul din nou. (salut.txt)',
  );
  await expect(page.getByTestId('extensii-instalare').locator('.butoane button')).toHaveText(['Altă adresă…', 'Închide']);
  await page.locator('[data-extensii="alta-adresa"]').click();
  await expect(page.locator('[data-extensii="adresa"]')).toHaveValue('https://extensii.test/stricat.zip');
  await page.locator('[data-extensii="renunta"]').click();

  await adresa('https://extensii.test/salut.zip');
  await expect(page.getByTestId('extensii-instalare').locator('h2')).toHaveText('Instalezi „Salut”?');
  await expect(page.getByTestId('extensii-despre')).toHaveText(/^1\.0\.0 · de la https:\/\/extensii\.test\/salut\.zip · 3 fișiere, [\d,]+ kB$/);
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);

  // Linkul: fereastra adresei, completată; nimic descărcat fără clic; ancora ștearsă din adresă.
  const cerute: string[] = [];
  page.on('request', (r) => { if (r.url().startsWith('https://extensii.test/')) cerute.push(r.url()); });
  // O încărcare nouă a aplicației din link (ca un clic venit din altă pagină).
  await page.goto('about:blank');
  await page.goto(`/#instaleaza=${encodeURIComponent('https://extensii.test/salut-1.1.0.zip')}`);
  await expect(page.getByTestId('extensii-adresa')).toContainText('Un link cere instalarea unei extensii');
  await expect(page.locator('[data-extensii="adresa"]')).toHaveValue('https://extensii.test/salut-1.1.0.zip');
  expect(new URL(page.url()).hash).toBe('');
  expect(cerute).toEqual([]);
  await page.locator('[data-extensii="descarca"]').click();
  await expect(page.getByTestId('extensii-inlocuieste')).toHaveText('Înlocuiește versiunea 1.0.0, instalată acum.');
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect((await meniul(page)).locator('[data-extensii="deschide"]')).toHaveText(['Salut1.1.0']);
});

test('un fișier care nu e pachet se refuză cu motivul lui, fără nicio scriere', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-extensii="buton"]')).toBeVisible();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'nu.zip', mimeType: 'application/zip', buffer: Buffer.from('nu e o arhivă') });
  await expect(page.getByTestId('extensii-refuz')).toHaveText('Fișierul nu e o arhivă .zip.');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  await expect((await meniul(page)).locator('[data-extensii="deschide"]')).toHaveCount(0);
  await page.keyboard.press('Escape');

  // Linkul lipit în fila deschisă: doar ancora se schimbă, fără reîncărcare; fereastra adresei vine la fel.
  await page.evaluate(() => { location.hash = `#instaleaza=${encodeURIComponent('https://extensii.test/salut.zip')}`; });
  await expect(page.locator('[data-extensii="adresa"]')).toHaveValue('https://extensii.test/salut.zip');
  expect(new URL(page.url()).hash).toBe('');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('extensii-adresa')).toHaveCount(0);
});
