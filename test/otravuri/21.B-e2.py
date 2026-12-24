# Lista de otrăvuri a feliei 21.B↑e-2 (ADR 0393 §4, §6; recenziile 48269304487 și 48274127672): banda zonelor inaccesibile pe un
# relief (doar ce s-a judecat; lipsa pe nume), titlul și grupul reliefului, semnul scurt al locurilor de pe planșă, masca veche
# scoasă la o judecată căzută, sursa măștii fără ascuns, bifa din panou doar cu o finisare care se judecă. Partea pură (setul
# „u”), apoi, pe aplicația construită, relieful de probă cu straturile lipsă și cu finisarea (setul „e2e”). Plus un martor.
# Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


C = 'src/app/inaccesibileCalcul.ts'
P = 'src/app/inaccesibilPlansa.ts'
T = 'src/app/inaccesibilTinut.ts'
R = 'src/app/cheieRelief.ts'
V = 'src/app/Vedere3D.tsx'
F = 'src/app/ReliefuriFoii.tsx'
PP = 'src/app/PanouProprietati.tsx'

o('G00', C, 'export type ParteBanda =', 'const NEFOLOSIT_G = 1;\nexport type ParteBanda =', 'u', 'martorul (trebuie să scape)')
o('G01', C, "  if (b.ascuns) parti.push(n.ariaAscunsa > 0 ? { fel: 'ascuns', aria: n.ariaAscunsa, volum: n.volumAscuns } : { fel: 'ascuns-nimic' });",
  "  parti.push(n.ariaAscunsa > 0 ? { fel: 'ascuns', aria: n.ariaAscunsa, volum: n.volumAscuns } : { fel: 'ascuns-nimic' });", 'u',
  'ascunsul spus și fără nimic citit (relieful: „Nimic ascuns de sus”)')
o('G02', C, "  else if (b.ascuns) parti.push({ fel: 'fara-finisare' });", "  else parti.push({ fel: 'fara-finisare' });", 'u',
  '„doar ascunsul” și fără ascuns citit')
o('G03', C, "  if (b.lipsaRelief) parti.push({ fel: 'lipsa-relief' });", "  if (b.lipsaRelief) parti.push({ fel: 'lipsa-retea' });", 'u',
  'straturile reliefului lipsă, spuse ca rețeaua unui model')
o('G04', C, "  if (b.lipsaRetea) parti.push({ fel: 'lipsa-retea' });\n", '', 'u', 'rețeaua lipsă nespusă')
o('G05', C, "  if (b.pas !== null) parti.push({ fel: 'pas', pas: b.pas });\n", '', 'u', 'pasul lipsă de pe bandă')
# 3.Bs (23.12): G06 și G07 mutate pe codul de azi (11e33ef56, 21.C↑c-4: cheia reliefului ține și felia, `cheieCuFelie`)
o('G06', P, "  return JSON.stringify(locuri.map((l) => [l.id, l.slot, l.matrice, l.fel === 'model' ? cheieModel(l.forma) : cheieCuFelie(cheieRelief(l.forma), l.forma)]));",
  '  return JSON.stringify(locuri.map((l) => [l.id, l.slot, l.matrice, l.forma]));', 'u', 'semnul cu toată forma (rețeta serializată)')
o('G07', P, "  return JSON.stringify(locuri.map((l) => [l.id, l.slot, l.matrice, l.fel === 'model' ? cheieModel(l.forma) : cheieCuFelie(cheieRelief(l.forma), l.forma)]));",
  "  return JSON.stringify(locuri.map((l) => [l.id, l.slot, l.fel === 'model' ? cheieModel(l.forma) : cheieCuFelie(cheieRelief(l.forma), l.forma)]));", 'u',
  'semnul fără matrice (o mutare nu mută harta)')
o('G08', R, '  return `relief:${JSON.stringify([f.nx, f.ny, f.celula, f.straturi.flatMap((x) => (x.vizibil ? [[x.mod, x.dale]] : []))])}`;',
  '  return `relief:${JSON.stringify([f.nx, f.ny, f.celula, f.straturi.flatMap((x) => (x.vizibil ? [[x.mod]] : []))])}`;', 'u',
  'cheia reliefului fără hartă (alt relief, același semn)')
o('G09', P, '    pune(GOALA);\n', '', 'u', 'o judecată căzută lasă masca veche')
o('G10', P, '    if (semnal.aborted || anulat(e)) return;', '    if (semnal.aborted) return;', 'u', 'o anulare scoate măștile și se scrie în jurnal')
o('G11', P, "  return p.then((m) => { if (!semnal.aborted) pune(m); }, (e: unknown) => {", "  return p.then((m) => { pune(m); }, (e: unknown) => {", 'u',
  'o judecată oprită își pune totuși măștile')
o('G12', P, "      id: l.id, sursa: `inaccesibil:${x.cheie}${x.faraAscuns ? ':fara-ascuns' : ''}`,", '      id: l.id, sursa: `inaccesibil:${x.cheie}`,', 'u',
  'masca fără ascuns, cu sursa măștii întregi (pânza n-o decodează din nou)')
o('G13', P, '  return mascaPlansa(cheie, j.m, j.w, j.h, j.k, celula, j.lipsa);', '  return mascaPlansa(cheie, j.m, j.w, j.h, j.k, celula);', 'u',
  'judecata unui model fără ascuns, nemarcată')
o('G14', T, "  return piesa.operatii.some((o) => o.tip === 'finisare' && o.noduri.includes(nod) && o.scula.forma?.tip !== 'profil');",
  "  return piesa.operatii.some((o) => o.tip === 'finisare' && o.noduri.includes(nod));", 'u', 'bifa și cu o freză-profil (nimic de judecat)')

o('H01', V, "          if (sm.lipsa) lipsa(r.fel === 'relief');", '          if (sm.lipsa) lipsa(false);', 'e2e',
  'relieful lipsă spus ca rețeaua unui model')
o('H02', V, '          ({ m, numere, pas } = j);\n          faraAscuns = true;', '          ({ m, numere, pas } = j);\n          faraAscuns = false;', 'e2e',
  'relieful judecat ca și cum ar avea ascuns („Nimic ascuns de sus”)')
o('H03', V, "title={t(doarReliefuri ? 'editare.3d.inacc.titlu-relief' : 'editare.3d.inacc.titlu')}", "title={t('editare.3d.inacc.titlu')}", 'e2e',
  'titlul cu violet și gri și pe un relief')
o('H04', V, "aria-label={t(doarReliefuri ? 'editare.3d.inacc.grup-relief' : 'editare.3d.inacc.grup')}", "aria-label={t('editare.3d.inacc.grup')}", 'e2e',
  'grupul „Analiza modelului 3D” și pe un relief')
o('H05', V, "          return text === '' ? null : text.charAt(0).toLocaleUpperCase(limba) + text.slice(1);", "          return text === '' ? null : text;", 'e2e',
  'banda începută cu literă mică')
o('H06', PP, '            {reliefCuFinisareJudecata(piesa, id) && <BifaInaccesibil relief />}', '            {reliefCuFinisareJudecata(piesa, id) && <BifaInaccesibil />}', 'e2e',
  'bifa reliefului cu titlul modelului (violet și gri)')
o('H07', F, '    void aduMasti(calc.mastiPlansa(l, ctl.signal), ctl.signal, setMasti, jurnal, calc.anulat);',
  '    void aduMasti(calc.mastiPlansa(l, ctl.signal), ctl.signal, () => {}, jurnal, calc.anulat);', 'e2e', 'măștile planșei nu mai ajung pe planșă')

SETURI = {
    'u': ['test/unit/inaccesibile.vedere.test.ts', 'test/unit/inaccesibile.plansa.test.ts'],
}
E2E = ['test/e2e/relief.inaccesibil.spec.ts']
