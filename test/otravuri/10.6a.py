# Lista de otrăvuri a feliei 10.6↑a (anvelopa vectorilor; ADR 0184), 07.12.2026, alese de autor: ghidurile (orientarea, care
# e jos, închise, monotone pe X, acoperirea), harta (u, v, jacobianul), bucățile (tangentele, abaterea, înjumătățirea,
# rupturile ghidurilor, liniile; A05, A15 și C05 au scăpat la prima rulare, prinse de probele noi: ghidul parțial pe X,
# ruptura chiar pe un eșantion, ghidul din două forme), conversia (ghidurile scoase din forme, refuzurile, piesele puse de mai multe ori), panoul.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/model/anvelopa.ts'
C = 'src/model/conversie.ts'
P = 'src/app/PanouConversie.tsx'

o('A01', A, "  if (z.x < a.x - 1e-9 || (Math.abs(z.x - a.x) <= 1e-9 && z.y < a.y)) seg = seg.reverse().map(inversSeg);\n", "", 'anv', 'ghidul scris invers nu se întoarce')
o('A02', A, "  if (c.inchis || m === 0) return null;", "  if (m === 0) return null;", 'anv', 'un ghid închis primit')
o('A03', A, "    return { p, d: l > 1e-15 ? { x: (d.x / l) * G.lungime, y: (d.y / l) * G.lungime } : { x: 0, y: 0 } };", "    return { p, d: { x: d.x, y: d.y } };", 'anv', 'derivata pe lungime nu e scalată la lungimea ghidului')
o('A04', A, "    if (cresc ? dx <= 0 : dx >= 0) return null;", "    if (cresc ? dx < -1e9 : dx > 1e9) return null;", 'anv', 'un ghid care se întoarce pe X primit')
o('A05', A, "  if (lo > x0 + eps || hi < x1 - eps) return null;", "  if (lo > x1 || hi < x0) return null;", 'anv', 'un ghid scurt pe X primit')
o('A06', A, "    const u = Math.max(0, Math.min(1, (q.x - k.minX) / w)), v = (q.y - k.minY) / h;", "    const u = Math.max(0, Math.min(1, (q.x - k.minX) / w)), v = (q.y - k.minY) / w;", 'anv', 'v împărțit la lățime')
o('A07', A, "      dy: { x: (S.p.x - J.p.x) / h, y: (S.p.y - J.p.y) / h },", "      dy: { x: 0, y: (S.p.y - J.p.y) / h },", 'anv', 'jacobianul pe y fără componenta x')
o('A08', A, "      dx: { x: ((1 - v) * J.d.x + v * S.d.x) / w, y: ((1 - v) * J.d.y + v * S.d.y) / w },", "      dx: { x: (J.d.x) / w, y: (J.d.y) / w },", 'anv', 'jacobianul pe x doar din ghidul de jos')
o('A09', A, "    const c1 = { x: A.p.x + (A.d.x * dt) / 3, y: A.p.y + (A.d.y * dt) / 3 };", "    const c1 = { x: A.p.x + (A.d.x * dt) / 2, y: A.p.y + (A.d.y * dt) / 2 };", 'anv', 'mânerul de început la jumătate, nu la treime')
o('A10', A, "    if (dev > tol && adanc < ADANCIME) {", "    if (dev > 4 * tol && adanc < ADANCIME) {", 'anv', 'înjumătățirea abia peste 4 × toleranța')
o('A11', A, "    for (let j = 1; j <= 12 && dev <= tol; j++) {", "    for (let j = 6; j <= 6 && dev <= tol; j++) {", 'anv', 'abaterea măsurată într-un singur punct')
o('A12', A, "    const ts = [0, ...treceriX(g, H.rupturiX), 1];", "    const ts = [0, 1];", 'anv', 'segmentele nu se taie pe rupturile ghidurilor')
o('A13', A, "    if (Math.abs(Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y)) > 1e-9) rez.push(k);", "    if (false) rez.push(k);", 'anv', 'îmbinările cu colț ale ghidurilor nu sunt rupturi')
o('A14', A, "    if (lc === 0 || (peCoarda(c1) && peCoarda(c2) && intre(c1) && intre(c2))) {", "    if (lc === 0) {", 'anv', 'liniile ies cubice')
o('A15', A, "    const x = pe(g, t), y = pe(g, t + spre);", "    const x = pe(g, t), y = pe(g, t);", 'anv', 'tangenta capătului luată chiar pe ruptură')
o('A16', A, "  if (!c.inchis) {\n    const ultim", "  if (false) {\n    const ultim", 'anv', 'ultimul vârf al unei căi deschise lipsește')
o('A17', A, "      if (fa === 0) { rez.push(i / N); continue; }", "      if (fa === 0) continue;", 'anv', 'o trecere chiar pe un eșantion nu taie segmentul (găsită de A15)')
o('C01', C, "  const [jos, sus] = g1.mediaY <= g2.mediaY ? [g1, g2] : [g2, g1];", "  const [jos, sus] = [g1, g2];", 'anv', 'ordinea alegerii hotărăște care e jos')
o('C02', C, "  const alese = new Set(deSchimbat(c));", "  const alese = new Set(c.alese);", 'anv', 'ghidurile se deformează și ele')
# 10.6↑a-2: ce a găsit recenzia independentă a lui 10.6↑a.
o('R01', A, "      sy += ((p.y + prev.y) / 2) * ds;", "      sy += p.y * ds;", 'anv', 'media lui y din capătul fiecărei bucăți, nu din trapez')
o('R02', A, "      sy += ((p.y + prev.y) / 2) * ds;", "      sy += (p.y + prev.y) / 2;", 'anv', 'media lui y nu e pe lungime (fiecare punct al tabelului cântărește la fel)')
# 3.Bs (23.12): mutată pe codul de azi (f878384c5: hartaGhiduri întoarce acum motivul refuzului, 'ghid-x', nu null).
o('R03', A, "    if (us.some((u) => !pj.la(u) || !ps.la(u))) return 'ghid-x';", "", 'anv', 'pe X, un ghid vertical la marginea formelor nu se refuză')
o('R04', A, "    const us = [...Array.from({ length: 65 }, (_, i) => i / 64), ...pj.rupturi, ...ps.rupturi];", "    const us = [0.5];", 'anv', 'ghidul vertical căutat doar la mijloc')
o('R05', C, "  return c.fel === 'anvelopa' ? c.alese.slice(0, -2) : c.alese;", "  return c.alese;", 'anv', 'deSchimbat ține și ghidurile')
o('R06', 'src/ui/actiuniExportCalcul.ts', "  const s = await surori(doc, cerere.fel === 'anvelopa' ? cerere.alese.slice(0, -2) : cerere.alese, indexFoaie", "  const s = await surori(doc, cerere.alese, indexFoaie", 'anv', 'la «Desprinde și convertește», ghidul pus de mai multe ori se desprinde și el')
# 10.6↑a-3: R03, R04 și C05 mutate după 10.6↑b (harta ghidurilor în `anvelopa.ts`, conturul ghidului în `ghidAnvelopa.ts`).
# Recenzia lui 10.6↑a-2 (47886180309): oracolul alegea ghidul de jos după media simplă a eșantioanelor; R06 e
# prinsă acum de numărul din întrebarea surorilor, nu de documentul de calcul.
o('O01', 'test/oracles/anvelopa.ts', "  for (let i = 1; i < T.p.length; i++) m += ((T.p[i] as P).y + (T.p[i - 1] as P).y) / 2 * ((T.s[i] as number) - (T.s[i - 1] as number));\n  return m / L;", "  return T.p.reduce((s, q) => s + q.y, 0) / T.p.length;", 'anv', 'oracolul alege ghidul de jos după media simplă a eșantioanelor')
o('C03', C, "  if (c.alese.length < 3) return { ok: false, motiv: 'anvelopa-alese' };\n", "", 'anv', 'fără forme de deformat, nu se refuză')
o('C04', C, "  if (!(k.maxX - k.minX > 1e-9 && k.maxY - k.minY > 1e-9)) return { ok: false, motiv: 'anvelopa-cutie' };\n", "", 'anv', 'o cutie fără înălțime trece')
o('C05', 'src/model/ghidAnvelopa.ts', "  if (cu.length !== 1 || !e0 || !esteContur(e0)) return null;", "  if (!e0 || !esteContur(e0)) return null;", 'anv', 'un ghid din mai multe forme primit')
o('C06', C, "    return cuForma(nod, e, { tip: 'cale', inchis: w.inchis, varfuri }, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });", "    return { ...nod, forma: { tip: 'cale', inchis: w.inchis, varfuri } };", 'anv', 'matricea elementului nu se refăcută: forma pusă de două ori prin matrici')
o('C07', C, "    if (noi.size > 0 && impartita && c.surori !== 'piesa') return { ok: false, motiv: 'impartita' };", "    if (false) return { ok: false, motiv: 'impartita' };", 'anv', 'o piesă pusă de două ori se deformează fără întrebare')
o('P01', P, "  const cerereAnvelopa: CerereConversie | null = tv === null || selectie.length < 3 ? null", "  const cerereAnvelopa: CerereConversie | null = tv === null ? null", 'e2e', 'butonul pornit cu două forme alese')
o('P02', P, "{ fel: 'anvelopa', alese, toleranta: tv, ghidare }", "{ fel: 'anvelopa', alese, toleranta: tv, ghidare: 'x' }", 'e2e', 'ghidarea aleasă ignorată (pe X mereu)')

SETURI = {
    'anv': ['test/unit/anvelopa.test.ts', 'test/unit/anvelopa.oracol.test.ts', 'test/unit/anvelopa.recenzie.test.ts'],
}
E2E = ['test/e2e/conversie.spec.ts']
