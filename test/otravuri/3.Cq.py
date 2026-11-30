# Lista de otrăvuri a feliei 3.Cq (știfturile LEGO pe forma din cvs2; ADR 0288), 29.11.2026, alese de autor: motorul (cât
# material cere un știft, unde cade grila centrată și cea a foii, alegerea dintre cele patru așezări, găurile și insulele,
# știfturile și prinderile lor, avertismentul) și atelierul (alegerea „Știfturi”, grila, numărul spus, numele, piesa curentă).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'

# --- motorul: materialul din jurul știftului
o('M01', LG, 'const STIFT_FORMA_PERETE = 0.8;', 'const STIFT_FORMA_PERETE = 0;', 'forma', 'fără material în jurul știftului')
o('M02', LG, 'const STIFT_FORMA_PERETE = 0.8;', 'const STIFT_FORMA_PERETE = 1.5;', 'forma', '1,5 mm în jurul știftului')
o('M03', LG, 'const nevoie = ef().stiftD / 2 + STIFT_FORMA_PERETE, s = P.pas;', 'const nevoie = ef().stiftD + STIFT_FORMA_PERETE, s = P.pas;', 'forma', 'diametrul în loc de rază')
o('M04', LG, '        if (distMargine(poli[k]!, q) < nevoie - 1e-9) return false;\n', '', 'forma', 'știfturile până la margine (fără distanță)')
o('M05', LG, '      return n % 2 === 1;\n    };', '      return n > 0;\n    };', 'forma', 'știfturi și în găuri')
o('M06', LG, "        if (q[0] < a[0] - nevoie || q[0] > b[0] + nevoie || q[1] < a[1] - nevoie || q[1] > b[1] + nevoie) continue;", "        if (q[0] < a[0] || q[0] > b[0] || q[1] < a[1] || q[1] > b[1]) continue;", 'forma', 'cutia sărită fără marginea știftului (o gaură lângă știft nu mai contează)')
# --- motorul: grila
o('G01', LG, '    if (grila === "foaie") return puncte(linie(s / 2, x0, x1), linie(s / 2, y0, y1));', '    if (grila === "foaie") return puncte(linie(0, x0, x1), linie(0, y0, y1));', 'forma', 'grila foii pe 8k, nu pe 4 + 8k')
o('G02', LG, '    if (grila === "foaie") return puncte(linie(s / 2, x0, x1), linie(s / 2, y0, y1));\n', '', 'forma', 'grila foii ca cea centrată')
o('G03', LG, "    for (const [fx, fy] of [[s / 2, s / 2], [0, s / 2], [s / 2, 0], [0, 0]] as const) {", "    for (const [fx, fy] of [[s / 2, s / 2]] as const) {", 'forma', 'doar mijlocul între știfturi')
o('G04', LG, "    for (const [fx, fy] of [[s / 2, s / 2], [0, s / 2], [s / 2, 0], [0, 0]] as const) {", "    for (const [fx, fy] of [[0, 0]] as const) {", 'forma', 'doar știftul în mijloc')
o('G05', LG, '      if (p.length > bun.length) bun = p;', '      if (p.length >= bun.length) bun = p;', 'forma', 'la egalitate, ultima așezare')
o('G06', LG, '    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;', '    const cx = x0, cy = y0;', 'forma', 'grila de la colțul formei, nu din mijloc')
o('G07', LG, '      for (let t = start - s * Math.ceil((start - lo) / s - 1e-9); t <= hi + 1e-9; t += s) if (t >= lo - 1e-9) v.push(t);', '      for (let t = start; t <= hi + 1e-9; t += s) if (t >= lo - 1e-9) v.push(t);', 'forma', 'grila doar spre dreapta de start')
# --- motorul: piesa
o('P01', LG, '      tri.push(...stifturi(st, h, e.stiftD));\n', '', 'forma', 'știfturile doar declarate, fără plasă')
o('P02', LG, '      for (const [x, y] of st) prinderi.push({ fel: "stift", p: [x, y, h], d: SUS, lung: P.stift_h });\n', '', 'forma', 'știfturile fără prinderi')
o('P03', LG, '      for (const [x, y] of st) prinderi.push({ fel: "stift", p: [x, y, h], d: SUS, lung: P.stift_h });', '      for (const [x, y] of st) prinderi.push({ fel: "stift", p: [x, y, 0], d: SUS, lung: P.stift_h });', 'forma', 'prinderile pe fața de jos')
o('P04', LG, '      tri.push(...stifturi(st, h, e.stiftD));', '      tri.push(...stifturi(st, 3.2, e.stiftD));', 'forma', 'știfturile mereu la 3,2 mm')
o('P05', LG, '    if (cuStifturi === "da") {', '    if (cuStifturi !== "nu") {', 'forma', 'știfturi și când nu sunt cerute')
o('P06', LG, '      if (!st.length) avert.push(', '      if (false) avert.push(', 'forma', 'fără avertisment când nu încape niciunul')
o('P07', LG, 'un știft cere un loc de ${fmtMm(e.stiftD + 2 * STIFT_FORMA_PERETE)} mm', 'un știft cere un loc de ${fmtMm(e.stiftD + STIFT_FORMA_PERETE)} mm', 'forma', 'locul spus greșit')
o('P08', LG, "    formaStifturi: (contururi: unknown, grila: unknown) => locuriStifturiForma(Array.isArray(contururi) ? poliForma(contururi) : [], grila),", "    formaStifturi: (contururi: unknown, grila: unknown) => locuriStifturiForma(Array.isArray(contururi) ? poliForma(contururi) : [], \"centru\"),", 'forma', 'editorul numără mereu pe grila centrată')
# --- atelierul
o('A01', AT, '      if (p.stifturi !== "da") { delete p.stifturi; delete p.grila; } else if (p.grila !== "foaie") delete p.grila;', '      if (p.stifturi !== "da") { delete p.grila; } else if (p.grila !== "foaie") delete p.grila;', 'e2e', 'piesa fără știfturi ține câmpul (lista veche nu se mai adună)')
o('A02', AT, '      if (p.stifturi !== "da") { delete p.stifturi; delete p.grila; } else if (p.grila !== "foaie") delete p.grila;', '      if (p.stifturi !== "da") { delete p.stifturi; delete p.grila; } else delete p.grila;', 'e2e', 'grila foii pierdută în piesă')
o('A03', AT, '      + (d.stifturi === "da" ? (d.grila === "foaie" ? tr(", cu știfturi pe grila foii") : tr(", cu știfturi")) : "");', '      + (d.stifturi === "da" ? tr(", cu știfturi") : "");', 'e2e', 'numele nu spune grila foii')
o('A04', AT, '      + (d.stifturi === "da" ? (d.grila === "foaie" ? tr(", cu știfturi pe grila foii") : tr(", cu știfturi")) : "");', '      + "";', 'e2e', 'numele nu spune știfturile')
o('A05', AT, '$("#at-f-stifturi").onclick = ev => { const b = (ev.target as Element).closest<HTMLElement>("[data-v]"); if (!b) return; p.stifturi = b.dataset.v!; editor(); schimbat(); };', '$("#at-f-stifturi").onclick = ev => { const b = (ev.target as Element).closest<HTMLElement>("[data-v]"); if (!b) return; p.stifturi = b.dataset.v!; editor(); };', 'e2e', 'alegerea știfturilor nu reface piesa')
o('A06', AT, '$("#at-f-grila").onclick = ev => { const b = (ev.target as Element).closest<HTMLElement>("[data-v]"); if (!b) return; p.grila = b.dataset.v!; editor(); schimbat(); };', '$("#at-f-grila").onclick = ev => { const b = (ev.target as Element).closest<HTMLElement>("[data-v]"); if (!b) return; p.grila = b.dataset.v!; schimbat(); };', 'e2e', 'grila aleasă nu se vede în editor')
o('A07', AT, 'const k = Lego.formaStifturi(p.contururi, p.grila).length;', 'const k = Lego.formaStifturi(p.contururi, "centru").length;', 'e2e', 'numărul spus mereu pe grila centrată')
o('A08', AT, 'contururi: [] as [number, number][][], grosime: 3.2, deschise: 0, refuz: "", stifturi: "nu", grila: "centru" },', 'contururi: [] as [number, number][][], grosime: 3.2, deschise: 0, refuz: "", stifturi: "da", grila: "centru" },', 'e2e', 'implicit cu știfturi (forma de azi s-ar schimba)')
o('A09', AT, '          + (p.stifturi === "da" ? `<div class="at-rand"><span class="mic">Grila:</span>', '          + (true ? `<div class="at-rand"><span class="mic">Grila:</span>', 'e2e', 'grila arătată și fără știfturi')

SETURI = {
    'forma': ['test/unit/trenulet.stifturiForma.test.ts', 'test/unit/trenulet.prinderi.test.ts', 'test/unit/trenulet.forme.test.ts'],
}
E2E = ['test/e2e/trenulet.spec.ts', 'test/e2e/trenulet.file.spec.ts']
# pagina se face din surse în spec: build-ul aplicației nu o schimbă (docs/otravuri.md)
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
