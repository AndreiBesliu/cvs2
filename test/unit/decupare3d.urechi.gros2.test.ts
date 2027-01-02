/**
 * Felia 20.2↑a-4, restul probelor urechilor decupării 3D (ADR 0352 §3, recenzia lui 20.2↑a-3):
 * - un C lung cu gura de 12,75 mm și o singură ureche, la cele opt așezări (patru rotiri, cu și fără oglindă): urechea nu
 *   cade în cavitate (insula de acolo e legată de placă doar printr-o fâșie de 0,5 mm);
 * - un inel la 6,5 mm de marginile foii: între trecere și marginea foii rămân 0,5 mm, deci nicio ureche nu are de ce să țină;
 *   exportul se oprește și cere confirmarea („Exportă oricum”), iar după confirmare iese programul, cu avertismentul și cu
 *   motivul adevărat (lemnul gros legat de placă);
 * - urechile mai scurte de D + 0,5 mm se refuză pe decupare (W = D ar da 0 urechi: puntea ar exista doar din aliasul grilei);
 * - nouă copii ale unui pătrat de 10 mm, la 8 mm una de alta (recenzia: 16 urechi, 12 punți, unite între copii): între copii
 *   nu rămâne lemn gros, deci nicio ureche acolo; copia din mijloc rămâne fără urechi (cu confirmarea), iar celelalte au
 *   urechi doar pe laturile dinafară.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textProgram } from '../../src/post/octeti.ts';
import { judecaDecuparea } from '../oracles/decupare3d.ts';
import { centreUrechiGcode, decupare, exportaCu, FORME, GROSIME_URECHE, inel, type Cutii } from './ajutor-decupare3d-urechi.ts';
import { AmprentaD, type CazDecupareD, type PctD } from '../oracles/decupare3d.ts';

/** Un C lung: exterior L × H, pereți de 4 mm, gura de `w` mm, centrată, în peretele din dreapta. */
const cLung = (L: number, H: number, w: number): Cutii => {
  const a = H / 2 - w / 2, b = H / 2 + w / 2;
  return [[0, 0, L, 4], [0, H - 4, L, H], [0, 0, 4, H], [L - 4, 0, L, a], [L - 4, b, L, H]];
};
const X0 = 100, Y0 = 80;

function inLume(r: number, og: boolean): (p: PctD) => PctD {
  const t = (r * Math.PI) / 180, co = Math.round(Math.cos(t) * 1e12) / 1e12, si = Math.round(Math.sin(t) * 1e12) / 1e12;
  return (p) => { const x = og ? 30 - p.x : p.x; return { x: co * x - si * p.y + X0, y: si * x + co * p.y + Y0 }; };
}

function inPiesa(x: number, y: number, r: number, og: boolean): readonly [number, number] {
  const t = (r * Math.PI) / 180, dx = x - X0, dy = y - Y0;
  const u = Math.cos(-t) * dx - Math.sin(-t) * dy, v = Math.sin(-t) * dx + Math.cos(-t) * dy;
  return [og ? 30 - u : u, v];
}

function cazC(cutii: Cutii, r: number, og: boolean): CazDecupareD {
  const L = inLume(r, og);
  const amprenta = cutii.map(([a, b, c, e]) => [{ x: a, y: b }, { x: c, y: b }, { x: c, y: e }, { x: a, y: e }].map(L));
  const xs = amprenta.flat().map((p) => p.x), ys = amprenta.flat().map((p) => p.y), M = 14;
  return {
    amprenta: new AmprentaD(amprenta), decupare: /decupare 3D/, diametru: 6, pas: 6, grosime: 18,
    urechi: { grosime: GROSIME_URECHE, numar: 1, ariaMin: 9 }, marja: 1,
    fereastra: { x0: Math.min(...xs) - M, y0: Math.min(...ys) - M, x1: Math.max(...xs) + M, y1: Math.max(...ys) + M }, pasGrila: 0.25,
  };
}

test('C-ul lung cu gura de 12,75 mm, o ureche, la cele opt așezări: urechea nu cade în cavitate', async () => {
  const c = cLung(60, 24, 12.75);
  for (const r of [0, 90, 180, 270]) {
    for (const og of [false, true]) {
      const e = await exportaCu(c, decupare({ urechi: { numar: 1, latime: 8, grosime: GROSIME_URECHE } }), { rotire: r, oglinda: og, instante: [[X0, Y0]] });
      if (!e.ok) assert.fail(`${r}° ${og}: ${e.motiv}`);
      const text = textProgram(e.program), centre = centreUrechiGcode(text, 18, GROSIME_URECHE);
      assert.equal(centre.length, 1, `${r}° ${og}: ${centre.length} urechi`);
      const [u, v] = inPiesa(centre[0]![0], centre[0]![1], r, og);
      assert.ok(!(u > 4 && u < 56 && v > 4 && v < 20), `${r}° ${og}: urechea în cavitate, la (${u.toFixed(2)}, ${v.toFixed(2)})`);
      const j = judecaDecuparea(text, cazC(c, r, og));
      assert.deepEqual(j.incalcari.slice(0, 4), [], `${r}° ${og}: ${JSON.stringify(j.masuri)}`);
      assert.equal(j.masuri.urechi, 1);
      assert.ok(j.masuri.tinuta);
    }
  }
});

test('inelul la 6,5 mm de marginile foii: nicio ureche, exportul cere confirmarea, apoi iese cu avertismentul', async () => {
  const M = 6.5, a = { foaie: { latime: 30 + 2 * M, inaltime: 30 + 2 * M, grosime: 18 }, instante: [[M, M]] as const };
  const op = decupare({ urechi: { numar: 3, latime: 8, grosime: GROSIME_URECHE } });
  const e = await exportaCu(inel(13), op, a);
  assert.ok(!e.ok && 'faraUrechi' in e, e.ok ? 'exportul a trecut fără confirmare' : e.motiv);
  assert.match(e.motiv, /fără nicio ureche/);
  assert.deepEqual(e.faraUrechi, [{ id: 'i0/m', j: 0, bucle: 1 }]);
  const c = await exportaCu(inel(13), op, a, { confirmareFaraUrechi: e.faraUrechi });
  if (!c.ok) assert.fail(c.motiv);
  assert.deepEqual(centreUrechiGcode(textProgram(c.program), 18, GROSIME_URECHE), []);
  const av = (c.avertismente ?? []).filter((x) => /urechile decupării 3D/.test(x));
  assert.equal(av.length, 1, JSON.stringify(c.avertismente));
  assert.match(av[0]!, /fiindcă în jurul lor nu e destul lemn gros cât freza, legat de placă: /);
  assert.doesNotMatch(av[0]!, /puntea|nu încap/);
  assert.match(av[0]!, /0 din 3$/);
  // O confirmare pentru alte bucle nu trece: exportul cere din nou confirmarea.
  const alta = await exportaCu(inel(13), op, a, { confirmareFaraUrechi: [{ id: 'i0/m', j: 1, bucle: 2 }] });
  assert.ok(!alta.ok && 'faraUrechi' in alta);
});

test('pe decupare, urechile de 6 și 6,25 mm cu freza Ø6 se refuză; de 6,5 mm trec', async () => {
  for (const W of [6, 6.25]) {
    const e = await exportaCu(FORME.U!, decupare({ urechi: { numar: 2, latime: W, grosime: GROSIME_URECHE } }));
    assert.ok(!e.ok, `W = ${W}: exportul a trecut`);
    assert.match(e.motiv, /decuparea 3D.*prea scurte.*sub 0[.,]5 mm.*cel puțin 6[.,]5 mm/);
  }
  const ok = await exportaCu(FORME.U!, decupare({ urechi: { numar: 2, latime: 6.5, grosime: GROSIME_URECHE } }));
  if (!ok.ok) assert.fail(ok.motiv);
  assert.equal(centreUrechiGcode(textProgram(ok.program), 18, GROSIME_URECHE).length, 2);
});

test('nouă copii la 8 mm una de alta: nicio ureche între copii; cea din mijloc, fără urechi, cu confirmarea', async () => {
  const inst: Array<readonly [number, number]> = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) inst.push([40 + i * 18, 40 + j * 18]);
  const op = decupare({ urechi: { numar: 4, latime: 8, grosime: GROSIME_URECHE } }), a = { instante: inst };
  const e = await exportaCu([[0, 0, 10, 10]], op, a);
  assert.ok(!e.ok && 'faraUrechi' in e, e.ok ? 'exportul a trecut fără confirmare' : e.motiv);
  assert.deepEqual(e.faraUrechi, [{ id: 'i4/m', j: 0, bucle: 1 }]);
  const c = await exportaCu([[0, 0, 10, 10]], op, a, { confirmareFaraUrechi: e.faraUrechi });
  if (!c.ok) assert.fail(c.motiv);
  const centre = centreUrechiGcode(textProgram(c.program), 18, GROSIME_URECHE);
  assert.ok(centre.length >= 8, `${centre.length} urechi`);
  for (const [x, y] of centre) assert.ok(x < 40 || x > 86 || y < 40 || y > 86, `o ureche între copii, la (${x.toFixed(2)}, ${y.toFixed(2)})`);
  assert.ok((c.avertismente ?? []).some((x) => /urechile decupării 3D: 9 bucle au mai puține urechi/.test(x)), JSON.stringify(c.avertismente));
});
