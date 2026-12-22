# Lista de otrăvuri a feliei 10.9↑e-2 (catalogul controalelor: o legare a numelui fără listă lasă valorile necunoscute;
# ADR 0262), 22.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'scripts/catalog-controale.ts'

o('W01', C, "(?:'[^']*'|\"[^\"]*\"))+)\\\\s*[,)=]`, 'g'))) {", "(?:'[^']*'|\"[^\"]*\"))+)`, 'g'))) {", 'ca', 'tipul din șiruri citit și neîncheiat (| string)')
o('W02', C, "/\\(([^()]*)\\)\\s*(?::[^=;{}()]*)?(?:=>|\\{)|\\bfunction", "/\\(([^()]*)\\)\\s*(?::[^=;{}()]*)?(?:=>)|\\bfunction", 'ca', 'parametrul unei metode nu ascunde lista')
o('W03', C, "(?:=>|\\{)|\\bfunction\\b[^(]*\\(([^()]*)\\)/g", "(?:=>|\\{)|\\bfunctiune\\b[^(]*\\(([^()]*)\\)/g", 'ca', 'parametrul unei function nu ascunde lista')
o('W04', C, "    if (!dupaLista && cuNumele(m[1] ?? m[2] ?? '')) legari.push(m.index);", "    if (!dupaLista && false) legari.push(m.index);", 'ca', 'parametrii săgeții nu ascund lista')
o('W05', C, "    const dupaLista = candidati.some((c) => c.valori && c.poz + '.map('.length === m.index);", "    const dupaLista = false;", 'ca', 'parametrii lui .map ascund chiar lista lor')
o('W06', C, "  const cuNumele = (t: string): boolean => new RegExp(`(?<![\\\\w$.])${n}(?![\\\\w$])`).test(t);", "  const cuNumele = (t: string): boolean => new RegExp(`^\\\\s*${n}(?![\\\\w$])`).test(t);", 'ca', 'doar primul parametru, fără destructurări')
o('W07', C, "    if (!m[0].startsWith('const') && !m[0].startsWith('let') && !m[0].startsWith('var')) legari.push(m.index);", "    if (false) legari.push(m.index);", 'ca', 'parametrul unic fără paranteze nu ascunde lista')
o('W08', C, "    else if (cuNumele(m[0].replace(/^(const|let|var)/, ''))) legari.push(m.index);", "", 'ca', 'const v și destructurarea nu ascund lista')
o('W09', C, "\\b(?:const|let|var)\\\\s+(?:${n}\\\\b|[{[][^=;]*[}\\\\]]\\\\s*=)", "\\b(?:const|let|var)\\\\s+(?:${n}\\\\b)", 'ca', 'destructurarea const nu ascunde lista')

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts'],
}
E2E = []
