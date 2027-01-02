# Lista de otrăvuri a feliei 3.Bt-15 (ADR 0153 §5, recenziile lui 3.Bt-14), 02.01.2027, aleasă de autor: malurile unite doar cu
# drumul dintre ele pe culoar (`drumPeCuloar`), malul opus al unei bucăți cu ambele maluri (`malOpus`), bucata închisă
# (`peBucata`), căutarea căzută (`canaleCatFreza` null, „necăutatul” și textul lui), sfatul refuzului după desen (`refuzLaRaza`,
# `DesenSant`), golurile probei lui din 3.Bt-14 și marja cutiilor sub 5·10⁻⁷. Se rulează cu `scripts/otravuri.py`
# (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CN = 'src/cam/canale.ts'
BZ = 'src/cam/buzunar.ts'
PA = 'src/cam/paralel.ts'
JB = 'src/cam/job.ts'
OF = 'src/geom/offset.ts'
CUTIE = '{ minX: Math.min(p.x, r.x) - pana, minY: Math.min(p.y, r.y) - pana, maxX: Math.max(p.x, r.x) + pana, maxY: Math.max(p.y, r.y) + pana }'

# ── Malurile, unite doar cu drumul pe culoar ───────────────────────────────────────────────────────────────────────
o('C01', CN, '            && drumPeCuloar(p, r, l.raza, pereti)) sef[sus(j)] = sus(i);', '            ) sef[sus(j)] = sus(i);', 'm',
  'malurile unite doar după prag (ca pe 3.Bt-14): canalul de sub fantă și cel strâns de dinte ies câte un avertisment')
o('C02', CN, '    if (bun && apropiereSegmente(drum, pereti.segmente[i]!).distanta < pana) bun = false;',
  '    if (bun && distantaLaSegment({ x: (p.x + r.x) / 2, y: (p.y + r.y) / 2 }, pereti.segmente[i]!.a, pereti.segmente[i]!.b, pereti.segmente[i]!.s) < pana) bun = false;',
  'm', 'doar mijlocul, nu tot drumul: cu dintele la 100,037, mijlocul de pe laturile gâtului stă la peste R − ε, deci un avertisment')
o('C03', CN, 'const pana = raza - EPS_LEGATURA - TOL_CULOAR, drum', 'const pana = raza - EPS_LEGATURA + TOL_CULOAR, drum', 'm',
  'toleranța cu semnul greșit: eșantioanele stau chiar la R − ε, deci malurile unui canal nu se mai unesc (platoul, două)')
o('C04', CN, 'const pana = raza - EPS_LEGATURA - TOL_CULOAR, drum', 'const pana = raza - EPS_LEGATURA - 1e-4, drum', 'm',
  'toleranța de 10⁻⁴: gâtul închis de dinte cu 10⁻⁵ trece, deci jumătățile se unesc')
o('C05', CN, CUTIE, '{ minX: Math.min(p.x, r.x), minY: Math.min(p.y, r.y), maxX: Math.max(p.x, r.x), maxY: Math.max(p.y, r.y) }', 'm',
  'pereții căutați doar în cutia drumului, nelărgită: dintele, la 3 mm sub drum, nu se vede, deci jumătățile se unesc')
# ── Malul opus (o bucată cu ambele maluri) ──────────────────────────────────────────────────────────────────────────
o('C06', CN, '    const q = cel && cel.d < pragMaluri(l.raza) ? mijloc(cel.p) : l.opus ? mijloc(l.opus) : l.q;',
  '    const q = cel && cel.d < pragMaluri(l.raza) ? mijloc(cel.p) : l.q;', 'm',
  'fără malul opus: jumătățile culoarului strâns de dinte au locul pe un mal, la 0,005 de axă')
o('C07', CN, '  const n = { x: -t.y, y: t.x };', '  const n = { x: t.y, y: -t.x };', 'mc',
  'normala spre afara regiunii: nu găsește malul opus (și, prin fantă, ar găsi altul)')
o('C08', CN, '  return l > 0 && Math.abs(best.tan.x * t.x + best.tan.y * t.y) / l >= COS_PARALEL ? best.p : undefined;', '  return best.p;', 'c',
  'fără paralelism: lângă un capăt oblic, malul opus e capătul')
o('C09', CN, '    if (s > PORNIRE_NORMALA && (!best || s < best.s)) best = { s, p, tan };', '    if (s > PORNIRE_NORMALA && (!best || s > best.s)) best = { s, p, tan };', 'c',
  'ultimul punct pe normală, nu primul: în U, malul de dincolo de perete')
o('C10', CN, '    if (s > PORNIRE_NORMALA && (!best || s < best.s)) best = { s, p, tan };', '    if (s > -1 && (!best || s < best.s)) best = { s, p, tan };', 'c',
  'și punctele din spate (chiar locul): malul opus e locul însuși')
o('C11', CN, '  if (!best || best.s >= pana) return undefined;', '  if (!best) return undefined;', 'c',
  'fără prag: capătul culoarului găsește celălalt capăt, la 10 mm')
o('C12', CN, '      for (const r of [-B - Math.sqrt(D), -B + Math.sqrt(D)]) {', '      for (const r of [-B - Math.sqrt(D)]) {', 'c',
  'doar o rădăcină a cercului: din malul dinăuntru al culoarului pe arc, malul de afară lipsește')
o('C13', CN, '        if (inainte <= Math.abs(baleiaj) + 1e-12) ia(r, p, { x: -(p.y - centru.y), y: p.x - centru.x });',
  '        ia(r, p, { x: -(p.y - centru.y), y: p.x - centru.x });', 'c',
  'cercul întreg, nu arcul: capătul rotunjit al culoarului, prelungit în culoar, taie normala înaintea malului')
o('C14', CN, '      if (v >= 0 && v <= 1) ia(r, { x: q.x + r * n.x, y: q.y + r * n.y }, { x: ex, y: ey });',
  '      ia(r, { x: q.x + r * n.x, y: q.y + r * n.y }, { x: ex, y: ey });', 'c',
  'dreapta întreagă, nu segmentul: malul de sus din două bucăți, prelungirea celei de-a doua taie normala mai jos')
# ── Bucata închisă ────────────────────────────────────────────────────────────────────────────────────────────────────
o('C15', CN, '  for (let i = 1; i < n + (inchisa && n > 2 ? 1 : 0); i++) {', '  for (let i = 1; i < n; i++) {', 'c',
  'bucata închisă fără ultimul segment (ca pe 3.Bt-14)')
# ── Căutarea căzută ───────────────────────────────────────────────────────────────────────────────────────────────────
o('C16', CN, '  if (!oE.ok) return null;', '  if (!oE.ok) return [];', 'mc',
  'offsetul căzut tace (ca pe 3.Bt-14): canalul cu dintele, netăiat, fără avertisment')
o('C17', CN, '    if (c === null) necautate.push({ cutie: cutieContur(contur), raza });', '    if (c === null) continue;', 'mc',
  'căutarea căzută, fără „necăutat”')
o('C18', CN, '  if (locuri.length === 0) return necautate;', '  if (locuri.length === 0) return [];', 'mc',
  'fără niciun loc, „necăutatul” se pierde')
o('C19', CN, '  for (const c of locuri.slice(0, CANALE_SPUSE)) rez.push(textCanal(c.q, c.raza, nivel));',
  '  for (const c of locuri.slice(0, CANALE_SPUSE - rez.length)) rez.push(textCanal(c.q, c.raza, nivel));', 'c',
  '„necăutatul” intră în cele cinci locuri spuse')
o('C20', CN, '    + `${mm(latimeDesen(raza, nivel))} mm în desen) poate rămâne netăiat', '    + `${mm(latimeDesen(raza))} mm în desen) poate rămâne netăiat', 'c',
  'lățimea „necăutatului” fără nivel: pe deschiderea micșorată cu 3, 6,001 în loc de 5,001')
# ── Sfatul refuzului, după desen ────────────────────────────────────────────────────────────────────────────────────
o('C21', BZ, "  if (!desen) return `un șanț lat exact cât freza (Ø${2 * raza}) nu se poate tăia: lărgește-l în desen sau alege o freză mai mică`;",
  "  if (!desen) return `un șanț al buzunarului e lat exact cât freza (Ø${2 * raza}): nu se poate tăia; lărgește-l în desen la cel puțin ${(2 * raza + 0.001).toFixed(3)} mm sau alege o freză mai mică`;",
  's', 'fără desen, cifra (ca pe 3.Bt-14): pe fundul plat al V-carve-ului, „al buzunarului … cel puțin 6.001”, fals')
o('C22', BZ, '  const latime = Math.max(0.001, 2 * raza + 0.001 - 2 * desen.delta);', '  const latime = Math.max(0.001, 2 * raza + 0.001);', 's',
  'lățimea fără delta: pe nivelul micșorat cu 3, 6,001 în loc de 12,001')
o('C23', BZ, '  const latime = Math.max(0.001, 2 * raza + 0.001 - 2 * desen.delta);', '  const latime = 2 * raza + 0.001 - 2 * desen.delta;', 's',
  'fără „cel puțin 0,001”: un nivel lărgit peste R dă o lățime negativă')
o('C24', BZ, "  return `un șanț al buzunarului${desen.unde ? ` ${desen.unde}` : ''} e lat exact cât freza", '  return `un șanț al buzunarului e lat exact cât freza', 's',
  'nivelul nenumit în refuz')
o('C25', BZ, '    + `lărgește-l în desen la cel puțin ${latime.toFixed(3)} mm sau alege o freză mai mică`;',
  '    + `lărgește-l în desen la cel puțin ${(2 * raza).toFixed(3)} mm sau alege o freză mai mică`;', 's',
  'lățimea spusă 2R, nu 2R + 0,001 (otrava X6 a recenziei lui 3.Bt-14)')
o('C26', BZ, '  const x = offsetRegiune(contur, insule, -(raza + 0.001));', '  const x = offsetRegiune(contur, insule, -(raza + 0.5));', 's',
  'a doua încercare la R + 0,5 (otrava X9): cu canalul de 7,000 alături, regiunea se atinge din nou, deci refuzul offsetului')
o('C27', BZ, "  if (!x.ok && !x.motiv.startsWith('scula nu încape')) return motiv;", "  if (x.ok || !x.motiv.startsWith('scula nu încape')) return motiv;", 's',
  'ramura în care regiunea iese la R + 0,001 (R2): canalul sub insulele cap la cap, refuzul offsetului')
o('C28', BZ, '      return { ok: false, motiv: k === 0 ? refuzLaRaza(contur, insule, raza, motiv, desen) : motiv };',
  '      return { ok: false, motiv: refuzLaRaza(contur, insule, raza, motiv, desen) };', 's',
  'fără garda regiunii de la R (R3, X7): cu golul de 0,01, refuzul de la 5,4 mm spune fals „șanț”')
o('C29', BZ, '      return { ok: false, motiv: k === 0 ? refuzLaRaza(contur, insule, raza, motiv, desen) : motiv };',
  '      return { ok: false, motiv: k === 0 ? refuzLaRaza(contur, insule, raza, motiv) : motiv };', 's',
  'inelele fără desen: pe buzunarul desenat, refuzul fără lățime')
o('C30', PA, ": refuzLaRaza(contur, insule, p.raza, o.motiv, desen) };", ": refuzLaRaza(contur, insule, p.raza, o.motiv) };", 's',
  'liniile fără desen: pe buzunarul desenat, refuzul fără lățime')
o('C31', PA, "o.motiv.startsWith('scula nu încape') ? `freza (Ø${2 * p.raza}) nu încape în buzunar` : refuzLaRaza(", 'refuzLaRaza(', 's',
  '„nu încape” pe liniile paralele trece prin refuzul șanțului (X8): coroana R20 / R14,5 spune „șanț”')
o('C32', JB, 'const inele = ineleBuzunar(contur, R, pasLateral, ci, nivel ?? DESEN);', 'const inele = ineleBuzunar(contur, R, pasLateral, ci);', 's',
  'lucrarea nu spune că e buzunarul desenat (inele): refuzul coroanei fără lățime')
o('C33', JB, '}, ci, nivel ?? DESEN);', '}, ci);', 's',
  'lucrarea nu spune că e buzunarul desenat (linii): refuzul coroanei fără lățime')
# ── Marja cutiilor, sub 5·10⁻⁷ ──────────────────────────────────────────────────────────────────────────────────────
o('C34', OF, 'const MARJA_CUTII_IESIRE = 1e-5;', 'const MARJA_CUTII_IESIRE = 4.6e-7;', 'g',
  'marja de 4,6·10⁻⁷ (sub jumătatea toleranței): contururile la 9,99·10⁻⁷ nu se mai compară (la 9·10⁻⁷, proba trecea)')

SETURI = {
    'm': ['test/unit/buzunar.canale.maluri.test.ts'],
    'c': ['test/unit/buzunar.canale.cautare.test.ts'],
    'mc': ['test/unit/buzunar.canale.cautare.test.ts', 'test/unit/buzunar.canale.maluri.test.ts'],
    's': ['test/unit/buzunar.sant.test.ts'],
    'g': ['test/unit/geom.offset.garzi.test.ts'],
}
