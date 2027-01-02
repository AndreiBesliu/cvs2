# Lista de otrăvuri a feliei 21.E↑-3 (după recenzia lui 21.E↑-2; ADR 0380 §2, precizarea îndreptată, și granițele), 27.12.2026,
# alese de autor: domeniile părților extrudării (vârful în unghiul din afară, capătul rotunjit în semiplanul din spatele lui,
# partea vârfului din sensul întoarcerii), granițele (suprapunerea domeniilor, distanța 0 pe cale, partea nedeslușită,
# egalitatea), arborele și ordinea bucăților (costul), în `src/relief/vectori.ts`; și oracolul scris din nou
# (`test/oracles/reliefVectori.ts`): o greșeală a lui trebuie să facă probele să cadă (nu să treacă împreună cu codul).
# Prinse de `relief.vectori.parte.test.ts` (partea, oracolul pe cazuri și pe un corpus din sămânță, crăpăturile, întoarcerea
# completă, costul numărat). Plus un martor. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


V = 'src/relief/vectori.ts'
OR = 'test/oracles/reliefVectori.ts'

o('G00', V, "  // Starea celulei judecate: cea mai apropiată parte care o acoperă",
  "  // Starea celulei judecate:  cea mai apropiată parte care o acoperă", 'pur',
  'martorul: un spațiu într-un comentariu (trebuie să scape)')

# ---- Domeniile părților ----
o('G01', V, "          if (laSfarsit) {\n            if (VARF[li]) {", "          if (true) {\n            if (VARF[li]) {", 'pur',
  'vârful și capătul rotunjit pe tot planul (greșeala din 21.E↑-2): partea greșită, pe o parte. Mutată în 21.E↑-4')
o('G02', V, "              const ci = ix * ey - iy * ex, pv = PV[li]!, latura = pv !== 0 ? pv : ci;",
  "              const ci = ix * ey - iy * ex, pv = PV[li]!, latura = ci;", 'pur',
  'partea vârfului după bucata care intră, nu după sensul întoarcerii (greșită în unghiul din afară al unui colț ascuțit). '
  'Mutată în 21.E↑-4')
o('G03', V, "    return cr > INTOARCERE_NEDESLUSITA ? -1 : cr < -INTOARCERE_NEDESLUSITA ? 1 : 0;",
  "    return cr > INTOARCERE_NEDESLUSITA ? 1 : cr < -INTOARCERE_NEDESLUSITA ? -1 : 0;", 'pur',
  'partea vârfului dinăuntrul întoarcerii, nu din afara ei')
o('G04', V, "const INTOARCERE_NEDESLUSITA = 1e-12;", "const INTOARCERE_NEDESLUSITA = 0;", 'pur',
  'la o întoarcere completă, partea vârfului din semnul unei rotunjiri: goluri în fața vârfului')
o('G05', V, "latura = pv !== 0 ? pv : ci;", "latura = pv !== 0 ? pv : -ci;", 'pur',
  'la o întoarcere nedeslușită, partea față de bucata care iese, nu față de cea care intră')
o('G06', V, "    return l.arc ? laCapatArc(l, false, x, y) : ((x - AX[k]!) * DX[k]! + (y - AY[k]!) * DY[k]!) * IL2[k]! <= SUPRAPUNERE * zero * ILUNG[k]!;",
  "    return l.arc ? laCapatArc(l, false, x, y) : true;", 'pur',
  'domeniul începutului unei laturi: tot planul (vârful dincolo de unghiul din afară, capătul de început). Mutată în 21.E↑-4')
o('G07', V, "    return Math.sqrt(ex * ex + ey * ey) <= distanta(l, x, y) + SUPRAPUNERE * zero;", "    return true;", 'pur',
  'domeniul capătului unui arc: tot planul. Mutată în 21.E↑-4')
o('G08', V, "gresit(li + z, x, y))) parte(dc, sg * (l.r - rho), 3 * li);",
  "gresit(li + z, x, y))) parte(dc, sg * (rho - l.r), 3 * li);", 'pur',
  'partea arcului întoarsă (R05 al recenziei). Mutată în 21.E↑-4')
o('G09', V, "            if (rho === 0) parte(l.r, sg, 3 * li);", "            if (rho === 0) parte(l.r, -sg, 3 * li);", 'pur',
  'centrul arcului de partea cealaltă (R07 al recenziei)')
o('G10', V, "            } else if (capRotund) parte(Math.sqrt(ex * ex + ey * ey), ix * ey - iy * ex, 3 * li + 1);",
  "            } else if (capRotund) parte(Math.sqrt(ex * ex + ey * ey), iy * ex - ix * ey, 3 * li + 1);", 'pur',
  'partea capătului de final rotunjit, întoarsă')

# ---- Granițele ----
o('G11', V, "const SUPRAPUNERE = 4;", "const SUPRAPUNERE = 0;", 'pur',
  'domeniile nu se mai suprapun: celula chiar pe perpendiculara dintr-un vârf scapă (cazul 34). Mutată în 21.E↑-4')
o('G12', V, "    const d = d0 <= zero ? 0 : d0, egal = 1e-12 * (1 + d);", "    const d = d0, egal = 1e-12 * (1 + d);", 'pur',
  'o distanță în rotunjire nu mai e 0: celula chiar pe cale, pe o parte, iese goală după semnul rotunjirii')
o('G13', V, "    const lat = latura > zero ? 1 : latura < -zero ? -1 : implicit;", "    const lat = latura > zero ? 1 : latura < -zero ? -1 : -implicit;", 'pur',
  'partea nedeslușită (chiar pe prelungirea căii în spatele unui capăt rotunjit) dată celeilalte părți: crăpături')
o('G14', V, "    const d = d0 <= zero ? 0 : d0, egal = 1e-12 * (1 + d);", "    const d = d0 <= zero ? 0 : d0, egal = 0;", 'pur',
  'egalitatea fără toleranță: la o întoarcere completă, banda câștigătoare după rotunjire (pete, centrat, profil nesimetric)')

# ---- Arborele și ordinea (costul) ----
o('G15', V, "          if (margini[r]! - rc - slack > dMin) break;", "          if (margini[r]! - slack > dMin) break;", 'pur',
  'oprirea fără distanța celulei la centrul blocului: scapă o bucată mai apropiată')
o('G16', V, "            if (acr > peste) continue;", "            if (2 * acr > peste) continue;", 'pur',
  'scurtătura dreptei sare și bucăți care ar putea câștiga')
o('G17', V, "      if (pe >= -tol && pe <= L + tol && !(dorita !== 0 && cr * dorita < -tol)) m = cr < 0 ? -cr : cr;",
  "      if (pe >= tol && pe <= L - tol && !(dorita !== 0 && cr * dorita < -tol)) m = cr < 0 ? -cr : cr;", 'pur',
  'fâșia benzii, în arbore, prea îngustă: blocurile de lângă capetele laturii pierd banda')
o('G18', V, "      if (ex * ix + ey * iy >= -tol && ex * qx + ey * qy <= tol && (dorita === 0 || parteVarf[k] !== -dorita)) {",
  "      if (ex * ix + ey * iy >= tol && ex * qx + ey * qy <= -tol && (dorita === 0 || parteVarf[k] !== -dorita)) {", 'pur',
  'unghiul din afară, în arbore, prea îngust: blocurile de lângă vârf pierd vârful')
o('G19', V, "      if (pe >= -tol && pe <= L + tol && !(dorita !== 0 && cr * dorita < -tol)) m = cr < 0 ? -cr : cr;",
  "      if (pe >= -tol && pe <= L + tol && !(dorita !== 0 && cr * dorita > tol)) m = cr < 0 ? -cr : cr;", 'pur',
  'pe o parte, arborele scoate blocurile de partea bună, nu de cea greșită')
o('G20', V, "        if (colt[k]) { const ci = ix * ey - iy * ex, co = qx * ey - qy * ex, ai = ci < 0 ? -ci : ci, ao = co < 0 ? -co : co; mv = ai > ao ? ai : ao; } else mv = Math.sqrt(ex * ex + ey * ey);",
  "        mv = Math.sqrt(ex * ex + ey * ey);", 'pur',
  'marginea vârfului în colț după distanța la vârf (prea mare): blocurile din vârful colțului pierd colțul')
o('G21', V, "    } else if (capRotund && ex * ix + ey * iy >= -tol && !(dorita !== 0 && (ix * ey - iy * ex) * dorita < -tol)) {",
  "    } else if (capRotund && ex * ix + ey * iy >= tol && !(dorita !== 0 && (ix * ey - iy * ex) * dorita < -tol)) {", 'capete',
  'semiplanul capătului de final, în arbore, prea îngust. În 21.E↑-3 scrisă „practic echivalentă”, greșit: lângă un arc mic la '
  'capătul unei căi deschise, pe o parte, cu W mult mai mare decât calea, banda arcului nu ține blocul (recenzia lui 21.E↑-3: '
  '72 din 5 984 de extrudări). Prinsă din 21.E↑-4 de proba capetelor lângă arce (relief.vectori.granite.test.ts)')
o('G22', V, "      if (fx * sx + fy * sy <= tol && !(dorita !== 0 && (sx * fy - sy * fx) * dorita < -tol)) {",
  "      if (fx * sx + fy * sy <= -tol && !(dorita !== 0 && (sx * fy - sy * fx) * dorita < -tol)) {", 'capete',
  'semiplanul capătului de început, în arbore, prea îngust. Ca G21: în 21.E↑-3 scrisă „practic echivalentă”, greșit (52 din '
  '5 988 de extrudări, la recenzie); prinsă din 21.E↑-4 de proba capetelor lângă arce')
o('G23', V, "  const dorita = inchisa || o.asezare === 'mijloc' ? 0 : implicit;", "  const dorita = inchisa || o.asezare === 'mijloc' ? 0 : -implicit;", 'pur',
  'partea dorită întoarsă: arborele și vârfurile lasă tocmai partea bună')

# ---- Oracolul ----
o('G24', OR, "        const latura = Math.abs(intoarcere) > 1e-12 ? (intoarcere > 0 ? -1 : 1) : ci;",
  "        const latura = ci;", 'pur',
  'oracolul: partea vârfului după bucata care intră')
o('G25', OR, "    if (dincolo <= tol && !gresit) parte(P.d, cross(P.t[0], P.t[1], ex, ey));",
  "    parte(P.d, cross(P.t[0], P.t[1], ex, ey));", 'pur',
  'oracolul: banda oricărei bucăți, și dincolo de capetele ei. Mutată în 21.E↑-4')
o('G26', OR, "      if (laCapat(i, true) && laCapat(j, false)) {", "      if (laCapat(i, true)) {", 'pur',
  'oracolul: vârful și dincolo de începutul bucății care iese')
o('G27', OR, "const tangentaArcO = (sw: number, phi: number): PunctO => (sw > 0 ? [-Math.sin(phi), Math.cos(phi)] : [Math.sin(phi), -Math.cos(phi)]);",
  "const tangentaArcO = (sw: number, phi: number): PunctO => [-Math.sin(phi), Math.cos(phi)];", 'pur',
  'oracolul: tangenta arcului orar întoarsă')
o('G28', OR, "  if (s <= Math.abs(sw)) {\n    const x = cx + r * Math.cos(phi)", "  if (s <= 2 * Math.PI) {\n    const x = cx + r * Math.cos(phi)", 'pur',
  'oracolul: punctul cel mai apropiat de arc, pe tot cercul')
o('G29', OR, "    } else if (o.capete === 'rotunjite' && laCapat(i, true)) {", "    } else if (o.capete === 'rotunjite') {", 'pur',
  'oracolul: capătul de final rotunjit pe tot planul')


# ---- Seturile ----
SETURI = {
    'pur': ['test/unit/relief.vectori.parte.test.ts'],
    'capete': ['test/unit/relief.vectori.parte.test.ts', 'test/unit/relief.vectori.granite.test.ts'],
    'pur2': ['test/unit/relief.vectori.parte.test.ts', 'test/unit/relief.vectori.goluri.test.ts', 'test/unit/relief.vectori.test.ts'],
}
