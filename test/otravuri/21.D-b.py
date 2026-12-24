# Lista de otrăvuri a feliei 21.D↑b (ADR 0395 §1–§2): ocolirea mandrinei a aplicației (`src/sim/ocolire.ts`) și oracolul ei
# independent (`test/oracles/ocolire.ts`). Prinse de `ocolire.test.ts` (setul „s”, care judecă programul ocolit și cu oracolul) și
# de `ocolire.oracol.test.ts` (setul „o”). Plus un martor. Se rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/sim/ocolire.ts'
R = 'test/oracles/ocolire.ts'

o('B00', S, 'const EPS_LEMN = 1e-4;', 'const EPS_LEMN = 1e-4;\nconst NEFOLOSIT_B = 1;', 's', 'martorul (trebuie să scape)')
o('B01', S, 'Math.ceil(L * ZECIMALE - 1e-9) / ZECIMALE', 'Math.floor(L * ZECIMALE + 1e-9) / ZECIMALE', 's',
  'ridicarea rotunjită în jos: rămâne o atingere')
o('B02', S, '    const L = Math.max(atins.L, Lp, 0);', '    const L = Math.max(Lp, 0);', 's', 'lipsa uitată: nimic nu urcă din coliziune')
o('B03', S, '    const L = Math.max(atins.L, Lp, 0);', '    const L = Math.max(atins.L, 0);', 's', 'regula pasului uitată')
o('B04', S, 'verticala ? varfAcum : null) - op.pas', 'null) - op.pas', 's',
  'mutările doar pe Z dintr-un loc, judecate fiecare pe lemnul ei: două coborâri de 3 fac 6')
o('B05', S, 'valoare(F0, i, j)) + EPS_LEMN)) continue;', 'valoare(F0, i, j)) + 1e6)) continue;', 's',
  'regula pasului nu vede niciun lemn lăsat')
o('B06', S, '    taie(C, T, ax, ay, az, bx, by, bz);\n    const R = T.R + F.celula;\n    marcheaza(', '    taie(C, T, ax, ay, az, bx, by, bz);\n    const R = T.R + F.celula;\n    void (', 's',
  'tăieturile ocolite nu marchează dalele în care lemnul diferă')
o('B07', S, "avans: zt > zScris ? avans : op.avansPlonjare });", "avans });", 's', 'coborârile cu avansul de tăiere, nu cu plonjarea')
o('B08', S, '      lega(zJos);\n', '      for (const b of bucati) lega(b.bz + b.L);\n', 's', 'verticala scrisă în fierăstrău')
o('B09', S, '        if (muscaturaLasat(u.T, ax, ay, az, bx, by, bz) > EPS_LEMN) rau.da = true;',
  '        if (muscaturaLasat(u.T, ax, ay, az, bx, by, bz) > 1e6) rau.da = true;', 's', 'rapida prin lemnul lăsat nu se rescrie')
o('B10', S, "    if (mi.tip === 'arc' && op && Math.min(z, nz) < 0) return", "    if (false) return", 's', 'arcul unei operații ocolite trece')
o('B11', S, 'fereastraPeFoaie(c.foaie, bx0, by0, bx1, by1, ext + 2)', 'fereastraPeFoaie(c.foaie, bx0, by0, bx1, by1, 2)', 's',
  'fereastra fără raza ansamblului: lemnul din jur nu e în câmp')
o('B12', S, '    l.lungime += lungime;', '    l.lungime += 2 * lungime;', 's', 'lungimea ridicată, de două ori')
o('B13', S, 'parte: atins.L > 0 ? atins.parte : null };', 'parte: null };', 's', 'locul nu spune partea care atingea')
# 3.Bs (23.12): mutată pe codul de azi (eafadcf8a: `p` e acum programul desfăcut, iar ieșirea neschimbată întoarce `c.program`)
o('B14', S, '  if (!schimbat) return { ok: true, program: c.program, locuri: [], fereastra: w };', '', 's',
  'un program neschimbat iese ca obiect nou (nu mai e același)')
o('B15', S, '      if (orig !== null) out.push(orig);', "      if (orig !== null) out.push(orig.tip === 'taiere' ? { ...orig } : orig);", 's',
  'mutarea neridicată nu mai e cea de azi')
o('B16', S, '    if (nx !== x || ny !== y) varfAcum = null;\n', '', 's', 'instantaneul vârfului ținut și după o mutare în XY')
o('C01', R, '  const atingeri = col.maxime.filter((a) => a.lipsa > tolAtingere);', '  const atingeri = col.maxime.filter((a) => a.lipsa > tolAtingere + 10);',
  'o', 'oracolul nu mai vede atingerile rămase')
o('C02', R, '        if (p[2] - zAziJos(t) < -tolZ) subTraseu.push(', '        if (p[2] - zAziJos(t) < -tolZ - 5) subTraseu.push(', 'o', 'oracolul nu mai vede coborârea sub traseu')
o('C03', R, '              const vi = !mut.rapida && epoca[idx] === ep ? inainte[idx]! : v;', '              const vi = v;', 'o',
  'oracolul: mușcătura eșantionului, nu a mutării întregi')
o('C10', R, '              const vi = !mut.rapida && epoca[idx] === ep ? inainte[idx]! : v;', '              const vi = epoca[idx] === ep ? inainte[idx]! : v;', 'o',
  'oracolul: rapida care urcă din gaura coborârii de dinainte, judecată pe lemnul de dinaintea coborârii')
o('C04', R, '    const voie = rapida ? ref + tolMusc : Math.max(perechi[pi]!.pas, ref) + tolMusc;',
  '    const voie = Math.max(perechi[pi]!.pas, ref) + tolMusc;', 'o', 'oracolul: rapidele au voie cât pasul')
o('C05', R, '(k < primaAtinsa && p.ocolit !== p.azi', '(k <= primaAtinsa && p.ocolit !== p.azi', 'o',
  'oracolul cere neschimbată și freza care atingea')
o('C06', R, '<= tolXY) { j++; t = 0; varf = j; }', '<= -1) { j++; t = 0; varf = j; }', 'o', 'oracolul nu trece la mutarea de azi următoare')
o('C07', R, '    if (!(musc > tolMusc)) return;', '    return;', 'o', 'oracolul nu judecă mușcăturile')
o('C08', R, '        if (l.varf === null && dif > max) max = dif;', '        if (dif > max) max = dif;', 'o',
  'oracolul: ridicarea dintr-un vârf, față de cel mai jos Z de acolo')
o('C09', R, 'rapida: modal === 0, a, b, linie: nr', 'rapida: false, a, b, linie: nr', 'o', 'oracolul nu deosebește rapidele')

SETURI = {
    's': ['test/unit/ocolire.test.ts'],
    'o': ['test/unit/ocolire.oracol.test.ts'],
}
