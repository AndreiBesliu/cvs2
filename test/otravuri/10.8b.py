# Lista de otrăvuri a feliei 10.8↑b (felul „Chenar” în secțiunea Copiere, cu previzualizarea; ADR 0187 §1, §6, §7),
# 21.12.2026, alese de autor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/model/chenarSelectie.ts'
E = 'src/app/Editare.tsx'
C = 'src/app/editareCalcul.ts'
A = 'src/ui/actiuniDocumentCalcul.ts'

o('T01', S, "  const idContur = ids[ids.length - 1]!;", "  const idContur = ids[0]!;", 'sel', 'conturul e primul ales, nu ultimul')
o('T02', S, "  const motiv = ale(ids[0]!);", "  const motiv = ale(ids[ids.length - 1]!);", 'sel', 'motivul e ultimul ales (chiar conturul)')
o('T03', S, "  const colt = ids.length === 3 ? ale(ids[1]!) : null;", "  const colt = null;", 'sel', 'motivul de colț nu se mai ia')
o('T04', S, "  if (ids.length < 2 || ids.length > 3) return { ok: false, motiv: 'alese' };", "  if (ids.length < 2) return { ok: false, motiv: 'alese' };", 'sel', 'patru forme alese nu se mai refuză')
o('T05', S, "  if (c.length !== 1) return { ok: false, motiv: 'compusa' };", "", 'sel', 'conturul compus nu se mai refuză (se ia primul)')
o('T06', S, "  for (const k of r.colturi) for (const f of k) forme.push({ tip: 'cale', inchis: f.inchis, varfuri: f.varfuri });", "", 'sel', 'motivele de colț nu mai ies')
o('T07', S, "forme.push({ tip: 'cale', inchis: f.inchis, varfuri: f.varfuri });\n  for (const k", "forme.push({ tip: 'cale', inchis: false, varfuri: f.varfuri });\n  for (const k", 'sel', 'motivele de latură ies deschise')
o('T08', S, "  const ids = selectie.filter((id, i) => selectie.indexOf(id) === i && ", "  const ids = selectie.filter((id) => ", 'sel', 'aceeași formă aleasă de două ori nu se mai scoate')
o('T09', A, "  // Chenarul vectorial (ADR 0187 §6, felia 10.8↑b): aceeași piesă nouă, grupată, din formele workerului.\n  'foaie.chenar': {\n    activa: (ctx) => {\n      const forme = ctx.formeNoi?.();\n      if (!forme) return 'motiv.nimic-ales';", "  // Chenarul vectorial (ADR 0187 §6, felia 10.8↑b): aceeași piesă nouă, grupată, din formele workerului.\n  'foaie.chenar': {\n    activa: (ctx) => {\n      const forme = ctx.formeNoi?.();\n      if (!forme) return true;", 'sel', 'acțiunea fără forme se spune activă')
o('T10', C, "  if (f.numarChenar === 'ales' && !(Number.isInteger(nAles) && nAles >= 1 && nAles <= 1000)) return 'numar';", "", 'e2e', 'numărul ales greșit nu se mai spune în panou')
o('T11', C, "    numar: f.numarChenar === 'ales' ? { fel: 'ales', n: nAles } : { fel: f.numarChenar },", "    numar: { fel: 'intins' },", 'e2e', 'alegerea numărului pe latură nu ajunge la calcul')
o('T12', E, "                  onFa: (forme) => { ruleaza('foaie.chenar', { formeNoi: () => forme }); setPanou(null); },", "                  onFa: () => { setPanou(null); },", 'e2e', '„Fă chenarul” nu pune nimic')
o('T13', E, "          <button type=\"button\" className=\"principal\" data-retea=\"chenar\" disabled={motiv !== null || formeChenar === null}", "          <button type=\"button\" className=\"principal\" data-retea=\"chenar\" disabled={formeChenar === null}", 'e2e', 'butonul rămâne activ cu un motiv în panou')
o('T14', E, "    if (!panouChenar || typeof optiuniChenar === 'string' || selectie.length < 2 || selectie.length > 3) { setStareChenar({ fel: 'calcul' }); return undefined; }", "    if (!panouChenar || typeof optiuniChenar === 'string' || selectie.length < 2 || selectie.length > 3) return undefined;", 'e2e', 'un câmp greșit lasă rezultatul vechi în panou')
o('T15', E, "        if (!s.signal.aborted) setStareChenar({ fel: 'gata', doc: laCerere, rez });", "        if (!s.signal.aborted) setStareChenar({ fel: 'gata', doc: laCerere, rez: { ok: false, motiv: 'motiv' } });", 'e2e', 'rezultatul workerului se pierde')

SETURI = {
    'sel': ['test/unit/chenar.selectie.test.ts'],
}
E2E = ['test/e2e/chenar.spec.ts']
