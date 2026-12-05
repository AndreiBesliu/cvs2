# Lista de otrăvuri a feliei 17.B↑a (așezarea pe benzi, ghilotina; ADR 0308 §1), 05.12.2026, alese de autor: ordinea pe
# grosime, potrivirea în bandă (grosimea și lungimea rămasă), banda nouă (după cea de dinainte, cu distanța), banda pieselor
# rămase (cu distanța lor), direcția benzilor după foaie, pasul pe bandă, cele două orientări ale rotirii, judecata alegerii și
# alegerea ținută. Prinse de probele pe hârtie, pe oracolul independent al ghilotinei și pe foile la întâmplare (setul „u”), iar
# fereastra de e2e. Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AS = 'src/model/asezare.ts'
AT = 'src/app/asezareTinuta.ts'
DA = 'src/app/DialogAsezare.tsx'

o('B00', AS, 'export const ASEZARE_MAXIM = 1000;', 'export const ASEZARE_MAXIM = 1000;\nconst NEFOLOSIT_B = 1;', 'u', 'martorul (trebuie să scape)')
# B01 și B02, mutate pe 05.12 pe sortarea pe fiecare foaie (reparația din recenzia 47557740877, `17.B-a2.py`).
o('B01', AS, '      const peFoaie = [...rest].sort((a, b) => gros(b) - gros(a) || ordinea.get(a)! - ordinea.get(b)!);',
  '      const peFoaie = [...rest];', 'u', 'pe benzi, fără cele mai groase întâi')
# B02 de la prima rulare (fără grosimea benzii în potrivire) era echivalentă: bucățile vin cele mai groase întâi, deci încap
# mereu în grosimea benzilor de dinainte. Condiția, scoasă din cod; în locul ei, ordinea întoarsă.
o('B02', AS, '      const peFoaie = [...rest].sort((a, b) => gros(b) - gros(a) || ordinea.get(a)! - ordinea.get(b)!);',
  '      const peFoaie = [...rest].sort((a, b) => gros(a) - gros(b) || ordinea.get(a)! - ordinea.get(b)!);', 'u', 'pe benzi, cele mai subțiri întâi')
o('B03', AS, '        let banda = benziF.find((x) => x.p + lung(b) <= L - mL + EPS);',
  '        let banda = benziF.find((x) => x.p + lung(b) <= L + EPS);', 'u', 'banda trece de marginea foii')
o('B04', AS, '          const a = ultima ? ultima.a + ultima.g + dG : start;', '          const a = ultima ? ultima.a + ultima.g : start;', 'u',
  'banda nouă fără distanța dintre benzi')
o('B05', AS, '      const start = f.obstacole.reduce((a, o) => Math.max(a, oriz ? o.v1 + o.gy : o.u1 + o.gx), mG);',
  '      const start = f.obstacole.reduce((a, o) => Math.max(a, oriz ? o.v1 : o.u1), mG);', 'u', 'banda pieselor rămase fără distanța lor')
o('B06', AS, '      const oriz = f.W >= f.H;', '      const oriz = true;', 'u', 'benzile mereu orizontale')
o('B07', AS, '        banda.p += lung(b) + dL;', '        banda.p += lung(b);', 'u', 'piesele din bandă lipite, fără distanță')
o('B08', AS, "  const cu = opt.asezarea === 'benzi' ? [varianta(true, lungPeBenzi), varianta(true, !lungPeBenzi)] : [varianta(true)];",
  "  const cu = opt.asezarea === 'benzi' ? [varianta(true, lungPeBenzi)] : [varianta(true)];", 'u', 'rotirea pe benzi doar cu latura lungă de-a lungul benzilor')
o('B09', AS, "    if (opt.asezarea === 'benzi') return benziPeFoi(coada, preaMari, locuri, pune);\n", '', 'u', 'pe benzi, așezarea liberă')
o('B10', AS, "    && (o.asezarea === 'libera' || o.asezarea === 'benzi');", "    && true;", 'u', 'o alegere necunoscută primită')
o('B11', AT, '      ordinea: o.ordinea, rotirea: o.rotirea, asezarea: o.asezarea,', "      ordinea: o.ordinea, rotirea: o.rotirea, asezarea: 'libera',", 'u',
  'alegerea „pe benzi” nu se ține minte')
o('E01', DA, "              <input type=\"radio\" name=\"aseaza-asezarea\" data-aseaza={`asezarea-${o}`} checked={alegeri.asezarea === o} onChange={() => { alege({ asezarea: o }); }} />",
  "              <input type=\"radio\" name=\"aseaza-asezarea\" data-aseaza={`asezarea-${o}`} checked={alegeri.asezarea === o} onChange={() => { alege({}); }} />", 'e2e',
  'în fereastră, „pe benzi” nu se alege')

SETURI = {
    'u': ['test/unit/asezare.ghilotina.test.ts', 'test/unit/asezare.test.ts'],
}
E2E = ['test/e2e/asezare.spec.ts']
