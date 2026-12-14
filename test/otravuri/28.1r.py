# Lista de otrăvuri a feliei 28.1↑r (refuzurile uneltei Cote, mutate din sfat în zona „mesaj”; ADR 0250), aleasă de autor:
# legătura spre zonă, refuzurile unei raze, al laturilor paralele, al măsurii între foi, al „Cotează selecția”.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/Cote.tsx'
SETURI = {}
E2E = ['test/e2e/cote.lungime.spec.ts', 'test/e2e/cote.cerc.spec.ts', 'test/e2e/cote.serie.spec.ts', 'test/e2e/cote.foi.spec.ts']

o('R01', C, "  const setMotiv = spuneRefuz;\n", "  const setMotiv = (x: string | null): void => { void x; };\n", 'e2e', 'refuzurile uneltei tac')
o('R02', C, "        else if (sub) setMotiv(t('editare.cote.motiv.arc'));", "        else if (sub) setMotiv(null);", 'e2e',
  'raza pe o linie nu-și spune refuzul')
o('R03', C, "          setMotiv(t('editare.cote.motiv.paralele'));", "          setMotiv(null);", 'e2e', 'laturile paralele tac')
o('R04', C, "          setMotiv(t('editare.cote.masura.alta-foaie'));", "          setMotiv(null);", 'e2e', 'măsura între foi, păstrată, tace')
o('R05', C, "      setMotiv(t(deja ? 'editare.cote.motiv.selectie-cotata' : 'editare.cote.motiv.selectie'));",
  "      setMotiv(null);", 'e2e', '„Cotează selecția” fără nimic nou tace')
