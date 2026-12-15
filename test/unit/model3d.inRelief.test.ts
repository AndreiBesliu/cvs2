import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reliefInBazin } from '../../src/jobs/bazinRelief.ts';
import { reliefElement } from '../../src/cam/reliefElement.ts';
import { cheieCampModel } from '../../src/model/finisare.ts';
import type { FormaModel, FormaRelief, Matrice, Nod } from '../../src/model/document.ts';
import { felieInRelief, scaraNod, valoriInRelief } from '../../src/model3d/inRelief.ts';

/**
 * „Fă relief din model” (ADR 0350, felia 20.1↑k): pe același nod și cu aceeași matrice, relieful făcut din model dă CAM-ului
 * aceeași grilă (celula, matricea, Z-ul) ca modelul, și cu scara s ≠ 1 a matricei: modelul își scalează înălțimile cu s,
 * relieful nu, deci valorile și felia primesc s la conversie. Cu valorile pe hârtie, apoi prin `reliefElement`, cu dalele.
 */

const M = (s: number, r = 0): Matrice => ({ a: s * Math.cos(r), b: s * Math.sin(r), c: -s * Math.sin(r), d: s * Math.cos(r), e: 3, f: 4 });

test('scaraNod: produsul scărilor de pe drum; valoriInRelief și felieInRelief, pe hârtie', () => {
  const el: Nod = { tip: 'element', id: 'e', matrice: M(1.5, 0.3), forma: { tip: 'cerc', r: 1 } as never };
  const g: Nod = { tip: 'grup', id: 'g', matrice: M(2), copii: [el] };
  const r: Nod = { tip: 'grup', id: 'r', matrice: M(1), copii: [g] };
  assert.ok(Math.abs(scaraNod(r, 'e')! - 3) < 1e-12);
  assert.ok(Math.abs(scaraNod(r, 'g')! - 2) < 1e-12);
  assert.equal(scaraNod(r, 'x'), null);
  const v = valoriInRelief(Float32Array.of(1, NaN, 2.5), 2);
  assert.deepEqual([v[0], Number.isNaN(v[1]!), v[2]], [2, true, 5]);
  assert.deepEqual(felieInRelief({ jos: 2, sus: 6 }, 2.5), { jos: 5, sus: 15 });
  assert.equal(felieInRelief({ jos: 2, sus: 6000 }, 2), null);
});

for (const [s, felie] of [[1, undefined], [2, undefined], [0.5, undefined], [2, { jos: 1, sus: 4 }]] as const) {
  test(`relieful din model se taie ca modelul: s = ${s}${felie ? ', cu felie' : ''}`, async () => {
    const nx = 40, ny = 30, v = new Float32Array(nx * ny);
    for (let k = 0; k < v.length; k++) { const x = k % nx, y = Math.floor(k / nx); v[k] = x < 3 ? NaN : 0.5 + 0.1 * x + 0.05 * y; }
    const celula = 0.5, m = M(s, 0.4);
    const model: FormaModel = {
      tip: 'model', retea: 'a'.repeat(64), fisier: 'x.stl', triunghiuri: 12, cutie: { min: [0, 0, 0], max: [20, 15, 6] },
      asezare: {}, celula, marime: [20, 15, 6], ...(felie ? { felie } : {}),
    };
    const resModel = { [cheieCampModel(model)]: { camp: { nx, ny, v } } };
    const z1 = reliefElement({ nod: 'e', idLume: 'i/e', forma: model, matrice: m }, undefined, resModel);
    if (!z1.ok) assert.fail(z1.motiv);
    const r = await reliefInBazin({ tip: 'din-grila', nx, ny, celula, valori: valoriInRelief(v, s) });
    if (!r.ok || r.tip !== 'din-imagine') assert.fail(JSON.stringify(r));
    const f2 = felie ? felieInRelief(felie, s)! : undefined;
    const relief: FormaRelief = {
      tip: 'relief', nx, ny, celula, straturi: [{ id: 's1', dale: r.amprenta, nume: 'Din model', mod: 'aduna', vizibil: true }],
      ...(f2 ? { felie: f2 } : {}),
    };
    const z2 = reliefElement({ nod: 'e', idLume: 'i/e', forma: relief, matrice: m }, undefined, { [r.amprenta]: { text: r.harta, octeti: r.octeti } });
    if (!z2.ok) assert.fail(z2.motiv);
    assert.equal(z2.r.celula, z1.r.celula);
    assert.deepEqual(z2.r.m, z1.r.m);
    assert.ok(Math.abs(z2.dz - z1.dz) < 1e-4, `dz ${z2.dz} față de ${z1.dz}`);
    // Golul: unde modelul n-are rețea, și relieful e gol (relieful mai are gol și la baza lui, cea mai joasă valoare).
    for (let k = 0; k < z1.gol.length; k++) if (z1.gol[k] === 1) assert.equal(z2.gol[k], 1, `golul [${k}]`);
    // Pragul: rotunjirea dalei, (M − m) / 131 068 pe dală, la scara s.
    let rau = 0;
    for (let k = 0; k < z1.r.z.length; k++) if (!(Math.abs(z2.r.z[k]! - z1.r.z[k]!) <= 6 * s / 131_068 + 1e-5)) rau++;
    assert.equal(rau, 0, `${rau} celule diferă`);
  });
}
