# Lista de otrăvuri a feliei 3.Bu (auditul din 21.12, felia 5; ADR 0154), 24.12.2026, aleasă de autor: o extensie care
# înlocuiește programul omului (sau al altei extensii) cere confirmarea; primul Pornește din fereastră pe un program venit de
# la o extensie întreabă, cu numele ei și amprenta; plafonul stocării extensiilor judecat în tranzacția scrierii; limita WebRTC,
# spusă la instalare. Se rulează cu `scripts/otravuri.py` (docs/otravuri.md), dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


MX = 'src/app/masinaExtensii.ts'
PM = 'src/app/PanouMasina.tsx'
CM = 'src/app/ConfirmareMasina.tsx'
ST = 'src/extensii/stocare.ts'
DP = 'src/extensii/depozit.ts'
TX = 'src/i18n/carcasa.ro.ts'
MAS = 'src/extensii/masina.ts'

# ── Înlocuirea programului ───────────────────────────────────────────────────────────────────────────────────────────
o('E01', 'src/app/masinaExtensii.ts', '      if (curent === null || al?.id === id) {', '      if (true) {', 'm',
  'o extensie înlocuiește programul omului fără nicio întrebare (cum era)')
o('E02', 'src/app/masinaExtensii.ts', '      if (curent === null || al?.id === id) {', '      if (curent === null || al !== null) {', 'm',
  'peste programul altei extensii, fără întrebare')
o('E03', 'src/app/masinaExtensii.ts', "              // Confirmarea e a programului înlocuit arătat: altul încărcat între timp nu se mai înlocuiește.\n              if (s.stare().flux.program !== curent) { rezolva({ ok: false, cod: 'schimbat' }); return; }\n", '              // Confirmarea e a programului înlocuit arătat: altul încărcat între timp nu se mai înlocuiește.\n', 'm',
  'confirmarea înlocuiește și programul încărcat de om între întrebare și răspuns')
o('E04', CM, '        {c.inlocuit && (\n', '        {false && (\n', 'e2e', 'fereastra nu mai arată programul înlocuit')
# ── Verificarea la primul Pornește ───────────────────────────────────────────────────────────────────────────────────
# E05, E06, E11, X01, X05, Y01 și Y08, mutate în 3.Bu-6: `apoi` primește avertismentul, confirmarea vine după pornire, motivul e un obiect.
# E06, V15, V16 și V17, mutate în 3.Bu-7: pornirea primită se judecă într-un singur loc (`pornireaPrimita`).
# V01, V19, V25, Y08 și Z04, mutate în 3.Bu-8: motivul are felul lui (`lucrare`, `cerere`), iar `incarca` știe cererea.
o('E05', MX, '      if (p === null || al === null || confirmat === p) { apoi(false); return; }', '      apoi(false); return;', 'm',
  'Pornește din fereastră pe programul unei extensii, fără întrebare (cum era)')
o('E06', MX, '          if (pornireaPrimita(s.stare())) confirmat = p;\n', '', 'm', 'confirmat o dată, întreabă iar la fiecare Pornește')
o('E07', MX, '          confirmat = program;\n', '', 'm', 'pornirea confirmată la cererea extensiei nu ține loc de verificare')
o('E08', MX, '          if (!da || s.stare().flux.program !== p) return;', '          if (!da) return;', 'm',
  '„Da” pornește și alt program, încărcat între întrebare și răspuns')
o('E09', MX, '    return p !== null && incarcatDe?.program === p ? incarcatDe : null;', '    return p !== null && incarcatDe !== null ? incarcatDe : null;', 'm',
  'un program al omului, încărcat după unul al extensiei, e luat drept al ei')
# E10, mutată în 3.Bu-3: anularea se judecă după id (verificarea ține id-ul extensiei de la care a venit programul).
o('E10', MX, "      if (cerere && (id === undefined || (cerere.fel !== 'verifica' && cerere.id === id))) cerere.raspunde(false);",
  "      if (cerere && (id === undefined || cerere.id === id)) cerere.raspunde(false);", 'm',
  'extensia care se oprește închide și verificarea omului')
# E11, mutată în 3.Bu-3 și în 3.Bu-4: `verificaPornire` judecă și contul; fără înveliș, nimic.
# E11, X02 și Z04, mutate în 3.Bu-5: pornirea primește `oricum`, iar refuzul planului stă în nota „fără plan”.
o('E11', PM, '    invelis.current?.verificaPornire((avertizat) => { pornesteVerificat(avertizat); });', '    pornesteVerificat(false);', 'e2e',
  'butonul Pornește al ferestrei ocolește verificarea')
# ── Plafonul stocării ────────────────────────────────────────────────────────────────────────────────────────────────
o('S01', ST, '(m) => incape(m, cheie, octeti)', '() => true', 'st', 'plafonul nu se mai judecă: orice scriere trece')
o('S02', ST, '  return total <= LIMITE_STOCARE.extensie &&', '  return total < LIMITE_STOCARE.extensie &&', 'st',
  'exact 16 MB nu mai încap')
o('S03', ST, '(veche !== undefined || marimi.size < LIMITE_STOCARE.chei)', '(veche !== undefined || marimi.size <= LIMITE_STOCARE.chei)', 'st',
  'a 1 001-a cheie trece')
o('S04', DP, '    if (da) {\n      t.objectStore(DATE).put', '    if (true) {\n      t.objectStore(DATE).put', 'e2e',
  'depozitul din browser scrie și ce nu încape: 20 de scrieri trimise deodată trec toate')
# ── Limita WebRTC, spusă ─────────────────────────────────────────────────────────────────────────────────────────────
o('W01', TX, ' Browserul nu-i poate opri însă legăturile directe între browsere (WebRTC), deci instalează doar extensii în care ai încredere.', '', 'tx',
  'instalarea nu mai spune limita WebRTC')

# X04, Y04, Y05, Y06, Y10–Y13, V07, V08, V10, V11, V16, V17 și V22, mutate în 3.Bu-9: serviciile Mașinii primesc ușa porții,
# carcasa primește ușa cererii, butoanele de încărcare stau oprite și cât se încarcă un program.
# ── 3.Bu-2: recenzia de rezervă (Pornește prin WiFi, extensia după id) ─────────────────────────────────────────────────
o('X01', MX, "          apoi(c.wifi && s.stare().transport === 'retea');", '          apoi(false);', 'm',
  'prin WiFi, după „Da” la verificare vine al doilea avertisment, iar cât stă deschis extensia poate schimba programul')
o('X02', PM, '    invelis.current?.verificaPornire(() => { pornesteVerificat(true); });', '    pornesteVerificat(true);', 'e2e',
  '„Pornește oricum” pornește direct programul schimbat de extensie, fără verificare (cum era)')
o('X03', 'src/app/masinaExtensii.ts', '      if (curent === null || al?.id === id) {', '      if (curent === null || al?.extensie === extensie) {', 'm',
  'o extensie cu același nume ca alta îi înlocuiește programul fără întrebare')
o('X04', 'src/extensii/masina.ts', 'await m.incarca(nume, citeste, ext.nume, ext.id, s.usa', 'await m.incarca(nume, citeste, ext.nume, undefined, s.usa', 'em',
  'serviciul nu mai dă id-ul extensiei: „aceeași extensie” se judecă iar după nume')
o('X05', MX, "          apoi(c.wifi && s.stare().transport === 'retea');", '          apoi(true);', 'm',
  'învelișul spune că avertismentul WiFi a fost arătat și pe cablu, unde confirmarea nu l-a arătat')

# ── 3.Bu-3: a doua recenzie (avertismentul WiFi, anularea după id, încărcarea cât lucrarea e pornită, contul la „Da”) ───────
CA = 'src/extensii/cadru.ts'
o('Y01', PM, '    if (retea) avertizatWifi = true;\n    setAvertismentWifi(false);\n', '    if (retea) avertizatWifi = true;\n', 'e2e',
  'avertismentul WiFi socotit văzut rămâne pe ecran, cu „Pornește oricum”, cât rulează lucrarea (cum era)')
o('Y02', MX, "(cerere.fel !== 'verifica' && cerere.id === id)", "(cerere.fel !== 'verifica' && cerere.extensie === id)", 'm',
  'anularea se judecă iar după nume: alta cu același nume închide cererea celei care a cerut')
o('Y03', CA, 'masinaPentruExtensii.citeste()?.anuleaza(ext.id);', 'masinaPentruExtensii.citeste()?.anuleaza(ext.manifest.nume);', 'e2e',
  'cadrul cere anularea după nume: cererea extensiei închise rămâne deschisă (fereastra o judecă după id)')
o('Y04', 'src/extensii/masina.ts', 'm[metoda](ext.nume, ext.id, s.usa', 'm[metoda](ext.nume, undefined, s.usa', 'em',
  'serviciul nu mai dă id-ul la pornire și reluare: cererea se ține după nume')
o('Y05', MX, "porneste: (extensie, id = extensie, poarta = ACUM) => intreaba('porneste', extensie, id, poarta)", "porneste: (extensie, id = extensie, poarta = ACUM) => intreaba('porneste', extensie, extensie, poarta)", 'm',
  'pornirea cerută ține numele în locul id-ului: anularea după id n-o mai găsește')
o('Y06', MX, "reia: (extensie, id = extensie, poarta = ACUM) => intreaba('reia', extensie, id, poarta)", "reia: (extensie, id = extensie, poarta = ACUM) => intreaba('reia', extensie, extensie, poarta)", 'm',
  'reluarea cerută ține numele în locul id-ului: anularea după id n-o mai găsește')
o('Y07', MX, "nr: ++nrConfirmare, fel: 'incarca', extensie, id, program", "nr: ++nrConfirmare, fel: 'incarca', extensie, program", 'm',
  'înlocuirea cerută nu ține id-ul: extensia oprită nu-și mai închide cererea')
o('Y08', PM, "    if (s.stare().flux.program !== rez.program) {\n      if (dinCerere) spune(t('masina.program.in-lucru'), 'cerere');\n      else spune(t('motiv.masina-lucrare-pornita'), 'lucrare');\n      return;\n    }\n", '', 'e2e',
  'numele de pe ecran se schimbă și când fluxul refuză programul: după Oprește, Pornește rulează programul vechi sub numele nou')
o('Y09', PM, 'const incarcareOprita = lucrareInceputa(f.faza);', "const incarcareOprita = f.faza === 'trimite' || f.faza === 'golire' || f.faza === 'terminare';", 'e2e',
  'încărcarea e oprită doar cât programul pleacă (cum era): oprită pe o eroare sau la M0 / M6, butoanele încarcă, iar fluxul refuză')
o('Y10', PM, 'data-masina="fisier" disabled={incarcareOprita || incarcaAcum}', 'data-masina="fisier" disabled={incarcaAcum}', 'e2e',
  '„Fișier…” activ cât lucrarea e pornită și neterminată')
o('Y11', PM, 'disabled={!exportAles || incarcareOprita || incarcaAcum}', 'disabled={!exportAles || incarcaAcum}', 'e2e',
  '„Ultimul export” activ cât lucrarea e pornită și neterminată')
o('Y12', PM, 'data-masina="primit" disabled={incarcareOprita || incarcaAcum}', 'data-masina="primit" disabled={incarcaAcum}', 'e2e',
  '„Încarcă lucrarea” activ cât lucrarea e pornită și neterminată')
o('Y13', PM, "incarcareOprita ? 'motiv.masina-lucrare-pornita'\n          : incarcaAcum ?", "false ? 'motiv.masina-lucrare-pornita'\n          : incarcaAcum ?", 'e2e',
  'rândul „Deschide programul în Mașina” din paletă, activ cât lucrarea e pornită și neterminată')
# Y14, Y15 mutate în 3.Bu-4: refuzul contului trece prin fereastră (`faraPlan`), nu printr-un parametru.
o('Y14', MX, "          if (!f.permis()) { f.faraPlan(); return; }\n", '', 'm',
  '„Da” la verificare pornește și cu planul expirat între timp (cum era)')
o('Y15', MX, "          if (!f.permis()) { f.faraPlan(); return; }", "          if (!f.permis()) { return; }", 'm',
  'planul expirat oprește pornirea fără să spună de ce')

# ── 3.Bu-4: a treia recenzie („Pornește oricum” și contul, avertismentul după deconectare, încărcarea pe drum, motivele la vedere) ──
o('Z01', MX, "      if (!f.permis()) { f.faraPlan(); return; }\n      const p = s.stare().flux.program;", '      const p = s.stare().flux.program;', 'm',
  '„Pornește oricum” (și orice Pornește din fereastră) pornește programul omului cu planul expirat (cum era)')
o('Z02', MX, "      if (!f.permis()) { f.faraPlan(); return; }\n      const p = s.stare().flux.program;", "      if (!f.permis()) { return; }\n      const p = s.stare().flux.program;", 'm',
  'planul expirat oprește Pornește fără să spună de ce')
o('Z03', MX, "          if (cod === 'fara-capabilitate') f.faraPlan();\n", '', 'm',
  'la „Da” al unei porniri cerute de extensie, planul expirat se spune doar extensiei (cum era)')
o('Z04', PM, "faraPlan: () => { setRefuz((x) => (x?.fel === 'cerere' ? x : null)); setRefuzPlan((k) => k + 1); },", 'faraPlan: () => {},', 'e2e',
  'fereastra Mașina nu spune de ce n-a pornit nimic')
o('Z05', PM, '  useEffect(() => { if (!conectat) setAvertismentWifi(false); }, [conectat]);\n', '', 'e2e',
  'avertismentul WiFi rămâne în stare după Deconectează și reapare singur la legătura următoare (cum era)')
o('Z07', MX, '      if (id !== undefined) anulari.set(id, (anulari.get(id) ?? 0) + 1);\n', '', 'm',
  'anularea nu se ține minte: încărcarea pe drum trece')
o('Z08', 'src/extensii/masina.ts', "      if (s.oprita()) return refuz('renuntat');\n      const m = await s.asteapta();", '      const m = await s.asteapta();', 'em',
  'o extensie oprită cât se citeau datele montează încă fereastra Mașina')
o('Z09', 'src/extensii/masina.ts', "      const m = await s.asteapta();\n      if (s.oprita()) return refuz('renuntat');\n", '      const m = await s.asteapta();\n', 'em',
  'o extensie oprită cât se monta fereastra Mașina își pune programul pe tăcute (cum era)')
o('Z10', CA, '      oprita = true;\n', '', 'e2e',
  'cadrul nu-și spune oprirea: cererea pe drum ajunge la fereastra Mașina')
o('Z11', PM, 'aplicatie: trimisaDe(lucrarePrimita)', 'aplicatie: lucrarePrimita.de_la.aplicatie', 'e2e',
  '„Lucrarea primită” spune numele scris de extensie, nu pe cel instalat (cum era)')
o('Z12', PM, '{incarcareOprita && <p className="masina-motiv" data-testid="masina-motiv-incarcare">', '{false && <p className="masina-motiv" data-testid="masina-motiv-incarcare">', 'e2e',
  'motivul butoanelor de încărcare oprite stă doar în `title` (pe o tabletă, nevăzut)')

# ── 3.Bu-5: a patra recenzie (refuzul planului, o dată și golit; avertismentul văzut doar la pornire; `trimite` pe drum) ──
o('V01', PM, "faraPlan: () => { setRefuz((x) => (x?.fel === 'cerere' ? x : null)); setRefuzPlan((k) => k + 1); },", "faraPlan: () => { setRefuz({ text: t('masina.fara-plan'), fel: null }); setRefuzPlan((k) => k + 1); },", 'e2e',
  'refuzul planului apare de două ori (nota și sub butoane) și rămâne după ce planul revine (cum era)')
o('V02', PM, "data-masina=\"fara-plan\" {...(refuzPlan > 0 ? { role: 'alert' } : {})}>", 'data-masina="fara-plan">', 'e2e',
  'nota „fără plan” nu se anunță la un refuz: Pornește pare să nu facă nimic')
o('V03', PM, '    setAvertismentWifi(false);\n    setRefuz(null);\n  };', '    setAvertismentWifi(false);\n  };', 'e2e',
  'o pornire reușită lasă pe ecran motivul vechi cât rulează lucrarea (cum era)')
o('V04', PM, '  const pornesteOricum = (): void => {\n    setAvertismentWifi(false);', '  const pornesteOricum = (): void => {\n    avertizatWifi = true;\n    setAvertismentWifi(false);', 'e2e',
  '„Pornește oricum” socotește avertismentul văzut și când pornirea e refuzată (cum era)')
o('V05', PM, '    if (retea) avertizatWifi = true;\n', '', 'e2e',
  'o pornire plecată nu socotește avertismentul văzut: fiecare Pornește prin WiFi îl arată din nou')
o('V06', PM, '  useEffect(() => { if (!faraSender) setRefuzPlan(0); }, [faraSender]);\n', '', 'e2e',
  'refuzurile de dinainte se socotesc și după ce planul revine: nota se anunță singură la o expirare nouă')
o('V07', 'src/app/App.tsx', 'incarcaPrimirea().then((m) => (oprita() ? null : m.cereDeLaExtensie(x, ext.nume, setCerereLucrare, usa))));', 'incarcaPrimirea().then((m) => m.cereDeLaExtensie(x, ext.nume, setCerereLucrare, usa)));', 'e2e',
  'o lucrare trimisă pe drum deschide dialogul primirii după ce extensia s-a închis (cum era)')
o('V08', 'src/extensii/Extensii.tsx', 'trimite: (l, ext, oprita, u) => masinaRef.current.trimite(l, ext, oprita, u),', 'trimite: (l, ext, _oprita, u) => masinaRef.current.trimite(l, ext, () => false, u),', 'e2e',
  'gazda extensiilor pierde întrebarea „oprită?” pe drum spre carcasă')
o('V09', MAS, "      if (s.oprita()) return refuz('renuntat');\n      const r = await s.trimite(", '      const r = await s.trimite(', 'em',
  'o extensie oprită înaintea cererii `trimite` ajunge totuși la dialogul primirii')
o('V10', MAS, "      const r = await s.trimite(argumente[0], ext, s.oprita, s.usa?.('lucrare') ?? PE_LOC);\n      if (s.oprita()) return refuz('renuntat');\n", "      const r = await s.trimite(argumente[0], ext, s.oprita, s.usa?.('lucrare') ?? PE_LOC);\n", 'em',
  'o extensie oprită cât se aducea dialogul primește alt răspuns decât „renunțat”')
o('V11', MAS, "s.trimite(argumente[0], ext, s.oprita, s.usa", "s.trimite(argumente[0], ext, () => false, s.usa", 'em',
  'carcasa nu poate afla că extensia s-a oprit: dialogul se deschide după închidere')
o('V12', MX, "          if (cod === 'fara-capabilitate') f.faraPlan();", '          if (cod) f.faraPlan();', 'm',
  'un refuz la „Da” pentru alt motiv (legătura, faza) spune „fără plan”')
o('V13', 'src/extensii/masina.ts', "        if (s.oprita()) throw new Error('masina:renuntat');\n", '', 'em',
  'verificarea extensiei oprite stă înaintea citirii datelor: una oprită cât se citesc montează încă fereastra Mașina')

# ── 3.Bu-6: a cincea recenzie (avertismentul și programul socotite văzute doar după pornire, motivul, cursa imprimantei) ──
IMP = 'src/extensii/imprimanta.ts'
o('V14', PM, '    invelis.current?.verificaPornire((avertizat) => { pornesteVerificat(avertizat); });',
  '    invelis.current?.verificaPornire((avertizat) => { if (avertizat) avertizatWifi = true; pornesteVerificat(avertizat); });', 'e2e',
  'avertismentul WiFi socotit văzut la „Da”, înainte ca fluxul să primească pornirea (cum era): după un refuz, Pornește fără casetă')
o('V15', MX, '          if (pornireaPrimita(s.stare())) confirmat = p;', '          confirmat = p;', 'm',
  'programul confirmat la „Da” și când fluxul refuză pornirea (cum era): Pornește-ul de după nu mai întreabă')
o('V16', MX, "            if (!pornireaPrimita(s.stare())) { rezolva({ ok: false, cod: 'faza' }); return; }\n            confirmat = program;\n            f.pornita(c.wifi && acum.transport === 'retea');\n",
  "            f.pornita(c.wifi && acum.transport === 'retea');\n            if (!pornireaPrimita(s.stare())) { rezolva({ ok: false, cod: 'faza' }); return; }\n            confirmat = program;\n", 'm',
  'fereastra află pornirea cerută de extensie (avertismentul văzut) și când sesiunea o refuză')
o('V17', MX, "            if (!pornireaPrimita(s.stare())) { rezolva({ ok: false, cod: 'faza' }); return; }\n            confirmat = program;\n",
  "            confirmat = program;\n            if (!pornireaPrimita(s.stare())) { rezolva({ ok: false, cod: 'faza' }); return; }\n", 'm',
  'programul confirmat la „Da” al pornirii cerute de extensie și când sesiunea o refuză')
o('V18', PM, 'pornita: (avertizat) => { if (avertizat) avertizatWifi = true; setAvertismentWifi(false); setRefuz(null); },',
  'pornita: (avertizat) => { if (avertizat) avertizatWifi = true; setAvertismentWifi(false); },', 'e2e',
  'o pornire cerută de extensie lasă sub butoane motivul vechi (cum era)')
o('V19', PM, "  useEffect(() => { if (!inceputa) setRefuz((x) => (x?.fel === 'lucrare' ? null : x)); }, [inceputa]);\n", '', 'e2e',
  'motivul „o lucrare e pornită” rămâne după capătul lucrării (cum era)')
# V20, V21 și V22, mutate în 3.Bu-13: plasele se citesc după ușă (`citeste`), iar cadrul dă și id-ul extensiei.
o('V21', IMP, "  if (oprita()) return refuz('renuntat');\n  if (citesc.has(id)) return refuz('ocupat');\n  for (const x of intrari) {", "  if (citesc.has(id)) return refuz('ocupat');\n  for (const x of intrari) {", 'imp',
  'plasele unei extensii oprite înaintea cererii se mai citesc')
o('V22', 'src/extensii/cadru.ts', 'servesteImprimanta(ext.manifest.permisiuni, ext.manifest.nume, metoda, argumente, g.trimitePiese, () => oprita, ext.manifest.id)',
  'servesteImprimanta(ext.manifest.permisiuni, ext.manifest.nume, metoda, argumente, g.trimitePiese, () => false, ext.manifest.id)', 'e2e',
  'cadrul nu-și spune oprirea serviciului imprimantei: piesele pe drum deschid fereastra după închidere')

# ── 3.Bu-7: a șasea recenzie (pornirea primită și cu o oprire pe prima linie, motivul lui „Deschide în Mașina”, cererea „Din Easy 3Draw…”) ──
EX = 'src/extensii/Extensii.tsx'
o('V23', MX, '  return lucrareInceputa(st.flux.faza);', '  return inFlux(st.flux.faza);', 'm',
  'pornirea primită doar cât fluxul trimite (cum era la pornirea cerută de extensie): un program care începe cu M0 întoarce `faza`')
o('V24', MX, "          if (!pornireaPrimita(s.stare())) { rezolva({ ok: false, cod: 'faza' }); return; }",
  "          if (!inFlux(s.stare().flux.faza)) { rezolva({ ok: false, cod: 'faza' }); return; }", 'm',
  'pornirea cerută de extensie judecă primirea altfel decât fereastra (cum era): un program care începe cu M0 întoarce `faza`')
o('V25', PM, "      spune(t('masina.program.in-lucru'), 'cerere');\n      return;", "      spune(t('masina.program.in-lucru'), 'lucrare');\n      return;", 'e2e',
  'refuzul lui „Deschide în Mașina” pleacă la capătul lucrării (3.Bu-6): nimic nu mai spune că programul exportat nu s-a încărcat')
o('V26', EX, "    if (cerutaImprimanta.current !== deschisa?.id) cerutaImprimanta.current = null;\n    if (!deschisa || !container) return;",
  '    if (!deschisa || !container) return;', 'e2e',
  'cererea „Din Easy 3Draw…” rămâne după închidere și după altă extensie deschisă (cum era): o deschidere de mai târziu cere piesele')
o('V27', EX, "    if (cerutaImprimanta.current !== deschisa?.id) cerutaImprimanta.current = null;",
  '    if (deschisa === null) cerutaImprimanta.current = null;', 'e2e',
  'cererea se uită la închidere, dar nu și când se deschide altă extensie')
o('V28', EX, "        else if (e.tip === 'esuat') { cerutaImprimanta.current = null; setStare(",
  "        else if (e.tip === 'esuat') { setStare(", 'e2e',
  'o pornire eșuată ține cererea: „Pornește din nou” cere piesele (cum era)')
# V29, V47, V48 și V58, mutate în 3.Bu-10: „Rămâne deschisă” din bandă face și ea ce face „Rămân”, iar poarta vede coada și
# întrebarea închiderii.
o('V29', EX, '    // Extensia cerută prin „Din Easy 3Draw…” nu se mai deschide: cererea pleacă odată cu deschiderea renunțată.\n    if (cerutaImprimanta.current !== deschisaRef.current?.id) cerutaImprimanta.current = null;\n', '', 'e2e',
  '„Rămân” ține cererea extensiei care nu s-a mai deschis: o deschidere de mai târziu cere piesele (cum era)')

# ── 3.Bu-8: a șaptea recenzie (refuzul cererii pe drumul asincron, piesele imprimantei cât rulează o lucrare, cererea pe o extensie eșuată) ──
APP = 'src/app/App.tsx'
# V33–V36 scoase în 3.Bu-9: garda din App (`lucrarePornita`, „in-lucru”) și banda pieselor din Extensii (`pieseAsteapta`) au
# plecat; în locul lor stă poarta extensiilor (V38–V64), cu probele ei.
o('V30', PM, "    void incarca(x.octeti, 'export', x.nume, x.sha256, true);", "    void incarca(x.octeti, 'export', x.nume, x.sha256);", 'e2e',
  'refuzul unei încărcări din „Deschide în Mașina”, venit după citirea exportului, e al lucrării (cum era): pleacă la capăt, fără semn')
o('V31', PM, "      if (dinCerere) spune(t('masina.program.in-lucru'), 'cerere');", "      if (dinCerere) spune(t('masina.program.in-lucru'), 'lucrare');", 'e2e',
  'refuzul cererii, pe drumul asincron, are textul bun, dar pleacă la capătul lucrării')
o('V32', PM, "faraPlan: () => { setRefuz((x) => (x?.fel === 'cerere' ? x : null));", 'faraPlan: () => { setRefuz(null);', 'e2e',
  'refuzul planului ia de pe ecran și refuzul lui „Deschide în Mașina” (cum era)')
o('V37', EX, "      if (deschisa?.id !== x.id || stare.fel !== 'esuat') cerutaImprimanta.current = x.id;", '      cerutaImprimanta.current = x.id;', 'e2e',
  'o cerere făcută pe o extensie eșuată se ține: „Pornește din nou” cere piesele (cum era)')

# ── 3.Bu-9: a opta recenzie (poarta extensiilor: cât mașina se mișcă, nicio cerere a unei extensii nu schimbă fereastra și nu deschide
# un dialog; încărcarea care oprește Pornește; banda) ──
PG = 'src/extensii/poartaGazde.ts'
PO = 'src/extensii/poarta.ts'
o('V38', PG, "    propune: (f, de) => c.propune(f, de, usa(p, 'import', deLa, { fisier: f.name })),", '    propune: (f, de) => c.propune(f, de, (fa) => { fa(); }),', 'poa',
  'un desen propus trece pe lângă poartă: cât rulează lucrarea, fereastra Importă se deschide peste Mașina (proba D)')
o('V39', PG, "laImprimanta(c.imprimanta, usa(p, 'imprimanta', deLa), stricate);", "laImprimanta(c.imprimanta, (fa) => { fa(false); }, stricate);", 'poa',
  'piesele trimise la imprimantă trec pe lângă poartă: fereastra Imprimanta vine peste Mașina (proba G)')
o('V40', PG, '    usaMasina: (fel, detaliu) => usa(p, fel, deLa, detaliu),', '    usaMasina: () => (fa) => { fa(); },', 'poa',
  'confirmările și dialogul primirii cerute de extensie trec pe lângă poartă (probele E, E3)')
o('V41', MAS, "s.usa?.('lucrare') ?? PE_LOC", 'PE_LOC', 'poa',
  'serviciul `masina.trimite` nu dă ușa porții: dialogul primirii se deschide cât rulează lucrarea (proba E)')
o('V42', MAS, "s.usa?.('confirmare', { ce: metoda }) ?? PE_LOC", 'PE_LOC', 'poa',
  'pornirea și reluarea cerute de extensie își deschid confirmarea peste Mașina, cât rulează lucrarea')
o('V43', MAS, "s.usa?.('confirmare', { ce: 'incarca', fisier: nume }) ?? PE_LOC", 'PE_LOC', 'poa',
  'înlocuirea programului cerută de extensie își deschide confirmarea cât mașina se mișcă (o procedură a omului)')
o('V44', PG, "  const arataExtensia = (): void => { usa(p, 'extensie', deLa)(c.arataExtensia); };", '  const arataExtensia = (): void => { c.arataExtensia(); };', 'poa',
  'fereastra extensiei (fără piese la „Din Easy 3Draw…”) vine peste Mașina cât rulează lucrarea (probele F, P3)')
o('V45', PG, "      if (!asteptate.primeste()) return 'aruncat';\n", '', 'poa',
  'un „imprimanta-piese” necerut (portul prins de extensie, și doar cu `stocare`) e primit (probele F, F2)')
o('V46', PG, '      asteptate.cere();\n', '', 'poa',
  'răspunsul cerut de „Din Easy 3Draw…” se aruncă: piesele cerute de om nu mai ajung')
o('V47', MX, 'inCurs(st.procedura) || f.inZbor.length > 0 || f.coada.length > 0) return true;', 'f.inZbor.length > 0 || f.coada.length > 0) return true;', 'poa',
  'o procedură a omului (palparea) nu oprește cererile extensiei: dialogurile se deschid peste palpare')
o('V48', MX, '|| f.inZbor.length > 0 || f.coada.length > 0) return true;', '|| f.coada.length > 0) return true;', 'poa',
  'o comandă a omului încă în drum nu oprește cererile extensiei')
o('V49', MX, "return r === 'Run' || r === 'Jog' || r === 'Home' || r === 'Hold' || r === 'Door';", "return r === 'Run' || r === 'Hold' || r === 'Door';", 'poa',
  'jog-ul și homing-ul omului nu opresc cererile extensiei')
o('V50', MX, "  if (inCurs(st.procedura)) return 'procedura';\n  return refuzStart(st.flux);", '  return refuzStart(st.flux);', 'poa',
  'pornirea cerută de extensie se întreabă și cât ține o procedură a omului (sesiunea ar refuza-o după „Da”)')
o('V51', MX, "      if (j.program !== j0.program || j.eveniment !== j0.eveniment) { rezolva({ ok: false, cod: 'schimbat' }); return; }\n", '', 'poa',
  'confirmarea din bandă, deschisă mai târziu, arată alt program decât cel pentru care a cerut extensia')
o('V52', MX, "      if ((anulari.get(id) ?? 0) !== anulare) { rezolva({ ok: false, cod: 'renuntat' }); return; }\n      if (cerere) { rezolva", '      if (cerere) { rezolva', 'poa',
  'confirmarea din bandă a unei extensii oprite între timp se deschide')
o('V54', MX, "const cod = f.seIncarca?.() ? 'se-incarca' : refuzPornire(acum, f.permis());", 'const cod = refuzPornire(acum, f.permis());', 'poa',
  '„Da” la o pornire cerută de extensie pornește programul vechi cât fereastra încarcă unul nou')
o('V58', PO, "new Set<FelBanda>(['confirmare', 'lucrare', 'inchidere', 'extensie'])", 'new Set<FelBanda>([])', 'poa',
  'confirmarea, lucrarea și vestea unei extensii închise rămân în bandă, fără cine să primească răspunsul')
o('V60', EX, "spreLaInchidere.current = poarta.seMisca() ? 'masina' : null;", 'spreLaInchidere.current = null;', 'e2e',
  'extensia care se închide singură cât rulează lucrarea, cu fereastra ei în față, duce omul la Proiectare, departe de Oprește')
o('V61', EX, "document.getElementById('loc-banda-extensii')", "document.getElementById('loc-anunt-imprimanta')", 'e2e',
  'banda stă într-un rând al meniului de sus: apariția ei mută ferestrele, deci și Oprește (probele G2, P5)')
# V62 mutată în 3.Bu-11 (numele aplicației care a deschis fila are textul lui).
o('V62', EX, "  const n = t(e.extensie.aplicatie ? 'extensii.banda.nume-aplicatie' : 'extensii.banda.nume', { nume });", '  const n = nume;', 'e2e',
  'banda spune numele extensiei fără „(extensie)”: o extensie ar putea vorbi în numele aplicației')
o('V64', 'src/extensii/extensii.css', '  border-color: var(--l-camp);\n  background: var(--s-panou);\n  white-space: nowrap;', '  white-space: nowrap;', 'e2e',
  'butonul benzii nu arată ca butoanele obișnuite ale benzilor (fără margine și fond)')
o('V65', PM, 'disabled={faraSender || !conectat || rStart !== null || incarcaAcum}', 'disabled={faraSender || !conectat || rStart !== null}', 'e2e',
  'Pornește rămâne activ cât se încarcă un program (probele R1, R2)')
o('V66', PM, '    setSeIncarca(++seIncarcaRef.current);', '    ++seIncarcaRef.current;', 'e2e',
  'starea „se încarcă” nu ajunge pe ecran: butoanele și motivul nu se schimbă cât se citește programul')
o('V67', 'src/app/App.tsx', "deschideFereastra(spre ?? 'proiectare')", "deschideFereastra('proiectare')", 'e2e',
  'aplicația ignoră fereastra cerută la închiderea extensiei: cât rulează lucrarea, după ea vine Proiectarea')

# ── Felia 3.Bu-10: mișcările pe care poarta nu le vedea, dialogul primirii, banda pe telefon, întrebarea închiderii ─────
FX = 'src/machine/flux.ts'
RS = 'src/machine/raspunsuri.ts'
EMU = 'src/machine/emulator.ts'
CL = 'src/app/cererileLucrarii.ts'
o('V68', MX, '  if (f.raport === null || !f.proaspat || f.ax === true) return true;', '  if (f.raport === null || f.ax === true) return true;', 'poa',
  'un Idle vechi (jog-ul abia confirmat, raportul încă nevenit) e luat drept mașina oprită')
o('V69', MX, '  if (f.raport === null || !f.proaspat || f.ax === true) return true;', '  if (f.raport !== null && (!f.proaspat || f.ax === true)) return true;', 'poa',
  'cu legătura deschisă și niciun raport încă, mașina e luată drept oprită')
o('V70', MX, ' || f.inZbor.length > 0 || f.coada.length > 0) return true;', ' || f.inZbor.length > 0) return true;', 'poa',
  'o comandă încă în coada senderului (jog-ul dinaintea trimiterii) nu ține mașina „în mișcare”')
o('V71', MX, '  if (f.raport === null || !f.proaspat || f.ax === true) return true;', '  if (f.raport === null || !f.proaspat) return true;', 'poa',
  'axul lăsat pornit după capătul programului (fără M5) nu ține mașina „în mișcare”')
o('V72', FX, '        s.ax = false;\n', '', 'poa', 'după banner (controlerul repornit), axul rămâne „pornit”, cum era înainte')
o('V73', FX, "        if (r.raport.ax) s.ax = r.raport.ax === 'pornit';\n", '', 'poa', 'starea axului din raport nu ajunge în flux')
o('V74', RS, "/[SC]/.test(accesorii) ? 'pornit' : override !== null ? 'oprit' : null;", "/[SC]/.test(accesorii) ? 'pornit' : null;", 'poa',
  'un `Ov:` fără `A:` nu spune axul oprit: oprit de om cu M5, axul rămâne „pornit”')
o('V75', RS, "/[SC]/.test(accesorii) ? 'pornit'", "/S/.test(accesorii) ? 'pornit'", 'poa', 'axul pornit în sens invers (M4, `A:C`) nu e văzut')
o('V76', EMU, "      case 0x9a: this.override.ax = limit(this.override.ax + 10); this.contorOv = 0; return true;",
  "      case 0x9a: this.override.ax = limit(this.override.ax + 10); return true;", 'emu',
  'emulatorul nu trimite `Ov:` imediat după o corecție a axului (GRBL o face)')
o('V77', EMU, "campOv = `|Ov:${o.avans},${o.rapid},${o.ax}${a ? `|A:${a}` : ''}`;", 'campOv = `|Ov:${o.avans},${o.rapid},${o.ax}`;', 'emu',
  'emulatorul nu spune axul și răcirea (`A:`)')
o('V78', EMU, '      if (this.contorOv === 0) this.contorOv = 1;\n', '', 'emu',
  'emulatorul trimite `Ov:` în același raport cu `WCO:` (GRBL îl amână cu unul)')
o('V79', CL, '    if (curenta !== null) { raspunde(OCUPAT); return; }\n    usa(', '    usa(', 'poa',
  'o lucrare nouă cât dialogul primirii e deschis nu primește „ocupat”: așteaptă în bandă, apoi îl înlocuiește')
o('V80', CL, '      if (curenta !== null) { raspunde(OCUPAT); return; }\n      curenta = c;', '      curenta = c;', 'poa',
  'o lucrare din bandă, deschisă cât alt dialog al primirii e deschis, îl înlocuiește pe sub mâna omului')
o('V81', MAS, "      if (r === 'ocupat') return refuz('ocupat');\n", '', 'e2e',
  'extensia primește „ocupat” ca o lucrare primită, nu ca refuzul `masina:ocupat`')
o('V82', EX, '  const bandaStransa = banda.length > 1 || telefon;', '  const bandaStransa = banda.length > 1;', 'e2e',
  'pe telefon, o singură cerere nu se strânge într-un buton')
o('V83', 'src/app/stil.css', '#loc-banda-extensii {\n  flex: 1 1 0;\n', '#loc-banda-extensii {\n', 'e2e',
  'banda trece pe un rând nou: rândul de jos crește, fereastra cu Oprește se strânge')
o('V85', EX, "      if (ev.key !== 'Escape' || ev.defaultPrevented) return;", "      if (ev.key !== 'Escape' || ev.defaultPrevented || ev.key === 'Escape') return;", 'e2e',
  'Escape nu mai strânge lista benzii')
o('V86', EX, '    intrebareaInchiderii(poarta, { id: d.id, nume: d.manifest.nume }, () => { pregateste(); setIntrebare(true); }, () => {',
  '    pregateste(); setIntrebare(true); if (d.id !== "") return;\n    intrebareaInchiderii(poarta, { id: d.id, nume: d.manifest.nume }, () => { pregateste(); setIntrebare(true); }, () => {', 'e2e',
  'întrebarea închiderii se deschide pe loc și cât mașina se mișcă: aplicația inertă, cu Oprește sub ea (cum era)')
o('V87', PO, "new Set<FelBanda>(['confirmare', 'lucrare', 'inchidere', 'extensie'])", "new Set<FelBanda>(['confirmare', 'lucrare', 'extensie'])", 'poa',
  'întrebarea închiderii rămâne în bandă după ce extensia s-a oprit')
# V88 (fără `else onInchide();` după „Primește”, în DialogLucrare) a scăpat în 3.Bu-10: e practic echivalentă azi, fiindcă o cerere
# căreia i-a răspuns altcineva își închide singură dialogul (`inlocuieste` pune `curenta` pe null, iar App scoate cererea); paza
# rămâne pentru o ordine pe care azi nimic n-o produce. Scoasă din listă în 3.Bu-11.

# ── 3.Bu-11: versiunea nouă, descărcările, lucrările aplicației care a deschis fila, numele ─────────────────────────────
AP = 'src/app/App.tsx'
CL = 'src/app/cererileLucrarii.ts'
PG = 'src/extensii/poartaGazde.ts'
PC = 'src/extensii/pachet.ts'
o('V89', AP, '    else if (x.reluata !== true) deschideFereastra(FEREASTRA_EXTENSIE);', '    else deschideFereastra(FEREASTRA_EXTENSIE);', 'e2e',
  'o versiune nouă instalată din Mașina aduce extensia în față (cum era)')
o('V90', AP, "    if (x === null) { if (fereastraRef.current === FEREASTRA_EXTENSIE) deschideFereastra(spre ?? 'proiectare'); }\n    else if (x.reluata !== true) deschideFereastra(FEREASTRA_EXTENSIE);",
  "    if (x !== null && x.reluata !== true) deschideFereastra(FEREASTRA_EXTENSIE);\n    else if (fereastraRef.current === FEREASTRA_EXTENSIE) deschideFereastra(spre ?? 'proiectare');", 'e2e',
  'redeschisă la versiunea nouă cu fereastra ei în față, extensia o pierde: carcasa trece la Proiectare (greșeala din drumul feliei)')
o('V91', PG, "    descarca: (nume, date) => { usa(p, 'descarcare', deLa, { fisier: nume })(() => { c.descarca(nume, date); }); },",
  '    descarca: (nume, date) => { c.descarca(nume, date); },', 'poa', 'descărcarea extensiei pe loc și cât mașina se mișcă (cum era)')
o('V92', 'src/extensii/cadru.ts', 'servesteDescarcarile(ext.manifest.permisiuni, metoda, argumente, g.descarca)',
  'servesteDescarcarile(ext.manifest.permisiuni, metoda, argumente, descarca)', 'e2e', 'cadrul descarcă pe lângă poartă')
o('V93', PO, "  'serviciu:descarcari.salveaza': ['descarcare'],", "  'serviciu:descarcari.salveaza': 'nimic',", 'poa',
  'inventarul spune descărcarea fără poartă')
o('V94', CL, '    const u = curenta === null ? usa?.(c) ?? null : null;', '    const u = curenta === null ? null : null;', 'poa',
  'lucrarea aplicației care a deschis fila deschide dialogul și cât mașina se mișcă (cum era)')
o('V95', CL, '    const u = curenta === null ? usa?.(c) ?? null : null;', '    const u = usa?.(c) ?? null;', 'poa',
  'cu dialogul deschis, lucrarea nouă a aplicației nu-l mai înlocuiește: așteaptă în bandă, sub dialog')
o('V96', EX, "    usaPrimirii.scrie((deLa) => usaPoartii(poarta, 'lucrare', { ...deLa, aplicatie: true }));", '    usaPrimirii.scrie(null);', 'e2e',
  'carcasa nu-și dă poarta primirii: lucrarea aplicației deschide dialogul cât mașina se mișcă')
o('V97', EX, "t(e.extensie.aplicatie ? 'extensii.banda.nume-aplicatie' : 'extensii.banda.nume', { nume })", "t('extensii.banda.nume', { nume })", 'e2e',
  'aplicația care a deschis fila apare în bandă ca „(extensie)”')
o('V98', PC, ' || NUME_OPRIT.test(nume)', '', 'pac', 'numele cu caractere de direcție sau ghilimele trece la instalare (cum era)')
o('V99', PC, ' || nume.trim() !== nume', '', 'pac', 'numele cu spații la margini trece')
o('V100', 'src/extensii/numeOprit.ts', '\\\\uffa0"\\\\u00ab', '\\\\uffa0\\\\u00ab', 'pac',
  'ghilimelele drepte rămân în nume și pot închide citatul aplicației')
# V101, mutată în 3.Bu-12: cu un dialog deschis, piesele nu mai primesc „ocupat”, ci așteaptă în bandă.
# V101 (piesele trimise cu un dialog deschis se pierdeau), scoasă în 3.Bu-14: piesele trec acum de trei ori pe lângă un dialog
# deschis (ușa întâi, ușa după citire, `arata`), iar o otravă pe una singură e practic echivalentă; `arata` are V160.
o('V102', 'src/i18n/masina.ro.ts', "  'masina.confirmare.porneste.cere': '„{extensie}” (extensie) cere să pornească pe mașină programul de mai jos.',",
  "  'masina.confirmare.porneste.cere': '„{extensie}” cere să pornească pe mașină programul de mai jos.',", 'e2e',
  'confirmarea pornirii nu spune că cererea vine de la o extensie')


# E01, E02, E03, X03, X04, V13, V53, V57, V100 și Z06, mutate în 3.Bu-12: programul se citește după ușă (`citeste`), numele
# oprite stau în `numeOprit.ts`, poarta are `inBanda`.
# ── 3.Bu-12: invariantele porții, instalarea după lucrare, dialogul lucrării, lista benzii, legătura pierdută, citirea după ușă ──
EXT = 'src/extensii/Extensii.tsx'
INS = 'src/extensii/Instalare.tsx'
SES = 'src/machine/sesiune.ts'
DL = 'src/app/DialogLucrare.tsx'
o('V103', EXT, "      usaLinkului('instalare', gazdaLinkului(adresa))(() => { cereInstalare({ fel: 'adresa', adresa, dinLink: true }); });",
  "      cereInstalare({ fel: 'adresa', adresa, dinLink: true });", 'poa', 'linkul de instalare ocolește poarta (o fereastră modală peste Oprește)')
o('V104', EXT, '      if (lista && p) {\n        const r = p.getBoundingClientRect();', '      if (lista && p && false) {\n        const r = p.getBoundingClientRect();', 'e2e',
  'lista benzii nu mai ocolește Oprește: pe telefon îl acoperă')
o('V105', AP, '          onInchide={(c) => { setCerereLucrare((x) => (c === undefined || x === c ? null : x)); }}', '          onInchide={() => { setCerereLucrare(null); }}', 'e2e',
  'verificarea unei cereri înlocuite închide dialogul celei noi (cererea rămâne „cea care așteaptă” fără dialog)')
o('V106', EXT, "    if (masinaInMiscare()) return Promise.resolve('dupa-lucrare');\n    const h = pornit.current;\n    aprobata.current = null;\n    if (deschisaRef.current?.id !== id || !h) return Promise.resolve('da');\n    if (seInchide.current) return Promise.resolve('nu');\n    seInchide.current = true;\n    return h.cereInchiderea().then((): RaspunsInainte | Promise<RaspunsInainte> => {\n      if (pornit.current !== h) return 'da';\n      seInchide.current = false;\n      if (semnal?.aborted === true) return 'nu';\n      if (masinaInMiscare()) return 'dupa-lucrare';\n", "    const h = pornit.current;\n    aprobata.current = null;\n    if (deschisaRef.current?.id !== id || !h) return Promise.resolve('da');\n    if (seInchide.current) return Promise.resolve('nu');\n    seInchide.current = true;\n    return h.cereInchiderea().then((): RaspunsInainte | Promise<RaspunsInainte> => {\n      if (pornit.current !== h) return 'da';\n      seInchide.current = false;\n      if (semnal?.aborted === true) return 'nu';\n", 'e2e',
  'actualizarea cât mașina se mișcă cere închiderea extensiei și așteaptă întrebarea din bandă (fereastra blocată, cum era)')
o('V107', EXT, "  const cereInstalare = (c: Exclude<CerereInstalare, { readonly fel: 'fereastra' }>): void => { setCerere(masinaInMiscare() ? { fel: 'dupa-lucrare' } : c); };",
  "  const cereInstalare = (c: Exclude<CerereInstalare, { readonly fel: 'fereastra' }>): void => { setCerere(c); };", 'e2e',
  'un pachet ales cât mașina se mișcă deschide confirmarea instalării, nu refuzul')
o('V108', INS, "  const anulare = useSemnalFerestrei();\n  const renunta = (): void => { anulare.abort(); onGata(null); };\n  const descarcaAdresa",
  "  const anulare = { signal: new AbortController().signal, abort: () => {} };\n  const renunta = (): void => { onGata(null); };\n  const descarcaAdresa", 'e2e',
  'Renunță cât își salvează extensia lucrul: întrebarea vine după, iar instalarea poate continua')
o('V109', INS, '      r = await instaleazaDinBiblioteca(rand, { adresaCatalog: adresaCatalog(), scrie: scrieDacaVie(anulare.signal) });',
  '      r = await instaleazaDinBiblioteca(rand, { adresaCatalog: adresaCatalog(), scrie: scrieExtensia });', 'e2e',
  'Escape cât se descarcă pachetul: versiunea nouă se scrie totuși, după')
o('V110', SES, "    const neconfirmata = this.s.oprireNeconfirmata === true || (this.s.conexiune === 'conectat' && !oprireConfirmata(this.s, omul));",
  '    const neconfirmata = false;', 'opr', 'legătura pierdută în mers lasă poarta deschisă (cum era)')
o('V111', MX, '  if (st.oprireNeconfirmata === true) return true;\n', '', 'poa', 'poarta nu vede oprirea neconfirmată')
o('V112', SES, "    if (this.s.oprireNeconfirmata === true && oprireConfirmata(this.s)) this.s = { ...this.s, oprireNeconfirmata: false };\n", '', 'opr',
  'reconectată și oprită, mașina rămâne „în mișcare” pentru poartă')
o('V113', SES, '    && (f.ax === false || (omul && f.ax === null));', '    && true;', 'opr',
  'axul pornit nu mai împiedică oprirea confirmată')
o('V116', MX, "      if (citesc.has(id)) return { ok: false, cod: 'ocupat' };\n", '', 'poa', 'mai multe citiri deodată ale aceleiași extensii')
o('V118', 'src/extensii/extensii.css', '.element-banda-cine {\n  flex: none;', '.element-banda-cine {\n  flex: 0 1 auto;\n  min-width: 0;\n  overflow: hidden;', 'e2e',
  'pe banda de un rând, un nume lung strânge și taie „Extensie”')
o('V119', EXT, "    if (deschisa?.id === x.id && deschisa.instalat !== x.instalat) inchideCuGrija(() => { cerutaInFata.current = true; setDeschisa(x); });",
  "    if (deschisa?.id === x.id && deschisa.instalat !== x.instalat) inchideCuGrija(() => { setDeschisa(x); });", 'e2e',
  '„Deschide” cerut de om după o instalare nu aduce extensia în față')
o('V120', 'src/app/primireLucrare.ts', "  if (NUME_OPRIT.test(aplicatie) || aplicatie.trim() !== aplicatie) return { ok: false, motiv: 'numele aplicației' };\n", '', 'prim',
  'numele aplicației care a deschis fila poate vorbi în numele lui cvs2')
o('V121', 'src/extensii/numeOprit.ts', '\\\\u007f-\\\\u009f\\\\u00ad\\\\u061c', '\\\\u007f-\\\\u009f\\\\u061c', 'pac', 'cratima moale (invizibilă) trece în nume')
o('V122', 'src/extensii/numeOprit.ts', '\\\\u2036\\\\u{e0000}-\\\\u{e007f}\';', '\\\\u2036\';', 'pac', 'caracterele-etichetă (invizibile) trec în nume')
o('V123', 'src/extensii/descarcari.ts', "    .replace(OPRITE_IN_FISIER, '_')", "    .replace(/[\\u0000-\\u001f<>:|?*]/g, '_')", 'desc',
  'numele fișierelor au lista lor, fără ghilimele și fără invizibile (cum era)')
o('V124', DL, '  useEscapeFereastra(nu, true);', '  useEscapeFereastra(nu, !verific);', 'e2e', 'Escape nu închide dialogul lucrării cât se verifică fișierele')
o('V125', DL, '          <button type="button" data-masina="lucrare-renunta" onClick={nu}>', '          <button type="button" data-masina="lucrare-renunta" disabled={verific} onClick={nu}>', 'e2e',
  'Renunță oprit cât se verifică fișierele')
o('V126', INS, '        <div className="butoane">\n          <button type="button" data-extensii="renunta" onClick={renunta}>{t(\'extensii.instalare.renunta\')}</button>\n        </div>\n      </Fereastra>\n    );\n  }\n  if (pas.fel === \'eroare\') {\n    return (\n      <Fereastra titlu={titluInstalare}',
  '      </Fereastra>\n    );\n  }\n  if (pas.fel === \'eroare\') {\n    return (\n      <Fereastra titlu={titluInstalare}', 'e2e',
  'fereastra unui rând din bibliotecă, cât se descarcă, fără buton de ieșire')

# ── 3.Bu-13: cele două recenzii ale lui 3.Bu-12 ─────────────────────────────────────────────────────────────────────
o('V127', MX, "        if (s.stare().flux.program !== curent || deLaAcum()?.id !== al?.id) return { ok: false, cod: 'schimbat' };\n", '', 'toc',
  'programul omului, încărcat cât extensia își citește programul, e înlocuit fără confirmare (cum era)')
o('V128', MX, '      if (doarRaportVechi(s.stare())) {\n        citesc.add(id);', '      if (false) {\n        citesc.add(id);', 'toc',
  'un Idle vechi după un `ok` refuză „in-miscare” pe loc')
o('V129', MX, '    const t = setTimeout(termina, ms);', '    const t = setTimeout(termina, ms * 10);', 'toc', 'fără raport proaspăt, cererea așteaptă mult peste o secundă')
o('V130', 'src/machine/flux.ts', '      s.ax = null;\n      break;', '      break;', 'gar', 'axul legăturii vechi rămâne după deconectare')
o('V131', SES, '      if (ax !== null) this.s = { ...this.s, flux: { ...this.s.flux, ax } };\n', '', 'gar', '`$G` nu mai spune axul')
o('V132', SES, '    this.inchis(null, true);', '    this.inchis(null);', 'gar', 'Deconectează cerut de om, cu mașina oprită, pune steagul (axul nespus)')
o('V133', SES, '    && (f.ax === false || (omul && f.ax === null));', '    && f.ax !== true;', 'gar', 'un ax nespus confirmă oprirea și la o legătură căzută')
o('V134', SES, "&& (f.raport?.stare === 'Idle' || f.raport?.stare === 'Alarm') && f.proaspat\n", "&& (f.raport?.stare === 'Idle' || f.raport?.stare === 'Alarm')\n", 'gar',
  'un Idle vechi confirmă oprirea')
o('V135', SES, "&& (f.raport?.stare === 'Idle' || f.raport?.stare === 'Alarm') && f.proaspat\n", "&& f.proaspat\n", 'gar',
  'un raport Jog / Run proaspăt confirmă oprirea')
o('V136', SES, '!inFlux(f.faza) && !inCurs(st.procedura)\n', '!inFlux(f.faza)\n', 'gar', 'o palpare în curs nu mai împiedică oprirea confirmată')
o('V137', SES, '    && f.inZbor.length === 0 && f.coada.length === 0 && (f.raport', '    && f.coada.length === 0 && (f.raport', 'gar',
  'o comandă în drum nu mai împiedică oprirea confirmată')
o('V138', SES, '    && f.inZbor.length === 0 && f.coada.length === 0 && (f.raport', '    && f.inZbor.length === 0 && (f.raport', 'gar',
  'o comandă în coadă nu mai împiedică oprirea confirmată')
o('V139', SES, "    if (this.s.oprireNeconfirmata !== true || this.s.conexiune === 'conectat') return;", '    if (this.s.oprireNeconfirmata !== true) return;', 'gar',
  '„Mașina s-a oprit” ridică poarta și cu mașina legată')
o('V140', SES, "    if (this.s.oprireNeconfirmata === true && oprireConfirmata(this.s)) this.s = { ...this.s, oprireNeconfirmata: false };\n    this.trimiteInterne();",
  '    this.trimiteInterne();', 'gar', 'reconectată și oprită, mașina rămâne „în mișcare” pentru poartă')
o('V141', 'src/extensii/numeOprit.ts', '\\\\u2060-\\\\u2069\\\\u3164', '\\\\u2060-\\\\u2069', 'desc', 'umplutura Hangul (invizibilă) trece în nume și în fișiere')
o('V142', 'src/extensii/imprimanta.ts', '  const r = trimite(citeste, numeExtensie);', '  const citite = await citeste();\n  const r = trimite(async () => citite, numeExtensie);', 'imp',
  'plasele se citesc întregi înaintea ușii, pe firul principal')
o('V148', 'src/extensii/imprimanta.ts', "  // Extensia oprită cât se citeau antetele: aplicația nu mai primește nimic.\n  if (oprita()) return refuz('renuntat');\n", "  // Extensia oprită cât se citeau antetele: aplicația nu mai primește nimic.\n", 'imp',
  'oprită cât se citesc antetele, extensia primește tot „deschis”')
# V144 (verificarea semnalului după `inainte`, în biblioteca dintr-un clic), scoasă în 3.Bu-14, practic echivalentă: `inainte`
# se rezolvă în aceeași sarcină cu clicul când nu așteaptă nimic, iar când așteaptă salvările extensiei deschise răspunde singur
# „nu” după o anulare; apoi `scrieExtensia` refuză un semnal deja anulat (V145). În 3.Bu-14 a scăpat pe proba Escape-ului cât
# se descarcă, care nu ajunge la ramura ei: Escape-ul vine după `inainte` (în 3.Bu-13 fusese dată prinsă).
o('V145', 'src/extensii/Biblioteca.tsx', 'scrie: (x) => scrieExtensia(x, anulare.signal) });', 'scrie: (x) => scrieExtensia(x) });', 'e2e',
  'pagina bibliotecii închisă cât se descarcă: scrierea pleacă după')
o('V146', 'src/extensii/depozit.ts', "  semnal?.addEventListener('abort', opreste, { once: true });\n", '', 'e2e', 'Renunță cât se scrie nu mai oprește scrierea')
o('V147', 'src/extensii/Extensii.tsx', '(masinaInMiscare() ? Promise.reject(new DupaLucrare()) : scrieExtensia(x))', 'scrieExtensia(x)', 'e2e',
  'actualizarea din meniu se scrie și după ce omul a pornit o lucrare')

# ── 3.Bu-14: poarta din nou după fiecare așteptare; StrictMode; `$G` în drum; imprimanta după ușă; golurile probelor ───────────
o('V156', MX, "const esteG = (id: string): boolean => id.startsWith('#G');", "const esteG = (id: string): boolean => id.startsWith('#Gx');", 'cur',
  '`$G`-ul sesiunii în drum nu e socotit raport vechi: refuz pe loc')
o('V157', MX, "    const opreste = s.aboneaza(() => { if (!doarRaportVechi(s.stare())) termina(); });", "    const opreste = s.aboneaza(() => { termina(); });", 'cur',
  'așteptarea raportului se încheie la orice publicare (R10)')
o('V165', IMP, "  if (b.size !== 8 + 72 * n || n === 0) return 'date';", "  if (b.size !== 8 + 72 * n) return 'date';", 'impu', 'un antet cu zero triunghiuri trece (I02)')
o('V166', 'src/extensii/semnalFerestrei.ts', '      if (c.signal.aborted) c = new AbortController();\n', '', 'semn',
  'sub StrictMode, semnalul ferestrei e oprit de la montare (cum era): instalarea nu face nimic în dezvoltare')
o('V167', 'src/machine/proceduri.ts', "    if (c.includes('M5')) return false;", "    if (c.includes('M5') || c.length > 0) return false;", 'gar',
  '`[GC:…]` fără M3 / M4 / M5 spune axul oprit (R06)')
o('V168', 'src/extensii/poarta.ts', "export const INTRARI_NEACOPERITE: readonly (keyof typeof INTRARI_PAGINA)[] = ['opener:navigare', 'opener:inchidere'];",
  "export const INTRARI_NEACOPERITE: readonly (keyof typeof INTRARI_PAGINA)[] = ['opener:navigare'];", 'e2e',
  'închiderea filei cerută de aplicația care a deschis-o lipsește din intrările neacoperite')
o('V169', 'src/app/PanouMasina.tsx', "incarcaAcum ? 'masina.program.se-incarca'\n          : rStart === 'fara-program' ? 'motiv.masina-fara-program' : rStart !== null ? 'motiv.masina-ocupata' : true),",
  "rStart === 'fara-program' ? 'motiv.masina-fara-program'\n          : rStart !== null ? 'motiv.masina-ocupata' : incarcaAcum ? 'masina.program.se-incarca' : true),", 'e2e',
  'rândul Pornește din paletă spune refuzul fluxului înaintea încărcării (cum era)')

# ── 3.Bu-15: `deOm` doar cu mașina în mișcare la clic; verificarea degeaba; piesele unei extensii închise; inventarul ──────────
o('V176', 'src/extensii/poarta.ts', "(CU_EXTENSIA.has(c.fel) || c.fel === 'imprimanta')", 'CU_EXTENSIA.has(c.fel)', 'impu',
  'piesele unei extensii închise rămân în bandă și se pierd fără nimic la clic (cum era)')

# ── 3.Bu-16: Oprește peste tot, pregătirea și „gata”, fără niciun permis purtat peste o așteptare ───────────────────────
# Mutate pe codul nou (aceleași id-uri): Z06, V20, V53, V55–V57, V59, V63, V84, V114, V115, V117, V143, V149, V150, V152, V153,
# V158–V164, V171–V174, V177–V179. Scoase, fiindcă regula lor a plecat odată cu `deOm`: V151 (verificarea pe loc după un
# clic), V154 (cererea din bandă ține locul extensiei: acum doar pregătirea îl ține, V174), V155 și V170 (`fa(misca)`),
# V175 (`judecata.miscare`: motivul îl dă acum judecata, V149). Otrăvurile din ferestre și din indicator (Oprește) stau în
# `3.Bu-16.py`, cu proba lor din browser.
o('Z06', 'src/app/masinaExtensii.ts', '      for (const [k, v] of vii) if (id === undefined || k === id) for (const ac of v) ac.abort();\n', '', 'nou',
  'o extensie oprită cât se verifică programul lasă workerul verificării să meargă')
o('V20', 'src/extensii/imprimanta.ts', '      if (oprit()) return null;\n      return verifica(brute);', '      return verifica(brute);', 'nou',
  'piesele unei extensii oprite cât se citeau plasele se verifică și merg mai departe')
o('V53', 'src/app/masinaExtensii.ts', '          if (program === null) { renunta(); return; }\n          const j = judeca();\n          if (j) { rezolva(j); return; }\n', '          if (program === null) { renunta(); return; }\n', 'nou',
  'confirmarea se deschide și pentru un program schimbat de om cât cererea stătea în bandă, gata')
o('V55', 'src/extensii/poarta.ts', '        if (vechi) { vechi.ac?.abort(); vechi.renunta(); }', '        if (vechi) { vechi.ac?.abort(); }', 'nou',
  'cererea înlocuită în bandă nu primește „renunțat”: extensia așteaptă un răspuns care nu mai vine')
o('V56', 'src/extensii/poarta.ts', '        const v = uitaVechea(cheie);\n        if (v.dinBanda) publica();\n        v.dupa();\n', '', 'nou',
  'o cerere care trece direct lasă în bandă cererea veche de aceeași cheie, care se mai poate deschide (proba P4)')
o('V57', 'src/extensii/poarta.ts', "c.fel !== 'veste' && !(c.inBanda?.() ?? false) && !seMisca()) {", "c.fel !== 'veste' && !(c.inBanda?.() ?? false)) {", 'nou',
  'poarta nu mai ține nimic: orice cerere a unei extensii schimbă fereastra cât mașina se mișcă')
o('V59', 'src/extensii/cadru.ts', '      poarta.opresteExtensia(ext.id, motiv);\n', '', 'e2e',
  'cadrul închis nu-și ia cererile din bandă: „Vezi cererea” deschide confirmarea unei extensii închise')
o('V63', 'src/extensii/Extensii.tsx', 'onRenunta={() => { poarta.renunta(e.cheie); }}', 'onRenunta={() => {}}', 'e2e',
  '× din bandă nu renunță la cerere')
o('V84', 'src/extensii/Extensii.tsx', '<ElementulBenzii key={e.cheie} e={e}', '<ElementulBenzii key={e.nr} e={e}', 'e2e',
  'o cerere nouă de aceeași cheie reface elementul benzii (un clic pornit pe el se pierde, cititorul îl anunță din nou)')
o('V114', 'src/app/masinaExtensii.ts', '        poarta(confirma, renunta, false, pregateste);', '        void pregateste(new AbortController().signal);\n        poarta(confirma, renunta, false, pregateste);', 'nou',
  'programul peste altul se citește și se verifică înaintea ușii, cât mașina se mișcă, fără clicul omului')
o('V115', 'src/app/masinaExtensii.ts', "        if (masinaSeMisca(s.stare())) return { ok: false, cod: 'in-miscare' };\n        // Hotărârea", '        // Hotărârea', 'nou',
  'cât mașina se mișcă, un program se citește într-un sender gol')
o('V117', 'src/extensii/Extensii.tsx', '      title={`${text}\\n${deCe}`}>', '      title={deCe}>', 'e2e',
  'sfatul nu are textul întreg al cererii')
o('V143', 'src/extensii/imprimanta.ts', '    citesc.add(id);\n    try {\n      const brute', '    try {\n      const brute', 'nou',
  'mai multe citiri de plase deodată ale aceleiași extensii')
o('V149', 'src/app/masinaExtensii.ts', "          if (masinaSeMisca(s.stare())) return { ok: false, cod: 'in-miscare' };\n          return ocupat();", '          return ocupat();', 'nou',
  'drumul direct: mașina pornită cât se citesc datele ori cât se verifică, programul se pune (cum era)')
o('V150', 'src/app/masinaExtensii.ts', '          const j = judeca();\n          if (j) return { ok: false, raspuns: j };\n          const rez = await verificaProgram', '          const rez = await verificaProgram', 'nou',
  'P2 / W3: verificarea rulează și cu programul schimbat ori cu o lucrare pornită (judecata doar după ea)')
o('V152', 'src/extensii/poarta.ts', '    if (!seMisca() && !(c.inBanda?.() ?? false)) { deschideAcum(c, dinBanda); return; }', '    if (!(c.inBanda?.() ?? false)) { deschideAcum(c, dinBanda); return; }', 'nou',
  'la capătul pregătirii, fereastra (modală) se deschide peste o mașină pornită între timp (R1, RA, RC)')
o('V153', 'src/extensii/poarta.ts', '      banda.delete(cheie);\n      publica();\n      deschideAcum(faraCampuri(c), c);', '      banda.delete(cheie);\n      publica();\n      dupaPregatire(faraCampuri(c), c);', 'nou',
  'clicul pe o cerere gata nu o deschide peste mișcare: fereastra cerută chiar atunci nu vine')
o('V158', 'src/app/masinaExtensii.ts', "          if (st.flux.program !== curent) opreste({ ok: false, cod: 'schimbat' });\n          else if", "          if (false) opreste({ ok: false, cod: 'schimbat' });\n          else if", 'nou',
  'programul schimbat cât se verifică: workerul merge până la capăt')
o('V159', 'src/extensii/imprimanta.ts', '      citite = r;\n      return true;', '      citite = r;\n      c.arata(r, de);\n      return true;', 'nou',
  'imprimanta: fereastra se deschide după citire fără să mai întrebe poarta (R2, RB)')
o('V160', 'src/extensii/imprimanta.ts', '      if (c.ocupata()) return false;\n', '', 'nou',
  'piesele se arată peste un dialog deschis la clic')
o('V161', 'src/extensii/imprimanta.ts', "      if (r === 'stricate') { if (!semnal.aborted) stricate(); return false; }", "      if (r === 'stricate') { return false; }", 'nou',
  'plasele stricate găsite după ușă se pierd în tăcere (cum era)')
o('V162', 'src/extensii/imprimanta.ts', "        if (o === null) return 'stricate';", '        if (o === null) return null;', 'nou',
  'o plasă care nu se mai poate citi se pierde în tăcere')
o('V163', 'src/extensii/imprimanta.ts', '    } finally {\n      citesc.delete(id);\n    }\n  };\n  /** Plasele citite', '    } finally {\n    }\n  };\n  /** Plasele citite', 'nou',
  'imprimanta: locul extensiei rămâne ținut după citire, iar trimiterea următoare primește „ocupat”')
o('V164', 'src/extensii/imprimanta.ts', '    if (oprit() || citesc.has(id)) return null;', '    if (oprit()) return null;', 'nou',
  'două citiri deodată ale aceleiași cereri (I03)')
o('V171', 'src/app/masinaExtensii.ts', '          const j = judeca();\n          if (j) { rezolva(j); return false; }\n', '', 'nou',
  'un clic pe bandă cât rulează o lucrare citește programul, deși răspunsul e oricum „in-lucru”')
o('V172', 'src/app/masinaExtensii.ts', "          if (s.stare().flux.program !== curent) return { ok: false, cod: 'schimbat' };\n          return ocupat();", '          return ocupat();', 'nou',
  'confirmarea: programul schimbat de om cât cererea stătea în bandă nu mai contează')
o('V173', 'src/app/masinaExtensii.ts', "          else if (lucrareInceputa(st.flux.faza)) opreste({ ok: false, cod: 'in-lucru' });\n", '', 'nou',
  'o lucrare pornită cât se verifică: workerul merge până la capăt')
o('V174', 'src/app/masinaExtensii.ts', '          const rez = await verificaProgram(brut, ac.signal).then((x) => x, () => null);', '          citesc.delete(id);\n          const rez = await verificaProgram(brut, ac.signal).then((x) => x, () => null);', 'nou',
  'locul extensiei e eliberat cât se verifică programul (R6)')
o('V177', 'src/extensii/poarta.ts', 'if (ce !== null && deLa) {\n        banda.set(cheieVeste,', 'if (false) {\n        banda.set(cheieVeste,', 'nou',
  'piesele unei extensii închise pleacă din bandă fără veste')
o('V178', 'src/extensii/poarta.ts', "(fel === 'veste' ? `veste:${extensie.id}` : fel)", '(fel)', 'nou',
  'vestea unei extensii ia locul vestei alteia, fără urmă (R4)')
o('V179', 'src/extensii/poarta.ts', "  'serviciu:imprimanta.trimite': ['imprimanta', 'veste'],", "  'serviciu:imprimanta.trimite': ['imprimanta'],", 'poa',
  'inventarul nu spune vestea plaselor stricate a lui `imprimanta.trimite`')
o('V180', 'src/extensii/poarta.ts', "      if (c.stare === 'asteapta' && c.pregateste) { pregatesteInBanda(c); return; }\n", '', 'nou',
  'clicul pe o cerere care așteaptă o deschide fără pregătire (fără program, fără piese)')
o('V181', 'src/extensii/poarta.ts', '      if (banda.get(p.cheie) !== p) return;\n      banda.delete(p.cheie);\n      publica();', '      if (banda.get(p.cheie) !== p) return;\n      banda.delete(p.cheie);', 'nou',
  'după pregătire, elementul vechi („Se pregătește…”) rămâne afișat în bandă')
o('V182', 'src/extensii/poarta.ts', '        if (pl) { pl.ac.abort(); pl.c.renunta(); }', '        if (pl) { pl.c.renunta(); }', 'nou',
  'o cerere nouă de aceeași cheie nu oprește pregătirea pe loc a celei vechi')
o('V183', 'src/extensii/poarta.ts', '      for (const [, r] of pePlecate) { r.ac.abort(); r.c.renunta(); }', '      for (const [, r] of pePlecate) { r.c.renunta(); }', 'nou',
  'extensia oprită nu-și oprește pregătirile pornite pe loc')
o('V184', 'src/extensii/poarta.ts', ": (piese ? 'repornita' : null);", ": (piese ? 'inchisa' : null);", 'nou',
  'la o repornire a extensiei, vestea pieselor spune „s-a închis”')
o('V185', 'src/extensii/poarta.ts', "(piese || (vesteaEi && vesteaEi.detaliu?.ce !== 'inchisa') ? 'inchisa' : null)", "(piese ? 'inchisa' : null)", 'nou',
  'închisă după o veste a ei (plase stricate, o repornire), vestea nu spune că s-a închis')
o('V186', 'src/extensii/poarta.ts', "(urmatoarea === id ? 'repornita' : 'inchisa')", "('inchisa')", 'poa',
  'o repornire a extensiei e luată drept închidere')
o('V187', 'src/machine/verificareProgram.ts', '      w.terminate();\n', '', 'nou',
  'verificarea oprită lasă workerul viu')
o('V193', 'src/extensii/poarta.ts', "if (!inBanda && c.fel !== 'veste' && ", 'if (!inBanda && ', 'nou',
  'o veste venită cu mașina oprită nu stă în bandă: se pierde (fără nimic de deschis)')
o('V194', 'src/extensii/poarta.ts', '    if (c.fa() !== false) return;\n    if (dinBanda', '    c.fa(); return;\n    if (dinBanda', 'nou',
  'o fereastră care nu se poate deschide acum (un dialog deschis) își pierde cererea, în loc să rămână în bandă, gata')

SETURI = {
    'm': ['test/unit/masina.extensii.test.ts'],
    'em': ['test/unit/extensii.masina.test.ts'],
    'st': ['test/unit/extensii.stocare.test.ts'],
    'tx': ['test/unit/extensii.texte.test.ts'],
    'imp': ['test/unit/extensii.imprimanta.test.ts'],
    'poa': ['test/unit/extensii.poarta.test.ts'],
    'emu': ['test/unit/emulator.grbl.test.ts'],
    'pac': ['test/unit/extensii.pachet.test.ts'],
    'opr': ['test/unit/masina.oprire.test.ts'],
    'prim': ['test/unit/primireLucrare.test.ts'],
    'desc': ['test/unit/extensii.descarcari.test.ts'],
    'toc': ['test/unit/masina.toctou.test.ts'],
    'gar': ['test/unit/masina.oprire.garzi.test.ts'],
    'cur': ['test/unit/masina.cursa.poarta.test.ts'],
    'impu': ['test/unit/extensii.imprimanta.usa.test.ts'],
    'semn': ['test/unit/extensii.semnalFerestrei.test.ts'],
    'nou': ['test/unit/masina.permis.test.ts', 'test/unit/masina.cursa.poarta.test.ts', 'test/unit/extensii.poarta.test.ts',
            'test/unit/extensii.imprimanta.usa.test.ts', 'test/unit/extensii.imprimanta.test.ts', 'test/unit/masina.extensii.test.ts'],
}
E2E = ['test/e2e/extensii.masina.spec.ts', 'test/e2e/extensii.spec.ts', 'test/e2e/imprimanta.easy3draw.spec.ts', 'test/e2e/imprimanta.cerere.spec.ts',
       'test/e2e/extensii.poarta.spec.ts', 'test/e2e/extensii.stari.spec.ts', 'test/e2e/primire.spec.ts', 'test/e2e/extensii.invariante.spec.ts']
