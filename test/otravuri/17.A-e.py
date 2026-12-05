# Lista de otrăvuri a feliei 17.A↑e (partea texturii pe placa etapei 17, placa 17; ADR 0307), 05.12.2026, alese de autor:
# documentul plăcii (marginea, lungimile, adâncimea cea mai mică, forma, unghiul și sămânța fiecărei texturi) și regulile din CAM pe
# care le citește placa (rândurile la jumătate de distanță și numărul lor, parabola pe N bucăți, raza tăieturii la „Înăuntru”,
# plonjarea pe coborârea abruptă, ridicarea dintre scobituri). Fiecare trebuie prinsă de cotele prezise de oracolul simulării
# (setul „placa17”, pe exportul proaspăt), nu de proba de aur, care cade la orice schimbare a programelor. Plus un martor, care
# nu schimbă nimic și trebuie să scape. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PG = 'test/placi/placa-17/genereaza.ts'
TX = 'src/cam/textura.ts'

o('P00', PG, "export const BAZA = 'placa-17';", "export const BAZA = 'placa-17';\nconst NEFOLOSIT = 1;", 'placa17',
  'martorul: o constantă nefolosită (trebuie să scape)')
# ── Documentul plăcii ──────────────────────────────────────────────────────────────────────────────────────────────────
o('P01', PG, "samanta: 1, forma: 'arc', margine: 'centru',", "samanta: 1, forma: 'arc', margine: 'inauntru',", 'placa17',
  'A „Înăuntru”: rândurile și scobiturile mutate cu raza tăieturii, nu 10 pe 100')
o('P02', PG, "unghi: 0, lungimeMin: A.lungime, lungimeMax: A.lungime,", "unghi: 0, lungimeMin: A.lungime, lungimeMax: 12,", 'placa17',
  'A cu lungimi între 10 și 12: nu mai e regulată')
o('P03', PG, "suprapunere: 0, adancimeMin: A.adancime, samanta: 1, forma: 'arc'", "suprapunere: 0, adancimeMin: 0.5, samanta: 1, forma: 'arc'", 'placa17',
  'A cu adâncimi între 0,5 și 1: nu mai e regulată')
o('P04', PG, "samanta: 1, forma: 'arc', margine: 'centru',", "samanta: 1, forma: 'v', margine: 'centru',", 'placa17',
  'A în V, nu în arc')
o('P05', PG, "unghi: 0, lungimeMin: A.lungime, lungimeMax: A.lungime,", "unghi: 1, lungimeMin: A.lungime, lungimeMax: A.lungime,", 'placa17',
  'A cu rândurile la 1°')
o('P06', PG, "textura: { ...texturaImplicita(FREZA_BILA.diametru, B.adancime, samantaDin('b')) },",
  "textura: { ...texturaImplicita(FREZA_BILA.diametru, B.adancime, samantaDin('a')) },", 'placa17', 'B cu altă sămânță: alte scobituri')
o('P07', PG, "unghi: C.unghi, lungimeMin: C.lungimeMin,", "unghi: 30, lungimeMin: C.lungimeMin,", 'placa17', 'C cu rândurile la 30°, nu la 45°')
o('P08', PG, "        forma: 'v', margine: 'inauntru',", "        forma: 'arc', margine: 'inauntru',", 'placa17', 'C în arc, nu în V')
o('P09', PG, "        forma: 'v', margine: 'inauntru',", "        forma: 'v', margine: 'centru',", 'placa17', 'C cu „Centrul pe desen”: taie peste cerc')
# ── Regulile din CAM ───────────────────────────────────────────────────────────────────────────────────────────────────
o('P10', TX, 'export const ABATERE = 0.005;', 'export const ABATERE = 0.01;', 'placa17', 'arcul pe 10 bucăți, nu pe 16')
o('P11', TX, '    const y = mY.lo + (k + 0.5) * dist;', '    const y = mY.lo + (k + 0.4) * dist;', 'placa17',
  'primul rând nu la jumătate de distanță')
# P12 de la prima rulare (Math.floor(H / s + 1 − EPS)) era echivalentă: dă ⌈H / s − EPS⌉ pentru orice H. Înlocuită cu numărarea în jos.
o('P12', TX, '  const n = Math.max(1, Math.ceil(H / p.pasLateral - EPS));', '  const n = Math.max(1, Math.floor(H / p.pasLateral + EPS));', 'placa17',
  'rândurile numărate în jos: pe B, 8 la 4,44, peste distanța cerută (4)')
o('P13', TX, "            taie(j === N ? B : lume(x0 + (x1 - x0) * u, r.y), j === N ? 0 : -4 * d * u * (1 - u));",
  "            taie(j === N ? B : lume(x0 + (x1 - x0) * u, r.y), j === N ? 0 : -d * Math.sin(Math.PI * u));", 'placa17',
  'scobitura pe sinus, nu pe parabolă: 0,71 la un sfert pe drum, nu 0,75')
o('P14', TX, "  const raza = p.margine === 'inauntru' ? razaTaieturii(p.scula, p.adancime) : 0;",
  "  const raza = p.margine === 'inauntru' ? razaTaieturii(p.scula, p.adancime) / 2 : 0;", 'placa17',
  '„Înăuntru” cu jumătate din raza tăieturii: taie peste desen')
o('P15', TX, '    const avans = dz > EPS && (p.avans * dz) / l > p.avansPlonjare ? p.avansPlonjare : p.avans;',
  '    const avans = p.avans;', 'placa17', 'coborârea abruptă cu avansul de tăiere, nu cu plonjarea')
o('P16', TX, 'export const RIDICARE = 1;', 'export const RIDICARE = -0.1;', 'placa17', 'rapidele dintre scobituri sub față: în lemn')

SETURI = {
    'placa17': ['test/unit/placa17.test.ts'],
}
