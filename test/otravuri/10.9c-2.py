# Lista de otrăvuri a feliei 10.9↑c-2 (guilloche: reparațiile recenziei lui 10.9↑a–c; ADR 0188), 21.12.2026, alese de autor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


G = 'src/model/guilloche.ts'
E = 'src/app/Editare.tsx'

o('K01', G, "  if (g.s.tip === 'C') return 3 * Math.max(d(g.a, g.s.c1), d(g.s.c1, g.s.c2), d(g.s.c2, g.b));", "  if (g.s.tip === 'C') return d(g.a, g.b);", 'gu', 'cubica judecată după coardă (bucla pierdută)')
o('K02', G, "  return (c / (2 * Math.sin(th / 2))) * th;", "  return c;", 'gu', 'arcul judecat după coardă')
o('K03', E, """            <button type="button" className="principal" data-retea="chenar" disabled""", """            <button type="button" className="principal" data-retea={'chenar'} disabled""", 'cat', '„Fă chenarul” cu numele printr-o expresie: iese din catalog')
o('K04', E, """            <button type="button" className="principal" data-retea="guilloche" disabled""", """            <button type="button" className="principal" data-retea={'guilloche'} disabled""", 'cat', '„Fă guilloche-ul” cu numele printr-o expresie: nu intră în catalog')
# Fără otravă pe `useState<StareChenar>(inCalcul)` (o redesenare în plus la montare, nevăzută din probe) și pe textele
# „Se calculează / nu s-a putut calcula” ale guilloche-ului (calculul ține sub 200 ms, deci starea nu se prinde stabil).

SETURI = {
    'gu': ['test/unit/guilloche.test.ts'],
    'cat': ['test/unit/utilizare.catalog.test.ts'],
}
E2E = []
