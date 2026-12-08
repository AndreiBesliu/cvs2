# Lista de otrăvuri a feliei 21.B↑c-2 (recenzia 48058245978 a lui 21.B↑c): modelele de judecat (fiecare loc o dată, cu de câte
# ori e pus pe foaie), cheia lor (cu numărul T al frezelor și cu instanțele) și suma numerelor pe instanțe (setul „u”); apoi, pe
# aplicația construită, banda cu T-ul nou, numerele dublate de „+1” și exportul cu analiza pornită (setul „e2e”). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/inaccesibileCalcul.ts'
M = 'src/app/inaccesibileModel.ts'
V = 'src/app/Vedere3D.tsx'

o('W00', C, '/** Codurile măștii (valorile texturii, citite de shader). */', 'const NEFOLOSIT_W = 1;\n/** Codurile măștii (valorile texturii, citite de shader). */', 'u',
  'martorul (trebuie să scape)')
o('W01', C, 'x.r.s, x.ori, x.freze, x.vazute]', 'x.r.s, x.ori, x.freze]', 'u', 'cheia fără frezele de pe bandă: alt T nu reia nimic (recenzia, 2)')
o('W02', C, 'x.r.s, x.ori, x.freze, x.vazute]', 'x.r.s, x.freze, x.vazute]', 'u', 'cheia fără numărul instanțelor: „+1” nu reia nimic')
o('W03', C, '    ariaAscunsa += x.numere.ariaAscunsa * x.ori;', '    ariaAscunsa += x.numere.ariaAscunsa;', 'u', 'aria ascunsă, o dată pe model (recenzia, 3)')
o('W04', C, '    volumAscuns += x.numere.volumAscuns * x.ori;', '    volumAscuns += x.numere.volumAscuns;', 'u', 'volumul ascuns, o dată pe model')
o('W05', C, '    ariaIngusta += x.numere.ariaIngusta * x.ori;', '    ariaIngusta += x.numere.ariaIngusta;', 'u', 'aria îngustă, o dată pe model')
o('W06', C, '    ariaNejudecata += x.numere.ariaNejudecata * x.ori;', '    ariaNejudecata += x.numere.ariaNejudecata;', 'u', 'aria nejudecată, o dată pe model')
o('W07', C, '    ori.set(r.slot, n + 1);', '    ori.set(r.slot, 1);', 'u', 'instanțele nenumărate')
o('W08', C, '    if (x.pas !== null) pas = Math.max(pas ?? 0, x.pas);', '    if (x.pas !== null) pas = x.pas;', 'u', 'pasul spus e al ultimului model, nu cel mai mare')
o('W09', C, "    if (r.fel !== 'model') continue;\n    const n = ori.get(r.slot) ?? 0;", '    const n = ori.get(r.slot) ?? 0;', 'u',
  'reliefurile judecate ca modele')

o('F01', V, '          parti.push({ numere: vechi.numere, ori, vazute, pas: vechi.pas });', '          parti.push({ numere: vechi.numere, ori: 1, vazute, pas: vechi.pas });', 'e2e',
  'masca ținută numărată o dată, oricâte instanțe')
o('F02', V, '        parti.push({ numere: x.numere, ori, vazute, pas: x.pas });', '        parti.push({ numere: x.numere, ori: 1, vazute, pas: x.pas });', 'e2e',
  'masca nouă numărată o dată, oricâte instanțe')
o('F03', V, '  const cheieJudecat = cheieDeJudecat(deJudecat);', '  const cheieJudecat = JSON.stringify(deJudecat.map((x) => [x.r.slot, x.r.s, x.freze]));', 'e2e',
  'cheia de dinainte (fără T și fără instanțe): banda rămâne pe T-ul vechi (recenzia, 2)')
# F04 strică doar câmpul ținut în comun cu exportul, după ce analiza și-a luat copia redusă (numerele și culorile rămân
# corecte), deci o prinde doar exportul cu analiza pornită. Întâi a fost o ridicare cu 0,5 mm a întregului câmp: echivalentă
# pentru export, fiindcă `reliefDinModel` măsoară înălțimile de la vârful modelului (aceeași ridicare se scade).
o('F04', M, '  const cheie = `neajuns:${cheieCamp}:${JSON.stringify(freze)}`, tinut = MEMORIE.get(cheie);',
  '  (camp.v as Float32Array).fill(0, 0, camp.v.length >> 1);\n  const cheie = `neajuns:${cheieCamp}:${JSON.stringify(freze)}`, tinut = MEMORIE.get(cheie);', 'e2e',
  'analiza schimbă câmpul ținut în comun cu exportul (recenzia, 1: prins doar de exportul cu analiza pornită)')

SETURI = {
    'u': ['test/unit/inaccesibile.vedere.test.ts'],
}
E2E = ['test/e2e/model3d.inaccesibil.spec.ts']
