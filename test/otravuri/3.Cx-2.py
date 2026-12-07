# Lista de otrăvuri a feliei 3.Cx-2 (un fișier de construcție stricat are motivul lui; ADR 0344 §4), aleasă de autor: mesajul
# motivului `json` în atelier, în română și în engleză, și motivul însuși în motor. Plus un martor.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
EN = 'extensii/trenulet/sursa/planificator/texte.en.json'

o('M00', AT, '      : m === "json" ? tr("Fișierul e stricat: textul lui nu e un JSON întreg (poate s-a tăiat la copiere).")\n',
  '      : m === "json"  ? tr("Fișierul e stricat: textul lui nu e un JSON întreg (poate s-a tăiat la copiere).")\n', 'e2e',
  'martorul: un spațiu (trebuie să scape)')
o('J01', AT, '      : m === "json" ? tr("Fișierul e stricat: textul lui nu e un JSON întreg (poate s-a tăiat la copiere).")\n', '', 'e2e',
  'fișierul stricat primește iar mesajul unui fișier care nu e o construcție')
o('J02', AT, '      : m === "json" ? tr("Fișierul e stricat:', '      : m === "format" ? tr("Fișierul e stricat:', 'e2e',
  'mesajul stricat dat motivului greșit (un alt JSON spus „stricat”, iar cel stricat spus „nu e o construcție”)')
o('J03', EN, '"The file is damaged: its text isn’t complete JSON (it may have been cut off while copying)."',
  '"The file isn’t an Easy 3Draw build."', 'e2e', 'în engleză, fișierul stricat spus „nu e o construcție”')
o('J04', LG, 'catch (e) { return { ok: false, motiv: "json" }; }', 'catch (e) { return { ok: false, motiv: "format" }; }', 'fisier',
  'motorul dă motivul `format` unui text care nu e JSON')

SETURI = {
    'fisier': ['test/unit/trenulet.constructieFisier.test.ts'],
}
# Doar cele trei teste care deschid un fișier rău: pe pagina de sine stătătoare, în cvs2 și în engleză.
E2E = ['--project=edge', 'test/e2e/trenulet.constructieFisier.spec.ts', 'test/e2e/trenulet.spec.ts',
       '-g', r'un fișier rău|în cvs2, în cadrul extensiei|în engleză \(ADR 0165\): căutarea']
# Spec-urile își fac singure, din surse, pagina de sine stătătoare și pachetul: build-ul aplicației nu le schimbă.
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
