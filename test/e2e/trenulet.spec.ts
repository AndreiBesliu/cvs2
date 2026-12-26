import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { pachetTrenulet, paginiPlanificator } from '../../scripts/construieste-trenulet.ts';
import { scrieZip } from '../../scripts/impacheteaza-extensie.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import { intraIn3D } from './ajutor-atelier.ts';
import { clicDupaReaparitie } from './ajutor-extensii.ts';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';

/**
 * Easy 3Draw (fostul Planificator Trenuleț, ADR 0167) ca extensie (ADR 0129, felia 3.Ta), în Edge, cu pachetul construit aici din sursele lui:
 * - instalarea din fișier, cu cele două permisiuni arătate; pagina v18 în cadrul izolat: marcajul, scripturile clasice,
 *   atributele `style` puse prin CSSOM (din marcaj și din șabloanele scripturilor; CSP-ul moștenit le refuză ca atribute),
 *   circuitele „salvate singure”, adică prin `window.claude.use('db')`, peste stocarea extensiei;
 * - păstrate după reîncărcare: circuitul numit (în `db`, redeschis), modul 3D (doar în `localStorage`), culoarea din atelier;
 * - „Salvează fișierul .json” din exportul CNC ajunge descărcare a browserului, din pagina lui cvs2, cu numele dat de
 *   planificator;
 * - ștergerea circuitului, cu confirmarea lui, rămâne și după reîncărcare; jurnalul local, fără erori;
 * - numele (ADR 0167): „Easy 3Draw” (versiunea de azi), instalat peste „Planificator Trenuleț” 18.6.0, îi ia locul (același id), cu
 *   circuitul lui;
 * - „Trimite la cvs2” (ADR 0160 §D): G-code-ul ovalului de exemplu ajunge în dialogul primirii, cu originea extensiei, iar după
 *   „Primește”, în „Lucrarea primită” din fereastra Mașina; planificatorul spune că cvs2 l-a primit;
 * - adaptat pentru cvs2 (ADR 0161): textul circuitelor spune unde stau ele; niciun refuz CSP în cadru (nici stilurile, nici
 *   three.js, care nu se mai cere de pe cdnjs, cu motivul spus în vederea 3D); pagina de sine stătătoare, din aceleași
 *   surse, fără cvs2: textele de până acum, fără secțiunea mașinii; din
 *   exportul CNC, „Pe mașină, prin cvs2”: starea, încărcarea, pornirea cu confirmarea lui cvs2, pauza, reluarea, oprirea;
 * - parte din cvs2 (ADR 0164): suprafețele, textul, roșul și fonturile lui cvs2, schimbate pe loc cu tema (lemnul rămâne al
 *   planificatorului); contul, la Circuite, schimbat pe loc; × imediat după schimbări (circuitul, setările CNC și mașina,
 *   atelierul) le păstrează, fără întrebare.
 */
test.use({ locale: 'ro-RO' });

const PACHETUL = pachetTrenulet();
const PACHET = Buffer.from(PACHETUL.octeti);
/** Versiunea din manifest: o versiune nouă a pachetului nu mai cere schimbarea probei (3.Ct: `18\.55\.0` rămăsese în urmă). */
const VERSIUNE = String(PACHETUL.manifest['versiune']);
const VERSIUNE_RE = VERSIUNE.replace(/\./g, '\\.');
const ZIP = { name: `trenulet-${VERSIUNE}.zip`, mimeType: 'application/zip', buffer: PACHET };
const cadru = (page: Page) => page.frameLocator('iframe.cadru-extensie');
/**
 * Cât așteaptă probele cadrul extensiei până la „pornit”: un document separat, în procesul lui, cu pachetul adus din
 * stocare. Cele 5 s implicite ale lui `expect` au căzut în porțile de unire (13, 16 și 17.11, cu procesorul la 49–77 % din
 * worktree-urile paralele: „porneste” în loc de „pornit”), iar proba care măsoară pornirea (ADR 0139, mai jos) nu pune
 * nicio limită de timp. Probele de aici judecă tema, contul, limba și formele, nu cât durează pornirea.
 */
const PORNIRE = { timeout: 20_000 } as const;

async function deschide(page: Page): Promise<void> {
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', PORNIRE);
}

/**
 * Refuzurile CSP din cadrul extensiei (ADR 0161 §C): evenimentele `securitypolicyviolation`, ascultate de un script pus în
 * fiecare cadru la încărcare. Consola nu le dă probelor (un colector pe `console` vedea 0 și cu atributele încă în surse).
 */
async function ascultaRefuzurile(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __refuzuri: string[] };
    w.__refuzuri = [];
    document.addEventListener('securitypolicyviolation', (e) => { w.__refuzuri.push(`${e.violatedDirective}: ${e.sample || e.blockedURI}`); }, true);
  });
}
async function refuzuri(page: Page): Promise<readonly string[]> {
  const f = await (await page.locator('iframe.cadru-extensie').elementHandle())?.contentFrame();
  return f ? f.evaluate(() => (window as unknown as { __refuzuri?: string[] }).__refuzuri ?? ['fără ascultător']) : ['fără cadru'];
}

/** Ce a scris extensia în stocarea ei (IndexedDB-ul lui cvs2, magazinul `date`), la o cheie; sau cheile cu un prefix. */
const stocat = (page: Page, cheie: string) => page.evaluate((k) => new Promise<unknown>((ok, nu) => {
  const r = indexedDB.open('cncvs2-extensii');
  r.onerror = () => { nu(r.error); };
  r.onsuccess = () => {
    const s = r.result.transaction('date').objectStore('date');
    const q = k.endsWith('/') ? s.getAllKeys(IDBKeyRange.bound(['trenulet', k], ['trenulet', `${k}￿`])) : s.get(['trenulet', k]);
    q.onsuccess = () => { ok(q.result); r.result.close(); };
    q.onerror = () => { nu(q.error); };
  };
}), cheie);

test('instalat din fișier: pagina în cadru; circuitul, modul și culoarea păstrate; descărcarea prin cvs2; ștergerea', async ({ page }) => {
  // Refuzurile CSP-ului pentru stilurile din atribute (ADR 0161 §C): pagina nu mai are niciunul.
  await ascultaRefuzurile(page);
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await expect(page.getByTestId('extensii-instalare').locator('h2')).toHaveText('Instalezi „Easy 3Draw”?');
  await expect(page.getByTestId('extensii-despre')).toHaveText(new RegExp(`^${VERSIUNE_RE} · din fișierul trenulet-${VERSIUNE_RE}\\.zip · \\d+ (de )?fișiere, [\\d,]+ MB$`));
  await expect(page.getByTestId('extensii-permisiuni').locator('li')).toHaveText([
    'Mașina încarcă programe, le pornește sau le reia doar după confirmarea ta, pune pauză și oprește lucrarea',
    'Formele din desen primește formele pe care i le trimiți din desen și îți propune forme pentru desen (le adaugi tu, din Importă)',
    'Piesele la imprimantă trimite piese la imprimanta 3D din cvs2; tu le vezi, le alegi setările și le trimiți (nu vede imprimanta și ce e în ea)',
    'Contul (nume, plan) vede dacă ești conectat, cu ce nume și ce plan (nu adresa, nu parola)',
    'Descărcări salvează fișiere ca descărcări (date și desene, nu programe)',
    'Datele în browser își ține datele în browserul acesta (cel mult 16 MB)',
  ]);
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);

  let c = cadru(page);
  // Scripturile au rulat (init), iar pagina știe că e în cvs2: circuitele stau în browserul acesta, nu și pe telefon.
  await expect(c.locator('#circ-unde')).toHaveText('Circuitele se salvează singure, în browserul acesta (prin cvs2): pe alt calculator sau în alt browser nu apar.');
  // Stilul listei, dintr-o clasă a foii (până la 3.Tb, un atribut `style`).
  await expect(c.locator('#circ-lista')).toHaveCSS('display', 'flex');
  await expect(c.locator('#circ-lista')).toHaveCSS('flex-direction', 'column');

  await c.locator('#nume').fill('Ovalul de probă');
  await c.locator('#btn-circuite').click();
  await expect(c.locator('#circ-lista .circ b')).toHaveText(['Ovalul de probă']);
  await c.locator('#foaie-circuite [data-inchide]').click();
  // three.js vine din pachet (ADR 0163), abia la prima intrare în 3D: vederea are pânza ei, mesajul lipsei nu se arată.
  expect(await c.locator('body').evaluate(() => 'THREE' in window)).toBe(false);
  await c.locator('[data-mod="3d"]').first().click();
  await expect(c.locator('#at-vedere canvas')).toBeVisible();
  await expect(c.locator('#at-vedere-lipsa')).toBeHidden();
  expect(await c.locator('body').evaluate(() => 'THREE' in window)).toBe(true);
  await c.locator('#at-culori [data-c="#1f5fbf"]').click();
  await expect.poll(() => stocat(page, 'ls:trenulet.mod')).toMatchObject({ valoare: '3d' });
  await expect.poll(async () => JSON.stringify(await stocat(page, 'db:atelier/curent'))).toContain('"culoare":"#1f5fbf"');
  // Clasele care țin locul atributelor: capul listei de printat, cu titlul și rezumatul la capete.
  await expect(c.locator('#at-sectiune-lista .at-rand.intre').first()).toHaveCSS('justify-content', 'space-between');
  // Piesa pusă în model: mostrele editorului modelului și punctul din listă, colorate din date, prin CSSOM.
  await c.locator('#at-in-model').click();
  await expect(c.locator('#at-m-culori [data-mc="#1f5fbf"]')).toHaveCSS('background-color', 'rgb(31, 95, 191)');
  await expect(c.locator('#at-m-lista .punct').first()).toHaveCSS('background-color', 'rgb(31, 95, 191)');
  // Lista circuitelor, atelierul cu mostrele, editorul modelului: niciun refuz CSP.
  expect(await refuzuri(page)).toEqual([]);

  await page.reload();
  await deschide(page);
  c = cadru(page);
  await expect(c.locator('[data-mod="3d"]').first()).toHaveAttribute('aria-pressed', 'true');
  const albastru = c.locator('#at-culori [data-c="#1f5fbf"]');
  await expect(albastru).toHaveAttribute('aria-pressed', 'true');
  // Culoarea mostrei, din datele ei (`data-fundal`), pusă prin CSSOM după desenare.
  await expect(albastru).toHaveCSS('background-color', 'rgb(31, 95, 191)');
  await expect(c.locator('#nume')).toHaveValue('Ovalul de probă');

  await c.locator('[data-mod="2d"]').first().click();
  await c.locator('#btn-export').click();
  // Foaia exportului se așază în pași, după deschidere: plăcile (într-un `setTimeout`), apoi timpul fiecărui fișier G-code,
  // câte unul pe sarcină, și la urmă rândurile „Timp de lucru…”, deasupra plăcilor. Lista de piese stă dedesubt și coboară
  // la fiecare pas (29 px la ultimul): un clic țintit înainte și ajuns după nimerește foaia, iar lista rămâne închisă
  // (completul din 17.11, rularea 44142162789: `#e-salveaza` ascuns 30 s). Se așteaptă ultimul pas.
  await expect(c.locator('#cnc-timp')).toContainText('Timp de lucru', { timeout: 20_000 });
  await c.locator('#foaie-export summary', { hasText: 'Lista de piese ca fișier .json' }).click();
  const descarcare = page.waitForEvent('download');
  await c.locator('#e-salveaza').click();
  const d = await descarcare;
  expect(d.suggestedFilename()).toBe('ovalul_de_proba.json');
  const corp = JSON.parse(readFileSync(await d.path(), 'utf8')) as Record<string, unknown>;
  expect([corp.format, corp.nume]).toEqual(['trenulet-circuit', 'Ovalul de probă']);
  await c.locator('#foaie-export [data-inchide]').click();

  await c.locator('#btn-circuite').click();
  await c.locator('#circ-lista [data-sterge-c]').click();
  const sigur = c.locator('#circ-lista [data-sterge-c]');
  await expect(sigur).toHaveText('Sigur? Șterge');
  // roșul lui cvs2 (`--rosu`, ADR 0164), nu al planificatorului (#c2352b)
  await expect(sigur).toHaveCSS('color', 'rgb(179, 38, 30)');
  // Confirmarea ștergerii, cu clasa ei: niciun stil refuzat nici aici.
  expect(await refuzuri(page)).toEqual([]);
  await sigur.click();
  await expect(c.locator('#circ-lista')).toHaveText('Încă nu ai circuite salvate. Orice schimbare pe plan se salvează singură.');
  await expect.poll(() => stocat(page, 'db:circuite/')).toEqual([]);

  await page.reload();
  await deschide(page);
  await cadru(page).locator('#btn-circuite').click();
  await expect(cadru(page).locator('#circ-lista')).toHaveText('Încă nu ai circuite salvate. Orice schimbare pe plan se salvează singură.');
  await faraEroriInJurnal(page);
  // Cadrul de după reîncărcare: nici el.
  expect(await refuzuri(page)).toEqual([]);
});

/** Pachetul de dinaintea numelui nou (ADR 0167): aceleași fișiere, manifestul de atunci (id-ul, numele și versiunea). */
async function pachetVechi(): Promise<Buffer> {
  const z = await citesteZip(new Uint8Array(PACHET), { fisiere: 64, octetiFisier: 16 << 20, octetiTotal: 64 << 20 });
  if (!z.ok) throw new Error('pachetul nu se citește');
  return Buffer.from(scrieZip(z.intrari.map((i) => {
    if (i.nume !== 'extensie.json') return i;
    const m = { ...JSON.parse(new TextDecoder().decode(i.octeti)) as Record<string, unknown>, id: 'trenulet', nume: 'Planificator Trenuleț', versiune: '18.6.0' };
    return { nume: i.nume, octeti: new TextEncoder().encode(JSON.stringify(m)) };
  })));
}

test('numele nou (ADR 0167): „Easy 3Draw” (versiunea de azi), instalat peste „Planificator Trenuleț” 18.6.0, îi ia locul, cu circuitul lui', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'trenulet-18.6.0.zip', mimeType: 'application/zip', buffer: await pachetVechi() });
  await expect(page.getByTestId('extensii-instalare').locator('h2')).toHaveText('Instalezi „Planificator Trenuleț”?');
  await expect(page.getByTestId('extensii-despre')).toContainText('18.6.0 · din fișierul trenulet-18.6.0.zip · ');
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);
  await expect(page.getByTestId('extensie-deschisa')).toHaveText('Planificator Trenuleț');
  await expect(cadru(page).locator('#stare')).not.toHaveText('—');
  await cadru(page).locator('#nume').fill('Circuitul de dinainte');
  await expect.poll(async () => ((await stocat(page, 'db:circuite/')) as unknown[]).length).toBe(1);

  await page.reload();
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await expect(page.getByTestId('extensii-instalare').locator('h2')).toHaveText('Instalezi „Easy 3Draw”?');
  await expect(page.getByTestId('extensii-despre')).toContainText(`${VERSIUNE} · din fișierul trenulet-${VERSIUNE}.zip · `);
  await page.locator('[data-extensii="instaleaza"]').click();
  // același id: un singur rând în meniu, cu numele nou; circuitul de dinainte, redeschis
  await page.locator('[data-extensii="buton"]').click();
  await expect(page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"]')).toHaveCount(1);
  await expect(page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"] .rand-text > span')).toHaveText(['Easy 3Draw']);
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', PORNIRE);
  await expect(page.getByTestId('extensie-deschisa')).toHaveText('Easy 3Draw');
  await expect(cadru(page).locator('#nume')).toHaveValue('Circuitul de dinainte');
  await faraEroriInJurnal(page);
});

test('„Trimite la cvs2” din extensie: lucrarea ovalului, în dialogul primirii, apoi în „Lucrarea primită” din fereastra Mașina', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);
  const c = cadru(page);
  await c.locator('#btn-export').click();
  const trimite = c.locator('#e-cvs2');
  await expect(trimite).toBeEnabled({ timeout: 30_000 });
  await trimite.click();
  await expect(page.getByTestId('dialog-lucrare')).toBeVisible();
  await expect(page.getByTestId('lucrare-de-la')).toHaveText('Easy 3Draw 11 trimite „Ovalul (exemplu)”, din extensia instalată „Easy 3Draw”.');
  await expect(c.locator('#cvs2-stare')).toContainText('Confirmă în cvs2 că le primești');
  await page.locator('[data-masina="lucrare-primeste"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await expect(page.getByTestId('masina-primita')).toContainText('Lucrarea primită: „Ovalul (exemplu)”, de la Easy 3Draw');
  // Toate fișierele trec verificările lui „Fișier…”: niciun refuz.
  await expect(page.getByTestId('masina-primit-refuzate')).toHaveCount(0);
  await expect(page.locator('[data-masina="primit-fisier"] option').first()).toHaveText(/^placa_1/);
  await page.locator('[data-extensii="fila"]').click();
  await expect(c.locator('#cvs2-stare')).toContainText('cvs2 a primit');
  await faraEroriInJurnal(page);
});

test('pe mașină, prin cvs2: din exportul CNC, încărcarea, pornirea cu confirmarea lui cvs2, pauza, reluarea, oprirea', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);
  const c = cadru(page);
  await c.locator('#btn-export').click();
  const stare = c.locator('#masina-stare');
  await expect(c.locator('#det-masina')).toBeVisible();
  // Cu senderul, „Trimite la cvs2” duce lucrarea în fereastra Mașina: paragrafele despre fila nouă și protocol nu se arată.
  await expect(c.locator('#cvs2-fila')).toHaveAttribute('hidden', '');
  await expect(c.locator('#cvs2-primirea')).toHaveAttribute('hidden', '');
  await expect(c.locator('#cvs2-in-cvs2')).not.toHaveAttribute('hidden');
  await expect(stare).toHaveText('Mașina: neconectată. Conecteaz-o în fereastra Mașina a lui cvs2.');
  await expect(c.locator('#m-fisier option').first()).toHaveText(/^placa_1/, { timeout: 30_000 });
  await expect(c.locator('#m-porneste')).toBeDisabled();

  // Conectarea rămâne în fereastra Mașina.
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('10');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-extensii="fila"]').click();
  await expect(stare).toHaveText('Mașina: conectată.');

  // primul clic în cadru după ce fereastra lui reapare
  await clicDupaReaparitie(page, '#m-incarca');
  await expect(stare).toHaveText(/^Mașina: conectată\. Program: placa_1\S* \(\d+ (de )?linii\)\.$/);
  await expect(page.getByTestId('masina-program-de-la')).toHaveText('de la Easy 3Draw');
  await c.locator('#m-porneste').click();
  const confirmare = page.getByTestId('confirmare-masina');
  await expect(confirmare).toBeVisible();
  await expect(page.getByTestId('confirmare-masina-cere')).toHaveText('„Easy 3Draw” (extensie) cere să pornească pe mașină programul de mai jos.');
  await page.keyboard.press('Escape');
  await expect(c.locator('#masina-raspuns')).toHaveText('Ai ales să nu pornești.');
  await c.locator('#m-porneste').click();
  await page.locator('[data-masina="confirma"]').click();
  await expect(stare).toHaveText(/^Mașina: rulează \d+ %\. Program: placa_1/);
  await expect(c.locator('#masina-raspuns')).toHaveText('');

  await c.locator('#m-pauza').click();
  await expect(stare).toHaveText(/^Mașina: în pauză \d+ %\./);
  await c.locator('#m-reia').click();
  // În pauză lucrarea e tot pornită: reluarea cerută de extensie așteaptă în banda extensiilor (ADR 0154, felia 3.Bu-9), iar omul
  // o deschide de acolo; Oprește a rămas tot timpul sub mână.
  const cerereaReia = page.getByTestId('extensii-banda').locator('[data-banda="confirmare"]');
  await expect(cerereaReia).toBeVisible();
  await expect(confirmare).toHaveCount(0);
  await cerereaReia.locator('[data-extensii="banda-deschide"]').click();
  await expect(confirmare).toHaveAttribute('data-fel', 'reia');
  await page.locator('[data-masina="confirma"]').click();
  await expect(stare).toHaveText(/^Mașina: rulează/);
  await c.locator('#m-opreste').click();
  await expect(stare).toHaveText(/^Mașina: (în alarmă|lucrarea s-a întrerupt)/);
  await expect(c.locator('#m-pauza')).toBeDisabled();
  await faraEroriInJurnal(page);
});

test('înălțimile (ADR 0168): la zecimi, în profilul imprimantei; locașul după știft sau al lui; păstrate; înapoi la implicite', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);
  const c = cadru(page);
  await c.locator('[data-mod="3d"]').first().click();
  await expect(c.locator('#at-vedere canvas')).toBeVisible();
  await c.locator('details.setari:has(#at-reglaje) > summary').click();
  const stift = c.locator('#at-reglaje-stift_h'), locas = c.locator('#at-reglaje-locas_h'), bifa = c.locator('#at-reglaje [data-bifa="locas_urmeaza"]');
  // implicitele de la 18.8.0: 1,9 / 2,1, locașul după știft (câmpul lui oprit)
  await expect(stift).toHaveValue('1.9');
  await expect(locas).toHaveValue('2.1');
  await expect(locas).toBeDisabled();
  await expect(bifa).toBeChecked();
  // înălțimea piesei de acum, din „Mărime”: cu un știft mai înalt cu 0,1 mm, piesa crește exact cu atât
  const inaltimePiesa = async (): Promise<number> => {
    const t = (await c.locator('#at-cote').textContent()) ?? '';
    const m = /× ([\d,]+) mm/.exec(t);
    return m ? Number(m[1]!.replace(',', '.')) : Number.NaN;
  };
  const inainte = await inaltimePiesa();
  expect(inainte).toBeGreaterThan(0);
  await c.locator('#at-reglaje [data-pas="stift_h"][data-d="1"]').click();
  await expect(stift).toHaveValue('2');
  await expect(locas).toHaveValue('2.2');
  await expect.poll(inaltimePiesa).toBeCloseTo(inainte + 0.1, 5);
  // aceleași valori și în fila Calibrare
  await c.locator('#at-tipuri [data-fila="calibrare"]').click();
  await expect(c.locator('#at-calib-campuri-stift_h')).toHaveValue('2');
  await expect(c.locator('#at-calib-campuri-locas_h')).toHaveValue('2.2');
  await expect(c.locator('#at-calib-campuri [data-bifa="locas_urmeaza"]')).toBeChecked();
  await c.locator('#at-tipuri [data-fila="caramizi"]').click();
  await expect.poll(inaltimePiesa).toBeCloseTo(inainte + 0.1, 5);
  // fără bifă, locașul e al lui: rotunjit la zecimi, cu − / + (virgula, în proba unitară a lui Lego.inaltimi)
  await bifa.uncheck();
  await expect(locas).toBeEnabled();
  await locas.fill('2.34');
  await locas.press('Tab');
  await expect(locas).toHaveValue('2.3');
  await c.locator('#at-reglaje [data-pas="locas_h"][data-d="-1"]').click();
  await expect(locas).toHaveValue('2.2');
  await c.locator('#at-reglaje [data-pas="locas_h"][data-d="-1"]').click();
  await expect(locas).toHaveValue('2.1');
  // ce nu e număr: valoarea de acum, înapoi
  await stift.fill('');
  await stift.press('Tab');
  await expect(stift).toHaveValue('2');
  // în profilul imprimantei, deci după reîncărcare
  await expect.poll(async () => JSON.stringify(await stocat(page, 'db:atelier/curent'))).toMatch(/"stift_h":2,"locas_h":2\.1,"locas_urmeaza":false/);
  await page.reload();
  await deschide(page);
  await intraIn3D(c);
  await c.locator('details.setari:has(#at-reglaje) > summary').click();
  await expect(stift).toHaveValue('2');
  await expect(locas).toHaveValue('2.1');
  await expect(bifa).not.toBeChecked();
  // fiecare imprimantă își ține înălțimile: una nouă pornește de la cele de acum, iar „Înapoi la implicite” o schimbă doar pe ea
  const profil = c.locator('#prof-imprimanta'), alege = profil.locator('[data-prof="alege"]');
  await profil.locator('[data-prof="nou"]').click();
  await profil.locator('[data-prof="ok"]').click();
  await expect(alege.locator('option')).toHaveCount(2);
  await expect(stift).toHaveValue('2');
  await c.locator('#at-reglaje [data-inaltimi="implicite"]').click();
  await expect(stift).toHaveValue('1.9');
  await expect(locas).toHaveValue('2.1');
  await expect(bifa).toBeChecked();
  await expect(locas).toBeDisabled();
  await expect.poll(inaltimePiesa).toBeCloseTo(inainte, 5);
  // prima imprimantă, aleasă din nou: cu ale ei (și piesa cu știftul ei)
  await alege.selectOption({ index: 0 });
  await expect(stift).toHaveValue('2');
  await expect(locas).toHaveValue('2.1');
  await expect(bifa).not.toBeChecked();
  await expect(locas).toBeEnabled();
  await expect.poll(inaltimePiesa).toBeCloseTo(inainte + 0.1, 5);
  await alege.selectOption({ index: 1 });
  await expect(stift).toHaveValue('1.9');
  await expect(bifa).toBeChecked();
  await expect.poll(inaltimePiesa).toBeCloseTo(inainte, 5);
  await faraEroriInJurnal(page);
});

test('pagina de sine stătătoare, din aceleași surse, fără cvs2: textele de până acum, fără secțiunea mașinii', async ({ page }) => {
  const erori: string[] = [];
  page.on('pageerror', (e) => { erori.push(e.message); });
  await page.setContent(paginiPlanificator().preview);
  // numele produsului (ADR 0167), în fila browserului
  await expect(page).toHaveTitle('Easy 3Draw');
  await page.locator('#btn-circuite').click();
  await expect(page.locator('#circ-unde')).toHaveText('Circuitele se salvează doar pe acest dispozitiv.');
  // Fără cvs2 (ADR 0164): nici contul, nici tema lui; pagina își ține tema și fonturile ei.
  await expect(page.locator('#circ-cont')).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-gazda', /./);
  await page.locator('#foaie-circuite [data-inchide]').click();
  await page.locator('#btn-export').click();
  await expect(page.locator('#e-cvs2')).toBeEnabled({ timeout: 30_000 });
  await expect(page.locator('#det-masina')).toBeHidden();
  await expect(page.locator('#cvs2-fila')).not.toHaveAttribute('hidden');
  await expect(page.locator('#cvs2-in-cvs2')).toHaveAttribute('hidden', '');
  // fără cvs2, nicio formă spre desen (ADR 0166): nici butonul plăcilor, nici fila atelierului
  await expect(page.locator('#cnc-placi figure').first()).toBeVisible();
  await expect(page.locator('[data-in-desen]')).toHaveCount(0);
  await expect(page.locator('#at-tipuri [data-fila="dinCvs2"]')).toBeHidden();
  await expect(page.locator('#at-in-desen')).toBeHidden();
  expect(erori).toEqual([]);
});

test('parte din cvs2 (ADR 0164): tema și fonturile lui, pe loc; contul, la Circuite; × imediat după schimbări le păstrează', async ({ page }) => {
  await page.addInitScript(() => {
    // Doar în pagina lui cvs2: scriptul de început rulează în fiecare cadru, iar în cadrul extensiei (sandbox, fără
    // `allow-same-origin`) `localStorage` aruncă SecurityError. Când Playwright îl punea în cadru după ce raportorul
    // extensiei asculta deja (sub încărcare), eroarea ajungea în raport și proba cădea (17.11: 5 din 8 rulări, cu 32 de
    // procese care țin procesorul ocupat).
    if (window !== window.top) return;
    const acum = Date.now();
    localStorage.setItem('cncvs2.cont', JSON.stringify({
      uid: 'u1', email: 'ana@exemplu.ro', nume: 'Ana',
      drept: { plan: 'personal', capabilitati: ['desen', 'cam', 'export-gcode', 'export-vectori', 'masina'], pana: null, calculatLa: acum, zileOffline: 7 },
    }));
  });
  await ascultaRefuzurile(page);
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);
  let c = cadru(page);
  const fundal = (s: string) => c.locator(s).first().evaluate((e) => getComputedStyle(e).backgroundColor);
  const cvs2 = (p: string) => page.evaluate((x) => getComputedStyle(document.documentElement).getPropertyValue(x).trim(), p);

  // Tema: suprafețele, textul și fonturile lui cvs2; lemnul și verdele de semnal rămân ale planificatorului.
  await expect(c.locator('html')).toHaveAttribute('data-gazda', 'cvs2');
  await expect(c.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await fundal('.bara')).toBe('rgb(255, 255, 255)');
  expect(await c.locator('body').evaluate((e) => getComputedStyle(e).fontFamily))
    .toBe(await page.evaluate(() => getComputedStyle(document.documentElement).fontFamily));
  expect(await c.locator('body').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(29, 35, 43)');
  expect(await c.locator('html').evaluate((e) => getComputedStyle(e).getPropertyValue('--fag').trim())).toBe('#dcb57f');
  await page.locator('[data-actiune="vedere.tema"]').click();
  await page.locator('[data-actiune="vedere.tema"]').click();
  await expect(c.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await cvs2('--s-panou')).toBe('#1e2329');
  await expect.poll(() => fundal('.bara')).toBe('rgb(30, 35, 41)');
  expect(await c.locator('html').evaluate((e) => getComputedStyle(e).getPropertyValue('--fag').trim())).toBe('#c9a06a');
  expect(await refuzuri(page)).toEqual([]);

  // Contul lui cvs2, la Circuite: doar citit.
  await c.locator('#btn-circuite').click();
  await expect(c.locator('#circ-cont')).toBeVisible();
  await expect(c.locator('#circ-cont')).toHaveText('Ești conectat la cvs2 ca Ana (personalul aplicației).');
  await page.evaluate(() => {
    localStorage.removeItem('cncvs2.cont');
    window.dispatchEvent(new StorageEvent('storage', { key: 'cncvs2.cont' }));
  });
  await expect(c.locator('#circ-cont')).toHaveText('Nu ești conectat la cvs2.');
  await c.locator('#foaie-circuite [data-inchide]').click();

  // × imediat după o schimbare: salvările amânate (circuitul, setările CNC și mașina, atelierul) pornesc pe loc, iar cvs2
  // închide fără întrebare, după ele.
  await c.locator('#nume').fill('Păstrat la închidere');
  await c.locator('#btn-export').click();
  await c.locator('[data-cale="freza"]').first().evaluate((e) => {
    (e as HTMLInputElement).value = '4.4';
    e.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
  await expect(page.getByTestId('extensii-inchidere')).toHaveCount(0);
  expect(JSON.stringify(await stocat(page, 'db:setari/cnc'))).toContain('"freza":4.4');
  expect(JSON.stringify(await stocat(page, 'db:setari/masini'))).toContain('4.4');
  await deschide(page);
  c = cadru(page);
  await c.locator('#btn-circuite').click();
  await expect(c.locator('#circ-lista .circ b')).toHaveText(['Păstrat la închidere']);
  await c.locator('#foaie-circuite [data-inchide]').click();

  // Atelierul: o culoare salvată întâi, apoi alta, cu × imediat: documentul atelierului (citit peste copia locală, la
  // deschidere) o are pe cea nouă.
  await intraIn3D(c);
  await c.locator('#at-culori [data-c="#1f5fbf"]').click();
  await expect.poll(async () => JSON.stringify(await stocat(page, 'db:atelier/curent'))).toContain('"culoare":"#1f5fbf"');
  await c.locator('#at-culori [data-c="#2e8b4a"]').click();
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
  expect(JSON.stringify(await stocat(page, 'db:atelier/curent'))).toContain('"culoare":"#2e8b4a"');
  await faraEroriInJurnal(page);
});

/**
 * Româna rămasă în cadru (ADR 0165): nodurile de text și atributele traductibile care au litere românești, sunt chiar o cheie
 * a dicționarului cu altă traducere sau au o virgulă zecimală. Numele „Easy 3Draw” n-are diacritice: nimic nu mai e scutit
 * (ADR 0167). Fără `pre`, `textarea` (date, G-code) și fără numele dat de om (al circuitului).
 */
async function romanaRamasa(page: Page, numeUtilizator = ''): Promise<readonly string[]> {
  const f = await (await page.locator('iframe.cadru-extensie').elementHandle())?.contentFrame();
  if (!f) return ['fără cadru'];
  return f.evaluate((ignora) => {
    const d = (window as unknown as { TexteEN?: Record<string, string> }).TexteEN ?? {};
    const chei = new Set(Object.keys(d).filter((k) => d[k] !== k && !/^[\s\d·:,;.()×+−–-]*$/.test(k)));
    const rau = (s: string): boolean => {
      const t = s.replace(/\s+/g, ' ').trim().replace(ignora, '');
      return !!t && (/[ăâîșțĂÂÎȘȚ]/.test(t) || chei.has(t) || /\d,\d/.test(t));
    };
    const ies: string[] = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) {
        const p = n.parentElement;
        if (p && !['PRE', 'TEXTAREA', 'SCRIPT', 'STYLE'].includes(p.tagName) && rau((n as Text).data)) ies.push((n as Text).data.trim().slice(0, 90));
      } else {
        for (const a of ['title', 'aria-label', 'placeholder', 'alt']) {
          const v = (n as Element).getAttribute(a);
          if (v && rau(v)) ies.push(`@${a}: ${v.slice(0, 90)}`);
        }
      }
    }
    return [...new Set(ies)];
  }, numeUtilizator);
}

/**
 * Easy 3Draw instalat din fișier și deschis, cu un nume scris în circuit, apoi cvs2 trecut în engleză: cadrul refăcut,
 * pornit. Proba englezei e împărțită pe ecrane (felia 3.Ck-2: întreagă trecuse de 30 s în CI), iar fiecare parte începe
 * de aici.
 */
async function inEngleza(page: Page): Promise<ReturnType<typeof cadru>> {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);
  let c = cadru(page);
  await expect(c.locator('#btn-circuite')).toHaveText('Circuite');
  // scripturile vin după marcaj: numele se scrie după ce planificatorul a pornit (cipul de stare e completat)
  await expect(c.locator('#stare')).not.toHaveText('—');
  await c.locator('#nume').fill('Păstrat la repornire');
  // Limba nouă în cvs2: pagina își salvează lucrul, apoi cere repornirea; cadrul se reface, în engleză.
  await page.getByRole('navigation', { name: 'Limba' }).getByRole('button', { name: 'EN', exact: true }).click();
  c = cadru(page);
  await expect(c.locator('#btn-circuite')).toHaveText('Layouts');
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', PORNIRE);
  return c;
}

test('în engleză (ADR 0165): limba lui cvs2, schimbată pe loc printr-o repornire fără pierderi; nicio română pe paletă, la circuite, la exportul CNC', async ({ page }) => {
  let c = await inEngleza(page);
  await expect(c.locator('html')).toHaveAttribute('data-gazda', 'cvs2');
  await expect(c.locator('#nume')).toHaveValue('Păstrat la repornire');
  expect(await romanaRamasa(page, 'Păstrat la repornire')).toEqual([]);
  // cuvintele singure, fără diacritice, pe care proba de română nu le poate recunoaște: filele paletei
  await expect(c.locator('#grupe [data-grupa]')).toHaveText(['Straights', 'Curves', 'Custom', 'Junctions', 'Crossings', 'Double track', 'Bridge', 'Ends']);
  // Circuitele și exportul CNC, cu secțiunile lui (atelierul 3D, cu fiecare fel de piesă, în probele de mai jos)
  await c.locator('#btn-circuite').click();
  await expect(c.locator('#circ-unde')).toHaveText('The layouts save themselves, in this browser (through cvs2): they don’t show up on another computer or in another browser.');
  await expect(c.locator('[data-deschide]').first()).toHaveText('Open');
  expect(await romanaRamasa(page, 'Păstrat la repornire')).toEqual([]);
  await c.locator('#foaie-circuite [data-inchide]').click();
  await c.locator('#btn-export').click();
  await expect(c.locator('#e-cvs2')).toBeEnabled({ timeout: 30_000 });
  expect(await romanaRamasa(page, 'Păstrat la repornire')).toEqual([]);
  // Arhiva CNC: README-ul ei (README.txt) e în engleză, fără litere românești în afară de numele circuitului.
  await expect(c.locator('#e-dxf')).toBeEnabled();
  const descarcare = page.waitForEvent('download');
  await c.locator('#e-dxf').click();
  const zip = await citesteZip(new Uint8Array(readFileSync(await (await descarcare).path())), { fisiere: 2000, octetiFisier: 64 << 20, octetiTotal: 256 << 20 });
  if (!zip.ok) throw new Error('arhiva nu se citește');
  const readme = zip.intrari.find((i) => i.nume === 'README.txt');
  expect(zip.intrari.map((i) => i.nume)).not.toContain('CITESTE.txt');
  const text = new TextDecoder().decode(readme!.octeti).replace('Păstrat la repornire', '');
  expect(text).toContain('WHAT IS IN THE ARCHIVE');
  // data, ca în engleză (en-GB: 04/11/2026, 21:30:00), nu ca în română (04.11.2026)
  expect(text).toMatch(/ · \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}:\d{2}/);
  expect(text).toContain('EASY 3DRAW — the files for the CNC');
  expect(text.match(/.*[ăâîșțĂÂÎȘȚ].*/g) ?? []).toEqual([]);
  // O placă prea mică: piesa care nu încape vine de la motor ca proprietate a erorii, cu numele ei în limba paginii.
  for (const [cale, v] of [['placa.0', '200'], ['placa.1', '150']] as const) {
    await c.locator(`[data-cale="${cale}"]`).first().evaluate((e, x) => {
      (e as HTMLInputElement).value = x;
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, v);
  }
  await expect(c.locator('#cnc-stare')).toContainText('does not fit on the 200 × 150 mm board (with the margin). Make the board bigger in the settings.', { timeout: 30_000 });
  await expect(c.locator('#cnc-stare')).toContainText(/^(Straight|Large curve|Small curve|Switch|Adapter|Female|Male)/);
  await c.locator('#foaie-export [data-inchide]').click();
  // Înapoi la română: pagina repornește, iar textele ei sunt iar românești.
  await page.getByRole('navigation', { name: 'Language' }).getByRole('button', { name: 'RO', exact: true }).click();
  c = cadru(page);
  await expect(c.locator('#btn-circuite')).toHaveText('Circuite');
  await faraEroriInJurnal(page);
});

test('în engleză (ADR 0165): atelierul 3D, filă cu filă, fiecare piesă fără română; editoarele decorațiunilor, cărămizilor și elicelor', async ({ page }) => {
  // Trece prin fiecare piesă a atelierului: în CI ține între 16 și 23 s (29.11) și crește cu fiecare piesă nouă. Peste
  // 45 s, se împarte pe file (ca proba întreagă, în 3.Ck-2), nu i se mai ridică limita.
  test.setTimeout(60_000);
  const c = await inEngleza(page);
  await intraIn3D(c);
  // filele (ADR 0281): familiile, cu câte piese au, apoi cele proprii; numele lor, aici (cuvinte fără diacritice, pe care
  // proba de română nu le recunoaște); apoi fiecare piesă a fiecărei familii și fiecare filă proprie, fără română
  await expect(c.locator('#at-tipuri button:not([hidden])')).toHaveText(['Bricks 14', 'Joints 10', 'Wheels 10', 'Propeller 4', 'Christmas 6', 'From cvs2', 'Calibration']);
  // (fila „Crăciun” întâi, ca la capăt să rămână deschisă roata cu palete, ultima piesă a filei Elice)
  for (const fila of ['craciun', 'caramizi', 'legaturi', 'roti', 'propulsie']) {
    await c.locator(`#at-tipuri [data-fila="${fila}"]`).click();
    await expect(c.locator(`#at-tipuri [data-fila="${fila}"]`)).toHaveAttribute('aria-pressed', 'true');
    for (const piesa of await c.locator('#at-galerie [data-piesa]').evaluateAll((b) => b.map((x) => (x as HTMLElement).dataset['piesa'] ?? ''))) {
      await c.locator(`#at-galerie [data-piesa="${piesa}"]`).click();
      // „Placă cu găuri” e o formă gata a cărămizii: se deschide în editorul ei
      await expect(c.locator('#at-galerie [aria-pressed="true"]')).toHaveAttribute('data-piesa', piesa === 'placaTechnic' ? 'caramida' : piesa);
      expect(await romanaRamasa(page, 'Păstrat la repornire'), `${fila} / ${piesa}`).toEqual([]);
    }
    if (fila === 'craciun') {
      // decorațiunile (3.Cl-1), în engleză: brăduțul rămas deschis, apoi steaua și fulgul. Cuvintele fără diacritice („Etaje”,
      // „Inel”, „Contur”, „Clasic”, „Simplu”, „Hexagon”, „Gol”, „Stea”), pe care proba de română nu le recunoaște, se cer aici;
      // zecimalele, cu punct. Brăduțul LEGO (3.Cl-4), ultima piesă a filei, e cel rămas deschis: întâi el („Etaj”, „Piesa:”,
      // „Marginea:”, „Stea de vârf”: fără diacritice), apoi ornamentul cu nume (3.Cl-3: „Ornament cu nume”, „Glob”, „Numele”,
      // „Decupat”, „Scrisul:”), apoi globul (3.Cl-2: „Plat”, „Dungi”, „Zigzag”, „Stele”), apoi brăduțul
      await expect(c.locator('#at-editor h2')).toHaveText('LEGO Christmas tree');
      await expect(c.locator('#at-galerie [data-piesa="bradLego"]')).toHaveText('LEGO Christmas tree');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Tree tier, 8 studs');
      await expect(c.locator('#at-bl-piesa [data-v]')).toHaveText(['Tier', 'Tree-top star']);
      await expect(c.locator('#at-bl-margine [data-v]')).toHaveText(['Serrated', 'Smooth']);
      await expect(c.locator('.at-rand', { has: c.locator('#at-bl-margine') }).locator('.mic')).toHaveText('Edge:');
      await expect(c.locator('label[for="at-bl-etaje"]')).toHaveText('Tiers in the tree');
      await expect(c.locator('#at-bl-fa')).toHaveText('Make the tree');
      await expect(c.locator('#at-bl-info')).toHaveText('The whole tree: the trunk, 3 tiers (8, 6, 4 studs across), the top and the star; built up, it is 104 mm tall.');
      await c.locator('#at-bl-margine [data-v="neteda"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Tree tier, 8 studs, smooth');
      await c.locator('#at-bl-margine [data-v="zimti"]').click();
      await c.locator('#at-bl-piesa [data-v="stea"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Tree-top star, 28 mm');
      await expect(c.locator('label[for="at-bl-marime"]')).toHaveText('Star (mm)');
      await expect(c.locator('#at-bl-info')).toContainText('The star is 2.95 mm thick, like its peg (a 3.2 mm bar, lying down), which goes into the hollow stud of the top.');
      await c.locator('#at-bl-piesa [data-v="etaj"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Tree tier, 8 studs');
      await c.locator('#at-galerie [data-piesa="ornament"]').click();
      await expect(c.locator('#at-editor h2')).toHaveText('Name ornament');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Tag “ANA”, 70 × 26 mm');
      await expect(c.locator('#at-on-forma [data-v]')).toHaveText(['Tag', 'Bauble', 'Heart', 'Star']);
      await expect(c.locator('#at-on-scris [data-v]')).toHaveText(['Raised', 'Engraved', 'Cut out']);
      await expect(c.locator('#at-on-ag [data-v]')).toHaveText(['Hole', 'None']);
      await expect(c.locator('label[for="at-on-text"]')).toHaveText('Name');
      await expect(c.locator('.at-rand', { has: c.locator('#at-on-scris') }).locator('.mic')).toHaveText('Lettering:');
      await expect(c.locator('#at-galerie [data-piesa="ornament"]')).toHaveText('Name ornament');
      await expect(c.locator('label[for="at-on-lungime"]')).toHaveText('Length (mm)');
      await expect(c.locator('label[for="at-on-relief"]')).toHaveText('Raised by (mm)');
      await expect(c.locator('#at-on-info')).toHaveText('The letters are 19.3 mm high, with a 2.6 mm line. For two colours, change the filament at 3 mm (after layer 15, with 0.2 mm layers): from there up only the name is printed.');
      await c.locator('#at-on-scris [data-v="adancit"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Tag “ANA”, 70 × 26 mm, engraved');
      await expect(c.locator('label[for="at-on-relief"]')).toHaveText('Depth (mm)');
      await expect(c.locator('#at-on-info')).toHaveText('The letters are 19.3 mm high, with a 2.6 mm line. They are 0.8 mm deep.');
      await c.locator('#at-on-scris [data-v="decupat"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Tag “ANA”, 70 × 26 mm, cut out');
      await expect(c.locator('#at-on-info')).toHaveText('The letters are 19.3 mm high, with a 2.6 mm line. Characters with a closed counter (like A, B, O, 8) get a bridge, so their middle does not fall out.');
      await c.locator('#at-on-forma [data-v="inima"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Heart “ANA”, 60 mm wide, cut out');
      await expect(c.locator('label[for="at-on-diam"]')).toHaveText('Size (mm)');
      await expect(c.locator('#at-on-ag [data-v]')).toHaveText(['Ring', 'None']);
      await c.locator('#at-on-forma [data-v="eticheta"]').click();
      await c.locator('#at-on-scris [data-v="relief"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Tag “ANA”, 70 × 26 mm');
      await c.locator('#at-galerie [data-piesa="glob"]').click();
      await expect(c.locator('#at-editor h2')).toHaveText('Bauble');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Bauble Ø60, stripes × 3');
      await expect(c.locator('#at-gl-fel [data-v]')).toHaveText(['Flat', 'Two discs']);
      await expect(c.locator('#at-gl-model [data-v]')).toHaveText(['Stripes', 'Zigzag', 'Stars', 'None']);
      await expect(c.locator('#at-gl-desen [data-v]')).toHaveText(['Cut out', 'Raised']);
      await expect(c.locator('label[for="at-gl-cate"]')).toHaveText('Stripes');
      await expect(c.locator('#at-gl-info')).toHaveText('The cap is 5.4 mm tall and the rim around the pattern, 4.8 mm.');
      await c.locator('#at-gl-model [data-v="zigzag"]').click();
      await c.locator('#at-gl-desen [data-v="relief"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Bauble Ø60, zigzag × 3, raised by 0.8');
      await expect(c.locator('label[for="at-gl-cate"]')).toHaveText('Zigzags');
      await expect(c.locator('#at-gl-info')).toHaveText('For two colours, change the filament at 3 mm (after layer 15, with 0.2 mm layers): from there up, only the pattern is printed.');
      await c.locator('#at-gl-fel [data-v="discuri"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Bauble Ø60, two discs');
      await expect(c.locator('#at-gl-info')).toHaveText('Two Ø60 mm discs, printed side by side. The slots are 3.4 mm: the disc thickness plus the clearance from calibration.');
      await c.locator('#at-gl-fel [data-v="plat"]').click();
      await c.locator('#at-gl-desen [data-v="decupat"]').click();
      await c.locator('#at-gl-model [data-v="dungi"]').click();
      await c.locator('#at-galerie [data-piesa="brad"]').click();
      await expect(c.locator('#at-editor h2')).toHaveText('Christmas tree');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Christmas tree, 80 mm, 3 tiers');
      await expect(c.locator('#at-bd-fel [data-v]')).toHaveText(['Hanging', 'Standing']);
      await expect(c.locator('label[for="at-bd-etaje"]')).toHaveText('Tiers');
      await expect(c.locator('#at-bd-ag [data-v]')).toHaveText(['Ring', 'Hole', 'None']);
      await expect(c.locator('#at-bd-info')).toHaveText('52 mm wide at the base.');
      await c.locator('#at-bd-fel [data-v="picioare"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Christmas tree, 80 mm, 3 tiers, standing');
      await expect(c.locator('#at-bd-info')).toHaveText('Two plates, 52 mm wide. The slots are 3.4 mm: the plate thickness plus the clearance from calibration. The second plate stops at 74.8 mm, where 1.2 mm is still left beside the slot.');
      await c.locator('#at-bd-fel [data-v="agatat"]').click();
      await c.locator('#at-galerie [data-piesa="stea"]').click();
      await expect(c.locator('#at-editor h2')).toHaveText('Star');
      await expect(c.locator('#at-nume-piesa')).toHaveText('5-point star Ø70');
      await expect(c.locator('#at-st-repede [data-v]')).toHaveText(['Classic', 'Outline', 'Tree topper', '6 points', '8 points']);
      await expect(c.locator('#at-st-fel [data-v]')).toHaveText(['Solid', 'Outline', 'Raised']);
      await expect(c.locator('#at-st-info')).toHaveText('The points are 38° wide; the inner corners sit 14 mm from the centre.');
      await c.locator('#at-st-repede [data-v="2"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('5-point star Ø70, inner points at 45 %, raised, 8 mm');
      await expect(c.locator('label[for="at-st-grosime"]')).toHaveText('Height (mm)');
      await expect(c.locator('#at-st-info')).toHaveText('The points are 45° wide; the inner corners sit 15.8 mm from the centre. The edge is 1.2 mm high and the centre, 8 mm.');
      await c.locator('#at-st-repede [data-v="0"]').click();
      await c.locator('#at-galerie [data-piesa="fulg"]').click();
      await expect(c.locator('#at-editor h2')).toHaveText('Snowflake');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Snowflake Ø70, branches 2 × 60°');
      await expect(c.locator('#at-fg-repede [data-v]')).toHaveText(['Classic', 'Little star', 'Lace', 'Fir', 'Arrows', 'Plain']);
      await expect(c.locator('#at-fg-miez [data-v]')).toHaveText(['Hexagon', 'Star', 'Hollow']);
      await expect(c.locator('#at-fg-alt')).toHaveText('Another snowflake');
      await expect(c.locator('#at-fg-info')).toHaveText('The line is 2 mm (the thinnest that prints well is 1.2); each arm has 4 branches.');
      await c.locator('#at-fg-repede [data-v="5"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Snowflake Ø70, no branches, hollow core, line 3');
      await c.locator('#at-fg-repede [data-v="0"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Snowflake Ø70, branches 2 × 60°');
    }
    if (fila === 'caramizi') {
      // placa turnantă (3.Ck-1), în engleză: numele, piesele, mărimea, jocul pivotului, textul (zecimalele, cu punct) și
      // butonul; partea de sus nu are jocul în nume. La capăt, baza fără joc, cum era
      await c.locator('#at-galerie [data-piesa="turnanta"]').click();
      await expect(c.locator('#at-editor h2')).toHaveText('Turntable');
      await expect(c.locator('#at-galerie [data-piesa="turnanta"]')).toHaveText('Turntable');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Turntable 2×2, base');
      await expect(c.locator('#at-tu-piesa [data-v]')).toHaveText(['The base', 'The top']);
      await expect(c.locator('.at-rand', { has: c.locator('#at-tu-marime') }).locator('.mic')).toHaveText('Size:');
      await expect(c.locator('label[for="at-tu-joc"]')).toHaveText('Pivot clearance (mm)');
      await expect(c.locator('#at-tu-info')).toHaveText('The pivot is Ø4.75 mm and the hole from the calibration Ø5 mm: 0.125 mm all around. If the top turns too stiffly, raise the pivot clearance by 0.05 mm; if it comes off the pivot too easily, lower it.');
      await expect(c.locator('#at-tu-fa')).toHaveText('Make the turntable');
      await c.locator('#at-tu-joc').fill('0.15');
      await c.locator('#at-tu-joc').press('Tab');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Turntable 2×2, base, clearance 0.15');
      await c.locator('#at-tu-piesa [data-v="sus"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Turntable 2×2, top');
      expect(await romanaRamasa(page, 'Păstrat la repornire'), 'placa turnantă').toEqual([]);
      await c.locator('#at-tu-piesa [data-v="baza"]').click();
      await c.locator('#at-tu-joc').fill('0');
      await c.locator('#at-tu-joc').press('Tab');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Turntable 2×2, base');
      // balamaua (3.Ck-2), în engleză: numele (cuvântul „Balama”, fără diacritice, se cere aici), jumătățile, lățimea,
      // lungimea, jocul clemei, textul (zecimalele, cu punct; cu un joc ales, „cu jocul ales”) și butonul; bolțul nu are
      // jocul în nume. La capăt, bolțul, cum era
      await c.locator('#at-galerie [data-piesa="balama"]').click();
      await expect(c.locator('#at-editor h2')).toHaveText('Hinge');
      await expect(c.locator('#at-galerie [data-piesa="balama"]')).toHaveText('Hinge');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Hinge 1×2, with the pin');
      await expect(c.locator('#at-bm-piesa [data-v]')).toHaveText(['With the pin', 'With the clip']);
      await expect(c.locator('.at-rand', { has: c.locator('#at-bm-piesa') }).locator('.mic')).toHaveText('Half:');
      await expect(c.locator('.at-rand', { has: c.locator('#at-bm-latime') }).locator('.mic')).toHaveText('Width:');
      await expect(c.locator('#at-bm-latime [data-v]')).toHaveText(['1 stud', '2 studs']);
      await expect(c.locator('.at-rand', { has: c.locator('#at-bm-lungime') }).locator('.mic')).toHaveText('Length:');
      const sfatClema = 'It folds from 110° down to 130° up. If the clip turns too stiffly, raise the clip clearance by 0.05 mm; if it does not stay where you leave it, lower it.';
      await expect(c.locator('#at-bm-info')).toHaveText(`The pin is Ø3.2 mm and the clip from the calibration Ø3.3 mm: 0.05 mm all around. ${sfatClema}`);
      await expect(c.locator('#at-bm-fa')).toHaveText('Make the hinge');
      await c.locator('#at-bm-piesa [data-v="clema"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Hinge 1×2, with the clip');
      await expect(c.locator('label[for="at-bm-joc"]')).toHaveText('Clip clearance (mm)');
      await c.locator('#at-bm-joc').fill('0.1');
      await c.locator('#at-bm-joc').press('Tab');
      await expect(c.locator('#at-nume-piesa')).toHaveText('Hinge 1×2, with the clip, clearance 0.1');
      await expect(c.locator('#at-bm-info')).toHaveText(`The pin is Ø3.2 mm and the clip, with the chosen clearance, Ø3.5 mm: 0.15 mm all around. ${sfatClema}`);
      expect(await romanaRamasa(page, 'Păstrat la repornire'), 'balamaua').toEqual([]);
      await c.locator('#at-bm-joc').fill('0');
      await c.locator('#at-bm-joc').press('Tab');
      await c.locator('#at-bm-piesa [data-v="bolt"]').click();
      await expect(c.locator('#at-nume-piesa')).toHaveText('Hinge 1×2, with the pin');
      // fila ține minte ultima piesă deschisă: înapoi la ultima din galerie, ca la capătul drumului prin ea
      await c.locator('#at-galerie [data-piesa]').last().click();
    }
  }
  // roata cu palete (3.Cj), rămasă deschisă: editorul ei, în engleză (cuvinte fără diacritice, pe care proba de română nu le
  // recunoaște: „Palete drepte”, „Cu disc”); zecimalele, cu punct
  await expect(c.locator('#at-editor h2')).toHaveText('Paddle wheel');
  await expect(c.locator('#at-nume-piesa')).toHaveText('Paddle wheel Ø64, 8 paddles');
  await expect(c.locator('#at-rp-forma [data-v]')).toHaveText(['Straight paddles', 'Curved paddles']);
  await expect(c.locator('#at-rp-disc [data-v]')).toHaveText(['With disc', 'None']);
  await expect(c.locator('label[for="at-rp-palete"]')).toHaveText('Number of paddles');
  await expect(c.locator('#at-rp-info')).toHaveText('The hub is Ø9.6 mm; the paddles are 27.2 mm long and 1.6 mm thick.');
  await c.locator('#at-rp-forma [data-v="curbate"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Paddle wheel Ø64, 8 paddles, curved');
  await expect(c.locator('#at-rp-info')).toContainText('Curved, they catch the water like cups: they push better in one direction.');
  await c.locator('#at-rp-forma [data-v="drepte"]').click();
  await c.locator('#at-galerie [data-piesa="ventilator"]').click();
  // ventilatorul (3.Ts), deschis din nou: editorul lui, în engleză, pe ambele piese; cuvintele fără diacritice („Rotorul”,
  // „Carcasa”, „Inelul:”, „Cu inel”, „Două”), pe care proba de română nu le recunoaște, se cer aici; zecimalele, cu punct
  await expect(c.locator('#at-editor h2')).toHaveText('Ducted fan');
  await expect(c.locator('#at-nume-piesa')).toHaveText('Fan rotor Ø40 with 7 blades, pitch 0.8');
  await expect(c.locator('#at-ve-piesa [data-v]')).toHaveText(['The rotor', 'The duct']);
  await expect(c.locator('#at-ve-info')).toHaveText('The rotor: blades out to Ø38.4 (0.8 mm from the duct), on a Ø9.6 × 8 mm hub. Pitch 32 mm (0.8 × diameter): the blade sits at 47° near the hub and 15° at the tip. The duct: Ø40 inside, Ø44 outside, 9 mm tall; the lug holes, 24 mm from the axle (3 studs).');
  await expect(c.locator('#at-tipar')).toHaveText('The rotor prints without supports, but the underside of the blades comes out rough in places (part cooling fan at full): a layer overhangs the one below by up to 1.31 mm. The first layer touches the bed on only 6.7% of the blade disc: add a brim in your slicer.');
  await expect(c.locator('.at-rand:has(#at-ve-inel) > .mic').first()).toHaveText('Ring:');
  await expect(c.locator('#at-ve-inel [data-v]')).toHaveText(['None', 'With ring']);
  // bifa trusei (3.Cm-3), în engleză
  await expect(c.locator('label.bifa:has(#at-ve-trusa)')).toHaveText('And the kit: the beam under the duct, the axle, a half bush and the pins');
  await c.locator('#at-ve-inel [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Fan rotor Ø40 with 7 blades, pitch 0.8, with ring');
  await expect(c.locator('#at-ve-info')).toContainText(' The ring, 1.2 mm thick, is 4.6 mm tall. The duct:');
  // gaura înaintea inelului, ca în română (locurile din traducere, în aceeași ordine)
  await c.locator('#at-ve-gaura [data-v="r"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Fan rotor Ø40 with 7 blades, pitch 0.8, round hole, with ring');
  await c.locator('#at-ve-gaura [data-v="x"]').click();
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'rotorul, cu inel').toEqual([]);
  await c.locator('#at-ve-piesa [data-v="carcasa"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Fan duct Ø40 × 9, with 2 lugs');
  await expect(c.locator('#at-ve-urechi [data-v]')).toHaveText(['Two', 'Four']);
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'carcasa').toEqual([]);
  await c.locator('#at-ve-piesa [data-v="rotor"]').click();
  await c.locator('#at-ve-inel [data-v="nu"]').click();
  // elicea de barcă (3.Tr): editorul ei, în engleză; cuvintele fără diacritice („Capacul:”, „Cu capac”), pe care proba de
  // română nu le recunoaște, se cer aici; zecimalele, cu punct
  await c.locator('#at-galerie [data-piesa="eliceBarca"]').click();
  await expect(c.locator('#at-editor h2')).toHaveText('Boat propeller');
  await expect(c.locator('#at-nume-piesa')).toHaveText('Boat propeller Ø40 with 3 blades, pitch 1');
  await expect(c.locator('#at-eb-info')).toHaveText('Pitch 40 mm (1 × diameter): the blade sits at 58° near the hub and 18° at the tip. The blades cover 55% of the disc; the hub is Ø8 × 11.5 mm.');
  await expect(c.locator('#at-tipar')).toHaveText('Prints boat side down on the bed, without supports, but the underside of the blades comes out rough in places (part cooling fan at full): a layer overhangs the one below by up to 0.85 mm. The first layer touches the bed on only 4% of the blade disc: add a brim in your slicer.');
  await expect(c.locator('.at-rand:has(#at-eb-capac) > .mic').first()).toHaveText('Cap:');
  await expect(c.locator('#at-eb-capac [data-v]')).toHaveText(['None', 'With cap']);
  await c.locator('#at-eb-capac [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Boat propeller Ø40 with 3 blades, pitch 1, with cap');
  // gaura înaintea capacului, ca în română (locurile din traducere, în aceeași ordine)
  await c.locator('#at-eb-gaura [data-v="r"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Boat propeller Ø40 with 3 blades, pitch 1, round hole, with cap');
  await c.locator('#at-eb-gaura [data-v="x"]').click();
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'elicea de barcă, cu capac').toEqual([]);
  // înclinarea spre pupa (3.Tt): câmpul, locul ei în nume (după înclinarea înapoi, înaintea capacului) și textul, în engleză
  await expect(c.locator('label[for="at-eb-pupa"]')).toContainText('Rake aft (°)');
  await c.locator('#at-eb-pupa').fill('10');
  await c.locator('#at-eb-pupa').blur();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Boat propeller Ø40 with 3 blades, pitch 1, rake 10°, with cap');
  await expect(c.locator('#at-eb-info')).toHaveText('Pitch 40 mm (1 × diameter): the blade sits at 58° near the hub and 18° at the tip. The blades cover 55% of the disc; the hub is Ø8 × 12.2 mm. Raked aft by 10°: the bottom edge of the blade lifts off the bed, up to 2.8 mm at the tip.');
  await expect(c.locator('#at-tipar')).toHaveText('Prints boat side down on the bed, with supports under the blades (your slicer adds them): their bottom edge lifts off the bed. The first layer touches the bed on only 2.8% of the blade disc: add a brim in your slicer.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'elicea de barcă, spre pupa').toEqual([]);
  await c.locator('#at-eb-pupa').fill('0');
  await c.locator('#at-eb-pupa').blur();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Boat propeller Ø40 with 3 blades, pitch 1, with cap');
  // duza Kort (3.Cm-7): numele, textul și butonul, în engleză; înapoi la elice
  await c.locator('#at-eb-piesa [data-v="duza"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Kort nozzle Ø41.6 × 20, with 2 lugs');
  await expect(c.locator('#at-eb-info')).toHaveText('The nozzle: Ø41.6 inside (0.8 mm from the blade tips), 20 mm long, with the rounded mouth on the boat side, on the bed; prints without supports. The lugs, 32 mm from the axle (4 studs). On a beam of 9, pinned to the lugs, the axle goes through the middle hole; on the beam, a half bush, and on it the propeller, inside the nozzle.');
  await expect(c.locator('#at-eb-cu-duza')).toHaveText('Make the propeller with the nozzle');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'duza Kort').toEqual([]);
  await c.locator('#at-eb-piesa [data-v="elice"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Boat propeller Ø40 with 3 blades, pitch 1, with cap');
  // elicea (3.Tq): editorul ei, în engleză; cuvintele fără diacritice („Ca LEGO 6041”) se cer aici
  await c.locator('#at-galerie [data-piesa="elice"]').click();
  await expect(c.locator('#at-editor h2')).toHaveText('Propeller');
  await expect(c.locator('#at-el-repede [data-v]')).toHaveText(['Like LEGO 6041', 'Like LEGO 92842', 'Like LEGO 15790']);
  await expect(c.locator('#at-nume-piesa')).toHaveText('Propeller Ø72 with 3 blades, pitch 0.7');
  await expect(c.locator('#at-el-info')).toHaveText('Pitch 50 mm (0.7 × diameter). Twisted blade: 63° near the hub, 13° at the tip.');
  await expect(c.locator('#at-tipar')).toHaveText('Prints without supports, but the underside of the blades comes out rough in places (part cooling fan at full): a layer overhangs the one below by up to 1.53 mm. The first layer touches the bed on only 1.3% of the blade disc: add a brim in your slicer.');
  // claritatea editorului (ADR 0340, 3.Cm-4): fraza sensului, „Repede” pe grila de știfturi și mesajul unui câmp adus în plajă,
  // cu zecimala englezei
  await expect(c.locator('#at-el-sensul')).toHaveText('Run the motor and look at the axle from the motor’s side: if it turns clockwise, pick “Right”; otherwise, “Left”. The propeller sits on the axle with its bed side towards the motor and blows the air towards it.');
  await expect(c.locator('#at-el-grila').locator('xpath=..')).toContainText('Quick:Ø40Ø56Ø72Ø965, 7, 9 and 12 studs');
  await expect(c.locator('#at-el-repede').locator('xpath=..')).toContainText('LEGO parts:');
  await c.locator('#at-el-pas').fill('3');
  await c.locator('#at-el-pas').blur();
  await expect(c.locator('#at-plaja')).toHaveText('A propeller’s pitch is 0.3 to 1.5 × the diameter: made it 1.5.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'elicea, câmpul adus în plajă').toEqual([]);
  // peste Ø80, grosimea paletei (3.Cm-5)
  await c.locator('#at-el-diam').fill('100');
  await c.locator('#at-el-diam').blur();
  await expect(c.locator('#at-el-info')).toContainText('Above Ø80 the blade is thicker: 1.5 mm at the root, 1 at the tip.');
  await c.locator('#at-el-repede [data-v="6041"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Propeller Ø27.4 with 3 blades, pitch 0.93, flat, left-hand');
  await expect(c.locator('#at-el-info')).toContainText('Flat blade, at 23° from hub to tip, like LEGO’s.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'elicea, ca LEGO 6041').toEqual([]);
  await faraEroriInJurnal(page);
});

test('în engleză (ADR 0165): căutarea, „Se prinde cu”, vederea „Modelul”, construcțiile, lista de printat', async ({ page }) => {
  const c = await inEngleza(page);
  await intraIn3D(c);
  // pregătirea, ca la capătul drumului prin galerii (partea de dinainte): în fila Cărămizi, placa cu găuri (o formă gata
  // a cărămizii); în fila Elice, elicea, ca LEGO 6041
  await c.locator('#at-tipuri [data-fila="caramizi"]').click();
  await c.locator('#at-galerie [data-piesa="placaTechnic"]').click();
  await c.locator('#at-tipuri [data-fila="propulsie"]').click();
  await c.locator('#at-galerie [data-piesa="elice"]').click();
  await c.locator('#at-el-repede [data-v="6041"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Propeller Ø27.4 with 3 blades, pitch 0.93, flat, left-hand');
  // căutarea (3.Tp↑a), pe numele din limba paginii: „bevel” găsește cele două roți conice; fără potrivire, mesajul în engleză
  await expect(c.locator('#at-cauta')).toHaveAttribute('placeholder', 'Find a piece');
  await c.locator('#at-cauta').fill('bevel');
  await expect(c.locator('#at-galerie [data-piesa]')).toHaveText(['Bevel gear', 'Double bevel gear']);
  // pictogramele (3.Tp↑b) rămân și după traducere: înaintea numelui, ascunse cititoarelor (butonul se numește ca piesa)
  await expect(c.locator('#at-galerie [data-piesa] > svg.at-pict:first-child[aria-hidden="true"]')).toHaveCount(2);
  await expect(c.locator('#at-galerie').getByRole('button', { name: 'Double bevel gear', exact: true })).toHaveAttribute('data-piesa', 'conicaDubla');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'căutarea').toEqual([]);
  await c.locator('#at-cauta').fill('xyz');
  await expect(c.locator('#at-galerie')).toHaveText('No piece matches “xyz”.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'căutarea fără potrivire').toEqual([]);
  await c.locator('#at-cauta').fill('');
  // „Se prinde cu” (3.Ce), pe elicea rămasă deschisă: prinderile ei și piesele care intră în gaura de ax, în engleză; axul
  // deschis de acolo vine de lungimea bună și o spune; de la el, drumul înapoi
  await expect(c.locator('#at-prinde summary')).toContainText('Fits with');
  await expect(c.locator('#at-prinde-are')).toHaveText('1 axle hole');
  await c.locator('#at-prinde summary').click();
  await expect(c.locator('#at-prinde-lista [data-rand="gauraAx"] .at-prinde-unde')).toHaveText('In the axle hole');
  await expect(c.locator('#at-prinde-lista [data-rand="gauraAx"] button')).toHaveText(['Axle']);
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'se prinde cu: elicea').toEqual([]);
  await c.locator('#at-prinde-lista [data-prinde="ax"]').click();
  await expect(c.locator('#at-toast')).toHaveText('Axle of 3: it passes through the piece and sticks out one more stud.');
  await expect(c.locator('#at-nume-piesa')).toHaveText('Axle 3');
  await expect(c.locator('#at-prinde-are')).toHaveText('1 axle');
  await expect(c.locator('#at-prinde-lista [data-rand="capatAx"] .at-prinde-unde')).toHaveText('On the axle');
  // cărămida a rămas „placa cu găuri” din drumul prin galerii, deci primește și ea un ax; apoi grinda și restul
  await expect(c.locator('#at-prinde-lista [data-rand="capatAx"] button').first()).toHaveText('Brick / plate');
  await expect(c.locator('#at-prinde-lista [data-rand="capatAx"] [data-prinde="grinda"]')).toHaveText('Beam');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'se prinde cu: axul').toEqual([]);
  // cărămida (placa 2 × 6 cu cinci găuri): știfturile, locașurile și găurile; roata dințată: grinda perechii
  await c.locator('#at-tipuri [data-fila="caramizi"]').click();
  await expect(c.locator('#at-prinde-are')).toHaveText('12 studs · 12 sockets · 5 pin holes');
  await expect(c.locator('#at-prinde-lista [data-rand="gauraStift"] .at-prinde-unde')).toHaveText('In the pin holes');
  await expect(c.locator('#at-prinde-lista [data-rand="stift"] .at-prinde-unde')).toHaveText('On studs');
  await expect(c.locator('#at-prinde-lista [data-rand="locas"] .at-prinde-unde')).toHaveText('In the sockets (underneath)');
  await c.locator('#at-prinde-lista [data-prinde="clema"]').first().click();
  await expect(c.locator('#at-prinde-are')).toHaveText('1 stud · 1 socket · 1 clip');
  await expect(c.locator('#at-prinde-lista [data-rand="clema"] .at-prinde-unde')).toHaveText('In the clip');
  await expect(c.locator('#at-prinde-lista [data-rand="stift"] .at-prinde-unde')).toHaveText('On the stud');
  await c.locator('#at-tipuri [data-fila="roti"]').click();
  await c.locator('#at-galerie [data-piesa="rotita"]').click();
  await expect(c.locator('#at-prinde-lista [data-rand="pereche"]')).toHaveText('With the 24-tooth mate, the axles sit 24 mm apart: on a beam of 4, in the end holes.Add the beam to the list');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'se prinde cu: roata').toEqual([]);
  // pinionul de șenilă (ADR 0345, 3.Ya): gaura de ax și scobiturile, în care intră bara; apoi înapoi la roata dințată
  await c.locator('#at-galerie [data-piesa="senila"]').click();
  await c.locator('#at-sn-piesa [data-v="pinion"]').click();
  await expect(c.locator('#at-prinde-are')).toHaveText('1 axle hole · 10 sprocket notches');
  await expect(c.locator('#at-prinde-lista [data-rand="scobitura"] .at-prinde-unde')).toHaveText('In the sprocket notches');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'se prinde cu: pinionul').toEqual([]);
  await c.locator('#at-galerie [data-piesa="rotita"]').click();
  await c.locator('#at-prinde summary').click();
  // vederea „Modelul” (3.Tu), cu roata de 24 pusă în ea: rândul unei piese rotunde spune știftul axului, în engleză („axis”,
  // nu „axle”, care e piesa); cuvintele fără diacritice („ax”) se cer aici
  await c.locator('#at-in-model').click();
  await expect(c.locator('#at-m-lista li')).toHaveText([/ axis 1, 1, 0$/]);
  // mutată cu un știft pe X, ca x și y să difere
  await c.locator('#at-m-mutari [data-m="x+"]').click();
  await expect(c.locator('#at-m-lista li')).toHaveText([/ axis 2, 1, 0$/]);
  await expect(c.locator('.model-ales')).toContainText('· axis on stud 2, 1, z 0 plates');
  await expect(c.locator('#at-editor')).toContainText('Round pieces (wheels, propellers) sit with their axis in the middle of a stud: a new one goes on the axis of the chosen one, and a fan rotor goes into its duct.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'modelul').toEqual([]);
  // alipirea (3.Cf-1), în engleză: prinderile roții alese, ținta, un ax alipit în gaura ei, glisat, rotit și desprins
  await expect(c.locator('#at-editor')).toContainText('To join two pieces, choose one, then one of its connections (a dot in the view or a number below): the next piece attaches there and stays linked to it, so it follows when you move it.');
  await expect(c.locator('#at-m-prinderi')).toContainText('Its connections. Choose one, then put the next piece: it attaches there.');
  await expect(c.locator('#at-m-prinderi .fel')).toHaveText(['axle holes']);
  await expect(c.locator('#at-m-prinderi [data-pk="0"]')).toHaveAccessibleName('axle hole 1');
  await c.locator('#at-m-prinderi [data-pk="0"]').click();
  await expect(c.locator('#at-m-tinta')).toHaveText('Target: axle hole 1. Pick the next piece (the tabs above), then “Attach in the model”.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'ținta').toEqual([]);
  await c.locator('#at-vedere-mod [data-v="piesa"]').click();
  await c.locator('#at-tipuri [data-fila="legaturi"]').click();
  await c.locator('#at-galerie [data-piesa="ax"]').click();
  await expect(c.locator('#at-in-model')).toHaveText('Attach in the model');
  await c.locator('#at-in-model').click();
  await expect(c.locator('#at-m-lista li').nth(1)).toHaveText(/^Axle \d+ attached$/);
  await expect(c.locator('.model-ales')).toContainText(/· attached to Gear 24 \(axle end 1 ↔ axle hole 1\)/);
  // verificarea (3.Cg), în engleză: axul e ținut de roată; rezumatul de deasupra listei; ce spune pagina despre ea
  await expect(c.locator('#at-m-stare [data-stare]')).toHaveText(['Held by Gear 24.']);
  await expect(c.locator('#at-m-verificare')).toHaveText('Check: no piece floats and none goes into another. All the pieces hold together.');
  await expect(c.locator('#at-editor')).toContainText('The model checks the pieces: it tells you which one floats (it is not on the table or on another piece and nothing holds it), which one rests on another without a connection, which one would fall off it (its centre of gravity is outside what it rests on, and leaning by at most 15° it finds no neighbouring piece to rest on), which one tips over on the table (its centre of gravity is outside where it stands on the table, and leaning by at most 15° it finds no other support, on the table or on a neighbouring piece) and which one goes into another. The pieces on top press down: one that would stand on its own can fall or tip over under their weight. A piece leaning on a neighbouring piece presses on it too, with part of its weight; if the neighbour cannot hold it, the leaning piece falls as well. And a piece that rests on one that falls, or leans on it, falls with it. It is a warning: the piece stays where you put it.');
  await expect(c.locator('#at-m-mutari [data-m]')).toHaveText(['Other connection', 'Other place on the base', 'Rotate ↻', 'Slide −', 'Slide +', 'Detach']);
  await c.locator('#at-m-mutari [data-m="pg+"]').click();
  await c.locator('#at-m-mutari [data-m="pr"]').click();
  await expect(c.locator('.model-ales')).toContainText('· rotated 90° · slid 4 mm');
  await expect(c.locator('#at-m-prinderi .fel')).toHaveText(['axle ends']);
  await expect(c.locator('#at-m-prinderi [data-pk="1"]')).toHaveAccessibleName('axle end 2');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'piesa alipită').toEqual([]);
  // desprins, axul rămâne în picioare: liber
  await c.locator('#at-m-mutari [data-m="pd"]').click();
  await expect(c.locator('#at-m-lista li').nth(1)).toHaveText(/^Axle \d+ free$/);
  await expect(c.locator('.model-ales')).toContainText(/· free, box corner at -?[\d.]+, -?[\d.]+, -?[\d.]+ mm/);
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'piesa liberă').toEqual([]);
  // răsturnările și jumătățile de pas (3.Cf-2), în engleză: roata, culcată spre față, cu fața în jos, la loc; apoi între știfturi
  await c.locator('#at-m-lista li').nth(0).locator('button').click();
  await expect(c.locator('#at-m-mutari [data-m]')).toHaveText(['← X', 'X →', '↓ Y', 'Y ↑', 'Down', 'Up', 'Rotate ↻', 'Tip ↓', 'Tip →', 'Half steps']);
  await expect(c.locator('#at-m-mutari [data-m="tx"]')).toHaveAccessibleName('Tip towards the front');
  await expect(c.locator('#at-m-mutari [data-m="ty"]')).toHaveAccessibleName('Tip to the right');
  await expect(c.locator('#at-editor')).toContainText('“Tip ↓” and “Tip →” lay the piece over a quarter turn at a time, towards the front or to the right; with “Rotate”, you reach any upright placement. “Half steps” moves by half a stud and half a plate, for Technic pieces. A piece that is tipped over or placed between studs is “free”: it no longer belongs to the grid, but it moves the same way.');
  await expect(c.locator('#at-editor')).toContainText('With the 3D view selected (click it): the arrows move (with Shift, by half a step), PageUp / PageDown raise and lower, R rotates, X and Y tip the piece over, Delete removes.');
  await c.locator('#at-m-mutari [data-m="tx"]').click();
  await expect(c.locator('.model-ales')).toContainText(/· free, box corner at -?[\d.]+, -?[\d.]+, -?[\d.]+ mm · top side facing ↓ Y/);
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'piesa răsturnată').toEqual([]);
  await c.locator('#at-m-mutari [data-m="tx"]').click();
  await expect(c.locator('.model-ales')).toContainText(/ mm · face down/);
  await c.locator('#at-m-mutari [data-m="tx"]').click();
  await c.locator('#at-m-mutari [data-m="tx"]').click();
  await expect(c.locator('#at-m-lista li').nth(0)).toHaveText(/ axis 2, 1, 0$/);
  await c.locator('#at-m-mutari [data-m="fin"]').click();
  await expect(c.locator('#at-m-mutari [data-m="fin"]')).toHaveAttribute('aria-pressed', 'true');
  await c.locator('#at-m-mutari [data-m="x+"]').click();
  await expect(c.locator('.model-ales')).toContainText(/ mm · between studs: x [\d.]+\.5, y [\d.]+, z 0/);
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'între știfturi').toEqual([]);
  await c.locator('#at-m-mutari [data-m="x-"]').click();
  await expect(c.locator('#at-m-lista li').nth(0)).toHaveText(/ axis 2, 1, 0$/);
  await c.locator('#at-m-mutari [data-m="fin"]').click();
  // o roată nu are nicio prindere pentru gaura de ax a altei roți: stă deasupra, cu mesajul în engleză
  await c.locator('#at-m-lista li').nth(0).locator('button').click();
  await c.locator('#at-m-prinderi [data-pk="0"]').click();
  await c.locator('#at-vedere-mod [data-v="piesa"]').click();
  await c.locator('#at-tipuri [data-fila="roti"]').click();
  await c.locator('#at-galerie [data-piesa="rotita"]').click();
  await expect(c.locator('#at-in-model')).toHaveText('Attach in the model');
  await c.locator('#at-in-model').click();
  await expect(c.locator('#at-toast')).toHaveText('Gear 24 has no connection for “axle hole”: the piece sits on top, not attached.');
  await expect(c.locator('#at-m-lista li')).toHaveCount(3);
  // verificarea (3.Cg), în engleză: roata de deasupra (pe a doua placă, z 6,4 … 10,2) nu e ținută de nimic: axul, cu vârful la
  // 7,8, are doar 1,4 mm în gaura ei
  await expect(c.locator('#at-m-lista li').nth(2)).toHaveText('Gear 24 floats axis 2, 1, 2');
  await expect(c.locator('#at-m-stare [data-stare]')).toHaveText(['Floats: it is not on the table and nothing holds it.']);
  await expect(c.locator('#at-m-verificare')).toHaveText('Check: one piece floats.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'verificarea: plutește').toEqual([]);
  // cu o placă mai jos (z 3,2 … 7), intră 0,6 mm în roata de dedesubt; axul o ține acum (toată gaura ei e pe el)
  await c.locator('#at-m-mutari [data-m="z-"]').click();
  await expect(c.locator('#at-m-lista li')).toHaveText([/^Gear 24 goes into another axis 2, 1, 0$/, /^Axle \d+ free$/, /^Gear 24 goes into another axis 2, 1, 1$/]);
  await expect(c.locator('#at-m-stare [data-stare]')).toHaveText(['Goes into Gear 24.', /^Held by Axle \d+\.$/]);
  await expect(c.locator('#at-m-verificare')).toHaveText('Check: 2 pieces go into one another.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'verificarea: intră în alta').toEqual([]);
  // construcțiile (3.Ch), în engleză: numele implicit, în limba paginii; butoanele; piesele construcției, cu timpul; un nume
  // scris de om rămâne cum l-a scris, chiar dacă e un cuvânt din dicționar („Roți”); gol, din nou numele implicit
  await expect(c.locator('#at-c-alege option')).toHaveText(['Build 1']);
  await expect(c.locator('#at-c-nume')).toHaveAttribute('placeholder', 'Build 1');
  await expect(c.locator('#at-c-noua')).toHaveText('New build');
  await expect(c.locator('#at-c-dubla')).toHaveText('Duplicate build');
  await expect(c.locator('#at-c-sterge')).toHaveText('Delete build');
  // construcția ca fișier (ADR 0344, 3.Cx): butoanele și un fișier care nu e o construcție, în engleză
  await expect(c.locator('#at-c-salveaza')).toHaveText('Save as a file');
  await expect(c.locator('#at-c-deschide')).toHaveText('Open a file…');
  await expect(c.locator('#at-c-sablon')).toHaveText('Save as a template');
  await c.locator('#at-c-fisier').setInputFiles({ name: 'ovalul.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"trenulet-circuit"}') });
  await expect(c.locator('#at-toast')).toHaveText('The file isn’t an Easy 3Draw build.');
  // și unul stricat, tăiat la mijloc (3.Cx-2)
  await c.locator('#at-c-fisier').setInputFiles({ name: 'rupt.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"easy3draw-constructie"') });
  await expect(c.locator('#at-toast')).toHaveText('The file is damaged: its text isn’t complete JSON (it may have been cut off while copying).');
  await expect(c.locator('#at-c-piese thead th')).toHaveText(['Piece', 'Pieces', 'Filament', 'Time']);
  await expect(c.locator('#at-c-piese tbody td').first()).toHaveText('Gear 24');
  await expect(c.locator('#at-c-piese tfoot th')).toHaveText('Total');
  await expect(c.locator('#at-c-piese tfoot [data-timp]')).toHaveText(/^(< 1 min|≈ \d+ min|≈ \d+ h( \d+ min)?)$/);
  await expect(c.locator('#at-c-piese')).toContainText('The time comes from the filament, at the printer’s average flow (5 mm³/s, in “The printer and the fit of the pieces”, below): it is approximate and leaves out heating up.');
  await expect(c.locator('#at-model-lista')).toHaveText('Put the build in the print list');
  await expect(c.locator('#at-cote')).toContainText('Time');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'construcțiile').toEqual([]);
  await expect(c.locator('#at-c-sterge')).toBeDisabled();
  await c.locator('#at-c-noua').click();
  await expect(c.locator('#at-c-alege option')).toHaveText(['Build 1', 'Build 2']);
  await c.locator('#at-c-sterge').click();
  await expect(c.locator('#at-c-confirma')).toHaveText('Sure? Yes, delete');
  await c.locator('#at-c-sterge-da').click();
  await expect(c.locator('#at-c-alege option')).toHaveText(['Build 1']);
  await c.locator('#at-c-nume').fill('Roți');
  await c.locator('#at-c-nume').press('Enter');
  await expect(c.locator('#at-c-alege option')).toHaveText(['Roți']);
  await c.locator('#at-c-nume').fill('');
  await c.locator('#at-c-nume').press('Enter');
  await expect(c.locator('#at-c-alege option')).toHaveText(['Build 1']);
  // construcțiile gata (3.Ci), în engleză: panoul, felurile, câmpurile, ce iese pe hârtie (cu punctul zecimal), avertismentul
  // motorului, numele construcției noi și verificarea ei
  await c.locator('#at-cg > summary').click();
  await expect(c.locator('#at-cg > summary')).toHaveText('Ready-made builds');
  await expect(c.locator('#at-cg-fel option')).toHaveText(['Four-wheel chassis', 'Gearbox', 'Crane arm', 'Boat with a propeller', 'Fan', 'Arch bridge', 'Crawler crane']);
  await expect(c.locator('#at-cg-campuri label')).toHaveText([/^Length \(studs\)/, /^Width \(studs\)/, /^Wheels/]);
  await expect(c.locator('#at-cg-roata option')).toHaveText(['Ø30.4', 'Ø43.2', 'Ø56']);
  await expect(c.locator('#at-cg-text')).toHaveText('Between the axles: 48 mm; between the wheels on an axle: 74.2 mm. 13 pieces.');
  await c.locator('#at-cg-lung').fill('7');
  await c.locator('#at-cg-lung').press('Enter');
  await c.locator('#at-cg-roata').selectOption('43.2');
  await expect(c.locator('[data-avert-gata]')).toHaveText(['With Ø43.2 mm wheels, the chassis is at least 8 studs long, so the wheels don’t touch: I made it longer.']);
  await expect(c.locator('#at-cg-text')).toHaveText('Between the axles: 48 mm; between the wheels on an axle: 74.2 mm. 13 pieces.');
  await expect(c.locator('#at-cg-fa')).toHaveText('Make the build');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'construcțiile gata').toEqual([]);
  await c.locator('#at-cg-fa').click();
  await expect(c.locator('#at-c-alege option')).toHaveText(['Build 1', 'Four-wheel chassis']);
  await expect(c.locator('#at-toast')).toHaveText('“Four-wheel chassis” is in the model.');
  await expect(c.locator('#at-m-verificare')).toHaveText('Check: no piece floats and none goes into another. All the pieces hold together.');
  for (const [fel, textul] of [['angrenaje', 'The output axle turns 3 times slower than the input one (one stage). The crank, on the input axle, has an arm of 8 mm. 16 pieces.'],
    ['macara', 'The pivot, 37.8 mm above the table; the tip of the arm, 83.1 mm high and 45.3 mm forward. 10 pieces.'],
    ['barca', 'The propeller axle is 3 studs long; the propeller sits behind the stern. 6 pieces.'],
    ['ventilator', 'The beam has 7 holes, the axle 3 studs; the rotor sits on the axle, in the middle of the housing. 7 pieces.'],
    ['pod', 'Under the vault: 48.2 mm wide and 17.6 mm high; the deck, 22.4 mm above the table. 7 pieces.'],
    // macaraua pe șenile (ADR 0345, 3.Yb): pluralul zalelor din engleză („22 links”) și numerele cu punct
    ['senile', 'Each track has 22 links, on 10-tooth sprockets, with the axles 72 mm apart. The pivot, 67.2 mm above the ground; the tip of the arm, 112.5 mm high and 45.3 mm behind the pivot. 66 pieces.']] as const) {
    await c.locator('#at-cg-fel').selectOption(fel);
    await expect(c.locator('#at-cg-text')).toHaveText(textul);
    expect(await romanaRamasa(page, 'Păstrat la repornire'), `construcțiile gata: ${fel}`).toEqual([]);
  }
  // cabina rotitoare (ADR 0346, 3.Yc): câmpurile și ce iese pe hârtie, în engleză
  await expect(c.locator('#at-cg-cabina option')).toHaveText(['Fixed', 'On a turntable']);
  await c.locator('#at-cg-cabina').selectOption('rotitoare');
  await c.locator('#at-cg-rotire').fill('90');
  await c.locator('#at-cg-rotire').press('Enter');
  await expect(c.locator('#at-cg-text')).toHaveText('Each track has 22 links, on 10-tooth sprockets, with the axles 72 mm apart. The pivot, 73.6 mm above the ground; the tip of the arm, 118.9 mm high and 45.3 mm from the pivot. The cab sits on a turntable, turned by 90°. 68 pieces.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'construcțiile gata: cabina rotitoare').toEqual([]);
  // pinioanele de 14 dinți (3.Ye): câmpul și ce iese pe hârtie, în engleză (stâlpul de 4 rămâne; 2 × 4 zale în plus)
  await expect(c.locator('label[for="at-cg-dinti"]')).toHaveText(/^Sprockets/);
  await expect(c.locator('#at-cg-dinti option')).toHaveText(['10 teeth', '14 teeth']);
  await c.locator('#at-cg-dinti').selectOption('14');
  await expect(c.locator('#at-cg-text')).toHaveText('Each track has 26 links, on 14-tooth sprockets, with the axles 72 mm apart. The pivot, 81 mm above the ground; the tip of the arm, 126.3 mm high and 45.3 mm from the pivot. The cab sits on a turntable, turned by 90°. 76 pieces.');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'construcțiile gata: pinioanele de 14').toEqual([]);
  // construcțiile omului (ADR 0346 §4, 3.Yd): șasiul pus în „Mine”, aleasă din grupul ei, cu textul și butonul lui
  await c.locator('#at-c-sablon').click();
  await expect(c.locator('#at-toast')).toHaveText('“Four-wheel chassis” is in “Ready-made builds”, under “Mine”.');
  await expect(c.locator('#at-cg-fel optgroup[data-ale-mele]')).toHaveAttribute('label', 'Mine');
  await c.locator('#at-cg-fel').selectOption((await c.locator('#at-cg-fel optgroup[data-ale-mele] option').getAttribute('value'))!);
  await expect(c.locator('#at-cg-text')).toHaveText('One of your builds, with 13 pieces: it is made as you saved it, with no fields.');
  await expect(c.locator('#at-cg-scoate')).toHaveText('Remove from mine');
  // redenumirea și ordinea (3.Yd-2): butoanele, câmpul deschis și mesajele
  await expect(c.locator('#at-cg-redenumeste')).toHaveText('Rename');
  await expect(c.locator('#at-cg-sus')).toHaveAttribute('aria-label', 'Move up in “Mine”');
  await expect(c.locator('#at-cg-jos')).toHaveAttribute('aria-label', 'Move down in “Mine”');
  await c.locator('#at-cg-redenumeste').click();
  await expect(c.locator('#at-cg-nume-rand label')).toHaveText('Name');
  await expect(c.locator('#at-cg-nume-da')).toHaveText('Done');
  expect(await romanaRamasa(page, 'Păstrat la repornire'), 'construcțiile omului').toEqual([]);
  await c.locator('#at-cg-nume').fill('');
  await c.locator('#at-cg-nume').press('Enter');
  await expect(c.locator('#at-toast')).toHaveText('A template needs a name.');
  await c.locator('#at-cg-nume').fill('Wagon');
  await c.locator('#at-cg-nume-da').click();
  await expect(c.locator('#at-toast')).toHaveText('“Four-wheel chassis” is now called “Wagon”.');
  // un fișier pus direct ca șablon (3.Cx-3)
  await expect(c.locator('#at-cg-deschide')).toHaveText('Open a file… as a template');
  await c.locator('#at-c-sterge').click();
  await c.locator('#at-c-sterge-da').click();
  await expect(c.locator('#at-c-alege option')).toHaveText(['Build 1']);
  await c.locator('#at-model-goleste').click();
  await c.locator('#at-model-goleste-da').click();
  await expect(c.locator('#at-cote')).toHaveText('The model is empty.');
  await c.locator('#at-vedere-mod [data-v="piesa"]').click();
  for (const fila of ['calibrare', 'dinCvs2']) {
    await c.locator(`#at-tipuri [data-fila="${fila}"]`).click();
    await expect(c.locator(`#at-tipuri [data-fila="${fila}"]`)).toHaveAttribute('aria-pressed', 'true');
    expect(await romanaRamasa(page, 'Păstrat la repornire'), fila).toEqual([]);
  }
  await c.locator('#at-tipuri [data-fila="caramizi"]').click();
  await expect(c.locator('#at-mod-grila [data-mod="forma"]')).toHaveText('Shape');
  // „plăci” la înălțime e placa LEGO (plates), nu placa de lemn (boards)
  await expect(c.locator('label[for="at-placi"]')).toContainText('plates');
  await c.locator('#at-adauga').click();
  await expect(c.locator('#at-rez-lista')).toContainText(/ on \d+ beds? of /);
  // după adăugare: lista de printat și cipul ei (piesele și paturile), tot în engleză
  expect(await romanaRamasa(page, 'Păstrat la repornire')).toEqual([]);
  await faraEroriInJurnal(page);
});

test('formele (ADR 0166): o selecție din cvs2 ajunge în atelierul 3D, la „Din cvs2”; o placă a exportului ajunge în desen, prin Importă', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  // în cvs2: o plăcuță 40 × 20 mm cu o gaură rotundă, importată și aleasă, trimisă la planificator
  await page.locator('[data-actiune="vedere.proiectare"]').click();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40mm" height="20mm" viewBox="0 0 40 20">'
    + '<path d="M0 0 H40 V20 H0 Z M15 10 A5 5 0 1 0 25 10 A5 5 0 1 0 15 10 Z" fill-rule="evenodd"/>'
    // o cale deschisă (o linie): se numără și se lasă afară
    + '<path d="M0 25 H40 V30" fill="none" stroke="black"/></svg>';
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'placuta.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await page.getByTestId('lista-vectori').locator('li').getByText('placuta').click();
  const trimite = page.locator('[data-context="extensii.trimite-selectia"]');
  await expect(trimite).toHaveAccessibleName('Trimite la Easy 3Draw');
  await trimite.click();
  // planificatorul: în 3D, la „Din cvs2”, cu forma ridicată la 3,2 mm
  await expect(c.locator('#at-tipuri [data-fila="dinCvs2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(c.locator('#at-forma-info')).toHaveText('2 contururi închise, 40 × 20 mm; 1 deschis, lăsat afară');
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,2 mm');
  await c.locator('#at-f-grosime').evaluate((e) => { (e as HTMLInputElement).value = '5'; e.dispatchEvent(new Event('change', { bubbles: true })); });
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 5 mm');
  await c.locator('#at-adauga').click();
  await expect(c.locator('#at-tabel')).toContainText('Formă din cvs2, 5 mm');
  // știfturile LEGO pe formă (ADR 0288): implicit fără; pe grilă, centrată, 8 (patru de o parte a găurii, patru de cealaltă:
  // pe rândurile la 4 mm de mijloc, la 16 și 8 mm de mijlocul găurii; pe rândul din mijloc, știftul de la 8 mm ar fi la 8 mm de
  // gaură, sub 5 + 2,4 + 0,8 = 8,2)
  await expect(c.locator('#at-f-stifturi [aria-pressed="true"]')).toHaveText('Fără');
  await expect(c.locator('#at-f-grila')).toHaveCount(0);
  await c.locator('#at-f-stifturi [data-v="da"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 5 mm, cu știfturi');
  await expect(c.locator('#at-f-grila [aria-pressed="true"]')).toHaveText('Centrată pe formă');
  await expect(c.locator('#at-f-stifturi-info')).toHaveText('8 știfturi pe grila de 8 mm, doar unde încap întregi, cu 0,8 mm de material în jur.');
  await expect(c.locator('#at-cote')).toContainText('× 6,9 mm');
  await c.locator('#at-f-grila [data-v="foaie"]').click();
  await expect(c.locator('#at-f-grila [aria-pressed="true"]')).toHaveText('Ca în foaia cvs2');
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 5 mm, cu știfturi pe grila foii');
  await expect(c.locator('#at-f-stifturi-info')).toHaveText(/^\d+ știft(uri)? pe grila de 8 mm|^Niciun știft/);
  await c.locator('#at-f-stifturi [data-v="nu"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 5 mm');
  await expect(c.locator('#at-f-grila')).toHaveCount(0);
  // fără știfturi e aceeași piesă ca înainte: se adună pe rândul ei
  await c.locator('#at-adauga').click();
  await expect(c.locator('#at-lista tr[data-id] td:first-child')).toHaveText(['Formă din cvs2, 5 mm']);
  await expect(c.locator('#at-lista tr[data-id] .pas-n')).toHaveText(['2']);
  // și în lista salvată e piesa de până acum, fără câmpurile noi: o listă salvată de 18.53.0 se adună cu ea
  const formeSalvate = async () => {
    type Lista = { lista?: { def: Record<string, unknown>; bucati?: number }[] };
    const d = (await stocat(page, 'db:atelier/curent')) as (Lista & { valoare?: Lista }) | undefined;
    return (d?.valoare?.lista ?? d?.lista ?? []).filter((x) => x.def['tip'] === 'dinCvs2').map((x) => ['stifturi' in x.def, 'grila' in x.def, x.bucati]);
  };
  await expect.poll(formeSalvate).toEqual([[false, false, 2]]);
  // exportul CNC: placa 1, „În desenul cvs2” → fereastra Importă a lui cvs2, „Propus de Easy 3Draw”
  await c.locator('[data-mod="2d"]').first().click();
  await c.locator('#btn-export').click();
  await expect(c.locator('#e-cvs2')).toBeEnabled({ timeout: 30_000 });
  // o placă de 400 × 300 mm: piesele ovalului încap pe mai multe plăci, iar fiecare își propune DXF-ul ei
  for (const [cale, v] of [['placa.0', '400'], ['placa.1', '300']] as const) {
    await c.locator(`[data-cale="${cale}"]`).first().evaluate((e, x) => {
      (e as HTMLInputElement).value = x;
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, v);
  }
  const inDesen = c.locator('[data-in-desen="placi/placa_2.dxf"]');
  await expect(inDesen).toHaveText('În desenul cvs2', { timeout: 30_000 });
  await expect(c.locator('[data-in-desen="placi/placa_1.dxf"]')).toHaveText('În desenul cvs2');
  await inDesen.click();
  await expect(page.locator('#import-titlu')).toContainText('Importă: placa_2.dxf');
  await expect(page.getByTestId('import-de')).toHaveText('Propus de Easy 3Draw');
  const randuri = await page.getByTestId('lista-vectori').locator('li').count();
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('lista-vectori').locator('li')).toHaveCount(randuri + 1);
  await faraEroriInJurnal(page);
});

test('știfturile pe forma din cvs2 (ADR 0288): numărul spus în editor e al grilei alese, cât are piesa', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  await deschide(page);
  const c = cadru(page);
  await expect(c.locator('#stare')).not.toHaveText('—');
  // un pătrat de 6,5 mm: centrat, încape un știft (6,5 ≥ 2 · (2,4 + 0,8)); pe grila foii, știftul ar sta la 4 + 8k mm de colțul
  // foii, deci aproape mereu prea aproape de o margine
  await page.locator('[data-actiune="vedere.proiectare"]').click();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="6.5mm" height="6.5mm" viewBox="0 0 6.5 6.5"><path d="M0 0 H6.5 V6.5 H0 Z"/></svg>';
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'patrat.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await page.getByTestId('lista-vectori').locator('li').getByText('patrat').click();
  await page.locator('[data-context="extensii.trimite-selectia"]').click();
  await expect(c.locator('#at-forma-info')).toHaveText('1 contur închis, 6,5 × 6,5 mm');
  await c.locator('#at-f-stifturi [data-v="da"]').click();
  // cât spune editorul și cât are piesa („Se prinde cu”), pe fiecare grilă
  const spus = async () => {
    const t = (await c.locator('#at-f-stifturi-info').textContent()) ?? '';
    return t.startsWith('Niciun') ? 0 : Number(/^(\d+) /.exec(t)?.[1] ?? NaN);
  };
  const are = async () => ((await c.locator('#at-prinde').isHidden()) ? 0
    : Number(/^(\d+) știft/.exec((await c.locator('#at-prinde-are').textContent()) ?? '')?.[1] ?? NaN));
  await expect(c.locator('#at-f-stifturi-info')).toHaveText('1 știft pe grila de 8 mm, doar unde încap întregi, cu 0,8 mm de material în jur.');
  await expect.poll(are).toBe(1);
  await c.locator('#at-f-grila [data-v="foaie"]').click();
  await expect(c.locator('#at-nume-piesa')).toHaveText('Formă din cvs2, 3,2 mm, cu știfturi pe grila foii');
  await expect.poll(async () => [await spus(), await are()]).toEqual([0, 0]);
  await expect(c.locator('#at-f-stifturi-info')).toHaveText('Niciun știft nu încape pe formă.');
  await expect(c.locator('#at-avert')).toContainText('Niciun știft nu încape pe formă: un știft cere un loc de 6,4 mm, cu 0,8 mm de material în jur.');
});

test('pornirea (ADR 0139): în clipa lui „pornit”, pagina planificatorului e gata (butonul Circuite are handler), de trei ori la rând', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles(ZIP);
  await page.locator('[data-extensii="instaleaza"]').click();
  for (let k = 0; k < 3; k++) {
    if (await page.locator('iframe.cadru-extensie').count()) {
      await page.locator('[data-extensii="inchide-fereastra"]').click();
      await expect(page.locator('iframe.cadru-extensie')).toHaveCount(0);
    }
    await page.locator('[data-extensii="buton"]').click();
    await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
    // Starea gazdei, citită la fiecare cadru al paginii: la prima apariție a lui „pornit”, cadrul e întrebat pe loc. Înainte,
    // de cele mai multe ori nici pagina nu era pusă, iar o dată butonul exista fără handler.
    await page.waitForFunction(() => document.querySelector('[data-testid="spatiu-extensie"]')?.getAttribute('data-stare') === 'pornit', null, { polling: 'raf' });
    const f = await (await page.locator('iframe.cadru-extensie').elementHandle())!.contentFrame();
    expect(await f!.evaluate(() => typeof document.querySelector<HTMLButtonElement>('#btn-circuite')?.onclick)).toBe('function');
  }
});
