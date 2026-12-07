# Lista de otrăvuri a feliei 10.5↑c (fișa plăcii 10, partea traseelor; ADR 0183), 06.12.2026, alese de autor: documentul plăcii
# (axa oglinzii, rotirea, adâncimea, gaura, reflexia din rădăcină) și regula din CAM pe care o citește placa (sensul buclei
# închise, ales după latură și sens, nu după orientarea conturului oglindit: urcarea păstrată). Fiecare trebuie prinsă de cotele prezise de oracolul
# simulării (setul „placa10”, pe exportul proaspăt), nu de proba de aur, care cade la orice schimbare a programului. Plus un
# martor, care nu schimbă nimic și trebuie să scape. P06–P08 (felia 10.5↑b-2): toată foaia, plonjarea, timpul din fișă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'test/placi/placa-10/genereaza.ts'
P = 'src/cam/profil.ts'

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
o('P06', PG, "    { id: 'r', piesa: 'l', x: ROTIT.x, y: ROTIT.y, rotire: ROTIT.rotire },\n",
  "    { id: 'r', piesa: 'l', x: ROTIT.x, y: ROTIT.y, rotire: ROTIT.rotire },\n    { id: 'x', piesa: 'l', x: 20, y: 15, rotire: 0 },\n", 'placa10',
  'un al patrulea L, în colțul liber al foii (doar proba pe toată foaia îl vede)')
o('P07', PG, "export const FREZA = { numar: 1, nume: 'freza plata 6', diametru: 6 } as const;",
  "export const FREZA = { numar: 1, nume: 'freza plata 6', diametru: 6, regim: { turatie: 18000, avans: 1000, plonjare: 1000 } } as const;",
  'placa10', 'plonjarea cu 1 000 mm/min, nu 300 (coborârea repede în lemn)')
o('P08', PG, "export const FREZA = { numar: 1, nume: 'freza plata 6', diametru: 6 } as const;",
  "export const FREZA = { numar: 1, nume: 'freza plata 6', diametru: 6, regim: { turatie: 18000, avans: 400, plonjare: 300 } } as const;",
  'placa10', 'avansul 400 mm/min, nu 1 000: timpul nu mai e cel din fișă (de la 500 în sus nu se schimbă: viteza maximă a lui GRBL din fabrică, $110–$112)')
o('C01', P, "    const inversate = (p.latura === 'exterior') === (p.sens === 'urcare');\n    contururi = inversate",
  "    const inversate = ((p.latura === 'exterior') === (p.sens === 'urcare')) !== (p.oglindit === true);\n    contururi = inversate", 'placa10',
  'oglinda literală: bucla piesei oglindite merge invers (opoziție în loc de urcare)')

SETURI = {
    'placa10': ['test/unit/placa10.test.ts'],
}
