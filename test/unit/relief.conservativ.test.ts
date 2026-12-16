/**
 * Stratul conservativ al reliefului (documentul v47, ADR 0350, felia 20.1↑k; linia 3D): cuantizarea în sus a dalelor făcute
 * dintr-un model („Fă relief din model”) și decizia citirii grilei CAM (`citireRelief`): ca la model doar cu stratul
 * conservativ singur, vizibil, pe „Adună”; orice altă așezare care are un strat conservativ vizibil se refuză, cu motiv; fără
 * strat conservativ vizibil, citirea de azi.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { citeste, cuantizeaza, valoriDala } from '../../src/relief/dala.ts';
import { grilaDinDale, stratDinGrila } from '../../src/relief/strat.ts';
import { reliefElement } from '../../src/cam/reliefElement.ts';
import { citireRelief, motivCitire } from '../../src/model/straturiRelief.ts';
import type { FormaRelief, ModRelief, StratRelief } from '../../src/model/document.ts';
import type { ResurseRelief } from '../../src/relief/resurse.ts';

/** Un generator determinist (mulberry32). */
function aleator(samanta: number): () => number {
  let a = samanta >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('cuantizarea în sus: fiecare valoare citită e cel puțin cea dată (dale cu coduri, cu goluri)', () => {
  for (const samanta of [1, 2, 3, 4, 5]) {
    const r = aleator(samanta), v = new Float32Array(256 * 256);
    const amplitudine = [0.001, 1, 37.5, 250, 4000][samanta - 1]!;
    for (let k = 0; k < v.length; k++) v[k] = r() < 0.05 ? NaN : (r() - 0.3) * amplitudine;
    const d = cuantizeaza(v, true);
    assert.equal(d.fel, 'coduri');
    const c = citeste(d);
    let sub = 0, peste = 0, maxPeste = 0;
    for (let k = 0; k < v.length; k++) {
      const x = v[k]!, y = c[k]!;
      if (x !== x) { assert.ok(y !== y, `[${k}] golul trebuie să rămână gol`); continue; }
      if (y < x) sub++;
      if (y > x) peste++;
      maxPeste = Math.max(maxPeste, y - x);
    }
    assert.equal(sub, 0, `${sub} valori citite sub cele date (amplitudinea ${amplitudine})`);
    assert.ok(peste > 0, 'cuantizarea în sus trebuie să urce măcar o valoare');
    // Cel mult un pas de cod peste (plus rotunjirea la Float32).
    const p = d.fel === 'coduri' ? d.p : 0;
    assert.ok(maxPeste <= p * 1.000001 + Math.abs(amplitudine) * 2 ** -22, `cel mult un pas peste: ${maxPeste} față de pasul ${p}`);
  }
});

test('cuantizarea obișnuită rămâne la cel mai apropiat cod (amprentele de azi nu se schimbă)', () => {
  const r = aleator(9), v = new Float32Array(256 * 256);
  for (let k = 0; k < v.length; k++) v[k] = r() * 10;
  const a = cuantizeaza(v), b = cuantizeaza(v, false);
  assert.equal(a.fel, 'coduri');
  assert.deepEqual(a, b);
  const c = citeste(a);
  let sub = 0;
  for (let k = 0; k < v.length; k++) if (c[k]! < v[k]!) sub++;
  assert.ok(sub > 0, 'la cel mai apropiat cod, unele valori se citesc sub cele date');
});

test('stratul din grilă cu cuantizarea în sus: grila citită e cel puțin cea dată, pe toate dalele', async () => {
  const nx = 300, ny = 270, r = aleator(17), v = new Float32Array(nx * ny);
  for (let k = 0; k < v.length; k++) v[k] = (k % 997 === 0) ? NaN : Math.sin(k * 0.013) * 12 + r() * 0.5;
  const st = await stratDinGrila(v, nx, ny, true);
  const g = grilaDinDale(nx, ny, st.dale);
  for (let k = 0; k < v.length; k++) {
    const x = v[k]!;
    if (x !== x) { assert.ok(g[k] !== g[k]); continue; }
    assert.ok(g[k]! >= x, `[${k}] ${g[k]} < ${x}`);
  }
  // Aceeași grilă, fără `sus`: amprenta de dinainte de felie, scrisă de codul din `main` (f0cda33c, `stratDinGrila`
  // neschimbat din 18.1↑a-3a), nu socotită de codul de azi.
  const st0 = await stratDinGrila(v, nx, ny), st1 = await stratDinGrila(v, nx, ny, false);
  assert.equal(st0.amprenta, '7adbbd8dc1ab854d31464d2ef278cfde9418179b679a890b8b2f63afa9fdddf6');
  assert.equal(st1.amprenta, st0.amprenta);
  assert.notEqual(st0.amprenta, st.amprenta);
  // O dală valoriDala citită direct trece prin aceeași cuantizare.
  const d0 = citeste(cuantizeaza(valoriDala(v, nx, ny, 0, 0), true));
  for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) {
    const x = v[b * nx + a]!;
    if (x === x) assert.ok(d0[b * 256 + a]! >= x);
  }
});

const NX = 20, NY = 16;
async function strat(id: string, mod: ModRelief, conservativ: boolean, nume?: string, vizibil = true): Promise<{ s: StratRelief; rs: ResurseRelief }> {
  const v = new Float32Array(NX * NY);
  for (let k = 0; k < v.length; k++) v[k] = (k % NX) * 0.5 + 1;
  const st = await stratDinGrila(v, NX, NY, conservativ);
  const octeti: Record<string, Uint8Array<ArrayBuffer>> = {};
  for (const [h, o] of st.octeti) octeti[h] = o;
  const s: StratRelief = { id, dale: st.amprenta, mod, vizibil, ...(nume ? { nume } : {}), ...(conservativ ? { conservativ: true as const } : {}) };
  return { s, rs: { [st.amprenta]: { text: st.text, octeti } } };
}
function forma(straturi: StratRelief[]): FormaRelief {
  return { tip: 'relief', nx: NX, ny: NY, celula: 0.5, straturi };
}
const intrare = (f: FormaRelief) => ({ nod: 'm', idLume: 'e1/m', forma: f, matrice: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } });

test('citirea: stratul conservativ singur, vizibil, pe „Adună”, se citește ca modelul', async () => {
  const a = await strat('s1', 'aduna', true, 'Din model');
  assert.deepEqual(citireRelief(forma([a.s])), { fel: 'conservativ' });
  const g = reliefElement(intrare(forma([a.s])), undefined, a.rs);
  if (!g.ok) assert.fail(g.motiv);
  assert.equal(g.r.conservativ, true);
});

test('citirea: fără strat conservativ vizibil, citirea de azi (interpolată), și cu unul ascuns', async () => {
  const a = await strat('s1', 'aduna', false), b = await strat('s2', 'aduna', true, 'Din model', false);
  assert.deepEqual(citireRelief(forma([a.s])), { fel: 'interpolat' });
  assert.deepEqual(citireRelief(forma([a.s, b.s])), { fel: 'interpolat' });
  const g = reliefElement(intrare(forma([a.s, b.s])), undefined, { ...a.rs, ...b.rs });
  if (!g.ok) assert.fail(g.motiv);
  assert.equal(g.r.conservativ, undefined);
});

test('citirea: amestecul cu un strat fără câmp se refuză, cu numele straturilor fără câmp', async () => {
  const a = await strat('s1', 'aduna', true, 'Din model'), b = await strat('s2', 'aduna', false, 'Textura'), c = await strat('s3', 'inalt', false);
  const r = citireRelief(forma([a.s, b.s, c.s]));
  assert.equal(r.fel, 'refuz');
  if (r.fel !== 'refuz') return;
  // Straturile fără câmp, numite (cel fără nume, după id), după stratul făcut din model.
  assert.equal(r.cod, 'amestec');
  assert.deepEqual(r.cons, ['Din model']);
  assert.deepEqual(r.fara, ['Textura', 's3']);
  assert.match(motivCitire(r), /„Din model”.*fără câmpul modelului \(„Textura”, „s3”\)/);
  const g = reliefElement(intrare(forma([a.s, b.s, c.s])), undefined, { ...a.rs, ...b.rs, ...c.rs });
  assert.equal(g.ok, false);
  if (!g.ok) { assert.match(g.motiv, /^e1\/m: /); assert.match(g.motiv, /„Textura”/); }
});

test('citirea: un strat conservativ pe alt mod decât „Adună” se refuză, cu modul spus', async () => {
  for (const mod of ['scade', 'inalt', 'jos', 'inlocuieste', 'inmulteste'] as const) {
    const a = await strat('s1', mod, true, 'Din model');
    const r = citireRelief(forma([a.s]));
    assert.equal(r.fel, 'refuz', mod);
    if (r.fel === 'refuz') { assert.equal(r.cod, 'mod', mod); assert.match(motivCitire(r), /„Adună”/, mod); }
  }
});

test('citirea: două straturi conservative vizibile se refuză', async () => {
  const a = await strat('s1', 'aduna', true, 'Model A'), b = await strat('s2', 'aduna', true, 'Model B');
  const r = citireRelief(forma([a.s, b.s]));
  assert.equal(r.fel, 'refuz');
  if (r.fel === 'refuz') { assert.equal(r.cod, 'multe'); assert.deepEqual(r.cons, ['Model A', 'Model B']); assert.match(motivCitire(r), /singur/); }
});

test('citirea: amestecul trece înaintea celor două straturi conservative (întâi straturile fără câmp, numite)', async () => {
  const a = await strat('s1', 'aduna', true, 'Model A'), b = await strat('s2', 'aduna', true, 'Model B'), c = await strat('s3', 'aduna', false, 'Textura');
  const r = citireRelief(forma([a.s, c.s, b.s]));
  assert.equal(r.fel, 'refuz');
  if (r.fel !== 'refuz') return;
  assert.equal(r.cod, 'amestec');
  assert.deepEqual(r.cons, ['Model A', 'Model B']);
  assert.deepEqual(r.fara, ['Textura']);
  assert.match(motivCitire(r), /fără câmpul modelului \(„Textura”\)/);
});
