# Lista de otrăvuri a feliei 10.9↑e (catalogul controalelor: valorile citite din sursă; ADR 0262), 21.12.2026, alese de
# autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'scripts/catalog-controale.ts'

o('V01', C, "  const valori = valoriExpresie(text, m.index, expresie);", "  const valori = null as string[] | null;", 'ca', 'nicio valoare citită')
o('V02', C, "    const a = valoriLiterale(e.slice(q + 1, k));\n    const b = valoriLiterale(e.slice(k + 1));\n    return a && b ? [...a, ...b] : null;", "    const a = valoriLiterale(e.slice(q + 1, k));\n    return a;", 'ca', 'doar prima ramură a condiției')
o('V03', C, "    if (adanc > 0) { adanc--; j = k; continue; }", "", 'ca', 'condiția înlănțuită în prima ramură se taie greșit')
o('V04', C, "    } else if (adanc === 0 && c === semn) return j;", "    } else if (c === semn) return j;", 'ca', 'semnul și din paranteze')
o('V05', C, "  while (q >= 0 && (e[q + 1] === '?' || e[q + 1] === '.' || e[q - 1] === '?')) q", "  while (q >= 0 && false) q", 'ca', '?? și ?. luate drept condiție')
o('V06', C, "  return valori.length > 0 && valori.every((v) => v !== null) ? (valori as string[]) : null;", "  return valori.filter((v) => v !== null) as string[];", 'ca', 'o listă cu un element care nu e șir')
o('V07', C, "    candidati.push({ poz: m.index + m[0].indexOf('.map('), valori: lista(m[1]!) });", "    candidati.push({ poz: m.index, valori: lista(m[1]!) });", 'ca', 'lista scrisă pierde la parcurgerea de la același loc')
o('V08', C, "  for (const p of legari) candidati.push({ poz: p, valori: null });", "  void legari;", 'ca', 'o parcurgere fără listă nu mai ascunde una de mai sus')
o('V09', C, "  return candidati.sort((a, b) => cel(b) - cel(a))[0]?.valori ?? null;", "  return candidati.sort((a, b) => cel(a) - cel(b))[0]?.valori ?? null;", 'ca', 'cea mai depărtată declarație câștigă')
o('V10', C, "    rezultat = rezultat.flatMap((r) => parte.map((x) => r + x));", "    rezultat = rezultat.map((r) => r + parte[0]);", 'ca', 'doar prima valoare a unei părți din șablon')
o('V11', C, "  if (/^[A-Za-z_$][\\w$]*$/.test(e)) return valoriVariabila(text, poz, e);", "", 'ca', 'variabilele nu se mai citesc')
o('V12', C, "      if (n !== null) nume.add(n);\n    }\n  }\n  return [...nume].sort();", "    }\n  }\n  return [...nume].sort();", 'ca', 'valorile citite nu intră în catalog')
o('V13', C, "  const deIertat = gasite.filter((g) => g.valori === undefined);", "  const deIertat = gasite;", 'ca', 'și ce se citește cere excepție')
o('V14', C, "${citite.has(cheie(f, a, e)) ? ' se citește din sursă' : ' nu mai e în sursă'}", "${' nu mai e în sursă'}", 'ca', 'refuzul nu spune că se citește')
o('V15', C, "      + ` ${JSON.stringify([g.fisier, g.atribut, g.expresie, 'cod'])}, cu motivul potrivit în locul lui 'cod'`),", "      + ', cu motivul'),", 'ca', 'refuzul fără rândul gata de lipit')

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts'],
}
E2E = []
