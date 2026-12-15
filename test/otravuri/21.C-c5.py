# Lista de otrăvuri a feliei 21.C↑c-5 (ADR 0394 și ADR 0325 §7, măsura reliefului pe felie): pe o felie, suprafața, volumul și
# lemnul scos se iau pe z′ = `fereastraFelie` (aceeași funcție ca lucrarea), pe urma feliei (z ≥ jos + EPS_FELIE); workerul
# reliefului primește felia, iar panoul o cere și o spune (`src/relief/masura.ts`, `src/jobs/calculRelief.ts`,
# `src/app/reliefDesenCalcul.ts`, `src/app/MasuraReliefPanou.tsx`; setul „u”, `relief.masura.felie.test.ts`, și setul „e2e”,
# testul feliilor pe relief din `felii.spec.ts`). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


M = 'src/relief/masura.ts'
W = 'src/jobs/calculRelief.ts'
F = 'src/model/fereastraFelie.ts'

o('C00', M, 'const n = nx * ny, prag = felie.jos + EPS_FELIE, p = new Uint8Array(n);',
  'const n = nx * ny, prag = felie.jos + EPS_FELIE, p = new Uint8Array(n), nefolosit = 1;', 'u', 'martorul (trebuie să scape)')
o('C01', M, 'prag = felie.jos + EPS_FELIE,', 'prag = felie.jos,', 'u',
  'urma feliei fără ε: celula chiar la fundul feliei (z′ = 0) intră în aria proiectată')
o('C02', M, 'p[k] = (plin ? plin[k] === 1 : true) && (valori[k] ?? NaN) >= prag ? 1 : 0;',
  'p[k] = (valori[k] ?? NaN) >= prag ? 1 : 0;', 'u', 'acoperirea compusului uitată: o celulă neacoperită intră în urmă')
o('C03', M, 'return masuraRelief(fereastraFelie(valori, felie), nx, ny, celula, p, planZero);',
  'return masuraRelief(valori, nx, ny, celula, p, planZero);', 'u', 'fără fereastră: volumul feliei e al modelului întreg')
o('C04', W, 'compus = compune(n, straturi), f = c.felie;', 'compus = compune(n, straturi), f = c.felie && undefined;', 'u',
  'workerul ignoră felia: măsura de dinainte pe o felie')
o('C05', W, '    straturi: straturi.map((s) => masoara(s.valori, null)),',
  '    straturi: straturi.map((s) => masuraRelief(s.valori, c.nx, c.ny, c.celula, null, pz)),', 'u',
  'un strat măsurat singur pe o felie, fără fereastra ei')
o('C06', F, 'export const EPS_FELIE = 1e-6;', 'export const EPS_FELIE = 1e-3;', 'u',
  'pragul urmei alt număr: celula de la 2ε peste fund iese din urmă')
o('C07', 'src/app/reliefDesenCalcul.ts', "...(planZero === undefined ? {} : { planZero }), ...felieCerere(f),\n",
  "...(planZero === undefined ? {} : { planZero }),\n", 'e2e', 'panoul cere măsura fără felie: volumul feliei e al reliefului întreg')
o('C08', 'src/app/MasuraReliefPanou.tsx', '      {m && f.felie && (', '      {m && false && (', 'e2e', 'panoul nu spune felia')

SETURI = {
    'u': ['test/unit/relief.masura.felie.test.ts'],
}
E2E = ['test/e2e/felii.spec.ts:85']
