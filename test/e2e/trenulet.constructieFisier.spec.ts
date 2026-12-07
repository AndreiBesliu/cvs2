/**
 * Construcția ca fișier (ADR 0344, felia 3.Cx), în vederea „Modelul” a atelierului Easy 3Draw:
 * - „Salvează ca fișier” descarcă construcția aleasă, `<numele ei>.json` (fără diacritice), cu capul
 *   `{"format":"easy3draw-constructie","v":1,…}` și piesele ei; e oprit cât construcția n-are piese;
 * - „Deschide un fișier…” face din fișier o construcție nouă, după cele de acum, cu numele următor („Șasiu cu patru roți 2”)
 *   și aceleași piese (cu legăturile lor), aleasă; același fișier se poate deschide din nou;
 * - un fișier rău nu schimbă nimic, cu motivul: alt JSON (circuitul planului 2D), un text care nu e JSON, o versiune mai nouă,
 *   fără piese, peste 4 MB; un fișier stricat (tăiat la mijloc) are motivul lui (3.Cx-2); o piesă pe care acest Easy 3Draw
 *   n-o știe rămâne afară, iar mesajul o spune.
 * Pe pagina de sine stătătoare (din aceleași surse ca pachetul) și în cvs2, în cadrul izolat al extensiei (descărcarea prin
 * cvs2, fereastra fișierului din cadru). Șasiul gata are 13 piese (ADR 0284, 3.Ci).
 */
import { readFileSync } from 'node:fs';
import { test, expect, type FrameLocator, type Page } from '@playwright/test';
import { paginiPlanificator, pachetTrenulet } from '../../scripts/construieste-trenulet.ts';
import { intraIn3D, threeDinPachet } from './ajutor-atelier.ts';

test.use({ locale: 'ro-RO' });

const PAGINA = 'http://easy3draw.test/';
const CHEIE = 'atelier.caramizi.v1';
type Piesa = { id: string; def: { tip: string }; prins?: { de: string } };
type Tinut = { constructii?: { id: string; nume: string; nr: number; model: Piesa[] }[]; activa?: string };
const BINE = 'Verificare: nicio piesă nu plutește și niciuna nu intră în alta. Toate piesele se țin între ele.';
const SASIU = 'Șasiu cu patru roți';

async function deschide(page: Page): Promise<void> {
  const { preview } = paginiPlanificator();
  await page.route(PAGINA, (r) => r.fulfill({ body: preview, contentType: 'text/html; charset=utf-8' }));
  await threeDinPachet(page);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(PAGINA);
  await intraIn3D(page);
  await page.locator('#at-vedere-mod [data-v="model"]').click();
}
/** Șasiul gata (8 × 6, roțile de Ø30,4), ca o construcție nouă. */
async function sasiu(c: Page | FrameLocator): Promise<void> {
  await c.locator('#at-cg > summary').click();
  await c.locator('#at-cg-fa').click();
  await expect(c.locator('#at-m-lista li')).toHaveCount(13);
}
const optiuni = (c: Page | FrameLocator) => c.locator('#at-c-alege option');
const tinut = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}') as Tinut, CHEIE);
/** Un fișier ales în câmpul ascuns al ferestrei de fișiere (fără fereastra sistemului). */
const fisier = (c: Page | FrameLocator, nume: string, text: string | Buffer) =>
  c.locator('#at-c-fisier').setInputFiles({ name: nume, mimeType: 'application/json', buffer: typeof text === 'string' ? Buffer.from(text, 'utf8') : text });

test('„Salvează ca fișier” descarcă șasiul; „Deschide un fișier…” îl face o construcție nouă, „Șasiu cu patru roți 2”, cu aceleași piese', async ({ page }) => {
  await deschide(page);
  // construcția de la început e goală: nimic de salvat
  await expect(page.locator('#at-c-salveaza')).toHaveText('Salvează ca fișier');
  await expect(page.locator('#at-c-salveaza')).toBeDisabled();
  await expect(page.locator('#at-c-deschide')).toHaveText('Deschide un fișier…');
  await sasiu(page);
  await expect(page.locator('#at-c-salveaza')).toBeEnabled();
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#at-c-salveaza').click()]);
  expect(d.suggestedFilename()).toBe('sasiu_cu_patru_roti.json');
  const text = readFileSync(await d.path(), 'utf8');
  const f = JSON.parse(text) as { format: string; v: number; nume: string; piese: Piesa[] };
  expect([f.format, f.v, f.nume, f.piese.length]).toEqual(['easy3draw-constructie', 1, SASIU, 13]);
  expect(text.split('\n')).toHaveLength(1 + 13 + 2);
  const t0 = await tinut(page);
  expect(f.piese).toEqual(t0.constructii![1]!.model);

  // deschis prin buton (fereastra fișierului), după cele de acum: numele următor, aleasă, cu aceleași piese, prinse la fel
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#at-c-deschide').click()]);
  await fc.setFiles(await d.path());
  await expect(optiuni(page)).toHaveText(['Construcția 1', SASIU, `${SASIU} 2`]);
  await expect(page.locator('#at-toast')).toHaveText(`„${SASIU} 2” e în model.`);
  await expect(page.locator('#at-m-lista li')).toHaveCount(13);
  await expect(page.locator('#at-m-verificare')).toHaveText(BINE);
  const t1 = await tinut(page);
  expect(t1.activa).toBe(t1.constructii![2]!.id);
  expect(t1.constructii![2]!.model).toEqual(t0.constructii![1]!.model);
  expect(t1.constructii![2]!.model.filter((p) => p.prins).length).toBe(12);
  // celelalte, neatinse
  expect(t1.constructii!.slice(0, 2)).toEqual(t0.constructii);
  // același fișier, încă o dată: câmpul s-a golit, deci se deschide din nou
  await fisier(page, 'sasiu_cu_patru_roti.json', text);
  await expect(optiuni(page)).toHaveText(['Construcția 1', SASIU, `${SASIU} 2`, `${SASIU} 3`]);
});

test('un fișier rău nu schimbă nimic, cu motivul; o piesă necunoscută rămâne afară, numărată', async ({ page }) => {
  await deschide(page);
  await sasiu(page);
  const t0 = await tinut(page);
  const bun = { format: 'easy3draw-constructie', v: 1, nume: 'Mixt', piese: t0.constructii![1]!.model.slice(0, 1) };
  const rele: [string, string | Buffer, string][] = [
    // circuitul exportat din planul 2D e alt JSON
    ['ovalul.json', JSON.stringify({ format: 'trenulet-circuit', nume: 'Ovalul', piese: [] }), 'Fișierul nu e o construcție Easy 3Draw.'],
    // un fișier tăiat la mijloc are motivul lui (ADR 0344 §4: „unul stricat”), nu pe al unui fișier care nu e o construcție
    ['rupt.json', '{"format":"easy3draw-constructie"', 'Fișierul e stricat: textul lui nu e un JSON întreg (poate s-a tăiat la copiere).'],
    ['nou.json', JSON.stringify({ ...bun, v: 2 }), 'Construcția e dintr-o versiune mai nouă a lui Easy 3Draw: actualizează extensia, apoi deschide-o din nou.'],
    ['gol.json', JSON.stringify({ ...bun, piese: [] }), 'Construcția din fișier n-are nicio piesă.'],
    ['necunoscut.json', JSON.stringify({ ...bun, piese: [{ ...bun.piese[0], def: { tip: 'navaSpatiala' } }] }), 'Nicio piesă din fișier nu se poate face în această versiune a lui Easy 3Draw.'],
    ['mare.json', Buffer.alloc(4 * 1024 * 1024 + 1, 32), 'Fișierul e prea mare: o construcție are cel mult 4 MB.'],
  ];
  for (const [nume, text, mesaj] of rele) {
    await fisier(page, nume, text);
    await expect(page.locator('#at-toast'), nume).toHaveText(mesaj);
    await expect(optiuni(page), nume).toHaveText(['Construcția 1', SASIU]);
    // câmpul s-a golit și aici (blocul nu se reface după un refuz): același fișier, reparat, se poate alege din nou din
    // fereastra sistemului (care nu trimite „change” pentru același fișier)
    await expect(page.locator('#at-c-fisier'), nume).toHaveValue('');
    // toast-ul următor trebuie să fie al fișierului următor
    await page.locator('#at-toast').evaluate((e) => { e.textContent = ''; });
  }
  expect(await tinut(page)).toEqual(t0);
  // o piesă bună și una pe care acest Easy 3Draw n-o știe: construcția intră, cu cea bună, iar mesajul o spune
  await fisier(page, 'mixt.json', JSON.stringify({ ...bun, piese: [...bun.piese, { ...bun.piese[0], id: 'v', def: { tip: 'navaSpatiala' } }] }));
  await expect(optiuni(page)).toHaveText(['Construcția 1', SASIU, 'Mixt']);
  await expect(page.locator('#at-toast')).toHaveText('„Mixt” e în model. O piesă din fișier nu se poate face aici și a rămas afară.');
  await expect(page.locator('#at-m-lista li')).toHaveCount(1);
  // și una pe care motorul o știe, dar n-o poate face (o cărămidă fără celule): o judecă atelierul, construind-o
  await fisier(page, 'mixt.json', JSON.stringify({ ...bun, piese: [...bun.piese, { ...bun.piese[0], id: 'v', def: { tip: 'navaSpatiala' } },
    { ...bun.piese[0], id: 'w', def: { tip: 'caramida', celule: [] } }] }));
  await expect(optiuni(page)).toHaveText(['Construcția 1', SASIU, 'Mixt', 'Mixt 2']);
  await expect(page.locator('#at-toast')).toHaveText('„Mixt 2” e în model. 2 piese din fișier nu se pot face aici și au rămas afară.');
  await expect(page.locator('#at-m-lista li')).toHaveCount(1);
});

test('în cvs2, în cadrul extensiei: salvarea prin cvs2 și fereastra fișierului din cadru', async ({ page }) => {
  test.setTimeout(60_000);   // instalarea pachetului și pornirea cadrului, apoi atelierul 3D
  const PACHETUL = pachetTrenulet();
  await page.goto('/');
  await page.locator('[data-extensii="buton"]').click();
  await page.locator('[data-extensii="fisier-ales"]').setInputFiles({ name: `trenulet-${String(PACHETUL.manifest['versiune'])}.zip`, mimeType: 'application/zip', buffer: Buffer.from(PACHETUL.octeti) });
  await page.locator('[data-extensii="instaleaza"]').click();
  await page.locator('[data-extensii="buton"]').click();
  await page.getByTestId('meniu-extensii').locator('[data-extensii="deschide"][data-id="trenulet"]').click();
  await expect(page.getByTestId('spatiu-extensie')).toHaveAttribute('data-stare', 'pornit', { timeout: 20_000 });
  const c = page.frameLocator('iframe.cadru-extensie');
  await expect(c.locator('#stare')).not.toHaveText('—');
  await intraIn3D(c);
  await c.locator('#at-vedere-mod [data-v="model"]').click();
  await sasiu(c);
  const [d] = await Promise.all([page.waitForEvent('download'), c.locator('#at-c-salveaza').click()]);
  expect(d.suggestedFilename()).toBe('sasiu_cu_patru_roti.json');
  const f = JSON.parse(readFileSync(await d.path(), 'utf8')) as { format: string; nume: string; piese: unknown[] };
  expect([f.format, f.nume, f.piese.length]).toEqual(['easy3draw-constructie', SASIU, 13]);
  // fereastra fișierului se deschide din cadrul izolat (sandbox fără origine)
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), c.locator('#at-c-deschide').click()]);
  await fc.setFiles(await d.path());
  await expect(optiuni(c)).toHaveText(['Construcția 1', SASIU, `${SASIU} 2`]);
  await expect(c.locator('#at-m-lista li')).toHaveCount(13);
  await expect(c.locator('#at-m-verificare')).toHaveText(BINE);
});
