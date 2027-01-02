import { test, expect, type Page } from '@playwright/test';
import { impacheteaza, scrieZip } from '../../scripts/impacheteaza-extensie.ts';
import { citesteZip } from '../../src/extensii/zip.ts';
import { faraEroriInJurnal } from './ajutor-jurnal.ts';
import { clicDupaReaparitie } from './ajutor-extensii.ts';
import { pornesteControler } from './controlerWebSocket.ts';

/**
 * Poarta extensiilor (ADR 0154, felia 3.Bu-9), din probele celor două recenzii ale lui 3.Bu-8: cât mașina se mișcă (o lucrare
 * pornită), nicio cerere a unei extensii nu schimbă fereastra și nu deschide un dialog: un desen propus, o lucrare trimisă (și la
 * fiecare 300 ms), piese la imprimantă, un răspuns „imprimanta-piese” necerut (portul prins de extensie, și doar cu `stocare`), un
 * răspuns gol întârziat la „Din Easy 3Draw…”, închiderea ferestrei ei. Cererile așteaptă în banda extensiilor (rândul de jos), care
 * nu mută Oprește și nu-l acoperă, cu numele extensiei și „(extensie)”; „Deschide …” și „Renunță” sunt ale omului.
 */
test.use({ locale: 'ro-RO' });
const REA = Buffer.from(impacheteaza('extensii/proba-rea').octeti);
const E3D = Buffer.from(impacheteaza('extensii/proba-e3d').octeti);
const cadru = (page: Page) => page.frameLocator('iframe.cadru-extensie');
const banda = (page: Page, fel: string) => page.getByTestId('extensii-banda').locator(`[data-banda="${fel}"]`);

/** Pachetul extensiei rele cu alte permisiuni (aceeași intrare). */
async function reaCu(permisiuni: readonly string[]): Promise<Buffer> {
  const z = await citesteZip(REA, { fisiere: 16, octetiFisier: 1 << 20, octetiTotal: 1 << 22 });
  if (!z.ok) throw new Error('pachet');
  return Buffer.from(scrieZip(z.intrari.map((i) => {
    if (i.nume !== 'extensie.json') return i;
    const m = { ...JSON.parse(new TextDecoder().decode(i.octeti)) as Record<string, unknown>, permisiuni };
    return { nume: i.nume, octeti: new TextEncoder().encode(JSON.stringify(m)) };
  })));
}
/** Pachetul extensiei rele cu alt nume. */
async function reaCuNume(nume: string): Promise<Buffer> {
  const z = await citesteZip(REA, { fisiere: 16, octetiFisier: 1 << 20, octetiTotal: 1 << 22 });
  if (!z.ok) throw new Error('pachet');
  return Buffer.from(scrieZip(z.intrari.map((i) => {
    if (i.nume !== 'extensie.json') return i;
    const m = { ...JSON.parse(new TextDecoder().decode(i.octeti)) as Record<string, unknown>, nume };
    return { nume: i.nume, octeti: new TextEncoder().encode(JSON.stringify(m)) };
  })));
}
/** O lucrare lungă pe mașina simulată, la 1×: două mișcări de 50 mm cu 30 mm/min (~3 min). */
async function lucrareLunga(page: Page): Promise<void> {
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="viteza"]').selectOption('1');
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'lung.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nG1 X50 F30\nG1 X0 F30\n', 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/);
}
/** Pachetul instalat, fără să se deschidă: cât mașina se mișcă nicio extensie nu se instalează (felia 3.Bu-12), deci înaintea lucrării. */
async function instaleazaPachetul(page: Page, nume: string, octeti: Buffer): Promise<void> {
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: nume, mimeType: 'application/zip', buffer: octeti });
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
}
async function instaleaza(page: Page, nume: string, octeti: Buffer, id: string): Promise<void> {
  await instaleazaPachetul(page, nume, octeti);
  await deschideExtensia(page, id);
}
/** Extensia instalată, deschisă de om din meniu (și cât mașina se mișcă: e clicul lui). */
async function deschideExtensia(page: Page, id: string): Promise<void> {
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator(`[data-extensii="deschide"][data-id="${id}"]`).click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
}
/** Oprește și Pauza din indicator se pot apăsa (nimic modal deasupra, aplicația nu e inertă). */
async function stopulSubMana(page: Page): Promise<void> {
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await expect(page.locator('.aplicatie')).not.toHaveAttribute('inert');
  await page.locator('[data-masina="opreste"]').click({ trial: true, timeout: 2000 });
  await page.locator('[data-masina="indicator-pauza"]').click({ trial: true, timeout: 2000 });
}
/** Banda strânsă (de la două cereri, sau pe telefon): omul o desface, ca să ajungă la o cerere. */
async function deschideBanda(page: Page): Promise<void> {
  const arata = page.getByTestId('extensii-banda').locator('[data-extensii="banda-arata"]');
  if (await arata.count() > 0 && await arata.getAttribute('aria-expanded') !== 'true') await arata.click();
}
/** Ce e sub centrul unui element (cine ar primi un clic acolo). */
async function subCentru(page: Page, selector: string): Promise<string | null> {
  return page.locator(selector).evaluate((e) => {
    const r = e.getBoundingClientRect();
    const sub = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return sub === null ? null : sub.closest('[data-masina]')?.getAttribute('data-masina') ?? sub.tagName;
  });
}

test('un desen propus și o lucrare trimisă cât rulează o lucrare: Oprește rămâne sub mână, cererile așteaptă în bandă (probele D, E, E3, P1, P2)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', REA);
  await lucrareLunga(page);
  await deschideExtensia(page, 'proba-rea');
  await cadru(page).locator('[data-rea="propune"]').click();
  await cadru(page).locator('[data-rea="trimite"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'import')).toContainText('Proba rea (extensie) a propus un desen de importat: „rau.svg”.');
  await expect(banda(page, 'lucrare')).toContainText('Proba rea (extensie) a trimis o lucrare.');
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);
  await expect(page.locator('#import-titlu')).toHaveCount(0);
  await stopulSubMana(page);
  // Extensia a primit răspunsul la desen („deschis”: fișierul a ajuns); lucrarea așteaptă omul.
  await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveText(['propune: "deschis"']);
  // Două cereri: banda e strânsă într-un buton, desfăcut de om.
  await expect(page.getByTestId('extensii-banda').locator('[data-extensii="banda-arata"]')).toHaveText('2 cereri ale extensiilor');
  // „Vezi lucrarea primită”: dialogul primirii, peste Mașina, abia la clicul omului.
  await deschideBanda(page);
  await banda(page, 'lucrare').locator('[data-extensii="banda-deschide"]').click();
  await expect(page.getByTestId('dialog-lucrare')).toBeVisible();
  await page.locator('[data-masina="lucrare-renunta"]').click();
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);
  // „Deschide Importul”: Proiectarea, cu fereastra importului pe desenul propus.
  await deschideBanda(page);
  await banda(page, 'import').locator('[data-extensii="banda-deschide"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare');
  await expect(page.locator('#import-titlu')).toContainText('Importă: rau.svg');
  await expect(page.getByTestId('import-de')).toHaveText('Propus de Proba rea');
  await page.keyboard.press('Escape');
  await expect(page.locator('#import-titlu')).toHaveCount(0);
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="opreste"]').click();
  await faraEroriInJurnal(page);
});

test('o lucrare trimisă la fiecare 300 ms cât rulează o lucrare: o singură cerere în bandă, „din nou”, iar Oprește se apasă din prima (probele E2, P2b)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', REA);
  await lucrareLunga(page);
  await deschideExtensia(page, 'proba-rea');
  await cadru(page).locator('[data-rea="bucla-trimite"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'lucrare')).toContainText('Proba rea (extensie) a trimis din nou o lucrare; o înlocuiește pe cea de dinainte.');
  await expect(page.getByTestId('extensii-banda').locator('[data-banda]')).toHaveCount(1);
  await expect(page.getByTestId('dialog-lucrare')).toHaveCount(0);
  // Elementul rămâne același la fiecare cerere nouă de același fel (felia 3.Bu-10): un semn pus pe el nu se pierde, deci nici un
  // clic pornit pe el.
  await banda(page, 'lucrare').evaluate((e) => { e.setAttribute('data-semn-proba', ''); });
  await page.waitForTimeout(700);
  await expect(banda(page, 'lucrare')).toHaveAttribute('data-semn-proba', '');
  await page.locator('[data-masina="opreste"]').click({ timeout: 2000 });
  await expect(page.getByTestId('masina-faza')).not.toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/, { timeout: 10_000 });
  // Cererile înlocuite au primit „renunțat”.
  await expect(cadru(page).locator('[data-rea="jurnal"] li').first()).toContainText('"renuntat":true');
});

test('dialogul lucrării deschis din bandă, cu extensia trimițând mai departe: „Renunță” și Escape îl închid, iar lucrările noi primesc „ocupat” (felia 3.Bu-10)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', REA);
  await lucrareLunga(page);
  await deschideExtensia(page, 'proba-rea');
  await cadru(page).locator('[data-rea="bucla-trimite"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  const d = page.getByTestId('dialog-lucrare');
  for (const iesire of ['renunta', 'escape'] as const) {
    await expect(banda(page, 'lucrare')).toBeVisible({ timeout: 5000 });
    await banda(page, 'lucrare').locator('[data-extensii="banda-deschide"]').click();
    await expect(d).toBeVisible();
    const titlu = await d.getByTestId('lucrare-de-la').textContent();
    // Vin încă vreo trei lucrări (una la 300 ms): dialogul rămâne pe a lui, iar ele primesc „ocupat”.
    await page.waitForTimeout(1000);
    await expect(d.getByTestId('lucrare-de-la')).toHaveText(titlu ?? '');
    if (iesire === 'renunta') await d.locator('[data-masina="lucrare-renunta"]').click();
    else await page.keyboard.press('Escape');
    await expect(d).toHaveCount(0);
    await stopulSubMana(page);
  }
  await expect(cadru(page).locator('[data-rea="jurnal"] li', { hasText: 'masina:ocupat' }).first()).toBeAttached();
  await page.locator('[data-masina="opreste"]').click();
  await expect(page.getByTestId('masina-faza')).not.toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/, { timeout: 10_000 });
});

for (const [cine, permisiuni] of [['cu toate permisiunile', ['masina', 'forme', 'imprimanta', 'stocare']], ['doar cu `stocare`', ['stocare']]] as const) {
  test(`un răspuns „imprimanta-piese” necerut (portul prins de extensie), ${cine}, cât rulează o lucrare: aruncat, nimic nu se schimbă (probele F, F2)`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/');
    await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', await reaCu(permisiuni));
    await lucrareLunga(page);
    await deschideExtensia(page, 'proba-rea');
    const b = (await cadru(page).locator('[data-rea="fals-gol"]').boundingBox())!;
    await cadru(page).locator('[data-rea="fals-gol"]').click();
    await cadru(page).locator('[data-rea="fals-piese"]').click();
    await page.locator('[data-actiune="vedere.masina"]').click();
    await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveText(['fals: true', 'fals: true'], { timeout: 5000 });
    // Cât ar fi apărut fereastra extensiei ori Imprimanta, dacă răspunsul ar fi trecut.
    await page.waitForTimeout(1000);
    await stopulSubMana(page);
    await expect(page.getByTestId('extensii-banda')).toHaveCount(0);
    await expect(page.getByTestId('imprimanta-felie')).toHaveCount(0);
    // Și cu mașina oprită, tot nimic: răspunsul nu fusese cerut.
    await page.locator('[data-masina="opreste"]').click();
    await expect(page.getByTestId('masina-faza')).not.toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/, { timeout: 10_000 });
    // Clicul chiar după ce fereastra extensiei reapare: dat înainte ca cadrul să se deseneze din nou, ajunge la elementul
    // `iframe` al paginii, nu la buton (cursa din `clicDupaReaparitie`; așa a căzut proba în completul lui 3.Bu-9, rularea
    // 51940414955: al treilea „fals” nu plecase). Ordinea rea se forțează la fiecare rulare: un clic la mijlocul butonului
    // imediat după filă; se repetă doar dacă n-a ajuns, deci butonul lucrează o singură dată.
    await clicDupaReaparitie(page, '[data-rea="fals-gol"]', async () => {
      await page.locator('[data-extensii="fila"]').click();
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    });
    await page.locator('[data-actiune="vedere.masina"]').click();
    await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveCount(3, { timeout: 5000 });
    await page.waitForTimeout(500);
    await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  });
}

/** Extensia cere ceva singură, cât fereastra ei e în spate (clicul ei, dat din cadru, nu de om). */
async function cereaExtensiei(page: Page, ce: string): Promise<void> {
  await cadru(page).locator(`[data-rea="${ce}"]`).evaluate((e) => { (e as HTMLButtonElement).click(); });
}

test('un jog abia confirmat, cu ultimul raport încă Idle: mașina se mișcă, desenul propus așteaptă în bandă (felia 3.Bu-10)', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await instaleaza(page, 'proba-rea-1.0.0.zip', REA, 'proba-rea');
  const c = await pornesteControler();
  try {
    c.viteza = 1;
    await page.locator('[data-actiune="vedere.masina"]').click();
    await page.locator('[data-masina="conecteaza-wifi"]').click();
    await page.locator('[data-masina="wifi-alta"]').click();
    await page.locator('[data-masina="wifi-adresa"]').fill('127.0.0.1');
    await page.locator('[data-masina="wifi-port"]').fill(String(c.port));
    await page.locator('[data-masina="wifi-conecteaza"]').click();
    await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
    await page.locator('[data-masina="pas-jog"]').selectOption('10');
    await page.locator('[data-masina="avans-jog"]').fill('100');
    // Rapoartele se opresc înaintea jog-ului: GRBL confirmă `$J=` cu `ok`, iar ultimul raport rămâne Idle-ul de dinainte (în
    // viața reală, ~200 ms, până la raportul următor; aici, cât ține proba, ca ordinea rea să vină la fiecare rulare).
    c.rapoarte = false;
    await page.locator('[data-masina="jog"][data-jog="X+"]').click();
    await expect.poll(() => c.alteCadre().some((x) => x.startsWith('$J='))).toBe(true);
    // cererea ajunge peste 1,5 s, deci după `ok`-ul jog-ului: fără comenzi pe drum, cu ultimul raport Idle
    await cereaExtensiei(page, 'propune');
    await expect(banda(page, 'import')).toContainText('Proba rea (extensie) a propus un desen de importat: „rau.svg”.', { timeout: 5000 });
    await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
    await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
    c.rapoarte = true;
    await page.locator('[data-masina="anuleaza-jog"]').click();
  } finally {
    await c.inchide();
  }
});

test('după capătul unui program care lasă axul pornit (fără M5): mașina se mișcă, desenul propus așteaptă în bandă (felia 3.Bu-10)', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await instaleaza(page, 'proba-rea-1.0.0.zip', REA, 'proba-rea');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="simulata"]').click();
  await expect(page.getByTestId('masina-stare')).toHaveText('Idle');
  await page.locator('[data-masina="fisier-ales"]').setInputFiles({ name: 'ax.nc', mimeType: 'text/plain', buffer: Buffer.from('G90\nG54\nM3 S18000\nG1 X1 F600\n', 'ascii') });
  await page.locator('[data-masina="start"]').click();
  await expect(page.getByTestId('masina-faza')).toHaveAttribute('data-faza', 'terminat', { timeout: 15_000 });
  await cereaExtensiei(page, 'propune');
  await expect(banda(page, 'import')).toContainText('Proba rea (extensie) a propus un desen de importat: „rau.svg”.', { timeout: 5000 });
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  // Axul oprit de om (M5 din consola mașinii): de acum, mașina stă, iar cererea următoare trece direct.
  await page.locator('[data-masina="comanda"]').fill('M5');
  await page.locator('[data-masina="trimite"]').click();
  await banda(page, 'import').locator('[data-extensii="banda-renunta"]').click();
  await expect(page.getByTestId('extensii-banda')).toHaveCount(0);
  await cereaExtensiei(page, 'propune');
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'proiectare', { timeout: 5000 });
});

test('răspunsul gol întârziat la „Din Easy 3Draw…”, cu omul trecut între timp în Mașina: fereastra nu se schimbă, vestea așteaptă în bandă (proba P3)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: 'proba-e3d-1.0.0.zip', mimeType: 'application/zip', buffer: E3D });
  await page.locator('[data-extensii="instaleaza"]').click();
  await expect(page.getByTestId('extensii-instalare')).toHaveCount(0);
  await lucrareLunga(page);
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  await cadru(page).locator('[data-proba-e3d="lent-gol"]').click();
  await expect(cadru(page).locator('[data-proba-e3d="lent-gol"]')).toHaveAttribute('data-gata', '1');
  await page.locator('[data-actiune="vedere.imprimanta"]').click();
  await page.locator('[data-imprimanta="din-e3d"]').click();
  await expect(cadru(page).locator('[data-proba-e3d="cereri"]')).toHaveText('cereri: 1');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'extensie')).toContainText('Easy 3Draw de probă (extensie) n-a trimis nicio piesă la imprimantă.', { timeout: 8000 });
  await stopulSubMana(page);
  // „Arată extensia”: fereastra ei, la cererea omului.
  await banda(page, 'extensie').locator('[data-extensii="banda-deschide"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'extensie');
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.locator('[data-masina="opreste"]').click();
});

test('după închiderea extensiei, piesele ei pleacă din bandă, cu o veste; după capătul lucrării, piesele trimise trec direct și golesc banda (probele G, P4; felia 3.Bu-15)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', REA);
  await lucrareLunga(page);
  await deschideExtensia(page, 'proba-rea');
  await cadru(page).locator('[data-rea="imprimanta"]').click();
  await cadru(page).locator('[data-rea="trimite"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'imprimanta')).toContainText('Proba rea (extensie) a trimis piese la imprimantă.');
  await expect(banda(page, 'lucrare')).toContainText('Proba rea (extensie) a trimis o lucrare.');
  await expect(page.getByTestId('extensii-semn-imprimanta')).toBeAttached();
  // Extensia închisă de om: lucrarea, al cărei răspuns era al extensiei, pleacă odată cu ea; piesele (se citesc abia după ușă,
  // iar o extensie oprită nu mai trimite nimic) pleacă și ele, iar în locul lor banda spune, cu numele extensiei instalate și
  // „(extensie)”, că n-au mai ajuns la imprimantă (felia 3.Bu-15).
  await page.locator('[data-extensii="fila"]').click();
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0);
  await expect(banda(page, 'imprimanta')).toHaveCount(0);
  await expect(banda(page, 'lucrare')).toHaveCount(0);
  await expect(page.getByTestId('extensii-semn-imprimanta')).toHaveCount(0);
  // Vestea extensiei (felia 3.Bu-16: câte una pe extensie, felul ei, `veste`).
  await expect(banda(page, 'veste')).toContainText('Proba rea (extensie) s-a închis, deci piesele ei n-au mai ajuns la imprimantă.');
  await expect(banda(page, 'veste').locator('[data-extensii="banda-deschide"]')).toHaveText('Am înțeles');
  await banda(page, 'veste').locator('[data-extensii="banda-deschide"]').click();
  await expect(banda(page, 'veste')).toHaveCount(0);
  await page.locator('[data-actiune="vedere.masina"]').click();
  // Cu lucrarea oprită, o trimitere nouă trece direct (dialogul, cu piesa ei), iar banda veche pleacă cu semnul ei.
  await page.locator('[data-masina="opreste"]').click();
  await expect(page.getByTestId('masina-faza')).not.toHaveAttribute('data-faza', /^(trimite|golire|terminare)$/, { timeout: 10_000 });
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="proba-rea"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 15_000 });
  await cadru(page).locator('[data-rea="imprimanta"]').click();
  const d = page.getByTestId('imprimanta-felie');
  await expect(d).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('extensii-banda')).toHaveCount(0);
  await expect(page.getByTestId('extensii-semn-imprimanta')).toHaveCount(0);
  await d.locator('[data-imprimanta="felie-renunta"]').click();
  await expect(d).toHaveCount(0);
});

test('× pe o extensie cu lucru nesalvat, omul trecut în Mașina cât se salvează: întrebarea așteaptă în bandă, Oprește rămâne sub mână (felia 3.Bu-10)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', REA);
  await lucrareLunga(page);
  await deschideExtensia(page, 'proba-rea');
  await cadru(page).locator('[data-rea="nesalvat"]').click();
  await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveText(['nesalvat: true']);
  // × din fila extensiei; salvările ei țin 1,5 s, iar omul trece între timp în Mașina.
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'inchidere')).toContainText('Proba rea (extensie) are lucru nesalvat: închiderea așteaptă răspunsul tău, după lucrare.', { timeout: 6000 });
  await expect(page.getByTestId('extensii-inchidere')).toHaveCount(0);
  await stopulSubMana(page);
  // „Rămâne deschisă”: extensia rămâne, fără nicio întrebare.
  await banda(page, 'inchidere').locator('[data-extensii="banda-renunta"]').click();
  await expect(page.getByTestId('extensii-banda')).toHaveCount(0);
  await expect(page.locator('[data-extensii="fila"]')).toBeVisible();
  // Din nou ×, din nou în Mașina; acum „Vezi întrebarea”: dialogul, la clicul omului, iar „Închide oricum” o închide.
  await page.locator('[data-extensii="fila"]').click();
  await page.locator('[data-extensii="inchide-fereastra"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'inchidere')).toBeVisible({ timeout: 6000 });
  await banda(page, 'inchidere').locator('[data-extensii="banda-deschide"]').click();
  await expect(page.getByTestId('extensii-inchidere')).toBeVisible();
  await page.locator('[data-extensii="inchidere-inchide"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0);
  await page.locator('[data-masina="opreste"]').click();
});

test('o descărcare cerută de extensie cât rulează o lucrare: fereastra „Salvează ca” nu se deschide, fișierul așteaptă în bandă (felia 3.Bu-11)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', REA);
  await lucrareLunga(page);
  await deschideExtensia(page, 'proba-rea');
  let descarcari = 0;
  page.on('download', () => { descarcari++; });
  await cadru(page).locator('[data-rea="descarca"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await expect(banda(page, 'descarcare')).toContainText('Proba rea (extensie) vrea să descarce fișierul „rea.txt”.', { timeout: 5000 });
  await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveText(['descarca: "rea.txt"']);
  expect(descarcari).toBe(0);
  await stopulSubMana(page);
  // „Descarcă”: descărcarea, la clicul omului.
  const [d] = await Promise.all([page.waitForEvent('download'), banda(page, 'descarcare').locator('[data-extensii="banda-deschide"]').click()]);
  expect(d.suggestedFilename()).toBe('rea.txt');
  await expect(page.getByTestId('extensii-banda')).toHaveCount(0);
  await page.locator('[data-masina="opreste"]').click();
});

test('piese trimise la imprimantă cât e deschisă fereastra Setări, cu mașina oprită: așteaptă în bandă (nu se pierd), fereastra nu se schimbă sub dialog (felia 3.Bu-11, 3.Bu-12)', async ({ page }) => {
  await page.goto('/');
  await instaleaza(page, 'proba-rea-1.0.0.zip', REA, 'proba-rea');
  await cadru(page).locator('[data-rea="imprimanta"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  await page.keyboard.press('Control+Comma');
  await expect(page.getByTestId('dialog-setari')).toBeVisible();
  // Piesele nu se pierd sub dialog (felia 3.Bu-12): așteaptă în bandă, iar extensia află că au ajuns.
  await expect(cadru(page).locator('[data-rea="jurnal"] li')).toHaveText(['imprimanta: "deschis"'], { timeout: 5000 });
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await expect(banda(page, 'imprimanta')).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dialog-setari')).toHaveCount(0);
  await expect(page.getByTestId('imprimanta-felie')).toHaveCount(0);
  // „Deschide Imprimanta”: abia la clicul omului.
  await banda(page, 'imprimanta').locator('[data-extensii="banda-deschide"]').click();
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'imprimanta');
});

test('închisă de ea însăși cât rulează o lucrare, cu fereastra ei în față: după ea vine Mașina, nu Proiectarea', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', REA);
  await lucrareLunga(page);
  await deschideExtensia(page, 'proba-rea');
  await cadru(page).locator('[data-rea="inchide"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveCount(0, { timeout: 5000 });
  await expect(page.locator('.aplicatie')).toHaveAttribute('data-fereastra', 'masina');
  await page.locator('[data-masina="opreste"]').click();
});

/**
 * Mărimile și aranjamentele la care banda nu mută Oprește (probele G2 și P5; felia 3.Bu-10, cu una și cu patru cereri, fără
 * nicio derulare: la patru cereri, banda de dinainte creștea rândul de jos până tăia Oprește pe telefon, ori îl scotea din ecran).
 */
const ASEZARI = [
  { nume: 'Insule 1024', latime: 1024, inaltime: 768, aranjament: null, lat: false },
  { nume: 'Insule 1280, fontul lat', latime: 1280, inaltime: 720, aranjament: null, lat: true },
  { nume: 'Insule 1920', latime: 1920, inaltime: 1080, aranjament: null, lat: false },
  { nume: 'Clasic 1280, fontul lat', latime: 1280, inaltime: 800, aranjament: 'clasic', lat: true },
  { nume: 'Atelier 1280', latime: 1280, inaltime: 800, aranjament: 'atelier', lat: false },
  { nume: 'telefonul 390', latime: 390, inaltime: 800, aranjament: null, lat: false },
  { nume: 'telefonul 360 × 640, fontul lat', latime: 360, inaltime: 640, aranjament: null, lat: true },
  { nume: 'Atelier pe telefonul 390', latime: 390, inaltime: 800, aranjament: 'atelier', lat: false },
] as const;
for (const a of ASEZARI) {
  test(`banda, cu una și cu patru cereri, nu mută și nu acoperă Oprește și Pauza, fără derulare (${a.nume})`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: a.latime, height: a.inaltime });
    if (a.aranjament) await page.addInitScript((x) => { localStorage.setItem('cncvs2.aranjament', `{"v":1,"aranjament":"${x}","densitate":"normala"}`); }, a.aranjament);
    if (a.lat) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.setProperty('--font', "Verdana, 'DejaVu Sans', sans-serif"); }); });
    await page.goto('/');
    await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', REA);
    await lucrareLunga(page);
    await deschideExtensia(page, 'proba-rea');
    await cadru(page).locator('[data-rea="imprimanta"]').click();
    await page.locator('[data-actiune="vedere.masina"]').click();
    const opreste = page.locator('[data-masina="opreste"]');
    // O singură derulare, a omului, înaintea benzii (la 360 × 640, fereastra Mașina se derulează până la Oprește și fără ea);
    // de aici încolo, nicio derulare: banda nu are voie să-l mute, să-l taie sau să-l acopere.
    await opreste.scrollIntoViewIfNeeded();
    await expect(opreste).toBeInViewport({ ratio: 1 });
    const jos = await page.locator('footer.jos').boundingBox();
    const masura = async (vecin: string) => ({ opreste: await opreste.boundingBox(), vecin: await page.locator(`[data-masina="${vecin}"]`).boundingBox() });
    const verifica = async (vecin: string, inainte: Awaited<ReturnType<typeof masura>>): Promise<void> => {
      expect(await masura(vecin)).toEqual(inainte);
      expect((await page.locator('footer.jos').boundingBox())?.height).toBe(jos?.height);
      await expect(opreste).toBeInViewport({ ratio: 1 });
      expect(await subCentru(page, '[data-masina="opreste"]')).toBe('opreste');
      if (await page.locator(`[data-masina="${vecin}"]`).evaluate((e) => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; })) {
        expect(await subCentru(page, `[data-masina="${vecin}"]`)).toBe(vecin);
      }
      await expect(page.getByTestId('extensii-banda')).toBeInViewport({ ratio: 1 });
    };
    const cuPauza = await masura('pauza');
    await expect(banda(page, 'imprimanta')).toBeAttached({ timeout: 5000 });
    await expect(page.getByTestId('extensii-semn-imprimanta')).toBeAttached();
    // Pe telefon, și o singură cerere stă strânsă într-un buton; pe calculator, elementul ei, pe un rând.
    if (a.latime < 640) await expect(page.getByTestId('extensii-banda').locator('[data-extensii="banda-arata"]')).toHaveText('O cerere a unei extensii');
    else await expect(banda(page, 'imprimanta').locator('[data-extensii="banda-deschide"]')).toBeVisible();
    await verifica('pauza', cuPauza);
    // Omul pune lucrarea pe pauză („Eliberează” îi ia locul lui Pauza: o nouă măsură, tot fără derulare), iar extensia mai cere
    // trei lucruri, de alte feluri: un desen, o lucrare și reluarea. Banda rămâne un rând, strânsă.
    await page.locator('[data-masina="pauza"]').click();
    await expect(page.locator('[data-masina="eliberare"]')).toBeVisible({ timeout: 10_000 });
    const cuReia = await masura('eliberare');
    for (const ce of ['propune', 'trimite', 'reia']) await cereaExtensiei(page, ce);
    await expect(page.getByTestId('extensii-banda').locator('[data-banda]')).toHaveCount(4, { timeout: 5000 });
    const arata = page.getByTestId('extensii-banda').locator('[data-extensii="banda-arata"]');
    await expect(arata).toHaveText('4 cereri ale extensiilor');
    await verifica('eliberare', cuReia);
    // Desfăcută de om, lista stă deasupra rândului de jos, în ecran; Escape o strânge, cu focusul pe buton.
    await arata.click();
    await expect(page.getByTestId('extensii-banda-lista')).toBeInViewport({ ratio: 1 });
    // Ultima cerere a listei (piesele) se ajunge cu derularea listei, nu a ferestrei: cu fontul lat al Linux-ului, la 360 × 640
    // patru cereri trec de înălțimea ei (completul lui 3.Bu-10, rularea 51952860807). Oprește rămâne unde era, întreg.
    const deschidePiesele = banda(page, 'imprimanta').locator('[data-extensii="banda-deschide"]');
    await deschidePiesele.scrollIntoViewIfNeeded();
    await expect(deschidePiesele).toBeInViewport({ ratio: 1 });
    expect(await masura('eliberare')).toEqual(cuReia);
    await expect(page.getByTestId('extensii-banda-lista')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('extensii-banda-lista')).toBeHidden();
    await expect(arata).toBeFocused();
    await opreste.click();
  });
}

test('pe banda de un rând, un nume lung nu taie „Extensie” și nici acțiunea; textul întreg e în sfat (felia 3.Bu-12)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('/');
  const nume = 'Mașina: lucrarea s-a terminat, apasă Deschide pentru a continua';
  await instaleazaPachetul(page, 'proba-rea-1.0.0.zip', await reaCuNume(nume.slice(0, 60)));
  await lucrareLunga(page);
  await deschideExtensia(page, 'proba-rea');
  await cadru(page).locator('[data-rea="propune"]').click();
  await page.locator('[data-actiune="vedere.masina"]').click();
  const el = banda(page, 'import');
  await expect(el).toBeAttached({ timeout: 10_000 });
  const cine = el.locator('.element-banda-cine');
  await expect(cine).toBeVisible();
  await expect(cine).toHaveText('Extensie');
  // Cine a cerut și acțiunea, întregi; doar textul se taie, iar sfatul îl are întreg.
  expect(await cine.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  expect(await el.locator('[data-extensii="banda-deschide"]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  expect(await el.getAttribute('title')).toContain(`${nume.slice(0, 60)} (extensie) a propus un desen de importat: „rau.svg”.`);
  await page.locator('[data-masina="opreste"]').click();
});
