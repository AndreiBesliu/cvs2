/**
 * Gărzile offsetului (felia 2.1; contractul: `docs/etape/etapa-02.md`). Valorile sunt pe hârtie; oracolul independent al
 * topologiei e în `test/oracles/offset.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINIE, arc, arieCuSemn, conturCerc, conturDreptunghi, type Contur, type Varf } from '../../src/geom/contur.ts';
import { DISTANTA_MINIMA, curataIntrare, offsetInchis, verificaIesire } from '../../src/geom/offset.ts';

const v = (x: number, y: number, s: Varf['s'] = LINIE): Varf => ({ p: { x, y }, s });
const inchis = (...varfuri: Varf[]): Contur => ({ inchis: true, varfuri });
const patrat = inchis(v(0, 0), v(10, 0), v(10, 10), v(0, 10));
const motiv = (r: ReturnType<typeof offsetInchis>): string => (r.ok ? '' : r.motiv);

test('rezoluția: o distanță sub 0,005 mm e refuzată; exact 0,005 trece; 0 lasă conturul neschimbat', () => {
  assert.match(motiv(offsetInchis(patrat, 0.004)), /sub rezoluția declarată/);
  assert.match(motiv(offsetInchis(patrat, -0.0049)), /sub rezoluția declarată/);
  assert.ok(offsetInchis(patrat, DISTANTA_MINIMA).ok);
  const zero = offsetInchis(patrat, 0);
  assert.ok(zero.ok);
  if (zero.ok) assert.deepEqual(zero.contururi, [patrat]);
});

test('ce nu se poate decala e refuzat cu motiv, fără excepție: deschis, cubică, nefinit, degenerat, autointersectat', () => {
  assert.match(motiv(offsetInchis({ inchis: false, varfuri: patrat.varfuri }, 1)), /contur închis/);
  assert.match(motiv(offsetInchis(inchis(v(0, 0, { tip: 'C', c1: { x: 3, y: 5 }, c2: { x: 7, y: 5 } }), v(10, 0), v(10, 10)), 1)), /cubică/);
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(Number.NaN, 0), v(10, 10)), 1)), /număr finit/);
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(10, 0)), 1)), /n-are arie|autointersectează/);
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(5, 0), v(10, 0)), 1)), /două vârfuri distincte|n-are arie|autointersectează/);
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(0, 0)), 1)), /două vârfuri distincte/);
  // Fundița: laturile (0,0)–(10,10) și (10,0)–(0,10) se taie în (5, 5).
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(10, 10), v(10, 0), v(0, 10)), 1)), /autointersectează/);
  // Un vârf care se întoarce pe latura de unde a venit (un ac): segmente vecine suprapuse.
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(10, 0), v(10, 10), v(10, 5), v(10, 12), v(0, 10)), 1)), /autointersectează/);
  // Două laturi neînvecinate care se ating într-un punct.
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(10, 0), v(5, 5), v(10, 10), v(0, 10), v(5, 5)), 1)), /autointersectează/);
});

test('cercul are două vârfuri și trece; o sculă care nu încape dă motivul „scula nu încape”', () => {
  const r = offsetInchis(conturCerc(0, 0, 5), 2);
  assert.ok(r.ok);
  if (r.ok) assert.ok(Math.abs(arieCuSemn(r.contururi[0] as Contur) - Math.PI * 49) < 1e-9);
  assert.match(motiv(offsetInchis(conturCerc(0, 0, 5), -5.5)), /scula nu încape/);
});

test('intrarea murdară se curăță fără să-și schimbe forma: dă exact offsetul geamănului curat', () => {
  const curat = offsetInchis(patrat, -1);
  assert.ok(curat.ok);
  const murdare: Contur[] = [
    // un vârf repetat la 1e-7 mm
    inchis(v(0, 0), v(10, 0), v(10, 1e-7 / 2), v(10, 10), v(0, 10)),
    // ultimul vârf repetă primul
    inchis(v(0, 0), v(10, 0), v(10, 10), v(0, 10), v(0, 1e-8)),
    // un vârf în plus la mijlocul unei laturi
    inchis(v(0, 0), v(5, 0), v(10, 0), v(10, 10), v(0, 10)),
    // un arc aproape plat pe o latură
    inchis(v(0, 0, arc(1e-8)), v(10, 0), v(10, 10), v(0, 10)),
  ];
  for (const m of murdare) {
    const r = offsetInchis(m, -1);
    assert.deepEqual(r, curat, JSON.stringify(m.varfuri.map((x) => x.p)));
  }
  // Un vârf pe prelungirea laturii (drumul merge mai departe în același sens) se scoate.
  const pe = curataIntrare(inchis(v(0, 0), v(10, 0), v(10, 10), v(10, 12), v(0, 10)));
  assert.ok(pe.ok && pe.contur.varfuri.length === 4);
  // Un vârf care întoarce drumul înapoi nu se scoate: conturul rămâne un ac, deci e refuzat, nu „curățat”.
  const ac = curataIntrare(inchis(v(0, 0), v(10, 0), v(10, 10), v(10, 5), v(0, 10)));
  assert.ok(!ac.ok && /autointersectează/.test(ac.motiv));
});

test('ieșirea e validată: o distanță mare spre exterior, pe un dreptunghi rotunjit rotit, dă un contur închis și finit', () => {
  const d = conturDreptunghi(0, 0, 2440, 1220, 50);
  const r = offsetInchis(d, 3);
  assert.ok(r.ok, motiv(r));
  if (!r.ok) return;
  for (const c of r.contururi) {
    assert.ok(c.inchis);
    assert.ok(c.varfuri.every((x) => Number.isFinite(x.p.x) && Number.isFinite(x.p.y)));
  }
  assert.ok(Math.abs(arieCuSemn(r.contururi[0] as Contur)) > Math.abs(arieCuSemn(d)));
});

test('la distanța 0, gărzile de intrare se aplică: un contur autointersectat e refuzat, unul valid iese neschimbat', () => {
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(10, 10), v(10, 0), v(0, 10)), 0)), /autointersectează/);
  const r = offsetInchis(inchis(v(0, 0), v(10, 0), v(10, 1e-7 / 2), v(10, 10), v(0, 10)), 0);
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.contururi[0]?.varfuri.length, 5, 'intrarea primită, nu cea curățată');
});

test('arcele de peste 180°: un disc tăiat de o coardă (arc de 270°) se decalează exact, pe același cerc', () => {
  // Coarda de la (R·cos 45°, −R·sin 45°) la (R·cos 45°, R·sin 45°)... prin arcul mare de 270°, R = 10, centrul în (0, 0).
  const R = 10;
  const k = R * Math.SQRT1_2;
  const disc = inchis(v(k, k, arc(Math.tan((3 * Math.PI) / 8))), v(k, -k));
  const r = offsetInchis(disc, 2);
  assert.ok(r.ok, motiv(r));
  if (!r.ok) return;
  // Aria pe hârtie: segmentul de cerc de 270° are aria (R²/2)(θ − sin θ) cu θ = 3π/2, decalat afară cu 2 crește.
  const arieIntrare = ((R * R) / 2) * ((3 * Math.PI) / 2 + 1);
  assert.ok(Math.abs(Math.abs(arieCuSemn(disc)) - arieIntrare) < 1e-9);
  assert.ok(Math.abs(arieCuSemn(r.contururi[0] as Contur)) > arieIntrare);
  const interior = offsetInchis(disc, -2);
  assert.ok(interior.ok, motiv(interior));
});

test('un cerc scris ca un singur arc de aproape 360° nu se „curăță” la nimic: coarda e mică, arcul nu', () => {
  const unghi = 2 * Math.PI - 1e-7;
  const cerc = inchis(v(10, 0, arc(Math.tan(unghi / 4))), v(10 * Math.cos(unghi), 10 * Math.sin(unghi)));
  const c = curataIntrare(cerc);
  assert.ok(c.ok, c.ok ? '' : c.motiv);
  if (c.ok) assert.ok(Math.abs(arieCuSemn(c.contur) - Math.PI * 100) < 1e-4);
  assert.ok(offsetInchis(cerc, -3).ok);
});

test('gâtul lat exact cât 2d: cavalier dă un contur care se atinge singur, a doua încercare (|d| + 1e-4) dă cele două insule', () => {
  // Două pătrate de 20 × 20 legate de un gât de 10 × 2; spre interior cu 1, gâtul dispare exact.
  const gat = inchis(v(0, -10), v(20, -10), v(20, -1), v(30, -1), v(30, -10), v(50, -10), v(50, 10), v(30, 10), v(30, 1), v(20, 1), v(20, 10), v(0, 10));
  const r = offsetInchis(gat, -1);
  assert.ok(r.ok, motiv(r));
  if (!r.ok) return;
  assert.equal(r.contururi.length, 2);
  // Fiecare insulă e pătratul de 18 × 18, plus ce intră în gât între cele două arce de rază d din colțurile intrânde:
  // puțin peste 324, iar cele două insule sunt simetrice.
  const [a, b] = r.contururi.map((c) => arieCuSemn(c));
  assert.ok(a !== undefined && b !== undefined && Math.abs(a - b) < 1e-6, `${a} ${b}`);
  assert.ok(a !== undefined && a > 324 && a < 325, String(a));
});

test('un contur mai mic decât rezoluția (0,01 mm) e refuzat, chiar dacă e un pătrat curat', () => {
  assert.match(motiv(offsetInchis(inchis(v(0, 0), v(0.005, 0), v(0.005, 0.005), v(0, 0.005)), 1)), /mai mic decât rezoluția/);
  assert.ok(offsetInchis(inchis(v(0, 0), v(0.02, 0), v(0.02, 0.02), v(0, 0.02)), 1).ok, 'la 0,02 mm trece');
});

test('verificarea ieșirii prinde ce n-ar trebui să iasă niciodată din offset', () => {
  // Intrarea: pătratul 0..10, trigonometric. Offsetul corect cu 1 spre exterior are colțuri R1.
  const corect = offsetInchis(patrat, 1);
  assert.ok(corect.ok);
  if (!corect.ok) return;
  assert.equal(verificaIesire(patrat, 1, corect.contururi), null);
  const interior = inchis(v(1, 1), v(9, 1), v(9, 9), v(1, 9));
  // partea greșită: pătratul interior are punctele la 1 de margine, dar înăuntru
  assert.match(verificaIesire(patrat, 1, [interior]) ?? '', /partea greșită/);
  // distanța greșită: pătratul 0,5..9,5 e la 0,5, nu la 1
  assert.match(verificaIesire(patrat, -1, [inchis(v(0.5, 0.5), v(9.5, 0.5), v(9.5, 9.5), v(0.5, 9.5))]) ?? '', /punct la 0\.5000 mm/);
  // orientarea greșită: insula corectă, parcursă orar
  const orar = { inchis: true, varfuri: [...interior.varfuri].reverse() };
  assert.match(verificaIesire(patrat, -1, [orar]) ?? '', /sensul greșit/);
  // două contururi care se ating: două pătrate la 1 de intrare, lipite pe o latură (exclus de distanță altfel), așa că
  // se verifică direct pe două copii ale aceluiași contur corect
  assert.match(verificaIesire(patrat, -1, [interior, interior]) ?? '', /se ating/);
  // deschis, gol, cubică
  assert.match(verificaIesire(patrat, -1, [{ inchis: false, varfuri: interior.varfuri }]) ?? '', /deschis/);
  assert.match(verificaIesire(patrat, -1, []) ?? '', /scula nu încape/);
  assert.match(verificaIesire(patrat, 1, []) ?? '', /niciun contur/);
  assert.match(verificaIesire(patrat, -1, [inchis(v(1, 1, { tip: 'C', c1: { x: 3, y: 1 }, c2: { x: 7, y: 1 } }), v(9, 1), v(9, 9), v(1, 9))]) ?? '', /cubică/);
});

test('verificarea ieșirii: două contururi care se ating doar la marginea cutiilor lor (pe o latură, într-un punct) sunt prinse', () => {
  // Felia 3.Bt-13 (recenzia lui 3.Bt-12): perechile se caută pe cutiile lor; aici cutiile exacte doar se ating (x = 11, x = 5), deci
  // o cutie micșorată sau exactă, nu lărgită, ar sări perechea. Două pătrate la 2 mm unul de altul, decalate cu 1 spre exterior:
  // se ating pe latura x = 11. Două cercuri de rază 4 la 10 mm, decalate cu 1: se ating în (5, 0).
  const stanga = patrat, dreapta = inchis(v(12, 0), v(22, 0), v(22, 10), v(12, 10));
  const a = offsetInchis(stanga, 1), b = offsetInchis(dreapta, 1);
  assert.ok(a.ok && b.ok);
  if (!a.ok || !b.ok) return;
  assert.equal(verificaIesire(stanga, 1, a.contururi), null);
  assert.match(verificaIesire([stanga, dreapta], 1, [...a.contururi, ...b.contururi]) ?? '', /se ating/);
  const c1 = conturCerc(0, 0, 4), c2 = conturCerc(10, 0, 4);
  const o1 = offsetInchis(c1, 1), o2 = offsetInchis(c2, 1);
  assert.ok(o1.ok && o2.ok);
  if (!o1.ok || !o2.ok) return;
  assert.match(verificaIesire([c1, c2], 1, [...o1.contururi, ...o2.contururi]) ?? '', /se ating/);
  // La 9,99·10⁻⁷ mm (sub toleranța atingerii, 10⁻⁶) se ating și ele, deși cutiile exacte nu se mai ating: de aici marja cutiilor,
  // care trebuie să fie cel puțin jumătate din toleranță, 5·10⁻⁷. Golul stă lângă toleranță (recenzia lui 3.Bt-13: la 5·10⁻⁷, o
  // marjă de 3·10⁻⁷ trecea proba; recenziile lui 3.Bt-14: la 9·10⁻⁷, una sub 4,5·10⁻⁷, deci o marjă de 4,6·10⁻⁷ trecea și ea).
  const lipit = inchis(v(12.000000999, 0), v(22, 0), v(22, 10), v(12.000000999, 10)), l = offsetInchis(lipit, 1);
  assert.ok(l.ok);
  if (!l.ok) return;
  assert.match(verificaIesire([stanga, lipit], 1, [...a.contururi, ...l.contururi]) ?? '', /se ating/);
  // Martorul: la 2,01 mm (pătratele) și 10,01 mm (cercurile), nimic.
  const departe = inchis(v(12.01, 0), v(22.01, 0), v(22.01, 10), v(12.01, 10)), c3 = conturCerc(10.01, 0, 4);
  const d = offsetInchis(departe, 1), o3 = offsetInchis(c3, 1);
  assert.ok(d.ok && o3.ok);
  if (!d.ok || !o3.ok) return;
  assert.equal(verificaIesire([stanga, departe], 1, [...a.contururi, ...d.contururi]), null);
  assert.equal(verificaIesire([c1, c3], 1, [...o1.contururi, ...o3.contururi]), null);
});

// Felia 21.C↑d-1 (găsit de fișa plăcii feliilor): o izolinie care trece aproape de un centru de celulă are segmente de 1–2 µm,
// aproape coliniare cu vecinii; cavalier pune acolo un semicerc fals (bulge ~1), la o sutime de milimetru în afara curbei de
// nivel, iar garda refuza offsetul. A treia încercare decalează intrarea fără vârfurile acelea și verifică ieșirea față de
// intrarea întreagă.

/** Cercul de rază R din N laturi, cu un vârf în plus la `dt` radiani după vârful k (un segment de R · dt). */
function cercCuSegmentScurt(R: number, N: number, k: number, dt: number): Contur {
  const varfuri: Varf[] = [];
  for (let q = 0; q < N; q++) {
    const t = (2 * Math.PI * q) / N;
    varfuri.push(v(R * Math.cos(t), R * Math.sin(t)));
    if (q === k) varfuri.push(v(R * Math.cos(t + dt), R * Math.sin(t + dt)));
  }
  return inchis(...varfuri);
}

test('un segment de 0,5 µm aproape coliniar: offsetul trece, cu ieșirea la |d| de intrarea întreagă (în afară și înăuntru)', () => {
  const c = cercCuSegmentScurt(50, 1200, 300, 1e-5), curat = curataIntrare(c);
  assert.ok(curat.ok);
  for (const d of [3, -3, 1.5]) {
    const r = offsetInchis(c, d);
    assert.ok(r.ok, `d = ${d}: ${motiv(r)}`);
    if (!r.ok) continue;
    assert.equal(verificaIesire(curat.contur, d, r.contururi), null, `d = ${d}`);
    assert.equal(r.contururi.length, 1);
  }
});

test('trei segmente scurte la locuri diferite, și unul cu vârful scos din linie: tot trece, tot verificat pe intrarea întreagă', () => {
  const baza = cercCuSegmentScurt(40, 900, 10, 2e-5);
  const varfuri = [...baza.varfuri];
  // Încă două vârfuri lângă vârfurile 300 și 600, la 1 µm, aproape pe coardă.
  for (const k of [600, 300]) {
    const a = varfuri[k]!.p, b = varfuri[k + 1]!.p, L = Math.hypot(b.x - a.x, b.y - a.y);
    varfuri.splice(k + 1, 0, v(a.x + ((b.x - a.x) / L) * 1e-3, a.y + ((b.y - a.y) / L) * 1e-3));
  }
  const c = inchis(...varfuri), curat = curataIntrare(c);
  assert.ok(curat.ok);
  const r = offsetInchis(c, 3);
  assert.ok(r.ok, motiv(r));
  if (r.ok) assert.equal(verificaIesire(curat.contur, 3, r.contururi), null);
});

test('un contur care trecea înainte iese neschimbat: a treia încercare vine doar după două eșecuri', () => {
  // Același cerc, fără segmentul scurt: prima încercare trece, iar ieșirea e a ei (aceleași vârfuri, bit cu bit, de două ori).
  const c = cercCuSegmentScurt(50, 1200, -1, 0), a = offsetInchis(c, 3), b = offsetInchis(c, 3);
  assert.ok(a.ok && b.ok);
  if (a.ok && b.ok) assert.deepEqual(a.contururi, b.contururi);
  // Un pătrat cu o crestătură reală de 0,5 µm (vârful la 0,4 µm de latură, nu pe ea): nu e „aproape coliniar”, rămâne în intrare.
  const crestat = inchis(v(0, 0), v(5, 0), v(5.0000005, 0.0004), v(5.000001, 0), v(10, 0), v(10, 10), v(0, 10));
  const r = offsetInchis(crestat, 1);
  if (r.ok) assert.equal(verificaIesire(curataIntrare(crestat).ok ? (curataIntrare(crestat) as { contur: Contur }).contur : crestat, 1, r.contururi), null);
});
