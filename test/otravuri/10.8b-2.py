# Lista de otrăvuri a feliei 10.8↑b-2 (mărunțișurile recenziei lui 10.8↑b, 50715900265; ADR 0187), 21.12.2026, alese de
# autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# Fără „starea în calcul, un obiect nou la fiecare schimbare”: doar o randare în plus, nevăzută în pagină. Echivalentă.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'src/app/Editare.tsx'

o('V01', E, "                <div key={i} data-rol={i === chenar.alese.length - 1 ? 'contur' : i === 0 ? 'motiv' : 'colt'}>", "                <div key={i} data-rol={i === 0 ? 'contur' : i === chenar.alese.length - 1 ? 'motiv' : 'colt'}>", 'e2e', 'panoul numește conturul ca motiv și invers')
o('V02', E, "    if (p.doarCitire) return 'motiv.doar-citire';\n    const v = comandaDesenCota(doc, stareChenar.rez.forme, null, idFoaie);", "    const v = comandaDesenCota(doc, stareChenar.rez.forme, null, idFoaie);", 'e2e', 'verdictul ținut minte uită fila doar de citit')
o('V03', E, "          {chenar.alese.length >= 2 && chenar.alese.length <= 3 ? (", "          {false ? (", 'e2e', 'formele alese nu se mai numesc')
o('V04', E, "    if (stareChenar.fel !== 'gata' || !stareChenar.rez.ok || stareChenar.doc !== doc) return null;", "    if (stareChenar.fel !== 'gata' || !stareChenar.rez.ok) return null;", 'e2e', 'verdictul se judecă și pe un rezultat al altui document (nevăzut: panoul arată atunci „Se calculează…”)')

SETURI = {}
E2E = ['test/e2e/chenar.spec.ts']
