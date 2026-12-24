# Sabotajele feliei 3.Tb, Planificatorul Trenuleț adaptat pentru cvs2 (ADR 0161), 03.11.2026: fiecare apărare a gazdei
# (`window.cvs2`, înghețată, cu senderul doar când e deschis), a surselor fără atribute `style` (marcajul, șabloanele,
# `setAttribute`), a ieșirilor motoarelor (G-code-ul, piesele LEGO, prin `referinte.js --compara` în poartă) și a legării în
# pagină (textul circuitelor, confirmarea ștergerii, culorile prin CSSOM, clasele din foaie, three.js necerut în cvs2,
# secțiunea „Pe mașină, prin cvs2”, pagina fără cvs2), stricată o dată; proba care o apără trebuie să pice. Alese de autorul
# feliei: plasa autorului, nu runda independentă.
#
# Lăsate afară:
# - `void MASINA.stare().then(...)` din `initMasina`: `laStare` dă oricum, pe loc, ultima stare cunoscută (încărcătorul);
# - rezumatul din capul secțiunii (`#rez-masina`): doar o repetare a stării, fără apărare;
# - forma pluralului din `textLinii` („3204 linii” / „20 de linii”): proba primește ambele forme.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


INT = 'extensii/trenulet/intrare.ts'
# 3.Bs (23.12): sursele sunt TypeScript din b64bd7c65 (felia 3.Tc, ADR 0162): `.js` → `.ts`.
APP = 'extensii/trenulet/sursa/planificator/app.ts'
ATE = 'extensii/trenulet/sursa/planificator/atelier.ts'
CAP = 'extensii/trenulet/sursa/planificator/head.html'
COR = 'extensii/trenulet/sursa/planificator/body.html'
GC = 'extensii/trenulet/sursa/planificator/gcode.ts'
LEGO = 'extensii/trenulet/sursa/lego/lego.ts'

E2E = ['test/e2e/trenulet.spec.ts']

SETURI = {
    'adaptoare': ['test/unit/trenulet.adaptoare.test.ts'],
    'constructie': ['test/unit/trenulet.test.ts'],
    'referinte': ['test/unit/trenulet.referinte.test.ts'],
}

# ---- gazda (unitar) ----
# 3.Bs (23.12): mutată pe codul de azi (7d333487e: obiectul `cvs2` se construiește întâi, înghețat la `defineProperty`)
o('G01', INT, "value: Object.freeze(cvs2)", "value: cvs2", 'adaptoare', 'window.cvs2 neînghețată')
o('G02', INT, "masina: cuMasina ? host.masina : null", "masina: host.masina", 'adaptoare', 'senderul dat paginii și fără permisiune')
o('G03', INT, 'configurable: false, writable: false });\n}\n\nfunction scriptClasic(b: Blob, nume: string): Promise<void> {', 'configurable: true, writable: true });\n}\n\nfunction scriptClasic(b: Blob, nume: string): Promise<void> {', 'adaptoare', 'window.cvs2 se poate înlocui din pagină')

# ---- sursele fără atribute style (unitar) ----
o('C01', COR, '<div id="circ-lista" class="coloana"></div>', '<div id="circ-lista" class="coloana" style="gap:8px"></div>', 'constructie', 'un atribut style în marcaj')
o('C02', 'extensii/trenulet/sursa/planificator/atelier.ts', '`<button type="button" data-fundal="${c}" data-c="${c}"', '`<button type="button" style="background: ${c}" data-c="${c}"', 'constructie', 'un atribut style într-un șablon')
o('C03', 'extensii/trenulet/sursa/planificator/app.ts', '  $("#det-masina").hidden = false;\n', '  $("#det-masina").setAttribute("style", ""); $("#det-masina").hidden = false;\n', 'constructie', 'un atribut style pus din script')

# ---- ieșirile motoarelor (unitar, referinte.js --compara) ----
o('R01', 'extensii/trenulet/sursa/planificator/gcode.ts', '    const t = v.toFixed(zec);\n', '    const t = v.toFixed(zec + 1);\n', 'referinte', 'G-code-ul cu o zecimală în plus')
o('R02', 'extensii/trenulet/sursa/lego/lego.ts', '  const N_CERC = 48;\n', '  const N_CERC = 47;\n', 'referinte', 'cercurile pieselor LEGO cu alt număr de laturi')

# ---- legarea în pagină (e2e) ----
# 3.Bs (23.12): mutată pe codul de azi (66edbd2a5: `gazdaPeste` primește și fereastra și salvările amânate)
o('E01', INT, '  gazdaPeste(host, cuMasina, window, lucru);\n', '', 'e2e', 'pagina nu știe că e în cvs2')
o('E02', 'extensii/trenulet/sursa/planificator/app.ts', '  $("#circ-unde").textContent = window.cvs2\n', '  $("#circ-unde").textContent = false\n', 'e2e', 'în cvs2, textul sincronizării de pe claude.ai')
o('E03', 'extensii/trenulet/sursa/planificator/app.ts', '<button class="btn${conf ? " pericol" : ""}" type="button" data-sterge-c="${c.id}">', '<button class="btn" type="button" data-sterge-c="${c.id}">', 'e2e', 'confirmarea ștergerii fără culoarea ei')
# 3.Bs (23.12): mutată pe codul de azi (b64bd7c65: app.ts, cu tipurile elementelor)
o('E04', APP, '  $<HTMLInputElement>("#e-cvs2").disabled = !ok; $<HTMLInputElement>("#e-gcode").disabled = !ok;\n  randeazaMasina();\n}', '  $<HTMLInputElement>("#e-cvs2").disabled = !ok; $<HTMLInputElement>("#e-gcode").disabled = !ok;\n}', 'e2e', 'lista fișierelor nu urmează exportul')
# 3.Bs (23.12): mutată pe codul de azi (b64bd7c65: app.ts, cu tipurile elementelor)
o('E05', APP, '  $<HTMLInputElement>("#m-pauza").disabled = z || !(i && i.fel === "ruleaza");\n', '  $<HTMLInputElement>("#m-pauza").disabled = z;\n', 'e2e', 'pauza activă și când nu rulează')
o('E06', 'extensii/trenulet/sursa/planificator/app.ts', '  renuntat: "Ai ales să nu pornești.",\n', '  renuntat: "Renunțat.",\n', 'e2e', 'refuzul „renuntat” cu alt text')
o('E07', 'extensii/trenulet/sursa/planificator/app.ts', '  $("#masina-raspuns").textContent = "";\n  randeazaMasina();\n  try { await f(); }', '  randeazaMasina();\n  try { await f(); }', 'e2e', 'un refuz vechi rămâne sub butoane')
o('E08', 'extensii/trenulet/sursa/planificator/app.ts', 'function initMasina() {\n  if (!MASINA) return;\n', 'function initMasina() {\n', 'e2e', 'secțiunea mașinii și fără cvs2')
o('E09', 'extensii/trenulet/sursa/planificator/app.ts', '  $("#cvs2-fila").hidden = true; $("#cvs2-primirea").hidden = true; $("#cvs2-in-cvs2").hidden = false;\n', '', 'e2e', 'în cvs2, textele despre fila nouă și protocol')
o('E10', 'extensii/trenulet/sursa/planificator/app.ts', 'ruleaza: "rulează",', 'ruleaza: "merge",', 'e2e', 'starea „rulează” cu alt cuvânt')
o('E11', 'extensii/trenulet/sursa/planificator/app.ts', '  $("#m-reia").onclick = () => { void cereMasina(() => MASINA.reia()); };\n', '  $("#m-reia").onclick = () => { void cereMasina(() => MASINA.porneste()); };\n', 'e2e', 'Reia cere pornirea')
o('E12', 'extensii/trenulet/sursa/planificator/app.ts', '  MASINA.laStare(s => { stareMasina = s; randeazaMasina(); });\n', '  MASINA.laStare(() => {});\n', 'e2e', 'starea mașinii nu urmează schimbările')
o('E13', 'extensii/trenulet/sursa/planificator/atelier.ts', '    fundaluri($("#at-culori"));\n', '', 'e2e', 'mostrele atelierului fără culoare')
# 3.Bs (23.12): mutată pe codul de azi (b64bd7c65: atelier.ts; după `fundaluri(e)` vin acum legările construcției, nu `if (m)`)
o('E14', ATE, '    fundaluri(e);\n', '', 'e2e', 'mostrele modelului fără culoare')
# 3.Bs (23.12): mutată pe codul de azi (7d333487e: în cvs2, three.js vine din pachet, prin `window.cvs2.three()`)
o('E15', ATE, '    if (window.cvs2) {\n      if (!promisiuneThree) promisiuneThree = window.cvs2.three()', '    if (false) {\n      if (!promisiuneThree) promisiuneThree = window.cvs2.three()', 'e2e', 'în cvs2, three.js cerut de pe cdnjs')
o('E16', CAP, '.coloana { display: flex; flex-direction: column; gap: 8px; }', '.coloana { gap: 8px; }', 'e2e', 'lista circuitelor fără coloană')
o('E17', CAP, '.btn.pericol { color: var(--pericol); border-color: var(--pericol); }', '.btn.pericol { border-color: var(--pericol); }', 'e2e', 'confirmarea ștergerii fără culoarea textului')
o('E18', CAP, '.at-rand.intre { justify-content: space-between; }\n', '', 'e2e', 'capetele rândului lipite')
# 3.Bs (23.12): ancorele unor otrăvuri, mutate pe codul de azi de triaj (doar spațiile sau fișierul s-au schimbat, ori ancora apărea de mai multe ori): C02, C03, E02, E03, E06, E07, E08, E09, E10, E11, E12, E13, G03, R01, R02.
