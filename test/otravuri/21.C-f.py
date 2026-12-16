# Lista de otrăvuri a reparațiilor recenziei lotului (ADR 0394; feliile 21.C↑f, 21.C↑g, 21.C↑h și mărunțișul 6): urechea
# feliei cel puțin Ø + 2, câte urechi încap pe o buclă mică, culoarul care se oprește înaintea altei insule (par-impar) și
# avertismentul urechilor care nu sunt „alese pe desen”. Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă,
# după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/cam/feliiPiese.ts'
C = 'src/cam/culoarFelie.ts'
J = 'src/cam/job.ts'

o('F00', F, 'export const latimeUrecheFelie', 'const NEFOLOSIT_F = 1;\nexport const latimeUrecheFelie', 'u', 'martorul (trebuie să scape)')
o('F01', F, 'Math.max(8, diametru + 2)', '8', 'u', 'urechea fixă de 8 mm, oricât de groasă ar fi freza')
o('F02', F, 'Math.max(8, diametru + 2)', 'Math.max(8, diametru)', 'u', 'urechea cât freza, fără punte (W − D = 0)')
o('F03', F, 'latime: W, grosime: Math.min(2, t / 2)', 'latime: 8, grosime: Math.min(2, t / 2)', 'u',
  'lățimea socotită, dar documentul scrie tot 8')
o('G01', F, 'for (let n = URECHI_FELIE; n > 0; n--) {', 'for (let n = URECHI_FELIE; n > URECHI_FELIE - 1; n--) {', 'u',
  'doar patru sau niciuna: vârful conului rămâne fără urechi')
o('G02', F, "const o = offsetInchis(contur, latura === 'interior' ? -diametru / 2 : diametru / 2);", "const o = offsetInchis(contur, latura === 'interior' ? -diametru : diametru);", 'u',
  'drumul frezei judecat prea larg (Ø în loc de Ø / 2): urechi care nu încap pe drumul adevărat')
o('G03', F, 'urecheCareNuIncape(P[j]!, latime, cs', 'urecheCareNuIncape(P[j]!, latime / 2, cs', 'u',
  'regula lucrării, cu jumătate din palier')
o('G04', F, '  return [];\n}\n\ntype P = {', '  return locuriUrechi(el);\n}\n\ntype P = {', 'u',
  'pe o buclă prea scurtă, tot patru urechi')
o('G05', F, '    for (const q of locuri) {\n      let j0 = -1, s0 = 0, d0 = Infinity;\n      for (const [j, b] of bucle.entries()) {\n        const x = proiectiePeBucla(b, aplica(m, q));',
  '    for (const q of locuri) {\n      let j0 = -1, s0 = 0, d0 = Infinity;\n      for (const [j, b] of bucle.entries()) {\n        const x = proiectiePeBucla(b, q);', 'u',
  'locurile duse pe drum fără matricea elementului')
o('H01', J, 'lungimeCuloar(c, { x: dx / d, y: dy / d }, raza, proprie, altele, L, { banda, dinauntru: golul })', 'L', 'u',
  'culoarul cât diagonala foii, peste celelalte insule')
o('H02', C, '    if (laAltele(p) < prag || (iesit && laProprie(p) < prag)) return Math.max(0, l - pas);',
  '    if (laAltele(p) < prag) return Math.max(0, l - pas);', 'c', 'culoarul intră înapoi în insula concavă a urechii')
o('H03', C, 'prag = raza + (o.banda ?? 0) + pas / 2,', 'prag = raza + (o.banda ?? 0),', 'c',
  'fără marginea de jumătate de pas: discul poate intra între doi pași')
o('H04', C, '(iesit && laProprie(p) < prag)) return Math.max(0, l - pas);', '(iesit && laProprie(p) < prag)) return l;', 'c',
  'culoarul se oprește cu un pas prea târziu')
o('H05', C, '    if (inRegiune(p, altele)) return 0;\n', '    if (altele.some((x) => inRegiune(p, [x]))) return 0;\n', 'c',
  'insulele citite pline, nu par-impar: un inel din jurul urechii o oprește pe loc')
o('H06', C, '    if (inRegiune(p, altele)) return 0;\n', '', 'c', 'urechea înăuntrul altei insule, departe de marginile ei, nu se vede')
o('H07', J, "&& !(taieturi[x.i]!.latura === 'interior' && golurile(x.c))", '', 'c2',
  'golurile insulei urechii, socotite ca altă insulă')
o('A01', J, "    for (const [i, t] of taieturi.entries()) {\n      if (t.instanta !== f.instanta || t.piesa !== f.piesa || t.tip !== 'profil' || (t.latura !== 'exterior' && t.latura !== 'interior') || !t.urechi || puncteAlese(t)) continue;",
  "    for (const [i, t] of [] as [number, Taietura][]) {\n      if (t.instanta !== f.instanta || t.piesa !== f.piesa || t.tip !== 'profil' || (t.latura !== 'exterior' && t.latura !== 'interior') || !t.urechi || puncteAlese(t)) continue;",
  'u', 'urechile neocrotite, fără avertisment')
o('A02', J, '      if (urechiNeocrotite.has(i)) continue;\n', '', 'u', 'avertismentul spus de două ori (o dată pe operație)')

SETURI = {
    'u': ['test/unit/felii.urechi.test.ts'],
    'c': ['test/unit/culoarFelie.test.ts', 'test/unit/felii.urechi.test.ts'],
    'c2': ['test/unit/culoarFelie.test.ts', 'test/unit/felii.urechi.test.ts', 'test/unit/felii.piese.test.ts'],
}
