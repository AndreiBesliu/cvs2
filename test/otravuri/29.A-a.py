# Lista de otrăvuri a feliei 29.A↑a (abonamentele, partea pură: catalogul de pornire, judecata catalogului, abonamentul în
# vigoare cu grația, planul efectiv cu abonamentul, dreptul ținut; ADR 0400 §A, §C, §G), 06.12.2026, alese de autor: ordinea
# planurilor, grația (ancorată pe începutul perioadei neplătite, anularea la capăt fără grație), stările care nu țin,
# capabilitățile nivelului, nivelul lipsă, lista albă a catalogului (prețurile, capabilitățile, codurile, id-urile Stripe),
# dreptul unui abonament ținut de aplicație. Prinse de `abonamente.test.ts`. Plus un martor. Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă, după commit (docs/otravuri.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AB = 'shared/abonamente.ts'
CT = 'shared/conturi.ts'

o('A00', AB, 'export const GRATIE_IMPLICITA = 1;', 'export const GRATIE_IMPLICITA = 1;\nconst NEFOLOSIT_A = 1;', 'u',
  'martorul (trebuie să scape)')
o('A01', AB, "  if (fara !== 'personal' && fara !== 'dezactivat' && i.abonament !== null",
  "  if (fara !== 'personal' && i.abonament !== null", 'u', 'un cont dezactivat, scos din dezactivare de abonament')
o('A02', AB, "  if (fara !== 'personal' && fara !== 'dezactivat' && i.abonament !== null",
  "  if (fara !== 'dezactivat' && i.abonament !== null", 'u', 'abonamentul peste personal')
o('A03', AB, '      return a.anulatLaCapat ? a.perioadaPana : a.perioadaPana + g;', '      return a.perioadaPana + g;', 'u',
  'anularea la capăt primește și grația')
o('A04', AB, '      return a.anulatLaCapat ? a.perioadaPana : a.perioadaPana + g;',
  '      return a.anulatLaCapat ? a.perioadaPana : a.perioadaPana;', 'u', 'o reînnoire întârziată taie dreptul imediat')
o('A05', AB, '      return a.perioadaDe + g;', '      return a.perioadaPana + g;', 'u',
  'plata eșuată ține toată perioada neplătită')
o('A06', AB, '      return a.perioadaDe + g;', '      return a.perioadaDe + g + ZI_MS;', 'u', 'grația cu o zi mai lungă')
o('A07', AB, "    case 'trialing':\n", '', 'u', 'proba Stripe nu ține')
o('A08', AB, '    default:\n      return null;', "    default:\n      return a.perioadaPana;", 'u',
  'un abonament anulat sau neplătit ține până la capătul perioadei')
o('A09', AB, '  return s !== null && acum < s;', '  return s !== null && acum <= s;', 'u', 'granița grației, inclusă')
o('A10', AB, '    if (nivel) return { plan: \'abonament\', nivel: nivel.id, capabilitati: [...nivel.capabilitati], pana: sfarsitAbonament(i.abonament, i.zileGratie) };',
  "    if (nivel) return { plan: 'abonament', nivel: nivel.id, capabilitati: [...CAPABILITATI], pana: sfarsitAbonament(i.abonament, i.zileGratie) };",
  'u', 'capabilitățile tuturor, nu ale nivelului')
o('A11', AB, '    const nivel = i.catalog.niveluri.find((n) => n.id === i.abonament?.nivel);',
  '    const nivel = i.catalog.niveluri.find((n) => n.id === i.abonament?.nivel) ?? i.catalog.niveluri[0];', 'u',
  'un nivel scos din catalog dă primul nivel')
o('A12', AB, "    const nivel = i.catalog.niveluri.find((n) => n.id === i.abonament?.nivel);",
  "    const nivel = i.catalog.niveluri.find((n) => n.id === i.abonament?.nivel && n.vizibil);", 'u',
  'un nivel ascuns își pierde abonații')
o('A13', AB, '    if (!obiect(x) || !intreg(x[\'suma\'], MARGINI_CATALOG.pret.min, MARGINI_CATALOG.pret.max)) p.add(\'nivel-pret\');',
  "    if (!obiect(x) || typeof x['suma'] !== 'number') p.add('nivel-pret');", 'u', 'prețul fără margini și fără întreg')
o('A14', AB, "  if (!Array.isArray(c) || c.length === 0 || new Set(c).size !== c.length || !c.every((x) => typeof x === 'string' && esteCapabilitate(x))) {",
  "  if (!Array.isArray(c) || c.length === 0) {", 'u', 'capabilitățile necunoscute sau dublate trec')
o('A15', AB, "  if (typeof r['cod'] !== 'string' || !RE_COD.test(r['cod'])) p.add('reducere-cod');", '', 'u',
  'orice cod promoțional trece')
o('A16', AB, "  if (!stripeId(n['stripeProdus'], 'prod')) p.add('nivel-stripe');", '', 'u', 'id-ul produsului Stripe nejudecat')
o('A17', AB, "    else if (!stripeId(x['stripe'], 'price')) p.add('nivel-stripe');", '', 'u', 'id-ul prețului Stripe nejudecat')
o('A18', AB, "  if (new Set(ids).size !== ids.length) p.add('nivel-dublu');", '', 'u', 'două niveluri cu același id')
o('A19', AB, "  const coduri = reduceri.map((r) => (obiect(r) && typeof r['cod'] === 'string' ? r['cod'] : null));",
  "  const coduri = reduceri.map((r) => (obiect(r) ? r['id'] : null));", 'u', 'două reduceri cu același cod')
o('A20', AB, "  if (!Array.isArray(n) || !n.every((x) => typeof x === 'string' && niveluri.has(x)) || new Set(n).size !== n.length) p.add('reducere-niveluri');",
  "  if (!Array.isArray(n)) p.add('reducere-niveluri');", 'u', 'o reducere pe un nivel care nu există')
# 3.Bs (23.12): mutată pe codul de azi (f44983ada: catalogul bun trece și prin lista albă, `catalogCurat`)
o('A21', AB, '  return problemeCatalog(x).length === 0 ? catalogCurat(x as Catalog) : null;', '  return x as Catalog;', 'u',
  'un catalog stricat e citit (fără judecată)')
o('A22', AB, "const PRO: readonly Capabilitate[] = [...HOBBY, 'cloud', '3d', 'planse', 'posturi-atelier'];",
  "const PRO: readonly Capabilitate[] = [...HOBBY, 'cloud', '3d', 'planse'];", 'u', 'Pro fără posturile atelierelor')
o('A23', AB, 'preturi: pret(1999, 19900)', 'preturi: pret(1999, 19990)', 'u', 'prețul anual al lui Pro, greșit')
o('A24', CT, "((d.plan === 'proba' || d.plan === 'abonament') && d.pana !== null && acum >= d.pana)",
  "(d.plan === 'proba' && d.pana !== null && acum >= d.pana)", 'u', 'aplicația ține abonamentul după sfârșitul lui')
o('A25', CT, "    && (d['pana'] === null ? d['plan'] !== 'abonament' : numarBun(d['pana'])) && numarBun(d['calculatLa'])",
  "    && (d['pana'] === null || numarBun(d['pana'])) && numarBun(d['calculatLa'])", 'u',
  'un abonament fără sfârșit e un drept bun')
o('A26', CT, "  return plan === 'abonament' && nivel ? { ...d, capabilitati: [...nivel.capabilitati], nivel: nivel.id } : d;",
  "  return plan === 'abonament' && nivel ? { ...d, nivel: nivel.id } : d;", 'u',
  'dreptul ignoră capabilitățile nivelului')

SETURI = {
    'u': ['test/unit/abonamente.test.ts'],
}
