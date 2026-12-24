# Lista de otrăvuri a feliei 28.2↑-5: bara de context a Transformării în Clasic (lățimea, înălțimea, lacătul și rotirea
# scrise, față de ancoră; Escape, refuzul, lacătul ținut în browser; doar cu Transformarea și o selecție).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (docs/lucru-in-cloud.md).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


K = 'src/app/contextClasic.ts'
E = 'src/app/Editare.tsx'
B = 'src/app/BaraMeniuri.tsx'
C = 'src/app/baraMeniuri.css'
SETURI = {
  'context': ['test/unit/contextClasic.test.ts'],
}
E2E = ['test/e2e/clasic.context.spec.ts']

o('U01', K, "  if (lacat) return { ok: true, fel: 'scalare', sx: f, sy: f };\n", "", 'context', 'lacătul închis nu mai ține proporția')
o('U02', K, "  if (!(vechi >= MARIME_MINIMA)) return { ok: false, motiv: 'context.plata' };\n", "", 'context',
  'o axă plată se împarte la zero')
o('U03', K, "  const u = v % 360;", "  const u = v;", 'context', 'rotirea scrisă nu se aduce sub o tură')
o('U04', K, "  const v = citesteNumar(text, true);", "  const v = citesteNumar(text);", 'context', 'rotirea negativă e refuzată')
o('U05', K, "  if (f === 1) return { ok: false, motiv: 'context.nimic' };\n", "", 'context', 'aceeași mărime face un pas de anulare gol')
o('E01', E, "    setLocContext(document.getElementById('loc-context'));\n", "", 'e2e', 'editarea nu găsește locul barei de context')
o('E02', E, "      {locContext && unealta === 'transformare' && cutie", "      {locContext && cutie", 'e2e',
  'bara se arată și cu altă unealtă decât Transformarea')
o('E03', E, "      ? { fel: 'rotire', unghi: r.unghi, centru: ancora }", "      ? { fel: 'rotire', unghi: -r.unghi, centru: ancora }", 'e2e',
  'rotirea scrisă merge în sens invers')
o('E04', E, "      : { fel: 'scalare', sx: r.sx, sy: r.sy, ancora, ...(colturi ? { colturi } : {}) };",
  "      : { fel: 'scalare', sx: r.sx, sy: r.sy, ancora: { x: cutie.minX, y: cutie.minY }, ...(colturi ? { colturi } : {}) };", 'e2e',
  'scalarea pornește din colț, nu din ancoră')
o('E05', B, "      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setText(p.valoare); setScris(false); }",
  "      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); }", 'e2e', 'Escape nu pune valoarea la loc')
o('E06', B, "    if (!r.ok) { p.refuza(t(r.motiv)); return false; }", "    if (!r.ok) { return false; }", 'e2e',
  'un text greșit e refuzat fără motiv')
o('E07', B, "          try { localStorage.setItem(CHEIE_LACAT, v ? '1' : '0'); } catch { /* fără stocare: rămâne doar în fereastră */ }\n",
  "", 'e2e', 'lacătul nu rămâne după reîncărcare')
o('E08', B, "    if (p.aplica(text)) { setText(p.valoare); setScris(false); }", "    if (p.aplica(text)) { setScris(false); }", 'e2e',
  'rotirea aplicată rămâne în câmp')
# E09, practic echivalentă azi: la 1024 px, cu fontul lat, în ambele limbi, bara încape pe un rând și fără `nowrap`;
# rămâne în listă ca pază, dacă bara primește câmpuri noi.
o('E09', C, "  white-space: nowrap;\n  overflow: hidden;\n  font-size: 0.8125rem;\n}\n.bara-context .context-nume",
  "  flex-wrap: wrap;\n  font-size: 0.8125rem;\n}\n.bara-context .context-nume", 'e2e', 'bara se rupe pe două rânduri, iese din locul ei')
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): E05.
