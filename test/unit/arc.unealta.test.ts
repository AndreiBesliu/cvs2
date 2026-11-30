import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arcDinCentru, baleiajUrmator, bulgePrinTrei, formaArc, formaArcCentru, formaArcTrei } from '../../src/app/arcCalcul.ts';
import { cerculArcului, numarSegmente, segment, type Contur } from '../../src/geom/conturBaza.ts';

/**
 * Unealta Arc (felia 6.X↑, cererea owner-ului din 30.11.2026), partea pură, pe hârtie: arcul prin trei puncte (un capăt,
 * celălalt capăt, un punct de pe arc) și arcul din centru (centrul, începutul, baleiajul strâns din mișcarea mausului).
 * Arcul iese ca o cale deschisă, cu originea piesei în primul capăt; peste 180°, din două arce egale (bulge cel mult 1).
 */
type P = { readonly x: number; readonly y: number };
const aproape = (a: number, b: number, tol = 1e-9): void => { assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`); };
const peCerc = (c: P, r: number, grade: number): P => ({ x: c.x + r * Math.cos((grade * Math.PI) / 180), y: c.y + r * Math.sin((grade * Math.PI) / 180) });

test('prin trei puncte: semicercul trigonometric are bulge 1, cel orar −1', () => {
  aproape(bulgePrinTrei({ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 })!, 1);
  aproape(bulgePrinTrei({ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: -1 })!, -1);
});

test('prin trei puncte, pe hârtie: sfertul de cerc (tan 22,5°), trei sferturi (tan 67,5°), în ambele sensuri', () => {
  const c = { x: 10, y: -4 }, r = 25;
  const a = peCerc(c, r, 0);
  aproape(bulgePrinTrei(a, peCerc(c, r, 90), peCerc(c, r, 30))!, Math.tan(Math.PI / 8));
  aproape(bulgePrinTrei(a, peCerc(c, r, 270), peCerc(c, r, 200))!, Math.tan((3 * Math.PI) / 8));
  aproape(bulgePrinTrei(a, peCerc(c, r, -90), peCerc(c, r, -30))!, -Math.tan(Math.PI / 8));
  aproape(bulgePrinTrei(a, peCerc(c, r, 90), peCerc(c, r, 200))!, -Math.tan((3 * Math.PI) / 8), 1e-9);
});

test('prin trei puncte: cercul regăsit din bulge trece prin toate trei (la întâmplare, din sămânță)', () => {
  let s = 12345;
  const rnd = (): number => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let k = 0; k < 400; k++) {
    const c = { x: rnd() * 400 - 200, y: rnd() * 400 - 200 }, r = 2 + rnd() * 300;
    const u0 = rnd() * 360, baleiaj = (10 + rnd() * 330) * (rnd() < 0.5 ? 1 : -1), parte = 0.1 + rnd() * 0.8;
    const a = peCerc(c, r, u0), b = peCerc(c, r, u0 + baleiaj), m = peCerc(c, r, u0 + baleiaj * parte);
    const bulge = bulgePrinTrei(a, b, m);
    assert.ok(bulge !== null);
    aproape(bulge, Math.tan((baleiaj * Math.PI) / 720), 1e-6 * Math.max(1, Math.abs(bulge)));
    const cerc = cerculArcului(a, b, bulge);
    aproape(cerc.raza, r, 1e-6 * r);
    aproape(Math.hypot(m.x - cerc.centru.x, m.y - cerc.centru.y), r, 1e-6 * r);
  }
});

test('prin trei puncte: coliniare sau suprapuse, niciun arc', () => {
  assert.equal(bulgePrinTrei({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 0 }), null, 'punctul pe coardă: o linie');
  assert.equal(bulgePrinTrei({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 15, y: 0 }), null, 'punctul în prelungirea corzii');
  assert.equal(bulgePrinTrei({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 5, y: 5 }), null, 'capetele în același punct');
  assert.equal(bulgePrinTrei({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 0 }), null, 'punctul pe un capăt');
});

test('forma arcului: o cale deschisă cu originea în primul capăt; până la 180°, un singur arc', () => {
  const f = formaArc({ x: 30, y: 40 }, { x: 10, y: 40 }, 1, 0.01);
  assert.ok(f);
  assert.deepEqual([f.x, f.y], [30, 40]);
  assert.deepEqual(f.forma, { tip: 'cale', inchis: false, varfuri: [{ p: { x: 0, y: 0 }, s: { tip: 'A', bulge: 1 } }, { p: { x: -20, y: 0 }, s: { tip: 'L' } }] });
});

test('forma arcului: peste 180°, două arce egale care se întâlnesc la mijlocul arcului, pe același cerc', () => {
  const c = { x: 0, y: 0 }, r = 10;
  const a = peCerc(c, r, 0), b = peCerc(c, r, 270);
  const f = formaArc(a, b, Math.tan((3 * Math.PI) / 8), 0.01);
  assert.ok(f && f.forma.tip === 'cale');
  const contur = f.forma as unknown as Contur;
  assert.equal(numarSegmente(contur), 2);
  const mijloc = f.forma.varfuri[1]!.p;
  aproape(mijloc.x + f.x, peCerc(c, r, 135).x, 1e-9);
  aproape(mijloc.y + f.y, peCerc(c, r, 135).y, 1e-9);
  for (const k of [0, 1]) {
    const { a: p, b: q, s } = segment(contur, k);
    assert.ok(s.tip === 'A');
    aproape(s.bulge, Math.tan((3 * Math.PI) / 16));
    const cerc = cerculArcului(p, q, s.bulge);
    aproape(cerc.raza, r, 1e-9);
    aproape(cerc.centru.x + f.x, 0, 1e-9);
    aproape(cerc.centru.y + f.y, 0, 1e-9);
  }
});

test('forma arcului: prea mic (coarda și săgeata sub minim) sau cu raza peste plafonul documentului, nimic', () => {
  assert.equal(formaArc({ x: 0, y: 0 }, { x: 0.001, y: 0 }, 1, 0.5), null);
  assert.equal(formaArc({ x: 0, y: 0 }, { x: 100, y: 0 }, 1e-9, 0.5), null, 'aproape dreaptă: raza cât un continent');
  assert.ok(formaArc({ x: 0, y: 0 }, { x: 0.2, y: 0 }, Math.tan((170 * Math.PI) / 720), 0.5) === null);
});

test('cele trei clicuri: Shift face semicercul de partea punctului; fără el, arcul trece prin punct', () => {
  const a = { x: 0, y: 0 }, b = { x: 20, y: 0 };
  const sus = formaArcTrei(a, b, { x: 3, y: 1 }, true, 0.01), jos = formaArcTrei(a, b, { x: 3, y: -1 }, true, 0.01);
  assert.ok(sus && jos && sus.forma.tip === 'cale' && jos.forma.tip === 'cale');
  // De la (0, 0) la (20, 0) pe deasupra: sensul orar, deci bulge −1.
  assert.deepEqual(sus.forma.varfuri[0]?.s, { tip: 'A', bulge: -1 });
  assert.deepEqual(jos.forma.varfuri[0]?.s, { tip: 'A', bulge: 1 });
  const liber = formaArcTrei(a, b, { x: 10, y: 10 }, false, 0.01);
  assert.ok(liber && liber.forma.tip === 'cale');
  // Punctul la o rază deasupra mijlocului corzii: tot semicercul, acum din calcul (la un ulp).
  const s0 = liber.forma.varfuri[0]?.s;
  assert.ok(s0 && s0.tip === 'A');
  aproape(s0.bulge, -1, 1e-12);
  // Săgeata 5 pe coarda 20: bulge = săgeata / jumătatea corzii = 0,5 (pe deasupra, în sensul acelor).
  const turtit = formaArcTrei(a, b, { x: 10, y: 5 }, false, 0.01);
  assert.ok(turtit && turtit.forma.tip === 'cale');
  const s1 = turtit.forma.varfuri[0]?.s;
  assert.ok(s1 && s1.tip === 'A');
  aproape(s1.bulge, -0.5, 1e-12);
  assert.equal(formaArcTrei(a, b, { x: 10, y: 0 }, false, 0.01), null, 'punctul pe coardă');
});

test('din centru: capătul e pe cerc, la baleiajul strâns; sfertul trigonometric și cel orar', () => {
  const c = { x: 5, y: 5 }, a = { x: 15, y: 5 };
  const trig = arcDinCentru(c, a, Math.PI / 2);
  assert.ok(trig);
  aproape(trig.b.x, 5);
  aproape(trig.b.y, 15);
  aproape(trig.bulge, Math.tan(Math.PI / 8));
  const orar = arcDinCentru(c, a, -Math.PI / 2);
  assert.ok(orar);
  aproape(orar.b.y, -5);
  aproape(orar.bulge, -Math.tan(Math.PI / 8));
  assert.equal(arcDinCentru(c, c, 1), null, 'începutul în centru: fără rază');
  assert.equal(arcDinCentru(c, a, 0), null, 'fără baleiaj');
});

test('baleiajul se strânge din mișcare: trece de 180° și de 270° fără să sară, se oprește la un cerc fără un grad, iar întors scade', () => {
  let b = 0, u = 0;
  for (let g = 10; g <= 350; g += 10) {
    const nou = (g * Math.PI) / 180;
    // Unghiul mausului vine din atan2, deci în (−π, π].
    const vazut = Math.atan2(Math.sin(nou), Math.cos(nou));
    b = baleiajUrmator(b, u, vazut);
    u = vazut;
    aproape(b, nou, 1e-9);
  }
  // Încă două ture: rămâne la 359°.
  for (let g = 360; g <= 1080; g += 10) {
    const vazut = Math.atan2(Math.sin((g * Math.PI) / 180), Math.cos((g * Math.PI) / 180));
    b = baleiajUrmator(b, u, vazut);
    u = vazut;
  }
  aproape(b, (359 * Math.PI) / 180, 1e-9);
  // Întors: scade, trece prin 0 și ajunge negativ (sensul orar).
  let inapoi = baleiajUrmator(0.2, 0.2, -0.3);
  aproape(inapoi, -0.3, 1e-9);
  inapoi = baleiajUrmator(inapoi, -0.3, -3.0);
  aproape(inapoi, -3.0, 1e-9);
  // În sensul acelor, peste jumătatea de cerc: unghiul văzut sare de la −π la π, baleiajul nu.
  let orar = 0, v = 0;
  for (let g = -10; g >= -350; g -= 10) {
    const nou = (g * Math.PI) / 180, vazut = Math.atan2(Math.sin(nou), Math.cos(nou));
    orar = baleiajUrmator(orar, v, vazut);
    v = vazut;
    aproape(orar, nou, 1e-9);
  }
  for (let g = -360; g >= -1080; g -= 10) {
    const vazut = Math.atan2(Math.sin((g * Math.PI) / 180), Math.cos((g * Math.PI) / 180));
    orar = baleiajUrmator(orar, v, vazut);
    v = vazut;
  }
  aproape(orar, -(359 * Math.PI) / 180, 1e-9);
});

test('din centru, forma: originea în început; Shift duce baleiajul la pași de 15°; trei sferturi de cerc au două arce', () => {
  const c = { x: 0, y: 0 }, a = { x: 10, y: 0 };
  const f = formaArcCentru(c, a, (44 * Math.PI) / 180, true, 0.01);
  assert.ok(f && f.forma.tip === 'cale');
  assert.deepEqual([f.x, f.y], [10, 0]);
  const s0 = f.forma.varfuri[0]?.s;
  assert.ok(s0 && s0.tip === 'A');
  aproape(s0.bulge, Math.tan((45 * Math.PI) / 720));
  const capat = f.forma.varfuri[1]!.p;
  aproape(capat.x + 10, 10 * Math.cos(Math.PI / 4), 1e-9);
  aproape(capat.y, 10 * Math.sin(Math.PI / 4), 1e-9);
  const mare = formaArcCentru(c, a, (270 * Math.PI) / 180, false, 0.01);
  assert.ok(mare && mare.forma.tip === 'cale');
  assert.equal(mare.forma.varfuri.length, 3);
  assert.equal(formaArcCentru(c, a, (3 * Math.PI) / 180, true, 0.01), null, 'cu Shift, sub jumătatea primului pas: niciun arc');
});
