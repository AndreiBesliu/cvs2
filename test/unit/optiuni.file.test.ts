import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ascultaOptiuniLegare, CHEIE_OPTIUNI_LEGARE, citesteOptiuniLegare, optiuniLegare, schimbaOptiuniLegare, textOptiuniLegare,
} from '../../src/app/optiuniLegare.ts';
import { ascultaOptiuniTaiere, CHEI_OPTIUNI_TAIERE, optiuniTaiere, schimbaOptiuniTaiere } from '../../src/app/optiuniTaiere.ts';

/**
 * Opțiunile tăierii și ale legării, cu mai multe file deschise (felia 3.Za-2; aceeași reparație ca a celorlalte setări, 3.Za):
 * fiecare depozit ascultă evenimentul „storage” de la prima citire. Legarea ține un singur text: aceeași valoare nu redesenează,
 * o cheie străină nu contează, altă valoare se ia pe loc, cheia ștearsă sau stocarea golită dau implicitele. Tăierea ține câte o
 * cheie pe opțiune (îmbinarea, un text cu modelul, pasul, înălțimea și raza): la o cheie a ei, totul se citește din nou din
 * browser, iar o scriere de aici după o schimbare din cealaltă filă nu mai pune pasul vechi peste cel nou. În probă, fereastra și
 * `localStorage` sunt imitații: fereastra ține ascultătorii și le dă fiecărui eveniment, ca browserul, tuturor.
 */

type Eveniment = (e: StorageEvent) => void;

/** Fereastra și stocarea imitate, puse pe `globalThis` cât rulează `f`, apoi luate înapoi. */
function cuFereastra(f: (ascultatori: Eveniment[], stocare: Map<string, string>, emite: (key: string | null, newValue: string | null) => void) => void): void {
  const ascultatori: Eveniment[] = [];
  const stocare = new Map<string, string>();
  const emite = (key: string | null, newValue: string | null): void => {
    const e = { key, newValue } as unknown as StorageEvent;
    for (const a of [...ascultatori]) a(e);
  };
  const g = globalThis as { window?: unknown; localStorage?: unknown };
  const fereastra = g.window, ls = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  g.window = { addEventListener: (tip: string, a: Eveniment) => { if (tip === 'storage') ascultatori.push(a); } };
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => stocare.get(k) ?? null,
      setItem: (k: string, v: string) => { stocare.set(k, v); },
      removeItem: (k: string) => { stocare.delete(k); },
      clear: () => { stocare.clear(); },
    },
  });
  try {
    f(ascultatori, stocare, emite);
  } finally {
    if (fereastra === undefined) delete g.window;
    else g.window = fereastra;
    if (ls) Object.defineProperty(globalThis, 'localStorage', ls);
    else delete g.localStorage;
  }
}

test('legarea, altă filă (felia 3.Za-2): schimbarea luată pe loc, doar a cheii ei, fără redesenări de prisos; ștearsă sau golită, implicitele', () => {
  cuFereastra((ascultatori, stocare, emite) => {
    optiuniLegare();
    assert.equal(ascultatori.length, 1, 'prima citire pune ascultătorul celorlalte file');
    schimbaOptiuniLegare({});
    assert.equal(ascultatori.length, 1, 'o singură dată');
    const acum = optiuniLegare();
    let redesenari = 0;
    const opreste = ascultaOptiuniLegare(() => { redesenari += 1; });
    try {
      // Aceeași valoare: nicio redesenare, același obiect.
      emite(CHEIE_OPTIUNI_LEGARE, textOptiuniLegare(acum));
      assert.equal(redesenari, 0, 'aceeași valoare');
      assert.equal(optiuniLegare(), acum, 'același obiect');
      // O cheie străină: nimic.
      const alta = { ...acum, gol: 'lipire' as const, toleranta: 0.5 };
      emite('cncvs2.altceva', textOptiuniLegare(alta));
      assert.equal(redesenari, 0, 'cheia străină');
      // Altă valoare: luată pe loc, cu o redesenare.
      stocare.set(CHEIE_OPTIUNI_LEGARE, textOptiuniLegare(alta));
      emite(CHEIE_OPTIUNI_LEGARE, textOptiuniLegare(alta));
      assert.equal(redesenari, 1, 'altă valoare');
      assert.deepEqual(optiuniLegare(), citesteOptiuniLegare(textOptiuniLegare(alta)), 'valoarea celeilalte file');
      // Fila de aici schimbă altă opțiune: în browser rămâne și golul, și lipirea celeilalte file.
      schimbaOptiuniLegare({ capete: 'mijloc' });
      assert.deepEqual(JSON.parse(stocare.get(CHEIE_OPTIUNI_LEGARE) ?? 'null'), { ...citesteOptiuniLegare(textOptiuniLegare(alta)), capete: 'mijloc' },
        'scrierea de aici nu întoarce schimbarea celeilalte file');
      assert.equal(redesenari, 2, 'scrierea de aici redesenează o dată');
      // Cheia ștearsă în cealaltă filă: implicitele.
      stocare.delete(CHEIE_OPTIUNI_LEGARE);
      emite(CHEIE_OPTIUNI_LEGARE, null);
      assert.equal(redesenari, 3, 'cheia ștearsă');
      assert.deepEqual(optiuniLegare(), citesteOptiuniLegare(null), 'implicitele, după ștergere');
      // Din nou altă valoare, apoi stocarea golită: implicitele; golită din nou, nimic.
      emite(CHEIE_OPTIUNI_LEGARE, textOptiuniLegare(alta));
      assert.equal(redesenari, 4, 'altă valoare, din nou');
      emite(null, null);
      assert.equal(redesenari, 5, 'stocarea golită');
      assert.deepEqual(optiuniLegare(), citesteOptiuniLegare(null), 'implicitele, după golire');
      emite(null, null);
      assert.equal(redesenari, 5, 'golită din nou');
    } finally {
      opreste();
    }
  });
});

test('tăierea, altă filă (felia 3.Za-2): orice cheie a ei se ia pe loc, citită din browser; o scriere de aici nu mai pune pasul vechi peste cel nou', () => {
  cuFereastra((ascultatori, stocare, emite) => {
    const implicite = optiuniTaiere();
    assert.equal(ascultatori.length, 1, 'prima citire pune ascultătorul celorlalte file');
    schimbaOptiuniTaiere({});
    assert.equal(ascultatori.length, 1, 'o singură dată');
    const acum = optiuniTaiere();
    let redesenari = 0;
    const opreste = ascultaOptiuniTaiere(() => { redesenari += 1; });
    try {
      // Cealaltă filă scrie exact ce ține și fila de aici: nicio redesenare, același obiect.
      stocare.set(CHEI_OPTIUNI_TAIERE.inchide, '1');
      emite(CHEI_OPTIUNI_TAIERE.inchide, '1');
      assert.equal(redesenari, 0, 'aceeași valoare');
      assert.equal(optiuniTaiere(), acum, 'același obiect');
      // O cheie străină (chiar dacă stocarea s-a schimbat între timp, ca la altă setare): nimic.
      stocare.set(CHEI_OPTIUNI_TAIERE.numere, '1');
      emite('cncvs2.altceva', 'x');
      assert.equal(redesenari, 0, 'cheia străină');
      assert.equal(optiuniTaiere().numere, false, 'neatins de cheia străină');
      stocare.delete(CHEI_OPTIUNI_TAIERE.numere);
      // „Închide bucățile” scoasă în cealaltă filă: luată pe loc, cu o redesenare.
      stocare.set(CHEI_OPTIUNI_TAIERE.inchide, '0');
      emite(CHEI_OPTIUNI_TAIERE.inchide, '0');
      assert.equal(redesenari, 1, '„Închide bucățile”');
      assert.equal(optiuniTaiere().inchide, false, '„Închide bucățile”, a celeilalte file');
      // Pasul îmbinării schimbat în cealaltă filă (textul îmbinării ține și modelul, înălțimea, raza).
      const imbinare = JSON.stringify({ imbinare: 'dreapta', pas: 55, inaltime: 20, raza: 3 });
      stocare.set(CHEI_OPTIUNI_TAIERE.imbinare, imbinare);
      emite(CHEI_OPTIUNI_TAIERE.imbinare, imbinare);
      assert.equal(redesenari, 2, 'pasul îmbinării');
      assert.equal(optiuniTaiere().pas, 55, 'pasul celeilalte file');
      // Fila de aici alege un model: în browser rămâne pasul celeilalte file, iar „Închide bucățile” nu se atinge.
      schimbaOptiuniTaiere({ imbinare: 'val' });
      assert.deepEqual(JSON.parse(stocare.get(CHEI_OPTIUNI_TAIERE.imbinare) ?? 'null'), { imbinare: 'val', pas: 55, inaltime: 20, raza: 3 },
        'scrierea de aici nu întoarce pasul celeilalte file');
      assert.equal(stocare.get(CHEI_OPTIUNI_TAIERE.inchide), '0', '„Închide bucățile” rămâne a celeilalte file');
      assert.equal(redesenari, 3, 'scrierea de aici redesenează o dată');
      // O cheie ștearsă în cealaltă filă: implicitul ei.
      stocare.delete(CHEI_OPTIUNI_TAIERE.inchide);
      emite(CHEI_OPTIUNI_TAIERE.inchide, null);
      assert.equal(redesenari, 4, 'cheia ștearsă');
      assert.equal(optiuniTaiere().inchide, true, 'implicitul, după ștergere');
      // Stocarea golită: implicitele, cu o redesenare; golită din nou, nimic.
      stocare.clear();
      emite(null, null);
      assert.equal(redesenari, 5, 'stocarea golită');
      assert.deepEqual(optiuniTaiere(), implicite, 'implicitele, după golire');
      emite(null, null);
      assert.equal(redesenari, 5, 'golită din nou');
    } finally {
      opreste();
    }
  });
});
