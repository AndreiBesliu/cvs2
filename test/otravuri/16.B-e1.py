# Lista de otrăvuri a feliei 16.B↑e-1 (perna ridicată cu înălțimea din distanță; ADR 0306 §4, precizarea din 30.11), aleasă
# de autor: ținta (lățimea, secțiunea oglindită, creasta, banda, marginea), cota pe inel (ținta sub fiecare punct al frezei,
# silueta, banda), δ_H, inelele (pasul, δ_H, ultimul la −(M − R), conturul, figura în afară), trecerile (nivelul, inelele
# făcute), sensul (întors față de teșire), plonjarea și refuzurile (marginea, freza dreaptă, înălțimea scalată, verificările
# comune); perna adâncită pe distanță e teșirea.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PR = 'src/cam/perna.ts'

# ── Ținta ────────────────────────────────────────────────────────────────────────────────────────────────────────────
o('T01', PR, "  return latimeSectiune(sec, H);", "  return H;", 'p', 'lățimea secțiunii luată cât H: V-ul de 60° greșit')
o('T02', PR, "  return Math.min(H, adancimeSectiune(sec, w - sigma));", "  return Math.min(H, adancimeSectiune(sec, sigma));", 'p',
  'secțiunea neoglindită: perna urcă de la creastă spre contur')
# T03 (fără fața neatinsă peste w) e echivalentă: pentru σ ≥ w, w − σ ≤ 0, iar `adancimeSectiune` dă 0 acolo; scoasă.
# T04, T05, Z02, N04, N07, P03, R02, R05, R06 mutate în 16.B↑e-3 (înălțimea scalată: funcțiile ei lângă cele pe distanță).
o('T04', PR, "  if (sigma < -M) return 0;\n  if (sigma <= 0) return H;\n  return adancimeInsula(sec, H, latimePerna", "  if (sigma <= 0) return H;\n  return adancimeInsula(sec, H, latimePerna", 'p', 'banda fără margine: foaia de dincolo coborâtă pe hârtie')
o('T05', PR, "  if (sigma <= 0) return H;\n  return adancimeInsula(sec, H, latimePerna", "  if (sigma < 0) return H;\n  return adancimeInsula(sec, H, latimePerna", 'p', 'pe contur, ținta e a insulei, nu fundul benzii')
# ── Cota pe inel ─────────────────────────────────────────────────────────────────────────────────────────────────────
o('Z01', PR, "  const A = (r: number): number => -(delta + r <= 0 ? H : adancimeInsula(sec, H, w, delta + r));",
  "  const A = (_r: number): number => -(delta <= 0 ? H : adancimeInsula(sec, H, w, delta));", 'p',
  'ținta citită doar sub centru: freza sapă în perna de lângă ea')
o('Z02', PR, "adancimeInsula(sec, H, w, delta + r));\n  const B = (r: number): number => -h(r);", "adancimeInsula(sec, H, w, delta + r));\n  const B = (_r: number): number => 0;", 'p', 'fără siluetă: freza tratată ca un ac')
o('Z03', PR, "  const A = (r: number): number => -(delta + r <= 0 ? H :", "  const A = (r: number): number => -(delta + r <= 0 ? 0 :", 'p',
  'banda citită ca fața: inelele benzii nu mai coboară')
o('Z04', PR, "    if (cotaPerna(s, sec, H, m) <= -H + PRAG_COTA) lo = m; else hi = m;", "    if (cotaPerna(s, sec, H, m) <= -H / 2) lo = m; else hi = m;", 'p',
  'δ_H găsit prea sus pe perete')
# ── Inelele ──────────────────────────────────────────────────────────────────────────────────────────────────────────
o('N01', PR, "  for (let j = 1; w - j * s > dH + 1e-9; j++) distante.push(w - j * s);", "  for (let j = 1; w - 2 * j * s > dH + 1e-9; j++) distante.push(w - 2 * j * s);",
  'p', 'inelele pernei la doi pași: creasta pe perete crește')
o('N02', PR, "  distante.push(dH);\n", "", 'p', 'fără inelul de la δ_H')
o('N03', PR, "  if (margineInele < dH - 1e-9) distante.push(margineInele);", "", 'p', 'fără ultimul inel al benzii, la −(M − R)')
o('N04', PR, "  const margineInele = -(Mb - R);", "  const margineInele = -Mb;", 'p', 'banda până la margine cu centrul frezei: taie foaia de dincolo')
o('N05', PR, "    const o = offsetFigura(contururi, -delta);", "    const o = offsetFigura(contururi, -delta + 0.25);", 'p',
  'inelele benzii mai departe decât cota lor: rămâne material lângă perna')
# N06 mutată în 16.B↑e-2 (cota se ia acum din distanța întoarsă de `bucleSemn`).
o('N06', PR, "  if (Math.abs(delta) < DISTANTA_MINIMA) return [{ d: 0,", "  if (Math.abs(delta) < DISTANTA_MINIMA) return [{ d: -0.5,", 'p',
  'conturul tăiat cu cota benzii: freza sapă la piciorul pernei')
# N07 mutată în 16.B↑e-2.
o('N07', PR, "        if (!(z < -1e-9)) continue;\n        inele.push({ z, bucle: x.bucle.map", "        if (!(z < -1)) continue;\n        inele.push({ z, bucle: x.bucle.map", 'p',
  'inelele de lângă creastă sărite: perna rămâne netăiată sus')
# ── Trecerile, sensul, plonjarea ─────────────────────────────────────────────────────────────────────────────────────
o('P01', PR, "      const z = Math.max(x.z, -nivel);", "      const z = x.z;", 'p', 'fiecare inel coboară dintr-o dată la cota lui: mai adânc decât pasul')
o('P02', PR, "      if (!(-x.z > deasupra + 1e-9)) continue;", "      if (false) continue;", 'p', 'inelele făcute tăiate iar în aer, la fiecare trecere')
o('P03', PR, "  const orientat = (c: Contur): Contur => ((p.sens === 'urcare') === ridicat ? inverseaza(c) : c);",
  "  const orientat = (c: Contur): Contur => ((p.sens === 'urcare') !== ridicat ? inverseaza(c) : c);", 'p', 'sensul teșirii: la urcare, insula în stânga')
# P04 mutată în 16.B↑e-2 (coborârea trecută în `coboara`, comună buclelor și bucăților benzii).
o('P04', PR, "    m.push({ tip: 'rapida', la: { Z: p.zSigur } }, { tip: 'rapida', la: { X: q.x, Y: q.y } },",
  "    m.push({ tip: 'rapida', la: { X: q.x, Y: q.y } },", 'p', 'între bucle, freza trece pe sub pernă: nu urcă la Z sigur')
# ── Refuzurile ───────────────────────────────────────────────────────────────────────────────────────────────────────
# R01 (înălțimea scalată refuzată) a plecat în 16.B↑e-3, odată cu refuzul; otrava ei e acum S01 din `16.B-e3.py`.
o('R02', PR, "  if (pr.sens === 'adancit' && !scalata) return traseuTesire(p);\n", "", 'p', 'perna adâncită tăiată ca una ridicată')
# R03 mutată în 16.B↑e-2 (cu verificarea frezei drepte, `motivFundPlat`).
o('R03', PR, "  const mc = motivComun(p) ?? motivFundPlat(p);", "  const mc = motivFundPlat(p);", 'p',
  'fără verificările teșirii: secțiunea, adâncimea, pasul, freza, contururile deschise')
# R04 (freza dreaptă pe bandă refuzată) a plecat în 16.B↑e-2, odată cu refuzul; otrăvurile frezei drepte sunt în `16.B-e2.py`.
o('R05', PR, "  if (ridicat && (M === undefined || !Number.isFinite(M))) return", "  if (ridicat && M === undefined) return", 'p', 'o margine NaN primită')
o('R06', PR, "  if (ridicat && M !== undefined && M < 2 * R - 1e-9) return", "  if (ridicat && M !== undefined && M < R) return", 'p', 'o bandă mai îngustă decât freza primită')

SETURI = {
    'p': ['test/unit/perna.test.ts'],
}
