/**
 * Felia 28.9↑g-3 (constatarea R5): marginea dopului decupat se judecă și în fereastră, iar la „decupat” fereastra propune una care
 * trece cu frezele propuse. Lucrarea nu se schimbă: `dopDrept.ts` ia aceeași trecere (0,5) din model. Proba, pe corpusul dopurilor
 * decupate (`incrustatieDreapta.cazuri.ts`, `incrustatieDreapta.trepte.cazuri.ts`):
 * - cu marginea scrisă (5 sau 8, ca până acum), programul locașului și al dopului, octet cu octet ca pe `92672917d` (amprentele de
 *   mai jos, scrise de pe baza feliei); la incrustațiile în trepte, locașul diferă de `92672917d` doar prin comentariul
 *   deschiderii de sub umăr, „deschiderea de sub umăr, incrustație cu pereți drepți…” (felia 3.Bt-10, ADR 0153: ca secțiunea să
 *   rămână recunoscută de oracol când linia postului taie eticheta), cu aceleași mutări (amprenta fără comentarii, `mutari`,
 *   scrisă pe `92672917d`, la fel pentru toate cazurile);
 * - cu marginea propusă de fereastră pornind de la una prea mică (0,5, refuzată de lucrare), exportul trece; locașul, aceiași
 *   octeți; dopul, aceleași linii, doar mutate cu Δ = marginea propusă − cea scrisă pe X și pe Y (I și J, Z, avansurile neschimbate),
 *   iar semifabricatul din antet, mai lat și mai înalt cu 2·Δ. Deci diferența vine doar din margine.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { incarca } from '../../src/model/incarcare.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { margineDopPropusa } from '../../src/ui/exportRand.ts';
import { CAZURI_DREAPTA, type FrezaPlataCaz } from '../oracles/incrustatieDreapta.cazuri.ts';
import { CAZURI_TREPTE } from '../oracles/incrustatieDreapta.trepte.cazuri.ts';
import { documentDrept, documentTrepte } from './ajutor-incrustatie.ts';

/**
 * Primii 16 hexa ai SHA-256 ai programului locașului și ai dopului, cu marginea scrisă a fiecărui caz (pe `92672917d`; locașul
 * celor în trepte, cu eticheta deschiderii din 3.Bt-10), și ai mutărilor locașului (liniile fără comentarii), pe `92672917d`.
 */
const AMPRENTE: Readonly<Record<string, { readonly locas: string; readonly dop: string; readonly mutari: string }>> = {
  decupat: { locas: 'ee480e52c505ec39', dop: 'edcb1d69c98fb1f7', mutari: 'b580ab7e3cfc95d5' },
  'decupat-rest': { locas: 'e04945ccdd02e013', dop: '9918b0272decc085', mutari: '4567b1cde545f4cb' },
  'dreptunghi-decupat': { locas: '8cc185ed1af710cd', dop: '5036686a1d2da136', mutari: '27e8afbf824369b2' },
  'L-decupat-rest': { locas: '9168339c1346185e', dop: '1759237fdd7300e1', mutari: '02c1daf071164536' },
  'gaura-exterior': { locas: 'efddfdf9b9ad79a7', dop: 'eb1aa0811e0e617b', mutari: '927d37947c233b59' },
};

type Caz = { readonly id: string; readonly margine: number; readonly locas: readonly FrezaPlataCaz[]; readonly trepte: false | 'interior' | 'exterior'; readonly doc: (m: number) => unknown };
const CAZURI: readonly Caz[] = [
  ...CAZURI_DREAPTA.filter((c) => c.dop === 'decupat').map((c) => ({ id: c.id, margine: c.margine, locas: c.locas, trepte: false as const, doc: (m: number) => documentDrept({ ...c, margine: m }) })),
  ...CAZURI_TREPTE.filter((c) => c.dop === 'decupat').map((c) => ({ id: c.id, margine: c.margine, locas: c.locas, trepte: c.spre, doc: (m: number) => documentTrepte({ ...c, margine: m }) })),
];

const sha = (b: Uint8Array | string): string => createHash('sha256').update(b).digest('hex').slice(0, 16);
/** Mutările programului: liniile fără comentarii. */
const mutari = (text: string): string => sha(text.split('\n').filter((l) => !l.startsWith('(')).join('\n'));

async function exporta(d: unknown) {
  const r = incarca(d);
  if (!r.ok) assert.fail(r.motiv);
  return calculeazaExport(r.doc, { origine: 'stanga-jos', z0: 'sus' });
}

/** Marginea pe care o propune fereastra la „decupat”, pornind de la una prea mică, cu frezele cazului (ale locașului, prima întâi). */
function propusa(c: Caz, deLa: string): string | null {
  const [prima, ...rest] = c.locas;
  return margineDopPropusa({
    tip: 'buzunar', incrustatieDreapta: true, dopInc: 'decupat', treaptaInc: c.trepte === false ? 'fara' : c.trepte, margineInc: deLa,
    frezaDop: false, diametruSculaDop: '', restDop: [], diametruScula: String(prima!.diametru),
    rest: rest.map((r) => ({ numar: String(r.numar), diametru: String(r.diametru), pas: String(r.pasLateral) })),
  });
}

/** Dopul cu marginea nouă e dopul vechi mutat cu Δ pe X și Y, cu semifabricatul din antet mai mare cu 2·Δ; altfel, aceleași linii. */
function doarMutat(vechi: string, nou: string, delta: number, unde: string): void {
  const a = vechi.split('\n'), b = nou.split('\n');
  assert.equal(b.length, a.length, `${unde}: același număr de linii`);
  const miimi = Math.round(delta * 1000);
  for (let i = 0; i < a.length; i++) {
    const x = a[i]!, y = b[i]!;
    const foaie = /^(\(.*foaia )([\d.]+) x ([\d.]+)( x .*)$/.exec(x);
    if (foaie) {
      const lat = (Number(foaie[2]) + 2 * delta).toFixed(3), inalt = (Number(foaie[3]) + 2 * delta).toFixed(3);
      assert.equal(y, `${foaie[1]!}${lat} x ${inalt}${foaie[4]!}`, `${unde}, linia ${String(i + 1)}: semifabricatul, mai mare cu 2·Δ`);
      continue;
    }
    if (x.startsWith('(')) { assert.equal(y, x, `${unde}, linia ${String(i + 1)}: comentariul`); continue; }
    const ca = x.split(' '), cb = y.split(' ');
    assert.equal(cb.length, ca.length, `${unde}, linia ${String(i + 1)}: ${x} / ${y}`);
    for (let k = 0; k < ca.length; k++) {
      const p = ca[k]!, q = cb[k]!;
      if (/^[XY]-?[\d.]+$/.test(p)) {
        assert.equal(q[0], p[0], `${unde}, linia ${String(i + 1)}: ${x} / ${y}`);
        assert.equal(Math.round(Number(q.slice(1)) * 1000) - Math.round(Number(p.slice(1)) * 1000), miimi, `${unde}, linia ${String(i + 1)}: ${x} / ${y}, mutat cu Δ = ${String(delta)}`);
      } else {
        assert.equal(q, p, `${unde}, linia ${String(i + 1)}: ${x} / ${y}`);
      }
    }
  }
}

for (const c of CAZURI) {
  test(`dopul decupat ${c.id}: cu marginea scrisă (${String(c.margine)}), octet cu octet ca înainte; cu cea propusă, doar mutat cu ea`, async () => {
    const scris = await exporta(c.doc(c.margine));
    if (!scris.ok) assert.fail(`${c.id}: ${scris.motiv}`);
    assert.equal(scris.dopuri.length, 1, `${c.id}: un singur dop`);
    assert.deepEqual(
      { locas: sha(scris.program.octeti), dop: sha(scris.dopuri[0]!.program.octeti), mutari: mutari(textProgram(scris.program)) }, AMPRENTE[c.id],
      `${c.id}: amprentele de pe 92672917d (locașul în trepte, cu eticheta deschiderii din 3.Bt-10)`,
    );
    // Marginea scrisă trece: fereastra n-o schimbă.
    assert.equal(propusa(c, String(c.margine)), null, `${c.id}: marginea scrisă trece`);
    // 0,5 e prea mică: lucrarea o refuză, fereastra propune una care trece.
    const mica = await exporta(c.doc(0.5));
    assert.ok(!mica.ok && /marginea dopului decupat/.test(mica.motiv), `${c.id}: 0,5 refuzată (${mica.ok ? 'trece' : mica.motiv})`);
    const p = propusa(c, '0,5');
    assert.notEqual(p, null, `${c.id}: o margine propusă`);
    const m = Number(p);
    const nou = await exporta(c.doc(m));
    if (!nou.ok) assert.fail(`${c.id}, marginea propusă ${String(m)}: ${nou.motiv}`);
    assert.equal(sha(nou.program.octeti), AMPRENTE[c.id]!.locas, `${c.id}: locașul, aceiași octeți cu marginea propusă`);
    doarMutat(textProgram(scris.dopuri[0]!.program), textProgram(nou.dopuri[0]!.program), m - c.margine, `${c.id}, marginea ${String(m)} față de ${String(c.margine)}`);
  });
}
