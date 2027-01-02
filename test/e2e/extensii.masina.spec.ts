import { test, expect, type Page } from '@playwright/test';
import { impacheteaza } from '../../scripts/impacheteaza-extensie.ts';
import { clicDupaReaparitie } from './ajutor-extensii.ts';
import { pornesteControler, type ControlerWebSocket } from './controlerWebSocket.ts';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';
import { adauga } from './ajutor-panza.ts';

/**
 * Fereastra extensiei și senderul prin `HostApi` (ADR 0160, felia 3.Xc), în Edge, cu extensia de probă `extensii/proba-masina`:
 * - fereastra: fila cu numele, după Proiectare și Mașina, apăsată; altă fereastră o ascunde, iar cadrul își păstrează
 *   pagina; nu se ține după reîncărcare; F1 deschide capitolul extensiilor; × o închide;
 * - starea, la fiecare schimbare (și fără fereastra Mașina: neconectată); încărcarea verificată ca „Fișier…”: numele, programul
 *   fără WCS (cu linia), cel bun, arătat în fereastra Mașina „de la” extensie;
 * - pornirea cu confirmarea omului: fereastra lui cvs2 peste tot, „Pornește” oprit o secundă, focusul pe „Nu”, Escape = „Nu”,
 *   alt program refuzat cât așteaptă; pauza, direct; reluarea, cu confirmarea ei; oprirea, direct;
 * - lucrarea trimisă: dialogul primirii, cu originea extensiei, „Nu” și „Primește”, apoi „Lucrarea primită” în fereastra
 *   Mașina; una fără forma protocolului, refuzată fără dialog;
 * - pe live, senderul e refuzat extensiei, iar starea nu ajunge la ea.
 */
test.use({ locale: 'ro-RO' });

const PROBA = Buffer.from(impacheteaza('extensii/proba-masina').octeti);
const cadru = (page: Page) => page.frameLocator('iframe.cadru-extensie');
const apasa = (page: Page, id: string) => cadru(page).locator(`[data-proba-masina="${id}"]`).click();
const rezultat = (page: Page, id: string) => cadru(page).locator(`[data-rezultat="${id}"]`).last();
const stare = (page: Page) => cadru(page).locator('[data-proba="stare"]');
/**
 * Un program care se oprește pe o eroare: G7 nu e un cod GRBL, deci controlerul răspunde `error:20` pe linia 4, iar lucrarea
 * stă suspendată (pornită, neterminată), cu punctul de reluare ținut.
 */
const EROARE = 'G90\nG54\nG0 X1\nG7\nG0 X2\n';
/** Refuzul pornirii când planul contului n-o mai include (felia 3.Bu-4). */
const FARA_PLAN = 'Planul contului tău nu include pornirea unei lucrări.';
/**
 * Planul contului expiră acum, cu pagina deschisă: contul ținut, fără pornirea lucrărilor, scris în browser și anunțat ca dintr-o
 * altă filă (evenimentul `storage`, pe care aplicația îl ascultă). Fereastra Mașina, montată, își arată nota „fără plan”.
 */
async function expiraPlanul(page: Page): Promise<void> {
  await page.evaluate(() => {
    const capabilitati = ['desen', 'cam', 'export-vectori'];
    localStorage.setItem('cncvs2.cont', JSON.stringify({
      uid: 'u1', email: 'ana@exemplu.ro', nume: 'Ana', drept: { plan: 'expirat', capabilitati, pana: null, calculatLa: Date.now(), zileOffline: 7 },
    }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'cncvs2.cont' }));
  });
  await expect(page.locator('[data-masina="fara-plan"]')).toHaveCount(1);
}
/** Planul revine (contul ieșit, anunțat ca dintr-o altă filă): fără cont, pornirea e permisă; nota „fără plan” pleacă. */
async function revinePlanul(page: Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.removeItem('cncvs2.cont');
    window.dispatchEvent(new StorageEvent('storage', { key: 'cncvs2.cont' }));
  });
  await expect(page.locator('[data-masina="fara-plan"]')).toHaveCount(0);
}
/** Motivul butoanelor care încarcă un program, cât lucrarea e pornită și neterminată (felia 3.Bu-3). */
const LUCRARE_PORNITA = 'O lucrare e pornită și neterminată: alt program se încarcă după ce se termină sau după Oprește.';

async function instaleaza(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'proba-masina-1.0.0.zip', mimeType: 'application/zip', buffer: PROBA });
  await expect(page.getByTestId('extensii-permisiuni').locator('li')).toHaveText(
    ['Mașina încarcă programe, le pornește sau le reia doar după confirmarea ta, pune pauză și oprește lucrarea'],
  );
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
}
async function deschide(page: Page): Promise<void> {
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="proba-masina"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit');
}

test('fereastra extensiei: fila cu numele; altă fereastră o ascunde, cu pagina păstrată; F1; nu se ține; × o închide', async ({ page }) => {
  await instaleaza(page);
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await deschide(page);
  const fila = page.locator('[data-extensii="fila"]');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');
  await expect(fila).toHaveText('Proba senderului');
  await expect(fila).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('[data-actiune="vedere.proiectare"]')).not.toHaveAttribute('aria-current');
  await expect(page.locator('.lucru')).toHaveCSS('visibility', 'hidden');
  await expect(page.locator('.doc-stanga')).toHaveAttribute('inert', '');
  // Fără fereastra Mașina deschisă vreodată nu există sesiune: neconectată, fără program.
  await expect(stare(page)).toHaveText('neconectată · liber · — · —');
  await apasa(page, 'stare');
  await expect(rezultat(page, 'stare')).toHaveText('stare: "liber"');

  await page.locator('[data-actiune="vedere.proiectare"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await expect(page.locator('.fereastra-extensie')).toBeHidden();
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(1);
  await expect(fila).not.toHaveAttribute('aria-current');
  await fila.click();
  await expect(page.locator('.fereastra-extensie')).toBeVisible();
  await expect(rezultat(page, 'stare')).toHaveText('stare: "liber"');
  // F1, cu focusul în afara cadrului: capitolul extensiilor.
  await fila.focus();
  await page.keyboard.press('F1');
  await expect(page.getByTestId('manual-capitol').locator('h3')).toHaveText('Extensiile');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('manual')).toHaveCount(0);

  await page.reload();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await expect(fila).toHaveCount(0);
  await deschide(page);
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(fila).toHaveCount(0);
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await expect(page.locator('.lucru')).toHaveCSS('visibility', 'visible');
  await faraEroriInJurnal(page);
});

test('senderul: încărcarea verificată; pornirea și reluarea confirmate de om; pauza și oprirea direct', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  await apasa(page, 'incarca-nume');
  await expect(rezultat(page, 'incarca-nume')).toHaveText('incarca-nume: masina:nume');
  // Fereastra Mașina n-a fost deschisă: încărcarea o montează, ascunsă; „Fișier…” refuză programul fără WCS, cu linia.
  await apasa(page, 'incarca-rau');
  await expect(rezultat(page, 'incarca-rau')).toHaveText('incarca-rau: masina:program:fara-wcs:1');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');
  await apasa(page, 'porneste');
  await expect(rezultat(page, 'porneste')).toHaveText('porneste: masina:neconectat');

  // Conectarea rămâne în fereastra Mașina.
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('10');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-extensii="fila"]').click();
  await expect(stare(page)).toHaveText('conectată · liber · conectata · —');

  // primul clic în cadru după ce fereastra lui reapare
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await expect(stare(page)).toHaveText('conectată · pregatit · conectata · proba.nc');
  await expect(page.getByTestId('masina-program')).toContainText('proba.nc · 48 de linii');
  await expect(page.getByTestId('masina-program-de-la')).toHaveText('de la Proba senderului');

  // Pornirea: fereastra lui cvs2, peste tot; „Pornește” oprit o secundă, focusul pe „Nu”; Escape e „Nu”.
  await apasa(page, 'porneste');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toBeVisible();
  await expect(confirmare).toHaveAttribute('data-fel', 'porneste');
  await expect(page.locator('.aplicatie')).toHaveAttribute('inert', '');
  await expect(page.getByTestId('confirmare-masina-cere')).toHaveText('„Proba senderului” (extensie) cere să pornească pe mașină programul de mai jos.');
  await expect(page.getByTestId('confirmare-masina-program')).toContainText('proba.nc · 48 de linii');
  await expect(page.locator('[data-masina="confirma"]')).toBeDisabled();
  await expect(page.locator('[data-masina="confirma-renunta"]')).toBeFocused();
  // Cât așteaptă omul, extensia nu poate încărca alt program (clicul, dat din cod: cadrul e inert).
  await cadru(page).locator('[data-proba-masina="incarca"]').evaluate((b) => { (b as HTMLButtonElement).click(); });
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: masina:ocupat');
  await page.keyboard.press('Escape');
  await expect(confirmare).toHaveCount(0);
  await expect(rezultat(page, 'porneste')).toHaveText('porneste: masina:renuntat');
  await expect(page.locator('.aplicatie')).not.toHaveAttribute('inert');
  await expect(stare(page)).toHaveAttribute('data-faza', 'pregatit');

  await apasa(page, 'porneste');
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'porneste')).toHaveText('porneste: null');
  await expect(stare(page)).toHaveAttribute('data-fel', 'ruleaza');
  await expect(page.getByTestId('indicator-lucrare')).toHaveAttribute('data-fel', 'ruleaza');

  await apasa(page, 'pauza');
  await expect(rezultat(page, 'pauza')).toHaveText('pauza: null');
  await expect(stare(page)).toHaveAttribute('data-fel', 'pauza');
  // Reluarea e a unei lucrări pornite: cât mașina se mișcă (și în pauză), confirmarea nu se deschide singură, ci așteaptă în
  // banda extensiilor; „Vezi cererea” o deschide (poarta extensiilor, felia 3.Bu-9).
  const banda = page.getByTestId('extensii-banda').locator('[data-banda="confirmare"]');
  await apasa(page, 'reia');
  await expect(banda).toContainText('Proba senderului (extensie) îți cere confirmarea: reluarea lucrării.');
  await expect(confirmare).toHaveCount(0);
  await expect(page.locator('.aplicatie')).not.toHaveAttribute('inert');
  await banda.locator('[data-extensii="banda-deschide"]').click();
  await expect(banda).toHaveCount(0);
  await expect(confirmare).toHaveAttribute('data-fel', 'reia');
  await expect(confirmare).toContainText('Lucrarea stă în pauză: mașina continuă mișcarea de unde s-a oprit.');
  // Escape e „Nu” și cu focusul căzut pe pagină (ca după un clic pe textul ferestrei; 3.Ay): nimic nu se reia.
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); });
  expect(await page.evaluate(() => document.activeElement === document.body), 'focusul e pe pagină').toBe(true);
  await page.keyboard.press('Escape');
  await expect(confirmare).toHaveCount(0);
  await expect(rezultat(page, 'reia')).toHaveText('reia: masina:renuntat');
  await expect(stare(page)).toHaveAttribute('data-fel', 'pauza');
  await apasa(page, 'reia');
  await banda.locator('[data-extensii="banda-deschide"]').click();
  await expect(confirmare).toHaveAttribute('data-fel', 'reia');
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'reia')).toHaveText('reia: null');
  await expect(stare(page)).toHaveAttribute('data-fel', 'ruleaza');

  // Oprirea din pauză, cu frânarea încheiată (Hold:0): ca la GRBL, resetul nu pierde poziția, deci după banner mașina e
  // Idle. Oprită în mers, ar intra în ALARM:3 și pornirea ar aștepta deblocarea din fereastra Mașina (programul de probă
  // ține ~30 s la viteza 10, deci în mers ar fi mereu; 3.Bo-6).
  await apasa(page, 'pauza');
  await expect(page.getByTestId('masina-stare')).toHaveText('Hold:0');
  await apasa(page, 'opreste');
  await expect(rezultat(page, 'opreste')).toHaveText('opreste: null');
  await expect(stare(page)).toHaveAttribute('data-faza', 'pierdut');
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');

  // O extensie care cere pornirea și se închide: confirmarea ei pleacă odată cu ea, iar nimic nu pornește.
  // „pierdut” e faza fluxului după Oprește (motivul `oprit`), nu legătura. Primul Idle vine la ~200 ms și e deja de după reset,
  // dar nu e proaspăt: după banner sesiunea trimite `$G`, iar `ok`-ul lui face raportul vechi până la următorul, deci poarta se
  // deschide abia la ~400 ms. Cererea extensiei așteaptă raportul următor (cel mult o secundă; felia 3.Bu-13), deci trece din
  // prima, fără reluare.
  // Verificarea programului rulează într-un worker (felia 3.Bu-16), deci răspunsul poate întârzia cât pornește workerul: o
  // reluare ar fi alt text (un refuz), nu doar mai târziu.
  await apasa(page, 'incarca');
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]', { timeout: 10_000 });
  await expect(stare(page)).toHaveAttribute('data-faza', 'pregatit');
  // După Oprește, pornirea așteaptă bannerul resetului și un Idle proaspăt (ADR 0151, regula 12): butonul Pornește al
  // ferestrei Mașina (montată, ascunsă) spune când se poate; altfel extensia primește „fara-idle”, fără nicio întrebare.
  await expect(page.locator('[data-masina="start"]')).toBeEnabled({ timeout: 10_000 });
  await apasa(page, 'porneste-si-inchide');
  await expect(confirmare).toBeVisible();
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
  await expect(confirmare).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  await faraEroriInJurnal(page);
});

test('peste programul omului, extensia cere confirmarea; primul Pornește din fereastră pe programul ei întreabă, cu numele și amprenta (felia 3.Bu)', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('10');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  // Omul încarcă programul lui, din „Fișier…”.
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  await page.locator('[data-extensii="fila"]').click();

  // Extensia vrea să-l înlocuiască: fereastra lui cvs2 arată programul de acum și pe cel nou; Escape e „Nu”.
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'incarca');
  await expect(page.getByTestId('confirmare-masina-cere')).toHaveText('„Proba senderului” (extensie) vrea să înlocuiască programul pe care l-ai încărcat.');
  await expect(page.getByTestId('confirmare-masina-inlocuit')).toContainText('Acum: al-meu.nc · 3 linii');
  await expect(page.getByTestId('confirmare-masina-program')).toContainText('proba.nc · 48 de linii');
  await expect(page.locator('[data-masina="confirma"]')).toHaveText('Înlocuiește');
  await expect(page.locator('[data-masina="confirma-renunta"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(confirmare).toHaveCount(0);
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: masina:renuntat');
  await expect(stare(page)).toHaveText('conectată · pregatit · conectata · al-meu.nc');
  await apasa(page, 'incarca');
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await expect(stare(page)).toHaveText('conectată · pregatit · conectata · proba.nc');

  // Pornește din fereastra Mașina, pe programul venit de la extensie: întâi confirmarea, cu numele ei și amprenta.
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="start"]').click();
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  await expect(page.getByTestId('confirmare-masina-cere')).toHaveText('Programul de mai jos a venit de la „Proba senderului” (extensie). Verifică-l înainte de prima pornire.');
  await expect(page.getByTestId('confirmare-masina-program')).toContainText('proba.nc · 48 de linii');
  await expect(page.getByTestId('confirmare-masina-program').locator('[data-sha]')).toHaveAttribute('data-sha', /^[0-9a-f]{64}$/);
  await page.keyboard.press('Escape');
  await expect(confirmare).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  await page.locator('[data-masina="start"]').click();
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(page.getByTestId('indicator-lucrare')).toHaveAttribute('data-fel', 'ruleaza');
  await faraEroriInJurnal(page);
});

test('lucrarea trimisă: dialogul primirii, cu originea extensiei; apoi „Lucrarea primită” în fereastra Mașina', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  await apasa(page, 'trimite-rau');
  await expect(rezultat(page, 'trimite-rau')).toHaveText('trimite-rau: masina:lucrare');
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);

  await apasa(page, 'trimite');
  const dialog = page.getByTestId('dialog-lucrare');
  await expect(dialog).toBeVisible();
  // Extensia se declară altfel decât o știe cvs2 (`de_la.aplicatie`, scris de ea): dialogul arată ambele, cu originea instalată.
  await expect(page.getByTestId('lucrare-de-la')).toHaveText('Planificatorul de probă trimite „Placa de probă”, din extensia instalată „Proba senderului”.');
  await page.locator('[data-masina="lucrare-renunta"]').click();
  await expect(rezultat(page, 'trimite')).toHaveText('trimite: "renuntat"');

  await apasa(page, 'trimite');
  await page.locator('[data-masina="lucrare-primeste"]').click();
  await expect(rezultat(page, 'trimite')).toHaveText('trimite: ["proba_T1.nc"]');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  // „Lucrarea primită” spune extensia cum o știe cvs2 (numele ei instalat), nu ce a scris ea despre sine (felia 3.Bu-4).
  await expect(page.getByTestId('masina-primita')).toContainText('Lucrarea primită: „Placa de probă”, de la Proba senderului');
  await expect(page.locator('[data-masina="primit-fisier"] option')).toHaveText(['proba_T1.nc']);
  await expect(page.locator('[data-extensii="fila"]')).toHaveText('Proba senderului');
  // Cât o lucrare stă oprită pe o eroare, „Încarcă lucrarea” e oprit, cu motivul (felia 3.Bu-3): fluxul n-ar primi programul.
  await page.locator('[data-masina="viteza"]').selectOption('100');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await expect(page.locator('[data-masina="primit"]')).toBeEnabled();
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'eroare.nc', mimeType: 'text/plain', buffer: Buffer.from(EROARE, 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'suspendat', { timeout: 30_000 });
  await expect(page.locator('[data-masina="primit"]')).toBeDisabled();
  await expect(page.locator('[data-masina="primit"]')).toHaveAttribute('title', LUCRARE_PORNITA);
  await faraEroriInJurnal(page);
});

test('pe live, senderul e refuzat extensiei și starea nu ajunge la ea', async ({ page }) => {
  await page.context().route('**/config.json', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ instanta: 'live' }) }));
  await instaleaza(page);
  await expect(page.getByTestId('instanta')).toContainText('live');
  await deschide(page);
  await apasa(page, 'stare');
  await expect(rezultat(page, 'stare')).toHaveText('stare: masina:live');
  await apasa(page, 'trimite');
  await expect(rezultat(page, 'trimite')).toHaveText('trimite: masina:live');
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);
  await expect(stare(page)).toHaveText('—');
});

// Recenzia lui 3.Bu: prin WiFi, la primul Pornește din pagină, fereastra Mașina arată avertismentul căderii legăturii. Cât stătea
// deschis, extensia putea schimba programul, iar „Pornește oricum” trimitea pornirea direct, fără verificarea programului.
let ctl: ControlerWebSocket | null = null;
test.afterEach(async () => {
  await ctl?.inchide();
  ctl = null;
});
async function conecteazaWifi(page: Page): Promise<ControlerWebSocket> {
  const c = await pornesteControler();
  ctl = c;
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="conecteaza-wifi"]').click();
  await page.locator('[data-masina="wifi-alta"]').click();
  await page.locator('[data-masina="wifi-adresa"]').fill('127.0.0.1');
  await page.locator('[data-masina="wifi-port"]').fill(String(c.port));
  await page.locator('[data-masina="wifi-conecteaza"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  return c;
}

test('prin WiFi: „Da” la verificarea programului venit de la extensie ține loc de avertisment, iar pornirea vine pe loc (recenzia lui 3.Bu)', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  const c = await conecteazaWifi(page);
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="start"]').click();
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  // Fereastra confirmării arată avertismentul WiFi: după „Da”, nu mai vine al doilea, iar mașina pornește.
  await expect(confirmare).toContainText('WiFi');
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(page.getByTestId('indicator-lucrare')).toHaveAttribute('data-fel', 'ruleaza');
  await expect(page.getByTestId('masina-avertisment-wifi')).toHaveCount(0);
  await expect.poll(() => c.program().length).toBeGreaterThan(0);
});

test('prin WiFi: „Pornește oricum” verifică din nou programul; unul schimbat de extensie între timp cere confirmarea (recenzia lui 3.Bu)', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  const c = await conecteazaWifi(page);
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  // Cât stă deschis avertismentul, extensia înlocuiește programul (omul confirmă înlocuirea).
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'incarca');
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  await page.locator('[data-masina="start-wifi"]').click();
  // Nu pornește: programul de acum a venit de la extensie, deci întâi verificarea, cu numele ei și amprenta.
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  await expect(page.getByTestId('confirmare-masina-program')).toContainText('proba.nc · 48 de linii');
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  expect(c.program().length).toBe(0);
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(page.getByTestId('indicator-lucrare')).toHaveAttribute('data-fel', 'ruleaza');
});


test('prin WiFi: după „Da” la verificarea programului venit de la extensie, avertismentul ferestrei Mașina nu rămâne pe ecran cât rulează lucrarea (felia 3.Bu-3)', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  const c = await conecteazaWifi(page);
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  // Cât stă deschis avertismentul, extensia înlocuiește programul (omul confirmă înlocuirea).
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'incarca');
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await page.locator('[data-actiune="vedere.masina"]').click();
  // Omul apasă butonul principal Pornește (nu „Pornește oricum”): verificarea, cu avertismentul WiFi în ea; „Da” pornește.
  await page.locator('[data-masina="start"]').click();
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(page.getByTestId('indicator-lucrare')).toHaveAttribute('data-fel', 'ruleaza');
  await expect.poll(() => c.program().length).toBeGreaterThan(0);
  // Avertismentul, socotit văzut, se închide: „Pornește oricum” nu mai stă pe ecran cât rulează lucrarea (nici după ea).
  await expect(page.getByTestId('masina-avertisment-wifi')).toHaveCount(0);
});

test('o lucrare oprită pe o eroare: încărcarea unui program e oprită, cu motivul; un fișier ales oricum nu schimbă numele programului de pe ecran (felia 3.Bu-3)', async ({ page }) => {
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="export.gcode"]').click();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  await descarcare;
  await page.getByRole('button', { name: 'Închide' }).click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('100');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  const fisier = page.locator('[data-masina="fisier-ales"]');
  await fisier.setInputFiles({ name: 'eroare.nc', mimeType: 'text/plain', buffer: Buffer.from(EROARE, 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('eroare.nc · 5 linii');
  const sha = await page.locator('.masina-sha').getAttribute('data-sha');
  expect(sha).toMatch(/^[0-9a-f]{64}$/);
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'suspendat', { timeout: 30_000 });

  // Fluxul n-ar primi alt program acum: „Fișier…”, „Ultimul export” și rândul din paletă sunt oprite, cu motivul.
  for (const b of ['fisier', 'export']) {
    await expect(page.locator(`[data-masina="${b}"]`)).toBeDisabled();
    await expect(page.locator(`[data-masina="${b}"]`)).toHaveAttribute('title', LUCRARE_PORNITA);
  }
  // Motivul stă și la vedere, sub butoane (pe o tabletă, `title` nu se vede; felia 3.Bu-4).
  await expect(page.getByTestId('masina-motiv-incarcare')).toHaveText(LUCRARE_PORNITA);
  await page.keyboard.press('Control+k');
  const rand = page.locator('[id="paleta-masina.deschide-program"]');
  await expect(rand).toHaveAttribute('aria-disabled', 'true');
  await expect(rand).toContainText(LUCRARE_PORNITA);
  await page.keyboard.press('Escape');
  await expect(rand).toHaveCount(0);

  // Un fișier ales oricum (fereastra de alegere deschisă înainte): fluxul îl refuză, deci pe ecran rămâne programul care stă
  // în flux, cu numele și amprenta lui. Altfel, după Oprește, Pornește ar rula programul vechi sub numele celui nou.
  await fisier.setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X3\n', 'ascii') });
  await expect(page.getByTestId('masina-refuz')).toHaveText(LUCRARE_PORNITA);
  await expect(page.getByTestId('masina-program')).toContainText('eroare.nc · 5 linii');
  await expect(page.locator('.masina-sha')).toHaveAttribute('data-sha', sha ?? '');

  // Oprește încheie lucrarea (întreruptă): programul nou se poate încărca, cu numele lui.
  await page.locator('[data-masina="opreste"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pierdut');
  await expect(page.locator('[data-masina="fisier"]')).toBeEnabled();
  await expect(page.locator('[data-masina="export"]')).toBeEnabled();
  await expect(page.getByTestId('masina-motiv-incarcare')).toHaveCount(0);
  // Și motivul de sub butoane pleacă: lucrarea nu mai e pornită (felia 3.Bu-6).
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await fisier.setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X3\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await faraEroriInJurnal(page);
});

test('prin WiFi: „Pornește oricum” judecă planul contului; expirat cât stă deschis avertismentul, nu pornește nimic, iar fereastra spune de ce (felia 3.Bu-4)', async ({ page }) => {
  await page.goto('/');
  const c = await conecteazaWifi(page);
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  // Planul expiră cât stă deschisă caseta (fereastra Mașina rămâne montată, deci oricât): Pornește se oprește, caseta rămâne.
  await expiraPlanul(page);
  await expect(page.locator('[data-masina="start"]')).toBeDisabled();
  await page.locator('[data-masina="start-wifi"]').click();
  // Motivul, o singură dată: nota „fără plan”, anunțată acum (alertă), nu și a doua oară sub butoane (felia 3.Bu-5).
  const nota = page.locator('[data-masina="fara-plan"]');
  await expect(nota).toBeVisible();
  await expect(nota).toHaveAttribute('role', 'alert');
  await expect(nota).toContainText(FARA_PLAN);
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  // Nimic n-a plecat la controler (cât ar fi ajuns trei linii).
  await page.waitForTimeout(500);
  expect(c.program().length).toBe(0);
});

test('prin WiFi: după un „Pornește oricum” refuzat de plan, planul revine; primul Pornește arată din nou avertismentul, apoi lucrarea pornește și motivul pleacă (felia 3.Bu-5)', async ({ page }) => {
  await page.goto('/');
  const c = await conecteazaWifi(page);
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  await expiraPlanul(page);
  await page.locator('[data-masina="start-wifi"]').click();
  await expect(page.locator('[data-masina="fara-plan"]')).toHaveAttribute('role', 'alert');
  // Planul revine: nota pleacă, și nicio alertă cu motivul nu rămâne pe ecran.
  await revinePlanul(page);
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await expect(page.locator('[role="alert"]', { hasText: FARA_PLAN })).toHaveCount(0);
  // Expirat din nou, fără nicio pornire cerută: nota stă, dar nu se anunță (refuzurile de dinainte nu se mai socotesc).
  await expiraPlanul(page);
  await expect(page.locator('[data-masina="fara-plan"]')).not.toHaveAttribute('role', 'alert');
  await revinePlanul(page);
  // Pornirea nu plecase: avertismentul n-a fost socotit văzut, deci primul Pornește îl arată din nou, fără să pornească nimic.
  await expect(page.locator('[data-masina="start"]')).toBeEnabled();
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  await page.waitForTimeout(500);
  expect(c.program().length).toBe(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  // „Pornește oricum” pornește acum; caseta pleacă, iar o pornire următoare, pe aceeași pagină, nu mai întreabă.
  await page.locator('[data-masina="start-wifi"]').click();
  await expect.poll(() => c.program().length).toBeGreaterThan(0);
  await expect(page.getByTestId('masina-avertisment-wifi')).toHaveCount(0);
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'terminat', { timeout: 30_000 });
  const trimise = c.program().length;
  await page.locator('[data-masina="start"]').click();
  await expect.poll(() => c.program().length).toBeGreaterThan(trimise);
  await expect(page.getByTestId('masina-avertisment-wifi')).toHaveCount(0);
});

test('prin WiFi: avertismentul nu rămâne după Deconectează și nu reapare singur la o legătură nouă, spre altă mașină (felia 3.Bu-4)', async ({ page }) => {
  await page.goto('/');
  await conecteazaWifi(page);
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  await page.locator('[data-masina="deconecteaza"]').click();
  await expect(page.getByTestId('masina-conexiune')).toHaveText('Neconectat');
  await expect(page.getByTestId('masina-avertisment-wifi')).toHaveCount(0);
  // Altă mașină, prin WiFi: caseta, cu „Pornește oricum”, nu vine înapoi fără ca omul să fi apăsat Pornește.
  const alta = await pornesteControler();
  try {
    await page.locator('[data-masina="conecteaza-wifi"]').click();
    await page.locator('[data-masina="wifi-alta"]').click();
    await page.locator('[data-masina="wifi-adresa"]').fill('127.0.0.1');
    await page.locator('[data-masina="wifi-port"]').fill(String(alta.port));
    await page.locator('[data-masina="wifi-conecteaza"]').click();
    await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
    await expect(page.getByTestId('masina-conexiune')).toContainText(String(alta.port));
    await expect(page.getByTestId('masina-avertisment-wifi')).toHaveCount(0);
  } finally {
    await alta.inchide();
  }
});

test('o pornire cerută de extensie, cu planul expirat înainte de „Da”: nimic nu pornește, extensia primește motivul, iar fereastra Mașina îl spune (felia 3.Bu-4)', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('10');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await apasa(page, 'porneste');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'porneste');
  await expiraPlanul(page);
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'porneste')).toHaveText('porneste: masina:fara-capabilitate');
  await expect(stare(page)).toHaveAttribute('data-faza', 'pregatit');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.locator('[data-masina="fara-plan"]')).toHaveAttribute('role', 'alert');
  await expect(page.locator('[data-masina="fara-plan"]')).toContainText(FARA_PLAN);
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
});

test('o lucrare oprită la o pauză din program (M0): încărcarea e oprită, cu motivul la vedere; după Continuă și capăt, merge din nou (felia 3.Bu-4)', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('100');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  const fisier = page.locator('[data-masina="fisier-ales"]');
  await fisier.setInputFiles({ name: 'pauza.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\nM0\nG0 X2\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('pauza.nc · 5 linii');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'bariera', { timeout: 30_000 });
  await expect(page.locator('[data-masina="fisier"]')).toBeDisabled();
  await expect(page.getByTestId('masina-motiv-incarcare')).toHaveText(LUCRARE_PORNITA);
  await fisier.setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X3\n', 'ascii') });
  await expect(page.getByTestId('masina-refuz')).toHaveText(LUCRARE_PORNITA);
  await expect(page.getByTestId('masina-program')).toContainText('pauza.nc · 5 linii');
  await page.locator('[data-masina="continua"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'terminat', { timeout: 30_000 });
  await expect(page.locator('[data-masina="fisier"]')).toBeEnabled();
  await expect(page.getByTestId('masina-motiv-incarcare')).toHaveCount(0);
  // Lucrarea s-a terminat: motivul „o lucrare e pornită” nu mai e adevărat, deci pleacă și el (felia 3.Bu-6).
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  // O pornire reușită ia motivul vechi de pe ecran: nu mai stă sub butoane cât rulează lucrarea nouă (felia 3.Bu-5).
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'bariera', { timeout: 30_000 });
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await faraEroriInJurnal(page);
});

test('„Deschide în Mașina” refuzat cât e pornită o lucrare: motivul rămâne după capătul ei, cu programul vechi; apăsat din nou, încarcă exportul și ia motivul (felia 3.Bu-7)', async ({ page }) => {
  const IN_LUCRU = 'Cât rula o lucrare, programul din „Ultimul export” nu s-a încărcat; apasă din nou „Deschide în Mașina” după ea.';
  const exporta = async (): Promise<string> => {
    await page.locator('[data-actiune="vedere.proiectare"]').click();
    await page.locator('[data-actiune="export.gcode"]').click();
    const descarcare = page.waitForEvent('download');
    await page.locator('[data-buton="exporta"]').click();
    await descarcare;
    const sha = /[0-9a-f]{64}/.exec((await page.getByTestId('export-stare').textContent()) ?? '')?.[0];
    expect(sha).toBeTruthy();
    await page.locator('[data-buton="in-masina"]').click();
    await expect(page.locator('[data-actiune="vedere.masina"]')).toHaveAttribute('aria-current', 'page');
    return sha ?? '';
  };
  await page.goto('/');
  await adauga(page, 'dreptunghi');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('100');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'pauza.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\nM0\nG0 X2\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('pauza.nc · 5 linii');
  const vechi = await page.locator('.masina-sha').getAttribute('data-sha');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'bariera', { timeout: 30_000 });
  // Cât lucrarea stă la M0: exportul din Proiectare și „Deschide în Mașina”, refuzat, cu motivul.
  const sha = await exporta();
  expect(sha).not.toBe(vechi);
  await expect(page.getByTestId('masina-refuz')).toHaveText(IN_LUCRU);
  await expect(page.locator('.masina-sha')).toHaveAttribute('data-sha', vechi ?? '');
  await page.locator('[data-masina="continua"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'terminat', { timeout: 30_000 });
  // Capătul lucrării: cererea nu s-a reluat singură, deci motivul rămâne, iar programul e cel vechi.
  await expect(page.getByTestId('masina-refuz')).toHaveText(IN_LUCRU);
  await expect(page.getByTestId('masina-program')).toContainText('pauza.nc · 5 linii');
  await expect(page.locator('.masina-sha')).toHaveAttribute('data-sha', vechi ?? '');
  // Din nou „Deschide în Mașina”: exportul se încarcă (aceeași amprentă), iar motivul pleacă.
  expect(await exporta()).toBe(sha);
  await expect(page.locator('.masina-sha')).toHaveAttribute('data-sha', sha);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await faraEroriInJurnal(page);
});

for (const drum of ['deschide', 'export', 'fisier', 'paleta'] as const) {
  test(`cât se încarcă un program (${drum}), Pornește, Reia și celelalte încărcări stau oprite, cu motivul; apoi programul nou e pe ecran (felia 3.Bu-9)`, async ({ page }) => {
    // Cursa din recenziile lui 3.Bu-8, forțată: amprenta SHA-256 a programului (`incarcaProgram`, pe firul principal) stă la o
    // poartă pusă înaintea încărcării. Înainte, Pornește rămânea activ pe programul vechi, iar refuzul încărcării pleca la capătul
    // lucrării (pe 2 000 000 de linii, citirea ține ~1 s, cu pagina blocată, deci un clic dat atunci ajungea la `await sha256`).
    test.setTimeout(60_000);
    const SE_INCARCA = 'Se încarcă un program: Pornește, Reia și celelalte încărcări așteaptă să se termine.';
    await page.addInitScript(() => {
      const w = window as unknown as { __poarta: Promise<void> | null };
      const digest = SubtleCrypto.prototype.digest;
      w.__poarta = null;
      SubtleCrypto.prototype.digest = async function (this: SubtleCrypto, ...a: Parameters<SubtleCrypto['digest']>): Promise<ArrayBuffer> {
        if (w.__poarta) await w.__poarta;
        return digest.apply(this, a);
      };
    });
    await page.goto('/');
    await adauga(page, 'dreptunghi');
    await page.locator('[data-actiune="vedere.masina"]').click();
    await page.locator('[data-masina="viteza"]').selectOption('100');
    await page.locator('[data-masina="simulata"]').click();
    await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
    await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'pauza.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\nM0\nG0 X2\n', 'ascii') });
    await expect(page.getByTestId('masina-program')).toContainText('pauza.nc · 5 linii');
    const vechi = await page.locator('.masina-sha').getAttribute('data-sha');
    if (drum !== 'fisier') {
      await page.locator('[data-actiune="vedere.proiectare"]').click();
      await page.locator('[data-actiune="export.gcode"]').click();
      const descarcare = page.waitForEvent('download');
      await page.locator('[data-buton="exporta"]').click();
      await descarcare;
      if (drum !== 'deschide') {
        await page.keyboard.press('Escape');
        await page.locator('[data-actiune="vedere.masina"]').click();
      }
    }
    await page.evaluate(() => {
      const w = window as unknown as { __poarta: Promise<void> | null; __lasa?: () => void };
      w.__poarta = new Promise<void>((lasa) => { w.__lasa = lasa; });
    });
    if (drum === 'deschide') await page.locator('[data-buton="in-masina"]').click();
    else if (drum === 'export') await page.locator('[data-masina="export"]').click();
    else if (drum === 'fisier') await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'nou.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X5\nG0 X6\n', 'ascii') });
    else {
      await page.keyboard.press('Control+k');
      await page.locator('[id="paleta-masina.deschide-program"]').click();
    }
    await expect(page.locator('[data-actiune="vedere.masina"]')).toHaveAttribute('aria-current', 'page');
    // Cât citirea stă la poartă: Pornește oprit, cu motivul (și la vedere), la fel celelalte încărcări și rândul din paletă.
    const start = page.locator('[data-masina="start"]');
    await expect(start).toBeDisabled();
    await expect(start).toHaveAttribute('title', SE_INCARCA);
    await expect(page.getByTestId('masina-se-incarca')).toHaveText(SE_INCARCA);
    for (const b of ['export', 'fisier']) await expect(page.locator(`[data-masina="${b}"]`)).toBeDisabled();
    await page.keyboard.press('Control+k');
    // Fără un export, „Deschide programul în Mașina” spune motivul lui („Exportă întâi…”), nu încărcarea.
    for (const id of drum === 'fisier' ? ['masina.porneste'] : ['masina.porneste', 'masina.deschide-program']) {
      await expect(page.locator(`[id="paleta-${id}"]`)).toHaveAttribute('aria-disabled', 'true');
      await expect(page.locator(`[id="paleta-${id}"]`)).toContainText(SE_INCARCA);
    }
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
    await page.evaluate(() => {
      const w = window as unknown as { __poarta: Promise<void> | null; __lasa?: () => void };
      w.__poarta = null;
      w.__lasa?.();
    });
    // Programul cerut e pe ecran, fără niciun refuz; Pornește se poate apăsa din nou.
    await expect(page.locator('.masina-sha')).not.toHaveAttribute('data-sha', vechi ?? '');
    await expect(page.getByTestId('masina-program')).toContainText(drum === 'fisier' ? 'nou.nc · 4 linii' : '.nc');
    await expect(page.getByTestId('masina-se-incarca')).toHaveCount(0);
    await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
    await expect(start).toBeEnabled();
    await faraEroriInJurnal(page);
  });
}

test('cât se încarcă primul program, rândul Pornește din paletă spune încărcarea, ca butonul (felia 3.Bu-14)', async ({ page }) => {
  // Paleta citește motivul rândului când se deschide. Înainte, „Pornește” spunea întâi refuzul fluxului (aici „fără program”; în
  // completul lui 3.Bu-14, un `ok` fără raportul de după, „mașina lucrează”), iar încărcarea abia după, deși butonul o spunea
  // întâi. Ordinea rea, forțată: niciun program încă, iar amprenta celui ales stă la poartă.
  const SE_INCARCA = 'Se încarcă un program: Pornește, Reia și celelalte încărcări așteaptă să se termine.';
  await page.addInitScript(() => {
    const w = window as unknown as { __poarta: Promise<void> | null };
    const digest = SubtleCrypto.prototype.digest;
    w.__poarta = null;
    SubtleCrypto.prototype.digest = async function (this: SubtleCrypto, ...a: Parameters<SubtleCrypto['digest']>): Promise<ArrayBuffer> {
      if (w.__poarta) await w.__poarta;
      return digest.apply(this, a);
    };
  });
  await page.goto('/');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.evaluate(() => {
    const w = window as unknown as { __poarta: Promise<void> | null; __lasa?: () => void };
    w.__poarta = new Promise<void>((lasa) => { w.__lasa = lasa; });
  });
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'primul.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-se-incarca')).toHaveText(SE_INCARCA);
  await page.keyboard.press('Control+k');
  await expect(page.locator('[id="paleta-masina.porneste"]')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[id="paleta-masina.porneste"]')).toContainText(SE_INCARCA);
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const w = window as unknown as { __poarta: Promise<void> | null; __lasa?: () => void };
    w.__poarta = null;
    w.__lasa?.();
  });
  await expect(page.getByTestId('masina-program')).toContainText('primul.nc · 3 linii');
  await expect(page.getByTestId('masina-se-incarca')).toHaveCount(0);
  await faraEroriInJurnal(page);
});

test('refuzul planului la „Da” nu ia de pe ecran refuzul lui „Deschide în Mașina”: programul exportat tot nu s-a încărcat (felia 3.Bu-8)', async ({ page }) => {
  const IN_LUCRU = 'Cât rula o lucrare, programul din „Ultimul export” nu s-a încărcat; apasă din nou „Deschide în Mașina” după ea.';
  await instaleaza(page);
  await adauga(page, 'dreptunghi');
  await deschide(page);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('100');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'pauza.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\nM0\nG0 X2\n', 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'bariera', { timeout: 30_000 });
  // „Deschide în Mașina” cât lucrarea stă la M0: refuzat, cu motivul cererii, care rămâne după capăt.
  await page.locator('[data-actiune="vedere.proiectare"]').click();
  await page.locator('[data-actiune="export.gcode"]').click();
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  await descarcare;
  await page.locator('[data-buton="in-masina"]').click();
  await expect(page.getByTestId('masina-refuz')).toHaveText(IN_LUCRU);
  await page.locator('[data-masina="continua"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'terminat', { timeout: 30_000 });
  await expect(page.getByTestId('masina-refuz')).toHaveText(IN_LUCRU);
  // Extensia cere pornirea programului vechi; planul expiră înainte de „Da”: nota „fără plan”, iar refuzul cererii rămâne.
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="porneste"]');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'porneste');
  await expiraPlanul(page);
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'porneste')).toHaveText('porneste: masina:fara-capabilitate');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.locator('[data-masina="fara-plan"]')).toHaveAttribute('role', 'alert');
  await expect(page.getByTestId('masina-refuz')).toHaveText(IN_LUCRU);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'terminat');
});

test('o încărcare încă pe drum când extensia se închide (fereastra Mașina se montează abia după): niciun program nu se pune pe tăcute (felia 3.Bu-4)', async ({ page }) => {
  // Bucata ferestrei Mașina stă la poartă până o lasă proba: cererea extensiei așteaptă montarea ei, iar extensia se închide
  // între timp (ca o montare lentă, de până la 10 s).
  let lasa = (): void => {};
  const poarta = new Promise<void>((r) => { lasa = r; });
  await page.route(/\/assets\/PanouMasina-[^/]+\.js$/, async (r) => { await poarta; await r.continue(); });
  await instaleaza(page);
  await deschide(page);
  await apasa(page, 'incarca-si-inchide');
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
  lasa();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.getByTestId('masina-conexiune')).toHaveText('Neconectat');
  // Cât ar fi ajuns programul, dacă cererea ar fi trecut (citirea lui și SHA-256-ul sunt de câteva milisecunde).
  await page.waitForTimeout(500);
  await expect(page.getByTestId('masina-program')).toHaveText('Niciun program încărcat.');
  await expect(page.getByTestId('masina-program-de-la')).toHaveCount(0);
  await expect(page.getByTestId('confirmare-masina')).toHaveCount(0);
});

test('o lucrare trimisă încă pe drum când extensia se închide (bucata dialogului vine abia după): dialogul primirii nu se mai deschide (felia 3.Bu-5)', async ({ page }) => {
  // Bucata dialogului primirii stă la poartă până o lasă proba: cererea extensiei o așteaptă, iar extensia se închide între timp.
  const BUCATA = /\/assets\/DialogLucrare-[^/]+\.js$/;
  let lasa = (): void => {};
  const poarta = new Promise<void>((r) => { lasa = r; });
  await page.route(BUCATA, async (r) => { await poarta; await r.continue(); });
  await instaleaza(page);
  await deschide(page);
  const adusa = page.waitForResponse(BUCATA);
  await apasa(page, 'trimite-si-inchide');
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
  lasa();
  await adusa;
  // Cât ar fi apărut dialogul, dacă cererea ar fi trecut (bucata e adusă; restul e o randare).
  await page.waitForTimeout(500);
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(page.locator('[data-masina="primit"]')).toHaveCount(0);
});

// A cincea recenzie a lui 3.Bu (felia 3.Bu-6): un „Da” la o confirmare a pornirii pe care mașina o refuză (cineva apasă pauza de
// pe mașină cât stă deschisă confirmarea) nu socotește văzut nimic: nici avertismentul WiFi, nici programul. Altfel Pornește-ul
// de după, cu mașina iar Idle, pornea fără nicio întrebare.
async function hold(page: Page, c: ControlerWebSocket): Promise<void> {
  c.timpReal(0x21);
  await expect(page.getByTestId('masina-stare')).toHaveText('Hold:0');
}
async function idle(page: Page, c: ControlerWebSocket): Promise<void> {
  c.timpReal(0x7e);
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await expect(page.locator('[data-masina="start"]')).toBeEnabled();
}

test('prin WiFi: „Da” la verificarea programului venit de la extensie, refuzat de mașina în Hold, nu socotește văzut nimic; după „~”, Pornește întreabă din nou (felia 3.Bu-6)', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  const c = await conecteazaWifi(page);
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="start"]').click();
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  await expect(confirmare).toContainText('WiFi');
  await hold(page, c);
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(confirmare).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  await idle(page, c);
  // Pornește: din nou verificarea (programul n-a fost confirmat), cu avertismentul WiFi în ea; nimic n-a plecat la controler.
  await page.locator('[data-masina="start"]').click();
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  await expect(confirmare).toContainText('WiFi');
  expect(c.program().length).toBe(0);
  await page.keyboard.press('Escape');
  await expect(confirmare).toHaveCount(0);
  // Nici avertismentul n-a fost socotit văzut: pe programul omului, Pornește îl arată, fără să pornească nimic.
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  expect(c.program().length).toBe(0);
  await page.locator('[data-masina="start-wifi"]').click();
  await expect.poll(() => c.program().length).toBeGreaterThan(0);
  await expect(page.getByTestId('masina-avertisment-wifi')).toHaveCount(0);
});

test('prin WiFi: „Pornește oricum”, apoi „Da” la verificare refuzat de mașina în Hold: nimic socotit văzut; după „~”, Pornește întreabă din nou (felia 3.Bu-6)', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  const c = await conecteazaWifi(page);
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-avertisment-wifi')).toBeVisible();
  // Cât stă deschis avertismentul, extensia înlocuiește programul (omul confirmă înlocuirea).
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'incarca');
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="start-wifi"]').click();
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  await hold(page, c);
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(confirmare).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'pregatit');
  await idle(page, c);
  await page.locator('[data-masina="start"]').click();
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  await expect(confirmare).toContainText('WiFi');
  expect(c.program().length).toBe(0);
});

test('prin WiFi: o pornire cerută de extensie, refuzată la „Da” de mașina în Hold, nu socotește văzut nimic; Pornește din fereastră întreabă (felia 3.Bu-6)', async ({ page }) => {
  // Pe drumul pornirii cerute de extensie, refuzul la „Da” venea deja înaintea avertismentului (`refuzPornire`); proba ține
  // regula pe amândouă drumurile. Cazul în care fluxul refuză după (o procedură în curs) e probat unitar.
  await instaleaza(page);
  await deschide(page);
  const c = await conecteazaWifi(page);
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="incarca"]');
  await expect(rezultat(page, 'incarca')).toHaveText('incarca: ["proba.nc",48]');
  await apasa(page, 'porneste');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'porneste');
  await expect(confirmare).toContainText('WiFi');
  await hold(page, c);
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'porneste')).toHaveText('porneste: masina:fara-idle');
  await idle(page, c);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="start"]').click();
  await expect(confirmare).toHaveAttribute('data-fel', 'verifica');
  await expect(confirmare).toContainText('WiFi');
  expect(c.program().length).toBe(0);
});

test('o pornire primită de flux, din fereastră sau cerută de extensie, ia de pe ecran motivul vechi de sub butoane (felia 3.Bu-6)', async ({ page }) => {
  await instaleaza(page);
  await deschide(page);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('10');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  const fisier = page.locator('[data-masina="fisier-ales"]');
  await fisier.setInputFiles({ name: 'al-meu.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG0 X1\n', 'ascii') });
  await expect(page.getByTestId('masina-program')).toContainText('al-meu.nc · 3 linii');
  // Un fișier refuzat: motivul stă sub butoane, iar programul de acum rămâne.
  await fisier.setInputFiles({ name: 'rau.nc', mimeType: 'text/plain', buffer: Buffer.from('G0 X1\n', 'ascii') });
  const refuz = page.getByTestId('masina-refuz');
  await expect(refuz).toHaveText('Linia 1 mișcă înainte ca programul să aleagă un sistem de coordonate de lucru (G54–G59).');
  // Pornește din fereastră: lucrarea pornește, iar motivul pleacă (felia 3.Bu-5).
  await page.locator('[data-masina="start"]').click();
  await expect(refuz).toHaveCount(0);
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'terminat', { timeout: 30_000 });
  // Același fișier refuzat, apoi pornirea cerută de extensie.
  await fisier.setInputFiles({ name: 'rau.nc', mimeType: 'text/plain', buffer: Buffer.from('G0 X1\n', 'ascii') });
  await expect(refuz).toHaveCount(1);
  await page.locator('[data-extensii="fila"]').click();
  await clicDupaReaparitie(page, '[data-proba-masina="porneste"]');
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toHaveAttribute('data-fel', 'porneste');
  await expect(page.locator('[data-masina="confirma"]')).toBeEnabled();
  await page.locator('[data-masina="confirma"]').click();
  await expect(rezultat(page, 'porneste')).toHaveText('porneste: null');
  await page.locator('[data-actiune="vedere.masina"]').click();
  // Sub programul care rulează nu mai stă refuzul altui fișier.
  await expect(page.getByTestId('masina-refuz')).toHaveCount(0);
  await faraEroriInJurnal(page);
});
