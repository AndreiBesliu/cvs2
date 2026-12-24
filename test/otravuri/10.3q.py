# Lista de otrăvuri a feliei 10.3↑q (felurile legăturii; ADR 0182 §7), 05.12.2026, alese de autor: tangentele în gol (linia,
# arcul, cubica), curba netedă (mânerele pe tangente, la o treime), prelungirea (intersecția în față, paralelele, mutarea
# capătului pe linie, linia nouă de pe arc, nodul comun), racordarea (raza pe scară, bulge-ul cu semnul întoarcerii, cât încape),
# teșitura (distanța, cât încape), închiderea unei căi singure prin punte, valorile greșite ale opțiunilor, apoi interfața (e2e:
# felul ales și raza ținute, refuzul „nu încape”).
# Nețintite, cu motivul: tangenta cubicei când mânerul coincide cu capătul (`?? unitar(...c1)`, rezervă pentru o cubică
# degenerată, fără caz real în probe), textele (e2e-ul citește doar refuzul și rezultatul).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/model/legareCai.ts'
P = 'src/app/optiuniLegare.ts'

o('Q01', L, "  return c && s.tip === 'A' ? rotit(c, 2 * Math.atan(s.bulge)) : c;", "  return c;", 'legatura', 'capătul pe arc: tangenta e coarda')
o('Q02', L, "  return c && s.tip === 'A' ? rotit(c, -2 * Math.atan(s.bulge)) : c;", "  return c && s.tip === 'A' ? rotit(c, 2 * Math.atan(s.bulge)) : c;",
  'legatura', 'începutul pe arc: tangenta rotită invers')
o('Q03', L, "    const k = dist(P, Q) / 3;", "    const k = dist(P, Q) / 2;", 'legatura', 'mânerele curbei la jumătate')
o('Q04', L, "c2: { x: Q.x - tB.x * k, y: Q.y - tB.y * k } } };", "c2: { x: Q.x + tB.x * k, y: Q.y + tB.y * k } } };", 'legatura', 'mânerul de la capul curbei, întors')
o('Q05', L, "  if (a < -ACELASI || b < -ACELASI) return 'nu-se-intalnesc';\n", "", 'legatura', 'capetele se întâlnesc și în spate')
# 3.Bs (23.12): mutată pe codul de azi (911c3ecdb: paralelele au un bloc al lor, cu refuzul „coliniare”)
o('Q06', L, "  if (Math.abs(det) < 1e-12) {", "  if (false) {", 'legatura', 'paralelele: împărțire la zero')
o('Q07', L, "  if (d > a + ACELASI || d > b + ACELASI) return 'nu-incape';\n", "", 'legatura', 'racordarea mai mare decât capetele')
o('Q08', L, "  const scara = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));", "  const scara = 1;", 'legatura', 'raza în coordonatele primei căi, fără scară')
o('Q09', L, "  if (o.legatura !== 'prelungire' && !esteSimilitudine(m, TOLERANTA_SIMILITUDINE_LUME)) return 'transformare';\n", "", 'legatura',
  'racordarea într-o cale întinsă neuniform')
o('Q10', L, "{ tip: 'A', bulge: Math.tan(intoarcere / 4) }", "{ tip: 'A', bulge: -Math.tan(intoarcere / 4) }", 'legatura', 'arcul racordării, în sens invers')
o('Q11', L, ": (o.raza / scara) * Math.tan(Math.abs(intoarcere) / 2);", ": o.raza / scara;", 'legatura', 'racordarea fără unghi: distanța e raza')
o('Q12', L, "  if ((t[n - 2] as VarfDoc).s.tip === 'L') t[n - 1]", "  if (false) t[n - 1]", 'legatura', 'capătul pe linie nu se mută, primește o linie nouă')
o('Q13', L, "  if (h0.s.tip === 'L') h[0] = { ...h0, p: { ...h0.p, x: T2.x, y: T2.y } };", "  if (false) h[0] = h0;", 'legatura', 'începutul pe linie nu se mută')
o('Q14', L, "      if (dist(u.p, c0.p) <= ACELASI) {", "      if (false) {", 'legatura', 'nodul comun al prelungirii rămâne dublat')
o('Q15', L, "    if (v.length > 2 && dist((v[v.length - 1] as VarfDoc).p, (v[0] as VarfDoc).p) <= ACELASI) v.pop();\n", "", 'legatura',
  'calea închisă prin prelungire are nodul dublat')
o('Q16', L, "    else v[0] = { ...(v[0] as VarfDoc), p: c0.p };", "    else v[0] = v[0] as VarfDoc;", 'legatura', 'la închidere, începutul nu se mută')
o('Q17', L, "|| (o.legatura === 'racordare' && !marimeLegaturaBuna(o.raza))", "", 'legatura', 'raza 0 trece')
o('Q18', L, ": o.legatura === 'tesitura' ? o.tesitura / scara :", ": o.legatura === 'tesitura' ? o.raza / scara :", 'legatura', 'teșitura folosește raza')
# Recenzia lui 10.3↑q–r: închiderea prin prelungire a unei căi care începe cu un arc nu dublează nodul din colț.
o('Q19', L, "      if (dist(u.p, c0.p) <= ACELASI) v[v.length - 1] = { ...u, s: c0.s };\n      else v.push(c0);",
  "      v.push(c0);", 'legatura', 'colțul închiderii dublat, cu o linie de lungime zero')
# Interfața (e2e).
o('U01', P, "    legatura: FELURI_LEGATURA.includes(x['legatura'] as FelLegatura) ? x['legatura'] as FelLegatura : 'linie',",
  "    legatura: 'linie',", 'e2e', 'felul legăturii nu se ține')
o('U02', P, "    raza: nr(x['raza'], marimeLegaturaBuna, OPTIUNI_LEGARE.raza),", "    raza: OPTIUNI_LEGARE.raza,", 'e2e', 'raza nu se ține')
# Recenzia lui 10.3↑p (unită în `main`, 5e68eefb): lipirea schimbată din panou trebuie să caute din nou partenerul.
o('U03', 'src/app/Editare.tsx', "[cheieCapat, doc, indexFoaie, lipireLegare]", "[cheieCapat, doc, indexFoaie]", 'e2e',
  'partenerul nu se caută din nou la lipirea schimbată')
o('U04', 'src/app/Editare.tsx', "  const lipireLegare = useOptiuniLegare().toleranta;", "  const lipireLegare = optiuniLegare().toleranta;", 'e2e',
  'lipirea citită fără ascultare')

# Recenzia lui 10.3↑q–r, felia 10.3↑r-2: capetele pe aceeași dreaptă, punțile refuzate numărate și când altceva se leagă.
o('Q20', L, "    return pe ? 'coliniare' : 'nu-se-intalnesc';", "    return 'nu-se-intalnesc';", 'legatura', 'capetele coliniare: refuzul vechi')
o('Q21', L, "tA.x * w.x + tA.y * w.y > 0 && tB.x * w.x + tB.y * w.y > 0", "true", 'legatura', 'orice paralele pe aceeași dreaptă sunt „coliniare”')
o('Q22', L, "nelegate: { ...nelegate, nuSeIntalnesc, coliniare, nuIncape, transformare, degenerate } };",
  "nelegate: { ...nelegate, nuSeIntalnesc: 0, coliniare, nuIncape, transformare, degenerate } };", 'legatura', 'refuzul „nu se întâlnesc” se pierde')
o('Q23', L, "nelegate: { ...nelegate, nuSeIntalnesc, coliniare, nuIncape, transformare, degenerate } };",
  "nelegate: { ...nelegate, nuSeIntalnesc, coliniare: 0, nuIncape: 0, transformare, degenerate } };", 'legatura', 'refuzurile „coliniare” și „nu încape” se pierd')
o('Q24', L, "    if (nou === 'coliniare') { coliniare++; continue; }", "    if (nou === 'coliniare') { nuSeIntalnesc++; continue; }", 'legatura', 'coliniarele numărate ca „nu se întâlnesc”')

SETURI = {
    'legatura': ['test/unit/legare.legatura.test.ts'],
    'legatura2': ['test/unit/legare.legatura.test.ts', 'test/unit/legare.test.ts', 'test/unit/legare.noduri.test.ts'],
}
E2E = ['test/e2e/legare.spec.ts']
