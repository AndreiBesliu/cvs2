# Lista de otrăvuri a feliei 29.A↑b-2 (catalogul abonamentelor scris din admin: `pregatesteCatalog` și callable-ul
# `abonamente`, cu Stripe fals; ADR 0400 §G), 06.12.2026, alese de autor: id-urile Stripe puse doar de server, prețul nou
# și cel vechi de arhivat, revizia și confirmarea cu numărul abonaților (Q9), nivelul cu abonați care nu se șterge, condițiile
# reducerilor și codurile oprite, versiunea, permisiunea `abonamente.administreaza` (Q11 b), versiunea văzută, cheile de
# idempotență, istoricul și auditul, abonații numărați cât abonamentul încă există în Stripe. Prinse de `abonamente.catalog.test.ts` (set `u`) și de
# `functions/test/abonamente.emulator.test.ts` (set `e`, rulat cu `firebase emulators:exec --only auth,firestore,functions,storage`
# și `node --test --test-concurrency=1`). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PC = 'shared/abonamenteCatalog.ts'
AC = 'functions/src/abonamente/actiuni.ts'

o('C00', PC, "export type StareSincronizare = 'sincronizat' | 'de-reluat' | 'fara-stripe';",
  "export type StareSincronizare = 'sincronizat' | 'de-reluat' | 'fara-stripe';\nconst NEFOLOSIT_C = 1;", 'u', 'martorul (trebuie să scape)')
o('C01', PC, "revizie: (vechi?.revizie ?? 0) + (schimbat ? 1 : 0) };", "revizie: (vechi?.revizie ?? 0) };", 'u',
  'revizia nu crește la capabilitățile schimbate')
o('C02', PC, "  if (confirmari.length > 0 && !confirmat) return { fel: 'confirma', confirmari };\n", '', 'u',
  'schimbarea pe un nivel cu abonați trece fără confirmare')
o('C03', PC, "    if ((abonati[n.id] ?? 0) > 0) return { fel: 'refuz', motiv: 'nivel-cu-abonati', nivel: n.id };\n", '', 'u',
  'un nivel cu abonați se șterge')
o('C04', PC, "  const produs = vechi?.stripeProdus ?? null;", "  const produs = cerut.stripeProdus ?? vechi?.stripeProdus ?? null;", 'u',
  'id-ul produsului trimis de admin e crezut')
o('C05', PC, "    const acelasi = v !== undefined && v.stripe !== null && v.suma === cerut.preturi[per].suma;",
  "    const acelasi = v !== undefined && v.stripe !== null;", 'u', 'un preț schimbat păstrează prețul Stripe vechi')
o('C06', PC, "vechi: v?.stripe ?? null });", "vechi: null });", 'u', 'prețul vechi nu se arhivează')
o('C07', PC, "  return JSON.stringify([r.cod, r.fel, r.valoare, r.durata, [...r.niveluri].sort(), r.pana, r.maxFolosiri]);",
  "  return JSON.stringify([r.cod, r.fel, r.durata, [...r.niveluri].sort(), r.pana, r.maxFolosiri]);", 'u',
  'altă valoare a reducerii păstrează cuponul vechi')
o('C08', PC, "    if (!idRed.has(r.id) && r.stripeCod !== null && r.activa) pasi.push({ fel: 'cod-activ', reducere: r.id, cod: r.stripeCod, activ: false });\n",
  '', 'u', 'codul unei reduceri scoase rămâne activ în Stripe')
o('C09', PC, "catalog: { versiune: (vechi?.versiune ?? 0) + 1, niveluri, reduceri }", "catalog: { versiune: (vechi?.versiune ?? 0), niveluri, reduceri }",
  'u', 'versiunea nu crește')
o('C10', PC, "    if (vechi.activa !== cerut.activa) pasi.push(", "    if (false) pasi.push(", 'u', 'o reducere oprită rămâne activă în Stripe')
o('C11', AC, "    if (!eu.permisiuni.has('abonamente.administreaza')) throw new HttpsError('permission-denied', 'rolul tău nu administrează abonamentele');\n    const k = await tx.get(refCatalog(db));", "    if (false) throw new HttpsError('permission-denied', 'rolul tău nu administrează abonamentele');\n    const k = await tx.get(refCatalog(db));", 'e',
  'oricine din personal (sau orice cont) scrie catalogul')
o('C12', AC, "  if (vazuta !== versiune) throw new HttpsError('aborted', 'catalogul s-a schimbat de când l-ai deschis; reîncarcă-l');\n",
  '', 'e', 'versiunea văzută nejudecată (o scriere peste alta)')
o('C13', AC, "    const cheie = cheiePas(continutPas(p, niveluri, reduceri, catalog.versiune, generatiiInainte));",
  "    const cheie = cheiePas({ i, versiune: catalog.versiune });", 'e', 'cheile de idempotență după poziție, nu după conținut')
o('C14', AC, "    tx.create(refCatalog(db).collection('istoric').doc(String(catalog.versiune)), { catalog, cand, cine: r.cine, stripe: stare, ramasi: ramasi.length });\n",
  '', 'e', 'fără istoric')
o('C15', AC, "      cand, cine: r.cine, rol: r.rol, actiune: 'abonamente.catalog',",
  "      cand, cine: r.cine, rol: r.rol, actiune: 'abonamente.altceva',", 'e', 'auditul cu altă acțiune')
o('C16', AC, "      return a !== null && abonamentExistent(a);", "      return a !== null;", 'e',
  'abonații numărați și cei anulați')
o('C17', AC, "  if (p.fel === 'confirma') return { ok: false, confirmari: p.confirmari };",
  "  if (p.fel === 'confirma') return { ok: false, confirmari: [] };", 'e', 'confirmarea fără numărul abonaților')
o('C18', AC, "  const f: Facut = stripe ? await faInStripe(stripe, r.catalog, r.pasi, r.generatii) : { catalog: r.catalog, facuti: 0, eroare: null, generatii: r.generatii };",
  "  const f: Facut = { catalog: r.catalog, facuti: 0, eroare: null, generatii: r.generatii };", 'e', 'catalogul scris fără să fie dus în Stripe')

SETURI = {
    'u': ['test/unit/abonamente.catalog.test.ts'],
    'e': ['functions/test/abonamente.emulator.test.ts'],
}
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): C11.
