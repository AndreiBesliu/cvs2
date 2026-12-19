# Lista de otrăvuri a feliei 10.7↑b (offsetul căilor deschise și colțurile ascuțite în desen; ADR 0186), 19.12.2026, alese de
# autor: colțurile pe căile deschise (capetele, înlocuirea pe loc), colțurile ascuțite (limita, tăietura), banda (semicercurile,
# capetele pe normale, colțurile ei), partea stângă / dreaptă, cubicele, motivele, interfața. La prima rulare a scăpat E02
# (un formular salvat înaintea feliei, fără câmpul căilor deschise), prinsă de proba nouă din `offset.spec.ts`.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/geom/colturi.ts'
F = 'src/app/offsetCalcul.ts'
E = 'src/app/Editare.tsx'

o('C01', C, "  return c.inchis ? [...Array(n).keys()] : [...Array(Math.max(0, n - 2)).keys()].map((i) => i + 1);", "  return [...Array(n).keys()];", 'off', 'capetele căii deschise sunt luate drept colțuri')
o('C02', C, "  const h = limita * d;", "  const h = d;", 'off', 'tăietura stă la o distanță de colț, nu la limită')
o('C03', C, "  if (len(sub(M, V)) > limita * d) return taie ? taiat(c, k, V, M, d, original, limita, P0, N0) : null;", "  if (len(sub(M, V)) > limita * d) return null;", 'off', 'colțul peste limită rămâne rotunjit la Ascuțite')
o('C04', C, "  return colturiCaOriginalul(original, d, iesire, l, true);", "  return colturiCaOriginalul(original, d, iesire, LIMITA_PRELUNGIRE, true);", 'off', 'limita aleasă e ignorată')
o('C05', C, "    : colturi === 'ascutite' ? colturiAscutite(original, d, iesire, limita) : colturiCaOriginalul(original, d, iesire);", "    : colturiCaOriginalul(original, d, iesire);", 'off', 'Ascuțite e ca originalul')
o('C06', C, "  if (c.inchis) return { inchis: true, varfuri: [...noi, ...rotit(", "  if (true) return { inchis: true, varfuri: [...noi, ...rotit(", 'off', 'calea deschisă iese închisă și rotită după un colț')
o('F01', F, "  const dreapta = inv.varfuri.map((v, i) => (i === inv.varfuri.length - 1 ? { p: v.p, s: arc(-1) } : v));", "  const dreapta = inv.varfuri.map((v, i) => (i === inv.varfuri.length - 1 ? { p: v.p, s: arc(1) } : v));", 'off', 'semicercul capătului de început e pe dinăuntru')
o('F02', F, "  if (!peNormala(l0, r0, S) || !peNormala(l1, r1, E)) return null;", "", 'off', 'o parte tăiată la capăt intră în bandă')
o('F03', F, "        const r = offsetDeschis(c, deschise === 'stanga' ? d : -d);", "        const r = offsetDeschis(c, deschise === 'stanga' ? -d : d);", 'off', 'stânga și dreapta inversate')
o('F04', F, "        adauga(aplicaColturi(curat.contur, d, [banda], colturi, limita));", "        adauga([banda]);", 'off', 'banda ignoră colțurile')
o('F05', F, "    const c = faraCubice(conturElement(e));", "    const c = conturElement(e);", 'off', 'cubicele nu intră ca biarce')
o('F06', F, "  if (forme.length === 0) return sarite > 0 ? 'fara-contur' :", "  if (forme.length === 0) return sarite > 0 ? 'esuat' :", 'off', 'doar un relief: motivul greșit')
o('F07', F, "  const deschise = opt.deschise ?? 'banda';", "  const deschise = opt.deschise ?? 'stanga';", 'off', 'implicitul nu e banda')
o('E01', E, "    if (limita === null || limita < 1 || limita > 100) return 'limita' as const;", "    if (limita === null) return 'limita' as const;", 'e2e', 'limita în afara marginilor trece')
o('E02', E, "      deschise: o.deschise === 'stanga' || o.deschise === 'dreapta' ? o.deschise : 'banda',", "      deschise: o.deschise === 'banda' || o.deschise === 'dreapta' ? o.deschise : 'stanga',", 'e2e', 'formularul pornește pe Stânga')

SETURI = {
    'off': ['test/unit/offset-desen.deschise.test.ts', 'test/unit/offset-desen.deschise.oracol.test.ts', 'test/unit/offset-desen.test.ts', 'test/unit/geom.colturi.test.ts'],
}
E2E = ['test/e2e/offset.spec.ts']
