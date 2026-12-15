/**
 * Scriitorul de octeți al postului (ADR 0324, felia 18.1↑h-14): aceiași octeți ca textul de dinainte (`linii.join('\n') + '\n'`,
 * codat UTF-8), oricum ar cădea granițele dintre bucăți; lungimea unei linii în octeți; textul la cerere și primele linii. Apoi
 * postul: o linie cu diacritice se păstrează și se notează, exportul o refuză; plafonul liniei se socotește în octeți.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Program } from '../../src/ir/ir.ts';
import { CONTRACTE } from '../../src/post/contracte/index.ts';
import { exporta } from '../../src/post/export.ts';
import { primeleLinii, ScriitorProgram, textProgram } from '../../src/post/octeti.ts';
import { posteaza } from '../../src/post/post.ts';

const cod = new TextEncoder();

/** Liniile din sămânță: ASCII de 0–90 de caractere, câteva cu diacritice. */
function linii(samanta: number, n: number, cuDiacritice: boolean): string[] {
  let s = samanta >>> 0;
  const r = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
  const rez: string[] = [];
  for (let i = 0; i < n; i++) {
    const lung = Math.floor(r() * 91);
    let l = '';
    for (let k = 0; k < lung; k++) l += String.fromCharCode(32 + Math.floor(r() * 95));
    if (cuDiacritice && r() < 0.1) l += 'ăîșțâ€';
    rez.push(l);
  }
  return rez;
}

test('aceiași octeți ca textul de dinainte, pe orice graniță dintre bucăți (1–9 octeți, 4 KiB, 1 MiB)', () => {
  for (const bucata of [1, 2, 3, 7, 9, 4096, 1 << 20]) {
    for (const [samanta, diacritice] of [[1, false], [2, true], [3, false]] as const) {
      const ls = linii(samanta * 31 + bucata, 120, diacritice);
      const w = new ScriitorProgram(bucata);
      for (const l of ls) w.scrie(l);
      const asteptat = cod.encode(`${ls.join('\n')}\n`);
      const o = w.final();
      assert.deepEqual(o, asteptat, `bucata ${bucata}, sămânța ${samanta}`);
      assert.equal(w.linii, ls.length);
      assert.equal(o.length, asteptat.length);
      assert.equal(w.ascii, !ls.some((l) => /[^\x00-\x7f]/.test(l)), `ascii, bucata ${bucata}`);
      assert.equal(o.buffer.byteLength, o.length, 'un singur tablou, cât trebuie');
    }
  }
});

test('programul gol: niciun octet; o linie goală: doar capătul ei', () => {
  const g = new ScriitorProgram();
  assert.deepEqual(g.final(), new Uint8Array(0));
  assert.equal(g.linii, 0);
  const w = new ScriitorProgram(1);
  w.scrie('');
  assert.deepEqual(w.final(), Uint8Array.of(10));
  assert.equal(w.linii, 1);
});

test('lungimea unei linii în octeți: ASCII cât caracterele, altfel în UTF-8 (ă = 2, € = 3)', () => {
  assert.equal(ScriitorProgram.octetiLinie('G1 X1.000'), 9);
  assert.equal(ScriitorProgram.octetiLinie(''), 0);
  assert.equal(ScriitorProgram.octetiLinie('(ă)'), 4);
  assert.equal(ScriitorProgram.octetiLinie('€'), 3);
  assert.equal(ScriitorProgram.octetiLinie('\x7f'), 1);
  assert.equal(ScriitorProgram.octetiLinie('\x80'), 2);
});

test('textul la cerere: cel de dinainte, o dată pe tablou (același șir la a doua cerere)', () => {
  const ls = linii(9, 50, true);
  const w = new ScriitorProgram(5);
  for (const l of ls) w.scrie(l);
  const p = { octeti: w.final() };
  const t = textProgram(p);
  assert.equal(t, `${ls.join('\n')}\n`);
  assert.equal(textProgram({ octeti: p.octeti }), t);
});

test('primele n linii, cu capetele lor, fără restul; mai puține linii decât n: tot programul', () => {
  const o = cod.encode('a\nbb\n\nccc\n');
  assert.equal(primeleLinii(o, 0), '');
  assert.equal(primeleLinii(o, 1), 'a\n');
  assert.equal(primeleLinii(o, 3), 'a\nbb\n\n');
  assert.equal(primeleLinii(o, 4), 'a\nbb\n\nccc\n');
  assert.equal(primeleLinii(o, 40), 'a\nbb\n\nccc\n');
  assert.equal(primeleLinii(cod.encode('fără capăt'), 2), 'fără capăt');
});

// ── Postul pe octeți: caracterele din afara ASCII nu se pierd, se notează, iar exportul le refuză; plafonul liniei, în octeți. ──

const MIC: Program = {
  axe: ['X', 'Y', 'Z'], scula: { numar: 1, nume: 'freza 6', diametru: 6 }, turatie: 18000, zSigur: 5,
  miscari: [{ tip: 'rapida', la: { X: 1, Y: 1 } }, { tip: 'taiere', la: { Z: -1 }, avans: 300 }, { tip: 'taiere', la: { X: 5, Y: 1 }, avans: 1000 }],
};
const MONTAJ = { foaie: { latime: 10, inaltime: 10, grosime: 18 }, origine: 'stanga-jos', z0: 'sus' } as const;
const GRBL = CONTRACTE['grbl-11'];

test('o linie a contractului cu diacritice: postul o scrie în UTF-8 și notează programul (ascii: false); exportul îl refuză', async () => {
  const k = { ...GRBL, antet: [...GRBL.antet, 'M117 gata ăîș'] };
  const r = posteaza(MIC, MONTAJ, k, { asteptareAx: 2 });
  assert.ok(r.ok);
  assert.equal(r.ascii, false);
  assert.ok(textProgram(r).includes('\nM117 gata ăîș\n'));
  assert.equal(r.octeti.length, cod.encode(textProgram(r)).length);
  const e = await exporta(MIC, MONTAJ, k, { asteptareAx: 2 });
  assert.deepEqual(e, { ok: false, motiv: 'programul conține caractere în afara ASCII' });
  const bun = posteaza(MIC, MONTAJ, GRBL, { asteptareAx: 2 });
  assert.ok(bun.ok && bun.ascii);
  const eb = await exporta(MIC, MONTAJ, GRBL, { asteptareAx: 2 });
  assert.ok(eb.ok && eb.exportat.octeti === eb.fisiere[0]!.octeti, 'aceiași octeți, necopiați');
});

test('plafonul liniei se socotește în octeți UTF-8: 15 × „ă” (30 de octeți) încape în 30, 16 × „ă” (32) nu', () => {
  const linie = (s: string) => posteaza(MIC, MONTAJ, { ...GRBL, liniaMaxima: 30, antet: [s] }, { asteptareAx: 2 });
  assert.equal(linie('ăăăăăăăăăăăăăăă').ok, true, '30 de octeți');
  const peste = linie('ăăăăăăăăăăăăăăăă');
  assert.equal(peste.ok, false, '32 de octeți');
  assert.match(peste.ok ? '' : peste.motiv, /peste 30 de octeți/);
});
