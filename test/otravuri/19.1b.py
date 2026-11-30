# Lista de otrăvuri a feliei 19.1↑b („Strat din formă”; ADR 0325 §1), 29.11.2026, alese de autor: contururile duse în grila
# reliefului la scara foii (`src/relief/formaPeGrila.ts`), cererea `din-forma` a workerului reliefului (`src/jobs/calculRelief.ts`),
# ținta din selecție (`src/model/stratForma.ts`), instanța dată acțiunii `document.forma` (`src/ui/actiuniDocumentCalcul.ts`),
# stratul pus pe relief (`src/app/reliefForma.ts`) și câmpurile panoului (`src/app/StratFormaRelief.tsx`). Prinse de
# `relief.forma.strat.test.ts`, `relief.straturi.actiune.test.ts` și, în aplicația construită, de `relief.forma.spec.ts`.
# Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


G = 'src/relief/formaPeGrila.ts'
C = 'src/jobs/calculRelief.ts'
T = 'src/model/stratForma.ts'
A = 'src/ui/actiuniDocumentCalcul.ts'
R = 'src/app/reliefForma.ts'
P = 'src/app/StratFormaRelief.tsx'
# Câmpurile profilului, scoase din panou în 19.1↑c-6 (comune cu rețeta și relieful din text); ancorele mutate în 19.1↑i.
Q = 'src/app/campuriProfil.tsx'

o('B00', G, "/** Contururile de pe foaie `lume`, în sistemul grilei reliefului cu matricea `m` pe foaie, la scara foii (celula grilei × scara). */",
  "/** Contururile de pe foaie `lume`, în sistemul grilei reliefului cu matricea `m` pe foaie, la scara foii (celula grilei × scara).  */", 'unit',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')
o('B01', G, "  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));", "  const s = 1;", 'unit',
  'scara matricei uitată: un relief mărit ia distanța în mm de relief, nu pe foaie')
o('B02', G, "  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));", "  const s = Math.abs(m.a * m.d - m.b * m.c);", 'unit',
  'scara pătrată (determinantul în loc de rădăcina lui)')
o('B03', G, "  const g: Matrice = { a: s * inv.a, b: s * inv.b, c: s * inv.c, d: s * inv.d, e: s * inv.e, f: s * inv.f };",
  "  const g: Matrice = { a: s * inv.a, b: s * inv.b, c: s * inv.c, d: s * inv.d, e: inv.e, f: inv.f };", 'unit',
  'mutarea neînmulțită cu scara: contururile alunecă în grila unui relief mărit')
o('B04', G, "  const g: Matrice = { a: s * inv.a, b: s * inv.b, c: s * inv.c, d: s * inv.d, e: s * inv.e, f: s * inv.f };",
  "  const g: Matrice = { a: s * inv.a, b: s * inv.c, c: s * inv.b, d: s * inv.d, e: s * inv.e, f: s * inv.f };", 'unit',
  'inversa transpusă: un relief rotit primește cercul rotit invers')
o('B05', G, "  const inv = esteSimilitudine(m, TOLERANTA_SIMILITUDINE_LUME) ? inversa(m) : null;", "  const inv = inversa(m);", 'unit',
  'o matrice neuniformă trece (iar un arc aruncă în loc de refuzul spus)')
o('B06', C, "  const r = stratDinForma({ nx: c.nx, ny: c.ny, celula: c.celulaFoaie }, c.contururi, c.parametri, dinGrosime);",
  "  const r = stratDinForma({ nx: c.nx, ny: c.ny, celula: c.celula }, c.contururi, c.parametri, dinGrosime);", 'unit',
  'grila contururilor cu celula reliefului, nu cu cea de pe foaie (relieful mărit)')
o('B07', C, "c.parametri, dinGrosime);\n  if (!r.ok) return { ok: false, cod: 'forma', detaliu: r.motiv };", "c.parametri, dinGrosime);\n  if (!r.ok) return { ok: false, cod: 'gol', detaliu: r.motiv };", 'unit',
  'refuzul profilului cu codul imaginii goale')
o('B08', C, "  if (motivGrila(g) !== null || !(c.celulaFoaie > 0 && Number.isFinite(c.celulaFoaie))) return { ok: false, cod: 'celula' };\n  const dinGrosime",
  "  if (motivGrila(g) !== null) return { ok: false, cod: 'celula' };\n  const dinGrosime", 'unit',
  'celula pe foaie nulă trece de cerere')
o('B09', T, "    else if (f.tip === 'cale' && !f.inchis) deschise++;", "    else if (f.tip === 'cale' && f.inchis) deschise++;", 'unit',
  'închise și deschise numărate invers')
o('B10', T, "  if (reliefuri.length > 1) return { fel: 'mai-multe-reliefuri' };", "", 'unit',
  'cu două reliefuri alese, primul e luat pe tăcute')
o('B11', T, "    if (n.tip === 'grup') { for (const c of n.copii) umbla(instanta, c); return; }", "    if (n.tip === 'grup') return;", 'unit',
  'grupul piesei nu e citit: relieful din imagine (un element într-un grup) nu se găsește')
o('B12', A, "  const tinta = ctx.instantaEditata ? ctx.instantaEditata() : alese.length === 1 ? alese[0] : undefined;",
  "  const tinta = alese.length >= 1 ? alese[0] : undefined;", 'unit',
  'ținta e prima aleasă, nu instanța dată')
o('B13', A, "  if (!f || tinta === undefined || !alese.includes(tinta)) return null;", "  if (!f || tinta === undefined) return null;", 'unit',
  'o instanță din afara selecției se poate edita')
o('B14', A, "      if (ctx.selectie().length > 1 && !ctx.instantaEditata) return 'motiv.o-singura-selectie';",
  "      if (ctx.selectie().length > 1) return 'motiv.o-singura-selectie';", 'unit',
  'cu ținta dată, două instanțe alese tot se refuză')
o('B15', R, "  const nou = cuStratNou(f, { dale: r.amprenta, nume, mod, vizibil: true, reteta });", "  const nou = cuStratNou(f, { dale: r.amprenta, nume, mod, vizibil: false, reteta });", 'e2e',
  'stratul pus ascuns: nu se taie')
o('B16', R, "  const inchise = contururi.filter((c) => c.inchis);", "  const inchise = contururi.filter((c) => !c.inchis);", 'e2e',
  'doar contururile deschise ajung la worker: nicio regiune')
o('B17', Q, "    return typeof x === 'number' && !(x > 0) ? { camp: eticheta, motiv: 'prop.relief.forma.pozitiv' } : x;",
  "    return x;", 'e2e', 'scara 0 trece de câmp (refuzul vine abia din worker, ca regiune goală)')
o('B18', Q, "    } else profil = { fel: c.profil, inaltime: h };", "    } else profil = { fel: c.profil, inaltime: h / 2 };", 'e2e',
  'înălțimea profilului citită pe jumătate')


# ---- Seturile ----
SETURI = {
    'unit': ['test/unit/relief.forma.strat.test.ts', 'test/unit/relief.straturi.actiune.test.ts'],
    'e2e': [],
}
E2E = ['test/e2e/relief.forma.spec.ts']
