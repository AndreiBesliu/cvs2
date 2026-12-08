# Lista de otrăvuri a feliei 3.Bi (sursele extensiilor fără tipuri, la fel pe orice Node), 08.12.2026, alese de autor.
# `stripTypeScriptTypes` scrie U+00A0 (Node 26.13) sau un spațiu (26.14) în locul unei litere de doi octeți dintr-un
# comentariu golit; `faraTipuri` (scripts/faraTipuri.ts) scrie mereu un spațiu. Otrăvurile sunt pe ajutor și pe locul în care
# construcția pachetului Easy 3Draw îl folosește. Pe `index.js` (din `intrare.ts`) și pe `impacheteaza-extensie.ts`, golirea
# directă e echivalentă azi (sursele lor ies la fel pe ambele versiuni), deci nu sunt otrăvite.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit, pe Node 26.13 (al CI-ului).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FT = 'scripts/faraTipuri.ts'
CT = 'scripts/construieste-trenulet.ts'

# martorul: nu schimbă ce face ajutorul, deci trebuie să scape
o('B00', FT, "    if (c === 0x20) continue;\n", "    if (c === 0x20) continue; // spațiul rămâne\n", 'fara', 'martorul (un comentariu în plus)')
# --- ajutorul
o('B01', FT, "    if (c === 0x20) continue;\n", "    if (c === 0x20 || c === 0xa0) continue;\n", 'fara',
  'U+00A0 pus de Node 26.13 rămâne în ieșire (amprenta pachetului, alta pe 26.13 și pe 26.14)')
o('B02', FT, "  if (iesire.length !== sursa.length) {\n", "  if (false) {\n", 'fara', 'o ieșire de altă lungime e primită')
o('B03', FT, "    if (!/\\s/.test(iesire[i]!)) throw", "    if (false) throw", 'fara', 'o ieșire care schimbă altceva decât golurile e primită')
o('B04', FT, "  return inceput === 0 ? iesire : rezultat + iesire.slice(inceput);", "  return iesire;", 'fara',
  'ieșirea lui Node, neatinsă')
# --- construcția pachetului: scripturile planificatorului trec iar direct prin Node
o('B05', CT, "const faraTipuri = (...p: string[]): string => faraTipuriCanonic(citeste(...p));",
  "const faraTipuri = (...p: string[]): string => process.getBuiltinModule('node:module').stripTypeScriptTypes(citeste(...p), { mode: 'strip' });",
  'fara', 'scripturile pachetului (js/atelier.js) din golirea directă a lui Node, cu U+00A0 pe 26.13')

SETURI = {
    'fara': ['test/unit/faraTipuri.test.ts', 'test/unit/biblioteca.constructie.test.ts'],
}
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
