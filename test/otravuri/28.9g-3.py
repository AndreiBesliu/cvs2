# Lista de otrăvuri a feliei 28.9↑g-3 (greșelile înainte de clic: marginea dopului decupat și urechile; constatarea R5 a celui de-al
# doilea audit al ferestrei exportului, din 26.12), aleasă de autor: regula marginii în model (`margineMinimaDopDecupat`,
# `margineDopPreaMica`, `TRECERE_DOP`), citirea ei din rând (`margineDop`, `margineDopMica`, `margineDopPropusa`), urechile
# (`urechiGresite`), legarea în fereastră (grupul, Exportă, motivul de lângă el) și în fișă (câmpul marcat, propunerea la „decupat”).
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MI = 'src/model/incrustatie.ts'
ER = 'src/ui/exportRand.ts'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# Regula și citirea ei (unitare, cu aceeași hotărâre ca lucrarea, pe documente).
o('U01', MI, "  return inTrepte ? (diametre[0] ?? 0) + TRECERE_DOP : Math.min(...diametre);",
  "  return inTrepte ? (diametre[0] ?? 0) + TRECERE_DOP : Math.max(...diametre);", 'unit', 'marginea cerută de cea mai mare freză a dopului, nu de cea mai mică')
o('U02', MI, "  return inTrepte ? margine < minim - 1e-9 : margine < minim;", "  return inTrepte ? margine < minim - 1e-9 : margine <= minim;", 'unit',
  'marginea cât freza, refuzată (lucrarea o primește)')
o('U03', MI, "export const TRECERE_DOP = 0.5;", "export const TRECERE_DOP = 0.25;", 'unit', 'trecerea dopului în trepte, alta')
o('U04', ER, "const diametreTextDop = (p: RandDop): string[] => (p.frezaDop ? [p.diametruSculaDop, ...p.restDop.map((r) => r.diametru)] : [p.diametruScula, ...p.rest.map((r) => r.diametru)]);",
  "const diametreTextDop = (p: RandDop): string[] => (!p.frezaDop ? [p.diametruSculaDop, ...p.restDop.map((r) => r.diametru)] : [p.diametruScula, ...p.rest.map((r) => r.diametru)]);",
  'unit', 'frezele dopului luate pe dos: ale locașului cu bifa, ale dopului fără')
o('U05', ER, "freza: inTrepte ? d[0]! : Math.min(...d), inTrepte };", "freza: d[0]!, inTrepte };", 'unit',
  'freza spusă e prima, nu cea mai mică (motivul numește altă freză decât cea care cere marginea)')
o('U06', ER, "  return m ? String(Math.ceil(m.inTrepte ? m.minim - 1e-9 : m.minim)) : null;", "  return m ? String(m.minim) : null;", 'unit',
  'marginea propusă, nerotunjită la milimetru (cu punct, necitibilă în română)')
o('U07', ER, "  if (adancime <= varf + EPS_VARF_RAND) out.push(", "  if (adancime < varf - EPS_VARF_RAND) out.push(", 'unit',
  'tăietura care ajunge exact la vârful urechilor, primită (lucrarea o refuză)')
o('U08', ER, " || (p.modUrechi === 'alese' && alese === 0)) return [];", ") return [];", 'unit',
  'locurile alese fără niciun loc (n-are urechi) judecate totuși')
o('U09', ER, "  if (g >= grosimeFoaie - EPS_VARF_RAND) return [{ fel: 'incap', grosime: g, foaie: grosimeFoaie }];", "", 'unit',
  'urechile cât foaia, nespuse')
# 20.2↑a-4 (02.01.2027): U10 mutată pe codul de azi (ramura decupării 3D, cu marginea ei, stă înainte).
o('U10', ER, "  else if (latime < D - EPS_VARF_RAND) out.push(", "  else if (latime < D / 2 - EPS_VARF_RAND) out.push(", 'unit',
  'urechile mai scurte decât freza, primite până la jumătatea ei')

# Fereastra și fișa (e2e).
o('E01', DE, "urechiBune && urechiLaLoc && dopuriBune && rampeBune", "urechiBune && urechiLaLoc && rampeBune", 'e2e',
  'marginea dopului prea mică nu oprește Exportă')
o('E02', DE, "urechiBune && urechiLaLoc && dopuriBune && rampeBune", "urechiBune && dopuriBune && rampeBune", 'e2e',
  'urechile care n-ar exista nu opresc Exportă')
o('E03', DE, "    for (const m of motiveDop(p)) pune(m, 'dop');\n", "", 'e2e', 'greșeala marginii, nespusă în grupul Dopul')
o('E04', DE, "    for (const m of motiveUrechi(dupaCheie.get(cheie), p)) pune(m, 'urechi');", "    for (const m of motiveUrechi(dupaCheie.get(cheie), p)) pune(m, 'adancime');", 'e2e',
  'greșeala urechilor, în alt grup decât al lor')
o('E05', DE, "    return [m.inTrepte\n", "    return [!m.inTrepte\n", 'e2e', 'motivul dopului în trepte și al celui simplu, încurcate')
o('E06', DE, "    ...(urechiLaLoc ? [] : operatii.flatMap((o) => motiveUrechi(o, param[o.cheie])).slice(0, 1)),\n", "", 'e2e',
  'lângă Exportă, motivul urechilor lipsește')
o('E07', FO, "margineDopPropusa({ ...p, dopInc })", "margineDopPropusa(p)", 'e2e',
  'la „decupat”, marginea nu urcă: valorile ferestrei nu se pot exporta')
o('E08', FO, "aria-invalid={!margineBuna(p.margineInc) || margineDopMica(p) !== null}", "aria-invalid={!margineBuna(p.margineInc)}", 'e2e',
  'câmpul marginii nemarcat: „Du-mă la …” nu duce la el')
o('E09', FO, "aria-invalid={!b.grosime || urechiRele.some((g) => g.fel !== 'scurte')}", "aria-invalid={!b.grosime}", 'e2e',
  'grosimea urechilor nemarcată')
o('E10', FO, "aria-invalid={!b.latime || urechiRele.some((g) => g.fel === 'scurte')}", "aria-invalid={!b.latime}", 'e2e',
  'lungimea urechilor nemarcată')

SETURI = {'unit': ['test/unit/export.greseliInainte.test.ts', 'test/unit/dopDrept.margine.octeti.test.ts', 'test/unit/incrustatieDreapta.refuzuri.test.ts', 'test/unit/incrustatieDreapta.trepte.test.ts']}
E2E = ['test/e2e/export.greseliInainte.spec.ts']
