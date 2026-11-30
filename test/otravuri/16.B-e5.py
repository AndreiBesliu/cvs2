# Lista de otrăvuri a feliei 16.B↑e-5 (rolul „pernă” în Tăierea; ADR 0306 §4), aleasă de autor: rolul oferit (doar contururi
# închise, după teșire), grupa cu marcaj, recunoașterea (teșirea fără pernă rămâne teșire), perna implicită (ridicată, scalată pe
# lățime, marginea 2·D în sus la mm), perna refăcută păstrată, scoasă de rolul „teșire”, freza păstrată, rolul personalizat și,
# în e2e, câmpurile pernei din panou (sensul, înălțimea, marginea doar la ridicată, îmbinarea), arborele și programul pe oracol.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RL = 'src/model/rol.ts'
RP = 'src/model/rolPersonal.ts'
CT = 'src/app/CampuriTesire.tsx'
NP = 'src/ui/NivelPiesa.tsx'

o('R01', RL, "    perna: inchise && forme.length <= PLAFON.noduriOperatie,", "    perna: forme.length <= PLAFON.noduriOperatie,", 'r',
  'perna oferită și pe o cale deschisă')
o('R02', RL, "      return bucati('perna', 'tesire', 'interior', toate).map((g) => ({ ...g, perna: true as const }));",
  "      return bucati('perna', 'tesire', 'interior', toate);", 'r', 'grupa pernei fără marcaj: o pernă recunoscută ca teșire')
o('R03', RL, "    : o.tip === 'tesire' && o.perna !== undefined ? 'tesire+perna' : o.tip);", "    : o.tip);", 'r',
  'recunoașterea nu deosebește perna de teșire')
o('R04', RL, "  return { sens: 'ridicat', inaltime: 'latime', margine: Math.ceil(2 * diametru) };",
  "  return { sens: 'ridicat', inaltime: 'latime', margine: 2 * diametru };", 'r', 'marginea implicită nerotunjită la mm')
o('R05', RL, "  return { sens: 'ridicat', inaltime: 'latime', margine: Math.ceil(2 * diametru) };",
  "  return { sens: 'ridicat', inaltime: 'distanta', margine: Math.ceil(2 * diametru) };", 'r',
  'înălțimea implicită din distanță, nu scalată pe lățime (răspunsul 5a)')
o('R06', RL, "    ...(rol === 'perna' ? { perna: tipVechi === 'tesire' && pernaVeche ? pernaVeche : pernaImplicita(scula.diametru) } : {}),",
  "    ...(teș ? { perna: tipVechi === 'tesire' && pernaVeche ? pernaVeche : pernaImplicita(scula.diametru) } : {}),", 'r',
  'rolul „teșire” păstrează (sau pune) perna')
o('R07', RL, "    ...(rol === 'perna' ? { perna: tipVechi === 'tesire' && pernaVeche ? pernaVeche : pernaImplicita(scula.diametru) } : {}),",
  "    ...(rol === 'perna' ? { perna: pernaImplicita(scula.diametru) } : {}),", 'r', 'perna refăcută își pierde valorile')
o('R08', RL, "  if (rol === 'tesire' || rol === 'perna') return s;", "  if (rol === 'tesire') return s;", 'r',
  'freza schimbată la rolul pernei (bila devine plată)')
o('R09', RL, "  const teș = rol === 'tesire' || rol === 'perna';", "  const teș = rol === 'tesire';", 'r',
  'perna fără secțiunea, pasul lateral și fundul plat ai teșirii')
o('R10', RP, "    case 'perna':\n      return { tip: 'tesire', latura: 'interior' };", "    case 'perna':\n      return { tip: 'vcarve', latura: 'interior' };", 'r',
  'rolul personalizat al pernei pus ca V-carve')
o('E01', CT, "        (v) => { if (v === 'ridicat' || v === 'adancit') scriePerna({ sens: v }); })}", "        (v) => { void v; })}", 'e2e',
  'lista Perna nu schimbă sensul')
o('E02', CT, "        (v) => { if (v === 'latime' || v === 'distanta') scriePerna({ inaltime: v }); })}", "        (v) => { void v; })}", 'e2e',
  'lista Înălțimea pernei nu schimbă nimic')
o('E03', CT, "  const toateRidicate = perne && ops.every((o) => o.perna!.sens === 'ridicat');", "  const toateRidicate = perne;", 'e2e',
  'marginea arătată și la perna adâncită')
o('E04', CT, "    scrie((o) => (o.tip === 'tesire' && o.perna ? { ...o, perna: { ...o.perna, ...v } } : o));",
  "    scrie((o) => (o.tip === 'tesire' && o.perna ? { ...o, perna: { ...v } as NonNullable<Operatie['perna']> } : o));", 'e2e',
  'un câmp scris înlocuiește perna în loc s-o îmbine')
o('E05', CT, "        (x) => (x > 0 ? scriePerna({ margine: x }) : GRESIT)))}", "        (x) => (x > 0 ? scriePerna({}) : GRESIT)))}", 'e2e',
  'marginea scrisă nu ajunge în pernă')
o('E06', CT, "  const perne = ops.every((o) => o.perna !== undefined);", "  const perne = false;", 'e2e', 'câmpurile pernei lipsesc din panou')
o('N01', NP, "o.tip === 'tesire' ? (o.perna ? (o.perna.sens === 'ridicat' ? 'arbore.perna.ridicat' : 'arbore.perna.adancit') : 'arbore.tesire')",
  "o.tip === 'tesire' ? 'arbore.tesire'", 'e2e', 'arborele spune teșire pe o pernă')

SETURI = {
    'r': ['test/unit/rol.perna.test.ts', 'test/unit/rol.tesire.test.ts', 'test/unit/rol.test.ts', 'test/unit/rolPersonal.test.ts'],
}
E2E = ['test/e2e/perna.spec.ts']
