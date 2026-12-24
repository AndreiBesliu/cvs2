# Lista de otrăvuri a feliei 28.2↑-8 (reparațiile recenziei clipboardului, ADR 0254 §3), aleasă de autor: refuzul lui
# Copiază când stocarea nu ține plicul, plicul vechi scos, marcajul pus doar după reușită, refuzul spus din tastatură,
# refuzul dus de registru și plicul dintr-o versiune mai nouă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CALC = 'src/ui/actiuniDocumentCalcul.ts'
TIN = 'src/app/clipboardTinut.ts'
TAS = 'src/app/clipboardTaste.ts'
ACT = 'src/ui/actiuni.ts'
DOC = 'src/ui/actiuniDocument.ts'
ED = 'src/app/Editare.tsx'
APP = 'src/app/App.tsx'
SETURI = {
  'clip': ['test/unit/clipboard.test.ts'],
}
E2E = ['test/e2e/clipboard.spec.ts']

o('C01', CALC, "  if (!scriePlic(JSON.stringify(plic))) return { ok: false, motiv: 'motiv.clipboard-netinut' };\n",
  "  scriePlic(JSON.stringify(plic));\n", 'clip', 'Copiază nu refuză când stocarea nu ține plicul')
o('C02', CALC, "      if (!r.ok) return r;\n", '', 'clip', 'Decupează șterge și când plicul nu s-a ținut')
o('C03', TIN, "      globalThis.localStorage?.removeItem(CHEIE_CLIPBOARD);\n", '', 'clip', 'plicul vechi rămâne după un refuz al stocării')
o('C04', ACT, "      rez = r.actiuni.get(id)?.ruleaza(ctx) || rez;", "      r.actiuni.get(id)?.ruleaza(ctx);", 'clip', 'registrul pierde refuzul spus de rulare')
o('C05', DOC, "    ruleaza: (ctx) => (garda(ctx) === true ? calculul().ruleaza(ctx) : undefined),",
  "    ruleaza: (ctx) => { if (garda(ctx) === true) calculul().ruleaza(ctx); },", 'clip', 'o acțiune la cerere pierde refuzul calculului')
o('C06', CALC, "schema > VERSIUNE_SCHEMA) return { ok: false, motiv: 'motiv.clipboard-mai-noua' };",
  "schema > VERSIUNE_SCHEMA + 99) return { ok: false, motiv: 'motiv.clipboard-mai-noua' };", 'clip', 'un plic mai nou spune „stricat”')
o('T01', TAS, "    if (!g.ruleaza(id)) return;\n", "    g.ruleaza(id);\n", 'e2e', 'marcajul intră în clipboardul sistemului și după un refuz')
o('T02', ED, " || CLIPBOARD.has(id)) spuneRefuz(t(motiv));", ") spuneRefuz(t(motiv));", 'e2e', 'refuzul clipboardului din tastatură nu se spune')
# 3.Bs (23.12): mutată pe codul de azi (9ece141d5, 95bd09833: refuzul trece prin `spuneRefuzul`, o reușită golește refuzurile ținute)
o('T03', APP, "      else refuzuriAsteptate.current = [];\n      return r.ok;\n", "      else refuzuriAsteptate.current = [];\n      return true;\n",
  'e2e', 'carcasa spune „a mers” și pentru un refuz al acțiunii')
