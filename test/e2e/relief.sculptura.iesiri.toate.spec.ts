import { test, expect, type Page } from '@playwright/test';
import { IESIRI_SCULPTURA, type IesireSculptura } from '../../src/app/sculpturaIesiri.ts';
import { documentSalvat } from './ajutor-document.ts';
import { ecran, vedere } from './ajutor-panza.ts';
import { importaRelief } from './ajutor-relief.ts';
import { cuSculptura, elibereaza, pensula, pozitie, relief, rev, tine, tusa, valoriStrat } from './ajutor-sculptura.ts';

/**
 * Nicio tușă pierdută pe tăcute, pe toate ieșirile modului Sculptează (ADR 0381 §5, felia 22.A↑-5, recenzia lui 22.A↑-4), în
 * aplicația construită: proba „pe proprietate” parcurge lista ieșirilor din cod (`IESIRI_SCULPTURA`), iar la fiecare pune o tragere
 * în curs (mausul apăsat), cu sau fără o tușă la rând (cererile către worker, ținute până le eliberează proba: `tine`, `elibereaza`),
 * apoi iese. După ieșire, fiecare tușă e fie în document (o revizie nouă pe tușă), fie spusă pe ecran, cu numărul ei (banda modului
 * sau bara de jos): puse + spuse = câte au fost, iar împărțirea e cea a politicii ieșirii; la cele care întreabă (pagina), browserul
 * sau fereastra „Proiectele” întreabă, iar după ce totul s-a pus nu mai întreabă. O ieșire nouă, fără declanșatorul ei aici, nu trece
 * de compilator (`Record<IesireSculptura, …>`) și nici de prima probă.
 */
test.use({ locale: 'ro-RO' });

type Declansator = {
  /** Pregătirea de dinaintea tușelor (altă foaie, alt relief ales în panou). */
  readonly pregatire?: (page: Page) => Promise<void>;
  /** Ieșirea, cu mausul încă apăsat (tragerea în curs). */
  readonly iesi: (page: Page) => Promise<void>;
  /** Ce urmează după ridicarea mausului și eliberarea workerului (întoarcerea în Proiectare, rămânerea pe pagină). */
  readonly dupa?: (page: Page) => Promise<void>;
  /** Reviziile documentului care nu sunt tușe (ștergerea reliefului). */
  readonly alteRevizii?: number;
};

const mesaj = (page: Page): ReturnType<Page['getByTestId']> => page.getByTestId('mesaj-text');
const randuri = (page: Page): ReturnType<Page['locator']> => page.getByTestId('lista-vectori').locator('button[data-instanta]');
const clic = async (page: Page, selector: string): Promise<void> => { await page.locator(selector).first().dispatchEvent('click'); };

/** Câte tușe spune ecranul că n-au fost puse: numerele din mesajele lor, pe banda modului și în bara de jos. */
async function spuse(page: Page): Promise<number> {
  const texte = [...await mesaj(page).allTextContents(), ...await page.getByTestId('banda-sculptura').allTextContents()];
  let n = 0;
  for (const s of texte) for (const m of s.matchAll(/(\d+) (?:de )?tuș[ăe](?: de la rând)? (?:nepus[ăe]|n-a fost pusă|n-au fost puse)/g)) n += Number(m[1]);
  return n;
}

const DECLANSATOARE: Record<IesireSculptura, Declansator> = {
  escape: { iesi: async (page) => { await page.keyboard.press('Escape'); } },
  gata: { iesi: async (page) => { await clic(page, '[data-buton="sculptura-gata"]'); } },
  renunta: {
    iesi: async (page) => {
      await clic(page, '[data-buton="sculptura-gata"]');
      await expect(page.locator('[data-buton="sculptura-renunta"]')).toBeVisible();
      await clic(page, '[data-buton="sculptura-renunta"]');
    },
  },
  vedere3d: { iesi: async (page) => { await clic(page, '[data-editare="vedere-3d"]'); } },
  bagheta: { iesi: async (page) => { await clic(page, '[data-buton="relief-bagheta"]'); } },
  'alt-relief': {
    // Un relief mic lângă, ales (importul îl alege): panoul îi arată „Sculptează…”, iar modul rămâne pe relieful mare.
    pregatire: async (page) => {
      await importaRelief(page, 40);
      await pozitie(page, '10', '10');
      await expect(page.locator('[data-buton="relief-sculptura"]')).toBeVisible();
    },
    iesi: async (page) => { await clic(page, '[data-buton="relief-sculptura"]'); },
  },
  masina: {
    iesi: async (page) => { await clic(page, '[data-actiune="vedere.masina"]'); },
    dupa: async (page) => {
      await page.waitForTimeout(1500);
      await page.locator('[data-actiune="vedere.proiectare"]').first().click();
    },
  },
  foaie: {
    // O a doua foaie (modul pleacă la adăugarea ei), apoi înapoi pe prima, cu modul deschis din nou.
    pregatire: async (page) => {
      await page.getByTestId('lista-vectori').locator('[data-actiune="foaie.adauga"]').click();
      await page.locator('body').press('PageUp');
      await expect(randuri(page)).toHaveCount(1);
      await randuri(page).nth(0).click();
      await page.locator('[data-buton="relief-sculptura"]').click();
      await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'gata', { timeout: 30_000 });
    },
    iesi: async (page) => { await page.keyboard.press('PageDown'); },
  },
  sterge: { iesi: async (page) => { await page.keyboard.press('Delete'); }, alteRevizii: 1 },
  reincarcare: {
    iesi: async (page) => {
      // Browserul întreabă la reîncărcare sau la închiderea filei: tușele nepuse (și tragerea în curs) sunt muncă nesalvată.
      expect(await opresteReincarcarea(page)).toBe(true);
    },
  },
  proiect: {
    iesi: async (page) => {
      await page.keyboard.press('Control+o');
      await expect(page.getByTestId('dialog-proiecte')).toBeVisible();
    },
    dupa: async (page) => {
      // „Creează și deschide” ar reîncărca fila pe un proiect nou: fereastra întreabă întâi; omul rămâne, tușele se pun.
      const f = page.getByTestId('dialog-proiecte');
      await f.locator('[data-buton="creeaza"]').click();
      await expect(f.getByTestId('proiecte-pleaca')).toBeVisible({ timeout: 10_000 });
      await f.locator('[data-buton="pleaca-renunta"]').click();
      await page.keyboard.press('Escape');
      await expect(f).toHaveCount(0);
    },
  },
};

test('lista ieșirilor din cod are fiecare declanșatorul ei în probă', () => {
  expect(Object.keys(DECLANSATOARE).sort()).toEqual(Object.keys(IESIRI_SCULPTURA).sort());
});

/** Browserul ar opri acum reîncărcarea (muncă nesalvată: documentul nesalvat sau tușe nepuse)? */
async function opresteReincarcarea(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const e = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;
    (window.onbeforeunload as ((e: BeforeUnloadEvent) => void) | null)?.(e);
    return e.defaultPrevented;
  });
}

// Două feluri: o tușă la rând și o tragere în curs (2 tușe), sau doar tragerea (1): o ieșire care nu încheie tragerea, dar are tușe
// la rând de așteptat, ar ascunde-o în primul fel (ridicarea mausului vine înaintea ieșirii).
for (const cuLaRand of [true, false]) {
  for (const [iesire, politica] of Object.entries(IESIRI_SCULPTURA) as Array<[IesireSculptura, (typeof IESIRI_SCULPTURA)[IesireSculptura]]>) {
    const total = cuLaRand ? 2 : 1;
    test(`${iesire} (${politica}), ${cuLaRand ? 'o tușă la rând și tragerea în curs' : 'doar tragerea în curs'}: puse sau spuse, numărate`, async ({ page }) => {
      test.setTimeout(150_000);
      const d = DECLANSATOARE[iesire];
      await cuSculptura(page);
      if (d.pregatire) await d.pregatire(page);
      await pensula(page, 'nou');
      const r0 = rev(await documentSalvat(page, 0));
      await tine(page);
      if (cuLaRand) {
        await tusa(page, 90, 80, 110, 80);
        await expect(page.getByTestId('sculptura-stare')).toHaveAttribute('data-stare', 'lucru');
      }
      // Tragerea: mausul apăsat și tras, neridicat.
      const pe = await ecran(page, await vedere(page)), a = pe(90, 60), b = pe(110, 60);
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move(b.x, b.y, { steps: 8 });
      await d.iesi(page);
      await page.mouse.up();
      await elibereaza(page);
      if (d.dupa) await d.dupa(page);
      const puse = async (): Promise<number> => rev(await documentSalvat(page, 0)) - r0 - (d.alteRevizii ?? 0);
      await expect.poll(async () => (await puse()) + (await spuse(page)), { timeout: 30_000 }).toBe(total);
      // Nicio tușă în plus după ce s-a așezat totul.
      await page.waitForTimeout(1000);
      const p = await puse(), s = await spuse(page);
      expect(p + s).toBe(total);
      const asteptat = politica === 'spune' ? [0, total] : politica === 'renunta' ? [total - 1, 1] : [total, 0];
      expect([p, s]).toEqual(asteptat);
      // Cu totul pus (și salvat), nimic nu mai e nepus: reîncărcarea nu mai e oprită.
      if (politica === 'intreaba') await expect.poll(() => opresteReincarcarea(page), { timeout: 15_000 }).toBe(false);
    });
  }
}

// Fereastra Mașina nu scoate modul (politica „așteaptă”), deci o tragere lăsată în curs ar continua sub ea, nevăzută: ridicarea
// mausului, venită oricum, ar ascunde-o în probele de mai sus. Aici mausul, încă apăsat, e dus sub fereastră departe, pe unde e
// relieful: tușa se oprește unde era mausul la deschiderea ferestrei (ADR 0381 §5).
test('fereastra Mașina deschisă în timpul tragerii o încheie: mișcările de sub ea nu intră în tușă', async ({ page }) => {
  test.setTimeout(150_000);
  await cuSculptura(page);
  await pensula(page, 'nou');
  const r0 = rev(await documentSalvat(page, 0));
  const pe = await ecran(page, await vedere(page)), a = pe(70, 60), b = pe(90, 60), c = pe(180, 100);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await clic(page, '[data-actiune="vedere.masina"]');
  await expect(page.locator('[data-actiune="vedere.proiectare"]').first()).toBeVisible();
  await page.mouse.move(c.x, c.y, { steps: 12 });
  await page.mouse.up();
  await page.locator('[data-actiune="vedere.proiectare"]').first().click();
  await expect.poll(async () => rev(await documentSalvat(page, 0)), { timeout: 30_000 }).toBe(r0 + 1);
  const r = relief(await documentSalvat(page, r0 + 1)), nou = r.straturi[1]!;
  const v = await valoriStrat(page, nou.dale, r.nx, r.ny);
  // Pe foaie, relieful începe la (50, 40), cu celula de 2,5 mm: (80, 60) e celula (12, 8), (180, 100) e celula (52, 24).
  expect(v[8 * r.nx + 12]).toBe(1);
  expect(Number.isNaN(v[24 * r.nx + 52]!), 'celula (52, 24), sub fereastra Mașina').toBe(true);
});
