# Lista de otrăvuri a feliei 16.B↑d-4 (rândul teșirii în fereastra exportului; ADR 0306 §3), aleasă de autor: rândul
# (`operatieCuRand`), peretele scris (marginile unghiului și ale razei, câmpurile greșite, inversa), ce scrie Exportă (cheile la
# locul lor, peretele, pasul lateral, fundul plat, câmpurile altor feluri, trecerea pe alt fel), desenul peretelui (V-ul, sfertul de
# cerc, linia frântă), grupurile fișei și, în e2e, fișa, refuzul și programul pe oracol.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit (setul `e2e` cere `.tmp/pw.config.ts`).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FF = 'src/model/formaFrezei.ts'
ER = 'src/ui/exportRand.ts'
VO = 'src/app/valoriOperatii.ts'
DC = 'src/ui/exportDeseneCalcul.ts'
EG = 'src/ui/exportGrupuri.ts'
DE = 'src/ui/DialogExport.tsx'
FO = 'src/ui/FisaOperatie.tsx'

# ── Rândul ───────────────────────────────────────────────────────────────────────────────────────────────────────────
o('R01', FF, "    return formaPeRand(o.scula.forma) && (o.rest ?? []).length === 0\n", "    return (o.rest ?? []).length === 0\n", 'u',
  'teșirea cu orice formă, și cu una pe care rândul n-o poartă')
o('R02', FF, "      && (o.fundPlat === undefined || (o.fundPlat.scula.forma === undefined && (o.fundPlat.rest ?? []).length === 0));",
  "      && (o.fundPlat === undefined || o.fundPlat.scula.forma === undefined);", 'u', 'rând și cu frezele de rest pe fund (Exportă le-ar scoate)')
o('R03', FF, "  if (o.tip === 'tesire') {\n    return formaPeRand", "  if (o.tip === 'tesire-nu') {\n    return formaPeRand", 'u',
  'teșirea judecată ca un profil (bila, profilul fără rând)')
# ── Peretele scris ───────────────────────────────────────────────────────────────────────────────────────────────────
o('P01', ER, "    return u !== null && u > 0 && u < 180 ? { fel: 'v', unghi: u } : null;", "    return u !== null && u > 0 && u <= 180 ? { fel: 'v', unghi: u } : null;", 'u',
  'unghiul de 180° citit')
o('P02', ER, "    return u !== null && u > 0 && u < 180 ? { fel: 'v', unghi: u } : null;", "    return u !== null && u >= 0 && u < 180 ? { fel: 'v', unghi: u } : null;", 'u',
  'unghiul de 0° citit')
o('P03', ER, "  return r !== null && r > 0 && r <= MARGINI_OPERATIE.adancime ? { fel: 'rotund', raza: r, spre: fel } : null;",
  "  return r !== null && r >= 0 && r <= MARGINI_OPERATIE.adancime ? { fel: 'rotund', raza: r, spre: fel } : null;", 'u', 'raza 0 citită')
o('P04', ER, "  return r !== null && r > 0 && r <= MARGINI_OPERATIE.adancime ? { fel: 'rotund', raza: r, spre: fel } : null;",
  "  return r !== null && r > 0 && r <= MARGINI_OPERATIE.adancime ? { fel: 'rotund', raza: r, spre: 'convex' } : null;", 'u', 'scobit scris ca rotunjit')
o('P05', ER, "  if (fel === 'puncte') return p.puncteTesire && p.puncteTesire.length >= 2 ? { fel: 'puncte', puncte: p.puncteTesire } : null;",
  "  if (fel === 'puncte') return { fel: 'puncte', puncte: p.puncteTesire ?? [] };", 'u', 'linia frântă fără puncte citită')
o('P06', ER, "  return [fel === 'v' ? 'unghi-perete' : 'raza-perete'];", "  return ['unghi-perete'];", 'u', 'raza greșită spusă la unghi')
o('P07', ER, "  if (fel === 'puncte' || sectiuneDinRand(p) !== null) return [];", "  if (sectiuneDinRand(p) !== null) return [];", 'u',
  'linia frântă spusă greșită pe un câmp')
o('P08', ER, "  if (s.fel === 'rotund') return { perete: s.spre, razaPerete: text(s.raza) };", "  if (s.fel === 'rotund') return { perete: 'convex', razaPerete: text(s.raza) };", 'u',
  'peretele scobit din document citit ca rotunjit')
# ── Ce scrie Exportă ─────────────────────────────────────────────────────────────────────────────────────────────────
o('S01', VO, "  if (tip === 'tesire') return tesireScrisa(o, v, scula);\n", "", 'u', 'teșirea scrisă ca profil')
o('S02', VO, "  const tesire = { ...(o.tesire ?? {}), sectiune: structuredClone(sectiune) } as NonNullable<Operatie['tesire']>;",
  "  const tesire = { sectiune: structuredClone(sectiune) } as NonNullable<Operatie['tesire']>;", 'u', 'un câmp necunoscut din `tesire` pierdut')
o('S03', VO, "  const sectiune = v?.tesire?.sectiune ?? o.tesire?.sectiune ?? { fel: 'v' as const, unghi: 90 };",
  "  const sectiune = o.tesire?.sectiune ?? v?.tesire?.sectiune ?? { fel: 'v' as const, unghi: 90 };", 'u', 'peretele rândului ignorat')
o('S04', VO, "  const pasLateral = v?.pasLateral ?? o.pasLateral ?? Math.round(scula.diametru) / 10;",
  "  const pasLateral = o.pasLateral ?? v?.pasLateral ?? Math.round(scula.diametru) / 10;", 'u', 'pasul lateral al rândului ignorat')
o('S05', VO, "  if (fundPlat) r['fundPlat'] = fundPlat;\n  else delete r['fundPlat'];", "  if (fundPlat) r['fundPlat'] = fundPlat;", 'u',
  'fundul plat rămâne cu bifa scoasă')
o('S06', VO, "  for (const k of STRAINE_TESIRII) delete r[k];\n", "", 'u', 'câmpurile altor feluri rămân pe teșire')
o('S07', VO, "    ...o, ...(v ?? {}), scula: sculaScrisa(o.scula, scula), tip: 'tesire', latura: 'interior', urechi: null, rampa: null, intrari: null,",
  "    ...(v ?? {}), ...o, scula: sculaScrisa(o.scula, scula), tip: 'tesire', latura: 'interior', urechi: null, rampa: null, intrari: null,", 'u',
  'valorile rândului peste document ignorate (ordinea întoarsă)')
# 3.Bs (23.12): mutată pe codul de azi (0a514bd1a: `textura: _tx` scoasă și ea). Cheia `tesire` nu mai e scoasă din
# destructurare (rămâne în `rest`), iar `_tes` rămâne declarat (scurt, din cheia lipsă), ca `void _tes` de mai jos să nu arunce.
o('S08', VO, "incrustatieDreapta: _incDreapta, tesire: _tes, textura: _tx, ...rest", "incrustatieDreapta: _incDreapta, _tes, textura: _tx, ...rest", 'u',
  '`tesire` rămâne pe un V-carve sau pe un buzunar')
o('S09', VO, "  const fundPlat = v === undefined ? o.fundPlat : v.fundPlat ? fundScris(o.fundPlat, v.fundPlat) : undefined;\n  const pasLateral = v?.pasLateral",
  "  const fundPlat = o.fundPlat;\n  const pasLateral = v?.pasLateral", 'u', 'fundul plat al rândului nescris')
# ── Desenul peretelui ────────────────────────────────────────────────────────────────────────────────────────────────
o('D01', DC, "    const w = D * Math.tan((s.unghi * Math.PI) / 360);\n    return { puncte: [[0, 0], [w, D]], latime: w };",
  "    const w = D * Math.tan((s.unghi * Math.PI) / 180);\n    return { puncte: [[0, 0], [w, D]], latime: w };", 'u', 'V-ul desenat cu unghiul întreg')
o('D02', DC, "    const S = (d: number): number => (s.spre === 'convex' ? r - Math.sqrt(Math.max(0, r * r - d * d)) : Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))));",
  "    const S = (d: number): number => (s.spre !== 'convex' ? r - Math.sqrt(Math.max(0, r * r - d * d)) : Math.sqrt(Math.max(0, r * r - (r - d) * (r - d))));", 'u',
  'rotunjit și scobit desenate invers')
o('D03', DC, "    if (D > r) puncte.push([r, D]);", "", 'u', 'peretele vertical de după sfertul de cerc lipsă')
o('D04', DC, "      const w = zb > za ? da + ((db - da) * (D - za)) / (zb - za) : da;", "      const w = db;", 'u', 'linia frântă tăiată la capătul bucății, nu la D')
o('D05', DC, "    if (!pozitiv(s.unghi) || s.unghi >= 180) return null;", "    if (!pozitiv(s.unghi)) return null;", 'u', 'V-ul de 180° desenat')
# ── Grupurile ────────────────────────────────────────────────────────────────────────────────────────────────────────
# 3.Bs (23.12): G01 și G02 mutate pe codul de azi (18f156df6: grupul „Perna” intră înaintea peretelui)
o('G01', EG, "  if (f.tip === 'tesire') return [...comune, 'perna', 'perete', 'fund'];", "  if (f.tip === 'tesire') return [...comune, 'perna', 'fund'];", 'u', 'fără grupul peretelui')
o('G02', EG, "  if (f.tip === 'tesire') return [...comune, 'perna', 'perete', 'fund'];", "", 'u', 'teșirea cu grupurile buzunarului')
# ── Fereastra (e2e) ──────────────────────────────────────────────────────────────────────────────────────────────────
# 3.Bs (23.12): mutată pe codul de azi (0a514bd1a: textura deschisă după teșire, pe același rând)
o('E01', DE, "        : inchise && o.valori.tip === 'tesire' ? 'tesire' : inchise && o.valori.tip === 'textura' ? 'textura'",
  "        : inchise && o.valori.tip === 'tesire-nu' ? 'tesire' : inchise && o.valori.tip === 'textura' ? 'textura'", 'e2e',
  'teșirea din document deschisă ca profil')
o('E02', DE, "  const peretiiBuni = randuri.every((b) => b.perete);", "  const peretiiBuni = true;", 'e2e', 'un perete greșit nu oprește Exportă')
o('E03', DE, "    perete: p !== undefined && (p.tip !== 'tesire' || (campuriPereteGresite(p).length === 0", "    perete: p !== undefined && (p.tip !== 'tesire' || (true", 'e2e',
  'raza 0 nespusă greșită')
# 3.Bs (23.12): mutată pe codul de azi (18f156df6: perna citită pe același rând)
o('E04', DE, "      const sectiune = sectiuneDinRand(p), pasLateral = citesteNumar(p.pasLateral), perna = pernaDinRand(p);",
  "      const sectiune = { fel: 'v' as const, unghi: 90 }, pasLateral = citesteNumar(p.pasLateral), perna = pernaDinRand(p);", 'e2e', 'peretele din fișă nescris la Exportă')
o('E05', FO, "                : v === 'tesire' ? (p.tip === 'tesire' ? {} : { ...fara, tip: 'tesire', pasLateral: text(Math.round(citesteNumar(p.diametruScula) ?? 6) / 10) })",
  "                : v === 'tesire' ? (p.tip === 'tesire' ? {} : { ...fara, tip: 'tesire' })", 'e2e', 'pasul lateral al buzunarului (40 %) pe teșirea nouă')
o('E06', FO, "        {(p.perete === 'convex' || p.perete === 'concav') && (", "        {p.perete === 'concav' && (", 'e2e', 'raza lipsă la rotunjit')
o('E07', FO, "            ...(p.perete === 'puncte' ? [{ v: 'puncte' as const,", "            ...(true ? [{ v: 'puncte' as const,", 'e2e', 'linia frântă oferită')

SETURI = {
    'u': ['test/unit/export.tesire.test.ts', 'test/unit/export.desene.test.ts', 'test/unit/export.grupuri.test.ts'],
}
E2E = ['test/e2e/export.tesire.spec.ts']
