# Lista de otrăvuri a feliei 15.C↑e-5 (telefonul: proiectele din cont la pornire, proiectul din cont doar de citit, „Trimite
# la mașină”; ADR 0371 §5), 13.12.2026, alese de autor. Partea pură („pur”, `test/unit/proiecte.telefon.test.ts`): planșa
# goală, decizia de la pornire. Aplicația („e2e”, pe emulatoare, cu `scripts/otravuri-emulatoare.py`): deschiderea de la
# pornire, secțiunea din cont în vedere, modul doar de citit (mesajul și refuzul), butonul doar pe telefon, exportul cu
# butonul lui.
# Unitarele: `scripts/otravuri.py LISTA lot …`, dintr-o clonă, după commit. E2e: în
# `firebase emulators:exec --only auth,firestore,functions,storage --project demo-cncvs2`, cu
# `python3 -X utf8 scripts/otravuri-emulatoare.py LISTA ID …`.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


T = 'src/app/pornireTelefon.ts'
A = 'src/app/App.tsx'
W = 'src/app/Proiectele.tsx'

# Partea pură.
o('T01', T, '  doc.foi.every((f) => f.instante.length === 0);', '  doc.foi.some((f) => f.instante.length === 0);', 'pur', 'o foaie goală face planșa goală')
o('T02', T, '  o.telefon && o.cont && o.gol;', '  o.telefon && o.cont;', 'pur', 'proiectele din cont și peste o planșă plină')

# Aplicația, pe emulatoare.
o('E01', A, "        setMod((x) => (x === 'scriitor' ? 'telefon-cont' : x));\n", '', 'e2e', 'proiectul din cont nu e doar de citit pe telefon')
o('E02', A, " || mod === 'necitita' || mod === 'telefon-cont';", " || mod === 'necitita';", 'e2e', 'mesajul se arată, dar fila scrie')
o('E03', A, 'gol: planseGoale(curenta.current.istoric.doc) })) {', 'gol: true })) {', 'e2e', 'fereastra se deschide și peste o planșă plină')
o('E04', A, 'proiecteleLaPornire({ telefon: peTelefon(),', 'proiecteleLaPornire({ telefon: false,', 'e2e', 'telefonul pornește pe planșa goală')
# 3.Bs (23.12): mutată pe codul de azi (a05d7c991: legătura cu contul se citește într-un `Promise.all`, doar pe telefon)
o('E05', A, '      peTelefon() ? m.legaturaContului(idProiect)', '      !peTelefon() ? m.legaturaContului(idProiect)', 'e2e', 'modul doar de citit pe calculator, nu pe telefon')
o('E06', A, "trimite={stareActiune('export.trimite').ok ? () => { deschideExportul('export.trimite'); } : null} />",
  "trimite={stareActiune('export.trimite').ok ? () => { deschideExportul('export.gcode'); } : null} />", 'e2e', 'exportul obișnuit în locul lui „Trimite la mașină”')
o('E07', W, '                          {aici && trimite && peTelefon() ? (', '                          {aici && trimite ? (', 'e2e', '„Trimite la mașină” și pe calculator')
o('E08', W, '    titlu?.focus();\n', '', 'e2e', 'secțiunea din cont nu primește focusul')

SETURI = {
    'pur': ['test/unit/proiecte.telefon.test.ts'],
}
E2E = ['test/e2e-emulator/proiecte.emulator.spec.ts']
GREP = {x['id']: 'pe telefon: proiectele din cont la pornire' for x in O if x['set'] == 'e2e'}
