# Lista de otrăvuri a feliei 28.9↑b (pusă la loc pe 16.12, ca 28.9↑b-2) (Setări › Mașina mea; ADR 0295), 15.12.2026, alese de autor: secțiunea în listă,
# „Înapoi la implicite”, fiecare câmp scris în „Mașina mea” în forma în care îl citește fereastra exportului, numerele cu
# semn în Setări, lista posturilor, nota din fereastra exportului.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MM = 'src/app/masinaMea.ts'
ST = 'src/app/Setari.tsx'
DE = 'src/ui/DialogExport.tsx'

o('U01', MM, "export const eMasinaImplicita = (m: MasinaMea): boolean => textMasina(m) === textMasina(MASINA_IMPLICITA);",
  "export const eMasinaImplicita = (m: MasinaMea): boolean => m.post === MASINA_IMPLICITA.post;", 'masina',
  '„Înapoi la implicite” oprit cât postul e cel implicit, orice altceva ar fi schimbat')
o('U02', MM, "ID_CONTRACTE.map((id) => [id, CONTRACTE[id].nume] as const);", "ID_CONTRACTE.map((id) => [id, id] as const);", 'masina',
  'posturile din Setări fără numele lor din contracte (altele decât în fereastra exportului)')
o('E01', ST, "export const SECTIUNI_SETARI = ['cote', 'panza', 'bara', 'masina', 'banca', 'mandrina'] as const;",
  "export const SECTIUNI_SETARI = ['cote', 'panza', 'bara', 'banca', 'mandrina'] as const;", 'e2e', 'secțiunea lipsește din Setări')
o('E02', ST, "data-setari-implicit=\"masina\" disabled={eMasinaImplicita(m)}", "data-setari-implicit=\"masina\" disabled={true}", 'e2e',
  '„Înapoi la implicite” mereu oprit')
o('E03', ST, "    const v = citesteNumar(text, margini[0] < 0);", "    const v = citesteNumar(text);", 'e2e',
  'un număr negativ (parcarea, decalajul băncii) refuzat în Setări')
o('E04', ST, "la={(v) => { aer({ zSigur: textNumar(v, virgula) }); }} />", "la={(v) => { aer({ zSigur: String(v) }); }} />", 'e2e',
  'Z-ul sigur scris cu punct în română: fereastra îl arată altfel decât l-a scris omul')
o('E05', ST, "          la={(v) => { aer({ parcare: v }); }} />", "          la={() => { aer({}); }} />", 'e2e', 'parcarea aleasă în Setări nu se ține')
o('E06', ST, "          la={(v) => { schimba({ prinFoaie: v }); }} />", "          la={() => { schimba({}); }} />", 'e2e', 'bifa „prin foaie” din Setări nu se ține')
o('E07', ST, "onChange={(e) => { schimba({ setari: e.currentTarget.value }); }} />", "onChange={() => { schimba({}); }} />", 'e2e',
  '`$$`-ul lipit în Setări nu se ține')
o('E08', DE, "              <p className=\"nota\" data-nota=\"masina-mea\">{t(masinaInCont ? 'export.masina-mea.nota-cont' : 'export.masina-mea.nota')}</p>\n", '', 'e2e',
  'fereastra exportului nu spune unde stau valorile')

SETURI = {'masina': ['test/unit/masinaMea.test.ts']}
E2E = ['test/e2e/masinaMea.setari.spec.ts']
