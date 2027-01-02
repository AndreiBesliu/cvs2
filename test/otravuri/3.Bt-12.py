# Lista de otrăvuri a feliei 3.Bt-12 (ADR 0153 §5, recenziile lui 3.Bt-10…11), 27.12.2026, aleasă de autor: otrăvurile care
# scăpau din recenzia lui 3.Bt-11 (E), apoi cele pe codul nou (H): punctul discului cel mai apropiat de fiecare perete, locurile
# judecate înainte de unire, eșantioanele socotite doar unde marginile lor nu ajung (1-Lipschitz), regiunea de la R ținută,
# verificarea ieșirii offsetului pe cutii, acoperirea locașului în oracol și eticheta tăiată fără descriere. Se rulează cu
# `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


CN = 'src/cam/canale.ts'
OT = 'src/cam/offsetTinut.ts'
OF = 'src/geom/offset.ts'
OB = 'test/oracles/buzunar.ts'

# ── Otrăvurile recenziei lui 3.Bt-11 care scăpau ────────────────────────────────────────────────────────────────────
o('E01', CN, 'const TOL_ACOPERIRE = 1e-6;', 'const TOL_ACOPERIRE = 0.02;', 'n',
  'toleranța de 0,02 mm: o tăiere care trece la 3,005 sau 3,01 mm de un punct al discului îl „scoate”')
o('E02', CN, 'const TOL_ACOPERIRE = 1e-6;', 'const TOL_ACOPERIRE = 0.04;', 'n',
  'toleranța de 0,04 mm: fâșiile de pe peretele canalului scurt rămân fără avertisment')
o('E03', CN, 'const DEPARTE = 0.05;', 'const DEPARTE = 0.4;', 'n',
  'pragul de 0,4 mm: canalul de 0,8 mm cu Ø1 (mijlocul la 0,4 mm de rădăcini) tace')
o('E04', CN, 'const DEPARTE = 0.05;', 'const DEPARTE = 0.5;', 'n',
  'pragul de 0,5 mm: canalul de 0,8 mm cu Ø1 tace')
o('E05', CN, 'const BUCATA_MINIMA = 0.3;', 'const BUCATA_MINIMA = 1.0;', 'n',
  'bucata minimă de 1 mm: canalul de 0,8 mm cu Ø1 tace')
o('E06', CN, 'const BUCATA_MINIMA = 0.3;', 'const BUCATA_MINIMA = 1.2;', 'n',
  'bucata minimă de 1,2 mm: canalul de 0,8 mm cu Ø1 tace')
o('E07', CN, 'const PAS = 0.1;', 'const PAS = 0.3;', 'n',
  'eșantioanele din 0,3 în 0,3 mm: o bucată departe de un singur eșantion trece de pragul de 0,3 mm (vârful săgeții de 5°)')
o('E08', OB, "      d: i.treapta?.adancime ?? op.adancime, D: i.locas === 'gaura' ? null : op.adancime, freze,",
  "      d: i.treapta?.adancime ?? op.adancime, D: i.locas === 'gaura' ? null : op.adancime + 1, freze,", 'o',
  'fundul locașului lărgit cu 1 mm: o trecere cu 0,5 mm sub fund trece')
o('E09', OB, "  const fund = nivel === 'sus' ? inc.d : inc.D;", "  const fund = nivel === 'jos' ? inc.D : inc.d;", 'o',
  'fundul locașului fără treaptă din d: la gaură (d = 3), locașul prin foaie „coboară sub fundul de 3 mm”')
# ── Discul: punctul cel mai apropiat de fiecare perete ──────────────────────────────────────────────────────────────
o('H01', CN, '  puncte.push(...alte);\n', '', 'n',
  'punctele de lângă pereți nu se judecă: canalul scurt rotit cu 7,5° (0,14 mm pe perete, între două puncte din 15°) tace')
o('H02', CN, '    if (l > 1e-12) alte.push({ x: q.x + (rho * (f.x - q.x)) / l, y: q.y + (rho * (f.y - q.y)) / l });',
  '    if (l > 1e-12) alte.push({ x: q.x + (rho * (f.x - q.x)) / (2 * l), y: q.y + (rho * (f.y - q.y)) / (2 * l) });', 'n',
  'punctul spre perete la jumătatea razei, nu pe marginea discului: fâșia de pe perete nu se vede')
o('H03', CN, '  const pana = perete + rho;', '  const pana = perete - 1;', 'n',
  'niciun perete în raza căutării: punctele spre pereți lipsesc')
# ── Locurile judecate înainte de unire ─────────────────────────────────────────────────────────────────────────────
# H04 mutată în 3.Bt-14: netăiatele merg direct la unirea malurilor.
o('H04', CN, 'unesteMalurile(locuri.filter(({ q, raza }) => !locTaiat(q, raza, pereti, t)), pereti)', 'unesteMalurile(locuri, pereti)', 'n',
  'niciun loc judecat: canalele scoase de rest sau de o legătură au și ele avertisment')
# H05 mutată în 3.Bt-13: netăiatele se unesc doar pe maluri (`MALURI`); din 3.Bt-14, grila și pragul vin din `pragMaluri`.
o('H05', CN, 'const pragMaluri = (raza: number): number => Math.min(2 * DEPARTE, 2 * (raza - EPS_LEGATURA));',
  'const pragMaluri = (raza: number): number => 10 + 0 * raza;', 'n',
  'netăiatele unite la 10 mm (grila și pragul): canalele celor două insule mici, la 8,5 mm, ies un singur avertisment')
# ── Eșantioanele: doar câteva distanțe socotite ────────────────────────────────────────────────────────────────────
o('H06', CN, 'dPrec - (k - kPrec) * h - MARJA_LIPSCHITZ > DEPARTE', 'dPrec - MARJA_LIPSCHITZ > DEPARTE', 'n',
  'marginea de jos nu scade cu drumul: după primul eșantion departe, tot restul buclei e „departe”')
o('H07', CN, '    if (sus(a, c) < best) break;', '    if (sus(a, c) < best + 1) break;', 'n',
  'căutarea celui mai depărtat se oprește cu 1 mm prea devreme: locul cade alături de mijlocul canalului')
o('H08', CN, '      const qc = la((P * cel) / n), pana = dMax + 2 * h + MARJA_LIPSCHITZ, aproape: SegmentContur[] = [];',
  '      const qc = la((P * cel) / n), pana = dMax - 2 * h, aproape: SegmentContur[] = [];', 'n',
  'secțiunea de aur fără segmentul cel mai apropiat: distanța pare infinită, locul alunecă de pe mijloc')
o('H09', CN, '  for (let i = 0; i < L; i++) if (!Number.isNaN(v[i]!) && v[i]! > best) { best = v[i]!; poz = i; }',
  '  for (let i = 0; i < L; i++) if (!Number.isNaN(v[i]!) && v[i]! > best && false) { best = v[i]!; poz = i; }', 'n',
  'eșantioanele știute nu intră în căutarea celui mai depărtat (practic echivalentă, ADR 0153: locurile diferă cu cel mult 1,3e-8 mm)')
# ── Regiunea de la R, ținută ───────────────────────────────────────────────────────────────────────────────────────
o('H10', OT, '  const o = peContur.get(d);', '  const o = peContur.values().next().value;', 'n',
  'regiunea ținută fără distanța în cheie: inelele de după rădăcini sunt aceeași regiune, canalele se caută pe ea')
# ── Verificarea ieșirii offsetului, pe cutii ───────────────────────────────────────────────────────────────────────
o('H11', OF, '      if (ca.maxX < cb.minX || cb.maxX < ca.minX || ca.maxY < cb.minY || cb.maxY < ca.minY) continue;',
  '      if (!(ca.maxX < cb.minX || cb.maxX < ca.minX || ca.maxY < cb.minY || cb.maxY < ca.minY)) continue;', 'g',
  'perechile cu cutiile suprapuse se sar: două contururi care se ating trec de verificare')
o('H12', OF, '      return alt !== c && p.x <= ck.maxX && p.y >= ck.minY && p.y <= ck.maxY && inRegiune(p, [alt]);',
  '      return alt !== c && p.x >= ck.maxX && p.y >= ck.minY && p.y <= ck.maxY && inRegiune(p, [alt]);', 'g',
  'adâncimea de includere fără contururile care cuprind punctul: insulele par exterioare, offsetul regiunii cade („sensul greșit”)')
# ── Oracolul: acoperirea incrustației, eticheta tăiată ─────────────────────────────────────────────────────────────
o('H13', OB, "    if (b.op.incrustatie?.fel === 'drept') {\n      const inc = incDupaId.get(b.id);\n      if (!inc) continue;",
  "    if (b.op.incrustatie?.fel === 'drept') {\n      const inc = incDupaId.get(b.id);\n      if (inc) continue;", 'o',
  'acoperirea locașului și a nivelurilor nu se judecă: lemnul lăsat pe ultima trecere trece (ca pe 3.Bt-10…11)')
o('H14', OB, "        : inc.spre === 'interior' ? [['sus', 0, inc.d], ['jos', inc.s, inc.D]] : [['jos', 0, inc.D]];",
  "        : inc.spre === 'interior' ? [['sus', 0, inc.d], ['jos', 0, inc.D]] : [['jos', 0, inc.D]];", 'o',
  'deschiderea spre interior judecată ca desenul, nu ca desenul micșorat cu s: programul adevărat „nu scoate” lângă umăr')
o('H15', OB, '        if (fund === null) for (const [m, f] of freza) if (f === principala && !m.rapida) D = Math.max(D, -Math.min(m.a[2], m.b[2]));\n',
  '', 'o', 'la gaură, acoperirea se judecă la fața de sus: programul adevărat al locașului prin foaie „nu scoate” nimic')
o('H16', OB, '        } else if (m[0].length >= LINIA_POST && RE_ETICHETA_FARA_DESCRIERE.test(c)) {',
  '        } else if (false) {', 'o',
  'eticheta tăiată înainte de descriere lasă deschisă secțiunea de dinainte: deschiderea e judecată ca nivelul de sus')

SETURI = {
    'n': ['test/unit/buzunar.canale.test.ts', 'test/unit/buzunar.canale.general.test.ts', 'test/unit/buzunar.canale.maluri.test.ts'],
    'o': ['test/unit/incrustatieDreapta.oracol.buzunar.test.ts', 'test/unit/incrustatieDreapta.treapta.pas.test.ts'],
    'g': ['test/unit/geom.offset.garzi.test.ts', 'test/unit/buzunar.canale.general.test.ts'],
    # Aceleași fișiere, cu termenul de 1500 s (`doua`): pe un container încărcat, setul `n` ține aproape de cele 300 s ale lui `id`.
    'n2': ['test/unit/buzunar.canale.test.ts', 'test/unit/buzunar.canale.general.test.ts', 'test/unit/buzunar.canale.maluri.test.ts'],
}
E2E = []
