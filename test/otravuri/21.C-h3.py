# Lista de otrăvuri a mărunțișurilor culoarului (ADR 0394, recenzia reparațiilor lotului, 15.12, constatările 3–5): contururile
# aceluiași element nu sunt altă insulă, culoarul oprit înainte de foaia întreagă se spune o dată pe tăietură, iar oprirea ține
# și banda în care degroșarea și finisarea țin freza sus (`src/cam/job.ts`, `src/cam/culoarFelie.ts`). Prinse de
# `felii.urechi.test.ts` (setul „u”). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
C = 'src/cam/culoarFelie.ts'

o('M00', J, 'const MARJA_URECHE_FELIE = 0.5;', 'const MARJA_URECHE_FELIE = 0.5;\nconst NEFOLOSIT_M = 1;', 'u', 'martorul (trebuie să scape)')
o('M01', J, "        : contururiPiesei.filter((x) => taieturi[x.i]!.idLume !== t.idLume && !(taieturi[x.i]!.latura === 'interior'",
  "        : contururiPiesei.filter((x) => x.i !== i && !(taieturi[x.i]!.latura === 'interior'", 'u',
  'doar tăietura însăși scoasă: al doilea profil al aceluiași contur e „altă insulă”, iar culoarele ies 0')
o('M02', J, 'raza, proprie, altele, L, { banda, dinauntru: golul })', 'raza, proprie, altele, L, { dinauntru: golul })', 'u',
  'fără bandă: discul se oprește la jumătate de pas de cealaltă insulă, iar freza rămâne sus pe marginea ei')
o('M03', C, 'prag = raza + (o.banda ?? 0) + pas / 2,', 'prag = raza + pas / 2,', 'u',
  'banda primită, dar necitită de culoar')
# „Banda fără adaosul degroșării” (M04) a scăpat: o poziție ridicată a frezei plate e acoperită de vecinele ei neridicate, deci
# adaosul nu schimbă nimic (măsurat și pe marginile înclinate, de la 1 la 6 mm); a ieșit din cod, iar banda e raza frezei.
o('M05', J, '        if (d > 1e-9 && l < L && !golul && !culoareOprite.has(i)) {', '        if (false) {', 'u',
  'culoarul oprit, fără avertisment')
o('M06', J, '        if (d > 1e-9 && l < L && !golul && !culoareOprite.has(i)) {', '        if (d > 1e-9 && l < L && !golul) {', 'u',
  'avertismentul spus de mai multe ori (o dată pe ureche și pe operație)')
o('M07', J, '        if (d > 1e-9 && l < L && !golul && !culoareOprite.has(i)) {', '        if (d > 1e-9 && l <= L && !golul && !culoareOprite.has(i)) {', 'u',
  'avertismentul și când culoarul ajunge la foaia întreagă')

SETURI = {
    'u': ['test/unit/felii.urechi.test.ts'],
}
