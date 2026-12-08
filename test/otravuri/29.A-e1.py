# Lista de otrăvuri a feliei 29.A↑e-1 (panoul „Abonamentul…” din editor, ADR 0400 §D 10–11), 08.12.2026, alese de autor:
# prețul și data pe hârtie, linia planului (proba, plata eșuată cu grația, anularea la capăt), ce se poate apăsa (alegerea,
# plata în curând, abonamentul viu doar cu portalul), catalogul care spune abonamentul și portalul contului, panoul care
# trimite nivelul și perioada alese. Prinse de `test/unit/abonamentPanou.test.ts` (set `u`), de
# `functions/test/abonament.emulator.test.ts` (set `f`, sub `firebase emulators:exec --only auth,firestore,functions,storage`)
# și, pe emulatoare, de `test/e2e-emulator/abonament.emulator.spec.ts` (setul „e2e”, cu `scripts/otravuri-emulatoare.py`).
# Plus un martor. Se rulează din rădăcina unei clone, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FP = 'src/app/abonamentPanou.ts'
FS = 'functions/src/abonamente/plata.ts'
FA = 'src/app/PanouAbonament.tsx'

o('H00', FP, "export type Alegerea =", "const NEFOLOSIT_H = 1;\nexport type Alegerea =", 'u', 'martorul (trebuie să scape)')
o('H01', FP, "  const suma = c === 0 ? String(e) :", "  const suma = c < 0 ? String(e) :", 'u', 'prețul rotund primește „,00”')
o('H02', FP, "${l === 'ro' ? ',' : '.'}", "${l === 'ro' ? '.' : '.'}", 'u', 'virgula zecimală lipsește în română')
o('H03', FP, "timeZone: 'Europe/Bucharest' });", "timeZone: 'UTC' });", 'u', 'data în UTC: reînnoirea de la miezul nopții sare o zi')
o('H04', FP, "        return d.plan === 'abonament' && d.pana !== null", "        return d.plan === 'abonament' && d.pana === null", 'u',
  'plata eșuată nu mai spune sfârșitul grației')
o('H05', FP, "ab.anulatLaCapat ? 'abonament.plan.se-incheie' : 'abonament.plan.reinnoire'", "'abonament.plan.reinnoire'", 'u',
  'anularea la capăt e spusă ca reînnoire')
o('H06', FP, "  if (d.plan === 'personal') return traduce(l, 'abonament.plan.personal');\n", '', 'u',
  'personalul e arătat după abonament / probă')
o('H07', FP, "  if (r.abonament !== null && abonamentExistent(r.abonament)) return 'are-abonament';\n", '', 'u',
  'un abonament viu primește „Alege”: a doua plată')
o('H08', FP, "  if (r.plata === 'indisponibila') return 'in-curand';\n", '', 'u', 'fără Stripe, „Alege” duce într-o eroare')
o('H09', FS, "portal: ctx.stripe !== null && typeof client === 'string' && client !== '',", "portal: typeof client === 'string' && client !== '',", 'f',
  'fără Stripe, panoul oferă un portal care nu se poate deschide')
o('H10', FS, "abonament: abonamentDinDocument(cont.get('abonament')),", "abonament: null,", 'f', 'catalogul nu spune abonamentul contului')
o('E01', FA, "plateste({ actiune: 'plateste', nivel: n.id, perioada }, n.id);", "plateste({ actiune: 'plateste', nivel: n.id, perioada: 'luna' }, n.id);", 'e2e',
  'comutatorul anual nu ajunge în plată')
o('E02', FA, "data-al-tau={alNivel === n.id ? '' : undefined}", "", 'e2e', 'nivelul tău nu e marcat')

SETURI = {
    'u': ['test/unit/abonamentPanou.test.ts'],
    'f': ['functions/test/abonament.emulator.test.ts'],
}
E2E = ['test/e2e-emulator/abonament.emulator.spec.ts']
T = (E2E[0], 'modul de test')
GREP = {'E01': T, 'E02': T}
