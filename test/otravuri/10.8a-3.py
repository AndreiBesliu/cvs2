# Lista de otrăvuri a feliei 10.8↑a-3 (laturile tăiate pe bisectoare, fără motiv de colț; ADR 0187), 20.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/model/chenar.ts'

o('Q01', F, "bis.set(k.varf, { inceput: Math.min(vmin * t, vmax * t),", "bis.set(k.varf, { inceput: 0,", 'ch', 'laturile nu se mai prelungesc și nu se scurtează: colțul din afară rămâne gol')
o('Q02', F, "bis.set(k.varf, { inceput: Math.min(vmin * t, vmax * t),", "bis.set(k.varf, { inceput: Math.min(0, vmax * t),", 'ch', 'prelungirea uită partea de sub contur (la centru), iar înăuntru nu se mai scurtează')
o('Q03', F, "m: unit({ x: ni.x + no.x, y: ni.y + no.y })", "m: unit({ x: ni.x - no.x, y: ni.y - no.y })", 'ch', 'tăietura pe cealaltă diagonală, nu pe bisectoare')
o('Q04', F, "semn: Math.sign(cruce(b.m, b.to)), raza", "semn: -Math.sign(cruce(b.m, b.to)), raza", 'ch', 'la începutul laturii se păstrează partea greșită')
o('Q05', F, "[lat.bi0, lat.bi0 && u0 < lat.bi0.raza + 1e-9]", "[lat.bi0, lat.bi0 && u0 < lat.t0 + 1e-9]", 'ch', 'se taie doar primul motiv, nu toate cele atinse de bisectoare')
# Fără Q06 („motivele tăiate de tot rămân goale”): cu începutul la min(v · tan(φ / 2)), niciun motiv nu rămâne întreg dincolo
# de bisectoare; ramura e doar de pază, deci otrava ar fi echivalentă.
o('Q07', F, "const pastrat = (p: P): boolean => g(p) >= -EPS_TAIERE;", "const pastrat = (p: P): boolean => g(p) > EPS_TAIERE;", 'ch', 'un punct pe bisectoare nu se mai păstrează')
o('Q08', F, "        if (Math.hypot(start.x - capat.x, start.y - capat.y) > 1e-12) bs.push({ a: capat, b: start });", "", 'ch', 'forma tăiată nu se mai închide pe bisectoare cu o linie (o închide segmentul ultimului vârf, dar ca linie implicită nu mai e scrisă)')
o('Q09', F, "    const ord = [...trec].sort((x, y) => x.l - y.l);", "    const ord = [...trec];", 'ch', 'trecerile nu se ordonează pe dreaptă: legăturile greșite')
o('Q10', F, "      for (const q of piese) { if (q.tine) run.push(q.b); else inchide(); }", "      for (const q of piese) run.push(q.b);", 'ch', 'liniile deschise nu se taie')
o('Q11', F, "    return { p: { x: c.p.x + u * c.t.x, y: c.p.y + u * c.t.y }, t: c.t, kappa: 0 };", "    return c;", 'ch', 'prelungirea de dinainte rămâne în capătul laturii')
o('Q13', F, "        if (k > 0) b0 = { ...b0, a: peDreapta(b0.a) };\n", "", 'ch', 'punctul de intrare rămâne lângă dreaptă, nu pe ea')
o('Q14', F, "  const bi = { ...bi0, m: unit(bi0.m) };", "  const bi = bi0;", 'ch', 'direcția dreptei nu se mai normează')
o('Q12', F, "    const imbinari = [...lungimiImbinari(G), ...(lat.t0 < 0 ? [0] : []), ...(lat.t1 < 0 ? [G.lungime] : [])];", "    const imbinari = lungimiImbinari(G);", 'ch', 'capetele prelungirii nu rup curbele motivului')

SETURI = {
    'ch': ['test/unit/chenar.test.ts'],
}
E2E = []
