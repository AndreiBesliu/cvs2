# Lista de otrăvuri a feliei 10.4↑z-6 (ADR 0332, completarea din 14.12: notele și găurile în exportul vectorilor), alese de
# autor: intrarea exportului, Helvetica cu literele românești, setarea (prinse de unitare), oracolul Python (setul „oracol”:
# corpusul scris din nou și `export2d_note.py`, prin `test/otravuri/oracol-note.ts`), apoi fereastra exportului și Setările
# (prinse de e2e).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


EV = 'src/io/exportVectori.ts'
HV = 'src/io/helvetica.ts'
S = 'src/app/setariCote.ts'
F = 'src/app/FisaVectori.tsx'
ST = 'src/app/Setari.tsx'

# Intrarea exportului.
o('M01', EV, "  if (note && en?.cutie) {", "  if (false && note && en?.cutie) {", 'unit', 'notele cerute nu ajung în fișier')
o('M02', EV, "stratCote: v.stratCote ?? note.strat };", "stratCote: v.stratCote };", 'unit',
  'fără cote, stratul notelor fără numele și culoarea din Setări')
o('M03', EV, "    if (format === 'pdf' || format === 'eps') for (const e of en.entitati) if (e.fel === 'text') for (const x of inHelvetica(e.text).lipsa) lipsa.add(x);\n",
  "", 'unit', 'semnele notelor fără loc în Helvetica nu se spun')
o('M04', EV, "note: en?.cutie ? note!.note.length : 0 };", "note: 0 };", 'unit', 'numărul notelor scrise nespus')
o('M05', EV, "    v = { ...v, entitati: [...v.entitati, ...en.entitati], cutie: uneste(v.cutie, en.cutie),",
  "    v = { ...v, entitati: [...v.entitati, ...en.entitati], cutie: v.cutie,", 'unit', 'pagina nu se lărgește cât notele')
# Helvetica și literele românești.
o('M06', HV, "  if (r) return [r[0], r[1]];\n", "", 'unit', 'ă, ș, ț scrise „?”, nu cu glifele lor (ancora mutată în 10.4↑z-7)')
o('M07', HV, "  'Â': [0xc2, 667], 'Î': [0xce, 278], 'â': [0xe2, 556], 'î': [0xee, 278],", "  'Â': [0xc2, 667], 'Î': [0xce, 278], 'î': [0xee, 278],",
  'unit', 'â fără loc în Helvetica')
o('M08', HV, "  'Ș': [0x83, 667, 'Scommaaccent'],", "  'Ș': [0x83, 667, 'Scedilla'],", 'unit', 'Ș scris cu sedilă (ancora mutată în 10.4↑z-7)')
# Setarea.
# 3.Bs (23.12): mutată pe codul de azi (462547c42: după `cuNote` urmează acum `note: 'text'` în implicitele exportului).
o('M09', S, "dxf: 'dimension', cifre: 'trasaturi', cuNote: false, note", "dxf: 'dimension', cifre: 'trasaturi', cuNote: true, note", 'unit', 'pornită implicit')
o('M10', S, "      cuNote: bif(ex['cuNote'], I.export.cuNote),", "      cuNote: I.export.cuNote,", 'unit', 'setarea ținută nu se citește')
# Oracolul Python, pe corpusul scris din nou.
o('O01', HV, "  'Â': [0xc2, 667], 'Î': [0xce, 278], 'â': [0xe2, 556], 'î': [0xee, 278],", "  'Â': [0xc2, 667], 'Î': [0xce, 278], 'â': [0xe2, 500], 'î': [0xee, 278],",
  'oracol', 'lățimea lui â greșită: textul găurilor mutat')
# 3.Bs (23.12): mutată pe codul de azi (462547c42: entitatiNote primește acum și trăsăturile fontului, `note.trasaturi`).
o('O02', EV, "  const en = note && note.note.length > 0 ? entitatiNote(note.note, note.inaltime, note.trasaturi) : null;",
  "  const en = note && note.note.length > 0 ? entitatiNote(note.note, note.inaltime * 1.1, note.trasaturi) : null;", 'oracol', 'notele mai înalte decât cifrele')
# Fereastra exportului și Setările.
o('E01', 'src/app/textNote.ts', "noteFoaie(doc, k).length + gauriFoaie(doc, k).length;",
  "noteFoaie(doc, k).length;", 'e2e', 'în browser: numărul fără găuri')
o('E02', F, "    import('./setariCote.ts').then((m) => { if (viu) setCuNote((x) => x ?? m.setariCote().export.cuNote); }, () => { /* Oprită. */ });",
  "    import('./setariCote.ts').then(() => { if (viu) setCuNote((x) => x ?? false); }, () => { /* Oprită. */ });", 'e2e',
  'în browser: bifa nu pornește din Setări')
o('E03', F, "      const f = m.exportaVectori(doc, indexFoaie, format, cuFoaia, c, nc);", "      const f = m.exportaVectori(doc, indexFoaie, format, cuFoaia, c);",
  'e2e', 'în browser: bifa pusă, fișierul fără note')
o('E04', F, "    const cuN = nNote > 0 && cuNote === true;", "    const cuN = nNote > 0;", 'e2e', 'în browser: notele și cu bifa oprită')
o('E05', ST, "valoare={s.export.cuNote} la={(x) => { exp({ cuNote: x }); }} />", "valoare={s.export.cuNote} la={() => { /* nimic */ }} />", 'e2e',
  'în browser: bifa din Setări nu se ține')

SETURI = {
    'unit': ['test/unit/export.vectori.note.test.ts', 'test/unit/cote.export.test.ts', 'test/unit/cote.setari.test.ts'],
    'oracol': ['test/otravuri/oracol-note.ts'],
}
E2E = ['test/e2e/export.vectori.note.spec.ts']
