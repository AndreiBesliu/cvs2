# Lista de otrăvuri a feliilor 24.1↑a, 24.1↑b și 24.1↑c (ADR 0296, relieful ca STL sau OBJ, 21.12.2026), aleasă de autor după
# probe: plasa (triunghiurile din afară, eroarea adevărată și marginea ei de sus, urcarea în arbore, marginile comune ale
# dalelor, sensul fețelor, pereții, baza, plafonul, refuzurile), fișierele (STL, OBJ), cererea workerului și panoul. Se
# rulează cu `scripts/otravuri.py`, dintr-o clonă, după commit. o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată
# în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


P = 'src/relief/plasa.ts'
F = 'src/relief/fisierPlasa.ts'
W = 'src/jobs/calculRelief.ts'
A = 'src/app/reliefPlasa.ts'
U = 'src/app/ExportPlasaRelief.tsx'

o('P01', P, "    if (Math.min(ax, bx, cx) >= X || Math.min(ay, by, cy) >= Y) return 0;",
  "    if (!(ax <= X && ay <= Y) && !(bx <= X && by <= Y) && !(cx <= X && cy <= Y)) return 0;", 'unit',
  'un triunghi cu toate vârfurile afară e lăsat, deși acoperă colțul grilei: o gaură în colțul plasei')
o('P02', P, "        const e = sus <= tol ? sus : eroareAdevarata(h, S, ax, ay, bx, by, cx, cy, tol);",
  "        const e = sus <= tol ? sus : 0;", 'unit',
  'peste marginea de sus, triunghiul nu se mai judecă: rămâne întreg, oricât s-ar abate')
o('P03', P, "        if (copii > tol) { val[m] = Number.POSITIVE_INFINITY; continue; }\n", "", 'unit',
  'un copil care se împarte nu mai împarte părintele: joncțiuni în T, plasa nu mai e etanșă')
o('P04', P, "        if (ab > tol) return Number.POSITIVE_INFINITY;", "        if (ab > tol) return maxim;", 'unit',
  'abaterea peste toleranță e spusă ca cea de dinainte de ea: triunghiul rămâne întreg')
o('P05', P, "        const sus = Math.abs((h[ay * S + ax]! + h[by * S + bx]!) / 2 - h[m]!) + copii;",
  "        const sus = Math.abs((h[ay * S + ax]! + h[by * S + bx]!) / 2 - h[m]!);", 'unit',
  'marginea de sus uită abaterea copiilor: erorile se adună peste toleranță')
o('P06', P, "        if (cl === 1 || val[m]! > tol) { val[m] = Number.POSITIVE_INFINITY; continue; }",
  "        if (val[m]! > tol) { val[m] = Number.POSITIVE_INFINITY; continue; }", 'unit',
  'un triunghi peste marginea grilei se judecă cu punctele din afară: nu se desparte, deci lasă o gaură lângă margine')
o('P07', P, "    if (a[ia] === b[ib]) return false;\n    a[ia] = 1; b[ib] = 1;\n    return true;",
  "    return false;", 'unit',
  'marginile comune ale dalelor nu se mai unesc: găuri între dale')
o('P08', P, "    for (const d of murdare) { urca(d); schimbat = true; }", "    for (const d of murdare) { schimbat = d === null; }", 'unit',
  'după unirea marginilor, semnul nu mai urcă în arbore: joncțiuni în T lângă marginea dalei')
o('P09', P, "      if ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay) > 0) fete.pune(a, b, c); else fete.pune(a, c, b);",
  "      fete.pune(a, b, c);", 'unit',
  'fețele suprafeței nu se mai întorc în sens trigonometric: jumătate privesc în jos')
o('P10', P, "      fete.pune(a, N + b, b);", "      fete.pune(a, b, N + b);", 'unit',
  'pereții, în sens greșit: o muchie a două fețe în același sens')
o('P11', P, "    for (let k = 0; k < p.length; k++) fete.pune(centru, N + p[(k + 1) % p.length]!, N + p[k]!);",
  "    for (let k = 0; k < p.length; k++) fete.pune(centru, N + p[k]!, N + p[(k + 1) % p.length]!);", 'unit',
  'baza privește în sus, spre interiorul piesei')
o('P12', P, "    zBaza = zMin - o.baza;", "    zBaza = -o.baza;", 'unit',
  'baza stă sub planul zero, nu sub cel mai jos punct: un relief sub planul zero iese prin bază')
o('P13', P, "    for (let j = 1; j <= Y; j++) if (dreapta[j]) p.push(j * nx + X);", "    for (let j = 1; j < Y; j++) if (dreapta[j]) p.push(j * nx + X);", 'unit',
  'colțul din dreapta-sus lipsește din perimetru: o gaură în perete')
o('P14', P, "  if (fete.numar > plafon) return { ok: false, cod: 'prea-mare', triunghiuri: fete.numar };",
  "  if (fete.numar >= plafon) return { ok: false, cod: 'prea-mare', triunghiuri: fete.numar };", 'unit',
  'o plasă cât plafonul e refuzată')
o('P15', P, "  if (!(o.toleranta >= 0) || !Number.isFinite(o.toleranta)) return { ok: false, cod: 'toleranta' };",
  "  if (o.toleranta < 0) return { ok: false, cod: 'toleranta' };", 'unit',
  'o toleranță care nu e număr trece')
o('P16', P, "  out[0] = (i + 0.5) * p.celula;", "  out[0] = i * p.celula;", 'unit',
  'vârfurile nu mai stau în centrele celulelor, ci în colțurile lor')
o('F01', F, "    if (l > 0) { nx /= l; ny /= l; nz /= l; }\n", "", 'unit',
  'normala STL nu mai e unitară')
o('F02', F, "const ANTET_STL = 'cncvs2 relief, mm';", "const ANTET_STL = 'solid cncvs2 relief';", 'unit',
  'antetul STL binar începe cu „solid”: unele programe îl citesc ca STL text')
o('F03', F, "  const s = x.toFixed(4).replace(/\\.?0+$/, '');", "  const s = x.toFixed(2).replace(/\\.?0+$/, '');", 'unit',
  'coordonatele OBJ la 0,01 mm, nu la 0,0001')
o('F04', F, "  if (nume !== undefined && nume.trim() !== '') scrie(`# ${nume.replace(/[\\r\\n]+/g, ' ').trim()}\\n`);",
  "  if (nume !== undefined && nume.trim() !== '') scrie(`# ${nume}\\n`);", 'unit',
  'un rând nou din numele reliefului începe o linie a OBJ-ului')
o('F05', F, "    indice.set(k, indice.size + 1);", "    indice.set(k, indice.size);", 'unit',
  'indicii OBJ pornesc de la 0, nu de la 1')
o('W01', W, "  if (!r.ok) return { ok: false, cod: 'plasa', detaliu: r.cod === 'prea-mare' ? `prea-mare:${r.triunghiuri}` : r.cod };",
  "  if (!r.ok) return { ok: false, cod: 'plasa', detaliu: 'prea-mare' };", 'unit',
  'workerul nu mai spune de ce a refuzat plasa')
o('W02', W, "  const parti = c.fisier === 'stl' ? [stl(r.plasa)] : obj(r.plasa, c.nume);",
  "  const parti = c.fisier === 'stl' ? [stl(r.plasa)] : obj(r.plasa);", 'unit',
  'numele reliefului lipsește din OBJ')
o('A01', A, "  const m = /^prea-mare:(\\d+)$/.exec(detaliu);", "  const m = /^prea-mare:(\\d*)$/.exec(detaliu);", 'unit',
  'un refuz al plafonului fără număr e citit ca 0 triunghiuri, nu ca o greșeală')
o('A02', A, "    { tip: 'spre-plasa', nx: f.nx, ny: f.ny, celula: f.celula * scara, straturi, fisier: o.fisier, toleranta: o.toleranta, baza: o.baza, nume },",
  "    { tip: 'spre-plasa', nx: f.nx, ny: f.ny, celula: f.celula * 2, straturi, fisier: o.fisier, toleranta: o.toleranta, baza: o.baza, nume },", 'e2e',
  'fișierul nu mai are mărimea de pe foaie')
o('U01', U, "    const baza = c.inchisa ? citesteNumar(c.baza) : null;", "    const baza = citesteNumar(c.baza);", 'e2e',
  '„Doar suprafața” scrie tot o plasă cu bază')
o('U02', U, "toleranta: `0${virgula}02` }", "toleranta: `0${virgula}2` }", 'e2e',
  'toleranța implicită e 0,2 mm, nu 0,02')
o('U03', P, "      if (x0 + Math.max(ax, bx, cx) > X || y0 + Math.max(ay, by, cy) > Y) return;",
  "      if (x0 + Math.max(ax, bx, cx) > X || y0 + Math.max(ay, by, cy) > Y) return;\n"
  "      if (o.baza === null && x0 + Math.min(ax, bx, cx) > 0 && y0 + Math.min(ay, by, cy) > 0 && x0 + Math.max(ax, bx, cx) < X && y0 + Math.max(ay, by, cy) < Y) return;",
  'e2e', '24.1↑c: plasa deschisă pierde triunghiurile dinăuntru (o gaură în mijloc); proba veche, „cel puțin 4 muchii libere”, trecea')

SETURI = {'unit': ['test/unit/relief.plasa.test.ts']}
E2E = ['test/e2e/relief.plasa.spec.ts']
