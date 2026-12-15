# Lista de otrăvuri a feliei 10.6↑d (anvelopa pe normală; ADR 0185), 14.12.2026, alese de autor: harta (normala, înălțimea,
# derivatele exacte, rupturile), trecerea razei prin ghidul de sus, refuzurile (colțul, ieșirea, pliul, saltul), conversia
# (motivul hărții), textul (ghidarea în bloc) și panoul. N10 și N13 au scăpat la prima rulare, prinse de probele noi (ghidul
# de sus care se întoarce mai departe; îmbinarea netedă linie–arc a ghidului de jos). 16 / 16.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


A = 'src/model/anvelopa.ts'
C = 'src/model/conversie.ts'
P = 'src/app/PanouConversie.tsx'
B = 'src/model/blocText.ts'

o('N01', A, "    const T = { x: d.x / ld, y: d.y / ld }, n = { x: -T.y, y: T.x };", "    const T = { x: d.x / ld, y: d.y / ld }, n = { x: 0, y: 1 };", 'nor', 'normala mereu verticală')
o('N02', A, "      p: { x: c.J.x + v * c.h * c.n.x, y: c.J.y + v * c.h * c.n.y },", "      p: { x: c.J.x + v * c.h * c.n.x, y: c.J.y + c.h * c.n.y },", 'nor', 'punctul ia toată înălțimea, oricare ar fi v')
o('N03', A, "    const dJ = { x: T.x * L, y: T.y * L }, dn = { x: -kappa * L * T.x, y: -kappa * L * T.y };", "    const dJ = { x: T.x * L, y: T.y * L }, dn = { x: 0, y: 0 };", 'nor', 'derivata normalei lipsește (curbura ignorată)')
o('N04', A, "    const dh = Math.abs(den) > 1e-12 ? -num / den : 0;", "    const dh = 0;", 'nor', 'derivata înălțimii lipsește')
o('N05', A, "      dy: { x: (c.h * c.n.x) / hg, y: (c.h * c.n.y) / hg },", "      dy: { x: 0, y: (c.h * c.n.y) / hg },", 'nor', 'derivata pe y fără componenta x a normalei')
o('N06', A, "    const kappa = cruce(d, dd) / (ld * ld * ld);", "    const kappa = 0;", 'nor', 'curbura ghidului de jos ignorată (și pliul nu se mai vede)')
o('N07', A, "  if (imbinariColt(jos).length > 0) return 'normala-colt';", "", 'nor', 'un colț al ghidului de jos primit')
o('N08', A, "    if (!c) return 'normala-iese';\n    if (c.kh >= 1 - 1e-9) return 'normala-pliu';\n    cols.push(c);", "    if (!c) return 'normala-iese';\n    cols.push(c);", 'nor', 'pliul pe partea concavă nu se refuză')
o('N09', A, "    if (Math.abs(hb - ha) > 1e-6 * scara) return 'normala-iese';", "", 'nor', 'saltul înălțimii pe o treaptă a ghidului de sus nu se refuză')
o('N10', A, "        if (h > eps && (!best || h < best.h)) {", "        if (h > eps) {", 'nor', 'raza ia ultima trecere, nu prima')
o('N12', A, "        else for (let it = 0; it < 60 && hi - lo > 1e-16; it++) {", "        else for (let it = 0; it < 4 && hi - lo > 1e-16; it++) {", 'nor', 'trecerea prin ghidul de sus strânsă doar de patru ori')
o('N13', A, "    if (u > 0 && u < 1) imbinari.push(k.minX + u * w);", "", 'nor', 'îmbinările ghidului de jos nu sunt rupturi')
o('N14', A, "  if (ghidare === 'normala') return hartaNormala(jos, sus, k);", "", 'nor', 'ghidarea pe normală cade pe lungime')
o('C01', C, "  return typeof H === 'string' ? { ok: false, motiv: H } : { ok: true, harta: H };", "  return typeof H === 'string' ? { ok: false, motiv: 'ghid-x' } : { ok: true, harta: H };", 'nor', 'motivul hărții pierdut (mereu ghid-x)')
o('B01', B, "  ghidare: v.picklist(['lungime', 'x', 'normala']),", "  ghidare: v.picklist(['lungime', 'x']),", 'nor', 'blocul textului nu primește ghidarea pe normală (textul devine vectori)')
o('P01', P, "          <input type=\"radio\" name=\"conversie-anvelopa\" checked={ghidare === 'normala'} data-conversie=\"anvelopa-normala\" onChange={() => { setGhidare('normala'); }} />", "          <input type=\"radio\" name=\"conversie-anvelopa\" checked={ghidare === 'normala'} data-conversie=\"anvelopa-normala\" onChange={() => { setGhidare('lungime'); }} />", 'e2e', 'butonul „Pe normală” alege pe lungime')

SETURI = {
    'nor': ['test/unit/anvelopa.normala.test.ts', 'test/unit/anvelopa.test.ts', 'test/unit/anvelopa.text.test.ts'],
}
E2E = ['test/e2e/conversie.spec.ts']
