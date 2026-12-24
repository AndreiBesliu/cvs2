# Lista de otrăvuri a feliei 20.1↑b (3D din modele: nucleul `src/model3d/`, ADR 0350, ADR 0351), 29.11.2026, alese de autor:
# rețeaua canonică (−0, nefinitele, degeneratele, octeții, amprenta), cititorul STL (binarul după mărime, decalajul
# normalei, „solid”, rândurile `vertex`, multiplul de 3, plafoanele, niciun triunghi rămas), așezarea (unitatea, fețele,
# tura, ordinea și sensul unghiurilor, oglindirea, scara, mutarea, validarea), grila și câmpul conservativ (rotunjirea în
# sus, celulele de pe muchie, tăierea, golul, benzile) și calculul workerului (refuzurile, banda, cutia).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit, într-o clonă.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RE = 'src/model3d/retea.ts'
ST = 'src/model3d/stl.ts'
AS = 'src/model3d/asezare.ts'
CA = 'src/model3d/camp.ts'
CM = 'src/jobs/calculModel.ts'

# ── Rețeaua canonică ────────────────────────────────────────────────────────────────────────────────────────────────
o('R01', RE, '    for (let q = 0; q < 9; q++) T[d + q] = T[o + q]! + 0;', '    for (let q = 0; q < 9; q++) T[d + q] = T[o + q]!;', 'nucleu', '−0 rămâne −0')
o('R02', RE, '      if (v !== v || v === Infinity || v === -Infinity) { bun = false; break; }', '      if (v !== v) { bun = false; break; }', 'nucleu',
  'infinitul rămâne în rețea')
o('R03', RE, '    if (uy * wz - uz * wy === 0 && uz * wx - ux * wz === 0 && ux * wy - uy * wx === 0) continue;',
  '    if (uy * wz - uz * wy === 0 && uz * wx - ux * wz === 0) continue;', 'nucleu', 'degenerat judecat doar pe două componente')
o('R04', RE, '    if (uy * wz - uz * wy === 0 && uz * wx - ux * wz === 0 && ux * wy - uy * wx === 0) continue;', '', 'nucleu',
  'triunghiurile degenerate rămân')
o('R05', RE, '  d.setUint32(4, T.length / 9, true);', '  d.setUint32(4, T.length / 3, true);', 'nucleu', 'numărul vârfurilor în locul triunghiurilor')
o('R06', RE, '  for (let k = 0; k < T.length; k++) d.setFloat32(8 + 4 * k, T[k]!, true);', '  for (let k = 0; k < T.length; k++) d.setFloat32(8 + 4 * k, T[k]!, false);',
  'nucleu', 'numerele big-endian')
o('R07', RE, '  o[0] = 0x43; o[1] = 0x56; o[2] = 0x4d; o[3] = 0x31;', '  o[0] = 0x43; o[1] = 0x56; o[2] = 0x4d; o[3] = 0x32;', 'nucleu', '„CVM2” în antet')
o('R08', RE, '      if (v > max[q]!) max[q] = v;\n    }\n  }\n  return { min, max };', '      if (v >= max[q]!) max[q] = v + 1;\n    }\n  }\n  return { min, max };',
  'nucleu', 'cutia rețelei umflată')

# ── Cititorul STL ───────────────────────────────────────────────────────────────────────────────────────────────────
o('S01', ST, '        const de = 84 + 50 * k + 12;', '        const de = 84 + 50 * k;', 'nucleu', 'normala citită ca vârf')
o('S02', ST, '    if (84 + 50 * n === octeti.length) {', '    if (84 + 50 * n <= octeti.length) {', 'nucleu', 'un binar cu octeți în plus trece drept binar')
o('S03', ST, "  if (!incepe(o, i, SOLID) || (i + 5 < o.length && CUVANT(o[i + 5]!))) return { ok: false, motiv: 'format' };",
  "  if (!incepe(o, i, SOLID)) return { ok: false, motiv: 'format' };", 'nucleu', '„solidul” trece drept „solid”')
o('S04', ST, '      if (cate === 3) {', '      if (cate >= 3) {', 'nucleu', 'un rând vertex cu patru numere e luat')
o('S05', ST, "  if (numere === 0 || numere % 9 !== 0) return { ok: false, motiv: 'format' };", "  if (numere === 0) return { ok: false, motiv: 'format' };", 'nucleu',
  'vârfurile care nu fac triunghiuri trec')
o('S06', ST, "  if (m === 0) return { ok: false, motiv: 'fara-triunghiuri' };", '', 'nucleu', 'o rețea fără triunghiuri trece')
o('S07', ST, "      if (n > maxim) return { ok: false, motiv: 'prea-mare', triunghiuri: n };", '', 'nucleu', 'plafonul triunghiurilor, la binar')
o('S08', ST, "  if (numere / 9 > maxim) return { ok: false, motiv: 'prea-mare' };", '', 'nucleu', 'plafonul triunghiurilor, la ASCII')
o('S09', ST, "  if (octeti.length > (plafoane.octetiMaximi ?? OCTETI_MAXIMI)) return { ok: false, motiv: 'prea-mare' };", '', 'nucleu', 'plafonul octeților')
o('S10', ST, '    while (sf < o.length && o[sf] !== 0x0a && o[sf] !== 0x0d) sf++;', '    while (sf < o.length && o[sf] !== 0x0a) sf++;', 'nucleu',
  'rândurile despărțite doar de CR nu se mai văd')
o('S11', ST, '  let i = o[0] === 0xef && o[1] === 0xbb && o[2] === 0xbf ? 3 : 0;', '  let i = 0;', 'nucleu', 'BOM-ul nu se sare')
o('S12', ST, '    if (incepe(o, p, VERTEX) && p + 6 < sf && SPATIU(o[p + 6]!)) {', '    if (incepe(o, p, VERTEX)) {', 'nucleu', '„vertexa” trece drept „vertex”')

# ── Așezarea ────────────────────────────────────────────────────────────────────────────────────────────────────────
o('A01', AS, 'export const UNITATI = { mm: 1, inch: 25.4, cm: 10, m: 1000 } as const;', 'export const UNITATI = { mm: 1, inch: 25, cm: 10, m: 1000 } as const;',
  'nucleu', 'inch de 25 mm')
o('A02', AS, "    case 'jos': x = ux; y = -uy; z = -uz; break;", "    case 'jos': x = ux; y = uy; z = -uz; break;", 'nucleu', 'fața de jos ca oglindire (nu rotație)')
o('A03', AS, "    case 'fata': x = ux; y = uz; z = -uy; break;", "    case 'fata': x = ux; y = -uz; z = uy; break;", 'nucleu', 'față și spate încurcate')
o('A04', AS, "    case 'dreapta': x = -uz; y = uy; z = ux; break;", "    case 'dreapta': x = uz; y = uy; z = -ux; break;", 'nucleu', 'dreapta și stânga încurcate')
o('A05', AS, '  for (let q = 0; q < p.tura; q++) { const t = x; x = -y; y = t; }', '  for (let q = 0; q < p.tura; q++) { const t = x; x = y; y = -t; }', 'nucleu',
  'tura în sensul acelor de ceas')
o('A06', AS, '  if (p.rx !== null) { const s = p.rx[0], c = p.rx[1], t = y * c - z * s; z = y * s + z * c; y = t; }',
  '  if (p.rx !== null) { const s = p.rx[0], c = p.rx[1], t = y * c + z * s; z = -y * s + z * c; y = t; }', 'nucleu', 'rotația în jurul lui X pe dos')
o('A07', AS, '  if (p.ry !== null) { const s = p.ry[0], c = p.ry[1], t = x * c + z * s; z = -x * s + z * c; x = t; }',
  '  if (p.ry !== null) { const s = p.ry[0], c = p.ry[1], t = x * c - z * s; z = x * s + z * c; x = t; }', 'nucleu', 'rotația în jurul lui Y pe dos')
o('A08', AS, '  if (p.rz !== null) { const s = p.rz[0], c = p.rz[1], t = x * c - y * s; y = x * s + y * c; x = t; }\n  if (p.oglX) x = -x;',
  '  if (p.oglX) x = -x;\n  if (p.rz !== null) { const s = p.rz[0], c = p.rz[1], t = x * c - y * s; y = x * s + y * c; x = t; }', 'nucleu',
  'oglindirea pe X înaintea rotației în jurul lui Z')
o('A09', AS, '  if (p.oglY) y = -y;\n', '', 'nucleu', 'oglindirea pe Y ignorată')
o('A10', AS, '  out[o] = x * p.sx; out[o + 1] = y * p.sy; out[o + 2] = z * p.sz;', '  out[o] = x * p.sx; out[o + 1] = y * p.sy; out[o + 2] = z * p.sy;', 'nucleu',
  'scara pe Z luată de la Y')
o('A11', AS, '    for (let q = 0; q < 3; q++) out[k + q] = out[k + q]! - c.min[q]! + 0;', '    for (let q = 0; q < 2; q++) out[k + q] = out[k + q]! - c.min[q]! + 0;',
  'nucleu', 'rețeaua nu se mută pe Z')
o('A12', AS, 'const rot = (g: number): readonly [number, number] | null => (g === 0 ? null : sinCosD((g * PI) / 180));',
  'const rot = (g: number): readonly [number, number] | null => (g === 0 ? null : sinCosD(g));', 'nucleu', 'unghiul luat în radiani')
o('A13', AS, "  if (a.tura !== undefined && ![0, 1, 2, 3].includes(a.tura)) return 'tura';\n", '', 'nucleu', 'tura nevalidată')
o('A14', AS, '!Number.isFinite(s) || !(s > 0)))', '!Number.isFinite(s) || !(s >= 0)))', 'nucleu', 'scara 0 primită')
o('A15', AS, '!Number.isFinite(g) || Math.abs(g) > UNGHI_MAXIM))', '!Number.isFinite(g)))', 'nucleu', 'unghiul fără margine')

# ── Grila și câmpul ─────────────────────────────────────────────────────────────────────────────────────────────────
o('C01', CA, '  return { nx: Math.max(1, Math.ceil(marime[0] / c)), ny: Math.max(1, Math.ceil(marime[1] / c)) };',
  '  return { nx: Math.max(1, Math.round(marime[0] / c)), ny: Math.max(1, Math.round(marime[1] / c)) };', 'nucleu', 'grila rotunjită, nu în sus')
o('C02', CA, "  if (!(c >= CELULA_MINIMA && c <= CELULA_MAXIMA)) return 'celula';", "  if (c < CELULA_MINIMA || c > CELULA_MAXIMA) return 'celula';", 'nucleu',
  'celula NaN primită')
o('C03', CA, 'g.nx > LATURA_MAXIMA || g.ny > LATURA_MAXIMA ||', 'g.nx > LATURA_MAXIMA ||', 'nucleu', 'latura pe Y fără plafon')
o('C04', CA, '  if (!(f < v)) return f;\n  U32[0]', '  if (!(f < v) || true) return f;\n  U32[0]', 'nucleu', 'rotunjirea la cel mai apropiat Float32 (și în jos)')
o('C05', CA, '  U32[0] = f > 0 ? U32[0]! + 1 : f < 0 ? U32[0]! - 1 : 1;', '  U32[0] = f > 0 ? U32[0]! + 1 : f < 0 ? U32[0]! + 1 : 1;', 'nucleu',
  'numerele negative rotunjite în jos')
o('C06', CA, '  if (j * c >= v) j--;\n  if ((j + 1) * c < v) j++;', '  if ((j + 1) * c < v) j++;', 'nucleu',
  'celula de dinaintea unei muchii nu mai ia peretele de pe muchie')
o('C07', CA, '  if ((j + 1) * c <= v) j++;\n  if (j * c > v) j--;', '  if (j * c >= v) j--;', 'nucleu', 'celula de după o muchie nu mai ia peretele de pe muchie')
o('C08', CA, '    const ia = semn * (va - lim) >= 0, ib = semn * (vb - lim) >= 0;', '    const ia = semn * (va - lim) > 0, ib = semn * (vb - lim) > 0;', 'nucleu',
  'pătratul deschis: ce e exact pe latură se pierde')
o('C09', CA, '        for (let k = 1; k < m; k++) if (E[3 * k + 2]! > z) z = E[3 * k + 2]!;', '        for (let k = 1; k < m; k++) if (E[3 * k + 2]! < z) z = E[3 * k + 2]!;',
  'nucleu', 'minimul bucății în locul maximului')
o('C10', CA, '        if (!(v[rand + i]! >= z)) v[rand + i] = susFloat32(z);', '        v[rand + i] = susFloat32(z);', 'nucleu', 'ultimul triunghi câștigă, nu cel mai înalt')
o('C11', CA, '        let z = E[2]!;', '        let z = (C[2]! + C[5]! + C[8]!) / 3;', 'nucleu', 'cota din fâșia rândului, nu din celulă')
o('C13', CA, '  const v = new Float32Array(nx * (j1 - j0)).fill(NaN), ox', '  const v = new Float32Array(nx * (j1 - j0)), ox', 'nucleu', 'golul e 0, nu NaN')
o('C14', CA, '  for (let o = 0; o < T.length; o += 9) {\n    for (let q = 0; q < 3; q++) {\n      punctAsezat(p, T[o + 3 * q]!, T[o + 3 * q + 1]!, T[o + 3 * q + 2]!, A, 3 * q);\n      A[3 * q] = A[3 * q]! - ox + 0; A[3 * q + 1] = A[3 * q + 1]! - oy + 0; A[3 * q + 2] = A[3 * q + 2]! - oz + 0;', '  for (let o = 0; o < T.length; o += 9) {\n    for (let q = 0; q < 3; q++) {\n      punctAsezat(p, T[o + 3 * q]!, T[o + 3 * q + 1]!, T[o + 3 * q + 2]!, A, 3 * q);\n      A[3 * q] = A[3 * q]! - ox + 0; A[3 * q + 1] = A[3 * q + 1]! - oy + 0; A[3 * q + 2] = A[3 * q + 2]! + 0;', 'nucleu', 'câmpul nu scade baza cutiei')
o('C16', CA, '      const i0 = Math.max(ia, prima(sx, c)), i1 = Math.min(ib, ultima(dx, c)), rand = (j - j0) * nx;',
  '      const i0 = Math.max(ia, prima(sx, c)), i1 = Math.min(ib, ultima(dx, c)), rand = j * nx;', 'nucleu', 'rândul benzii socotit de la 0')

# ── Calculul workerului ─────────────────────────────────────────────────────────────────────────────────────────────
# 3.Bs (23.12): mutată pe codul de azi (ad8c96bb3: refuzul workerului poartă felul cererii, `tip: c.tip`, nu doar 'camp')
o('W01', CM, "  if (rauA !== null) return { raspuns: { tip: c.tip, ok: false, motiv: rauA }, transfer: [] };\n", '', 'nucleu', 'așezarea nevalidată în worker')
# 3.Bs (23.12): mutată pe codul de azi (ad8c96bb3: refuzul workerului poartă felul cererii, `tip: c.tip`, nu doar 'camp')
o('W02', CM, "  if (rauG !== null) return { raspuns: { tip: c.tip, ok: false, motiv: rauG }, transfer: [] };\n", '', 'nucleu', 'grila nevalidată în worker')
o('W03', CM, 'c.j0 < c.j1 && c.j1 <= g.ny)', 'c.j0 < c.j1)', 'nucleu', 'banda peste capătul grilei')
o('W04', CM, '      cutie: cutieRetea(r.T),', '      cutie: { min: [0, 0, 0], max: [0, 0, 0] },', 'nucleu', 'cutia rețelei netrimisă')
o('W05', CM, 'scoase: r.scoase, fel: r.fel,', 'scoase: 0, fel: r.fel,', 'nucleu', 'triunghiurile scoase nenumărate')

SETURI = {
    'nucleu': ['test/unit/model3d.nucleu.test.ts', 'test/unit/model3d.corpus.test.ts'],
}
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): C14.
