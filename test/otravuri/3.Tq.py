# Lista de otrăvuri a feliei 3.Tq (elicea în atelierul Easy 3Draw, ADR 0282), 23.11.2026, alese de autor: cotele din parametri
# (`eliceCote`: implicitele, marginile plajei, unghiul paletei răsucite și al celei plate, consola), secțiunea (`sectiuneElice`:
# săgeata și sensul ei, grosimea, profilul de aripă cu muchia de atac și grosimea lui cea mai mică), paleta (`elice`: stațiile,
# rădăcina din butuc, formele, coarda cea mai mică la vârf, limita corzii pe secțiunea reală, muchia de jos pe masă, așezarea
# pe cilindru, paletele împărțite pe cerc, sensul), butucul (raza, înălțimea, cât cere paleta la rădăcină, gaura), conul (dacă,
# cât de înalt, așezat în butuc), avertismentele; atelierul (fila și galeria, implicitele editorului, numele piesei, textul
# elicei, „Ca LEGO” cu cotele și sensul fiecărei piese, alegerile, câmpurile cu plaja și rotunjirea lor, „Fă perechea”,
# redesenarea editorului cât omul scrie într-un câmp), pictograma și traducerea. Textele fără diacritice rămase în română se văd doar în cvs2, în engleză: lista lor e `3.Tq-en.py`.
# Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă, după commit; setul „e2e” e
# `test/e2e/trenulet.elice.spec.ts` (pagina de sine stătătoare a planificatorului, din aceleași surse).
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
#
# Lăsată afară, ca echivalentă (rulată pe 0d027c5: scăpată, 12 / 12):
# - `c = Math.max(t, c * U / lat * 0.995)` fără `Math.max(t, …)`: cu cel mult 8 palete pe butucul de r 3,6, pasul dintre palete e
#   cel puțin 0,85 · 2π · 3,6 / 8 = 2,40 mm, iar secțiunea cu coarda cât grosimea (1,2) e lată de cel mult 1,2 · √2 + săgeata =
#   1,75 mm: coarda nu ajunge niciodată la grosime (garda rămâne, pentru o plajă mai largă a paletelor).
# Două pe care le socotisem echivalente nu erau (X01, X02, mai jos): rulate, una era prinsă deja, iar cealaltă a cerut proba ei
# (garda radicalului ține plasa întreagă la 99 dintre diametrele din 0,1 în 0,1 mm).
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


E = 'extensii/trenulet/sursa/lego/lego.ts'
A = 'extensii/trenulet/sursa/planificator/atelier.ts'
T = 'extensii/trenulet/sursa/planificator/texte.en.json'
K = '  const ELICE = { butucR: 4, butucH: 8, tRad: 1.2, tVarf: 0.8, sageata: 0.04, radacina: 0.6, umplere: 0.85, statii: 28, perSuprafata: 12, con: 1.3 };'
# 3.Bs (23.12): rândurile de azi ale câmpurilor din `eliceCote` (7b6a82ede: fiecare câmp trece prin `campElice(avert, v, a, b,
# implicit, text, rot)`, cu textul marginii lângă el), întoarcerea cotelor (609d1e5ab: și grosimile) și apelul secțiunii paletei
# în `elice` (769112743: coarda strânsă de `sectiunePaleta`, comună cu elicea de barcă și cu rotorul)
ZL = 'const z = campElice(avert, d.palete, 2, 8, 3, x => tr`O elice are între 2 și 8 palete: am făcut-o cu ${x}.`, Math.round);'
DL = 'const D = campElice(avert, d.diametru, 20, 200, 72, x => tr`Diametrul unei elice e între 20 și 200 mm: am făcut-o de ${x} mm.`), R = D / 2;'
PL = 'const pd = campElice(avert, d.pas, 0.3, 1.5, 0.7, x => tr`Pasul unei elice e între 0,3 și 1,5 × diametrul: am făcut-o cu ${x}.`), P = pd * D;'
LL = 'const lat = campElice(avert, d.latime, 15, 60, 30, x => tr`Lățimea paletei unei elice e între 15 și 60 % din rază: am făcut-o de ${x} %.`);'
CR = 'bRad: beta(ELICE.butucR), bVarf: beta(R), consola: 0.2 / Math.tan(beta(R)), tRad, tVarf, avert };'
SP = 'const sec = sectiunePaleta(cc => sectiuneElice(cc, t, profil), b, Math.max(x >= 0.5 ? 2.5 * t : t, cmax * g), ELICE.umplere * 2 * Math.PI * r / z, t, 8);'

# Cotele din parametri: `eliceCote` (unitare).
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C01', E, ZL, ZL.replace('d.palete, 2, 8, 3, x', 'd.palete, 2, 8, 4, x'), 'elice',
  'elicea implicită cu 4 palete')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C02', E, ZL, ZL.replace('d.palete, 2, 8, 3, x', 'd.palete, 2, 9, 3, x'), 'elice',
  '9 palete (pe butucul Ø8 nu mai au loc)')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C03', E, ZL, ZL.replace('d.palete, 2, 8, 3, x', 'd.palete, 1, 8, 3, x'), 'elice',
  'o singură paletă (neechilibrată)')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C04', E, ZL, ZL.replace('Math.round);', 'Math.floor);'), 'elice',
  'paletele tăiate la întreg, nu rotunjite')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C05', E, DL, DL.replace('d.diametru, 20, 200, 72,', 'd.diametru, 20, 200, 64,'), 'elice',
  'diametrul implicit, 64')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C06', E, DL, DL.replace('d.diametru, 20, 200, 72,', 'd.diametru, 20, 220, 72,'), 'elice',
  'diametrul până la 220 (cât masa imprimantei)')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C07', E, DL, DL.replace('d.diametru, 20, 200, 72,', 'd.diametru, 10, 200, 72,'), 'elice',
  'diametrul de la 10 (palete de 1 mm pe butucul Ø8)')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C08', E, PL, PL.replace('d.pas, 0.3, 1.5, 0.7,', 'd.pas, 0.3, 1.5, 0.8,'), 'elice',
  'pasul implicit, 0,8')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C09', E, PL, PL.replace('d.pas, 0.3, 1.5, 0.7,', 'd.pas, 0.3, 2, 0.7,'), 'elice',
  'pasul până la 2')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C10', E, PL, PL.replace('d.pas, 0.3, 1.5, 0.7,', 'd.pas, 0.2, 1.5, 0.7,'), 'elice',
  'pasul de la 0,2 (paleta culcată, consola de 3 mm pe strat)')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C11', E, PL, PL.replace('P = pd * D;', 'P = pd * R;'), 'elice',
  'pasul față de rază, nu față de diametru')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C12', E, LL, LL.replace('d.latime, 15, 60, 30,', 'd.latime, 15, 60, 35,'), 'elice', 'lățimea implicită, 35 %')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C13', E, LL, LL.replace('d.latime, 15, 60, 30,', 'd.latime, 15, 70, 30,'), 'elice', 'lățimea până la 70 %')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei trec prin `campElice`, cu plaja și implicitul ca argumente)
o('C14', E, LL, LL.replace('d.latime, 15, 60, 30,', 'd.latime, 10, 60, 30,'), 'elice', 'lățimea de la 10 %')
o('C15', E, 'const plata = d.paleta === "plata", b70 = Math.atan(P / (2 * Math.PI * 0.7 * R));',
  'const plata = d.paleta !== "plata", b70 = Math.atan(P / (2 * Math.PI * 0.7 * R));', 'elice', 'paleta plată și cea răsucită, pe dos')
o('C16', E, 'const plata = d.paleta === "plata", b70 = Math.atan(P / (2 * Math.PI * 0.7 * R));',
  'const plata = d.paleta === "plata", b70 = Math.atan(P / (2 * Math.PI * 0.75 * R));', 'elice', 'paleta plată, cu unghiul de la 75 % din rază')
o('C17', E, 'const beta = (r: number) => (plata ? b70 : Math.atan(P / (2 * Math.PI * r)));', 'const beta = (r: number) => (plata ? b70 : Math.atan(P / (Math.PI * r)));', 'elice',
  'unghiul paletei răsucite, cu pasul dublu')
# 3.Bs (23.12): mutată pe codul de azi (609d1e5ab: cotele întorc și grosimile paletei, `tRad, tVarf`, înaintea textelor)
o('C18', E, CR, CR.replace('bRad: beta(ELICE.butucR),', 'bRad: beta(R),'), 'elice',
  'unghiul de lângă butuc, cel de la vârf')
# 3.Bs (23.12): mutată pe codul de azi (609d1e5ab: cotele întorc și grosimile paletei, `tRad, tVarf`, înaintea textelor)
o('C19', E, CR, CR.replace('consola: 0.2 / Math.tan', 'consola: 0.2 * Math.tan'), 'elice',
  'consola la vârf, pe dos (0,2 · tan β)')
# 3.Bs (23.12): mutată pe codul de azi (609d1e5ab: cotele întorc și grosimile paletei, `tRad, tVarf`, înaintea textelor)
o('C20', E, CR, CR.replace('consola: 0.2 / Math.tan', 'consola: 0.3 / Math.tan'), 'elice',
  'consola pe strat de 0,3')

# Secțiunea: `sectiuneElice` (unitare).
o('S01', E, '        yc = 4 * ELICE.sageata * x * (1 - x) * c;', '        yc = -4 * ELICE.sageata * x * (1 - x) * c;', 'elice', 'placa bombată în jos (fața de aspirație pe dos)')
o('S02', E, K, K.replace('sageata: 0.04,', 'sageata: 0.08,'), 'elice', 'săgeata plăcii, 8 % din coardă')
o('S03', E, '        yc = 4 * ELICE.sageata * x * (1 - x) * c;\n        ht = t / 2;', '        yc = 4 * ELICE.sageata * x * (1 - x) * c;\n        ht = t / 4;', 'elice',
  'placa groasă cât o linie de duză (jumătate)')
o('S04', E, K, K.replace('tRad: 1.2,', 'tRad: 1.0,'), 'elice', 'grosimea la rădăcină, 1,0')
o('S05', E, K, K.replace('tVarf: 0.8,', 'tVarf: 0.6,'), 'elice', 'grosimea la vârf, 0,6 (sub două linii de duză)')
o('S06', E, '      if (profil === "aripa") {', '      if (profil !== "aripa") {', 'elice', 'placa și profilul de aripă, pe dos')
o('S07', E, 'const xa = 1 - x, m = 0.04, p = 0.4;', 'const xa = x, m = 0.04, p = 0.4;', 'elice', 'profilul de aripă cu muchia de atac în spate')
o('S08', E, 'const xa = 1 - x, m = 0.04, p = 0.4;', 'const xa = 1 - x, m = 0.02, p = 0.4;', 'elice', 'profilul de aripă cu săgeata de 2 %')
o('S09', E, 'const xa = 1 - x, m = 0.04, p = 0.4;', 'const xa = 1 - x, m = 0.04, p = 0.5;', 'elice', 'profilul de aripă cu săgeata la mijlocul corzii')
o('S10', E, 'ht = Math.max(5 * 0.12 * (0.2969', 'ht = Math.max(5 * 0.09 * (0.2969', 'elice', 'profilul de aripă gros de 9 %')
o('S11', E, '0.2843 * xa ** 3 - 0.1036 * xa ** 4) * c, t / 2);', '0.2843 * xa ** 3 - 0.1036 * xa ** 4) * c, t / 4);', 'elice',
  'profilul de aripă subțiat la muchii sub două linii de duză')
o('S12', E, "      sus.push([u, yc + ht]); jos.push([u, yc - ht]);", "      sus.push([u, yc + ht]); jos.push([u, yc - 2 * ht]);", 'elice', 'fața de jos, la o grosime întreagă sub linia de mijloc')

# Paleta: `elice` (unitare).
o('P01', E, K, K.replace('statii: 28,', 'statii: 14,'), 'elice', 'jumătate din secțiuni (paleta răsucită, din fețe late)')
o('P02', E, 'cmax = q.lat / 100 * R, N = ELICE.statii, r0 = rh - 0.4;', 'cmax = q.lat / 100 * R, N = ELICE.statii, r0 = rh + 0.4;', 'elice',
  'rădăcina paletei la 0,4 mm de butuc (paletele, desprinse)')
o('P03', E, 'cmax = q.lat / 100 * R, N = ELICE.statii, r0 = rh - 0.4;', 'cmax = q.lat / 100 * D0, N = ELICE.statii, r0 = rh - 0.4;'.replace('D0', '2 * R'), 'elice',
  'lățimea, procent din diametru')
o('P04', E, 'const r = r0 + (R - r0) * i / N, x = Math.max(0, (r - rh) / (R - rh)), b = q.beta(r);',
  'const r = r0 + (R - r0) * i / N, x = Math.max(0, (r - rh) / R), b = q.beta(r);', 'elice', 'locul pe paletă, față de rază (vârful nu mai e la 100 %)')
o('P05', E, 'forma === "ingust" ? 1 - 0.5 * x :', 'forma === "ingust" ? 1 - 0.7 * x :', 'elice', 'îngustata, la 30 % la vârf')
o('P06', E, '(x <= 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - ((x - 0.55) / 0.45) ** 2)));', '(x <= 0.45 ? 1 : Math.sqrt(Math.max(0, 1 - ((x - 0.55) / 0.45) ** 2)));', 'elice',
  'rotunjita începe la 45 % (un prag în coardă)')
o('P07', E, '(x <= 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - ((x - 0.55) / 0.45) ** 2)));', '(x <= 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - (x - 0.55) / 0.45)));', 'elice',
  'rotunjita, parabolică în loc de eliptică')
o('P08', E, 'let g = forma === "drept" ? 1 :', 'let g = forma !== "drept" ? 1 :', 'elice', 'forma dreaptă, pe dos')
o('P09', E, K, K.replace('radacina: 0.6,', 'radacina: 0.8,'), 'elice', 'rădăcina, 80 % din coardă')
o('P10', E, 'g *= ELICE.radacina + (1 - ELICE.radacina) * Math.min(1, x / 0.25);', 'g *= ELICE.radacina + (1 - ELICE.radacina) * Math.min(1, x / 0.5);', 'elice',
  'rădăcina se lărgește pe jumătate din paletă')
# 3.Bs (23.12): mutată pe codul de azi (609d1e5ab: grosimile paletei vin din cote, `q.tRad`, `q.tVarf`, îngroșate peste Ø80)
o('P11', E, 'const t = q.tRad - (q.tRad - q.tVarf) * x;', 'const t = q.tRad - (q.tRad - q.tVarf) * x * x;', 'elice',
  'grosimea scade pătratic spre vârf')
# 3.Bs (23.12): mutată pe codul de azi (769112743: coarda strânsă de `sectiunePaleta`, cu coarda de pornire, pasul dintre palete și numărul pașilor ca argumente)
o('P12', E, SP, SP.replace('x >= 0.5 ? 2.5 * t : t', 'x >= 0.5 ? 1.5 * t : t'), 'elice',
  'vârful rotunjitei, strâns la 1,5 grosimi')
# 3.Bs (23.12): mutată pe codul de azi (769112743: coarda strânsă de `sectiunePaleta`, cu coarda de pornire, pasul dintre palete și numărul pașilor ca argumente)
o('P13', E, SP, SP.replace('cmax * g),', 'cmax),'), 'elice',
  'coarda fără formă (toate paletele drepte, cu rădăcina lată)')
o('P14', E, K, K.replace('umplere: 0.85,', 'umplere: 1.0,'), 'elice', 'paletele umplu tot pasul (se ating la butuc)')
# 3.Bs (23.12): mutată pe codul de azi (769112743: coarda strânsă de `sectiunePaleta`, cu coarda de pornire, pasul dintre palete și numărul pașilor ca argumente)
o('P15', E, SP, SP.replace('Math.PI * r / z, t, 8);', 'Math.PI * r / (z - 1), t, 8);'), 'elice', 'pasul dintre palete, socotit cu o paletă mai puțin')
# 3.Bs (23.12): mutată pe codul de azi (769112743: bucla care strânge coarda e în `sectiunePaleta`, comună cu elicea de barcă și cu rotorul; condiția ei, pe lățimea pe cerc)
o('P16', E, 'for (let k = 0; k < pasi && latimePeCerc(sec) > U; k++)', 'for (let k = 0; k < pasi && c * Math.cos(b) > U; k++)', 'elice',
  'limita corzii, doar pe coarda proiectată (fără grosimea secțiunii)')
# 3.Bs (23.12): mutată pe codul de azi (769112743: numărul pașilor care strâng coarda e argumentul `pasi` al lui `sectiunePaleta`, 8 la elice)
o('P17', E, SP, SP.replace('Math.PI * r / z, t, 8);', 'Math.PI * r / z, t, 0);'), 'elice', 'coarda nelimitată (paletele late se întrepătrund)')
# 3.Bs (23.12): mutată pe codul de azi (769112743: rotirea secțiunii cu β e în `sectiunePaleta`, comună cu elicea de barcă și cu rotorul)
o('P18', E, '[(u - cc / 2) * Math.cos(b) - v * Math.sin(b), (u - cc / 2) * Math.sin(b) + v * Math.cos(b)]);',
  '[(u - cc / 2) * Math.cos(b) + v * Math.sin(b), (u - cc / 2) * Math.sin(b) + v * Math.cos(b)]);', 'elice', 'secțiunea forfecată, nu rotită (grosimea se strică)')
o('P19', E, 'return { r, sec: sec.map(([s, h]): P2 => [s, h - zmin]) };\n    });\n    const hRad', 'return { r, sec: sec.map(([s, h]): P2 => [s, h]) };\n    });\n    const hRad', 'elice',
  'secțiunile rămân centrate pe coardă (jumătate din paletă sub masă)')
o('P20', E, 'const zmin = Math.min(...sec.map(p => p[1]));\n      return { r, sec: sec.map(([s, h]): P2 => [s, h - zmin]) };', 'const zmin = Math.min(...sec.map(p => p[1])) - 0.3;\n      return { r, sec: sec.map(([s, h]): P2 => [s, h - zmin]) };', 'elice', 'paleta la 0,3 mm deasupra mesei (în aer)')
o('P21', E, 'const th = 2 * Math.PI * k / z;\n      const p3 = (st: StatieElice, [s, h]: P2): P3 => { const f = st.rot ? th + semn * (s / st.r + st.rot) : th + semn * s / st.r;',
  'const th = Math.PI * k / z;\n      const p3 = (st: StatieElice, [s, h]: P2): P3 => { const f = st.rot ? th + semn * (s / st.r + st.rot) : th + semn * s / st.r;', 'elice', 'paletele înghesuite pe jumătate de cerc')
o('P22', E, 'const p3 = (st: StatieElice, [s, h]: P2): P3 => { const f = st.rot ? th + semn * (s / st.r + st.rot) : th + semn * s / st.r;', 'const p3 = (st: StatieElice, [s, h]: P2): P3 => { const f = st.rot ? th + semn * (s / st.r + st.rot) : th + semn * s / (st.r + 1);', 'elice',
  'coarda așezată pe un cilindru mai mare cu 1 mm (unghiul paletei, altul)')
o('P23', E, 'const semn = d.sens === "stanga" ? -1 : 1,', 'const semn = d.sens === "stanga" ? 1 : -1,', 'elice', 'dreapta și stânga, pe dos')
o('P24', E, 'const semn = d.sens === "stanga" ? -1 : 1,', 'const semn = d.sens === "stanga" ? 1 : 1,', 'elice', 'stânga e tot dreapta (perechea, două elice la fel)')
o('P25', E, 'const forma = d.forma === "drept" || d.forma === "ingust" ? d.forma : "rot", profil = d.profil === "aripa" ? "aripa" : "placa";',
  'const forma = d.forma === "drept" || d.forma === "ingust" ? d.forma : "rot", profil = d.profil === "aripa" ? "placa" : "placa";', 'elice', 'profilul de aripă nu se face')
o('P26', E, 'const forma = d.forma === "drept" || d.forma === "ingust" ? d.forma : "rot", profil',
  'const forma = d.forma === "drept" ? d.forma : "rot", profil', 'elice', 'forma îngustată nu se face')

# Butucul, gaura și conul (unitare).
o('B01', E, K, K.replace('butucR: 4,', 'butucR: 5,'), 'elice', 'butucul Ø10 (nu ca la LEGO)')
o('B02', E, K, K.replace('butucH: 8,', 'butucH: 7,'), 'elice', 'butucul înalt de 7 (sub un știft)')
o('B03', E, 'const Hh = Math.max(ELICE.butucH, Math.ceil(hRad * 10) / 10);', 'const Hh = ELICE.butucH;', 'elice', 'butucul nu urcă odată cu rădăcina paletei')
o('B04', E, 'const hRad = Math.max(...statii.filter(st => st.r <= rh + 0.5)', 'const hRad = Math.max(...statii.filter(st => st.r <= rh + 5)', 'elice',
  'butucul, înalt cât paleta de la 5 mm de el')
o('B05', E, 'const hRad = Math.max(...statii.filter(st => st.r <= rh + 0.5)', 'const hRad = Math.max(...statii.filter(st => st.r <= rh - 0.5)', 'elice',
  'nicio secțiune la butuc (înălțimea lui, fără paletă)')
o('B06', E, 'const G = fel === "b" ? { g: [cerc(0, 0, ef().baraGauraD / 2)] }', 'const G = fel === "b" ? { g: [cerc(0, 0, ef().gauraD / 2)] }', 'elice',
  'gaura pentru bară, cât cea de știft')
o('B07', E, 'const fel = gaura === "b" || gaura === "r" || gaura === "nu" ? gaura : "x";', 'const fel = gaura === "b" || gaura === "nu" ? gaura : "x";', 'elice',
  'gaura rotundă devine gaură de ax')
o('B08', E, 'return { tri: prismaGauri(cerc(0, 0, rh), G.g, 0, Hh), prinderi };', 'return { tri: prismaGauri(cerc(0, 0, rh), G.g, 0.2, Hh), prinderi };', 'elice',
  'butucul la 0,2 mm deasupra mesei')
o('B09', E, 'tri.push(...butuc.tri);\n    if (d.con === "da") {', 'tri.push(...butuc.tri);\n    if (d.con !== "da") {', 'elice',
  'conul, pe dos (elicea implicită are con)')
o('B10', E, K, K.replace('con: 1.3 }', 'con: 1.0 }'), 'elice', 'conul înalt cât raza butucului')
o('B11', E, 'const n = N_CERC, z0 = Hh - 0.1, zv = Hh + ELICE.con * rh, con: Tri[] = [];', 'const n = N_CERC, z0 = Hh + 0.1, zv = Hh + ELICE.con * rh, con: Tri[] = [];', 'elice',
  'conul la 0,1 mm deasupra butucului (desprins)')
o('B12', E, 'const n = N_CERC, z0 = Hh - 0.1, zv = Hh + ELICE.con * rh, con: Tri[] = [];', 'const n = N_CERC, z0 = Hh - 0.1, zv = Hh + ELICE.con * rh * 2, con: Tri[] = [];', 'elice',
  'conul de două ori mai înalt')

# Două pe care le socotisem echivalente, rulate ca să se vadă (unitare).
o('X01', E, K, K.replace('perSuprafata: 12,', 'perSuprafata: 10,'), 'elice', 'secțiunea din 10 bucăți pe față, nu 12 (plasa mai rară pe coardă)')
o('X02', E, '(x <= 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - ((x - 0.55) / 0.45) ** 2)));', '(x <= 0.55 ? 1 : Math.sqrt(1 - ((x - 0.55) / 0.45) ** 2));', 'elice',
  'rotunjita, fără garda radicalului (la vârf, un rest de rotunjire negativ ar da NaN)')

# Avertismentele (unitare).
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: avertismentele nu se mai scriu în `elice` după cote: le pune `campElice` în `avert`, cu textul fiecărui câmp lângă el)
o('V01', E, ZL, ZL.replace('campElice(avert, d.palete', 'campElice([], d.palete'), 'elice',
  'paletele în afara plajei, nespuse')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: avertismentele nu se mai scriu în `elice` după cote: le pune `campElice` în `avert`, cu textul fiecărui câmp lângă el)
o('V02', E, DL, DL.replace('campElice(avert, d.diametru', 'campElice([], d.diametru'), 'elice',
  'diametrul în afara plajei, nespus')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: textul paletelor primește valoarea făcută, `x`, de la `campElice`)
o('V03', E, ZL, ZL.replace('am făcut-o cu ${x}.`', 'am făcut-o cu ${d.palete}.`'), 'elice',
  'avertismentul spune paletele cerute, nu cele făcute')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: textul diametrului primește valoarea făcută, `x`, de la `campElice`)
o('V04', E, DL, DL.replace('am făcut-o de ${x} mm.`', 'am făcut-o de ${+x / 2} mm.`'), 'elice',
  'avertismentul spune raza')
o('V05', E, 'conicaDubla, senila, elice, eliceBarca, ventilator, roataPalete,', 'conicaDubla, senila, eliceBarca, ventilator, roataPalete,', 'elice', 'elicea scoasă din tipurile motorului')

# Atelierul (e2e).
o('E01', A, '    ["propulsie", "Elice", [["elice", "Elice"],', '    ["roti2", "Elice", [["elice", "Elice"],', 'e2e', 'fila Elice, cu altă cheie (familia `propulsie` lipsește)')
o('E02', A, 'elice: { palete: 3, diametru: 72, pas: 0.7, latime: 30, forma: "rot",', 'elice: { palete: 4, diametru: 72, pas: 0.7, latime: 30, forma: "rot",', 'e2e', 'editorul pornește cu 4 palete')
o('E03', A, 'elice: { palete: 3, diametru: 72, pas: 0.7, latime: 30, forma: "rot",', 'elice: { palete: 3, diametru: 72, pas: 0.7, latime: 35, forma: "rot",', 'e2e', 'editorul pornește cu lățimea 35 %')
o('E04', A, 'forma: "rot", paleta: "rasucita", profil: "placa", sens: "dreapta", gaura: "x", con: "nu" },',
  'forma: "drept", paleta: "rasucita", profil: "placa", sens: "dreapta", gaura: "x", con: "nu" },', 'e2e', 'editorul pornește cu paleta dreaptă')
o('E05', A, 'forma: "rot", paleta: "rasucita", profil: "placa", sens: "dreapta", gaura: "x", con: "nu" },',
  'forma: "rot", paleta: "rasucita", profil: "aripa", sens: "dreapta", gaura: "x", con: "nu" },', 'e2e', 'editorul pornește cu profilul de aripă')
o('E06', A, 'const pl = d.paleta === "plata" ? tr(", plată") : "", s = d.sens === "stanga" ? tr(", stânga") : "",',
  'const pl = d.paleta === "plata" ? tr(", plată") : "", s = d.sens === "dreapta" ? tr(", stânga") : "",', 'e2e', 'numele: „stânga” la elicea pe dreapta')
o('E07', A, 'const pl = d.paleta === "plata" ? tr(", plată") : "", s = d.sens === "stanga" ? tr(", stânga") : "",',
  'const pl = "", s = d.sens === "stanga" ? tr(", stânga") : "",', 'e2e', 'numele nu spune paleta plată')
o('E08', A, 'const g = d.gaura === "r" ? tr(", gaură rotundă") : d.gaura === "b" ? tr(", pentru bară") : d.gaura === "nu" ? tr(", fără gaură") : "";\n      const pl',
  'const g = d.gaura === "r" ? tr(", gaură rotundă") : d.gaura === "nu" ? tr(", fără gaură") : "";\n      const pl', 'e2e', 'numele nu spune gaura pentru bară')
o('E09', A, 'return tr`Elice Ø${fmt(d.diametru ?? 72, 1)} cu ${d.palete ?? 3} palete, pasul ${fmt(d.pas ?? 0.7, 2)}${pl}${s}${g}${c}`;',
  'return tr`Elice Ø${fmt(d.diametru ?? 72, 0)} cu ${d.palete ?? 3} palete, pasul ${fmt(d.pas ?? 0.7, 2)}${pl}${s}${g}${c}`;', 'e2e', 'numele: diametrul fără zecimală')
o('E10', A, 'return tr`Elice Ø${fmt(d.diametru ?? 72, 1)} cu ${d.palete ?? 3} palete, pasul ${fmt(d.pas ?? 0.7, 2)}${pl}${s}${g}${c}`;',
  'return tr`Elice Ø${fmt(d.diametru ?? 72, 1)} cu ${d.palete ?? 3} palete, pasul ${fmt(d.pas ?? 0.7, 1)}${pl}${s}${g}${c}`;', 'e2e', 'numele: pasul cu o zecimală')
o('E11', A, 'c = d.con === "da" ? tr(", cu con") : "";\n      return tr`Elice', 'c = "";\n      return tr`Elice', 'e2e', 'numele nu spune conul')
o('E12', A, 'const c = Lego.eliceCote(p), g = (x: number) => fmt(x * 180 / Math.PI, 0);', 'const c = Lego.eliceCote(p), g = (x: number) => fmt(x * 180 / Math.PI, 1);', 'e2e',
  'textul elicei: unghiurile cu zecimală')
o('E13', A, 'const paleta = c.plata ? tr`Paleta plată, la ${g(c.bVarf)}° de la butuc la vârf, ca la LEGO.`', 'const paleta = !c.plata ? tr`Paleta plată, la ${g(c.bVarf)}° de la butuc la vârf, ca la LEGO.`', 'e2e',
  'textul elicei: plata și răsucita, pe dos')
o('E14', A, 'tr`Paleta răsucită: ${g(c.bRad)}° lângă butuc, ${g(c.bVarf)}° la vârf.`;', 'tr`Paleta răsucită: ${g(c.bVarf)}° lângă butuc, ${g(c.bRad)}° la vârf.`;', 'e2e',
  'textul elicei: unghiurile de la butuc și de la vârf, inversate')
# 3.Bs (23.12): mutată pe codul de azi (609d1e5ab: textul elicei spune la urmă și grosimea paletei peste Ø80, `textGrosime(c)`)
o('E15', A, 'return tr`Pasul ${fmt(c.P, 0)} mm (${fmt(c.pd, 2)} × diametrul).` + " " + paleta + textGrosime(c);',
  'return tr`Pasul ${fmt(c.D, 0)} mm (${fmt(c.pd, 2)} × diametrul).` + " " + paleta + textGrosime(c);', 'e2e',
  'textul elicei: diametrul în locul pasului')
# E16 (consola la milimetru) a plecat cu textul consolei, în paragraful tipăririi (felia 3.Cm-2; otrăvurile lui, în 3.Cm-2.py)
# 3.Bs (23.12): mutată pe codul de azi (609d1e5ab: textul elicei spune la urmă și grosimea paletei peste Ø80, `textGrosime(c)`)
o('E16', A, '× diametrul).` + " " + paleta + textGrosime(c);', '× diametrul).` + textGrosime(c);', 'e2e', 'textul elicei fără paleta (unghiurile)')
L1 = '    "6041": { palete: 3, diametru: 27.4, pas: 0.93, latime: 60, forma: "drept", paleta: "plata", sens: "stanga", gaura: "x" },'
L2 = '    "92842": { palete: 3, diametru: 43.1, pas: 0.59, latime: 29, forma: "drept", paleta: "plata", sens: "dreapta", gaura: "r" },'
L3 = '    "15790": { palete: 3, diametru: 73.9, pas: 0.59, latime: 25, forma: "drept", paleta: "plata", sens: "dreapta", gaura: "r" },'
o('L01', A, L1, L1.replace('diametru: 27.4', 'diametru: 30.2'), 'e2e', '„Ca LEGO 6041” cu diametrul măsurat față de centrul cutiei (30,2)')
o('L02', A, L1, L1.replace('sens: "stanga"', 'sens: "dreapta"'), 'e2e', '„Ca LEGO 6041” pe dreapta (piesa LEGO e pe stânga)')
o('L03', A, L1, L1.replace(' sens: "stanga",', ''), 'e2e', '„Ca LEGO 6041” fără sens (rămâne cel de dinainte)')
o('L04', A, L1, L1.replace('pas: 0.93', 'pas: 0.9'), 'e2e', '„Ca LEGO 6041” cu pasul 0,9')
o('L05', A, L1, L1.replace('latime: 60', 'latime: 55'), 'e2e', '„Ca LEGO 6041” cu lățimea 55 %')
o('L06', A, L1, L1.replace('gaura: "x"', 'gaura: "r"'), 'e2e', '„Ca LEGO 6041” cu gaură rotundă (piesa are gaură de ax)')
o('L07', A, L2, L2.replace('diametru: 43.1', 'diametru: 48.5'), 'e2e', '„Ca LEGO 92842” cu diametrul măsurat față de centrul cutiei (48,5)')
o('L08', A, L2, L2.replace('pas: 0.59', 'pas: 0.55'), 'e2e', '„Ca LEGO 92842” cu pasul 0,55')
o('L09', A, L2, L2.replace('latime: 29', 'latime: 25'), 'e2e', '„Ca LEGO 92842” cu lățimea 25 %')
o('L10', A, L2, L2.replace(' sens: "dreapta",', ''), 'e2e', '„Ca LEGO 92842” fără sens (după 6041, rămâne pe stânga)')
o('L11', A, L2, L2.replace('gaura: "r"', 'gaura: "x"'), 'e2e', '„Ca LEGO 92842” cu gaură de ax')
o('L12', A, L3, L3.replace('diametru: 73.9', 'diametru: 83.3'), 'e2e', '„Ca LEGO 15790” cu diametrul măsurat față de centrul cutiei (83,3)')
o('L13', A, L3, L3.replace('pas: 0.59', 'pas: 0.55'), 'e2e', '„Ca LEGO 15790” cu pasul 0,55 (14°, nu 15°)')
o('L14', A, L3, L3.replace('latime: 25', 'latime: 29'), 'e2e', '„Ca LEGO 15790” cu lățimea 29 %')
o('L15', A, L3, L3.replace('forma: "drept"', 'forma: "rot"'), 'e2e', '„Ca LEGO 15790” cu paleta rotunjită')
o('L16', A, L3, L3.replace('paleta: "plata"', 'paleta: "rasucita"'), 'e2e', '„Ca LEGO 15790” cu paleta răsucită')
o('L17', A, L3, L3.replace('palete: 3,', 'palete: 4,'), 'e2e', '„Ca LEGO 15790” cu 4 palete')
o('L18', A, 'Object.entries(ELICE_LEGO[k]!).every(([c, v]) => (p as Record<string, unknown>)[c] === v)) ?? "";',
  'Object.entries(ELICE_LEGO[k]!).some(([c, v]) => (p as Record<string, unknown>)[c] === v)) ?? "";', 'e2e', '„Ca LEGO” rămâne apăsat după o schimbare')
o('L19', A, 'alege("#at-el-repede", v => { Object.assign(p, ELICE_LEGO[v]); });', 'alege("#at-el-repede", v => { Object.assign(p, ELICE_LEGO["15790"]); });', 'e2e',
  'orice „Ca LEGO” pune 15790')
o('F01', A, 'alege("#at-el-forma", v => { p.forma = v; });', 'alege("#at-el-forma", v => { p.forma = "rot"; });', 'e2e', 'forma: alegerea nu schimbă nimic')
o('F02', A, 'alege("#at-el-paleta", v => { p.paleta = v; });', 'alege("#at-el-paleta", v => { p.paleta = "rasucita"; });', 'e2e', 'paleta: plata nu se poate alege')
o('F03', A, 'alege("#at-el-profil", v => { p.profil = v; });', 'alege("#at-el-profil", v => { p.profil = "placa"; });', 'e2e', 'profilul: aripa nu se poate alege')
o('F04', A, 'alege("#at-el-sens", v => { p.sens = v; });', 'alege("#at-el-sens", v => { p.sens = "dreapta"; });', 'e2e', 'sensul: stânga nu se poate alege')
o('F05', A, 'alege("#at-el-gaura", v => { p.gaura = v; });', 'alege("#at-el-gaura", v => { p.gaura = v === "b" ? "r" : v; });', 'e2e', 'gaura: bara devine rotundă')
o('F06', A, 'alege("#at-el-con", v => { p.con = v; });', 'alege("#at-el-con", v => { p.con = "nu"; });', 'e2e', 'conul nu se poate alege')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F07', A, 'campElice("#at-el-palete", p, "palete", 0, 2, 8, cote);', 'campElice("#at-el-palete", p, "palete", 0, 2, 9, cote);', 'e2e', 'câmpul paletelor primește 9')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F08', A, 'campElice("#at-el-palete", p, "palete", 0, 2, 8, cote);', 'campElice("#at-el-palete", p, "palete", 0, 1, 8, cote);', 'e2e', 'câmpul paletelor primește 1')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F09', A, 'campElice("#at-el-palete", p, "palete", 0, 2, 8, cote);', 'campElice("#at-el-palete", p, "palete", 1, 2, 8, cote);', 'e2e', 'paletele cu zecimală (4,4 palete)')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F10', A, 'campElice("#at-el-diam", p, "diametru", 1, 20, 200, cote);', 'campElice("#at-el-diam", p, "diametru", 1, 20, 201, cote);', 'e2e', 'câmpul diametrului primește 200,1')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F11', A, 'campElice("#at-el-diam", p, "diametru", 1, 20, 200, cote);', 'campElice("#at-el-diam", p, "diametru", 1, 19, 200, cote);', 'e2e', 'câmpul diametrului primește 19,9')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F12', A, 'campElice("#at-el-diam", p, "diametru", 1, 20, 200, cote);', 'campElice("#at-el-diam", p, "diametru", 0, 20, 200, cote);', 'e2e', 'diametrul rotunjit la milimetru')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F13', A, 'campElice("#at-el-pas", p, "pas", 2, 0.3, 1.5, cote);', 'campElice("#at-el-pas", p, "pas", 2, 0.3, 1.6, cote);', 'e2e', 'câmpul pasului primește 1,51')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F14', A, 'campElice("#at-el-pas", p, "pas", 2, 0.3, 1.5, cote);', 'campElice("#at-el-pas", p, "pas", 2, 0.2, 1.5, cote);', 'e2e', 'câmpul pasului primește 0,29')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F15', A, 'campElice("#at-el-pas", p, "pas", 2, 0.3, 1.5, cote);', 'campElice("#at-el-pas", p, "pas", 3, 0.3, 1.5, cote);', 'e2e', 'pasul la miime (1,204)')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F16', A, 'campElice("#at-el-lat", p, "latime", 0, 15, 60, cote);', 'campElice("#at-el-lat", p, "latime", 0, 15, 61, cote);', 'e2e', 'câmpul lățimii primește 61')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F17', A, 'campElice("#at-el-lat", p, "latime", 0, 15, 60, cote);', 'campElice("#at-el-lat", p, "latime", 0, 14, 60, cote);', 'e2e', 'câmpul lățimii primește 14')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F18', A, 'campElice("#at-el-lat", p, "latime", 0, 15, 60, cote);', 'campElice("#at-el-lat", p, "latime", 1, 15, 60, cote);', 'e2e', 'lățimea cu zecimală (44,6)')
# 3.Bs (23.12): mutată pe codul de azi (7b6a82ede: câmpurile elicei din editor trec prin `campElice(id, p, cheie, zec, a, b, cote)`, care aduce valoarea în plajă și o spune)
o('F19', A, 'campElice("#at-el-lat", p, "latime", 0, 15, 60, cote);', 'campElice("#at-el-lat", p, "lat", 0, 15, 60, cote);', 'e2e', 'câmpul lățimii nu ajunge în piesă (scris pe altă cheie)')
o('R01', A, '    pune({ ...d, sens: "stanga" }, n);\n    salveaza(); randeazaLista();\n    toast(tr`${n} × perechea de elice',
  '    pune({ ...d, sens: "dreapta" }, n);\n    salveaza(); randeazaLista();\n    toast(tr`${n} × perechea de elice', 'e2e', '„Fă perechea” pune două elice pe dreapta')
o('R02', A, '    pune({ ...d, sens: "dreapta" }, n);\n    pune({ ...d, sens: "stanga" }, n);', '    pune({ ...d }, n);\n    pune({ ...d, sens: "stanga" }, n);', 'e2e',
  '„Fă perechea” din elicea pe stânga pune două pe stânga')
o('R03', A, '    pune({ ...d, sens: "dreapta" }, n);\n    pune({ ...d, sens: "stanga" }, n);', '    pune({ ...d, sens: "dreapta" }, n);\n    pune({ ...d, sens: "stanga" }, 1);', 'e2e',
  '„Fă perechea” pune o singură elice pe stânga, oricâte bucăți sunt cerute')
o('R04', A, '$("#at-el-pereche").onclick = adaugaPerecheElice;', '$("#at-el-pereche").onclick = adaugaInLista;', 'e2e', '„Fă perechea” doar adaugă elicea din editor')

# Redesenarea editorului cât omul scrie într-un câmp (e2e): fără luarea câmpului întâi, piesa are 4 palete și editorul 3.
# Lăsată afară, ca echivalentă (rulată pe a6e044d: scăpată, 6 / 6): luarea câmpului mutată după `const t = stare.tip` (un câmp
# nu schimbă piesa aleasă, iar marcajul se face oricum după).
o('D01', A, '    if (activ instanceof HTMLElement && e.contains(activ)) activ.blur();\n', '', 'e2e',
  'redesenarea editorului nu ia întâi câmpul în care scrie omul (piesa și editorul spun lucruri diferite)')

# Pictograma și traducerea (unitare).
o('G01', A, '    elice: `<circle cx="12" cy="12" r="2.2"/><path d="M10.7 10.2C7.8', '    elice2: `<circle cx="12" cy="12" r="2.2"/><path d="M10.7 10.2C7.8', 'pictograme', 'elicea fără pictogramă')
o('T01', T, ' "Elice": "Propeller",', ' "Elice": "",', 'engleza', 'numele elicei, netradus')

SETURI = {
    'elice': ['test/unit/trenulet.elice.test.ts'],
    'pictograme': ['test/unit/trenulet.pictograme.test.ts'],
    'engleza': ['test/unit/trenulet.engleza.test.ts'],
}
E2E = ['test/e2e/trenulet.elice.spec.ts']
# pagina și pachetul se fac din surse în spec: build-ul aplicației nu le schimbă (docs/otravuri.md; felia 3.Cm-1)
E2E_BUILD = False

for x in O:
    assert x['vechi'] != x['nou'], x['id']
