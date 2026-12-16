# Lista de otrăvuri a feliei 21.C↑i (ADR 0394, discul urechii peste altă insulă a feliei): lemnul lăsat de urechile unei tăieturi
# pe celelalte insule se măsoară pe programul ieșit (suprafața cu toate urechile față de cea fără urechile tăieturii), doar pe
# operațiile care dau suprafața, la cel puțin o celulă înăuntrul insulei, și se spune o dată pe tăietură și insulă, rotunjit în
# sus; programul rămâne octet cu octet (`src/cam/job.ts`, `src/cam/reliefFinisare.ts`; setul „u”, `felii.urechi.test.ts`).
# Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


J = 'src/cam/job.ts'
R = 'src/cam/reliefFinisare.ts'

o('I00', J, 'const PAS_MASURA_URECHI = 0.25;', 'const PAS_MASURA_URECHI = 0.25;\nconst NEFOLOSIT_I = 1;', 'u', 'martorul (trebuie să scape)')
o('I01', J, "const masoara = fin.length === 0 || f.operatie.tip === 'finisare';", 'const masoara = true;', 'u',
  'măsurat și pe degroșare, deși finisarea o taie: lemnul spus e al degroșării ridicate')
o('I02', J, "const masoara = fin.length === 0 || f.operatie.tip === 'finisare';", 'const masoara = false;', 'u',
  'nimic măsurat: lemnul de pe inel nu se spune')
o('I03', J, '                if (alteleDisc.some((k) => distantaLaContur({ x, y }, k) < celula)) continue;\n', '', 'u',
  'fără marginea de o celulă: piciorul peretelui de pe conturul insulei se spune ca lemn peste model')
o('I04', J, 'urechi: urechiT', 'urechi: []', 'u', 'fără urechile tăieturii: suprafața comparată cu ea însăși, nimic de spus')
o('I05', R, 'celelalte = obst.filter((_, k) => !scoase.has(k));', 'celelalte: ObstacolRelief[] = [];', 'u',
  'comparată cu suprafața fără nicio ureche: lemnul urechilor insulei însăși intră în socoteală')
o('I06', J, 'ajunge = raza + 2 * banda;', 'ajunge = raza;', 'u', 'fără urma frezei: punctele de lângă disc nu se judecă')
o('I07', J, 'const PRAG_LEMN_URECHI = 0.01;', 'const PRAG_LEMN_URECHI = 1;', 'u', 'pragul prea mare: lemnul de 0,5 mm nu se spune')
o('I08', R, 'm = Math.max(m, sc - sf);\n    }\n    return m;', 'm = Math.max(m, sf - sc);\n    }\n    return m;', 'u',
  'diferența întoarsă: lemnul iese zero')
o('I09', R, '            const h = urcare(f, d);\n            sf = Math.min', '            const h = 0;\n            sf = Math.min', 'u',
  'freza socotită plată: suprafața bilei greșită')
o('I10', R, "        toate.push({ ...l, z: cuObstacole(l.z, l.x, l.y, obst, so) });", '        toate.push(l);', 'u',
  'cu măsura cerută, urechile uitate în program: programul se schimbă')

SETURI = {
    'u': ['test/unit/felii.urechi.test.ts'],
}
