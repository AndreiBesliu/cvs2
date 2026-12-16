# Lista de otrăvuri a feliei 21.C↑e (ADR 0394, întrebarea 7, a): degroșarea și finisarea unei felii nu ating locurile urechilor
# conturului. Urechea e, pentru CAM-ul reliefului, un culoar (segmentul de la drumul frezei spre afară, cu raza în jur) pe care
# traseul nu-l coboară sub vârful urechii. Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/cam/reliefFinisare.ts'
J = 'src/cam/job.ts'
F = 'src/cam/feliiPiese.ts'

o('E00', R, 'export function distSegmente(', 'const NEFOLOSIT_E = 1;\nexport function distSegmente(', 'u', 'martorul (trebuie să scape)')
# Ancorele lui E01 și E07, mutate în 21.C↑j (distanța e în `distantaUreche`; urechile întorc și întrebările lui 21.C↑i).
o('E01', R, 'distSegmente(ux, uy, vx, vy, ax, ay, bx, by)', 'distPunctSegment(ux, uy, ax, ay, bx, by)', 'u',
  'doar cilindrul de la capăt, nu culoarul')
o('E02', R, 'u.z - urcare(so.cota, w) + so.ridicare', 'u.z - urcare(so.cota, w)', 'u', 'degroșarea nu lasă adaosul peste ureche')
o('E03', R, '    if (w <= R) m = Math.max(m, u.z', '    if (w <= R / 2) m = Math.max(m, u.z', 'u', 'urechea ocolită doar pe jumătate din raza frezei')
o('E04', R, 'const cota: Cota = obst.length === 0 ? cota0 :', 'const cota: Cota = true ? cota0 :', 'fp',
  'cotele socotite pe loc nu știu de urechi')
o('E05', R, '    if (v > z[i]!) z[i] = v;', '    if (v > z[i]! + 1e9) z[i] = v;', 'u', 'cotele date (bazinul cotelor) nu știu de urechi')
o('E06', R, '  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;\n', '', 'u',
  'un segment care trece peste culoar, judecat doar după capete')
o('E07', J, '    if (!f.reliefuri.some((r) => r.forma.felie !== undefined)) return { obstacole: [], intrebari };', '    return { obstacole: [], intrebari };', 'fp',
  'nicio ureche dată reliefului')
# Ancorele lui E08 și E09, mutate în 21.C↑h (culoarul are acum lungimea `l`, din `lungimeCuloar`).
o('E08', J, 'x2: c.x + (dx / d) * l, y2: c.y + (dy / d) * l, ', '', 'p', 'cilindrul, fără culoarul spre foaie')
o('E09', J, 'x2: c.x + (dx / d) * l, y2: c.y + (dy / d) * l', 'x2: c.x - (dx / d) * l, y2: c.y - (dy / d) * l', 'fp',
  'culoarul spre piesă, nu spre foaie')
o('E10', J, 'const raza = t.urechi.latime / 2 + t.scula.diametru / 2 + MARJA_URECHE_FELIE', 'const raza = t.urechi.latime / 4', 'p',
  'culoarul mai îngust decât puntea')
o('E11', J, 'z = -(grosime - t.urechi.grosime)', 'z = -(grosime - t.urechi.grosime / 2)', 'fp', 'vârful urechii la jumătate')
o('E12', F, "grosime: Math.min(2, t / 2), mod: 'alese'", "grosime: Math.min(2, t / 2), mod: 'egale'", 'fp',
  'urechile la distanțe egale, deci nimic nu le ocolește')
o('E13', F, 'let s = ((k + 0.5) * P) / n, j = 0;', 'let s = (k * P) / n, j = 0;', 'f', 'locurile urechilor de la vârful 0, nu la jumătatea pasului')
o('E14', F, 'grosime: Math.min(2, t / 2)', 'grosime: Math.min(0.5, t / 2)', 'fp', 'urechile de 0,5 mm, cât pielea')

SETURI = {
    'u': ['test/unit/reliefFinisare.urechi.test.ts'],
    'f': ['test/unit/felii.piese.test.ts'],
    'p': ['test/unit/placa21.test.ts'],
    'fp': ['test/unit/felii.piese.test.ts', 'test/unit/placa21.test.ts'],
}
