# Lista de otrăvuri a feliei 28.1↑v-9 (recenzia lui 28.1↑v-8): alegerea din paletă a unui rând fără fereastră nu trece la o
# fereastră deschisă apoi fără gest (un fișier lăsat pe planșă, o lucrare primită, o fereastră cerută de o extensie); în
# paletă contează doar ultima tastă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


F = 'src/ui/focusInapoi.ts'
E2E = ['test/e2e/tastatura.ferestre.spec.ts', 'test/e2e/trenulet.desen.spec.ts', 'test/e2e/primire.spec.ts']

# W01–W03 retrase în 28.1↑v-10: ascultătorii lor (tragerea pe planșă, `message`, `blur` spre un cadru care uita alegerea)
# au plecat, înlocuiți de regula de la rădăcină: alegerea paletei se pune doar pe rândurile care deschid o fereastră, iar
# focusul intrat într-un cadru e un gest. Otrăvurile regulii noi sunt în `28.1v-10.py`, cu W04 adusă acolo (V06).
# W04 retrasă aici, adusă înapoi în 28.1↑v-10 ca V06: proba „Importă” trimite acum un `blur` al ferestrei cât selectorul e
# deschis, ca un browser adevărat, deci „orice blur” se deosebește de „blur spre un cadru”.
# Fără W05: din 28.1↑v-10, un rând fără fereastră sau oprit nu pune nicio alegere, deci nu rămâne nimic de uitat de
# „ultima tastă”; Y09 (felia 28.1↑v-7) rămâne retrasă din același motiv.
