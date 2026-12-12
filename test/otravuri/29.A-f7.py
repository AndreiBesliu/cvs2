# Lista de otrăvuri a feliei 29.A↑f-7 („diferit de catalog”, ADR 0400 §G 23), 12.12.2026, alese de autor: copia obiectului din
# evenimentul Stripe (felul, ștergerea, cuponul valid, marcajul nostru, intervalul), comparația cu catalogul (prețul străin pe
# un produs al nostru, prețul, produsul și cuponul nostru oprite, cuponul străin, cele lăsate), copia ținută, cererea; în
# webhook, ordinea copiilor, „Lasă” scos de o schimbare nouă, copia ținută deloc; în callable, permisiunea, auditul,
# diferențele date, „Lasă” scris; în browser, lista și „Lasă”. Prinse de `test/unit/abonamente.diferente.test.ts` (set `u`),
# `functions/test/abonamente.diferente.emulator.test.ts` (set `e`) și, în browser, de
# `test/e2e-emulator/fila-abonamente.emulator.spec.ts` (setul „e2e”, cu `scripts/otravuri-emulatoare.py`). Plus un martor.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'shared/abonamenteDiferente.ts'
K = 'shared/abonamenteCatalog.ts'
W = 'functions/src/abonamente/webhook.ts'
A = 'functions/src/abonamente/actiuni.ts'
F = 'src/admin/abonamente/FilaAbonamente.tsx'
D = 'src/admin/abonamente/Diferente.tsx'

o('U00', S, "export function diferente(c: Catalog | null, obiecte: readonly ObiectStripe[]): Diferenta[] {",
  "export function diferente(c: Catalog | null, obiecte: readonly ObiectStripe[]): Diferenta[] {\n  const nefolositD = 1; void nefolositD;", 'u',
  'martorul (trebuie să scape)')
o('U01', S, "m[1] === 'product' ? 'produs' : m[1] === 'price' ? 'pret' : 'cupon'", "m[1] === 'price' ? 'produs' : m[1] === 'product' ? 'pret' : 'cupon'", 'u',
  'produsul și prețul încurcate')
o('U02', S, "  const sters = felEveniment.endsWith('.deleted') || o['deleted'] === true;", "  const sters = o['deleted'] === true;", 'u',
  'un eveniment `deleted` nu șterge')
o('U03', S, "fel === 'cupon' ? o['valid'] !== false : o['active'] !== false", "o['active'] !== false", 'u', 'cuponul invalid tot activ')
o('U04', S, "  const alNostru = obiect(meta) && typeof meta['cncvs2'] === 'string' && meta['cncvs2'] !== '';", "  const alNostru = false;", 'u',
  'marcajul nostru nu se citește')
o('U05', S, "interval = i === 'month' ? 'luna' : i === 'year' ? 'an'", "interval = i === 'month' ? 'an' : i === 'year' ? 'luna'", 'u',
  'luna și anul încurcate')
o('U06', S, "    if (o.lasat) continue;\n", "", 'u', 'cele lăsate tot apar')
o('U07', S, "      if (nivel !== undefined && o.activ && !o.alNostru) d.push", "      if (nivel !== undefined && o.activ) d.push", 'u',
  'un preț făcut de noi, străin')
o('U08', S, "      if (nivel !== undefined && o.activ && !o.alNostru) d.push", "      if (nivel !== undefined && !o.alNostru) d.push", 'u',
  'un preț vechi arhivat, străin')
o('U09', S, "      if (din !== undefined) { if (!o.activ) d.push({ fel: 'pret-oprit', id: o.id, nivel: din.nivel, perioada: din.perioada }); continue; }",
  "      if (din !== undefined) continue;", 'u', 'prețul nostru oprit nu se vede')
o('U10', S, "      if (nivel !== undefined && !o.activ) d.push({ fel: 'produs-oprit', id: o.id, nivel });", "", 'u', 'produsul nostru oprit nu se vede')
o('U11', S, "      if (reducere !== undefined) { if (!o.activ) d.push({ fel: 'cupon-oprit', id: o.id, reducere }); continue; }",
  "      if (reducere !== undefined && !o.activ) { d.push({ fel: 'cupon-oprit', id: o.id, reducere }); continue; }", 'u',
  'cuponul nostru valid, străin')
o('U12', S, "interval: interval === 'luna' || interval === 'an' || interval === 'altceva' ? interval : null, la, lasat: lasat === true,",
  "interval: interval === 'luna' || interval === 'an' || interval === 'altceva' ? interval : null, la, lasat: false,", 'u',
  '„Lasă” nu se citește')
o('U13', K, "    return typeof id === 'string' && RE_ID_STRIPE.test(id) ? { actiune: 'lasa-diferenta', id } : null;",
  "    return typeof id === 'string' ? { actiune: 'lasa-diferenta', id } : null;", 'u', 'orice id la „Lasă”')
o('W01', W, "      if (typeof la === 'number' && la > copie.la) return;\n", "", 'e', 'o copie veche calcă peste una nouă')
o('W02', W, "      tx.set(refO, { ...copie, lasat: false });", "      tx.set(refO, { ...copie, lasat: true });", 'e',
  'o schimbare nouă rămâne lăsată')
o('W03', W, "  if (felDinEveniment(fel) !== null) {", "  if (felDinEveniment(fel) === 'x' as unknown) {", 'e', 'webhook-ul nu ține copiile')
o('A01', A, "    if (!eu.permisiuni.has('abonamente.administreaza')) throw new HttpsError('permission-denied', 'rolul tău nu administrează abonamentele');\n    const o = await tx.get(ref);",
  "    const o = await tx.get(ref);", 'e', '„Lasă” fără permisiune')
o('A02', A, "    scrieAudit(tx, db, {\n      cand: Timestamp.fromDate(acum), cine: uid, rol: eu.rol, actiune: 'abonamente.lasa-diferenta',",
  "    void ({\n      cand: Timestamp.fromDate(acum), cine: uid, rol: eu.rol, actiune: 'abonamente.lasa-diferenta',", 'e', '„Lasă” fără audit')
o('A03', A, "        diferente: diferente(r.catalog, await obiecteleStripe(db)),", "        diferente: [],", 'e', 'citirea nu dă diferențele')
o('A04', A, "    tx.update(ref, { lasat: true });\n", "", 'e', '„Lasă” nu se scrie')
o('E01', F, "<DiferenteStripe con={con} diferente={r.diferente} catalog={r.catalog}", "<DiferenteStripe con={con} diferente={[]} catalog={r.catalog}", 'e2e',
  'în browser, fără lista diferențelor')
o('E02', D, "lasaDiferenta(con, id).then(() => { setLucru(null); dupa(); }", "lasaDiferenta(con, id).then(() => { setLucru(null); }", 'e2e',
  'în browser, „Lasă” nu recitește lista')

SETURI = {
    'u': ['test/unit/abonamente.diferente.test.ts'],
    'e': ['functions/test/abonamente.diferente.emulator.test.ts'],
}
E2E = ['test/e2e-emulator/fila-abonamente.emulator.spec.ts']
GREP = {'E01': 'diferit de catalog', 'E02': 'diferit de catalog'}
