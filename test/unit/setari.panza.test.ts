import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ascultaSetariPanza, CHEIE_SETARI_PANZA, citesteSetariPanza, schimbaSetariPanza, SETARI_PANZA_IMPLICITE, setariPanza, textSetariPanza,
} from '../../src/app/setariPanza.ts';
import { ascultaSetariBara, CHEIE_SETARI_BARA, citesteSetariBara, schimbaSetariBara, setariBara, textSetariBara } from '../../src/app/setariBara.ts';
import { ascultaMandrina, CHEIE_MANDRINA, citesteMandrina, schimbaMandrina, setariMandrina, textMandrina } from '../../src/app/setariMandrina.ts';
import { ascultaBanca, burghiuNou, CHEIE_BANCA, citesteBanca, schimbaBanca, setariBanca, textBanca } from '../../src/app/setariBanca.ts';
import { ascultaPragZoomCote, CHEIE_PRAG_ZOOM_COTE, citestePragZoomCote, pragZoomCote, textPragZoomCote, tinePragZoomCote } from '../../src/app/pragZoomCote.ts';

/** Setările pânzei (felia 10.4↑j): previzualizarea vie a transformării e pornită implicit; orice text stricat dă implicitele. */
test('implicit, previzualizarea vie e pornită; citită înapoi exact, cu versiunea în text', () => {
  assert.deepEqual(SETARI_PANZA_IMPLICITE, { previzualizare: true });
  assert.deepEqual(citesteSetariPanza(null), { previzualizare: true });
  const text = textSetariPanza({ previzualizare: false });
  assert.equal((JSON.parse(text) as { v: number }).v, 1);
  assert.deepEqual(citesteSetariPanza(text), { previzualizare: false });
  assert.deepEqual(citesteSetariPanza(textSetariPanza({ previzualizare: true })), { previzualizare: true });
});

test('un text stricat sau un câmp de alt fel: implicitul', () => {
  for (const t of ['nu e JSON', '[1]', 'null', '{"previzualizare":"nu"}', '{"previzualizare":0}', '{}']) {
    assert.deepEqual(citesteSetariPanza(t), { previzualizare: true }, t);
  }
});

/**
 * Celelalte setări ale aplicației ținute în browser, cu mai multe file deschise (felia 3.Za; aceeași reparație ca a cotelor,
 * 10.4↑g-2 și g-3): fiecare depozit ascultă evenimentul „storage” de la prima citire; aceeași valoare scrisă de altă filă nu
 * redesenează și lasă același obiect; o cheie străină nu contează; altă valoare se ia pe loc, cu o redesenare; cheia ștearsă
 * sau stocarea golită dau implicitele, iar golită din nou nu mai redesenează. În probă, fereastra e o imitație care ține
 * ascultătorii și le dă fiecărui eveniment, ca browserul, tuturor.
 *
 * Stă aici, nu într-un fișier al ei (felia 3.Za-3): un fișier de probe nou mută ce fișiere cad în fiecare felie a rapidului
 * (`--test-shard` le împarte după loc), iar două fișiere noi ale feliilor 3.Za și 3.Za-2 duseseră în felia 1 probe de peste un
 * minut, care o treceau de limita de 15 minute pe runnerele lente (02.01.2027).
 */

type Depozit<T> = {
  readonly nume: string;
  readonly cheie: string;
  readonly citeste: () => T;
  /** Scrierea din fila de aici (Setări; pragul, din citirea contului). */
  readonly schimba: (x: T) => void;
  readonly asculta: (f: () => void) => () => void;
  readonly text: (x: T) => string;
  readonly dinText: (t: string | null) => T;
  /** O valoare bună, alta decât cea de acum. */
  readonly alta: (x: T) => T;
};

/** Un depozit, cu tipul lui verificat la scriere, pus în lista comună. */
const depozit = <T,>(d: Depozit<T>): Depozit<unknown> => d as unknown as Depozit<unknown>;

const DEPOZITE: readonly Depozit<unknown>[] = [
  depozit({ nume: 'pânza', cheie: CHEIE_SETARI_PANZA, citeste: setariPanza, schimba: schimbaSetariPanza, asculta: ascultaSetariPanza, text: textSetariPanza, dinText: citesteSetariPanza,
    alta: (s) => ({ ...s, previzualizare: !s.previzualizare }) }),
  depozit({ nume: 'bara', cheie: CHEIE_SETARI_BARA, citeste: setariBara, schimba: schimbaSetariBara, asculta: ascultaSetariBara, text: textSetariBara, dinText: citesteSetariBara,
    alta: (s) => ({ ...s, tarie: s.tarie === 'puternica' ? 'discreta' as const : 'puternica' as const, categorii: { ...s.categorii, aliniere: 'rosu' as const } }) }),
  depozit({ nume: 'mandrina', cheie: CHEIE_MANDRINA, citeste: setariMandrina, schimba: schimbaMandrina, asculta: ascultaMandrina, text: textMandrina, dinText: citesteMandrina,
    alta: (s) => ({ ...s, motor: s.motor === 100 ? 120 : 100 }) }),
  depozit({ nume: 'banca', cheie: CHEIE_BANCA, citeste: setariBanca, schimba: schimbaBanca, asculta: ascultaBanca, text: textBanca, dinText: citesteBanca,
    alta: (b) => ({ ...b, pornita: true, burghie: [...b.burghie, burghiuNou(b)] }) }),
  depozit({ nume: 'pragul de zoom al cotelor', cheie: CHEIE_PRAG_ZOOM_COTE, citeste: pragZoomCote, schimba: tinePragZoomCote, asculta: ascultaPragZoomCote, text: textPragZoomCote,
    dinText: citestePragZoomCote, alta: (p) => (p === 12 ? 15 : 12) }),
];

test('altă filă (felia 3.Za): fiecare depozit ia schimbarea pe loc, doar a cheii lui, fără redesenări de prisos; ștearsă sau golită, implicitele', () => {
  const ascultatori: ((e: StorageEvent) => void)[] = [];
  const emite = (key: string | null, newValue: string | null): void => {
    const e = { key, newValue } as unknown as StorageEvent;
    for (const f of [...ascultatori]) f(e);
  };
  const g = globalThis as { window?: unknown };
  const fereastra = g.window;
  g.window = { addEventListener: (tip: string, f: (e: StorageEvent) => void) => { if (tip === 'storage') ascultatori.push(f); } };
  try {
    for (const d of DEPOZITE) {
      const inainte = ascultatori.length;
      d.citeste();
      assert.equal(ascultatori.length, inainte + 1, `${d.nume}: prima citire pune ascultătorul celorlalte file`);
      // O scriere de aici, după prima citire: tot un singur ascultător.
      d.schimba(d.citeste());
      assert.equal(ascultatori.length, inainte + 1, `${d.nume}: o singură dată`);
      // Valoarea ținută acum (o scriere o înlocuiește cu una citită din text, deci alt obiect).
      const acum = d.citeste();
      let redesenari = 0;
      const opreste = d.asculta(() => { redesenari += 1; });
      try {
        // Aceeași valoare (cealaltă filă a scris exact ce ține și fila de aici): nicio redesenare, același obiect.
        emite(d.cheie, d.text(acum));
        assert.equal(redesenari, 0, `${d.nume}: aceeași valoare`);
        assert.equal(d.citeste(), acum, `${d.nume}: același obiect`);
        // O cheie străină (altă setare, proiectul): nimic.
        emite('cncvs2.altceva', d.text(d.alta(acum)));
        assert.equal(redesenari, 0, `${d.nume}: cheia străină`);
        assert.equal(d.citeste(), acum, `${d.nume}: neatins de cheia străină`);
        // Altă valoare: luată pe loc, cu o redesenare, citită cu aceleași reguli ca la pornire.
        const alta = d.alta(acum);
        emite(d.cheie, d.text(alta));
        assert.equal(redesenari, 1, `${d.nume}: altă valoare`);
        assert.equal(d.text(d.citeste()), d.text(d.dinText(d.text(alta))), `${d.nume}: valoarea celeilalte file`);
        // Cheia ștearsă în cealaltă filă: implicitele.
        emite(d.cheie, null);
        assert.equal(redesenari, 2, `${d.nume}: cheia ștearsă`);
        assert.equal(d.text(d.citeste()), d.text(d.dinText(null)), `${d.nume}: implicitele, după ștergere`);
        // Din nou altă valoare, apoi stocarea golită (localStorage.clear(): key null): implicitele, cu o redesenare.
        emite(d.cheie, d.text(alta));
        assert.equal(redesenari, 3, `${d.nume}: altă valoare, din nou`);
        emite(null, null);
        assert.equal(redesenari, 4, `${d.nume}: stocarea golită`);
        assert.equal(d.text(d.citeste()), d.text(d.dinText(null)), `${d.nume}: implicitele, după golire`);
        // Și golită din nou, cu implicitele deja aici: nimic.
        emite(null, null);
        assert.equal(redesenari, 4, `${d.nume}: golită din nou`);
      } finally {
        opreste();
      }
    }
  } finally {
    if (fereastra === undefined) delete g.window;
    else g.window = fereastra;
  }
});
