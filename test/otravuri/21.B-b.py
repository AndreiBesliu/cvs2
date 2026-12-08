# Lista de otrăvuri a feliei 21.B↑b (ADR 0393 §1, §3): „prea îngust pentru freză”, deschiderea câmpului de lucru cu silueta frezei
# (coborârea CL, apoi suprafața lăsată C), grila de lucru, reducerea cu maximul și cererea `neajuns` a workerului CAM. Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


N = 'src/cam/neajuns.ts'
C = 'src/jobs/calculCam.ts'

o('N00', N, 'export type Silueta =', 'const NEFOLOSIT_N = 1;\nexport type Silueta =', 'u', 'martorul (trebuie să scape)')
o('N01', N, '      if (d > R) continue;', '      if (d >= R) continue;', 'u', 'marginea siluetei (|d| = R) lăsată afară')
o('N02', N, '      di.push(a); dj.push(b); h.push(urcare(f, d));', '      di.push(a); dj.push(b); h.push(0);', 'u',
  'silueta plată pentru orice freză (bila intră în colțuri)')
o('N03', N, '        const t = val(i, j) - s.h[k]!;', '        const t = val(i, j) + s.h[k]!;', 'u', 'coborârea adună silueta în loc s-o scadă')
o('N04', N, '        if (i < 0 || j < 0 || i >= nx || j >= ny) continue;', '        if (i < 0 || j < 0 || i >= nx || j >= ny) { cl = Infinity; break; }', 'u',
  'în afara grilei e un perete (freza nu mai poate ieși: fanta de la margine se închide)')
o('N05', N, '        if (t < C) C = t;', '        if (t > C || C === Infinity) C = t;', 'u', 'suprafața lăsată ia cea mai înaltă poziție, nu pe cea mai joasă')
o('N06', N, '      v[(j - j0) * nx + i] = C - val(i, j);', '      v[(j - j0) * nx + i] = C;', 'u', 'restul nu scade modelul')
o('N07', N, "  const val = (i: number, j: number): number => { const x = z[j * nx + i]!; return x === x ? x : 0; };",
  "  const val = (i: number, j: number): number => z[j * nx + i]!;", 'u', 'golul (NaN) nu e baza modelului')
o('N08', N, '      const x = v[j * nx + i]!, t = rand + Math.floor(i / q), y = x === x ? x : 0;',
  '      const x = v[j * nx + i]!, t = rand + Math.floor(i / q), y = x === x ? x : -Infinity;', 'u', 'reducerea sare golul (nu e baza)')
o('N09', N, '      if (y > z[t]!) z[t] = y;', '      if (y < z[t]! || z[t] === -Infinity) z[t] = y;', 'u', 'reducerea ia minimul blocului')
o('N10', N, '  let q = Math.max(1, Math.ceil(R / CELULE_PE_RAZA / c - 1e-9), Math.ceil(Math.sqrt((nx * ny) / CELULE_LUCRU) - 1e-9));',
  '  let q = Math.max(1, Math.ceil(Math.sqrt((nx * ny) / CELULE_LUCRU) - 1e-9));', 'u', 'grila de lucru nu ține seama de raza frezei')
o('N11', N, '  while (Math.ceil(nx / q) * Math.ceil(ny / q) > CELULE_LUCRU) q++;', '', 'u',
  'fără bucla care strânge grila (rotunjirea în sus a laturilor trece de plafon)')
o('N12', N, '    else for (let k = 0; k < v.length; k++) if (r[k]! < v[k]!) v[k] = r[k]!;', '    else v = r;', 'u',
  'cu mai multe freze, se ia restul ultimei, nu cel mai mic')
o('N13', N, '  const qa = j0 - r, qb = j1 + r, CL = new Float64Array(W * (qb - qa)).fill(-Infinity);',
  '  const qa = j0, qb = j1, CL = new Float64Array(W * (qb - qa + 2 * r)).fill(-Infinity);', 'u',
  'CL doar pe rândurile benzii (pozițiile de deasupra și de dedesubt lipsesc)')
o('C01', C, "    case 'neajuns': {\n      const v = restMinim(c);", "    case 'neajuns': {\n      const v = restMinim({ ...c, freze: c.freze.slice(0, 1) });", 'u',
  'workerul judecă doar prima freză')

SETURI = {
    'u': ['test/unit/neajuns.test.ts'],
}
E2E = []
