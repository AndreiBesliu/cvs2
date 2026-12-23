# Lista de otrăvuri a feliei 17.A↑a (textura din freză, lucrarea pură; ADR 0307), 05.12.2026, alese de autor: raza tăieturii,
# rândurile, scobiturile (faza, capătul lipit, adâncimea scurtată, suprapunerea), forma scobiturii (arcul, V-ul), drumul (ridicarea,
# intrarea, zigzagul, Z-ul sigur la capăt), avansul pe coborâre, marginea „Înăuntru”, rândurile rotite și arcele. Fiecare trebuie
# prinsă de `test/unit/textura.test.ts` (valorile pe hârtie și oracolul simulării). Plus un martor, care trebuie să scape.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


T = 'src/cam/textura.ts'

o('T00', T, 'export const RIDICARE = 1;', 'export const RIDICARE = 1;\nconst NEFOLOSIT = 1;', 'textura', 'martorul (trebuie să scape)')
o('T01', T, 'export const ABATERE = 0.005;', 'export const ABATERE = 0.05;', 'textura', 'abaterea de 0,05: 6 segmente în loc de 16')
o('T02', T, ': -4 * d * u * (1 - u));', ': -3 * d * u * (1 - u));', 'textura', 'parabola mai puțin adâncă (3/4 din d)')
o('T03', T, 'export const RIDICARE = 1;', 'export const RIDICARE = 2;', 'textura', 'ridicarea de 2 mm între scobituri')
o('T04', T, 'const y = mY.lo + (k + 0.5) * dist;', 'const y = mY.lo + k * dist;', 'textura', 'primul rând pe margine, nu la jumătate de distanță')
o('T05', T, 'const n = Math.max(1, Math.ceil(H / p.pasLateral - EPS));', 'const n = Math.max(1, Math.floor(H / p.pasLateral + 1));', 'textura', 'un rând în plus')
o('T06', T, 'if (prima && !regulata) L *= 1 - aleator();', 'if (prima && !regulata) L *= 1;', 'textura', 'fără fază: rândurile aliniate')
o('T07', T, 'if (prima && !regulata) L *= 1 - aleator();', 'if (prima) L *= 1 - aleator();', 'textura', 'faza și pe textura regulată')
o('T08', T, '    if (e < b && b - e < Lmin / 2 - EPS) e = b;\n', '', 'textura', 'restul de sub L_min / 2 nu se mai lipește')
o('T09', T, '    if (lung >= Lmin / 2 - EPS) rez.push([s, e, d]);', '    rez.push([s, e, d]);', 'textura', 'și scobiturile sub L_min / 2')
o('T10', T, '(lung >= Lmin - EPS ? 1 : lung / Lmin)', '1', 'textura', 'capătul scurt la adâncimea întreagă')
o('T11', T, 's = Math.max(a, e - p.suprapunere * aleator());', 's = Math.max(a, e - 2 * p.suprapunere * aleator());', 'textura', 'suprapunerea până la 2·o_max')
o('T12', T, 's = Math.max(a, e - p.suprapunere * aleator());', 's = e - p.suprapunere * aleator();', 'textura', 'scobitura poate porni înaintea intervalului')
o('T13', T, "const raza = p.margine === 'inauntru' ? razaTaieturii(p.scula, p.adancime) : 0;", 'const raza = 0;', 'textura', '„Înăuntru” fără decalare: textura iese din desen')
o('T14', T, "if (f?.tip === 'bila') return d >= R ? R : Math.sqrt(2 * R * d - d * d);", "if (f?.tip === 'bila') return d >= R ? R : Math.sqrt(R * d);", 'textura', 'raza tăieturii bilei greșită')
o('T15', T, 'const avans = dz > EPS && (p.avans * dz) / l > p.avansPlonjare ? p.avansPlonjare : p.avans;', 'const avans = dz < -EPS && (p.avans * -dz) / l > p.avansPlonjare ? p.avansPlonjare : p.avans;', 'textura', 'plonjarea pe urcare, nu pe coborâre')
o('T16', T, "m.push({ tip: 'taiere', la: { Z: 0 }, avans: p.avansPlonjare });", "m.push({ tip: 'taiere', la: { Z: 0 }, avans: p.avans });", 'textura', 'intrarea pe față cu avansul de tăiere')
o('T17', T, 'const invers = k % 2 === 1;', 'const invers = false;', 'textura', 'fără zigzag')
o('T18', T, 'if (p.adancime > p.pas + EPS) {', 'if (p.adancime > 2 * p.pas + EPS) {', 'textura', 'adâncimea până la de două ori pasul')
o('T19', T, "      m.push({ tip: 'rapida', la: { Z: p.zSigur } });\n      z = p.zSigur;\n", '      z = RIDICARE;\n', 'textura', 'fără urcarea la Z sigur după interval')
# 3.Bs (23.12): mutată pe codul de azi (3c9afbd0a: arcul se taie pe bucăți monotone pe Y, cu vârful și fundul cercului puși doar
# dacă sunt pe arc). Fără limita baleiajului, bucățile trec de capătul arcului: dreapta e tăiată și în afara lui.
o('T20', T, '        if (r > 0 && r < tot) pct.push(', '        if (r > 0) pct.push(', 'textura', 'arcul taie dreapta și în afara lui')
o('T21', T, 'const lume = (x: number, y: number): Punct => ({ x: x * cs - y * sn, y: x * sn + y * cs });', 'const lume = (x: number, y: number): Punct => ({ x: x * cs - y * sn, y: -x * sn + y * cs });', 'textura', 'rotirea înapoi greșită')
o('T22', T, 'taie(lume((x0 + x1) / 2, r.y), -d);', 'taie(lume((x0 + x1) / 2, r.y), -d / 2);', 'textura', 'V-ul la jumătate de adâncime')
o('T23', T, 'const N = 2 * Math.ceil(Math.sqrt(d / ABATERE) / 2);', 'const N = Math.ceil(Math.sqrt(d / ABATERE));', 'textura', 'N impar: mijlocul nu e atins')
o('T24', T, 'const d = (p.adancimeMin + (p.adancime - p.adancimeMin) * aleator())', 'const d = (p.adancime * aleator())', 'textura', 'adâncimea sub minimă')

SETURI = {
    'textura': ['test/unit/textura.test.ts'],
}
