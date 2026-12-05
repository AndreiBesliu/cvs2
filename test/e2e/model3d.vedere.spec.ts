import { test, expect, type Page } from '@playwright/test';

/**
 * Modelul 3D în vederea 3D (ADR 0350 §8, felia 20.1↑d-3), în Edge, cu WebGL2: pe o foaie cu un model, vederea pornește pe
 * „Modelul”, fără simulare, cu modelul din câmpul lui conservativ (ce se poate tăia de sus), vârful la fața plăcii, în golul
 * lui din placă. Treptele din corpus (`test/oracles-py/model3d_corpus.py`): patru terase pătrate concentrice de 3 mm, deci
 * vârful (terasa din mijloc, 15–25 mm) la față și terasa de margine (0–5 mm de la margine) la 3 − 12 = −9 mm: cel mai adânc
 * punct, fiindcă treptele acoperă toată baza. O
 * mărire a modelului din mânere îi scalează și înălțimile; fără rețeaua din browser, starea o spune.
 */
test.use({ locale: 'ro-RO' });

const panza3d = (page: Page) => page.getByTestId('panza-3d');

/** Culoarea (RGB) pixelului de sub punctul (x, y, z) al lumii, în mm, după matricea ultimului cadru (ca în `relief3d.spec.ts`). */
async function culoareLa(page: Page, x: number, y: number, z: number): Promise<readonly [number, number, number]> {
  return page.evaluate(([x, y, z]) => {
    const c = document.querySelector<HTMLCanvasElement>('[data-testid="panza-3d"]');
    if (!c?.dataset.pv) throw new Error('fără cadru');
    const m = c.dataset.pv.split(',').map(Number);
    const cx = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, cy = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
    const cw = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
    const px = Math.floor(((cx / cw + 1) / 2) * c.width), py = Math.floor(((1 - cy / cw) / 2) * c.height);
    const d = document.createElement('canvas');
    d.width = c.width;
    d.height = c.height;
    const g = d.getContext('2d');
    if (!g) throw new Error('fără 2D');
    g.drawImage(c, 0, 0);
    const p = g.getImageData(px, py, 1, 1).data;
    return [p[0] ?? 0, p[1] ?? 0, p[2] ?? 0] as const;
  }, [x, y, z] as const);
}

const lumina = (c: readonly [number, number, number]): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Treptele, puse pe planșă la 0,5 mm (80 × 80 de celule), în colțul foii. */
async function importaTrepte(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/trepte.stl');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  // Întâi precizia aleasă singură la citire (altfel ar scrie peste cea de mai jos, dacă citirea vine după).
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 800 × 800 celule de 0,05 mm');
  await page.locator('[data-camp="model-celula"]').fill('0,5');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 80 × 80 celule de 0,5 mm');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await expect(page.getByTestId('prop-model')).toBeVisible();
}

test('pe o foaie cu un model, vederea pornește pe „Modelul”: vârful treptelor la față, terasa de margine 9 mm mai jos, în golul din placă', async ({ page }) => {
  // Importul, câmpul în workerul modelului și primul cadru WebGL2: câteva secunde singură, mai mult pe un runner încărcat.
  test.setTimeout(60_000);
  await importaTrepte(page);
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(p).toHaveAttribute('data-vedere', 'model');
  await expect(page.locator('[data-3d-vedere="model"]')).toHaveAttribute('aria-pressed', 'true');
  // O textură (tot câmpul), la factorul 1.
  await expect(p).toHaveAttribute('data-model-dale', '1');
  await expect(p).toHaveAttribute('data-model-k', '1');
  await expect(page.getByTestId('stare-3d-text')).toHaveText('Modelul: vârful fiecărui relief și model 3D la fața plăcii; cel mai adânc punct la 9 mm sub ea');
  // Fața plăcii, departe de model; vârful (la față); terasa de margine, la −9: mai închisă, deci fața nu o acoperă.
  const fata = await culoareLa(page, 150, 120, 0), sus = await culoareLa(page, 20, 20, 0), margine = await culoareLa(page, 2.5, 20, -9);
  expect(Math.abs(lumina(fata) - lumina(sus)), `vârful (${sus.join(' ')}) ca fața (${fata.join(' ')})`).toBeLessThan(6);
  expect(lumina(fata) - lumina(margine), `terasa (${margine.join(' ')}) mai închisă decât fața (${fata.join(' ')})`).toBeGreaterThan(25);
  // „Tăiat” simulează placa (fără operații, programul e refuzat, cu motivul); înapoi la model nu se mai face nimic.
  await page.locator('[data-3d-vedere="taiat"]').click();
  await expect(p).toHaveAttribute('data-vedere', 'taiat');
  await expect(p).toHaveAttribute('data-stare', /^(refuz|gata)$/, { timeout: 30_000 });
  await page.locator('[data-3d-vedere="model"]').click();
  await expect(p).toHaveAttribute('data-stare', 'gata');
  await expect(p).toHaveAttribute('data-model-dale', '1');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

/** Centrul unui mâner pe ecran (ca în `ancore.spec.ts`). */
async function maner(page: Page, m: string): Promise<{ x: number; y: number }> {
  const b = await page.locator(`[data-maner="${m}"]`).boundingBox();
  if (!b) throw new Error(`mânerul ${m} n-are cutie`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

test('o mutare nu face din nou textura; o mărire a modelului din mânere îi scalează și înălțimile', async ({ page }) => {
  test.setTimeout(60_000);
  await importaTrepte(page);
  // Mărit cam de două ori din colțul de sus-dreapta, cu Shift (proporțional; un model se scalează doar uniform).
  await page.locator('body').focus();
  await page.keyboard.press('s');
  await expect(page.locator('[data-unealta="transformare"]')).toHaveAttribute('aria-pressed', 'true');
  const ne = await maner(page, 'ne'), sv = await maner(page, 'sv');
  await page.mouse.move(ne.x, ne.y);
  await page.keyboard.down('Shift');
  await page.mouse.down();
  await page.mouse.move(sv.x + 1.5 * (ne.x - sv.x), sv.y + 1.5 * (ne.y - sv.y), { steps: 4 });
  await page.mouse.move(sv.x + 2 * (ne.x - sv.x), sv.y + 2 * (ne.y - sv.y), { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(p).toHaveAttribute('data-model-dale', '1');
  // Adâncimea (terasa de margine, 9 mm sub vârf) înmulțită cu scara: cam 18 mm (lipirea poate muta puțin colțul tras).
  const adancime = async (): Promise<number> => {
    const m = /cel mai adânc punct la ([\d,]+) mm/.exec(await page.getByTestId('stare-3d-text').innerText());
    return m ? Number(m[1]!.replace(',', '.')) : NaN;
  };
  const d = await adancime();
  expect(d, 'adâncimea modelului mărit').toBeGreaterThan(16);
  expect(d).toBeLessThan(20);
  // Mutat cu 100 mm la dreapta, din panou: aceeași formă și aceeași scară, deci nicio textură nouă; golul se mută cu el.
  const x0 = Number((await page.locator('[data-camp="pozitie-x"]').inputValue()).replace(',', '.'));
  await page.locator('[data-camp="pozitie-x"]').fill(String(x0 + 100));
  await page.locator('[data-camp="pozitie-x"]').press('Enter');
  await expect.poll(async () => lumina(await culoareLa(page, 150, 120, 0)) - lumina(await culoareLa(page, x0 + 102.5, 40, -d)), { timeout: 10_000 })
    .toBeGreaterThan(25);
  await expect(p).toHaveAttribute('data-model-dale', '1');
  expect(await adancime()).toBe(d);
  // Anulate pe rând, cu vederea deschisă: mutarea (aceeași textură), apoi mărirea: textura se face din nou, la 9 mm.
  const anuleaza = page.locator('[data-actiune="istoric.anuleaza"]').first();
  await anuleaza.click();
  await expect.poll(async () => Number((await page.locator('[data-camp="pozitie-x"]').inputValue()).replace(',', '.'))).toBe(x0);
  await anuleaza.click();
  await expect(page.getByTestId('stare-3d-text')).toHaveText('Modelul: vârful fiecărui relief și model 3D la fața plăcii; cel mai adânc punct la 9 mm sub ea', { timeout: 30_000 });
  await expect(p).toHaveAttribute('data-model-dale', '2');
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('rețeaua lipsă din browser: modelul spune că lipsește, iar fața plăcii rămâne întreagă', async ({ page }) => {
  test.setTimeout(60_000);
  await importaTrepte(page);
  await page.evaluate(() => new Promise<void>((ok, eroare) => {
    const r = indexedDB.deleteDatabase('cncvs2-modele');
    r.onsuccess = () => { ok(); };
    r.onerror = () => { eroare(r.error); };
    r.onblocked = () => { ok(); };
  }));
  await page.locator('[data-editare="vedere-3d"]').click();
  await expect(panza3d(page)).toHaveAttribute('data-stare', 'lipsa', { timeout: 30_000 });
  await expect(page.getByTestId('stare-3d-text')).toHaveText('Lipsește din acest browser rețeaua unui model 3D: modelul lui nu se arată');
  await expect(panza3d(page)).toHaveAttribute('data-model-dale', '0');
});

test('o rețea lipsă se încearcă din nou la schimbarea următoare: adusă înapoi cu un import, modelul se arată (20.1↑d-4)', async ({ page }) => {
  test.setTimeout(90_000);
  await importaTrepte(page);
  await page.evaluate(() => new Promise<void>((ok, eroare) => {
    const r = indexedDB.deleteDatabase('cncvs2-modele');
    r.onsuccess = () => { ok(); };
    r.onerror = () => { eroare(r.error); };
    r.onblocked = () => { ok(); };
  }));
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'lipsa', { timeout: 30_000 });
  // Același fișier, importat din nou cu vederea deschisă: rețeaua ajunge înapoi în browser, iar documentul se schimbă (o piesă
  // nouă). Primul model se încearcă din nou și se arată; amândouă sunt gata.
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/trepte.stl');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 800 × 800 celule de 0,05 mm');
  await page.locator('[data-camp="model-celula"]').fill('0,5');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 80 × 80 celule de 0,5 mm');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(page.getByTestId('stare-3d-text')).toHaveText('Modelul: vârful fiecărui relief și model 3D la fața plăcii; cel mai adânc punct la 9 mm sub ea');
  await expect(p).toHaveAttribute('data-model-dale', '2');
});

/** Scoate (sau pune înapoi) rețelele din baza modelelor a browserului; întoarce ce era acolo. */
async function retele(page: Page, puse: readonly unknown[] | null): Promise<unknown[]> {
  return page.evaluate((puse) => new Promise<unknown[]>((ok, eroare) => {
    const r = indexedDB.open('cncvs2-modele');
    r.onerror = () => { eroare(r.error); };
    r.onsuccess = () => {
      const tx = r.result.transaction('retele', 'readwrite'), st = tx.objectStore('retele');
      let erau: unknown[] = [];
      if (puse === null) {
        const g = st.getAll();
        g.onsuccess = () => { erau = g.result; st.clear(); };
      } else for (const x of puse) st.put(x);
      tx.oncomplete = () => { r.result.close(); ok(erau); };
      tx.onerror = () => { eroare(tx.error); };
    };
  }), puse);
}

test('un model căzut se încearcă din nou și la o schimbare care nu atinge modelele (o mutare), cu rețeaua adusă înapoi (20.1↑d-4)', async ({ page }) => {
  test.setTimeout(90_000);
  await importaTrepte(page);
  const erau = await retele(page, null);
  expect(erau.length).toBe(1);
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'lipsa', { timeout: 30_000 });
  await retele(page, erau);
  // Rețeaua e înapoi, dar fără nicio schimbare a documentului nu se încearcă: abia mutarea o aduce.
  await page.waitForTimeout(2000);
  await expect(p).toHaveAttribute('data-stare', 'lipsa');
  const x0 = Number((await page.locator('[data-camp="pozitie-x"]').inputValue()).replace(',', '.'));
  await page.locator('[data-camp="pozitie-x"]').fill(String(x0 + 50));
  await page.locator('[data-camp="pozitie-x"]').press('Enter');
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(page.getByTestId('stare-3d-text')).toHaveText('Modelul: vârful fiecărui relief și model 3D la fața plăcii; cel mai adânc punct la 9 mm sub ea');
  await expect(p).toHaveAttribute('data-model-dale', '1');
});

test('fără nicio schimbare, un model căzut nu se încearcă din nou: starea rămâne „lipsă”, iar baza nu se mai citește (20.1↑d-4)', async ({ page }) => {
  test.setTimeout(90_000);
  // Citirile rețelelor din bază și stările vederii, numărate în pagină de la început.
  await page.addInitScript(() => {
    const w = window as unknown as { __citiri: number; __stari: string[] };
    w.__citiri = 0;
    w.__stari = [];
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (this: IDBObjectStore, ...a: Parameters<IDBObjectStore['get']>) {
      if (this.name === 'retele') w.__citiri++;
      return get.apply(this, a);
    };
    new MutationObserver(() => {
      const s = document.querySelector('[data-testid="panza-3d"]')?.getAttribute('data-stare');
      if (s && w.__stari[w.__stari.length - 1] !== s) w.__stari.push(s);
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-stare'], childList: true });
  });
  await importaTrepte(page);
  await retele(page, null);
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect(p).toHaveAttribute('data-stare', 'lipsa', { timeout: 30_000 });
  const citiri = () => page.evaluate(() => (window as unknown as { __citiri: number }).__citiri);
  const n = await citiri();
  // Trei secunde fără nicio editare: nicio citire în plus, starea n-a mai trecut prin „calcul”.
  await page.waitForTimeout(3000);
  expect(await citiri(), 'citirile rețelei, fără nicio schimbare').toBe(n);
  await expect(p).toHaveAttribute('data-stare', 'lipsa');
  const stari = await page.evaluate(() => (window as unknown as { __stari: string[] }).__stari);
  expect(stari.slice(stari.lastIndexOf('lipsa') - 1), `stările: ${stari.join(' → ')}`).toEqual(['calcul', 'lipsa']);
  expect(stari.filter((s) => s === 'lipsa').length, `stările: ${stari.join(' → ')}`).toBe(1);
});

test('o editare cât un model se calculează și altul e căzut nu ia calculul de la capăt; cel căzut se încearcă după ea (20.1↑d-4)', async ({ page }) => {
  test.setTimeout(120_000);
  // Cererile de câmp către workerul modelului, numărate (o pornire = banda de la rândul 0) și, la cerere, întârziate.
  await page.addInitScript(() => {
    const w = window as unknown as { __porniri: number; __incet: number };
    w.__porniri = 0;
    w.__incet = 0;
    const post = Worker.prototype.postMessage as (this: Worker, ...a: unknown[]) => void;
    Worker.prototype.postMessage = function (this: Worker, ...a: unknown[]) {
      const m = a[0] as { tip?: string; j0?: number } | null;
      if (m?.tip !== 'camp') { post.apply(this, a); return; }
      if (m.j0 === 0) w.__porniri++;
      if (w.__incet > 0) setTimeout(() => { post.apply(this, a); }, w.__incet);
      else post.apply(this, a);
    } as typeof Worker.prototype.postMessage;
  });
  // A: semisfera, cu rețeaua scoasă din bază; B: treptele, cu rețeaua în bază.
  await page.goto('/');
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/semisfera.stl');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  await expect(page.getByTestId('model-grila')).toContainText('Câmpul:');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  const reteaA = await retele(page, null);
  expect(reteaA.length).toBe(1);
  await page.locator('[data-camp="fisier-svg"]').setInputFiles('test/fixtures/model3d/trepte.stl');
  await expect(page.getByTestId('model-fereastra')).toBeVisible();
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 800 × 800 celule de 0,05 mm');
  await page.locator('[data-camp="model-celula"]').fill('0,5');
  await page.locator('[data-camp="model-celula"]').press('Enter');
  await expect(page.getByTestId('model-grila')).toHaveText('Câmpul: 80 × 80 celule de 0,5 mm');
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByTestId('model-fereastra')).toHaveCount(0);
  const porniri = () => page.evaluate(() => (window as unknown as { __porniri: number }).__porniri);
  const p0 = await porniri();
  await page.evaluate(() => { (window as unknown as { __incet: number }).__incet = 4000; });
  await page.locator('[data-editare="vedere-3d"]').click();
  const p = panza3d(page);
  await expect.poll(porniri, { timeout: 10_000 }).toBe(p0 + 1);
  await expect(p).toHaveAttribute('data-stare', 'calcul');
  // O editare care nu atinge modelele (B mutat din panou), cât B se calculează: calculul lui merge mai departe.
  const x0 = Number((await page.locator('[data-camp="pozitie-x"]').inputValue()).replace(',', '.'));
  await page.locator('[data-camp="pozitie-x"]').fill(String(x0 + 20));
  await page.locator('[data-camp="pozitie-x"]').press('Enter');
  // Rețeaua lui A, adusă înapoi tot cât B se calculează: la capătul lui B, A (doar el) se încearcă din nou, fără altă editare.
  await retele(page, reteaA);
  await expect(p).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
  await expect(p).toHaveAttribute('data-model-dale', '2');
  expect(await porniri(), 'pornirile: B o dată, apoi A o dată').toBe(p0 + 2);
});
