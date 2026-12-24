# Lista de otrăvuri a feliei 17.D↑f (profilurile programelor de laser; ADR 0391 §1–§6), 06.12.2026, alese de autor: profilurile
# gata (formatul, grosimea, fișierele, gravarea, hairline-ul), problemele Personalizatului (culoarea, culorile egale, numele,
# numele egale fără majuscule, grosimea, umplerea în DXF), textul ținut (`v: 1`, formatul), arhiva pe strat (numele, doar
# straturile cu forme, fiecare doar cu stratul lui), scriitorii (SVG: par-impar, numele și grosimea stilului, sub-căile legate;
# PDF: `f*`, grosimea, numele straturilor; DXF: numele și culoarea stilului), fereastra (Exportă oprit de o problemă, DXF fără
# umplere, alegerea ținută, rezumatul). Prinse de `laser.profiluri.test.ts` (setul „u”) și de probele din browser (setul
# „e2e”). Plus un martor. Încă șapte, pe oracolul Python (`export2d_laser.py`, `verifica_profiluri` și `verifica_suprapuse`), date
# de mână: șase prinse, a șaptea o prinde proba unitară (docs/otravuri.md). Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PL = 'src/io/profilLaser.ts'
LA = 'src/io/laser.ts'
SV = 'src/io/svgExport.ts'
PD = 'src/io/pdfExport.ts'
DX = 'src/io/dxfExport.ts'
FL = 'src/app/FisaLaser.tsx'
PT = 'src/app/profilLaserTinut.ts'

o('F00', PL, 'export const GROSIME_MAX = 1;', 'export const GROSIME_MAX = 1;\nconst NEFOLOSIT_F = 1;', 'u', 'martorul (trebuie să scape)')
# Profilurile gata (§2).
o('F01', PL, "  profil('lightburn', 'svg', 0.1, 'unul', 'linie'),", "  profil('lightburn', 'svg', 0.2, 'unul', 'linie'),", 'u',
  'LightBurn cu linia de 0,2 mm (nu mai e fișierul de azi)')
o('F02', PL, "  profil('lasergrbl', 'svg', 0.1, 'pe-strat', 'linie'),", "  profil('lasergrbl', 'svg', 0.1, 'unul', 'linie'),", 'u',
  'LaserGRBL într-un singur fișier')
o('F03', PL, "  profil('glowforge', 'svg', 0.1, 'unul', 'umpluta'),", "  profil('glowforge', 'svg', 0.1, 'unul', 'linie'),", 'u',
  'Glowforge cu gravarea ca linie')
o('F04', PL, "  profil('imprimanta', 'pdf', HAIRLINE, 'unul', 'umpluta'),", "  profil('imprimanta', 'pdf', 0.1, 'unul', 'umpluta'),", 'u',
  'driverele de imprimare fără hairline')
o('F05', PL, 'export const HAIRLINE = 0.0254;', 'export const HAIRLINE = 0.025;', 'u', 'hairline-ul rotunjit (0,025 în loc de 0,001″)')
# Problemele Personalizatului (§3).
o('F06', PL, "    else if (culori.has(c.toLowerCase())) rez.push({ camp: `culoare-${s}`, motiv: 'culori-egale' });\n", '', 'u',
  'două straturi cu aceeași culoare trec')
o('F07', PL, 'const RE_NUME = /^[A-Za-z0-9_-]{1,31}$/;', 'const RE_NUME = /^[A-Za-z0-9_-]{1,32}$/;', 'u', 'un nume de 32 de caractere trece')
o('F08', PL, "    else if (nume.has(n.toLowerCase())) rez.push({ camp: `nume-${s}`, motiv: 'nume-egale' });",
  "    else if (nume.has(n)) rez.push({ camp: `nume-${s}`, motiv: 'nume-egale' });", 'u', 'numele egale judecate cu majuscule')
o('F09', PL, 'export const GROSIME_MIN = 0.001;', 'export const GROSIME_MIN = 0.01;', 'u', 'grosimea minimă 0,01 (refuză 0,001)')
o('F10', PL, "  if (p.format === 'dxf' && p.gravare === 'umpluta') rez.push({ camp: 'gravare', motiv: 'umplere-dxf' });\n", '', 'u',
  'gravarea umplută în DXF trece')
# Personalizatul ținut ca text.
o('F11', PL, '  if (x.v !== 1) return null;\n', '', 'u', 'un text de altă versiune e citit ca profil')
o('F12', PL, "  if (x.format !== 'svg' && x.format !== 'dxf' && x.format !== 'pdf') return null;",
  "  if (x.format !== 'svg' && x.format !== 'dxf' && x.format !== 'pdf' && x.format !== 'ai') return null;", 'u',
  'un format necunoscut e citit ca profil')
# Arhiva pe strat (§6).
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e, 22ce3d0cb: arhiva vine din `straturiScrise`, cu `numeStrat` și `doar`; numele pe un singur rând)
o('F13', LA, "nume: `${k + 1}-${numeStrat(x)}.${p.format}`", "nume: `${k}-${numeStrat(x)}.${p.format}`", 'u',
  'fișierele arhivei numerotate de la 0')
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e, 22ce3d0cb: arhiva vine din `straturiScrise`, cu `numeStrat` și `doar`; straturile fără forme, adăugate la capăt, goale)
o('F14', LA, '  const fisiere = scrise.map((x, k) => ({',
  '  const fisiere = [...scrise, ...STRATURI_LASER.filter((s) => !scrise.some((x) => x.strat === s)).map((s) => ({ strat: s, entitati: [] }))].map((x, k) => ({',
  'u', 'un fișier și pentru stratul fără forme')
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e, 22ce3d0cb: arhiva vine din `straturiScrise`, cu `numeStrat` și `doar`; fișierul stratului vine din `doar(x)`)
o('F15', LA, 'text: scrie(doar(x)) }));', 'text: scrie(v) }));', 'u',
  'fiecare fișier al arhivei cu toate straturile')
# Scriitorii (§4, §5).
o('F16', SV, 'fill-rule="evenodd" stroke="none"/>', 'fill-rule="nonzero" stroke="none"/>', 'u',
  'gravarea umplută cu regula nonzero (insula se umple)')
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e: numele și culoarea pe rânduri separate, cu felia pe Z întâi)
o('F17', SV, "    const nume = fz?.nume ?? cote?.nume ?? (stil ? stil.nume[sl] : s);",
  "    const nume = fz?.nume ?? cote?.nume ?? s;", 'u', 'numele stratului din profil ignorat în SVG')
o('F18', SV, 'stroke-width="${nr(cote?.grosime ?? stil?.grosime ?? grosime)}">', 'stroke-width="${nr(cote?.grosime ?? grosime)}">', 'u',
  'grosimea profilului ignorată în SVG')
o('F19', SV, '    if (c === null || !ultim || ultim.element !== e.element || ultimCapete === null || !acelasiPunct(ultimCapete[1], c[0])) gata();',
  '    if (c === null || !ultim || ultimCapete === null || !acelasiPunct(ultimCapete[1], c[0])) gata();', 'u',
  'bucățile a două elemente diferite, lipite în aceeași sub-cale')
o('F20', SV, '!acelasiPunct(ultimCapete[1], c[0])) gata();', '!acelasiPunct(ultimCapete[0], c[0])) gata();', 'u',
  'bucățile legate după începutul celei dinainte, nu după capătul ei')
o('F26', SV, '    (a === null || (b !== null && acelasiPunct(b[1], a[0])) ? inchise : deschise).push(g);', '    inchise.push(g);', 'u',
  'o cale deschisă pe gravare, umplută')
o('F21', PD, "...inchise.map((g) => cale(subcalePdf(g, true))), 'f*');", "...inchise.map((g) => cale(subcalePdf(g, true))), 'f');", 'u',
  'umplerea PDF nonzero (f în loc de f*)')
o('F22', PD, "      continut.push('q', `${nr(stil.grosime)} w`);", "      continut.push('q', '0.1 w');", 'u',
  'grosimea profilului ignorată în PDF (fără hairline)')
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e: numele grupului opțional vine din `numeStrat`, cu felia pe Z întâi)
o('F23', PD, "    : s === 'COTE' ? v.stratCote?.nume ?? s : laser(s) && v.stilLaser ? v.stilLaser.nume[s] : s);",
  "    : s === 'COTE' ? v.stratCote?.nume ?? s : s);", 'u',
  'numele straturilor PDF din profil ignorate')
o('F24', DX, "laser(s) && v.stilLaser ? v.stilLaser.nume[s] : s);", 's);', 'u', 'numele stratului din profil ignorat în DXF')
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e: culoarea feliei pe Z întâi, deci încă o paranteză)
o('F25', DX, ": v.stilLaser?.culori[s] ?? CULORI_SVG[s]));", ': CULORI_SVG[s]));', 'u', 'culoarea din profil ignorată în DXF')
# Fereastra.
# 3.Bs (23.12): mutată pe codul de azi (915079f99: Exportă se oprește și cât feliile pe Z nu sunt gata, `feliiOpresc`)
# Practic echivalentă: butonul Exportă are aceeași condiție în `disabled` (FisaLaser.tsx), iar `exporta` se cheamă doar din
# clicul lui, deci cu probleme handlerul nu se atinge. A scăpat la rularea 3.Bs (24.12), cum se aștepta.
o('E01', FL, '    if (!m || probleme.length > 0 || feliiOpresc) return;', '    if (!m || feliiOpresc) return;', 'e2e',
  'un profil cu probleme se exportă (dacă butonul n-ar fi oprit)')
# 3.Bs (23.12): mutată pe codul de azi (915079f99: butonul se oprește și cât feliile pe Z nu sunt gata, `feliiOpresc`)
o('E02', FL, 'data-laser="exporta" disabled={m === null || probleme.length > 0 || feliiOpresc}', 'data-laser="exporta" disabled={m === null || feliiOpresc}', 'e2e',
  'Exportă nu se oprește la o problemă')
o('E03', FL, " regleaza({ format: f, ...(f === 'dxf' ? { gravare: 'linie' } : {}) }); }}>", ' regleaza({ format: f }); }}>', 'e2e',
  'DXF-ul păstrează gravarea umplută')
o('E04', FL, '    tineAlegereLaser(id, id === \'personalizat\' ? personalizat : undefined);\n', '', 'e2e',
  'programul ales nu se ține')
o('E05', FL, "    tineAlegereLaser('personalizat', nou);\n", '', 'e2e', 'schimbările Personalizatului nu se țin')
o('E06', FL, "            fisiere: t(`export.laser.fisiere.${profil.fisiere}`),", "            fisiere: t('export.laser.fisiere.unul'),", 'e2e',
  'rezumatul spune mereu „un fișier”')
o('E07', PT, '    const personalizat = t === null ? null : personalizatDin(t);', '    const personalizat = null;', 'e2e',
  'Personalizatul nu se citește înapoi după reîncărcare')
o('E08', FL, "    const personalizat = id === 'personalizat' && !alegere.personalizat ? { ...profil, id } : alegere.personalizat ?? undefined;",
  "    const personalizat = id === 'personalizat' && !alegere.personalizat ? { ...PROFILURI_LASER[0]!, id } : alegere.personalizat ?? undefined;", 'e2e',
  'Personalizatul pornește de la LightBurn, nu de la programul ales')
o('E09', 'src/app/stil.css', '.dx-laser-personalizat select {\n  min-width: 0;\n}', '.dx-laser-personalizat select {\n}', 'e2e',
  'lista programelor lățește cartonașul: pe telefon, cu fontul lat, iese din ecran (completul din CI)')

# Recenzia 47633004840: gravarea umplută pe operație (nu pe tot stratul), Personalizatul cu grosimea golită.
o('F27', 'src/io/laser.ts', "    if (o) grupeUmplere[e.idLume] = `${e.instanta}/${o.id}`;", "    if (o) grupeUmplere[e.idLume] = `${e.instanta}`;", 'u',
  'toate operațiile instanței într-o singură umplere (două operații suprapuse se anulează)')
o('F28', 'src/io/vectori.ts', '    const k = v.grupeUmplere?.[e.element] ?? e.element;', '    const k = e.element;', 'u',
  'câte o umplere pe element: insula buzunarului se gravează')
# 3.Bs (23.12): mutată pe codul de azi (6803dc58e: entitățile stratului vin din `straturiScrise`, ca `din`)
o('F29', PD, "        for (const grupa of peGrupeUmplere(v, din)) {",
  "        for (const grupa of [din]) {", 'u', 'PDF-ul umple tot stratul într-o singură umplere')
o('F30', PL, "  if (!culori || !nume || (typeof x.grosime !== 'number' && x.grosime !== null)) return null;",
  "  if (!culori || !nume || typeof x.grosime !== 'number') return null;", 'u', 'grosimea golită pierde tot Personalizatul')
o('E10', FL, "  const grosime = !Number.isFinite(profil.grosime) ? '—' : limba()", "  const grosime = limba()", 'e2e',
  'rezumatul spune „linia de NaN mm” cu grosimea golită')

SETURI = {
    'u': ['test/unit/laser.profiluri.test.ts', 'test/unit/laser.test.ts'],
}
E2E = ['test/e2e/export.laser.spec.ts']
