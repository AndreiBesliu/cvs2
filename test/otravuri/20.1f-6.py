# Lista de otrăvuri a feliei 20.1↑f-6 (reparațiile recenziei zonelor, 14.12.2026; ADR 0350): linia care pornește pe o latură,
# gruparea și degruparea care duc zona, rolurile. Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ZR = 'src/cam/zonaRelief.ts'
ZM = 'src/model/zonaMutata.ts'
GR = 'src/model/grupare.ts'
DG = 'src/model/degrupare.ts'
UL = 'src/model/urechiLocuri.ts'
RO = 'src/model/rol.ts'
RP = 'src/model/rolPersonal.ts'

o('Z00', ZR, "  const tol = TOL_MARGINE * Math.sqrt(d2), t: number[] = [], pe: Array<readonly [number, number]> = [];",
  "  const tol = TOL_MARGINE * Math.sqrt(d2), t: number[] = [],  pe: Array<readonly [number, number]> = [];", 'unit', 'martorul: un spațiu (trebuie să scape)')
o('Z01', ZR, "      if ((s1 > 0) === (s2 > 0)) continue;", "      if ((s1 >= 0) === (s2 >= 0)) continue;", 'unit', 'vârful de pe dreaptă de partea cealaltă (practic echivalentă: dreapta împinsă în partea cealaltă)')
o('Z02', ZR, "  for (let k = 0; k + 1 < t.length; k += 2) iv.push([t[k]!, t[k + 1]!]);",
  "  for (let k = 1; k + 1 < t.length; k += 2) iv.push([t[k]!, t[k + 1]!]);", 'unit', 'paritatea pornită greșit')
o('Z03', ZR, "        pe.push(u < v ? [u, v] : [v, u]);", "        pe.push([u, v]);", 'unit', 'latura de-a lungul liniei, în sensul ei')
o('Z04', ZR, "  for (const [u, v] of uneste([...iv, ...pe])) {", "  for (const [u, v] of uneste([...iv])) {", 'unit', 'latura de-a lungul liniei nu e margine')
o('Z05', ZR, "    const p = Math.max(0, u), q = Math.min(1, v);", "    const p = Math.max(0, u), q = Math.min(1, v + 0.01);", 'unit', 'intervalul trece de capătul liniei')
o('Z06', ZR, "      if (Math.abs(s1) <= tol) s1 = 0;", "", 'unit', 'vârful pe dreaptă nu e prins')
o('Z07', UL, "    o = { ...o, zona: { ...o.zona, noduri: o.zona.noduri.map((n) => redenumite.get(n) ?? n) } };", "", 'unit', 'zona „vectori” nu se redenumește')
o('Z08', GR, "      const m = operatiePrin(o, radacina.matrice);", "      const m = operatiePrin(o, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });", 'unit', 'gruparea nu mută dreptunghiul zonei')
o('Z09', DG, "      if (!eIdentitate(c.matrice)) x = inv === null ? null : operatiePrin(o, inv);", "", 'unit', 'degruparea nu mută dreptunghiul zonei')
o('Z10', DG, "    if (copii.size > 1) return 'zona';\n  }\n  // Cu grupul", "  }\n  // Cu grupul", 'unit', 'degruparea lasă zona pe alt copil')
o('Z11', ZM, "  const [p1, p3] = m.a * m.d - m.b * m.c < 0 ? [P(0, h), P(w, 0)] : [P(w, 0), P(0, h)];",
  "  const [p1, p3] = [P(w, 0), P(0, h)];", 'unit', 'oglindirea nu întoarce laturile')
o('Z12', ZM, "  if (Math.abs(ux * vx + uy * vy) > 1e-9 * W * H || ux * vy - uy * vx <= 0) return null;", "", 'unit', 'paralelogramul trece drept dreptunghi')
o('Z13', ZM, "  if (g < 0) g += 360;", "", 'unit', 'unghiul negativ, în afara ușii')
o('Z14', RO, "    ...(fin.zona === undefined ? {} : { zona: structuredClone(fin.zona) }),\n", "", 'unit', 'degroșarea „Relief 3D” fără zonă')
o('Z15', RP, "  const { despartire: _d, rang: _r, zona: _z, ...v } = o;", "  const { despartire: _d, rang: _r, ...v } = o; const _z = 0;", 'unit', 'zona intră în operația-model')
o('Z16', RP, "    const { despartire: _d, zona: _z, ...v } = cuGoluri", "    const _z = 0; const { despartire: _d, ...v } = cuGoluri", 'unit', 'zona rolului vechi ajunge pe piesă')

o('Z17', RP, "    const zona = (x.tip === 'finisare' || x.tip === 'degrosare') && vechi?.zona ? { zona: structuredClone(vechi.zona) } : {};",
  "    const zona = {};", 'unit', 'rolul personalizat șterge zona piesei (f-7)')
o('Z18', RP, "  const { id: _i, tip: _t, noduri: _n, latura: _l, despartire: _d, rang: _r, zona: _z, ...v } = faraNumere",
  "  const _z = 0; const { id: _i, tip: _t, noduri: _n, latura: _l, despartire: _d, rang: _r, ...v } = faraNumere", 'unit', 'cheia rolului ține zona (f-7)')
o('Z19', DG, "      if (x === null) return 'zona-forma';", "      if (x === null) return 'zona';", 'unit', 'degruparea: motivul vectorilor la un dreptunghi strâmb (f-7)')

SETURI = {
    'unit': ['test/unit/zonaRelief.margini.test.ts', 'test/unit/zonaRelief.test.ts', 'test/unit/zona.grupare.test.ts', 'test/unit/zona.roluri.test.ts'],
}
E2E = []
