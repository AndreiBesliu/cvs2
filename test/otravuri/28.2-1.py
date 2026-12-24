# Lista de otrăvuri a feliei 28.2↑-1 (Clasicul: Decupează, Copiază, Lipește; ADR 0254 §3, răspunsurile 2a și 3a), aleasă de
# autor: fragmentul, plicul, lipirea (id-urile ca la Ctrl+D, pasul, ușa), Decupează într-un pas, tastele din evenimentele
# clipboardului (câmpul, SVG-ul, alt text, Ctrl+Shift+V), meniul de clic dreapta.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CB = 'src/model/clipboard.ts'
CA = 'src/ui/actiuniDocumentCalcul.ts'
TA = 'src/app/clipboardTaste.ts'
TI = 'src/app/clipboardTinut.ts'
ED = 'src/app/Editare.tsx'
SETURI = {
  'cb': ['test/unit/clipboard.test.ts'],
}
E2E = ['test/e2e/clipboard.spec.ts']

# Partea pură, pe hârtie.
o('P01', CB, "  const instante = foaie.instante.filter((i) => ids.has(i.id));",
  "  const instante = foaie.instante.slice(0, 1);", 'cb', 'fragmentul ia altă instanță decât cele alese')
o('P02', CB, "    piese: doc.piese.filter((p) => folosite.has(p.id)),", "    piese: doc.piese,", 'cb',
  'fragmentul duce toate piesele documentului')
o('P03', CB, "  if (!Object.hasOwn(o, 'v') || o['v'] !== 1 ||", "  if (", 'cb', 'plicul altei versiuni trece')
o('P04', CB, "    ocupate.add(id);\n", '', 'cb', 'două piese lipite primesc același id')
o('P05', CB, "x: original.x + pas.dx, y: original.y + pas.dy };", "x: original.x + pas.dx, y: original.y };", 'cb',
  'lipirea nu mută pe Y')
# P06 (piesa lipită împarte arborele cu sursa, fără `copieArbore`) e practic echivalentă azi: documentul e imutabil, iar
# Ctrl+D copiază arborele la fel; o scoatem, ca S07 din 28.2-0.
o('P07', CB, "    nrInstante++;\n", '', 'cb', 'toate piesele lipite cer aceeași poziție pe foaie')
# Lipirea și Decupează, prin ușa acțiunilor.
o('L01', CA, "  if (r === null) return { ok: false, motiv: 'motiv.clipboard-versiune' };\n", '', 'cb',
  'un fragment de altă versiune nu e refuzat')
o('L02', CA, "  if (!r.ok) return { ok: false, motiv: 'motiv.clipboard-stricat' };", "  if (!r.ok) return { ok: true } as never;",
  'cb', 'un fragment stricat trece de ușă')
o('L03', CA, "peLoc ? { dx: 0, dy: 0 } : DECALAJ_COPIE);", "DECALAJ_COPIE);", 'cb', 'Lipește pe loc mută și el')
o('L04', CA, '  const c = pas(cote ? [...comenzi, cote] : comenzi);\n  if (c) ctx.scrie(executa(h, c));',
  '  let h2 = h;\n  for (const c of comenzi) h2 = executa(h2, c);\n  ctx.scrie(h2);', 'cb',
  'Decupează nu e un singur pas de anulare')
# 3.Bs (23.12): mutată pe codul de azi (9d86c7f0e: Copiază dă un rezultat cu motivul, Decupează îl întoarce și șterge prin `stergeAlese`)
o('L05', CA, "      const r = copiaza(ctx);\n      if (!r.ok) return r;\n      stergeAlese(ctx);", "      const r = copiaza(ctx);\n      stergeAlese(ctx);", 'cb',
  'Decupează șterge și când n-a ținut nimic')
o('L06', CA, "      ctx.scrie(executa(ctx.istoric(), r.comanda));\n      ctx.selecteaza([...r.ids]);", "      ctx.scrie(executa(ctx.istoric(), r.comanda));", 'e2e', 'piesele lipite nu sunt alese')
# Tastele și meniul, în browser.
o('T01', TA, "    if (!g.peDesen() || campEditabil(e.target)) return;", "    if (!g.peDesen()) return;", 'e2e',
  'lipirea dintr-un câmp e luată de desen')
o('T02', TA, "    if (eSvg(text)) {", "    if (false) {", 'e2e', 'un SVG lipit nu deschide Importă')
o('T03', TA, "    if (text !== '' && !text.startsWith(MARCAJ)) return;\n", '', 'e2e', 'alt text lipit pune piesele')
o('T04', TA, "    if (e.key === 'v' || e.key === 'V') peLoc = (e.ctrlKey || e.metaKey) && e.shiftKey;",
  "    if (e.key === 'v' || e.key === 'V') peLoc = false;", 'e2e', 'Ctrl+Shift+V lipește decalat')
# T05 (evenimentul `copy` fără marcaj) e practic echivalentă în probă: calculul lui Copiază scrie același marcaj și prin
# `navigator.clipboard.writeText`, pe care browserul probei îl lasă; o scoatem.
o('T06', TI, "export const CHEIE_CLIPBOARD = 'cncvs2.clipboard';", "export const CHEIE_CLIPBOARD = `cncvs2.clipboard.${Math.random()}`;",
  'e2e', 'clipboardul nu se vede din altă filă')
o('M01', ED, "      { id: 'lipeste', eticheta: t('actiune.lipeste'), tasta: tastaActiunii('document.lipeste'), activ: poate, ruleaza: () => { din('document.lipeste'); } },\n",
  '', 'e2e', 'meniul de clic dreapta fără Lipește')
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): L04.
