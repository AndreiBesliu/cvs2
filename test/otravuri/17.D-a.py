# Lista de otrăvuri a feliei 17.D↑a (laserul ca export vectorial; ADR 0390 §2–§4), 05.12.2026, alese de autor: stratul din rolul
# CNC (pe o parte taie, pe linie marchează, golirile gravează, restul nu iese), ordinea (gravarea, marcarea, tăierea dinăuntru în
# afară), culorile și scriitorii (culoarea pe fiecare formă în SVG, culoarea exactă în DXF), straturile rezervate ale cotelor,
# exportul 2D neschimbat. Prinse de `laser.test.ts` și de probele exportului 2D. Plus un martor. Încă 5, pe oracolul Python
# (`test/oracles-py/export2d_laser.py`), date de mână (docs/otravuri.md). Se rulează cu `scripts/otravuri.py`, dintr-o clonă,
# după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LA = 'src/io/laser.ts'
VE = 'src/io/vectori.ts'
SV = 'src/io/svgExport.ts'
DX = 'src/io/dxfExport.ts'
SC = 'src/app/setariCote.ts'

o('L00', LA, "export type FormatLaser = 'svg' | 'dxf';", "export type FormatLaser = 'svg' | 'dxf';\nconst NEFOLOSIT_L = 1;", 'u', 'martorul (trebuie să scape)')
# L01–L07, mutate pe 05.12 pe codul din 17.D↑a-2 (stratul după adâncime, `ordineTaiere`); reparațiile au lista lor, `17.D-a2.py`.
# L01–L05, mutate din nou pe 06.12 pe felurile din 17.D↑b (`felLaser`, cu stratul implicit al fiecărui fel).
o('L01', LA, "    case 'profil': return prin || esteGaura(o) ? 'profil-prin' : 'profil';", "    case 'profil': return 'profil-prin';", 'u',
  'profilul taie la orice adâncime (și pe linie)')
o('L02', LA, "    case 'profil': return prin || esteGaura(o) ? 'profil-prin' : 'profil';", "    case 'profil': return 'profil';", 'u',
  'profilul marchează și prin foaie')
o('L03', LA, "    case 'vcarve': case 'tesire': case 'textura': return o.tip;",
  "    case 'vcarve': case 'textura': return o.tip;", 'u', 'teșirea nu iese')
o('L04', LA, "    case 'vcarve': case 'tesire': case 'textura': return o.tip;",
  "    case 'vcarve': case 'tesire': return o.tip;", 'u', 'textura nu iese')
o('L05', LA, "    case 'vcarve': case 'tesire': case 'textura': return o.tip;",
  "    case 'gaurire': return 'vcarve';\n    case 'vcarve': case 'tesire': case 'textura': return o.tip;", 'u', 'găurirea iese ca gravare')
o('L06', LA, '    .sort((x, y) => x.r - y.r || x.k - y.k).map((x) => x.e);', '    .sort((x, y) => x.k - y.k).map((x) => x.e);', 'u',
  'tăierea în ordinea documentului, nu dinăuntru în afară')
o('L07', LA, '    .sort((x, y) => x.r - y.r || x.k - y.k).map((x) => x.e);', '    .sort((x, y) => y.r - x.r || x.k - y.k).map((x) => x.e);', 'u',
  'tăierea din afară înăuntru')
# 3.Bs (23.12): mutată pe codul de azi (e39e91687: vectorii laserului poartă și grupele de umplere, pe operație)
o('L08', LA, "  return { ...v, entitati: [...pe('GRAVARE'), ...pe('MARCARE'), ...taiere], grupeUmplere };",
  "  return { ...v, entitati: [...pe('MARCARE'), ...pe('GRAVARE'), ...taiere], grupeUmplere };", 'u', 'marcarea înaintea gravării')
o('L09', VE, '    if (strat === null) continue;\n', '', 'u', 'formele fără strat al laserului ies totuși')
o('L11', SV, "GRAVARE: '#000000', MARCARE: '#0000ff', TAIERE: '#ff0000',", "GRAVARE: '#000000', MARCARE: '#0000ff', TAIERE: '#ee0000',", 'u',
  'tăierea nu e roșul pur')
o('L12', SV, "    const pe = LASER.has(s) ? ` stroke=\"${culoare}\"` : '';", "    const pe = '';", 'u', 'în SVG, formele fără culoarea lor')
o('L13', DX, "        if (s === 'COTE' || laser(s)) {", "        if (s === 'COTE') {", 'u',
  'în DXF, straturile laserului fără culoarea exactă')
o('L14', VE, "'COTE', 'GRAVARE', 'MARCARE', 'TAIERE',", "'COTE', 'TAIERE', 'MARCARE', 'GRAVARE',", 'u', 'straturile laserului întoarse în fișier')
# L15, întoarsă în 17.D↑a-2: straturile laserului nu mai sunt rezervate pentru cote.
o('L15', SC, "'GAURIRE', 'FARA_OPERATIE', 'FOAIE'] as const;", "'GAURIRE', 'FARA_OPERATIE', 'FOAIE', 'TAIERE'] as const;", 'u',
  'TAIERE rezervat pentru cote: o setare ținută cade pe implicit')
o('L16', LA, '  const baza = `cncvs2-laser-foaia-${indexFoaie + 1}`;', '  const baza = `cncvs2-foaia-${indexFoaie + 1}`;', 'u',
  'numele fișierului laserului ca al exportului 2D')
o('L17', VE, '  doc: Document, indexFoaie: number, cuFoaia: boolean, stratDin: (o: Operatie | undefined) => Strat | null = stratOperatiei,',
  "  doc: Document, indexFoaie: number, cuFoaia: boolean, stratDin: (o: Operatie | undefined) => Strat | null = () => 'FARA_OPERATIE',", 'u',
  'exportul 2D fără rolurile formelor')

SETURI = {
    'u': ['test/unit/laser.test.ts', 'test/unit/export2d.test.ts', 'test/unit/cote.setari.test.ts'],
}
