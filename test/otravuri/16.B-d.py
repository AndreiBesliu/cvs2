# Lista de otrăvuri a feliilor 16.B↑d-1 și 16.B↑d-2 (teșirea cu profil; ADR 0306 §3), aleasă de autor: secțiunea (V-ul,
# sfertul de cerc, linia frântă, capătul, refuzurile), cota pe inel (ținta, silueta, marginea de sus, pragul), inelele
# (până la δ_D, cât încap, plafonul buclelor), fundul (zona frezei drepte, bucățile neatinse, fără ea), trecerile (pasul,
# ordinea, sensul, plonjarea), refuzurile lucrării (conul, profilul, pasul lateral, contururile deschise), legarea în job.ts
# (fundul plat al teșirii, laturile, câmpurile străine, freza montată, etichetele), regulile comune (regiunea, „cât foaia”,
# forma frezei pe operație), ușa (schema v36, secțiunea, câmpurile cerute) și migrarea v35 → v36.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


TS = 'src/cam/tesire.ts'
JB = 'src/cam/job.ts'
SD = 'src/model/schemaDocument.ts'
MG = 'src/model/migrari.ts'

# ── Secțiunea ────────────────────────────────────────────────────────────────────────────────────────────────────────
o('S01', TS, "  if (s.fel === 'v') return s.unghi > 0 && s.unghi < 180 ? null :", "  if (s.fel === 'v') return s.unghi > 0 ? null :", 'l',
  'un perete de 180° primit')
o('S02', TS, "  if (p[0]![0] !== 0 || p[0]![1] !== 0) return", "  if (false) return", 'l', 'o linie frântă care nu pleacă din (0, 0) primită')
o('S03', TS, "    if (p[k]![1] < p[k - 1]![1]) return", "    if (false) return", 'l', 'o linie frântă care urcă înapoi primită')
o('S04', TS, "  if (s.fel === 'v') return d / Math.tan((s.unghi * Math.PI) / 360);", "  if (s.fel === 'v') return d / Math.tan((s.unghi * Math.PI) / 180);",
  'l', 'V-ul cu unghiul întreg în loc de jumătate')
o('S05', TS, "    if (d > r) return Infinity;", "    if (d > r) return r;", 'l', 'după sfertul de cerc, peretele nu mai e vertical: teșirea sapă sub el')
o('S06', TS, "    return s.spre === 'convex' ? r - Math.sqrt(Math.max(0, r * r - d * d)) :",
  "    return s.spre !== 'convex' ? r - Math.sqrt(Math.max(0, r * r - d * d)) :", 'l', 'convex și concav schimbate între ele')
o('S07', TS, "  if (d > p[p.length - 1]![0]) return Infinity;", "  if (d > p[p.length - 1]![0]) return p[p.length - 1]![1];", 'l',
  'după capătul liniei frânte, peretele nu mai e vertical')
# S08 (pe o treaptă verticală a liniei frânte, adâncimea de jos) e practic echivalentă: ramura `: za` nu se atinge, fiindcă
# segmentul dinainte întoarce deja capătul lui pentru d egal cu pasul vertical; scoasă cu codul ei.
o('S09', TS, "    if (L >= r) return r;", "    if (L >= r) return r / 2;", 'l', 'lățimea sfertului de cerc greșită sub capătul lui')
# ── Cota pe inel ─────────────────────────────────────────────────────────────────────────────────────────────────────
o('Z01', TS, "  const A = (r: number): number => -Math.min(D, adancimeSectiune(sec, Math.max(0, delta - r)));",
  "  const A = (r: number): number => -Math.min(D, adancimeSectiune(sec, delta));", 'l',
  'ținta citită doar sub centru, nu sub fiecare punct al frezei: freza sapă în perete')
o('Z02', TS, "  const B = (r: number): number => -h(r);", "  const B = (_r: number): number => 0;", 'l', 'fără siluetă: freza tratată ca un ac')
o('Z03', TS, "    const u = A(b) + B(a);", "    const u = A(a) + B(b);", 'l', 'marginea de sus luată pe dos: cota poate ieși sub maxim')
o('Z04', TS, "    if (u <= jos + PRAG_COTA || b - a < 1e-12 || ++pasi > 200_000) { sus = Math.max(sus, u); continue; }",
  "    if (u <= jos + PRAG_COTA || b - a < 1e-12 || ++pasi > 200_000) { continue; }", 'l', 'bucățile lăsate nu ridică cota: poate ieși sub maxim')
# Z05 mutată în 16.B↑e-1 (maximul trecut în `maximSigur`, comun cu perna).
o('Z05', TS, "  return Math.max(sus, jos);", "  return jos;", 'l', 'doar punctele încercate, fără marginea de sus')
o('Z06', TS, "  if (f?.tip === 'profil') {", "  if (false) {", 'l', 'silueta profilului desenat ignorată')
# ── Inelele ──────────────────────────────────────────────────────────────────────────────────────────────────────────
o('N01', TS, "    const delta = Math.min(j * s, dD);", "    const delta = j * s;", 'l', 'ultimul inel nu se oprește la δ_D: fundul rămâne nefăcut lângă perete')
o('N02', TS, "    if (cotaInel(s, sec, D, m) <= -D + 1e-9) hi = m; else lo = m;", "    if (cotaInel(s, sec, D, m) <= -D / 2) hi = m; else lo = m;",
  'l', 'δ_D găsit prea devreme')
o('N03', TS, "    if (b.length > BUCLE_MAXIME) return", "    if (false) return", 'l', 'fără plafonul buclelor')
o('N04', TS, "    for (let i = inele.length - 1; i >= 0; i--) {", "    for (let i = 0; i < inele.length; i++) {", 'l',
  'inelele din afară înăuntru: freza intră întâi lângă perete')
# ── Fundul ───────────────────────────────────────────────────────────────────────────────────────────────────────────
o('F01', TS, "      const zona = bucleLa(grupe, wD + MARJA_FUND + Rf);", "      const zona = bucleLa(grupe, Rf);", 'l',
  'zona frezei drepte până lângă contur: ea taie pereții teșirii')
o('F02', TS, "        atins = (q) => iz.inauntru(q) || iz.distanta(q, Rf) <= Rf - s / 2;", "        atins = () => true;", 'l',
  'bucățile fundului pe care freza dreaptă nu le atinge sărite: rămâne material la −D')
o('F03', TS, "      const w = latimeSectiune(sec, nivel) + MARJA_FUND;", "      const w = MARJA_FUND;", 'l',
  'freza dreaptă pe fiecare nivel până la contur: taie peretele de deasupra nivelului')
o('F04', TS, "      for (const c of buclefund) { const e = bucla(c, z); if (e) return { ok: false, motiv: e }; }", "      if (false) return { ok: false, motiv: '' };",
  'l', 'fără freza dreaptă, fundul nu mai e făcut de inele')
o('F05', TS, "    if (!p.fundPlat && n > 0) avertismente.push(", "    if (false) avertismente.push(", 'l', 'fundul făcut de inele fără avertisment')
# ── Trecerile ────────────────────────────────────────────────────────────────────────────────────────────────────────
o('P01', TS, "      const z = Math.max(x.z, -nivel);", "      const z = x.z;", 'l', 'fiecare inel coboară dintr-o dată la cota lui: mai adânc decât pasul')
o('P02', TS, "      if (!(-x.z > deasupra + 1e-9)) continue;", "      if (false) continue;", 'l', 'inelele deja făcute tăiate iar în aer, la fiecare trecere')
o('P03', TS, "  const orientat = (c: Contur): Contur => (p.sens === 'urcare' ? c : inverseaza(c));", "  const orientat = (c: Contur): Contur => c;", 'l',
  'opoziția ignorată: tot urcare')
o('P04', TS, "    m.push({ tip: 'rapida', la: { Z: p.zSigur } }, { tip: 'rapida', la: { X: q.x, Y: q.y } }, { tip: 'taiere', la: { Z: z }, avans: p.avansPlonjare });",
  "    m.push({ tip: 'rapida', la: { X: q.x, Y: q.y } }, { tip: 'taiere', la: { Z: z }, avans: p.avansPlonjare });", 'l',
  'între bucle, freza merge pe sub suprafață: nu urcă la Z sigur înaintea rapidei')
# ── Refuzurile lucrării ──────────────────────────────────────────────────────────────────────────────────────────────
# R01 mutată în 16.B↑e-1 (verificările trecute în `motivComun`, comune cu perna).
o('R01', TS, "    if (D > con + 1e-9) return `teșirea cere", "    if (false) return `teșirea cere", 'l', 'un con prea scurt primit: coada freacă peretele')
o('R02', TS, "  if (f?.tip === 'profil' && D > inaltimeProfil(f.puncte) + 1e-9) {", "  if (false) {", 'l', 'un profil prea scurt primit')
o('R03', TS, "  if (!(s > 0 && s <= R)) return", "  if (!(s > 0)) return", 'l', 'un pas lateral peste raza frezei primit: rămâne material între inele')
o('R04', TS, "  if (p.contururi.length === 0 || p.contururi.some((c) => !c.inchis)) return", "  if (p.contururi.length === 0) return", 'l',
  'o cale deschisă primită de lucrare')
# ── Legarea în job.ts ────────────────────────────────────────────────────────────────────────────────────────────────
o('J01', JB, "    if (t.tip === 'tesire' && fp.rest) return", "    if (false) return", 'j', 'fundul plat al teșirii primește freze de rest pe tăcute')
o('J02', JB, "    if (t.latura !== 'interior' || t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) {\n      return { ok: false, motiv: `${t.idLume}: o teșire",
  "    if (t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) {\n      return { ok: false, motiv: `${t.idLume}: o teșire", 'j',
  'o teșire pe exterior primită')
o('J03', JB, "    if (t.latura !== 'interior' || t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) {\n      return { ok: false, motiv: `${t.idLume}: o teșire",
  "    if (t.latura !== 'interior' || t.urechi || t.intrari || t.colturi || t.despartire) {\n      return { ok: false, motiv: `${t.idLume}: o teșire", 'j',
  'o teșire cu rampa intrării primită')
o('J04', JB, "    if (esteCaleDeschisa(t.forma)) return { ok: false, motiv: `${t.idLume}: teșirea cere", "    if (false) return { ok: false, motiv: `${t.idLume}: teșirea cere", 'j',
  'o teșire pe o cale deschisă trece de lucrare')
o('J05', JB, "        if (straine.length > 0) return `${unde}: ${straine.join(', ')} ${straine.length === 1 ? 'e al' : 'sunt ale'} altor operații, nu ale teșirii`;",
  "", 'j', 'câmpurile altor operații primite pe o teșire')
o('J06', JB, "      if (o.tesire !== undefined && o.tip !== 'tesire') return", "      if (false) return", 'j', 'secțiunea teșirii primită pe alt fel de operație')
o('J07', JB, "      if (fp && r.fund.length > 0) {\n        monteaza(fp.scula);", "      if (false) {\n        monteaza(fp.scula);", 'j',
  'fundul plat nu mai e tăiat: programul are o singură freză')
o('J08', JB, "      if (tesiriFacute.has(cheie)) continue;", "", 'j', 'aceeași teșire tăiată de câte ori are contururi')
# 3.Bs (23.12): mutată pe codul de azi (c788fa3f4: contururile într-o variabilă, parametrii comuni teșirii și pernei)
o('J09', JB, "        contururi: contururiT, sectiune: sec, adancime: t.adancime, pas: t.pas, pasLateral,",
  "        contururi: contururiT, sectiune: sec, adancime: t.adancime, pas: t.adancime, pasLateral,", 'j',
  'pasul pe trecere ignorat: o singură trecere până la fund')
# ── Regulile comune ──────────────────────────────────────────────────────────────────────────────────────────────────
o('X01', 'src/model/formaFrezei.ts', "  if (tip === 'tesire') return null;", "", 'j', 'bila refuzată ca freză a teșirii')
o('X02', 'src/cam/regiune.ts', " t.tip === 'vcarve' || t.tip === 'tesire' ||", " t.tip === 'vcarve' ||", 'j', 'teșirea judecată ca inel al regiunii păstrate')
# ── Ușa (v36) și migrarea ────────────────────────────────────────────────────────────────────────────────────────────
o('U01', SD, "      v.looseObject({ fel: v.literal('v'), unghi: v.pipe(finit, v.gtValue(0), v.ltValue(180)) }),",
  "      v.looseObject({ fel: v.literal('v'), unghi: v.pipe(finit, v.gtValue(0)) }),", 'd', 'ușa primește un perete de 180° sau mai mult')
o('U02', SD, "      v.looseObject({ fel: v.literal('rotund'), raza: pozitiv(PLAFON.latura), spre: v.picklist(['convex', 'concav']) }),",
  "      v.looseObject({ fel: v.literal('rotund'), raza: finit, spre: v.picklist(['convex', 'concav']) }),", 'd', 'ușa primește o rază zero sau negativă')
o('U03', SD, "          v.check((p) => p[0]?.[0] === 0 && p[0]?.[1] === 0, 'secțiunea pleacă din [0, 0]: de pe contur, de la față'),", "", 'd',
  'ușa primește o linie frântă care nu pleacă din (0, 0)')
o('U04', SD, "          v.check((p) => p.every((q, k) => k === 0 || (q[0] >= p[k - 1]![0] && q[1] >= p[k - 1]![1])), 'pe secțiune, d și z nu scad'),", "", 'd',
  'ușa primește o linie frântă care se întoarce')
o('U05', SD, "v.minLength(2), v.maxLength(PUNCTE_SECTIUNE_MAXIME),", "v.minLength(2),", 'd', 'ușa primește peste 200 de puncte')
o('U06', SD, "  v.forward(v.check((o) => o.tip !== 'tesire' || o.tesire !== undefined, 'e cerut pe o teșire'), ['tesire']),", "", 'd',
  'o teșire fără secțiune primită de ușă')
o('U07', SD, "  v.forward(v.check((o) => o.tip !== 'tesire' || o.pasLateral !== undefined, 'e cerut pe o teșire'), ['pasLateral']),", "", 'd',
  'o teșire fără pasul lateral primită de ușă')
# 3.Bs (23.12): mutată pe codul de azi (31eca6b8d: după teșire a intrat felul `textura`)
o('U08', SD, "'finisare', 'degrosare', 'tesire', 'textura']),", "'finisare', 'degrosare', 'textura']),", 'd', 'ușa nu mai cunoaște felul `tesire`')
o('M01', MG, "      if (o['tip'] === 'tesire') return { ok: false, motiv:", "      if (false) return { ok: false, motiv:", 'd',
  'o teșire într-un v35 migrată pe tăcute la v36')
o('M02', MG, "      if (Object.hasOwn(o, 'tesire')) return { ok: false, motiv:", "      if (false) return { ok: false, motiv:", 'd',
  'un v35 cu `tesire` migrat pe tăcute la v36')
o('M03', MG, "  35: v35v36,\n", '', 'd', 'fără migrarea v35 → v36: documentele de ieri nu se mai deschid')

SETURI = {
    'l': ['test/unit/tesire.test.ts'],
    'l2': ['test/unit/tesire.test.ts', 'test/unit/tesire.program.test.ts'],
    'j': ['test/unit/tesire.program.test.ts', 'test/unit/finisare.bila.test.ts'],
    'd': ['test/unit/document.v36.oracol.test.ts', 'test/unit/documente.aur.test.ts'],
}
