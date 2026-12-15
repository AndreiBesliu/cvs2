# Lista de otrăvuri a feliei 28.1↑k (motivul barei traseului și „Unit”, mutate din bară în zona „mesaj”; ADR 0250),
# aleasă de autor: refuzul unirii, textul propriu al unirii, curățarea textului când acțiunea nu trece.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


ED = 'src/app/Editare.tsx'
SETURI = {}
E2E = ['test/e2e/trasee.bara.spec.ts', 'test/e2e/mesaj.zona.spec.ts']

o('K01', ED, "      spuneRefuz(t(`editare.traseu.motiv.${r.motiv}`));", "      void r.motiv;",
  'e2e', 'unirea refuzată tace')
o('K02', ED, "    textActiune.current = t('editare.traseu.unit');\n", "", 'e2e', 'unirea reușită arată doar numele acțiunii')
o('K03', ED, "    textActiune.current = t('editare.traseu.unit');", "    spuneRefuz(t('editare.traseu.unit'));",
  'e2e', 'unirea reușită e spusă ca refuz, fără „Anulează”')
