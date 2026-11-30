# Lista de otrăvuri a feliei 3.Cs (secțiunile orizontale ale unei plase și treptele ei; ADR 0342), 30.11.2026, alese de
# autor: vârful pe plan, sensul segmentelor, legarea pe muchii, sudura, curățarea, unirea nonzero, orientarea după adâncime,
# straturile, egalitatea a două straturi, consola (toleranța, golul), simplificarea dinaintea offsetului.
# Scoase după prima rulare, cu codul lor: V02 (segmentele întoarse toate: regula nonzero și orientarea după adâncime dau
# aceeași regiune), V03 (ordinea capetelor muchiei: fiecare punct al buclei îl dă un singur triunghi), V07 (triunghiul
# strâns de sudură: dă un segment de lungime zero, scos la curățare), V11 (buclele de arie neglijabilă: `normalizeaza` le lasă
# singură deoparte).
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


S = 'src/model3d/sectiuni.ts'
# din 3.Ct, lărgirea consolei (offsetul, simplificarea) stă în `consola.ts`, ca workerul vectorilor să nu aducă Cavalier; din
# 3.Cu-1, și consola însăși, judecată pe treptele vecine (`consolaIntre`): ancorele T01, T03 și T05 s-au mutat odată cu ea
C = 'src/model3d/consola.ts'

o('V01', S, 'const sus = id.map((q) => v[3 * q + 2]! >= z);', 'const sus = id.map((q) => v[3 * q + 2]! > z);', 'sect', 'vârful pe plan socotit sub el')
o('V04', S, 'if (urm?.includes(i)) break;\n      return null;', 'break;', 'sect', 'un lanț deschis închis cu forța')
o('V05', S, 'const SUDURA_RELATIVA = 1e-7;', 'const SUDURA_RELATIVA = 0;', 'sect', 'fără sudură')
o('V06', S, 'const SUDURA_RELATIVA = 1e-7;', 'const SUDURA_RELATIVA = 1e-2;', 'sect', 'sudura prea largă (strânge vârfuri adevărate)')
o('V08', S, 'if (d <= EPS_COLINIAR) { schimbat = true; continue; }', 'if (d < 0) { schimbat = true; continue; }', 'sect', 'vârfurile coliniare păstrate')
o('V09', S, "const r = normalizeaza(cai, { regula: 'nonzero' });", "const r = normalizeaza(cai, { regula: 'evenodd' });", 'sect', 'corpurile suprapuse citite par-impar (suprapunerea devine gaură)')
o('V10', S, 'return n % 2 === 0 ? t : inverseaza(t);', 'return t;', 'sect', 'golurile lăsate în sens trigonometric')
o('T01', S, 'Math.max(1, Math.ceil(H / o.strat - 1e-9))', 'Math.max(1, Math.floor(H / o.strat))', 'sect', 'ultimul strat, mai subțire, pierdut')
o('T02', S, 'z = (z0 + z1) / 2;', 'z = z0;', 'sect', 'stratul tăiat la baza lui, nu pe mijloc')
o('T03', C, '    if (sus.z0 > jos.z1 + 1e-9) return { ok: true, consola: { z, arie: sus.arie } };\n', '', 'sect', 'corpul de deasupra unui gol, fără consolă')
o('T04', S, 'aceeasi = u.arie - jos.arie <= EPS_ARIE && u.arie - s.arie <= EPS_ARIE;', 'aceeasi = u.arie - jos.arie <= EPS_ARIE;', 'sect', 'un strat mai mic socotit aceeași treaptă')
o('T05', C, 'if (ul.arie - arieLarga > EPS_ARIE) return { ok: true, consola: { z, arie: ul.arie - arieLarga } };', 'if (ul.arie - arieLarga > 1) return { ok: true, consola: { z, arie: ul.arie - arieLarga } };', 'sect', 'pragul consolei de 1 mm²')
o('T06', C, 'const larg = offsetFigura(contururi.map(simplifica), d);', 'const larg = offsetFigura(contururi.map(simplifica), 2 * d);', 'sect', 'toleranța dublată')
o('T07', S, 'if (aceeasi && ultima) ultima.z1 = z1;', 'if (aceeasi && ultima) ultima.z1 = z0;', 'sect', 'treapta oprită la baza ultimului strat')
o('T08', C, 'const EPS_SIMPLIFICARE = 0.002;', 'const EPS_SIMPLIFICARE = 0.5;', 'atelier', 'simplificarea care mănâncă din stratul de jos')
o('T09', S, 'if (identice(jos.contururi, s.contururi)) aceeasi = true;', 'if (jos.contururi.length === s.contururi.length) aceeasi = true;', 'sect', 'calea rapidă care socotește egale două straturi cu același număr de contururi')

SETURI = {
    'sect': ['test/unit/model3d.sectiuni.test.ts', 'test/unit/model3d.sectiuni.corpus.test.ts'],
    'sect2': ['test/unit/model3d.sectiuni.test.ts', 'test/unit/model3d.sectiuni.corpus.test.ts', 'test/unit/model3d.sectiuni.atelier.test.ts'],
    'atelier': ['test/unit/model3d.sectiuni.atelier.test.ts'],
}
for x in O:
    assert x['vechi'] != x['nou'], x['id']
