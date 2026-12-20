# Lista de otrăvuri a feliei 28.2↑-23: Aspectul oferă Clasicul („Oferă-l acum”, 20.12), focusul ferestrei pe un aranjament
# care se poate alege, aceeași interogare a telefonului în carcasă și în CSS-ul Clasicului, refuzurile ținute înaintea
# editării golite la altă selecție și la o acțiune reușită, iar unul nearătat nu-l acoperă pe cel care s-ar vedea.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


APP = 'src/app/App.tsx'
ED = 'src/app/Editare.tsx'
SETURI = {
    'unit': ['test/unit/aspectFocus.test.ts', 'test/unit/aranjamentClasic.test.ts'],
}
E2E = ['test/e2e/clasic.stare.spec.ts', 'test/e2e/aranjament.spec.ts', 'test/e2e/clipboard.spec.ts']

o('F01', 'src/ui/incarcaAranjament.ts', "export const ARANJAMENTE_OFERITE: readonly IdAranjament[] = ARANJAMENTE_DISPONIBILE;",
  "export const ARANJAMENTE_OFERITE: readonly IdAranjament[] = ARANJAMENTE_DISPONIBILE.filter((i) => i !== 'clasic');", 'e2e',
  'Aspectul nu oferă Clasicul (ca în 28.2↑-21)')
o('F02', 'src/app/aspectFocus.ts', "  return oferite.includes(ales) ? ales : oferite[0];", "  return ales;", 'unit',
  'focusul pe un aranjament oprit: cade pe pagină')
o('F03', 'src/ui/clasic.css', "@media not (max-width: 40rem) {", "@media (min-width: 40.0625rem) {", 'unit',
  'golul dintre 640 și 641 px: carcasa randează Clasicul, iar CSS-ul îi ascunde locurile')
o('F04', APP, "  useEffect(() => { refuzuriAsteptate.current = []; }, [selectie]);\n", "", 'e2e',
  'un refuz ținut pentru rândul de dinainte apare la montare, după alt rând ales')
o('F05', APP, "      if (!r.ok) spuneRefuzul(id, r.motiv);\n      else refuzuriAsteptate.current = [];\n",
  "      if (!r.ok) spuneRefuzul(id, r.motiv);\n", 'e2e', 'un refuz ținut apare la montare după un Ctrl+C reușit')
o('F06', APP, "    for (let i = r.length - 1; i >= 0; i--) if (f(r[i]!.id, r[i]!.motiv)) break;",
  "    const u = r.at(-1); if (u) f(u.id, u.motiv);", 'e2e', 'doar ultimul refuz: unul nearătat (Ctrl+Y) îl acoperă pe Ctrl+X')
o('F07', ED, "      else return false;\n      return true;", "      return true;", 'e2e',
  'editarea spune că a arătat un refuz pe care nu-l arată: Ctrl+Y oprește căutarea, Ctrl+X nu se mai spune')
