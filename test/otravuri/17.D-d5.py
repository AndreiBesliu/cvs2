# Lista de otrăvuri a feliei 17.D↑d-5 (reparațiile recenziei 47662658644; ADR 0390 §5), alese de autor: limita fișierului unic e
# a profilului (culorile rămase ale listei feliilor), în export și în nota ferestrei, iar un strat al profilului nu se poate numi
# ca o felie. Prinse de `laser.felii.test.ts` și `laser.profiluri.test.ts` (setul „u”) și de `export.laser.felii.spec.ts` și
# `export.laser.spec.ts` (setul „e2e”). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


L = 'src/io/laser.ts'
P = 'src/io/profilLaser.ts'
U = 'src/app/FisaLaser.tsx'

o('F00', L, 'export function feliiPeFisier(profil: ProfilLaser): number {', 'const NEFOLOSIT_F = 1;\nexport function feliiPeFisier(profil: ProfilLaser): number {',
  'u', 'martorul (trebuie să scape)')
o('F01', L, '  return culoriFelii(stilDinProfil(profil)).length;', '  return FELII_PE_FISIER;', 'u',
  'limita fișierului unic, 27 pentru orice profil (cazul recenziei)')
o('F02', L, "  if (p.fisiere === 'unul' && K <= feliiPeFisier(p)) {", "  if (p.fisiere === 'unul' && K <= FELII_PE_FISIER) {", 'u',
  'exportul nu întreabă profilul: a 27-a felie a unui Personalizat ia culoarea primei')
o('F03', L, '  const ale = new Set(Object.values(stil.culori).map((c) => c.toLowerCase()));',
  '  const ale = new Set(Object.values(stil.culori));', 'u', 'culorile profilului comparate cu majuscule: una scrisă mare nu e scoasă din listă')
o('F04', P, "    else if (RE_FELIE.test(n)) rez.push({ camp: `nume-${s}`, motiv: 'nume-felie' });\n", '', 'u',
  'un strat poate lua numele unei felii')
o('F05', P, 'const RE_FELIE = /^felia-\\d+$/i;', 'const RE_FELIE = /^FELIA-\\d+$/;', 'u',
  'numele feliilor judecat cu majuscule (în DXF, felia-7 e același strat)')
o('F06', U, "                {nFelii > m.feliiPeFisier(profil) && profil.fisiere === 'unul' ? (",
  "                {nFelii > m.FELII_PE_FISIER && profil.fisiere === 'unul' ? (", 'e2e', 'nota arhivei la 27, oricare ar fi profilul')
o('F07', U, "{t('export.laser.felii.arhiva', { n: m.feliiPeFisier(profil) })}", "{t('export.laser.felii.arhiva', { n: m.FELII_PE_FISIER })}", 'e2e',
  'nota arhivei spune 27, nu cât are profilul')

SETURI = {
    'u': ['test/unit/laser.felii.test.ts', 'test/unit/laser.profiluri.test.ts'],
}
E2E = ['test/e2e/export.laser.felii.spec.ts', 'test/e2e/export.laser.spec.ts']
