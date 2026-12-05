# Lista de otrăvuri a feliei 3.Cv (locașurile dedesubt pe forma din cvs2; ADR 0289), 05.12.2026, alese de autor: motorul (cât
# material cere un locaș, raza lui cu jocul din calibrare, adâncimea și grosimea cerută, grila comună și alegerea așezării
# întâi după locașuri, corpul în care stă fiecare locaș, plasa, prinderile, avertismentele, API-ul editorului) și atelierul
# („Dedesubt: Plin / Cu locașuri”, grila, numărul spus și refăcut la o grosime nouă, numele, piesa curentă, starea implicită,
# engleza). Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


LG = 'extensii/trenulet/sursa/lego/lego.ts'
AT = 'extensii/trenulet/sursa/planificator/atelier.ts'
EN = 'extensii/trenulet/sursa/planificator/texte.en.json'

o('M00', LG, '  const razaLocasForma = (): number => P.stift_d / 2 + ef().joc;', '  const razaLocasForma = (): number => P.stift_d / 2 + ef().joc ;', 'forma',
  'martorul: un spațiu (trebuie să scape)')
# --- motorul: cât cere un locaș
o('L01', LG, ': razaLocasForma() + STIFT_FORMA_PERETE;', ': ef().stiftD / 2 + STIFT_FORMA_PERETE;', 'forma',
  'locașul judecat ca știftul (fără jocul lui)')
o('L02', LG, '  const razaLocasForma = (): number => P.stift_d / 2 + ef().joc;', '  const razaLocasForma = (): number => P.stift_d / 2 + 0.1;', 'forma',
  'raza fără jocul din calibrare')
o('L03', LG, 'ale[i]!.map(c => cerc(c[0], c[1], rl))], 0, ad));', 'ale[i]!.map(c => cerc(c[0], c[1], rl - 0.3))], 0, ad));', 'forma', 'locașul mai îngust decât spune')
o('L04', LG, '  const grosimeLocasuri = (): number => Math.round((P.locas_h + STIFT_FORMA_PERETE) * 100) / 100;',
  '  const grosimeLocasuri = (): number => P.locas_h + STIFT_FORMA_PERETE;', 'forma', 'grosimea cerută nerotunjită (2,9 refuzat)')
o('L05', LG, '  const grosimeLocasuri = (): number => Math.round((P.locas_h + STIFT_FORMA_PERETE) * 100) / 100;',
  '  const grosimeLocasuri = (): number => Math.round(P.locas_h * 100) / 100;', 'forma', 'fără material deasupra locașului')
o('L06', LG, 'vreaLoc = cuLocasuri === "da", ad = P.locas_h,', 'vreaLoc = cuLocasuri === "da", ad = P.stift_h,', 'forma',
  'adâncimea știftului, nu a locașului')
o('L07', LG, 'alegere === "da" && h >= grosimeLocasuri() - 1e-9 ? "locasuri"', 'alegere === "da" ? "locasuri"', 'forma',
  'locașuri și pe o formă prea subțire')
o('L08', LG, 'locuriForma(poli, grila, vreaSt, jos);', 'locuriForma(poli, grila, vreaSt, "locasuri");', 'forma',
  'locașuri și când nu sunt cerute')
# --- motorul: grila
o('G01', LG, 'if (!bun || p.locasuri.length > bun.locasuri.length || (p.locasuri.length === bun.locasuri.length && p.stifturi.length > bun.stifturi.length)) bun = p;',
  'if (!bun || p.stifturi.length > bun.stifturi.length || (p.stifturi.length === bun.stifturi.length && p.locasuri.length > bun.locasuri.length)) bun = p;',
  'forma', 'așezarea aleasă întâi după știfturi')
o('G02', LG, "peMaterial(q, nevoieJos, jos", "peMaterial(q, nevoieSt, jos",
  'forma', 'locașurile cu marginea știfturilor')
# --- motorul: plasa și corpul locașului
o('C01', LG, "const corpul = (c: P2): number => poli.reduce((m: number, q, k) => (inPoli(q, c) && (m < 0 || arii[k]! < arii[m]!) ? k : m), -1);",
  "const corpul = (c: P2): number => poli.reduce((m: number, q, k) => (inPoli(q, c) && (m < 0 || arii[k]! > arii[m]!) ? k : m), -1);", 'forma',
  'locașul pus în conturul cel mai din afară (insula pierde locașul)')
o('C02', LG, '      tri.push(...prismaGauri(q, gauri, ad - 0.01, h));\n', '      tri.push(...prismaGauri(q, gauri, ad + 0.3, h));\n', 'forma',
  'un gol între stratul locașurilor și restul formei')
o('C03', LG, "      tri.push(...prismaGauri(q, [...gauri, ...ale[i]!.map(c => cerc(c[0], c[1], rl))], 0, ad));", "      tri.push(...prismaGauri(q, [...ale[i]!.map(c => cerc(c[0], c[1], rl))], 0, ad));",
  'forma', 'găurile formei acoperite sub locașuri')
# --- motorul: prinderi și avertismente
o('P01', LG, 'for (const [x, y] of lc) prinderi.push({ fel: "locas", p: [x, y, 0], d: JOS, lung: ad,', 'for (const [x, y] of lc) prinderi.push({ fel: "locas", p: [x, y, 0], d: SUS, lung: ad,', 'forma',
  'locașul întors în sus')
o('P02', LG, '      for (const [x, y] of lc) prinderi.push({ fel: "locas", p: [x, y, 0], d: JOS, lung: ad, orb: true });\n', '', 'forma',
  'locașurile fără prinderi')
o('W01', LG, '      if (!incap) avert.push(', '      if (false) avert.push(', 'forma', 'forma subțire, fără avertisment')
o('W02', LG, "      else if (!lc.length) avert.push(tr`Niciun locaș", "      else if (false) avert.push(tr`Niciun locaș", 'forma', 'niciun locaș, fără avertisment')
o('W03', LG, '      return { stifturi: cuStifturi ? toate.filter(q => peMaterial(q, nevoieSt)) : []',
  '      return { stifturi: toate.filter(q => peMaterial(q, nevoieSt))', 'forma', 'știfturi și când nu sunt cerute (alegerea așezării se schimbă)')
# --- motorul: API-ul editorului
o('F01', LG, 'josForma(d?.locasuri, grosimeForma(d?.grosime))', 'josForma(d?.locasuri, 50)', 'forma', 'editorul nu vede grosimea')
# --- atelierul
o('A01', AT, '      if (p.locasuri !== "da" && p.locasuri !== "tuburi") delete p.locasuri;\n', '', 'e2e', 'piesa fără locașuri ține câmpul (lista veche nu se mai adună)')
o('A02', AT, 'stifturi: "nu", locasuri: "nu", grila: "centru" },', 'stifturi: "nu", grila: "centru" },', 'e2e', 'starea implicită fără locașuri')
o('A03', AT, ' : loc ? tr(", cu locașuri") : gol ? tr(", cu fundul gol") : "")', ' : gol ? tr(", cu fundul gol") : "")', 'e2e', 'numele nu spune locașurile')
o('A04', AT, '          + (p.stifturi === "da" || jos ? `<div class="at-rand"><span class="mic">Grila:</span>',
  '          + (p.stifturi === "da" ? `<div class="at-rand"><span class="mic">Grila:</span>', 'e2e', 'grila doar cu știfturi')
o('A05', AT, 'p.grosime = Math.round(v * 10) / 10; locuriForma(); schimbat();', 'p.grosime = Math.round(v * 10) / 10; schimbat();', 'e2e',
  'numărul nu se reface la o grosime nouă')
o('A06', AT, '$("#at-f-locasuri").onclick = ev => { const b = (ev.target as Element).closest<HTMLElement>("[data-v]"); if (!b) return; p.locasuri = b.dataset.v!;',
  '$("#at-f-locasuri").onclick = ev => { const b = (ev.target as Element).closest<HTMLElement>("[data-v]"); if (!b) return; p.stifturi = b.dataset.v!;', 'e2e',
  'alegerea „Dedesubt” schimbă știfturile')
o('A07', AT, 'p.grosime < l.grosimeMinima - 1e-9 ? tr`Forma e prea subțire pentru locașuri: cere cel puțin ${fmt(l.grosimeMinima)} mm.`', 'false ? ""', 'e2e',
  'editorul nu spune că forma e prea subțire')
o('A08', AT, '            const k = l.locasuri.length;\n            $("#at-f-locasuri-info").textContent = p.grosime < l.grosimeMinima - 1e-9 ? tr`Forma e prea subțire pentru locașuri',
  '            const k = l.stifturi.length;\n            $("#at-f-locasuri-info").textContent = p.grosime < l.grosimeMinima - 1e-9 ? tr`Forma e prea subțire pentru locașuri', 'e2e', 'numărul locașurilor e al știfturilor')
o('T01', EN, '"Cu locașuri": "With sockets",', '"Cu locașuri": "",', 'en', 'fără traducere')

SETURI = {
    'forma': ['test/unit/trenulet.locasuriForma.test.ts', 'test/unit/trenulet.prinderi.test.ts', 'test/unit/trenulet.stifturiForma.test.ts'],
    'en': ['test/unit/trenulet.engleza.test.ts'],
}
E2E = ['test/e2e/trenulet.locasuri.spec.ts', 'test/e2e/trenulet.file.spec.ts']
# pagina se face din surse în spec: build-ul aplicației nu o schimbă (docs/otravuri.md)
E2E_BUILD = False
for x in O:
    assert x['vechi'] != x['nou'], x['id']
