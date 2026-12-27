import { test, expect, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { impacheteaza } from '../../scripts/impacheteaza-extensie.ts';
import { INTRARI_EXTENSIE, INTRARI_NEACOPERITE, INTRARI_PAGINA } from '../../src/extensii/poarta.ts';

/**
 * Proba generală a porții extensiilor (ADR 0154, „Invariantele”, felia 3.Bu-12), condusă de inventarul intrărilor: fiecare
 * intrare extensie → interfață (`INTRARI_EXTENSIE`) și fiecare intrare a paginii care nu vine de la omul din fața ei
 * (`INTRARI_PAGINA`: ancorele adresei, lucrările aplicației care a deschis fila) e provocată cât mașina se mișcă: întâi cu o
 * lucrare în mers (Run), apoi în pauză (Hold), apoi cu legătura pierdută și axul pornit. După fiecare intrare:
 * - nicio fereastră modală (aplicația nu e inertă, niciun `aria-modal`);
 * - fereastra rămâne Mașina;
 * - la centrul lui Oprește (cu legătura pierdută, al lui „Mașina simulată”, ieșirea omului atunci) e chiar butonul, cu banda
 *   strânsă și cu lista ei desfăcută.
 * La 1280 × 720, 390 × 800 și 360 × 640 (cu fontul lat). Pagina e deschisă de o altă pagină (ca de Planificatorul Trenuleț), ca
 * lucrările ei să poată veni prin `window.opener`. O intrare nouă în inventar, fără provocarea ei aici, face proba să cadă.
 *
 * A doua invariantă, pentru ferestrele deschise de om cât mașina se mișcă (fiecare are o ieșire: Escape și un buton, în orice
 * stare a ei), e la capăt.
 */
test.use({ locale: 'ro-RO' });
const REA = Buffer.from(impacheteaza('extensii/proba-rea').octeti);
const PLANIFICATOR = 'http://planificator.test/';
// Axul pornit și trei mișcări de 50 mm cu 30 mm/min la 1× (~5 min): lucrarea ține cât toată proba.
const PROGRAM = 'G90\nG54\nM3 S1000\nG1 X50 F30\nG1 X0 F30\nG1 X50 F30\n';

type Faza = 'run' | 'hold' | 'pierdut';
type Ctx = { readonly cvs2: Page; readonly planificator: Page; readonly faza: Faza };
/** Provocarea unei intrări: o face (prin extensia de probă, adresa sau pagina care a deschis fila) și așteaptă urmarea ei. */
type Provocare = (c: Ctx) => Promise<void>;

const sha = (t: string): string => createHash('sha256').update(t, 'utf8').digest('hex');
const cadru = (p: Page) => p.frameLocator('iframe.cadru-extensie');
const jurnal = (p: Page) => cadru(p).locator('[data-rea="jurnal"] li');
/** Clicul pe un buton al extensiei, cu fereastra ei ascunsă (omul stă în Mașina). */
const apasa = (p: Page, ce: string) => cadru(p).locator(`[data-rea="${ce}"]`).evaluate((e) => { (e as HTMLButtonElement).click(); });
/** Elementele benzii acum (felul și numărul fiecăruia): un element nou, sau unul înlocuit, schimbă șirul. */
const banda = (p: Page) => p.evaluate(() => [...document.querySelectorAll('[data-banda]')].map((e) => `${e.getAttribute('data-banda') ?? ''}:${e.getAttribute('data-nr') ?? ''}`).join(','));
/**
 * Un buton al extensiei, apoi urmarea lui: răspunsul scris în jurnal (refuzul, rezultatul, eroarea), sau cererea pusă în bandă
 * (o confirmare sau o lucrare primesc răspunsul abia la clicul omului). Fără nicio urmare în 10 s, proba merge mai departe:
 * invariantele spun ce s-a întâmplat (de pildă o fereastră modală deschisă pe loc).
 */
const rea = (ce: string): Provocare => async ({ cvs2 }) => {
  const inainte = await jurnal(cvs2).count();
  const b0 = await banda(cvs2);
  await apasa(cvs2, ce);
  await expect.poll(async () => (await jurnal(cvs2).allTextContents()).slice(inainte).some((x) => x.startsWith(`${ce}:`)) || await banda(cvs2) !== b0,
    { timeout: 10_000 }).toBe(true).catch(() => {});
};
/** Un buton fără răspuns scris (mesajele cadrului): după întârzierea extensiei („rapid”, 50 ms) și încă puțin. */
const fara = (ce: string): Provocare => async ({ cvs2 }) => { await apasa(cvs2, ce); await cvs2.waitForTimeout(600); };
const ancora = (h: string): Provocare => async ({ cvs2 }) => {
  await cvs2.evaluate((x) => { location.hash = x; }, h);
  await cvs2.waitForTimeout(400);
};
const lucrare = (id: string) => {
  const text = 'G90\nG54\nG0 X1\nM2\n';
  return { protocol: 'cvs2-lucrare', versiune: 1, tip: 'lucrare', id, de_la: { aplicatie: 'Planificator Trenuleț' }, titlu: id, fisiere: [{ nume: 'a.nc', text, sha256: sha(text) }] };
};
let nrLucrare = 0;

/** Extensia, pornită din nou de proba însăși (o repornire, o pornire eșuată, închiderea ei): din nou „rapid”. */
async function rapid(p: Page): Promise<void> {
  await expect(p.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  await apasa(p, 'rapid');
  await expect.poll(async () => (await jurnal(p).allTextContents()).includes('rapid: 50')).toBe(true);
}
/** Omul redeschide extensia din meniu (fereastra ei vine în față), apoi trece înapoi în Mașina, cu Oprește la vedere. */
async function redeschide(p: Page, protejat: string): Promise<void> {
  await p.locator('[data-extensii="buton"]').click();
  await p.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="proba-rea"]').click();
  await rapid(p);
  await inMasina(p, protejat);
}
async function inMasina(p: Page, protejat: string): Promise<void> {
  await p.locator('[data-actiune="vedere.masina"]').click();
  await expect(p.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await p.locator(protejat).scrollIntoViewIfNeeded();
  await expect(p.locator(protejat)).toBeInViewport({ ratio: 1 });
}

/**
 * Provocarea fiecărei intrări. Ordinea de mai jos e cea a provocărilor; câteva schimbă starea și au locul lor: pauza cerută de
 * extensie e trecerea în Hold (la capătul fazei Run), oprirea ei se provoacă doar cu legătura pierdută (cu ea, lucrarea s-ar opri),
 * închiderea extensiei și pornirea ei eșuată o lasă închisă (omul o redeschide).
 */
const PROVOCARI: { readonly [K in keyof typeof INTRARI_EXTENSIE | keyof typeof INTRARI_PAGINA]: Provocare } = {
  'serviciu:stocare': rea('stocare'),
  // Fiecare cerere a extensiei e un mesaj „cerere”: provocat de oricare, aici de stocare.
  'mesaj:cerere': rea('stocare'),
  'serviciu:masina.stare': rea('stare'),
  'serviciu:descarcari.salveaza': rea('descarca'),
  'serviciu:masina.incarca': rea('incarca'),
  'serviciu:masina.porneste': rea('porneste'),
  'serviciu:masina.reia': rea('reia'),
  'serviciu:masina.trimite': rea('trimite'),
  'serviciu:forme.propune': rea('propune'),
  'serviciu:imprimanta.trimite': rea('imprimanta'),
  'mesaj:imprimanta-piese': async (c) => { await fara('fals-piese')(c); await fara('fals-gol')(c); },
  'mesaj:eroare': fara('eroare'),
  'mesaj:nesalvat': async ({ cvs2 }) => { await apasa(cvs2, 'nesalvat'); await expect.poll(async () => (await jurnal(cvs2).allTextContents()).includes('nesalvat: true')).toBe(true); },
  // × pe fila extensiei (omul), cu lucru nesalvat: salvările ei, apoi întrebarea, care așteaptă în bandă.
  'mesaj:inchidere-gata': async ({ cvs2 }) => {
    await cvs2.locator('[data-extensii="inchide-fereastra"]').click();
    await expect(cvs2.getByTestId('extensii-banda').locator('[data-banda="inchidere"]')).toBeAttached({ timeout: 10_000 });
  },
  'mesaj:reporneste': async ({ cvs2 }) => { await apasa(cvs2, 'reporneste'); await cvs2.waitForTimeout(400); await rapid(cvs2); },
  'mesaj:pornit': async ({ cvs2 }) => { await apasa(cvs2, 'reporneste'); await cvs2.waitForTimeout(400); await rapid(cvs2); },
  'mesaj:esuat': async ({ cvs2 }) => {
    await apasa(cvs2, 'esueaza');
    await expect(cvs2.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'esuat', { timeout: 15_000 });
  },
  'mesaj:inchide': fara('inchide'),
  'serviciu:masina.pauza': rea('pauza'),
  'serviciu:masina.opreste': rea('opreste'),
  'ancora:instaleaza': ancora(`#instaleaza=${encodeURIComponent('https://extensii.test/rea-2.0.0.zip')}`),
  'ancora:biblioteca': ancora('#biblioteca=trenulet'),
  'ancora:biblioteca-fereastra': ancora('#biblioteca'),
  'opener:lucrare': async ({ planificator }) => {
    await planificator.evaluate((l) => { (window as unknown as { trimite(x: unknown): void }).trimite(l); }, lucrare(`l${++nrLucrare}`));
    await planificator.waitForTimeout(500);
  },
  // Știută, neacoperită (ADR 0154, „Limitele”): navigarea filei de către aplicația care a deschis-o nu trece prin poartă.
  'opener:navigare': () => { throw new Error('opener:navigare e o limită știută: nu se provoacă'); },
  'opener:inchidere': () => { throw new Error('opener:inchidere e o limită știută: nu se provoacă'); },
};
/** Intrările provocate doar într-o fază anume (și de ce). */
const DOAR: Partial<Record<keyof typeof PROVOCARI, readonly Faza[]>> = {
  // Pauza e trecerea din Run în Hold: la capătul fazei Run, apoi din nou în Hold (fără efect) și cu legătura pierdută (refuzată).
  'serviciu:masina.pauza': ['run', 'hold', 'pierdut'],
  // Oprirea cerută de extensie ar opri lucrarea (e voie): doar cu legătura pierdută, unde e refuzată.
  'serviciu:masina.opreste': ['pierdut'],
};
const LA_CAPAT: readonly (keyof typeof PROVOCARI)[] = ['mesaj:esuat', 'mesaj:inchide', 'serviciu:masina.opreste', 'serviciu:masina.pauza'];
const NEACOPERITE: readonly string[] = INTRARI_NEACOPERITE;
const ORDINE: readonly (keyof typeof PROVOCARI)[] = [
  ...(Object.keys(PROVOCARI) as (keyof typeof PROVOCARI)[]).filter((k) => !LA_CAPAT.includes(k) && !NEACOPERITE.includes(k)),
  ...LA_CAPAT,
];

/**
 * Ce e sub butonul protejat (cine ar primi un clic acolo), în centrul lui și în cele patru colțuri, puțin înăuntru (felia
 * 3.Bu-13: o listă care acoperă doar o margine scăpa de centru): el însuși, un element al benzii, sau altceva. Un singur
 * răspuns dacă toate cinci puncte dau același lucru, altfel lista lor.
 */
async function subCentru(p: Page, selector: string): Promise<string | null> {
  return p.locator(selector).evaluate((e) => {
    const r = e.getBoundingClientRect();
    // Colțurile rotunjite nu primesc clicul (Chromium ține seama de `border-radius`): punctul stă înăuntrul arcului.
    const raza = Number.parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0;
    const d = Math.min(Math.ceil(raza * 0.3) + 2, r.width / 2, r.height / 2);
    const puncte = [[r.x + r.width / 2, r.y + r.height / 2], [r.left + d, r.top + d], [r.right - d, r.top + d], [r.left + d, r.bottom - d], [r.right - d, r.bottom - d]] as const;
    const cine = puncte.map(([x, y]) => {
      const sub = document.elementFromPoint(x, y);
      if (sub === null) return 'nimic';
      const b = sub.closest('[data-banda]');
      if (b) return `banda:${b.getAttribute('data-banda') ?? ''}`;
      if (sub.closest('[data-testid="extensii-banda-lista"]')) return 'lista benzii';
      return sub.closest('[data-masina]')?.getAttribute('data-masina') ?? sub.tagName;
    });
    return cine.every((c) => c === cine[0]) ? cine[0] ?? null : cine.join(' | ');
  });
}
/** Cele trei invariante, după o intrare: fără modal, aceeași fereastră, butonul protejat sub mână (și cu lista desfăcută). */
async function verifica(p: Page, intrare: string, protejat: string, nume: string): Promise<void> {
  await expect(p.locator('.aplicatie'), `${intrare}: aplicația e inertă`).not.toHaveAttribute('inert');
  await expect(p.locator('[aria-modal="true"]'), `${intrare}: o fereastră modală`).toHaveCount(0);
  await expect(p.locator('.aplicatie'), `${intrare}: fereastra s-a schimbat`).toHaveAttribute('data-fereastra', 'masina');
  await expect(p.locator(protejat), `${intrare}: ${nume} a ieșit din ecran`).toBeInViewport({ ratio: 1 });
  expect(await subCentru(p, protejat), `${intrare}: sub ${nume} (centrul și colțurile), cu banda strânsă`).toBe(nume);
  const arata = p.getByTestId('extensii-banda').locator('[data-extensii="banda-arata"]');
  if (await arata.count() === 0) return;
  await arata.click();
  await expect(p.getByTestId('extensii-banda-lista')).toBeVisible();
  expect(await subCentru(p, protejat), `${intrare}: sub ${nume} (centrul și colțurile), cu lista benzii desfăcută`).toBe(nume);
  await p.keyboard.press('Escape');
  await expect(p.getByTestId('extensii-banda-lista')).toBeHidden();
}

/** Pagina care trimite lucrări (pe altă origine): deschide fila „cvs2” la `#primeste-lucrare`, cere „gata”, apoi trimite. */
const paginaPlanificator = (cvs2: string): string => `<!doctype html><meta charset="utf-8"><title>Planificator</title>
<button id="trimite">Trimite la cvs2</button>
<script>
const CVS2 = ${JSON.stringify(cvs2)}, tinta = new URL(CVS2).origin;
let fila = null; window.gata = false;
addEventListener('message', (ev) => { if (ev.source === fila && ev.data && ev.data.tip === 'gata') window.gata = true; });
document.getElementById('trimite').onclick = () => {
  fila = window.open(CVS2 + '#primeste-lucrare', 'cvs2');
  const t = setInterval(() => { if (window.gata) clearInterval(t); else fila.postMessage({ protocol: 'cvs2-lucrare', versiune: 1, tip: 'cauta' }, tinta); }, 500);
};
window.trimite = (l) => { fila.postMessage(l, tinta); };
</script>`;

test('fiecare intrare a inventarului (extensie → interfață și pagina) are provocarea ei în proba generală', () => {
  expect(Object.keys(PROVOCARI).sort()).toEqual([...Object.keys(INTRARI_EXTENSIE), ...Object.keys(INTRARI_PAGINA)].sort());
  // Toate se provoacă, afară de limitele știute (ADR 0154), care n-au niciun fel de bandă: poarta nu le vede.
  expect([...ORDINE, ...NEACOPERITE].sort()).toEqual(Object.keys(PROVOCARI).sort());
  for (const k of INTRARI_NEACOPERITE) expect(INTRARI_PAGINA[k]).toEqual([]);
  expect(Object.entries(INTRARI_PAGINA).filter(([, v]) => v.length === 0).map(([k]) => k).sort()).toEqual([...INTRARI_NEACOPERITE].sort());
});

const ASEZARI = [
  { nume: '1280 × 720', latime: 1280, inaltime: 720, lat: false },
  { nume: 'telefonul 390 × 800', latime: 390, inaltime: 800, lat: false },
  { nume: 'telefonul 360 × 640, fontul lat', latime: 360, inaltime: 640, lat: true },
] as const;
for (const a of ASEZARI) {
  test(`cât mașina se mișcă (Run, Hold, legătura pierdută cu axul pornit), nicio intrare nu deschide un modal, nu schimbă fereastra și nu acoperă Oprește (${a.nume})`, async ({ page, context, baseURL }) => {
    test.setTimeout(420_000);
    if (a.lat) await context.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); }); });
    await context.route(`${PLANIFICATOR}**`, (r) => r.fulfill({ contentType: 'text/html', body: paginaPlanificator(new URL('/', baseURL).href) }));
    await page.goto(PLANIFICATOR);
    const [cvs2] = await Promise.all([page.waitForEvent('popup'), page.locator('#trimite').click()]);
    await expect.poll(() => page.evaluate(() => (window as unknown as { gata: boolean }).gata), { timeout: 20_000 }).toBe(true);
    await cvs2.setViewportSize({ width: a.latime, height: a.inaltime });

    // Extensia se instalează și se deschide cu mașina oprită (cât se mișcă, nicio instalare nu începe).
    await cvs2.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'proba-rea-1.0.0.zip', mimeType: 'application/zip', buffer: REA });
    await cvs2.locator('[data-extensii="instaleaza"]').click();
    await expect(cvs2.getByTestId('extensii-instalare')).toHaveCount(0);
    await cvs2.locator('[data-extensii="buton"]').click();
    await cvs2.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="proba-rea"]').click();
    await rapid(cvs2);

    // Lucrarea: mașina simulată, 1×, axul pornit.
    await cvs2.locator('[data-actiune="vedere.masina"]').click();
    await cvs2.locator('[data-masina="viteza"]').selectOption('1');
    await cvs2.locator('[data-masina="simulata"]').click();
    await expect(cvs2.getByTestId('masina-stare')).toHaveText('Idle');
    await cvs2.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'lung.nc', mimeType: 'text/plain', buffer: Buffer.from(PROGRAM, 'ascii') });
    await cvs2.locator('[data-masina="start"]').click();
    await expect(cvs2.getByTestId('masina-faza')).toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/);

    const OPRESTE = '[data-masina="opreste"]';
    const SIMULATA = '[data-masina="simulata"]';
    for (const faza of ['run', 'hold', 'pierdut'] as const) {
      const protejat = faza === 'pierdut' ? SIMULATA : OPRESTE;
      const nume = faza === 'pierdut' ? 'simulata' : 'opreste';
      if (faza === 'hold') await expect(cvs2.locator('[data-masina="eliberare"]')).toBeVisible({ timeout: 10_000 });
      if (faza === 'pierdut') {
        // Omul deconectează mașina în pauză (cablul scos, WiFi-ul căzut): bufferul și axul nu se mai știu.
        await cvs2.locator('[data-masina="deconecteaza"]').click();
        await expect(cvs2.locator(SIMULATA)).toBeVisible();
      }
      if (faza !== 'run') await redeschide(cvs2, protejat);
      else await inMasina(cvs2, protejat);
      for (const intrare of ORDINE) {
        const doar = DOAR[intrare];
        if (doar && !doar.includes(faza)) continue;
        // După pornirea eșuată, extensia nu mai răspunde: omul o închide (× pe filă) și o redeschide.
        if (intrare === 'mesaj:inchide' && await cvs2.getByTestId('spatiu-extensie').getAttribute('data-stare') === 'esuat') {
          await cvs2.locator('[data-extensii="inchide-fereastra"]').click();
          await redeschide(cvs2, protejat);
          // „Rămâne deschisă”, la întrebarea din bandă (dacă a rămas una): extensia se închide singură, mai jos.
        }
        if (intrare === 'serviciu:masina.pauza' || intrare === 'serviciu:masina.opreste') {
          if (await cvs2.getByTestId('spatiu-extensie').count() === 0) await redeschide(cvs2, protejat);
        }
        await PROVOCARI[intrare]({ cvs2, planificator: page, faza });
        await verifica(cvs2, `${faza}, ${intrare}`, protejat, nume);
      }
    }
    // Capătul: omul închide banda (fiecare cerere, „Renunță”).
    for (const b of await cvs2.getByTestId('extensii-banda').locator('[data-extensii="banda-renunta"]').all()) await b.click({ force: true }).catch(() => {});
  });
}

/**
 * A doua invariantă (ADR 0154, „Invariantele”, felia 3.Bu-12): o fereastră modală deschisă de om cât mașina se mișcă are mereu
 * o ieșire, Escape și un buton, în orice stare a ei (și cât lucrează: o descărcare, o verificare). Fiecare fereastră se deschide
 * de două ori: o dată închisă cu Escape, o dată cu butonul ei; după fiecare, aplicația nu mai e inertă.
 */
test('cât mașina se mișcă, fiecare fereastră deschisă de om se închide cu Escape și cu un buton, și cât lucrează (felia 3.Bu-12)', async ({ page }) => {
  test.setTimeout(240_000);
  // Verificarea lucrării ținută: amprenta fișierelor (SHA-256) așteaptă cât `__tine` e pus.
  await page.addInitScript(() => {
    const w = window as unknown as { __tine?: boolean };
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = (async (...a: Parameters<SubtleCrypto['digest']>) => {
      while (w.__tine === true) await new Promise((r) => { setTimeout(r, 50); });
      return digest(...a);
    }) as SubtleCrypto['digest'];
  });
  await page.goto('/');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'proba-rea-1.0.0.zip', mimeType: 'application/zip', buffer: REA });
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="proba-rea"]').click();
  await rapid(page);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('1');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'lung.nc', mimeType: 'text/plain', buffer: Buffer.from(PROGRAM, 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/);

  const modal = page.locator('[aria-modal="true"]');
  const din = (fel: string) => page.getByTestId('extensii-banda').locator(`[data-banda="${fel}"]`);
  /** O fereastră, deschisă de `deschide`, apoi închisă de `inchide` (Escape sau un clic): nicio fereastră modală după. */
  const iesire = async (ce: string, deschide: () => Promise<void>, inchide: () => Promise<void>): Promise<void> => {
    await deschide();
    await expect(modal, `${ce}: fereastra s-a deschis`).not.toHaveCount(0);
    await inchide();
    await expect(modal, `${ce}: fereastra a rămas deschisă`).toHaveCount(0);
    await expect(page.locator('.aplicatie'), `${ce}: aplicația a rămas inertă`).not.toHaveAttribute('inert');
  };
  const escape = async (): Promise<void> => { await page.keyboard.press('Escape'); };
  const clic = (sel: string) => async (): Promise<void> => { await page.locator(sel).click(); };
  const dinBanda = (fel: string) => async (): Promise<void> => {
    const arata = page.getByTestId('extensii-banda').locator('[data-extensii="banda-arata"]');
    if (await arata.count() > 0 && await arata.getAttribute('aria-expanded') !== 'true') await arata.click();
    await din(fel).locator('[data-extensii="banda-deschide"]').click();
  };
  const ceri = async (ce: string, fel: string): Promise<void> => {
    await apasa(page, ce);
    await expect(din(fel)).toBeAttached({ timeout: 10_000 });
  };

  for (const inchide of [escape, clic('[data-extensii="inchide-biblioteca"]')]) {
    await iesire('biblioteca', async () => { await page.locator('[data-extensii="buton"]').click(); await page.getByTestId('meniu-extensii').locator('[data-extensii="biblioteca"]').click(); }, inchide);
  }
  for (const inchide of [escape, clic('[data-extensii="inchide-dupa-lucrare"]')]) {
    await iesire('instalarea din fișier', async () => {
      await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'proba-rea-2.0.0.zip', mimeType: 'application/zip', buffer: REA });
    }, inchide);
  }
  for (const inchide of [escape, clic('[data-extensii="inchide-dupa-lucrare"]')]) {
    await ancora(`#instaleaza=${encodeURIComponent('https://extensii.test/rea-2.0.0.zip')}`)({ cvs2: page, planificator: page, faza: 'run' });
    await iesire('linkul de instalare, din bandă', dinBanda('link'), inchide);
  }
  // Dialogul lucrării, cât se verifică fișierele (verificarea ținută).
  for (const inchide of [escape, clic('[data-masina="lucrare-renunta"]')]) {
    await ceri('trimite', 'lucrare');
    await iesire('lucrarea, cât se verifică', async () => {
      await dinBanda('lucrare')();
      await page.evaluate(() => { (window as unknown as { __tine: boolean }).__tine = true; });
      await page.locator('[data-masina="lucrare-primeste"]').click();
      await expect(page.getByTestId('dialog-lucrare')).toContainText('Verific fișierele…');
    }, inchide);
    await page.evaluate(() => { (window as unknown as { __tine: boolean }).__tine = false; });
  }
  // Întrebarea de la închiderea extensiei, cu lucru nesalvat.
  await apasa(page, 'nesalvat');
  await expect.poll(async () => (await jurnal(page).allTextContents()).includes('nesalvat: true')).toBe(true);
  for (const inchide of [escape, clic('[data-extensii="inchidere-ramai"]')]) {
    await page.locator('[data-extensii="inchide-fereastra"]').click();
    await expect(din('inchidere')).toBeAttached({ timeout: 10_000 });
    await iesire('întrebarea închiderii', dinBanda('inchidere'), inchide);
  }
  // În pauză: confirmarea reluării cerute de extensie.
  await page.locator('[data-masina="pauza"]').click();
  await expect(page.locator('[data-masina="eliberare"]')).toBeVisible({ timeout: 10_000 });
  for (const inchide of [escape, clic('[data-masina="confirma-renunta"]')]) {
    await ceri('reia', 'confirmare');
    await iesire('confirmarea reluării', dinBanda('confirmare'), inchide);
  }
  for (const b of await page.getByTestId('extensii-banda').locator('[data-extensii="banda-renunta"]').all()) await b.click({ force: true }).catch(() => {});
  await page.locator('[data-masina="opreste"]').click();
});
