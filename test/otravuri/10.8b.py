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
# Fără T09 („acțiunea fără forme se spune activă”, în calculul ei): paza `laCerere` din `actiuniDocument.ts` spune
# `motiv.nimic-ales` înaintea calculului, deci otrava nu se vede din registru. Echivalentă.
o('T10', C, "  if (f.numarChenar === 'ales' && !(Number.isInteger(nAles) && nAles >= 1 && nAles <= 1000)) return 'numar';", "", 'e2e', 'numărul ales greșit nu se mai spune în panou')
o('T11', C, "    numar: f.numarChenar === 'ales' ? { fel: 'ales', n: nAles } : { fel: f.numarChenar },", "    numar: { fel: 'intins' },", 'e2e', 'alegerea numărului pe latură nu ajunge la calcul')
# 3.Bs (23.12): mutată pe codul de azi (9b374cca7: același buton pune și guilloche-ul, după `eGuilloche`; otrava oprește doar
# chenarul, iar ancora diferă de H11 din 10.9c.py).
o('T12', E, "ruleaza(eGuilloche ? 'foaie.guilloche' : 'foaie.chenar', { formeNoi: () => forme });", "if (eGuilloche) ruleaza('foaie.guilloche', { formeNoi: () => forme });", 'e2e', '„Fă chenarul” nu pune nimic')
o('T13', E, "          <button type=\"button\" className=\"principal\" data-retea=\"chenar\" disabled={motiv !== null || formeChenar === null}", "          <button type=\"button\" className=\"principal\" data-retea=\"chenar\" disabled={formeChenar === null}", 'e2e', 'butonul rămâne activ cu un motiv în panou')
# 3.Bs (23.12): mutată pe codul de azi (481eb08c2 și 9b374cca7: starea de calcul e constanta `inCalcul`, iar condiția cuprinde
# și guilloche-ul, cu opțiunile alese după fel).
o('T14', E, "(!eGuilloche && (selectie.length < 2 || selectie.length > 3))) { setStareChenar(inCalcul); return undefined; }", "(!eGuilloche && (selectie.length < 2 || selectie.length > 3))) return undefined;", 'e2e', 'un câmp greșit lasă rezultatul vechi în panou')
o('T15', E, "        if (!s.signal.aborted) setStareChenar({ fel: 'gata', doc: laCerere, rez });", "        if (!s.signal.aborted) setStareChenar({ fel: 'gata', doc: laCerere, rez: { ok: false, motiv: 'motiv' } });", 'e2e', 'rezultatul workerului se pierde')

SETURI = {
    'sel': ['test/unit/chenar.selectie.test.ts'],
}
E2E = ['test/e2e/chenar.spec.ts']
