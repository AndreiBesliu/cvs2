# Lista de otrăvuri a feliei 10.9↑f (catalogul controalelor: fișierele rescrise ca regula de azi să le citească; ADR 0262),
# 22.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# Fiecare otravă întoarce o rescriere (tipul lărgit la `string`, deci valoarea nu se mai citește) sau strică ce a scris felia.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


o('F01', 'src/app/Raportari.tsx', "function radioFel(f: 'problema' | 'idee' | 'intrebare',", "function radioFel(f: string,", 'ca', 'Raportari: felul tichetului necitit, fără excepție')
o('F02', 'src/app/FereastraVectori3D.tsx', "function radioFel(f: 'trepte' | 'umbra' | 'sectiune',", "function radioFel(f: string,", 'ca', 'Vectori3D: felul vectorilor necitit')
o('F03', 'src/app/FereastraModel.tsx', "function radioUnitate(u: 'mm' | 'inch' | 'cm' | 'm',", "function radioUnitate(u: string,", 'ca', 'Model: unitatea necitită')
o('F04', 'src/app/EstompareRelief.tsx', "const camp = (k: 'ax' | 'ay' | 'bx' | 'by' | 'cx' | 'cy' | 'plina' | 'raza'): ReactNode", "const camp = (k: string): ReactNode", 'ca', 'Estomparea: cheia necitită')
o('F05', 'src/app/PanouConversie.tsx', "cheie: 'toleranta-arce' | 'toleranta-netezire' | 'pastreaza' | 'toleranta-anvelopa'", "cheie: string | 'toleranta-anvelopa'", 'ca', 'Conversia: cheia necitită')
o('F06', 'src/app/PanouriTaiere.tsx', "cheie: 'panouri-latime' | 'panouri-inaltime' | 'panouri-coloane' | 'panouri-randuri',", "cheie: string,", 'ca', 'Panourile: cheia necitită')
o('F07', 'src/app/DialogAsezare.tsx', "const camp = (c: 'margineX' | 'margineY' | 'distantaX' | 'distantaY',", "const camp = (c: 'margineX' | 'margineY' | 'distantaX',", 'ca', 'Așezarea: o cheie scoasă din uniune, catalogul nu mai e cel scris')
o('F08', 'src/app/catalogControale.ts', " camp.raport-fel-idee ", " ", 'ca', 'un nume nou lipsă din catalog')
o('F09', 'scripts/catalog-exceptii.ts', "  [\"src/app/Raportari.tsx\", \"data-testid\", \"testid\", 'cod'],\n", "  [\"src/app/Raportari.tsx\", \"data-testid\", \"testid\", 'cod'],\n  [\"src/app/Raportari.tsx\", \"data-camp\", \"`raport-fel-${f}`\", 'cod'],\n", 'ca', 'o excepție pusă înapoi, deși sursa se citește')

SETURI = {
    'ca': ['test/unit/utilizare.catalog.test.ts'],
}
E2E = []
