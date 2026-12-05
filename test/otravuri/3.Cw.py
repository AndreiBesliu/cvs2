# Lista de otrăvuri a feliei 3.Cw (fundul gol, cu tuburi, sub forma din cvs2; ADR 0343), 05.12.2026, alese de autor: motorul
# (celula care încape, măsurată pe cea mai mare dintre |dx| și |dy|, grosimea cerută, alegerea grilei după celule, golul tras
# înăuntru cu jocul și peretele, insulele și găurile, capacul, tuburile și știfturile mici, prinderile, avertismentele, API-ul
# editorului) și atelierul („Dedesubt: Plin / Cu locașuri / Gol, cu tuburi”, grila, numărul spus, numele, piesa curentă,
# engleza). Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
EN = 'extensii/trenulet/sursa/planificator/texte.en.json'

o('M00', LG, '  const celulaGol = (): number => P.pas / 2 - P.joc_lateral;', '  const celulaGol = (): number => P.pas / 2 - P.joc_lateral ;', 'gol',
  'martorul: un spațiu (trebuie să scape)')
# --- motorul: ce încape și cât de groasă
o('G01', LG, '  const grosimeGol = (): number => Math.round((P.locas_h + P.sus) * 100) / 100;',
  '  const grosimeGol = (): number => Math.round((P.locas_h + 0.8) * 100) / 100;', 'gol', 'capacul socotit de 0,8 în loc de 1 mm')
o('G02', LG, '  const celulaGol = (): number => P.pas / 2 - P.joc_lateral;', '  const celulaGol = (): number => P.pas / 2;', 'gol',
  'celula fără jocul de 0,1 (placa de 15,8 nu mai are celule)')
o('G03', LG, '  const celulaGol = (): number => P.pas / 2 - P.joc_lateral;', '  const celulaGol = (): number => P.pas / 2 - 2 * P.joc_lateral;', 'gol',
  'celula de 7,6 (încape și unde nu e loc)')
o('D01', LG, 'jos === "tuburi" ? distMargineLinf : distMargine', 'distMargine', 'gol', 'celula măsurată ca un cerc')
o('D02', LG, '    const t = [0, 1, -ux / dx, -uy / dy, -(ux - uy) / (dx - dy), -(ux + uy) / (dx + dy)];', '    const t = [0, 1];', 'gol',
  'distanța celulei doar până la vârfurile conturului')
o('J01', LG, 'alegere === "tuburi" && h >= grosimeGol() - 1e-9', 'alegere === "tuburi"', 'gol', 'fundul gol și pe o formă prea subțire')
o('J02', LG, '    const nevoieJos = jos === "tuburi" ? celulaGol() : razaLocasForma() + STIFT_FORMA_PERETE;',
  '    const nevoieJos = razaLocasForma() + STIFT_FORMA_PERETE;', 'gol', 'celula judecată cât un locaș')
# --- motorul: golul
o('F01', LG, 'insetRectiliniu(b, P.joc_lateral + P.perete - e.joc)', 'insetRectiliniu(b, P.perete - e.joc)', 'gol',
  'peretele fără jocul de 0,1 (golul mai larg, știftul nu mai e atins)')
o('F02', LG, 'insetRectiliniu(b, P.joc_lateral + P.perete - e.joc)', 'insetRectiliniu(b, P.joc_lateral + P.perete - 0.1)', 'gol',
  'peretele nu urmează calibrarea')
o('F03', LG, '      if (tuburi.has(cheie(a, b)) || !(are(a - 1, b - 1) && are(a, b - 1) && are(a - 1, b) && are(a, b))) continue;',
  '      if (tuburi.has(cheie(a, b)) || !(are(a, b - 1) && are(a - 1, b) && are(a, b))) continue;', 'gol', 'tub și între trei celule')
o('F04', LG, '    const ro = P.tub_contact - e.joc, rp = (s / 2 - P.stift_d / 2) - e.joc, tuburi = new Set<string>();',
  '    const ro = P.tub_contact - 0.1, rp = (s / 2 - P.stift_d / 2) - e.joc, tuburi = new Set<string>();', 'gol', 'tubul nu urmează calibrarea')
o('F05', LG, "      if (are(i + 1, j) && !tuburi.has(cheie(i + 1, j)) && !tuburi.has(cheie(i + 1, j + 1))) tri.push(...cilindru(ox + s * (i + 1), oy + s * j + s / 2, rp, 0, zt));",
  "      if (are(i + 1, j)) tri.push(...cilindru(ox + s * (i + 1), oy + s * j + s / 2, rp, 0, zt));", 'gol', 'știfturi mici și lângă tuburi')
o('F06', LG, '    tri.push(...prismaGauri(q, gauri, h - P.sus, h));\n', '    tri.push(...prismaGauri(q, gauri, h - 0.5, h));\n', 'gol',
  'un gol între pereți și capac')
o('F07', LG, '    cs.forEach((c, i) => { if (adanc(i) % 2 === 0) tri.push(', '    cs.forEach((c, i) => { if (adanc(i) === 0) tri.push(', 'gol',
  'insulele din gol (peretele din jurul găurii) lipsesc')
o('F08', LG, '    const cs = [q, ...gauri, ...gol].map(trig), arii', '    const cs = [q, ...gol].map(trig), arii', 'gol', 'găurile formei acoperite în stratul de jos')
o('F09', LG, ', [x0, y0] = locuri[0]!, ox = x0 - s / 2, oy = y0 - s / 2, tri', ', [x0, y0] = locuri[0]!, ox = x0, oy = y0 - s / 2, tri', 'gol',
  'celulele mutate cu o jumătate de pas pe x')
o('F10', LG, '      if (jos === "tuburi") { tri.push(...fundGol(q, gauri, ale[i]!, h)); return; }\n', '', 'gol',
  'fundul gol făcut ca locașuri')
# --- motorul: prinderi, avertismente, editor
o('P01', LG, 'prinderi.push({ fel: "locas", p: [x, y, 0], d: JOS, lung: h - P.sus, orb: true });', 'prinderi.push({ fel: "locas", p: [x, y, 0], d: JOS, lung: ad, orb: true });',
  'gol', 'prinderea adâncă cât locașul, nu cât golul')
o('P02', LG, 'prinderi.push({ fel: "locas", p: [x, y, 0], d: JOS, lung: h - P.sus, orb: true });', 'prinderi.push({ fel: "locas", p: [x, y, 0], d: SUS, lung: h - P.sus, orb: true });',
  'gol', 'prinderea întoarsă în sus')
o('P03', LG, '      for (const [x, y] of lc) prinderi.push({ fel: "locas", p: [x, y, 0], d: JOS, lung: h - P.sus, orb: true });\n', '', 'gol',
  'fundul gol fără prinderi')
o('W01', LG, '      if (!jos) avert.push(', '      if (false) avert.push(', 'gol', 'forma subțire, fără avertisment')
o('W02', LG, "      else if (!lc.length) avert.push(tr`Fundul gol", "      else if (false) avert.push(tr`Fundul gol", 'gol', 'nicio celulă, fără avertisment')
o('W03', LG, 'const vreaGol = cuLocasuri === "tuburi", jos', 'const vreaGol = cuLocasuri === "tuburi" || vreaLoc, jos', 'gol',
  'prinderile și avertismentele fundului gol și la locașuri')
o('E01', LG, 'minim = d?.locasuri === "tuburi" ? grosimeGol() : grosimeLocasuri();', 'minim = grosimeLocasuri();', 'gol',
  'editorul cere grosimea locașurilor')
# --- atelierul
o('A01', AT, '      if (p.locasuri !== "da" && p.locasuri !== "tuburi") delete p.locasuri;\n', '      if (p.locasuri !== "da") delete p.locasuri;\n', 'e2e',
  'piesa cu fundul gol pierde câmpul (lista salvată iese plină)')
o('A02', AT, ' : st && gol ? tr(", cu știfturi și fundul gol")', '', 'e2e', 'numele nu spune fundul gol, cu știfturi')
o('A03', AT, ' : gol ? tr(", cu fundul gol") : "")', ' : "")', 'e2e', 'numele nu spune fundul gol')
o('A04', AT, ', ["tuburi", "Gol, cu tuburi"]], jos || "nu")', '], jos || "nu")', 'e2e', 'fără alegerea „Gol, cu tuburi”')
o('A05', AT, '          + (p.stifturi === "da" || jos ? `<div class="at-rand"><span class="mic">Grila:</span>',
  '          + (p.stifturi === "da" || jos === "da" ? `<div class="at-rand"><span class="mic">Grila:</span>', 'e2e', 'grila nu se arată la fundul gol')
o('A06', AT, '            const k = l.locasuri.length;\n            $("#at-f-locasuri-info").textContent = p.grosime < l.grosimeMinima - 1e-9 ? tr`Forma e prea subțire pentru fundul gol',
  '            const k = l.stifturi.length;\n            $("#at-f-locasuri-info").textContent = p.grosime < l.grosimeMinima - 1e-9 ? tr`Forma e prea subțire pentru fundul gol',
  'e2e', 'numărul celulelor e al știfturilor')
o('A07', AT, 'p.grosime < l.grosimeMinima - 1e-9 ? tr`Forma e prea subțire pentru fundul gol: cere cel puțin ${fmt(l.grosimeMinima)} mm.`', 'false ? ""', 'e2e',
  'editorul nu spune că forma e prea subțire')
o('A08', AT, '+ ((st || loc || gol) && d.grila === "foaie"', '+ ((st || loc) && d.grila === "foaie"', 'e2e', 'numele nu spune grila foii la fundul gol')
o('A09', AT, 'jos = p.locasuri === "da" || p.locasuri === "tuburi" ? p.locasuri : "";', 'jos = p.locasuri === "da" ? p.locasuri : "";', 'e2e',
  'editorul nu vede fundul gol ales')
o('T01', EN, '", cu fundul gol": ", with a hollow underside",', '", cu fundul gol": "",', 'en', 'fără traducere')

SETURI = {
    'gol': ['test/unit/trenulet.fundGolForma.test.ts', 'test/unit/trenulet.prinderi.test.ts', 'test/unit/trenulet.locasuriForma.test.ts',
            'test/unit/trenulet.stifturiForma.test.ts'],
    'en': ['test/unit/trenulet.engleza.test.ts'],
}
E2E = ['test/e2e/trenulet.fundGol.spec.ts', 'test/e2e/trenulet.locasuri.spec.ts', 'test/e2e/trenulet.file.spec.ts']
# pagina se face din surse în spec: build-ul aplicației nu o schimbă (docs/otravuri.md)
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
