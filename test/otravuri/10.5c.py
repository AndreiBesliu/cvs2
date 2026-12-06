# Lista de otrăvuri a feliei 10.5↑c (fișa plăcii 10, partea traseelor; ADR 0183), 06.12.2026, alese de autor: documentul plăcii
# (axa oglinzii, rotirea, adâncimea, gaura, reflexia din rădăcină) și regula din CAM pe care o citește placa (partea frezei,
# inversată sub o matrice care oglindește: sensul de tăiere păstrat). Fiecare trebuie prinsă de cotele prezise de oracolul
# simulării (setul „placa10”, pe exportul proaspăt), nu de proba de aur, care cade la orice schimbare a programului. Plus un
# martor, care nu schimbă nimic și trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'test/placi/placa-10/genereaza.ts'
J = 'src/cam/job.ts'

o('P00', PG, "export const BAZA = 'placa-10';", "export const BAZA = 'placa-10';\nconst NEFOLOSIT = 1;", 'placa10',
  'martorul: o constantă nefolosită (trebuie să scape)')
o('P01', PG, "    { id: 'o', piesa: 'lo', x: 2 * AXA_OGLINZII - ORIGINAL.x, y: ORIGINAL.y, rotire: 0 },",
  "    { id: 'o', piesa: 'lo', x: 2 * AXA_OGLINZII - ORIGINAL.x - 10, y: ORIGINAL.y, rotire: 0 },", 'placa10', 'oglinda față de x = 145, nu 150')
o('P02', PG, "export const ROTIT = { x: 180, y: 20, rotire: 90 } as const;", "export const ROTIT = { x: 180, y: 20, rotire: 270 } as const;",
  'placa10', 'rotit cu 270°, nu cu 90°')
o('P03', PG, "export const ADANCIME = 2;", "export const ADANCIME = 2.5;", 'placa10', 'adâncimea 2,5 în document (fișa spune 2)')
o('P04', PG, "export const GAURA = { x: 12.5, y: 45, raza: 6 } as const;", "export const GAURA = { x: 12.5, y: 45, raza: 5 } as const;",
  'placa10', 'gaura Ø10, nu Ø12')
o('P05', PG, "    tip: 'grup', id: `g${id}`, matrice: oglindita ? { ...I, a: -1 } : { ...I },", "    tip: 'grup', id: `g${id}`, matrice: { ...I },",
  'placa10', 'piesa oglinzii fără reflexia din rădăcină: O e o copie mutată, nu oglinda')
o('C01', J, "oglindit: oglindeste(u.matrice)", "oglindit: false", 'placa10',
  'partea frezei neinversată sub oglindă: O tăiat pe dinăuntru, în sens invers')

SETURI = {
    'placa10': ['test/unit/placa10.test.ts'],
}
