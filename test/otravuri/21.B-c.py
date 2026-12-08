# Lista de otrăvuri a feliei 21.B↑c (ADR 0393 §4): „Unde nu ajunge freza” în vederea 3D: masca (prioritatea, pragurile pe foaie,
# blocurile texturii, grila de lucru), numerele, frezele finisărilor, benzile prin workere și memoria (setul „u”), apoi
# shaderul, textura măștii, comutatorul și numerele de pe bandă (setul „e2e”, pe aplicația construită). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/inaccesibileCalcul.ts'
M = 'src/app/inaccesibileModel.ts'
V = 'src/app/Vedere3D.tsx'
T = 'src/app/inaccesibilTinut.ts'

o('V00', C, '/** Codurile măștii (valorile texturii, citite de shader). */', 'const NEFOLOSIT_V = 1;\n/** Codurile măștii (valorile texturii, citite de shader). */', 'u',
  'martorul (trebuie să scape)')
o('V01', C, '(vechi === MASCA.nimic || rang(cod) < rang(vechi))', '(vechi === MASCA.nimic || rang(cod) > rang(vechi))', 'u',
  'în blocul texturii câștigă ultimul în ordine, nu ascunsul')
o('V02', C, '  const pragA = PRAG_ASCUNS / s, pragR = PRAG_NEAJUNS / s;\n  for (let j = 0; j < ny; j++) {\n    const rand',
  '  const pragA = PRAG_ASCUNS * s, pragR = PRAG_NEAJUNS / s;\n  for (let j = 0; j < ny; j++) {\n    const rand', 'u',
  'pragul ascunsului înmulțit cu scara (pe foaie ar fi alt prag)')
o('V03', C, '  const a = Math.floor(i / rest.q), b = Math.floor(j / rest.q);', '  const a = i, b = j;', 'u',
  'restul citit pe celula câmpului, nu pe grila de lucru')
o('V04', C, '      const cod = a > pragA ? MASCA.ascuns : restCelula(rest, i, j) > pragR ? MASCA.ingust : a === NEJUDECAT ? MASCA.nejudecat : MASCA.nimic;',
  '      const cod = a > pragA ? MASCA.ascuns : restCelula(rest, i, j) > pragR ? MASCA.ingust : MASCA.nimic;', 'u', 'nejudecatul nu se colorează')
o('V05', C, '      const t = rand + Math.floor(i / k), a = aer ? aer[j * nx + i]! : NaN;', '      const t = rand + i, a = aer ? aer[j * nx + i]! : NaN;', 'u',
  'texelul măștii fără factorul texturii')
o('V06', C, '  return { ariaAscunsa: na * arie, volumAscuns: vol * arie * s, ariaIngusta: ni * arie, ariaNejudecata: nn * arie };',
  '  return { ariaAscunsa: na * arie, volumAscuns: vol * arie, ariaIngusta: ni * arie, ariaNejudecata: nn * arie };', 'u',
  'volumul fără înălțimea scalată')
o('V07', C, "      : fr.fel === 'v' ? { ...fr, raza: fr.raza / pe, varf: fr.varf / pe } : { ...fr, raza: fr.raza / pe });",
  "      : fr.fel === 'v' ? { ...fr, raza: fr.raza / pe, varf: fr.varf / pe } : fr);", 'u', 'raza bilei nescalată (în mm ai foii, nu ai modelului)')
o('V08', C, "    if (vazut.has(cheie)) continue;\n", '', 'u', 'aceeași freză de două ori')
o('V09', C, "fr.fel === 'toroidala' ? { ...fr, raza: fr.raza / pe, colt: fr.colt / pe }",
  "fr.fel === 'toroidala' ? { ...fr, raza: fr.raza / pe, colt: fr.colt }", 'u', 'raza colțului toroidalei nescalată')
o('M01', M, '    v.set(r.v, nx * j0);', '    v.set(r.v, nx * (j0 > 0 ? j0 - 1 : 0));', 'u', 'banda ascunsului pusă cu un rând mai sus')
o('M02', M, '    v.set(r, lucru.nx * j0);', '    v.set(r, lucru.nx * (j0 > 0 ? j0 - 1 : 0));', 'u', 'banda restului pusă cu un rând mai sus')
o('M03', M, '  for (let j0 = 0; j0 < ny; j0 += banda) benzi.push([j0, Math.min(ny, j0 + banda)]);',
  '  for (let j0 = 0; j0 < ny; j0 += banda) benzi.push([j0, Math.min(ny - 1, j0 + banda)]);', 'u', 'ultimul rând lipsă')
o('M04', M, '  const R = Math.max(...freze.map((f) => f.raza)), q = factorLucru(camp.nx, camp.ny, c, R), lucru',
  '  const R = Math.min(...freze.map((f) => f.raza)), q = factorLucru(camp.nx, camp.ny, c, R), lucru', 'u',
  'grila de lucru după cea mai mică freză (mai fină: o vale mai îngustă decât freza mare s-ar judeca altfel)')
o('M05', M, '  if (tinut && tinut.v.length === nx * ny) return { nx, ny, v: tinut.v };', '', 'u', 'memoria ascunsului nefolosită')
# Echivalente, scoase: fără verificarea anulării de după citirea rețelei (în `ascunseModel`), ori fără oprirea benzilor la un
# semnal anulat dinainte (în `peBenzi`): bazinele refuză singure o cerere cu semnalul anulat, iar `peBenzi` respinge la capăt.

o('E01', V, '    else if (cod > 0.5) baza = u_cascuns;\n', '', 'e2e', 'shaderul nu colorează ascunsul')
o('E02', V, '        gl.uniform1i(u.inacc, mx ? 1 : 0);', '        gl.uniform1i(u.inacc, 0);', 'e2e', 'masca nu se pornește la desen')
o('E03', V, '    else if (cod > 1.5) baza = u_peste;\n', '', 'e2e', 'shaderul nu colorează prea îngustul')
o('E04', V, '  v_t = (xy - u_cutie.xy) / u_pas;', '  v_t = (xy - u_cutie.xy) / u_pas * 0.5;', 'e2e', 'masca citită cu alt pas decât textura modelului')
o('E05', V, "    const x = acum.current.inaccesibil && r.fel === 'model' ? masti.current.get(r.slot) : undefined;",
  "    const x = r.fel === 'model' ? masti.current.get(r.slot) : undefined;", 'e2e', 'masca rămâne desenată cu comutatorul oprit')
o('E06', V, '          pas: rest ? rest.q * r.forma.celula * r.s : null,', '          pas: rest ? r.forma.celula * r.s : null,', 'e2e',
  'pasul spus fără factorul grilei de lucru')
# E07 (din 21.B↑c-2 suma e pură, în `insumeazaInaccesibil`): volumul ascuns nu se adună.
o('E07', C, '    volumAscuns += x.numere.volumAscuns * x.ori;\n', '', 'u', 'volumul ascuns nu se adună')
o('E08', T, '    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, pornit }));', '    localStorage.setItem(CHEIE, JSON.stringify({ v: 2, pornit }));', 'e2e',
  'comutatorul nu se mai citește după reîncărcare')
# Masca nerefăcută la o placă video pierdută (`porneste`, în Vedere3D) e echivalentă în probe: contextul nu se pierde acolo.

SETURI = {
    'u': ['test/unit/inaccesibile.vedere.test.ts', 'test/unit/inaccesibile.model.test.ts'],
}
E2E = ['test/e2e/model3d.inaccesibil.spec.ts']
