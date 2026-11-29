# Otrăvurile feliei 6.W↑ (rigla își scrie capătul: mărimea foii; ADR 0060, completarea din 29.11.2026), alese de autor.
# Funcțiile pure (textul, locul etichetei, eticheta gradației de sub capăt) au setul „unit”; desenul pe cele două rigle,
# setul „e2e” (build înaintea fiecărei otrăvi).
# Nerulată: linia de la capătul riglei (doar desen; nicio probă n-o cere).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


G = 'src/canvas/gradatii.ts'
R = 'src/canvas/Rigle.tsx'

o('U01', G, "String(Math.round(marime * 100) / 100);", "String(Math.round(marime));", 'unit', 'mărimea, rotunjită la mm')
o('U02', G, "String(Math.round(marime * 100) / 100);", "(Math.round(marime * 100) / 100).toFixed(2);", 'unit', 'mărimea, cu zerouri de coadă')
o('U03', G, "  if (lung < lat + 2 * GOL_RIGLA) return null;", "  if (lung < lat) return null;", 'unit', 'eticheta, și pe o riglă în care nu încape cu golurile ei')
o('U04', G, "  if (lung < lat + 2 * GOL_RIGLA) return null;\n", "", 'unit', 'eticheta, pe orice riglă, oricât de scurtă')
o('U05', G, "  const la = lung - GOL_RIGLA;", "  const la = lung;", 'unit', 'eticheta, lipită de capăt')
o('U06', G, "  return { text, de: la - lat, la };", "  return { text, de: la - lat / 2, la };", 'unit', 'începutul etichetei, greșit')
o('U07', G, "  if (!(marime > 0) || !(scara > 0) || !Number.isFinite(marime) || !Number.isFinite(scara)) return null;\n", "", 'unit',
  'o mărime sau o scară care nu e număr dă o etichetă')
o('U08', G, "text.length * LATIME_CIFRA_RIGLA + GOL_RIGLA > capat.de;", "text.length * LATIME_CIFRA_RIGLA > capat.de;", 'unit',
  'eticheta unei gradații, lipită de cea a capătului')
o('U09', G, "  return mm * scara + GOL_RIGLA + text.length", "  return mm * scara + text.length", 'unit', 'eticheta gradației, socotită de la linia ei')
o('U10', G, "export const LATIME_CIFRA_RIGLA = 5.5;", "export const LATIME_CIFRA_RIGLA = 6;", 'unit', 'altă lățime a cifrei')
o('U11', G, "text.length * LATIME_CIFRA_RIGLA + GOL_RIGLA > capat.de;", "text.length * LATIME_CIFRA_RIGLA + GOL_RIGLA >= capat.de + 30;", 'unit',
  'eticheta gradației se sare doar când intră adânc sub capăt')

o('E01', R, "const capatSus = rs && sx(p.foaie.latime) <= latime + 0.5 ? capatRigla(p.foaie.latime, v.scara) : null;",
  "const capatSus = rs ? capatRigla(p.foaie.latime, v.scara) : null;", 'e2e', 'capătul de sus, scris și când nu e pe pânză')
o('E02', R, "const capatStanga = rl && sy(p.foaie.inaltime) >= -0.5 ? capatRigla(p.foaie.inaltime, v.scara) : null;",
  "const capatStanga = rl ? capatRigla(p.foaie.inaltime, v.scara) : null;", 'e2e', 'capătul din stânga, scris și când nu e pe pânză')
o('E03', R, "{m && !(capatSus && subCapat(mm, text(mm), capatSus, v.scara)) ? <text x={x + 3} y={11}>{text(mm)}</text> : null}",
  "{m ? <text x={x + 3} y={11}>{text(mm)}</text> : null}", 'e2e', 'rigla de sus nu sare eticheta de sub capăt')
o('E04', R, "{m && !(capatStanga && subCapat(mm, text(mm), capatStanga, v.scara)) ? <text x={11} y={y - 3}", "{m ? <text x={11} y={y - 3}", 'e2e',
  'rigla din stânga nu sare eticheta de sub capăt')
o('E05', R, "? capatRigla(p.foaie.latime, v.scara) : null;", "? capatRigla(p.foaie.inaltime, v.scara) : null;", 'e2e', 'rigla de sus scrie înălțimea foii')
o('E06', R, "x={v.tx + capatSus.la - rs.x0} y={11} textAnchor=\"end\"", "x={capatSus.la} y={11} textAnchor=\"end\"", 'e2e',
  'pe o riglă tăiată la stânga, eticheta capătului pleacă de la locul ei')
o('E07', R, "x={v.tx + capatSus.la - rs.x0} y={11} textAnchor=\"end\"", "x={v.tx + capatSus.la - rs.x0} y={11} textAnchor=\"start\"", 'e2e',
  'eticheta capătului de sus iese din riglă')
o('E08', R, "              const y = v.ty - capatStanga.la - rl.y0;", "              const y = v.ty - capatStanga.la;", 'e2e', 'eticheta capătului din stânga, în alt loc')
o('E09', R, "data-testid=\"rigla-capat-stanga\" x={11} y={y} textAnchor=\"end\"", "data-testid=\"rigla-capat-stanga\" x={11} y={y} textAnchor=\"start\"", 'e2e',
  'eticheta capătului din stânga iese din riglă')
o('E10', R, "? capatRigla(p.foaie.inaltime, v.scara) : null;", "? capatRigla(p.foaie.latime, v.scara) : null;", 'e2e', 'rigla din stânga scrie lățimea foii')

SETURI = {
    'unit': ['test/unit/rigla.test.ts'],
}
E2E = ['test/e2e/rigla.spec.ts']
