# Lista de otrăvuri a feliei 19.1↑c (rețeta stratului din formă în document; ADR 0325 §1, „Implementarea 19.1↑c”), 29.11.2026,
# alese de autor, partea fără numărul schemei: rețeta pură (`src/relief/reteta.ts`), straturile (`src/model/straturiRelief.ts`),
# schema rețetei (`src/model/schemaDocument.ts`), refacerea (`src/app/reliefReteta.ts`, `src/app/reliefDesenCalcul.ts`) și
# editarea (`src/app/EditareReteta.tsx`, `src/app/StraturiRelief.tsx`). Prinse de `relief.reteta.test.ts`,
# `relief.reteta.oracol.test.ts` și, în aplicația construită, de `relief.reteta.spec.ts`. Plus un martor. Migrarea și corpusul
# de aur, cu numărul, vin într-o listă a lor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


R = 'src/relief/reteta.ts'
M = 'src/model/straturiRelief.ts'
S = 'src/model/schemaDocument.ts'
F = 'src/app/reliefReteta.ts'
D = 'src/app/reliefDesenCalcul.ts'
E = 'src/app/EditareReteta.tsx'
L = 'src/app/StraturiRelief.tsx'

o('C00', R, "/** Parametrii profilului din rețetă. */", "/** Parametrii profilului din rețetă.  */", 'unit',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('C01', R, "  if (s.tip === 'A') return { tip: 'A', bulge: s.bulge };", "  if (s.tip === 'A') return { tip: 'A', bulge: Math.round(s.bulge * 1e6) / 1e6 };", 'unit',
  'bulge-ul rotunjit în rețetă: refăcut, stratul are altă hartă')
o('C02', R, "    contururi: contururi.filter((c) => c.inchis).map(", "    contururi: contururi.map(", 'unit',
  'și contururile deschise intră în rețetă')
o('C03', R, "  return { profil: profil(r.profil), start: r.start, scara: r.scara, ...(r.limita !== undefined ? { limita: r.limita } : {}) };",
  "  return { profil: profil(r.profil), start: r.start, scara: r.scara };", 'unit', 'limita pierdută la citirea rețetei')
o('C04', R, "    celulaFoaie: r.celula, parametri,", "    celulaFoaie: r.celula * 1.000001, parametri,", 'unit',
  'celula rețetei atinsă: distanțele refăcute nu mai sunt cele de la facere')
o('C05', R, "  const { limita: _l, ...rest } = r;", "  const rest = r;", 'unit',
  'parametrii noi fără limită păstrează limita veche')
o('C06', M, "    ...(nou.reteta ? { reteta: nou.reteta } : {}),", "", 'unit', 'stratul nou își pierde rețeta')
o('C07', M, "  straturi[k] = { ...s, dale, reteta };", "  straturi[k] = { id: s.id, mod: s.mod, vizibil: s.vizibil, dale, reteta };", 'unit',
  'refăcut, stratul își pierde numele și câmpurile necunoscute')
o('C08', M, "  if (s.dale === dale && JSON.stringify(s.reteta) === JSON.stringify(reteta)) return null;", "", 'unit',
  'nimic schimbat tot dă o formă nouă (un pas de anulare gol)')
o('C09', S, "  v.looseObject({ fel: v.literal('unghi'), unghi: v.pipe(v.number(), v.finite(), v.gtValue(0), v.ltValue(90)) }),",
  "  v.looseObject({ fel: v.literal('unghi'), unghi: v.pipe(v.number(), v.finite(), v.gtValue(0), v.maxValue(90)) }),", 'unit',
  'unghiul de 90° primit de ușă')
o('C10', S, "  v.check((r) => r.contururi.reduce((n, c) => n + c.varfuri.length, 0) <= PLAFON.varfuriReteta, `o rețetă are cel mult ${PLAFON.varfuriReteta} de vârfuri`),\n",
  "", 'unit', 'fără plafonul vârfurilor rețetei')
o('C11', S, "  v.check((c) => arceleReale({ inchis: true, varfuri: c.varfuri }, (a, b) => a.x !== b.x || a.y !== b.y), 'un arc al rețetei are capetele în același punct: n-are cerc'),\n",
  "", 'unit', 'un arc fără cerc trece de ușă')
o('C12', S, "    scara: v.pipe(v.number(), v.finite(), v.gtValue(0)),\n    limita: v.optional(finit),",
  "    scara: v.pipe(v.number(), v.finite(), v.minValue(0)),\n    limita: v.optional(finit),", 'unit', 'scara 0 primită de ușă')
o('C13', S, "      v.minLength(1, 'o rețetă are cel puțin un contur'),\n", "", 'unit', 'o rețetă fără contururi trece')
o('C14', F, "  return r.ok && r.amprenta === s.dale ? { text: r.text, octeti: r.octeti } : null;", "  return r.ok ? { text: r.text, octeti: r.octeti } : null;", 'unit',
  'o rețetă care dă altă hartă e pusă în locul celei lipsă')
o('C15', F, "  if (st || !s.reteta) return st;", "  if (!s.reteta) return st;", 'unit', 'un strat din bază se reface oricum')
o('C16', D, "    const st = s.reteta ? await citesteSauReface(f, s) : await citesteStrat(s.dale);", "    const st = await citesteStrat(s.dale);", 'e2e',
  'desenul nu reface stratul din rețetă: relieful rămâne „lipsă”')
o('C17', E, "  const [c, setC] = useState<CampuriProfil>(() => (st.reteta ? campuriDin(parametriReteta(st.reteta), limba === 'ro', IMPLICITE) : IMPLICITE));",
  "  const [c, setC] = useState<CampuriProfil>(IMPLICITE);", 'e2e', 'rețeta redeschisă cu valorile implicite, nu cu ale ei')
o('C18', L, "              {st.reteta && (", "              {(st.reteta || true) && (", 'e2e', '✎ și pe straturile fără rețetă')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.reteta.test.ts', 'test/unit/relief.reteta.oracol.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.reteta.spec.ts']
