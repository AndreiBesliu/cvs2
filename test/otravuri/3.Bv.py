# Lista de otrăvuri a feliei 3.Bv (auditul din 21.12, felia 6; ADR 0155), 26.12.2026, aleasă de autor: fila cu muncă
# nesalvată întreabă (închidere, „Deschide”, „Reîncarcă”); coada salvărilor scrie doar ultimul document, cu textul pieselor
# ținut; limitele `.cvs2` dintr-un loc; resursele lipsă din browser luate din fișierul legat sau întrebate; curățarea de la
# pornire amânată cât altă filă scrie și ținând clipboardul; ușa fără numere nefinite și cu rev cel mult 2⁵².
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit (setul `e2e` cere `.tmp/pw.config.ts`, cu portul liber).
# Întrebarea „lipsă” la „Salvează în cont” e probată doar pe emulatoare (`proiecte.emulator.spec.ts`), deci fără otravă aici.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


AP = 'src/app/App.tsx'
PR = 'src/app/Proiectele.tsx'
PL = 'src/app/proiectLocal.ts'
TD = 'src/app/textDocument.ts'
CU = 'src/app/curatareResurse.ts'
FC = 'src/app/fisierCvs2.ts'
PF = 'src/app/proiectFisier.ts'
LG = 'src/app/proiectLegat.ts'
UC = 'src/model/usaCurenta.ts'
SD = 'src/model/schemaDocument.ts'

# ── Munca nesalvată ──────────────────────────────────────────────────────────────────────────────────────────────────
o('U01', AP, 'window.onbeforeunload = (e: BeforeUnloadEvent): void => {', 'const _n = (e: BeforeUnloadEvent): void => {', 'e2e', 'nicio întrebare la închidere')
o('U02', AP, '      (scris) => { salvat.current = scris; setEroareSalvare(null); },', '      () => { setEroareSalvare(null); },', 'e2e',
  'salvarea confirmată nu se ține minte: fila întreabă și după ce a salvat')
o('U03', AP, '        x.vazuta = true;\n', '        x.vazuta = true;\n        salvat.current = doc;\n', 'e2e',
  'o salvare căzută trece drept salvată: fila se închide fără întrebare')
o('U04', PR, '      if (!nesalvat()) {\n        mergi();\n        return;\n      }\n', '      mergi();\n      return;\n', 'e2e', '„Deschide” pleacă pe alt proiect fără să întrebe')
o('U05', PR, '                plecare.current = true;\n                // Acordul e pentru', '                // Acordul e pentru', 'e2e',
  '„Deschide oricum” e întrebat a doua oară de browser')
o('U06', 'src/app/reincarca.ts', "    if (nesalvat() && !(plecare.current = window.confirm(t('actualizare.nesalvat')))) return;\n", '', 'e2e',
  '„Reîncarcă” nu întreabă de munca nesalvată')
# ── Coada salvărilor ─────────────────────────────────────────────────────────────────────────────────────────────────
o('Q01', PL, '      urmator ??= coada.catch', '      urmator = coada.catch', 'e2e', 'fiecare cerere se scrie: nimic nu se strânge')
o('Q02', PL, '      ultimul = doc;\n', '      if (!urmator) ultimul = doc;\n', 'e2e', 'scrierea strânsă ia primul document, nu cel mai nou: cel mai nou se pierde')
o('Q03', TD, "  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) =>",
  "  return `{${Object.keys(o).filter((k) => o[k] !== undefined).map((k) =>", 't', 'textul nu mai e canonic (cheile nesortate)')
o('Q04', TD, 'const tinut = (x: object): string => texte.set(x, vechi.get(x) ?? jsonCanonic(x)).get(x)!;',
  'const tinut = (x: object): string => texte.set(x, jsonCanonic(x)).get(x)!;', 't', 'textul pieselor nu se mai ține: 180 ms pe fiecare salvare la 100 000 de noduri')
# ── Curățarea de la pornire ──────────────────────────────────────────────────────────────────────────────────────────
o('C01', CU, '  if (await altaFilaScrie(idProiect)) return;\n', '', 'e2e', 'curățarea șterge cât altă filă are piesa în anulare')
o('C02', CU, 'l.name !== aMea && ', '', 'e2e', 'blocarea proprie trece drept altă filă: nu se mai curăță niciodată')
o('C03', CU, '  aduna(plicDin(citestePlic())?.fragment);\n', '', 'e2e', 'relieful piesei din clipboard se șterge')
# ── Limitele .cvs2 ──────────────────────────────────────────────────────────────────────────────────────────────────
o('Z01', FC, 'octetiFisier: Math.max(128 * 1024 * 1024, 8 + 36 * TRIUNGHIURI_MAXIME)', 'octetiFisier: 128 * 1024 * 1024', 'z',
  'un model mare se scrie, apoi cititorul îl refuză')
o('Z02', FC, "  if (intrari.length > limite.fisiere || intrari.some(", "  if (intrari.some(", 'z', 'scrierea nu judecă numărul intrărilor')
o('Z03', FC, "\n    || intrari.reduce((s, x) => s + x.octeti.length, 0) > limite.octetiTotal) return", ") return", 'z',
  'scrierea nu judecă totalul')
# ── Resursele lipsă ─────────────────────────────────────────────────────────────────────────────────────────────────
o('L01', PF, '    const r = din.get(amprenta);\n', '    const r = undefined as ResursaCvs2 | undefined;\n', 'e2e',
  'fișierul legat nu dă resursele lipsă (dalele)')
o('L02', PF, '    const textHarta = s?.text ?? (inFisier ? dec.decode(inFisier.octeti) : null);', '    const textHarta = s?.text ?? null;', 'e2e',
  'harta reliefului din fișierul legat nu se folosește')
o('L03', LG, "  if (stiuta !== '' && cum.faraCeLipseste !== true && stiuta !== l.lipsaStiuta) return { ok: false, motiv: 'lipsa', fisier: l.fisier, lipsa: f.lipsa };\n", '', 'e2e',
  'Ctrl+S scrie pe tăcute copia fără ce lipsește')
# ── Ușa ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('D01', UC, "  if (adanc < 0) return { ok: false, motiv: 'număr nefinit' };\n", '', 'u', 'ușa primește 1e999 într-un câmp necunoscut')
o('D02', UC, "      else if (typeof c === 'number' && c - c !== 0) nefinit = true;", "      else if (typeof c === 'number' && c - c !== 0 && e.n === 1) nefinit = true;", 'u',
  'doar câmpurile de la rădăcină se judecă')
o('D03', SD, ', v.maxValue(2 ** 52)),', '),', 'u', 'rev până la 2⁵³ − 1: rev + 1 al primei comenzi nu mai e sigur')
o('D04', SD, 'v.maxValue(2 ** 52)', 'v.maxValue(2 ** 52 + 2)', 'u', 'plafonul cu două peste')

SETURI = {
    'u': ['test/unit/usa.nefinite.test.ts', 'test/unit/document.oracol.test.ts'],
    't': ['test/unit/proiect.text.test.ts'],
    'z': ['test/unit/fisierCvs2.test.ts'],
}
E2E = ['test/e2e/salvare.spec.ts', 'test/e2e/proiecte.legat.spec.ts', 'test/e2e/pwa.spec.ts', '-g', 'salvare\\.spec|3\\.Bv']
