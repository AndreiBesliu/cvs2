# Otrăvurile feliei 10.4↑h (cotele au pe pânză mărimea fixă pe ecran; ADR 0330, completarea din 29.11.2026), alese de
# autor. Funcțiile pure (înălțimea pe ecran, stilul pânzei, distanța pe măsura cifrelor, zoomul, setarea nouă) au setul
# „unit”; legarea lor în stratul cotelor și în fereastra Setări, setul „e2e” (build înaintea fiecărei otrăvi).
# Nerulate, echivalente: „scara < laPrag” ca „scara <= laPrag” (la prag, cele două ramuri dau aceeași înălțime) și
# „laPrag > 0 &&” scos (cu pragul 0, nicio scară pozitivă nu e sub el).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/app/setariCote.ts'
Z = 'src/ui/zoom.ts'
C = 'src/app/Cote.tsx'
F = 'src/app/Setari.tsx'

# Înălțimea pe ecran
o('U01', S, "return laPrag > 0 && scara < laPrag ? (px * scara) / laPrag : px;", "return px;", 'unit', 'sub prag, cifra nu se mai micșorează')
o('U02', S, "return laPrag > 0 && scara < laPrag ? (px * scara) / laPrag : px;", "return laPrag > 0 && scara < laPrag ? (px * laPrag) / scara : px;", 'unit',
  'sub prag, cifra crește în loc să scadă')
o('U03', S, "  const laPrag = scaraLaZoom(pragZoom);", "  const laPrag = pragZoom;", 'unit', 'pragul, luat drept scară (pixeli pe mm), nu procente')
o('U04', S, "return laPrag > 0 && scara < laPrag ? (px * scara) / laPrag : px;", "return laPrag > 0 && scara > laPrag ? (px * scara) / laPrag : px;", 'unit',
  'cifra crește peste prag și rămâne fixă sub el')
o('U05', S, "export const PRAG_ZOOM_COTE = 6;", "export const PRAG_ZOOM_COTE = 5;", 'unit', 'alt prag implicit al aplicației')

# Stilul pânzei
o('U06', S, "  const k = inaltimePeEcran(px, scara, pragZoom) / scara / stil.inaltime;", "  const k = inaltimePeEcran(px, scara, pragZoom) / scara;", 'unit',
  'înălțimea în mm a setărilor intră în mărimea de pe ecran')
o('U07', S, "  const k = inaltimePeEcran(px, scara, pragZoom) / scara / stil.inaltime;", "  const k = inaltimePeEcran(px, scara, pragZoom) / stil.inaltime;", 'unit',
  'stilul nu ține seama de scară: mărimea rămâne în mm')
o('U08', S, "return { ...stil, gol: stil.gol * k, depasire", "return { ...stil, gol: stil.gol, depasire", 'unit', 'golul nu urmează cifra')
o('U09', S, "depasire: stil.depasire * k, capat", "depasire: stil.depasire, capat", 'unit', 'depășirea nu urmează cifra')
o('U10', S, "capat: stil.capat * k, inaltime", "capat: stil.capat, inaltime", 'unit', 'capetele nu urmează cifra')
o('U11', S, "  if (!(scara > 0) || !Number.isFinite(scara) || !(stil.inaltime > 0)) return stil;", "  if (!Number.isFinite(scara) || !(stil.inaltime > 0)) return stil;", 'unit',
  'o scară zero sau negativă strică stilul')
o('U12', S, "  if (!(scara > 0) || !Number.isFinite(scara) || !(stil.inaltime > 0)) return stil;", "  if (!(scara > 0) || !(stil.inaltime > 0)) return stil;", 'unit',
  'o scară infinită strică stilul')
o('U13', S, "  if (!(scara > 0) || !Number.isFinite(scara) || !(stil.inaltime > 0)) return stil;", "  if (!(scara > 0) || !Number.isFinite(scara)) return stil;", 'unit',
  'un stil fără înălțime dă mărimi infinite')

# Distanța pe măsura cifrelor
o('U14', S, "  return Math.round(mm * k * 1000) / 1000;", "  return mm * k;", 'unit', 'distanța intră în document nerotunjită')
o('U15', S, "  const k = hartie.inaltime > 0 ? ecran.inaltime / hartie.inaltime : 1;", "  const k = hartie.inaltime > 0 ? hartie.inaltime / ecran.inaltime : 1;", 'unit',
  'proporția, pe dos')
o('U16', S, "  const k = hartie.inaltime > 0 ? ecran.inaltime / hartie.inaltime : 1;", "  const k = ecran.inaltime / hartie.inaltime;", 'unit', 'un stil al hârtiei fără înălțime dă o distanță infinită')
o('U17', S, "  return Math.round(mm * k * 1000) / 1000;", "  return Math.round(mm * 1000) / 1000;", 'unit', 'distanța rămâne cea din setări')

# Zoomul
o('U18', Z, "export const PX_PE_MM = 96 / 25.4;", "export const PX_PE_MM = 72 / 25.4;", 'unit', '100 % luat la 72 dpi')
o('U19', Z, "(procente / 100) * PX_PE_MM;", "procente * PX_PE_MM;", 'unit', 'procentele, luate drept raport')
o('U20', Z, "(scara / PX_PE_MM) * 100;", "scara / PX_PE_MM;", 'unit', 'zoomul, ca raport, nu în procente')

# Setarea
o('U21', S, "inaltime: 3.5, ecran: 12, loc: 'deasupra'", "inaltime: 3.5, ecran: 14, loc: 'deasupra'", 'unit', 'alt implicit al înălțimii pe ecran')
o('U22', S, "      ecran: numar(ci['ecran'], MARGINI.ecran, I.cifre.ecran),\n", "      ecran: numar(ci['ecran'], MARGINI.inaltime, I.cifre.ecran),\n", 'unit',
  'înălțimea pe ecran, judecată cu marginile celei în mm')
o('U23', S, "  ecran: [8, 32],\n", "  ecran: [8, 33],\n", 'unit', '33 px trece')
o('U24', S, "  ecran: [8, 32],\n", "  ecran: [7, 32],\n", 'unit', '7 px trece')
o('U25', S, "      ecran: numar(ci['ecran'], MARGINI.ecran, I.cifre.ecran),\n", "      ecran: I.cifre.ecran,\n", 'unit', 'setarea nu se citește înapoi')

# Stratul cotelor
# 3.Bs (23.12): E01–E04 mutate pe codul de azi (5bae9153d: pragul nu mai e constanta PRAG_ZOOM_COTE, ci `pragZoom`, venit din
# cont prin usePragZoomCote, și intră și în dependențele lui useMemo).
o('E01', C, "useMemo(() => stilPeEcran(stilHartie, setari.cifre.ecran, vedere.scara, pragZoom), [stilHartie, setari.cifre.ecran, vedere.scara, pragZoom]);",
  "useMemo(() => stilHartie, [stilHartie, setari.cifre.ecran, vedere.scara, pragZoom]);", 'e2e', 'pânza desenează iar cu înălțimea în mm')
o('E02', C, "stilPeEcran(stilHartie, setari.cifre.ecran, vedere.scara, pragZoom)", "stilPeEcran(stilHartie, setari.cifre.ecran, vedere.scara, 0)", 'e2e',
  'fără prag: cifrele nu se micșorează niciodată')
o('E03', C, "stilPeEcran(stilHartie, setari.cifre.ecran, vedere.scara, pragZoom)", "stilPeEcran(stilHartie, 12, vedere.scara, pragZoom)", 'e2e',
  'setarea „Înălțimea pe ecran” nu ajunge pe pânză')
o('E04', C, "[stilHartie, setari.cifre.ecran, vedere.scara, pragZoom]);", "[stilHartie, setari.cifre.ecran, pragZoom]);", 'e2e', 'stilul nu se reface la zoom')
o('E05', C, "{ stil: s.stilHartie, format: s.format,", "{ stil: s.stil, format: s.format,", 'e2e', '„Fă desen din cotă” ia mărimea de pe ecran, nu pe cea de pe hârtie')
o('E06', C, "const noi = coteSelectie(doc, indexFoaie, selectie, distanta, cote,", "const noi = coteSelectie(doc, indexFoaie, selectie, setari.linii.distanta, cote,", 'e2e',
  '„Cotează selecția” pune linia la distanța în mm')
o('E07', C, "puneCota([a, b], 'aliniata', { d: s.distanta });", "puneCota([a, b], 'aliniata', { d: s.setari.linii.distanta });", 'e2e', 'Enter din Măsoară pune linia la distanța în mm')
o('E08', C, "puncte: [ancoraDin(m.a), ancoraDin(m.b)], linie: { d: distanta } };", "puncte: [ancoraDin(m.a), ancoraDin(m.b)], linie: { d: setari.linii.distanta } };", 'e2e',
  '„Păstrează” pune linia la distanța în mm')
o('E09', C, "linie: { ...c0.linie, d: distantaPeEcran(c0.linie.d, stilHartie, stil) } } : c0;", "linie: { ...c0.linie, d: c0.linie.d } } : c0;", 'e2e',
  'eticheta unei lungimi pleacă la 8 mm, oricare ar fi zoomul')
o('E10', C, "const r = cotaUrmatoare(s.serie.s, c.p, pasBaza(s.stil));", "const r = cotaUrmatoare(s.serie.s, c.p, pasBaza(s.stilHartie));", 'e2e',
  'linia de bază pune cota la pasul în mm')
o('E11', C, "cotaUrmatoare(serie.s, cursor.p, pasBaza(stil)) : null;", "cotaUrmatoare(serie.s, cursor.p, pasBaza(stilHartie)) : null;", 'e2e',
  'cota următoare, arătată sub maus, stă în alt loc decât cea pusă')
o('E12', C, "        .map((c) => deseneaza(c, (c.puncte ?? []).map((a) => punctAncora(a, lumeK)), stil, format, lumeK));",
  "        .map((c) => deseneaza(c, (c.puncte ?? []).map((a) => punctAncora(a, lumeK)), stilHartie, format, lumeK));", 'e2e', 'cotele foilor vecine rămân în mm')
o('E13', C, "  const distanta = distantaPeEcran(setari.linii.distanta, stilHartie, stil);", "  const distanta = distantaPeEcran(setari.linii.distanta, stil, stilHartie);", 'e2e',
  'distanța, cu proporția pe dos')

# Fereastra Setări
o('E14', F, "s.cifre.ecran, MARGINI.ecran, (x) => { cifre({ ecran: x }); }", "s.cifre.ecran, MARGINI.inaltime, (x) => { cifre({ ecran: x }); }", 'e2e',
  'câmpul „Înălțimea pe ecran” are marginile celui în mm')
o('E15', F, "s.cifre.ecran, MARGINI.ecran, (x) => { cifre({ ecran: x }); }", "s.cifre.ecran, MARGINI.ecran, (x) => { cifre({ inaltime: x }); }", 'e2e',
  'câmpul „Înălțimea pe ecran” scrie înălțimea în mm')
o('E16', F, "        {nr('ecran', 'cifre.ecran', 'setari.cote.ecran', s.cifre.ecran, MARGINI.ecran, (x) => { cifre({ ecran: x }); }, 'setari.cote.ecran.nota')}\n", "", 'e2e',
  'câmpul lipsește din fereastră')

SETURI = {
    'unit': ['test/unit/cote.setari.test.ts'],
}
E2E = [
    'test/e2e/cote.ecran.spec.ts', 'test/e2e/cote.serie.spec.ts', 'test/e2e/cote.lungime.spec.ts', 'test/e2e/cote.panou.spec.ts',
    'test/e2e/cote.fadesen.spec.ts', 'test/e2e/setari.spec.ts',
]
