# Lista de otrăvuri a feliei 21.A↑a (ADR 0392 §1–§2): judecata coliziunii cu mandrina și cu motorul (`src/sim/coliziune.ts`) și
# oracolul ei independent (`test/oracles/coliziune.ts`), alese de autor. Prinse de `coliziune.test.ts` și
# `coliziune.oracol.test.ts` (setul „u”). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/sim/coliziune.ts'
R = 'test/oracles/coliziune.ts'

o('A00', C, 'const BUCATA_CELULE = 4;', 'const BUCATA_CELULE = 4;\nconst NEFOLOSIT_A = 1;', 'u', 'martorul (trebuie să scape)')
o('A01', C, '    const rc = (a.coada ?? diametru) / 2;', '    const rc = diametru / 2;', 'u', 'diametrul cozii ignorat (coada cât freza)')
o('A02', C, '    const r = md.diametru / 2;', '    const r = md.diametru;', 'u', 'mandrina cilindru cu raza cât diametrul')
o('A03', C, '    out.push({ parte: \'mandrina\', jos: L, sus: L + H, raza: (h) => r0 + (r1 - r0) * ((h - L) / H), rMax: Math.max(r0, r1) });',
  '    out.push({ parte: \'mandrina\', jos: L, sus: L + H, raza: (h) => r1 + (r0 - r1) * ((h - L) / H), rMax: Math.max(r0, r1) });', 'u',
  'conul întors: lat jos în loc de sus')
o('A04', C, "  out.push({ parte: 'motorul', jos: L + H, sus: Infinity, raza: () => rm, rMax: rm });",
  "  out.push({ parte: 'motorul', jos: L, sus: Infinity, raza: () => rm, rMax: rm });", 'u', 'motorul pornește de la fața piuliței, nu de deasupra ei')
o('A05', C, "    out.push({ parte: 'coada', jos: a.tais, sus: L, raza: () => rc, rMax: rc });",
  "    out.push({ parte: 'coada', jos: L, sus: L, raza: () => rc, rMax: rc });", 'u', 'coada începe la lungimea liberă, nu la tăiș')
o('A06', C, '  const parti = P.filter((q) => zMin < -(q.jos - m));', '  const parti = P.filter((q) => zMin < -q.jos);', 'u',
  'marja uitată în filtrul bucății: o parte se judecă abia sub fața ei, nu cu marja')
o('A07', C, '            const lipsa = v - (z + q.jos - m);', '            const lipsa = v - (z + q.jos);', 'u', 'cât lipsește, fără marjă')
o('A08', C, '            const t = zlo <= zhi ? lo : hi, z = Math.min(zlo, zhi);', '            const t = zlo <= zhi ? lo : hi, z = Math.max(zlo, zhi);', 'u',
  'Z-ul cel mai sus al vârfului pe porțiune, nu cel mai jos')
o('A09', C, '    taieLinie(F, T, ax, ay, az, bx, by, bz);\n', '', 'u', 'lemnul nu se taie niciodată (mutările liniare)')
o('A10', C, '      const n = judecat ? Math.max(1, Math.ceil(Math.max(Math.sqrt((nx - x) * (nx - x) + (ny - y) * (ny - y)), Math.abs(nz - z)) / pas)) : 1;',
  '      const n = 1;', 'u', 'mutarea întreagă ca o singură bucată (prima atingere sare la capătul de jos)')
o('A11', C, "      if (mi.tip === 'schimba-scula') { u = unealta(mi.scula); continue; }",
  "      if (mi.tip === 'schimba-scula') { continue; }", 'u', 'filtrul nu vede schimbarea sculei: a doua freză nu se judecă')
o('A12', C, "      continue;\n    }\n    if (mi.tip === 'schimba-scula') { u = unealta(mi.scula); continue; }",
  "      continue;\n    }\n    if (mi.tip === 'schimba-scula') { continue; }", 'u', 'simularea taie mai departe cu prima freză după schimbare')
o('A13', C, '      if (mi.operatie !== undefined) operatie = mi.operatie;\n', '', 'u', 'atingerea fără operație')
o('A14', C, 'fereastraPeFoaie(c.foaie, bx0, by0, bx1, by1, rExt + m + 2);', 'fereastraPeFoaie(c.foaie, bx0, by0, bx1, by1, 2);', 'u', 'fereastra fără raza ansamblului: lemnul din jur nu e în câmp')
o('A15', C, '  const prag = (q: Parte): number => atingeri.get(chei!.dupa.get(q)!)?.maxima.lipsa ?? 0;',
  '  const prag = (q: Parte): number => (atingeri.has(chei!.dupa.get(q)!) ? Infinity : 0);', 'u',
  'după prima atingere a unei chei, nicio dală nu mai e citită (maxima rămâne prima)')
o('A16', C, '            const r = Math.max(q.raza(q.jos), q.raza(hTop)) + m + pad;', '            const r = q.raza(hTop) + m + pad;', 'u',
  'raza conului doar la înălțimea lemnului (conul lat jos scapă)')
o('A17', C, '    const parti = a ? partiAnsamblu(a, s.diametru, masina) : null;', '    const parti = partiAnsamblu(a ?? { lungime: 25 }, s.diametru, masina);', 'u',
  'și frezele fără lungime liberă se judecă (cu una inventată)')
o('A18', C, '  if (!(bx1 >= bx0)) return { judecata: true, atingeri: [], celula: null };',
  '  if (!(bx1 >= bx0)) return { judecata: true, atingeri: [], celula: 0 };', 'u', 'filtrul nu spune că n-a simulat nimic')
o('R01', R, '            const lipsa = v - (pz + p.jos - m), cheie = `${k}/${p.parte}`;',
  '            const lipsa = v - (pz + p.jos), cheie = `${k}/${p.parte}`;', 'u', 'oracolul: cât lipsește, fără marjă')
o('R02', R, '        if (pz < prag) judeca(px, py, pz);', '        if (pz < prag - 1) judeca(px, py, pz);', 'u', 'oracolul: filtrul cu un milimetru prea jos')
o('R03', R, '          if (zt < z[idx]!) z[idx] = zt;', '          if (zt < z[idx]! && false) z[idx] = zt;', 'u', 'oracolul nu taie lemnul')
o('R04', R, '            const r = Math.max(p.raza(p.jos), p.raza(hTop)) + m + pad;', '            const r = p.raza(hTop) + m + pad;', 'u',
  'oracolul: raza conului doar la înălțimea lemnului')

SETURI = {
    'u': ['test/unit/coliziune.test.ts', 'test/unit/coliziune.oracol.test.ts'],
}
