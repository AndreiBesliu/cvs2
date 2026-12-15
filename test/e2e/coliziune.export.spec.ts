/**
 * Coliziunea cu mandrina în fereastra exportului (ADR 0392 §3, felia 21.A↑c-1): un buzunar 20 × 20, adânc de 30, într-o placă de
 * 40, cu freza plată Ø6 ieșită 25 mm din mandrină (lungimea liberă pe copia din proiect, documentul v42). Cu mandrina de pornire
 * (cilindru Ø32 × 20, marja 1), Exportă se oprește: lista atingerilor (operația, mandrina, T1, cât lipsește, unde), „Du-mă la …”
 * și, pe 2D, bifa „Exportă oricum”, fără de care nu se descarcă nimic. Cu o mandrină de Ø2 și marja 0 în Setări (mai subțire
 * decât freza), nimic n-atinge: exportul trece singur, deci Setările ajung la judecată. Cu o mandrină subțire și scurtă și freza
 * ieșită 5 mm, atinge motorul, iar rândul o spune. Sub listă, ce ar ajunge pe fiecare freză (ADR 0395 §6, felia 21.D↑a): cât
 * s-o scoți în plus din mandrină.
 */
import { test, expect, type Page } from '@playwright/test';

test.use({ locale: 'ro-RO' });

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const docCu = (scula: Record<string, unknown>) => ({
  schema: 43, rev: 1,
  piese: [{
    id: 'p',
    radacina: { tip: 'element', id: 'b', matrice: I, forma: { tip: 'dreptunghi', latime: 20, inaltime: 20, razaColt: 0 } },
    operatii: [{
      id: 'o', tip: 'buzunar', noduri: ['b'], scula, latura: 'interior',
      sens: 'urcare', adancime: 30, pas: 6, pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null,
    }],
  }],
  foi: [{ id: 'f1', stoc: { latime: 60, inaltime: 60, grosime: 40 }, instante: [{ id: 'i', piesa: 'p', x: 20, y: 20, rotire: 0 }] }],
});
const DOC = docCu({ numar: 1, nume: 'Plată Ø6', diametru: 6, lungimeLibera: 25 });

async function scrieVersiune(page: Page, doc: unknown): Promise<void> {
  await expect(page.getByTestId('lista-vectori')).toBeVisible();
  await page.evaluate(async (d) => {
    const db = await new Promise<IDBDatabase>((ok, eroare) => {
      const r = indexedDB.open('cncvs2-proiecte', 1);
      r.onsuccess = () => { ok(r.result); };
      r.onerror = () => { eroare(r.error); };
    });
    await new Promise<void>((ok, eroare) => {
      const tx = db.transaction('versiuni', 'readwrite');
      tx.objectStore('versiuni').put(JSON.stringify(d), ['proiect', d.rev]);
      tx.oncomplete = () => { ok(); };
      tx.onerror = () => { eroare(tx.error); };
    });
    db.close();
  }, doc as { rev: number });
}

async function deschide(page: Page, mandrina?: unknown, doc: unknown = DOC): Promise<void> {
  if (mandrina) await page.addInitScript((m) => { localStorage.setItem('cncvs2.mandrina', JSON.stringify(m)); }, mandrina);
  await page.goto('/');
  await scrieVersiune(page, doc);
  await page.reload();
  await expect(page.getByTestId('lista-vectori').locator('button[data-instanta]')).toHaveCount(1);
  await page.locator('[data-actiune="export.gcode"]').click();
  await expect(page.locator('[data-fisa="op"][data-operatie="p/o"]')).toBeVisible();
}

test('buzunarul adânc atinge mandrina: lista, „Du-mă la …”, Exportă oprit până la „Exportă oricum”', async ({ page }) => {
  await deschide(page);
  let descarcari = 0;
  page.on('download', () => { descarcari += 1; });
  await page.locator('[data-buton="exporta"]').click();
  const bloc = page.getByTestId('coliziune');
  await expect(bloc).toBeVisible();
  await expect(bloc).toContainText('Coada, mandrina sau motorul ar atinge lemnul:');
  const rand = bloc.locator('[data-coliziune="mandrina"]');
  await expect(rand).toHaveCount(1);
  // Pe hârtie (ca în oracol): la fundul de 30, cu L = 25 și marja 1, lipsesc 6 mm; prima atingere, sub −24.
  await expect(rand).toHaveText(/^dreptunghi 20,00 × 20,00 la X 20,00, Y 20,00: mandrina frezei T1, cu 6 mm prea jos; prima atingere cu vârful la X [\d,]+, Y [\d,]+, Z -2[45](,\d)?\.$/u);
  await expect(bloc.locator('[data-coliziune="motorul"]')).toHaveCount(0);
  // Ce ar ajunge (ADR 0395 §6): freza scoasă cu încă 6 mm (cea mai mare lipsă a mandrinei), rotunjit în sus la 0,1 mm.
  const propuneri = bloc.locator('[data-propuneri]');
  await expect(propuneri).toContainText('Ce ar ajunge, pe lemnul din proiect:');
  await expect(propuneri.locator('li')).toHaveCount(1);
  await expect(propuneri.locator('[data-propunere="1"]')).toHaveText('T1: scoate freza din mandrină cu încă 6 mm.');
  await expect(bloc).toContainText('Alege o freză care iese mai mult din mandrină');
  await expect(bloc.locator('[data-du-coliziune="p/o"]')).toBeVisible();
  // Exportă, oprit fără bifă; nicio descărcare.
  const exporta = page.locator('[data-buton="exporta"]');
  await expect(exporta).toBeDisabled();
  expect(descarcari).toBe(0);
  // „Exportă oricum”: descarcă programul.
  await bloc.locator('[data-camp="confirma-coliziune"]').check();
  await expect(exporta).toBeEnabled();
  const d = page.waitForEvent('download');
  await exporta.click();
  await d;
  await expect(page.getByTestId('coliziune')).toHaveCount(0);
  await expect(page.getByTestId('jurnal')).toHaveText('0 erori în jurnalul local');
});

test('cu o mandrină mai subțire decât freza (Ø2, marja 0) în Setări, nimic n-atinge: exportul trece singur', async ({ page }) => {
  await deschide(page, { v: 1, fel: 'cilindru', diametru: 2, jos: 22, sus: 32, inaltime: 20, motor: 80, marja: 0 });
  const d = page.waitForEvent('download');
  await page.locator('[data-buton="exporta"]').click();
  await d;
  await expect(page.getByTestId('coliziune')).toHaveCount(0);
});

test('motorul (Ø80) peste o mandrină scurtă și subțire coboară în lemnul din jurul buzunarului: rândul spune motorul', async ({ page }) => {
  // Mandrina Ø2 × 1 (în șanțul frezei Ø6), marja 0, freza ieșită 5 mm: motorul începe la 6 mm deasupra vârfului, deci la fundul
  // de 30 stă la −24, în lemnul plăcii; pe 2D, coada nu poate atinge (tăișul e judecat înainte, cu refuzul lui).
  await deschide(page, { v: 1, fel: 'cilindru', diametru: 2, jos: 22, sus: 32, inaltime: 1, motor: 80, marja: 0 },
    docCu({ numar: 1, nume: 'Plată Ø6', diametru: 6, lungimeLibera: 5 }));
  await page.locator('[data-buton="exporta"]').click();
  const bloc = page.getByTestId('coliziune');
  await expect(bloc).toBeVisible();
  await expect(bloc.locator('[data-coliziune="motorul"]')).toHaveCount(1);
  await expect(bloc.locator('[data-coliziune="motorul"]')).toContainText('motorul frezei T1');
  // Motorul începe la 5 + 1 = 6 mm deasupra vârfului; la fundul de 30 lipsesc 30 − 6 = 24 mm (marja 0).
  await expect(bloc.locator('[data-propunere="1"]')).toHaveText('T1: scoate freza din mandrină cu încă 24 mm.');
  await expect(bloc.locator('[data-coliziune="mandrina"]')).toHaveCount(0);
});

test('freza iese din foaie și atinge mandrina: ambele confirmări, una după alta, și exportul trece', async ({ page }) => {
  // Profilul pe dinafară al dreptunghiului de la X 1: drumul frezei Ø6 trece de latura stângă (ieșirea), iar la 30 mm adâncime
  // mandrina coboară în lemnul de lângă (coliziunea). Confirmarea ieșirii rămâne trimisă și după refuzul coliziunii.
  const d = docCu({ numar: 1, nume: 'Plată Ø6', diametru: 6, lungimeLibera: 25 }) as unknown as {
    piese: { operatii: Record<string, unknown>[] }[]; foi: { instante: Record<string, unknown>[] }[];
  };
  d.piese[0]!.operatii[0] = { ...d.piese[0]!.operatii[0], tip: 'profil', latura: 'exterior' };
  delete d.piese[0]!.operatii[0]['pasLateral'];
  d.foi[0]!.instante[0] = { ...d.foi[0]!.instante[0], x: 1 };
  await deschide(page, undefined, d);
  const exporta = page.locator('[data-buton="exporta"]');
  await exporta.click();
  const iesire = page.getByTestId('iesire-foaie');
  await expect(iesire).toBeVisible();
  await iesire.getByRole('checkbox').check();
  await exporta.click();
  const bloc = page.getByTestId('coliziune');
  await expect(bloc).toBeVisible();
  await bloc.locator('[data-camp="confirma-coliziune"]').check();
  const descarcare = page.waitForEvent('download');
  await exporta.click();
  await descarcare;
  await expect(page.getByTestId('coliziune')).toHaveCount(0);
  await expect(page.getByTestId('iesire-foaie')).toHaveCount(0);
});
