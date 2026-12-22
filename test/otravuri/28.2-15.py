# Lista de otrăvuri a feliei 28.2↑-15: filele foilor ale Clasicului, sub pânză (o filă pe foaie, clicul activează, „+” adaugă,
# clic dreapta dă meniul foii, săgețile trec între file, rândul se derulează cu fila activă la vedere), plus locul lor în grilă.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/ui/aranjament.ts'
AC = 'src/ui/aranjamentClasic.ts'
CL = 'src/ui/clasic.css'
AP = 'src/app/App.tsx'
E = 'src/app/Editare.tsx'
B = 'src/app/BaraMeniuri.tsx'
C = 'src/app/baraMeniuri.css'
SETURI = {
  'aranjament': ['test/unit/aranjamentClasic.test.ts'],
}
E2E = ['test/e2e/clasic.foi.spec.ts']

o('U01', A, "export const LOCURI = ['meniuri', 'context', 'foi', 'stare', 'comanda'] as const;",
  "export const LOCURI = ['meniuri', 'context', 'stare', 'comanda'] as const;", 'aranjament', 'locul filelor nu există')
o('U02', AC, "locuri: { meniuri: MENIURI_CLASIC, context: [], foi: [], stare: [] },",
  "locuri: { meniuri: MENIURI_CLASIC, context: [], stare: [] },", 'aranjament', 'Clasicul n-are locul filelor')
o('E01', CL, "      'stanga foi dreapta' auto\n", "", 'e2e', 'filele n-au rândul lor în grilă: zona liberă coboară sub ele')
o('E02', AP, "        {loc('foi')}\n", "", 'e2e', 'carcasa nu randează locul filelor')
o('E03', E, "    setLocFoi(document.getElementById('loc-foi'));\n", "", 'e2e', 'editarea nu găsește locul filelor')
o('E04', B, "            onClick={() => { p.onActiveaza(f.id); }} onKeyDown={(e) => { tasta(e, k); }}",
  "            onKeyDown={(e) => { tasta(e, k); }}", 'e2e', 'clicul pe o filă nu face foaia activă')
o('E05', B, "    const j = e.key === 'ArrowRight' ? (k + 1) % n :", "    const j = e.key === 'ArrowRight' ? Math.min(k + 1, n - 1) :", 'e2e',
  'săgeata dreapta nu trece de la ultima filă la prima')
o('E06', B, "            tabIndex={f.activa || (activa === null && k === 0) ? 0 : -1}", "            tabIndex={0}", 'e2e',
  'toate filele sunt în ordinea Tab-ului, nu doar cea activă')
o('E07', B, "        {p.actiuni && (\n          <button type=\"button\" className=\"fila-foaie-noua\"",
  "        {false && (\n          <button type=\"button\" className=\"fila-foaie-noua\"", 'e2e', 'lipsește „+” (Foaie nouă)')
o('E08', B, "            onContextMenu={p.actiuni ? (e) => { e.preventDefault(); deschideMeniul(f.id, e.currentTarget); } : undefined}>",
  "            >", 'e2e', 'clic dreapta pe o filă nu dă meniul foii')
o('E09', B, "    if (b.offsetLeft < r.scrollLeft) r.scrollLeft = b.offsetLeft;\n    else if (b.offsetLeft + b.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollLeft = b.offsetLeft + b.offsetWidth - r.clientWidth;\n",
  "", 'e2e', 'cu multe foi, fila activă rămâne în afara rândului derulat')
o('E10', C, "  bottom: 100%;\n  z-index: 6;", "  top: 100%;\n  z-index: 6;", 'e2e', 'meniul filei iese în jos, sub bara de stare, nu deasupra filei')
o('E11', C, "  overflow-x: auto;\n  overflow-y: hidden;\n  scrollbar-width: thin;", "  overflow: visible;\n  scrollbar-width: thin;", 'e2e',
  'prea multe file ies din locul lor, nu se derulează')
