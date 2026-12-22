# Lista de otrăvuri a feliei 10.9↑d (catalogul controalelor: expresiile refuzate, cu excepțiile lor; ADR 0262), 21.12.2026,
# alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# Din 22.12.2026 (felia 10.9↑e-7), M03 și M06 sunt mutate pe codul nou (`poz` în locul lui `m.index`);
# din felia 10.9↑e-8, și M08.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'scripts/catalog-controale.ts'
X = 'scripts/catalog-exceptii.ts'

o('M01', C, "    neiertate: deIertat.filter((g) => !iertate.has(cheie(g.fisier, g.atribut, g.expresie))),", "    neiertate: [],", 'ca', 'nicio expresie refuzată')
o('M02', C, "    ramase: exceptii.filter(([f, a, e]) => !vazute.has(cheie(f, a, e)))\n", "    ramase: [].filter(() => true)\n", 'ca', 'excepțiile rămase fără sursă nu se mai spun')
o('M03', C, "      if (!peControl(text, poz)) continue;\n      const acolada", "      const acolada", 'ca', 'și expresiile de pe elemente care nu sunt controale')
o('M04', C, "  const atribute = NUMIRE.filter(([, p]) => !DIN_COD.has(p)).map(([a]) => a);", "  const atribute = NUMIRE.map(([a]) => a);", 'ca', 'și atributele puse de cod (acțiuni, unelte)')
o('M05', C, "      else if (c === '$' && text[j + 1] === '{') { stiva.push('{'); j++; }", "      else if (c === '$' && text[j + 1] === '{') { j++; }", 'ca', 'șablonul cu ${…} în el se taie greșit')
o('M06', C, "const linie = text.slice(0, poz).split('\\n').length;", "const linie = text.slice(0, poz).split('\\n').length - 1;", 'ca', 'rândul greșit')
o('M07', C, "const cheie = (fisier: string, atribut: string, expresie: string): string => `${fisier}\\t${atribut}\\t${expresie.replace(/\\s+/g, ' ').trim()}`;", "const cheie = (fisier: string, atribut: string, expresie: string): string => `${fisier}\\t${atribut}\\t${expresie}`;", 'ca', 'spațiile nu se mai strâng în cheie')
o('M08', C, "    return 1;\n  }\n  const catalog = [...nume.keys()].sort();", "  }\n  const catalog = [...nume.keys()].sort();", 'ca', 'scriptul nu mai iese cu eroare (doar `node scripts/catalog-controale.ts` o vede)')
o('M09', X, "  [\"src/ui/exportPoze.tsx\", \"data-camp\", \"camp\", 'cod'],\n", "", 'ca', 'o excepție lipsă')

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts'],
}
E2E = []
