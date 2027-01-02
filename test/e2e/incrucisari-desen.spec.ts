import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { judeca } from '../oracles/simulare.ts';
import { documentSalvat } from './ajutor-document.ts';
import { alege } from './ajutor-export.ts';
import { adauga } from './ajutor-panza.ts';

test.use({ locale: 'ro-RO', viewport: { width: 1400, height: 950 } });

/**
 * Inversarea încrucișărilor pe desen (ADR 0306 §2, felia 16.B↑c-2), în Edge: aceleași două linii ca la 16.B↑c
 * (`export.incrucisari.spec.ts`), care se taie în (70, 100), pe linie cu freza plată Ø6, la 3 mm, cu încrucișările bifate.
 *
 * - „Inversează pe desen…” ascunde fereastra și pune pânza în modul încrucișărilor: o încrucișare, cu calea de deasupra a
 *   alternării implicite;
 * - un clic pe ea o întoarce; „Renunță” lasă totul cum era (fereastra revine, cu ce era scris în ea);
 * - din nou, un clic și „Gata”: punctul intră în proiect, fereastra spune „1 punct întors de mână”, iar programul exportat taie
 *   pe deasupra cealaltă linie (oracolul simulării, la 4 mm de încrucișare, pe axa fiecăreia).
 */
async function importaLiniile(page: Page): Promise<void> {
  await page.goto('/');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200mm" height="200mm" viewBox="0 0 200 200">'
    + '<path d="M20 100 H120" fill="none" stroke="black"/><path d="M70 50 V150" fill="none" stroke="black"/></svg>';
  await page.locator('[data-camp="fisier-svg"]').setInputFiles({ name: 'cruce.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg, 'utf8') });
  await page.locator('[data-buton="importa"]').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/** Exportă și spune care linie trece pe deasupra, după simulare: orizontala sau verticala (canelura plină la 4 mm). */
async function careSus(page: Page): Promise<'orizontala' | 'verticala'> {
  const descarcare = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  const text = readFileSync(await (await descarcare).path(), 'ascii');
  await expect(page.getByTestId('export-stare')).toContainText('SHA-256');
  const g = { x0: 55, y0: 85, latime: 30, inaltime: 30, celula: 0.05 };
  const o = judeca(text, g, { tip: 'plata', diametru: 6 });
  const z = (x: number, y: number): number => o.z[Math.floor((y - g.y0) / g.celula) * o.nx + Math.floor((x - g.x0) / g.celula)]!;
  const oriz = z(74, 100) < -2.99, vert = z(70, 104) < -2.99;
  expect(oriz !== vert, `orizontala ${z(74, 100)}, verticala ${z(70, 104)}`).toBe(true);
  return oriz ? 'orizontala' : 'verticala';
}

type Op = { incrucisari?: { inversate?: unknown[] } };
type Doc = { piese: Array<{ operatii: Op[] }> };

test('inversarea pe desen: un clic întoarce încrucișarea, Renunță o lasă, Gata o scrie, iar programul taie cealaltă linie deasupra', async ({ page }) => {
  const erori: string[] = [];
  page.on('pageerror', (e) => { erori.push(e.message); });
  await importaLiniile(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  const grup = rand.locator('[data-grup="incrucisari"]');
  await rand.locator('[data-camp="diametru"]').fill('6');
  await rand.locator('[data-camp="adancime"]').fill('3');
  await rand.locator('[data-camp="pas"]').fill('3');
  await grup.locator('input[data-camp="incrucisari"]').check();
  await expect(grup.locator('[data-nota="incrucisari-intoarse"]')).toHaveText('0 puncte întoarse de mână');
  // Jocul scris (0,8) trebuie să rămână după mod: fereastra stă ascunsă, nu se închide.
  await grup.locator('[data-camp="incrucisari-joc"]').fill('0,8');
  const inainte = await careSus(page);

  // „Renunță”: încrucișarea întoarsă nu rămâne.
  await grup.locator('[data-buton="incrucisari-alege"]').click();
  const mod = page.getByTestId('mod-incrucisari');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  await expect(page.locator('[aria-labelledby="export-titlu"]')).toBeHidden();
  await expect(mod.getByTestId('incrucisari-numar')).toHaveText('1 încrucișare, 0 întoarse');
  const semn = mod.locator('g.incrucisare');
  await expect(semn).toHaveCount(1);
  await expect(semn).toHaveAttribute('data-intoarsa', 'nu');
  const susImplicit = await semn.getAttribute('data-sus');
  const tinta = await mod.locator('circle.incrucisare-tinta').boundingBox();
  if (!tinta) throw new Error('încrucișarea nu se vede');
  // Un clic prinde doar la cel mult 10 px de încrucișare, pe ecran (nu 10 mm): unul pe diagonală, la d px, nu o întoarce.
  // Orizontala are 100 mm; d stă între 10 px și 9 mm, ca prinderea în mm să se vadă.
  const orizontala = await mod.locator('path.urechi-contur').first().boundingBox();
  if (!orizontala) throw new Error('căile nu se văd');
  const scara = Math.max(orizontala.width, orizontala.height) / 100;
  const d = (14 + 9 * scara) / 2;
  expect(d < 9 * scara && d > 14, `scara ${scara} px/mm`).toBe(true);
  await page.mouse.click(tinta.x + tinta.width / 2 + d / Math.SQRT2, tinta.y + tinta.height / 2 + d / Math.SQRT2);
  await expect(mod.getByTestId('incrucisari-numar')).toHaveText('1 încrucișare, 0 întoarse');
  await expect(semn).toHaveAttribute('data-intoarsa', 'nu');
  await page.mouse.click(tinta.x + tinta.width / 2, tinta.y + tinta.height / 2);
  await expect(semn).toHaveAttribute('data-intoarsa', 'da');
  await expect(semn).not.toHaveAttribute('data-sus', susImplicit ?? '');
  await expect(mod.getByTestId('incrucisari-numar')).toHaveText('1 încrucișare, 1 întoarse');
  // Al doilea clic o pune la loc; al treilea o întoarce iar.
  await page.mouse.click(tinta.x + tinta.width / 2, tinta.y + tinta.height / 2);
  await expect(semn).toHaveAttribute('data-intoarsa', 'nu');
  await page.mouse.click(tinta.x + tinta.width / 2, tinta.y + tinta.height / 2);
  await expect(semn).toHaveAttribute('data-intoarsa', 'da');
  await mod.locator('[data-buton="incrucisari-renunta"]').click();
  await expect(mod).toHaveCount(0);
  await expect(page.locator('[aria-labelledby="export-titlu"]')).toBeVisible();
  await expect(grup.locator('[data-nota="incrucisari-intoarse"]')).toHaveText('0 puncte întoarse de mână');
  await expect(grup.locator('[data-camp="incrucisari-joc"]')).toHaveValue('0,8');

  // Din nou: un clic și „Gata”. Punctul intră în proiect (un singur pas), fereastra revine.
  await grup.locator('[data-buton="incrucisari-alege"]').click();
  await expect(mod.getByTestId('incrucisari-numar')).toHaveText('1 încrucișare, 0 întoarse');
  await page.mouse.click(tinta.x + tinta.width / 2, tinta.y + tinta.height / 2);
  await expect(semn).toHaveAttribute('data-intoarsa', 'da');
  await mod.locator('[data-buton="incrucisari-gata"]').click();
  await expect(mod).toHaveCount(0);
  await expect(page.locator('[aria-labelledby="export-titlu"]')).toBeVisible();
  await expect(grup.locator('[data-nota="incrucisari-intoarse"]')).toHaveText('1 punct întors de mână');
  await expect.poll(async () => {
    const op = (JSON.parse(await documentSalvat(page, 1)) as Doc).piese[0]?.operatii.find((x) => x.incrucisari !== undefined);
    return op?.incrucisari?.inversate?.length ?? 0;
  }).toBe(1);
  // Programul taie acum cealaltă linie pe deasupra.
  const dupa = await careSus(page);
  expect(dupa).not.toBe(inainte);
  expect(erori).toEqual([]);
});

test('modul încrucișărilor uită Spațiul când fereastra pierde focusul (felia 28.1↑v-3)', async ({ page }) => {
  await importaLiniile(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  const grup = rand.locator('[data-grup="incrucisari"]');
  await rand.locator('[data-camp="diametru"]').fill('6');
  await rand.locator('[data-camp="adancime"]').fill('3');
  await rand.locator('[data-camp="pas"]').fill('3');
  await grup.locator('input[data-camp="incrucisari"]').check();
  await grup.locator('[data-buton="incrucisari-alege"]').click();
  const mod = page.getByTestId('mod-incrucisari');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  const semn = mod.locator('g.incrucisare');
  const tinta = await mod.locator('circle.incrucisare-tinta').boundingBox();
  if (!tinta) throw new Error('încrucișarea nu se vede');
  // Spațiul ținut, apoi fereastra pierde focusul: ridicarea nu vine, deci clicul întoarce încrucișarea, nu mută vederea.
  await page.keyboard.down(' ');
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); });
  await page.mouse.click(tinta.x + tinta.width / 2, tinta.y + tinta.height / 2);
  await expect(semn).toHaveAttribute('data-intoarsa', 'da');
  await page.keyboard.down(' ');
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
  await page.mouse.click(tinta.x + tinta.width / 2, tinta.y + tinta.height / 2);
  await expect(semn).toHaveAttribute('data-intoarsa', 'nu');
});

/** Felia 28.9↑h-6: forma lină aleasă în rând intră în proiect odată cu „Gata”, iar banda modului spune piesa pe nume. */
test('încrucișările cu forma lină: banda spune piesa, iar „Gata” scrie forma în proiect', async ({ page }) => {
  await importaLiniile(page);
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').first();
  const grup = rand.locator('[data-grup="incrucisari"]');
  await rand.locator('[data-camp="diametru"]').fill('6');
  await rand.locator('[data-camp="adancime"]').fill('3');
  await rand.locator('[data-camp="pas"]').fill('3');
  await grup.locator('input[data-camp="incrucisari"]').check();
  await alege(grup, 'incrucisari-forma', 'lin');
  await grup.locator('[data-buton="incrucisari-alege"]').click();
  const mod = page.getByTestId('mod-incrucisari');
  await expect(mod.getByRole('toolbar')).toHaveAttribute('aria-label', /cruce/);
  const tinta = await mod.locator('circle.incrucisare-tinta').boundingBox();
  if (!tinta) throw new Error('încrucișarea nu se vede');
  await page.mouse.click(tinta.x + tinta.width / 2, tinta.y + tinta.height / 2);
  await mod.locator('[data-buton="incrucisari-gata"]').click();
  await expect(mod).toHaveCount(0);
  await expect.poll(async () => (JSON.parse(await documentSalvat(page, 1)) as { piese: Array<{ operatii: Array<{ incrucisari?: { forma?: string } }> }> })
    .piese.flatMap((p) => p.operatii).find((o) => o.incrucisari !== undefined)?.incrucisari?.forma).toBe('lin');
});

/** Felia 28.9↑h-7: „Gata” refuzat (altă filă a salvat între timp) se spune pe banda modului, care rămâne deschis. */
test('„Gata” al încrucișărilor refuzat se spune pe banda modului', async ({ page }) => {
  await importaLiniile(page);
  await documentSalvat(page, 1);
  // O tranzacție ținută deschisă: salvarea formei noi așteaptă după ea, iar la capăt ea scrie o versiune mai nouă decât a filei.
  await page.evaluate(() => new Promise<void>((gata) => {
    const r = indexedDB.open('cncvs2-proiecte', 1);
    r.onsuccess = () => {
      const s = r.result.transaction('versiuni', 'readwrite').objectStore('versiuni');
      const w = window as unknown as { elibereaza?: boolean };
      const tine = (): void => {
        s.count().onsuccess = () => {
          if (!w.elibereaza) { tine(); return; }
          s.openCursor(null, 'prev').onsuccess = (e) => {
            const c = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
            if (c) s.put(JSON.stringify({ ...JSON.parse(c.value as string), rev: 1000 }), ['proiect', 1000]);
          };
        };
      };
      tine();
      gata();
    };
  }));
  await adauga(page, 'cerc');
  await page.locator('[data-actiune="export.gcode"]').click();
  const rand = page.locator('[data-fisa="op"]').filter({ has: page.locator('[data-grup="incrucisari"]') }).first();
  const grup = rand.locator('[data-grup="incrucisari"]');
  await rand.locator('[data-camp="diametru"]').fill('6');
  await rand.locator('[data-camp="adancime"]').fill('3');
  await rand.locator('[data-camp="pas"]').fill('3');
  await grup.locator('input[data-camp="incrucisari"]').check();
  await grup.locator('[data-buton="incrucisari-alege"]').click();
  const mod = page.getByTestId('mod-incrucisari');
  await expect(mod.getByRole('toolbar')).toBeVisible();
  await page.evaluate(() => { (window as unknown as { elibereaza: boolean }).elibereaza = true; });
  await expect(page.getByTestId('proiect')).toContainText('Altă filă');
  const tinta = (await mod.locator('circle.incrucisare-tinta').boundingBox())!;
  await page.mouse.click(tinta.x + tinta.width / 2, tinta.y + tinta.height / 2);
  await mod.locator('[data-buton="incrucisari-gata"]').click();
  await expect(mod.getByTestId('incrucisari-refuz')).toBeVisible();
  await expect(mod.getByRole('toolbar')).toBeVisible();
});
