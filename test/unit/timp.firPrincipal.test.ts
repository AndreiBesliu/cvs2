/**
 * Timpul de lângă traseu, pe firul principal (felia 18.1↑h-18, recenzia lui 18.1↑h-11…h-16): `timpTraseu` împachetează
 * programul traseului și îl trimite workerului CAM. Programul rămâne al aplicației după apel: desenul traseului, clicul pe el
 * și animația îl citesc mai departe. Deci împachetarea de pe firul principal nu transferă tablourile blocurilor de tăieri ale
 * programului (le-ar detașa: lungimea 0, deci blocuri goale, iar tăierile reliefului ar dispărea fără nicio eroare), iar un al
 * doilea calcul al timpului pe același program merge (un tablou detașat dă `DataCloneError`).
 *
 * Programul: relieful plăcii 19 (finisarea și degroșarea, cu blocurile scrise de relief), trecut prin granița workerului ca
 * traseul (împachetat, transferat, despachetat: tablourile lui sunt ale firului principal).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { desfa } from '../../src/ir/blocuri.ts';
import type { Program } from '../../src/ir/ir.ts';
import { programFoii } from '../../src/jobs/calculCam.ts';
import { despacheteaza, impacheteaza, transferabileProgram } from '../../src/jobs/impachetare.ts';
import { secundePeMiscare, timpProgram } from '../../src/jobs/rezumat.ts';
import { cronologie } from '../../src/sim/animatie.ts';
import { elementPeTraseu } from '../../src/app/traseuAlegere.ts';
import { siruriInBuget } from '../../src/app/traseuDesen.ts';
import { timpTraseu } from '../../src/ui/actiuniExportCalcul.ts';
import './limbi.ts';
import { documentPlaca19 } from '../placi/placa-19/genereaza.ts';

const SETARI = '$110=3000\n$111=3000\n$112=800\n$120=200\n$121=200\n$122=100';

const { doc, resurse } = await documentPlaca19();
const r = programFoii(doc, undefined, 0, false, resurse);
assert.ok(r.ok, r.ok ? '' : r.motiv);
const f = doc.foi[0]!, foaie = { latime: f.stoc.latime, inaltime: f.stoc.inaltime, grosime: f.stoc.grosime };

/**
 * Programul traseului, cum îl primește firul principal: prin granița workerului, ca `programTraseu`. Workerul împachetează o
 * copie a lui (programul lui), ca transferul să nu atingă programul probei.
 */
function prinGranita(p: Program): Program {
  const ib = impacheteaza(structuredClone(p));
  return despacheteaza(structuredClone(ib, { transfer: transferabileProgram(ib) }));
}

/** Puncte de tăiere ale reliefului (din programul desfăcut, deci luate o dată, înainte): unde se dă clic pe traseu. */
const TINTE = ((): (readonly [number, number])[] => {
  const t = desfa(r.program).miscari.flatMap((m) => (m.tip === 'taiere' && m.la.X !== undefined && m.la.Y !== undefined ? [[m.la.X, m.la.Y] as const] : []));
  const pas = Math.max(1, Math.floor(t.length / 40));
  return t.filter((_, k) => k % pas === 0);
})();

/** Ce citește aplicația din programul traseului: blocurile, șirurile desenului, elementele sub cursor, timpii și animația. */
function citiri(p: Program): unknown {
  const blocuri = p.miscari.flatMap((m) => (m.tip === 'taieri' ? [[m.puncte.length, m.avansuri.length]] : []));
  const sec = secundePeMiscare(p, foaie, SETARI);
  const sub = TINTE.map(([x, y]) => elementPeTraseu(p.miscari, x + 0.3, y, 0.5));
  return {
    blocuri,
    siruri: siruriInBuget(p.miscari, 0.01, 500),
    sub,
    sec,
    cronologie: sec ? cronologie(p, sec) : null,
  };
}

/** Timpul fără programul purtat (acela e chiar programul dat). */
const faraProgram = (t: Awaited<ReturnType<typeof timpTraseu>>): unknown => (t.ok && t.traseu ? { ...t, traseu: { ...t.traseu, program: null } } : t);

test('proba are ce proba: programul traseului are blocuri de tăieri, cu mii de tăieri, iar elementele sub cursor se găsesc', () => {
  const p = prinGranita(r.program);
  const blocuri = p.miscari.filter((m) => m.tip === 'taieri');
  assert.ok(blocuri.length > 10, `${blocuri.length} blocuri`);
  assert.ok(blocuri.reduce((s, m) => s + (m.tip === 'taieri' ? m.avansuri.length : 0), 0) > 1000);
  const c = citiri(p) as { sub: (string | null)[] };
  assert.ok(c.sub.some((e) => e !== null), 'clicul pe traseu găsește un element');
});

test('după timpul de lângă traseu, programul e întreg: blocurile, desenul, clicul și animația, aceleași', async () => {
  const p = prinGranita(r.program);
  const inainte = citiri(p);
  const t1 = await timpTraseu(p, foaie, SETARI);
  assert.ok(t1.ok);
  for (const m of p.miscari) {
    if (m.tip === 'taieri') assert.ok(m.puncte.byteLength > 0 && m.avansuri.byteLength > 0, 'tablourile blocului rămân ale programului');
  }
  assert.deepStrictEqual(citiri(p), inainte);
  // Timpul e chiar cel al programului desfăcut, calculat direct; programul purtat e cel dat (animația pornește din el).
  assert.deepStrictEqual(faraProgram(t1), faraProgram(timpProgram(desfa(p), foaie, SETARI) as Awaited<ReturnType<typeof timpTraseu>>));
  if (t1.ok) assert.equal(t1.traseu?.program, p);
});

test('al doilea calcul al timpului pe același program (un `$$` nou, un calcul anulat) merge și dă același timp', async () => {
  const p = prinGranita(r.program);
  const t1 = await timpTraseu(p, foaie, SETARI);
  const t2 = await timpTraseu(p, foaie, SETARI);
  assert.deepStrictEqual(faraProgram(t2), faraProgram(t1));
  const t3 = await timpTraseu(p, foaie, undefined);
  assert.deepStrictEqual(faraProgram(t3), faraProgram(timpProgram(desfa(p), foaie, undefined) as Awaited<ReturnType<typeof timpTraseu>>));
});
