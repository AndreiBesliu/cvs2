/**
 * Proba pe proprietate a CSV-ului frezelor (felia 28.9↑f-5, după a treia rundă de recenzie în care un rând rupt găsea o cale
 * să intre deplasat): un rând cu avansul și plonjarea scrise cu virgulă zecimală ori se sare, cu un motiv numărat
 * (`celuleMulte` sau `vitezeMii`), ori intră cu valorile exacte, niciodată cu o valoare mutată pe coloana vecină. Rândurile se
 * fac din toate combinațiile: separatorul (virgulă sau `;`), antetul cu sau fără separator la capăt, rândul cu sau fără el
 * (fiecare independent de celălalt, ca după ce omul adaugă o virgulă doar la antet), coloanele în altă ordine, plonjarea
 * scrisă, goală sau lipsă din antet, nota lipsă, goală sau plină. Apoi aceleași rânduri, după fiecare sfat din mesajele
 * importului: numerele cu punct, numerele între ghilimele.
 *
 * Rândurile au o celulă pentru fiecare coloană a antetului (goală sau plină), cum le scrie orice program. Un rând scris de mână
 * căruia îi lipsește o celulă și care are și un număr rupt are exact celulele unui rând bun: nimic din fișier nu le deosebește
 * (limita, în ADR 0291), iar niciun mesaj nu cere să scoți o celulă.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citesteFisierFreze } from '../../src/io/frezeFisier.ts';

const enc = (s: string): Uint8Array => new TextEncoder().encode(s);

type Valoare = { readonly text: string; readonly v: number };
/** Avansul, scris cu virgulă zecimală (și unul întreg, care trebuie să intre mereu). */
const AVANSURI: readonly Valoare[] = [
  { text: '98,4250', v: 98.425 }, { text: '98,425', v: 98.425 }, { text: '1,5', v: 1.5 }, { text: '1000', v: 1000 },
];
/** Plonjarea: scrisă cu virgulă, scrisă întreagă, goală (implicita 300) sau fără coloană (tot 300). */
type Plonjare = { readonly fel: 'scrisa'; readonly val: Valoare } | { readonly fel: 'goala' } | { readonly fel: 'lipsa' };
const PLONJARI: readonly Plonjare[] = [
  { fel: 'scrisa', val: { text: '250,5', v: 250.5 } }, { fel: 'scrisa', val: { text: '300', v: 300 } }, { fel: 'goala' }, { fel: 'lipsa' },
];
type Nota = 'lipsa' | 'goala' | 'plina';
const NOTE: readonly Nota[] = ['lipsa', 'goala', 'plina'];
/** Cum scrie omul numerele: ca în rândul rupt, apoi după fiecare sfat din mesaj. */
type Forma = 'brut' | 'punct' | 'ghilimele';
const FORME: readonly Forma[] = ['brut', 'punct', 'ghilimele'];

/** Ordinile coloanelor: toate rotirile listei și ale listei întoarse. */
function ordini<T>(l: readonly T[]): T[][] {
  const r: T[][] = [];
  for (const baza of [l, [...l].reverse()]) for (let k = 0; k < baza.length; k++) r.push([...baza.slice(k), ...baza.slice(0, k)]);
  return r;
}

/** Trei zecimale fără zero la capăt („98,425”): arată a mii, deci se sare cu motivul vitezelor, oricum ar fi scris. */
const treiZecimale = (t: string): boolean => /^\d{1,3},\d{3}$/u.test(t);

test('CSV-ul frezelor, pe proprietate: un rând cu virgule zecimale se sare cu motiv sau intră exact, niciodată deplasat', () => {
  let cazuri = 0, intrate = 0, sarite = 0;
  for (const sep of [',', ';'] as const) {
    for (const avans of AVANSURI) for (const plonjare of PLONJARI) for (const nota of NOTE) {
      const coloane: { readonly nume: string; readonly celula: string | Valoare }[] = [
        { nume: 'nume', celula: 'A' }, { nume: 'fel', celula: 'plata' }, { nume: 'diametru', celula: '6' },
        { nume: 'avans', celula: avans },
        ...(plonjare.fel === 'lipsa' ? [] : [{ nume: 'plonjare', celula: plonjare.fel === 'scrisa' ? plonjare.val : '' }]),
        ...(nota === 'lipsa' ? [] : [{ nume: 'nota', celula: nota === 'plina' ? 'ok' : '' }]),
      ];
      for (const ordine of ordini(coloane)) for (const capatAntet of [false, true]) for (const capatRand of [false, true]) {
        for (const forma of FORME) {
          const scrie = (c: string | Valoare): string => {
            if (typeof c === 'string') return c;
            if (forma === 'punct') return c.text.replace(',', '.');
            if (forma === 'ghilimele' && c.text.includes(',')) return `"${c.text}"`;
            return c.text;
          };
          const antet = ordine.map((c) => c.nume).join(sep) + (capatAntet ? sep : '');
          const rand = ordine.map((c) => scrie(c.celula)).join(sep) + (capatRand ? sep : '');
          const text = `${antet}\n${rand}\n`;
          const r = citesteFisierFreze(enc(text));
          cazuri++;
          assert.ok(r.ok, text);
          if (!r.ok) return;
          const asteptat = { avans: avans.v, plonjare: plonjare.fel === 'scrisa' ? plonjare.val.v : 300, nota: nota === 'plina' ? 'ok' : undefined };
          if (r.freze.length === 1) {
            intrate++;
            const f = r.freze[0]!;
            assert.deepEqual({ nume: f.nume, diametru: f.diametru, avans: f.avans, plonjare: f.plonjare, nota: f.nota },
              { nume: 'A', diametru: 6, ...asteptat }, `deplasat: ${JSON.stringify(text)}`);
          } else {
            sarite++;
            assert.equal(r.freze.length, 0, text);
            assert.equal(r.sarite, 1, text);
            assert.equal(r.celuleMulte + r.vitezeMii, 1, `sărit fără motiv numărat: ${JSON.stringify(text)}`);
          }
          // Nu trece doar sărind tot: rândurile fără nicio virgulă ruptă și fără trei zecimale trebuie să intre. Cu virgula ca
          // separator, separatorul de la capătul rândului sare rândul (nu se poate deosebi de o valoare goală după un număr
          // rupt), oricum ar fi antetul.
          const rupt = sep === ',' && forma === 'brut' && ordine.some((c) => typeof c.celula !== 'string' && c.celula.text.includes(','));
          const mii = ordine.some((c) => typeof c.celula !== 'string' && treiZecimale(c.celula.text));
          const trebuie = !rupt && !mii && !(sep === ',' && capatRand);
          if (trebuie) assert.equal(r.freze.length, 1, `rând bun sărit: ${JSON.stringify(text)}`);
        }
      }
    }
  }
  // Proba a văzut și rânduri intrate, și sărite, în număr mare.
  assert.ok(cazuri > 10_000, String(cazuri));
  assert.ok(intrate > 3_000 && sarite > 3_000, `${intrate} / ${sarite}`);
});

test('un număr cu virgulă între ghilimele, într-un CSV cu virgule, se citește cu virgula zecimală (28.9↑f-5)', () => {
  // Fără ghilimele, virgula ar fi despărțit celula: o virgulă în celulă vine doar din ghilimele.
  const r = citesteFisierFreze(enc('nume,fel,diametru,avans,plonjare\nA,plata,"6,35","98,4250",300\nB,plata,6,"98,425",300\n'));
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepEqual(r.freze.map((f) => [f.nume, f.diametru, f.avans, f.plonjare]), [['A', 6.35, 98.425, 300]]);
  // „98,425” între ghilimele arată tot a mii: se sare, cu motivul vitezelor.
  assert.equal(r.vitezeMii, 1);
});
