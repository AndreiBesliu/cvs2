# Lista de otrăvuri a feliei 3.Bv-5 (recenzia lui 3.Bv-4; ADR 0155, „Completări”), 27.12.2026, aleasă de autor: rezerva fără
# bucata textului (canonică, întreagă, cu termen, cu plafonul și motivul lui), întrebarea de la 3 s care duce plecarea mai
# departe, fereastra închisă în așteptare, ascultătorul de plecare sub ErrorBoundary, dalele din cont și gestul cu tasta.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit (setul `e2e` cere `.tmp/pw.config.ts`, cu portul liber).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PL = 'src/app/proiectLocal.ts'
PR = 'src/app/Proiectele.tsx'
AP = 'src/app/App.tsx'
CC = 'src/app/proiectContCalcul.ts'

REZ = "(bucata?.textDocument ?? jsonCanonic)(d);"
o('V01', PL, '        if (d.rev > 2 ** 52) {\n', '        if (false) {\n', 'e2e', 'se scrie o versiune pe care ușa n-o mai primește')
o('V02', PL, "          throw new Error(t('proiecte.rev-plin'));\n", "          throw new Error('rev');\n", 'e2e', 'motivul refuzului nu se înțelege')
o('V03', PL, "import('./textDocument.ts').catch(() => null)", "import('./textDocument.ts')", 'e2e', 'fără bucata textului, salvarea cade cu totul')
o('V04', PL, ", new Promise<null>((gata) => { setTimeout(gata, 2000, null); })", '', 'e2e', 'o bucată care nu răspunde oprește salvarea')
o('R1', PL, REZ, "(bucata?.textDocument ?? ((x: typeof d) => jsonCanonic({ ...x, piese: x.piese.slice(0, 1), foi: x.foi.map((f) => ({ ...f, instante: f.instante.slice(0, 1) })) })))(d);", 'e2e',
  'rezerva scrie doar prima piesă și prima instanță')
o('R4', PL, REZ, "(bucata?.textDocument ?? ((x: typeof d) => JSON.stringify(x)))(d);", 'e2e', 'rezerva scrie fără ordinea canonică')
o('R2', PR, '      if (inchisa.current) return;\n      // Butoanele revin', '      // Butoanele revin', 'e2e', 'fereastra închisă în așteptare tot mută fila')
o('Q01', PR, '        if (inchisa.current || intrebataAcum.current !== intrebarea || nesalvat()) return;', '        if (inchisa.current || nesalvat()) return;', 'e2e',
  '„Renunță” nu oprește plecarea de după salvare')
CAP = '    window.onbeforeunload = (e: BeforeUnloadEvent): void => {\n'
CORP = "      if (plecare.current) { plecare.current = false; return; }\n      if (!nesalvat()) return;\n      e.preventDefault();\n      e.returnValue = '';\n    };\n"
o('R3', AP, CAP + CORP,
  '    const asculta = (e: BeforeUnloadEvent): void => {\n' + CORP + "    addEventListener('beforeunload', asculta);\n    return () => { removeEventListener('beforeunload', asculta); };\n",
  'e2e', 'ascultătorul de plecare dispare odată cu planșa căzută')
o('U3', CC, "const ale = prime.flatMap((r) => (r.fel === 'harta' ? dale(new TextDecoder().decode(r.octeti)) : []));",
  "const ale = prime.flatMap((r) => (r.fel === 'harta' ? dale(new TextDecoder().decode(r.octeti)).slice(0, 1) : []));", 'c', 'o hartă lipsă vine doar cu prima ei dală')
o('R5', PR, "for (const tip of ['pointerdown', 'keydown']) {\n", "for (const tip of ['pointerdown']) {\n", 'e2e', 'o tastă după „Deschide oricum” nu ia acordul înapoi')

SETURI = {
    'c': ['test/unit/proiecte.cont.test.ts'],
}
E2E = ['test/e2e/salvare.spec.ts', '-g', '3\\.Bv-[45]']
