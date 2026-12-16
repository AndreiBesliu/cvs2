# Lista de otrăvuri a feliei 21.C↑l (ADR 0394, întrebarea 8, b, „Urechi pe orice gol”; linia 3D): golurile feliei primesc urechi
# la locuri alese, în dreptul urechilor insulelor din ele (normala mediată a insulei, până la gol), altfel la distanțe egale pe
# drumul dinăuntru, cu regula lucrării; degroșarea și finisarea le ocolesc, cu culoarul prin gol (`lungimeCuloar`, `dinauntru`).
# Fișierele: `src/cam/feliiPiese.ts`, `src/cam/culoarFelie.ts`, `src/cam/job.ts`. Seturile: „d” (`felii.desprinse.test.ts`, cu
# judecata independentă a simulatorului din oracole), „u” (`felii.urechi.test.ts`), „c” (`culoarFelie.test.ts`), „p”
# (`felii.piese.test.ts`). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/cam/feliiPiese.ts'
C = 'src/cam/culoarFelie.ts'
J = 'src/cam/job.ts'

o('L00', F, 'export function urechiGol(', 'const NEFOLOSIT_L = 1;\nexport function urechiGol(', 'u',
  'martorul (trebuie să scape)')
o('L01', F, "        urechi: g.latura === 'exterior' || g.latura === 'interior'", "        urechi: g.latura === 'exterior'", 'd',
  'golul fără urechi, ca înainte: tot ce e în el cade, cu tot cu cupola')
o('L02', F, '  if (insule.every((i) => i.locuri.length === 0)) return urechiCareIncap(gol, m, diametru, latime, \'interior\');',
  '  if (true) return urechiCareIncap(gol, m, diametru, latime, \'interior\');', 'u',
  'golul ignoră insulele: urechile lui la distanțe egale, nu în dreptul urechilor cupolei')
o('L03', F, '  if (L > 1e-9) {\n    let n = { x: -dy / L, y: dx / L };', '  if (L < 0) {\n    let n = { x: -dy / L, y: dx / L };', 'u',
  'urechea golului în punctul lui cel mai apropiat, nu pe normala mediată: pe golul în trepte, deviază',
  )
o('L04', F, '    if (inRegiune({ x: q0.x + 1e-3 * n.x, y: q0.y + 1e-3 * n.y }, [poli])) n = { x: -n.x, y: -n.y };', '', 'u',
  'normala neîntoarsă spre afară: raza trece prin insulă și dă pe peretele opus al golului')
o('L05', F, "  const o = offsetInchis(contur, latura === 'interior' ? -diametru / 2 : diametru / 2);", '  const o = offsetInchis(contur, diametru / 2);', 'u',
  'urechile unui gol fără insule judecate pe drumul de afară (mai lung): încap prea multe')
o('L06', F, '    for (let k = urecheCareNuIncape(P[j]!, latime, ks.map((x) => x.s)); k >= 0 && ks.length > 0;',
  '    for (let k = urecheCareNuIncape(P[j]!, latime, ks.map((x) => x.s)); false && k >= 0 && ks.length > 0;', 'u',
  'urechile golului prea apropiate rămân: lucrarea ar refuza profilul')
o('L07', J, "      if (t.instanta !== f.instanta || t.piesa !== f.piesa || t.tip !== 'profil' || (t.latura !== 'exterior' && t.latura !== 'interior') || !t.urechi) continue;",
  "      if (t.instanta !== f.instanta || t.piesa !== f.piesa || t.tip !== 'profil' || t.latura !== 'exterior' || !t.urechi) continue;", 'd',
  'urechile golului neocrotite: degroșarea coboară lemnul lor la piele, pe golurile late')
o('L08', C, '    if (o.dinauntru) return inRegiune(p, [proprie]) ? distantaLaContur(p, proprie) : 0;\n', '', 'c',
  'culoarul golului citit ca al unei insule: nu se mai oprește la peretele opus')
o('L09', C, '  if (o.dinauntru && !inRegiune(c, [proprie])) return 0;\n', '', 'c',
  'culoarul unei urechi din afara golului pleacă prin piesă')
o('L10', J, '        if (d > 1e-9 && l < L && !golul && !culoareOprite.has(i)) {', '        if (d > 1e-9 && l < L && !culoareOprite.has(i)) {', 'u',
  'avertismentul „foaia întreagă” și pentru culoarul golului, care se oprește mereu')
o('L11', J, "        ? contururiPiesei.filter((x) => taieturi[x.i]!.idLume !== t.idLume && golurile(x.c)).map((x) => x.c)",
  "        ? contururiPiesei.filter((x) => taieturi[x.i]!.idLume !== t.idLume).map((x) => x.c)", 'd',
  'la un gol, toate contururile piesei sunt „alte insule” (și conturul de afară al inelului): culoarul golului nu mai pleacă')
o('L12', F, "    const exterioare = [...locuri.keys()], goluri = grupe.filter((g) => g.latura === 'interior').flatMap((g) => g.noduri);",
  "    const exterioare: string[] = [], goluri = grupe.filter((g) => g.latura === 'interior').flatMap((g) => g.noduri);", 'u',
  'nicio insulă găsită în gol: urechile golului la distanțe egale, nu în dreptul cupolei')

SETURI = {
    'd': ['test/unit/felii.desprinse.test.ts'],
    'u': ['test/unit/felii.urechi.test.ts'],
    'c': ['test/unit/culoarFelie.test.ts'],
    'p': ['test/unit/felii.piese.test.ts'],
}
