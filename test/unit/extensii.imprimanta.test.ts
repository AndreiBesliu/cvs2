/**
 * Piesele trimise de o extensie la imprimantă (ADR 0342, felia 3.Cu-2), partea lui cvs2, fără browser: serviciul
 * `imprimanta.trimite(piese)` cu permisiunea `imprimanta` (refuzul fără ea, metoda necunoscută, lista goală sau prea lungă,
 * o piesă fără nume, cu bucăți greșite sau cu o plasă `.cvd` stricată, plafonul octeților), piesele date aplicației (numele
 * curățat, bucățile, plasa dublă citită la bit) și refuzul aplicației; permisiunea în catalog, după `forme`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITE_IMPRIMANTA, servesteImprimanta, type PiesaTrimisa, type TrimiteImprimanta } from '../../src/extensii/imprimanta.ts';
import { CATALOG_PERMISIUNI, dupaSensibilitate } from '../../src/extensii/pachet.ts';
import { cutie } from './ajutor-sectiuni.ts';

function cvd(numere: readonly number[]): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(8 + 8 * numere.length), d = new DataView(o.buffer);
  for (let i = 0; i < 4; i++) o[i] = 'CVD1'.charCodeAt(i);
  d.setUint32(4, numere.length / 9, true);
  numere.forEach((x, k) => { d.setFloat64(8 + 8 * k, x, true); });
  return o;
}
const PLASA = cutie(0, 0, 0, 20, 10, 5).map((x) => x + 1e-9);

/** Aplicația de probă: ușa se deschide pe loc, deci plasele se citesc imediat (`piese` e citirea lor). */
function cu(raspuns: ReturnType<TrimiteImprimanta> = null): { trimite: TrimiteImprimanta; primite: { piese: Promise<readonly PiesaTrimisa[] | 'stricate' | null>; de: string }[] } {
  const primite: { piese: Promise<readonly PiesaTrimisa[] | 'stricate' | null>; de: string }[] = [];
  return { primite, trimite: (citeste, de) => { if (raspuns === null) primite.push({ piese: citeste(), de }); return raspuns; } };
}

test('trimite: piesele ajung la aplicație cu numele curățat, bucățile și plasa dublă, la bit; răspunsul e „deschis”', async () => {
  const a = cu();
  const r = await servesteImprimanta(['imprimanta'], 'Easy 3Draw', 'trimite', [[
    { nume: '  Rotiță  ', bucati: 3, date: cvd(PLASA) },
    { nume: 'Cărămidă', bucati: 1, date: new Blob([cvd(PLASA)]) },
  ]], a.trimite);
  assert.deepEqual(r, { ok: true, rezultat: 'deschis' });
  assert.equal(a.primite.length, 1);
  assert.equal(a.primite[0]!.de, 'Easy 3Draw');
  const citite = await a.primite[0]!.piese;
  assert.ok(citite && citite !== 'stricate');
  const [p, q] = citite;
  assert.ok(p && q);
  assert.equal(p.nume, 'Rotiță');
  assert.equal(p.bucati, 3);
  assert.ok(p.plasa instanceof Float64Array);
  assert.deepEqual(Array.from(p.plasa), PLASA);
  assert.equal(q.nume, 'Cărămidă');
});

test('trimite: refuzurile, cu prefixul serviciului, fără nimic dat aplicației', async () => {
  const bun = { nume: 'Rotiță', bucati: 1, date: cvd(PLASA) };
  const cazuri: [readonly string[], string, unknown[], string][] = [
    [[], 'trimite', [[bun]], 'imprimanta:permisiune'],
    [['imprimanta'], 'citeste', [[bun]], 'imprimanta:necunoscut'],
    [['imprimanta'], 'trimite', ['nu e o listă'], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [[]], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [[{ ...bun, nume: '   ' }]], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [[{ ...bun, nume: 'x'.repeat(LIMITE_IMPRIMANTA.nume + 1) }]], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [[{ ...bun, bucati: 0 }]], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [[{ ...bun, bucati: 2.5 }]], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [[{ ...bun, bucati: LIMITE_IMPRIMANTA.bucati + 1 }]], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [[{ ...bun, date: 'nu e o plasă' }]], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [[{ ...bun, date: new Uint8Array([1, 2, 3]) }]], 'imprimanta:date'],
    [['imprimanta'], 'trimite', [Array.from({ length: LIMITE_IMPRIMANTA.piese + 1 }, () => bun)], 'imprimanta:prea-mare'],
  ];
  for (const [perm, metoda, arg, eroare] of cazuri) {
    const a = cu();
    const r = await servesteImprimanta(perm, 'Easy 3Draw', metoda, arg, a.trimite);
    assert.deepEqual(r, { ok: false, eroare }, `${metoda} ${JSON.stringify(arg).slice(0, 60)}`);
    assert.equal(a.primite.length, 0);
  }
});

test('trimite: peste plafonul octeților, „prea-mare”; refuzul aplicației ajunge la extensie', async () => {
  const mare = new Blob([new Uint8Array(LIMITE_IMPRIMANTA.octeti + 1)]);
  const a = cu();
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'E', 'trimite', [[{ nume: 'x', bucati: 1, date: mare }]], a.trimite),
    { ok: false, eroare: 'imprimanta:prea-mare' });
  assert.equal(a.primite.length, 0);
  const ocupat = cu('ocupat');
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'E', 'trimite', [[{ nume: 'x', bucati: 1, date: cvd(PLASA) }]], ocupat.trimite),
    { ok: false, eroare: 'imprimanta:ocupat' });
});

test('trimite de la o extensie oprită între timp: aplicația nu mai primește piesele (fereastra Imprimanta nu se deschide), iar răspunsul e „renunțat” (felia 3.Bu-6)', async () => {
  const bun = { nume: 'Rotiță', bucati: 1, date: cvd(PLASA) };
  // Oprită înaintea cererii: nicio plasă citită (nici antetul), nimic dat aplicației.
  const a = cu();
  let citite = 0;
  class BlobNumarat extends Blob {
    override async arrayBuffer(): Promise<ArrayBuffer> { citite += 1; return super.arrayBuffer(); }
    override slice(...a: Parameters<Blob['slice']>): Blob { citite += 1; return super.slice(...a); }
  }
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[{ ...bun, date: new BlobNumarat([cvd(PLASA)]) }]], a.trimite, () => true),
    { ok: false, eroare: 'imprimanta:renuntat' });
  assert.deepEqual([citite, a.primite.length], [0, 0]);
  // Oprită cât se citesc antetele, înaintea ușii (felia 3.Bu-13): „renunțat”, iar aplicația nu primește nimic.
  const a2 = cu();
  let opritaLaAntet = false;
  class BlobAntet extends Blob {
    override slice(...a: Parameters<Blob['slice']>): Blob { opritaLaAntet = true; return super.slice(...a); }
  }
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[{ ...bun, date: new BlobAntet([cvd(PLASA)]) }]], a2.trimite,
    () => opritaLaAntet), { ok: false, eroare: 'imprimanta:renuntat' });
  assert.equal(a2.primite.length, 0);
  // Oprită cât se citesc plasele, după ușă (felia 3.Bu-13): citirea se încheie fără piese, deci fereastra Imprimanta nu se deschide.
  const b = cu();
  let oprita = false;
  class BlobOprit extends Blob {
    override async arrayBuffer(): Promise<ArrayBuffer> { oprita = true; return super.arrayBuffer(); }
  }
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[bun, { ...bun, date: new BlobOprit([cvd(PLASA)]) }]], b.trimite, () => oprita),
    { ok: true, rezultat: 'deschis' });
  assert.equal(await b.primite[0]?.piese, null);
  // Pornită tot timpul: piesele ajung, ca înainte.
  const c = cu();
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[bun]], c.trimite, () => false), { ok: true, rezultat: 'deschis' });
  assert.equal((await c.primite[0]?.piese)?.length, 1);
});

test('poarta întâi (felia 3.Bu-13): înaintea ușii se citesc doar antetele; plasele întregi, abia după ea; câte o citire pe extensie', async () => {
  const bun = { nume: 'Rotiță', bucati: 1, date: cvd(PLASA) };
  let intregi = 0;
  class BlobNumarat extends Blob {
    override async arrayBuffer(): Promise<ArrayBuffer> { intregi += 1; return super.arrayBuffer(); }
  }
  // Ușa ținută (mașina în mișcare: cererea în bandă): nicio plasă citită întreagă.
  let usa: (() => void) | null = null;
  const citite: { p: Promise<readonly PiesaTrimisa[] | 'stricate' | null> | null } = { p: null };
  const tinuta: TrimiteImprimanta = (citeste) => { usa = () => { citite.p = citeste(); }; return null; };
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[{ ...bun, date: new BlobNumarat([cvd(PLASA)]) }]], tinuta, () => false, 'salut'),
    { ok: true, rezultat: 'deschis' });
  assert.equal(intregi, 0, 'înaintea ușii, doar antetul (slice)');
  assert.ok(usa);
  (usa as () => void)();
  assert.equal((await citite.p)?.length, 1);
  assert.equal(intregi, 1);
  // Antetul greșit se spune extensiei înaintea ușii: un număr de triunghiuri care nu se potrivește cu mărimea.
  const stricat = cvd(PLASA);
  new DataView(stricat.buffer).setUint32(4, 99, true);
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[{ ...bun, date: stricat }]], cu().trimite), { ok: false, eroare: 'imprimanta:date' });
  // Cât se citește o cerere a extensiei, a doua primește „ocupat”.
  let elibereaza!: () => void;
  const tinut = new Promise<void>((r) => { elibereaza = r; });
  class BlobTinut extends Blob {
    override async arrayBuffer(): Promise<ArrayBuffer> { await tinut; return super.arrayBuffer(); }
  }
  const a = cu();
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[{ ...bun, date: new BlobTinut([cvd(PLASA)]) }]], a.trimite, () => false, 'salut'),
    { ok: true, rezultat: 'deschis' });
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[bun]], cu().trimite, () => false, 'salut'), { ok: false, eroare: 'imprimanta:ocupat' });
  // Altă extensie nu e oprită de citirea primei.
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Alta', 'trimite', [[bun]], cu().trimite, () => false, 'alta'), { ok: true, rezultat: 'deschis' });
  elibereaza();
  assert.equal((await a.primite[0]?.piese)?.length, 1);
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[bun]], cu().trimite, () => false, 'salut'), { ok: true, rezultat: 'deschis' });
});

test('permisiunea `imprimanta` e în catalog, după `forme` (trimite piese, nu vede imprimanta)', () => {
  assert.ok(CATALOG_PERMISIUNI.includes('imprimanta'));
  assert.deepEqual(dupaSensibilitate(['stocare', 'imprimanta', 'forme', 'masina']), ['masina', 'forme', 'imprimanta', 'stocare']);
});

test('o plasă cu un număr nefinit (văzut abia la citirea întreagă, după ușă): citirea se încheie fără piese, cu „stricate” (fereastra nu se deschide; felia 3.Bu-14 o spune în bandă)', async () => {
  const rea = cvd(PLASA);
  new DataView(rea.buffer).setFloat64(8 + 8 * 4, Number.NaN, true);
  const a = cu();
  assert.deepEqual(await servesteImprimanta(['imprimanta'], 'Salut', 'trimite', [[{ nume: 'Bună', bucati: 1, date: cvd(PLASA) }, { nume: 'Rea', bucati: 1, date: rea }]], a.trimite),
    { ok: true, rezultat: 'deschis' });
  assert.equal(await a.primite[0]?.piese, 'stricate', 'o plasă stricată nu se sare: nicio piesă, iar omul o află');
});
