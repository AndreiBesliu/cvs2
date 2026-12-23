# Lista de otrăvuri a feliei 17.A↑b (documentul v41 și legarea texturii în lucrare; ADR 0307, „Documentul (v41)” și
# „Implementarea (17.A↑b)”), aleasă de autor: ușa (forma câmpului, cererile pe o textură, ciocnirea migrării), lucrarea (ce nu e
# al texturii, valorile duse în traseu, „Centrul pe desen”, eticheta), freza (forma permisă) și rândul din fereastra exportului.
# Plus un martor, care trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MI = 'src/model/migrari.ts'
SD = 'src/model/schemaDocument.ts'
JB = 'src/cam/job.ts'
RG = 'src/cam/regiune.ts'
FF = 'src/model/formaFrezei.ts'

o('X00', JB, "import { razaTaieturii, traseuTextura } from './textura.ts';", "import { razaTaieturii, traseuTextura } from './textura.ts';\nconst NEFOLOSIT_TX = 1;", 'p',
  'martorul (trebuie să scape)')
o('D01', MI, "      if (o['tip'] === 'textura') return", "      if (o['tip'] === 'texturaa') return", 'd',
  'un v40 cu o operație `textura` migrat pe tăcute la v41')
o('D02', MI, "      if (Object.hasOwn(o, 'textura')) return", "      if (Object.hasOwn(o, 'textură')) return", 'd',
  'un v40 cu câmpul `textura` migrat pe tăcute la v41')
o('D03', SD, "    forma: v.picklist(['arc', 'v']),", "    forma: v.optional(v.picklist(['arc', 'v'])),", 'd',
  'forma scobiturii lipsă primită la ușă')
o('D04', SD, "    samanta: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(2 ** 32 - 1)),",
  "    samanta: v.pipe(v.number(), v.minValue(0), v.maxValue(2 ** 32 - 1)),", 'd',
  'o sămânță neîntreagă primită la ușă')
o('D05', SD, "    unghi: v.pipe(finit, v.minValue(-UNGHI_TEXTURA_MAXIM), v.maxValue(UNGHI_TEXTURA_MAXIM)),",
  "    unghi: v.pipe(finit, v.maxValue(UNGHI_TEXTURA_MAXIM)),", 'd',
  'unghiul sub −360° primit la ușă')
o('D06', SD, "    suprapunere: v.pipe(finit, v.minValue(0), v.maxValue(PLAFON.latura)),",
  "    suprapunere: v.pipe(finit, v.maxValue(PLAFON.latura)),", 'd',
  'o suprapunere negativă primită la ușă')
o('D07', SD, "    margine: v.picklist(['inauntru', 'centru']),", "    margine: v.optional(v.string()),", 'd',
  'o margine necunoscută primită la ușă')
o('D08', SD, "    lungimeMin: pozitiv(PLAFON.latura),", "    lungimeMin: v.number(),", 'd',
  'o lungime minimă 0 sau negativă primită la ușă')
o('D09', SD, "  v.forward(v.check((o) => o.tip !== 'textura' || o.textura !== undefined, 'e cerut pe o textură'), ['textura']),\n", "", 'd',
  'o textură fără valorile ei primită la ușă')
o('D10', SD, "  v.forward(v.check((o) => o.tip !== 'textura' || o.pasLateral !== undefined, 'e cerut pe o textură'), ['pasLateral']),\n", "", 'd',
  'o textură fără pasul lateral primită la ușă')
o('D11', SD, "  tip: v.picklist(['profil', 'buzunar', 'gaurire', 'vcarve', 'finisare', 'degrosare', 'tesire', 'textura']),",
  "  tip: v.picklist(['profil', 'buzunar', 'gaurire', 'vcarve', 'finisare', 'degrosare', 'tesire']),", 'd',
  'felul `textura` refuzat la ușă')
o('J01', JB, "      if (o.textura !== undefined && o.tip !== 'textura') return `${unde}: valorile texturii sunt doar ale unei texturi`;\n", "", 'p',
  'valorile texturii pe un profil, primite pe tăcute')
o('J02', JB, "'fundPlat', 'directie', 'rest', 'strategie', 'incrustatie'] as const).filter((k) => o[k] !== undefined);\n        if (straine.length > 0) return `${unde}: ${straine.join(', ')} ${straine.length === 1 ? 'e al' : 'sunt ale'} altor operații, nu ale texturii`;",
  "'fundPlat', 'directie', 'rest', 'incrustatie'] as const).filter((k) => o[k] !== undefined);\n        if (straine.length > 0) return `${unde}: ${straine.join(', ')} ${straine.length === 1 ? 'e al' : 'sunt ale'} altor operații, nu ale texturii`;", 'p',
  'strategia buzunarului pe o textură, primită pe tăcute')
o('J03', JB, "    if (t.tip !== 'textura') continue;\n    if (t.latura !== 'interior' || t.urechi || t.rampa || t.intrari",
  "    if (t.tip !== 'textura') continue;\n    if (t.latura !== 'interior' || t.urechi || t.intrari", 'p',
  'rampa pe o textură, primită pe tăcute')
o('J04', JB, "    if (t.tip !== 'textura') continue;\n    if (t.latura !== 'interior' || t.urechi", "    if (t.tip !== 'textura') continue;\n    if (t.urechi", 'p',
  'textura pe exterior, primită')
o('J05', JB, "adancime: t.adancime, adancimeMin: tx.adancimeMin, pas: t.pas,", "adancime: t.adancime, adancimeMin: t.adancime, pas: t.pas,", 'p',
  'adâncimea minimă ignorată: toate scobiturile la d_max')
o('J06', JB, "pas: t.pas, pasLateral, unghi: tx.unghi,", "pas: t.pas, pasLateral, unghi: 0,", 'p',
  'unghiul rândurilor ignorat')
o('J07', JB, "        lungimeMin: tx.lungimeMin, lungimeMax: tx.lungimeMax,", "        lungimeMin: tx.lungimeMin, lungimeMax: tx.lungimeMin,", 'p',
  'lungimea maximă ignorată')
o('J08', JB, "suprapunere: tx.suprapunere, samanta: tx.samanta,", "suprapunere: 0, samanta: tx.samanta,", 'p',
  'suprapunerea ignorată')
o('J09', JB, "        forma: tx.forma, margine: tx.margine, avans", "        forma: 'arc', margine: tx.margine, avans", 'p',
  'forma scobiturii ignorată (mereu arc)')
o('J10', JB, "        forma: tx.forma, margine: tx.margine, avans", "        forma: tx.forma, margine: 'centru', avans", 'p',
  '„Înăuntru” ignorat: textura iese din desen')
o('J11', JB, "    if (t.tip === 'textura') {\n      const cheie = cheieTesire(t);", "    if (t.tip === 'texturaa') {\n      const cheie = cheieTesire(t);", 'p',
  'textura netăiată (căzută pe drumul profilului)')
o('J12', JB, "      if (tx.margine === 'centru') {", "      if (false) {", 'p',
  '„Centrul pe desen” nejudecat: textura intră în altă piesă')
o('J13', JB, "contururiT, razaTaieturii({ diametru: D, ...(t.scula.forma ? { forma: t.scula.forma } : {}) }, t.adancime), pereti, 'textura');",
  "contururiT, razaTaieturii({ diametru: D, ...(t.scula.forma ? { forma: t.scula.forma } : {}) }, t.adancime / 2), pereti, 'textura');", 'p',
  '„Centrul pe desen” judecat cu raza tăieturii la jumătate de adâncime')
o('J14', JB, "`${nume}: textură, ${r.statistici.taieturi} scobituri,", "`${nume}: textură, ${r.statistici.randuri} scobituri,", 'p',
  'eticheta numără rândurile, nu scobiturile')
o('J15', JB, "        if (straine.length > 0) return `${unde}: ${straine.join(', ')} ${straine.length === 1 ? 'e al' : 'sunt ale'} altor operații, nu ale texturii`;", "        if (straine.length > 1) return `${unde}: ${straine.join(', ')} ${straine.length === 1 ? 'e al' : 'sunt ale'} altor operații, nu ale texturii`;", 'p',
  'un singur câmp străin pe o textură, primit')
o('G01', RG, "    return `${PREFIX_REGIUNE} ${ce} lui ${idLume} intră în piesa", "    return `${PREFIX_REGIUNE} banda pernei lui ${idLume} intră în piesa", 'p',
  'motivul spune banda pernei, nu textura')
o('F01', FF, "  if (tip === 'textura') return forma?.tip === 'profil' ? 'profil' : null;\n", "", 'p',
  'textura cade pe regula implicită a formei (bila refuzată)')
# 3.Bs (23.12): mutată pe codul de azi (0a514bd1a: textura are acum rândul ei, dar doar cu o freză pe care rândul o poartă,
# afară de profilul desenat). Echivalentul: textura cu profilul desenat capătă rând, iar Exportă ar scrie-o înapoi greșit.
o('F02', FF, "  if (o.tip === 'textura') return formaPeRand(o.scula.forma) && o.scula.forma?.tip !== 'profil';",
  "  if (o.tip === 'textura') return formaPeRand(o.scula.forma);", 'p',
  'textura cu profilul desenat capătă rând în fereastra exportului (rândul ar scrie-o înapoi greșit)')

SETURI = {
    'd': ['test/unit/document.v41.oracol.test.ts'],
    # 3.Bs (23.12): și `export.textura.test.ts`, care judecă rândul texturii (F02, mutată pe `operatieCuRand` de azi).
    'p': ['test/unit/textura.program.test.ts', 'test/unit/export.textura.test.ts'],
}
