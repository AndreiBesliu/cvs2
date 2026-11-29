# Lista de otrăvuri a feliei 18.1↑h-10 (plafonul programului, înaintea mișcărilor; ADR 0324, 1a), 29.11.2026, alese de autor:
# numărătoarea liniilor scrise (bucățile, palierele, trecerile, pragul pasului), refuzul, plafonul implicit, motivul cu pasul care ar
# încăpea (`src/cam/reliefFinisare.ts`), prinse de `reliefFinisare.plafonLinii.test.ts`; plus cele două parcurgeri comune cu
# scrierea mișcărilor, prinse de aurul plăcii 18 și de probele finisării. Plus un martor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


RF = 'src/cam/reliefFinisare.ts'

o('L00', RF, "/** Bucățile unei linii la o trecere: punctele de sub nivelul trecerii dinainte, cu câte un vecin de fiecare parte ([a, b]). */",
  "/** Bucățile unei linii la o trecere: punctele de sub nivelul trecerii dinainte, cu câte un vecin de fiecare parte ([a, b]).  */", 'linii',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('L01', RF, "    if (scrise > plafon) return { ok: false, motiv: motivLinii(plan, scrise, plafon, n) };", "    if (false) return { ok: false, motiv: motivLinii(plan, scrise, plafon, n) };", 'linii',
  'refuzul scos: programul peste plafon se face, iar postul îl refuză abia după mișcări')
o('L02', RF, "export const PAS_SCRIS = 0.0015;", "export const PAS_SCRIS = 0;", 'linii',
  'pragul pasului scos: punctele mai dese decât rezoluția postului intră în margine (refuz fals)')
o('L03', RF, "      if (l.x.length < 2 || !(Math.hypot(l.x[1]! - l.x[0]!, l.y[1]! - l.y[0]!) > PAS_SCRIS)) continue;", "      if (l.x.length < 2) continue;", 'linii',
  'pasul liniei neverificat: liniile prea dese numără puncte pe care postul nu le scrie (refuz fals)')
o('L04', RF, "    const fundInainte = -(k - 1) * pas, fund = k === n ? -Infinity : -k * pas;\n    for (const l of toate) {\n      if (l.x.length",
  "    const fundInainte = -(k - 1) * pas, fund = k === n ? -Infinity : -k * pas;\n    if (k > 1) break;\n    for (const l of toate) {\n      if (l.x.length", 'linii',
  'doar prima trecere numărată: cu mai multe treceri, marginea nu mai e strânsă')
o('L05', RF, "      pentruBucati(l, fundInainte, (a, b) => { pentruPunctele(l.z, a, b, fund, numara); });",
  "      pentruBucati(l, fundInainte, (a, b) => { s += b - a; });", 'linii',
  'palierele numărate (punctele sărite la scriere): un relief plat e refuzat fals')
o('L06', RF, "      pentruBucati(l, fundInainte, (a, b) => { pentruPunctele(l.z, a, b, fund, numara); });",
  "      s += l.z.length - 1;", 'linii',
  'toată linia numărată la fiecare trecere, nu doar bucățile de sub nivel: refuz fals cu mai multe treceri')
o('L07', RF, "  return o.plafonLinii ?? PLAFON_LINII;", "  return o.plafonLinii ?? Infinity;", 'linii',
  'fără plafon implicit: aplicația nu mai refuză nimic înaintea postului')
o('L08', RF, "  const dorit = (pasFolosit * scrise) / plafon, c", "  const dorit = pasFolosit, c", 'linii',
  'pasul propus e cel de acum: motivul nu spune ce ar ajuta')
o('L09', RF, "  const s = aliniat ? Math.ceil(dorit / c - 1e-9) * c :", "  const s = aliniat ? Math.floor(dorit / c - 1e-9) * c :", 'linii',
  'pasul propus rotunjit în jos la celule: sub cel în jurul căruia ar încăpea')
o('L10', RF, "  return `${inceput}: mărește pasul lateral (în jur de ${mm(s)} mm)${treceri > 1 ? ' sau pasul pe trecere' : ''}`;",
  "  return `${inceput}: mărește pasul lateral (în jur de ${mm(s)} mm)${treceri > 0 ? ' sau pasul pe trecere' : ''}`;", 'linii',
  'pasul pe trecere propus și la o singură trecere (nu ajută)')
o('L11', RF, "    if (q < b && zq === pz && Math.max(z[q + 1]!, fund) === zq) continue;", "    if (false) continue;", 'drum',
  'palierele scrise punct cu punct: alt program (aceleași mișcări, octet cu octet, cerute)')
o('L12', RF, "    f(Math.max(0, i - 1), Math.min(N - 1, j + 1));", "    f(i, j);", 'drum',
  'bucățile fără vecinii lor: freza nu mai pornește și nu mai iese pe marginea bucății (alt program)')
o('L13', RF, "    f(q, zq);\n    pz = zq;", "    f(q, zq);", 'drum',
  'cota punctului scris dinainte neținută: palierele se sar greșit (alt program)')


# ---- Seturile ----
SETURI = {
    'linii': ['test/unit/reliefFinisare.plafonLinii.test.ts'],
    'drum': ['test/unit/placa18.aur.test.ts', 'test/unit/reliefFinisare.test.ts', 'test/unit/reliefFinisare.plafonLinii.test.ts'],
}
E2E = []
