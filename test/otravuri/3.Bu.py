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

# ── Înlocuirea programului ───────────────────────────────────────────────────────────────────────────────────────────
o('E01', MX, '      if (curent === null || al?.id === id) return pune();', '      return pune();', 'm',
  'o extensie înlocuiește programul omului fără nicio întrebare (cum era)')
o('E02', MX, '      if (curent === null || al?.id === id) return pune();', '      if (curent === null || al !== null) return pune();', 'm',
  'peste programul altei extensii, fără întrebare')
o('E03', MX, "            if (s.stare().flux.program !== curent) { rezolva({ ok: false, cod: 'schimbat' }); return; }\n", '', 'm',
  'confirmarea înlocuiește și programul încărcat de om între întrebare și răspuns')
o('E04', CM, '        {c.inlocuit && (\n', '        {false && (\n', 'e2e', 'fereastra nu mai arată programul înlocuit')
# ── Verificarea la primul Pornește ───────────────────────────────────────────────────────────────────────────────────
o('E05', MX, '      if (p === null || al === null || confirmat === p) { apoi(); return; }', '      apoi(); return;', 'm',
  'Pornește din fereastră pe programul unei extensii, fără întrebare (cum era)')
o('E06', MX, '          confirmat = p;\n          apoi();', '          apoi();', 'm', 'confirmat o dată, întreabă iar la fiecare Pornește')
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
o('E11', PM, '    invelis.current?.verificaPornire(pornesteVerificat);', '    pornesteVerificat();', 'e2e',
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

# ── 3.Bu-2: recenzia de rezervă (Pornește prin WiFi, extensia după id) ─────────────────────────────────────────────────
o('X01', MX, "          if (c.wifi && s.stare().transport === 'retea') f.avertizat();\n", '', 'm',
  'prin WiFi, după „Da” la verificare vine al doilea avertisment, iar cât stă deschis extensia poate schimba programul')
o('X02', PM, "onClick={() => { avertizatWifi = true; setAvertismentWifi(false); porneste(); }}", "onClick={() => { avertizatWifi = true; setAvertismentWifi(false); s.eveniment({ tip: 'start' }); }}", 'e2e',
  '„Pornește oricum” pornește direct programul schimbat de extensie, fără verificare (cum era)')
o('X03', MX, '      if (curent === null || al?.id === id) return pune();', '      if (curent === null || al?.extensie === extensie) return pune();', 'm',
  'o extensie cu același nume ca alta îi înlocuiește programul fără întrebare')
o('X04', 'src/extensii/masina.ts', 'await m.incarca(nume, octeti, ext.nume, ext.id)', 'await m.incarca(nume, octeti, ext.nume)', 'em',
  'serviciul nu mai dă id-ul extensiei: „aceeași extensie” se judecă iar după nume')
o('X05', MX, "          if (c.wifi && s.stare().transport === 'retea') f.avertizat();", '          f.avertizat();', 'm',
  'avertismentul WiFi socotit văzut și pe cablu, unde fereastra nu l-a arătat')

# ── 3.Bu-3: a doua recenzie (avertismentul WiFi, anularea după id, încărcarea cât lucrarea e pornită, contul la „Da”) ───────
CA = 'src/extensii/cadru.ts'
o('Y01', PM, 'avertizat: () => { avertizatWifi = true; setAvertismentWifi(false); },', 'avertizat: () => { avertizatWifi = true; },', 'e2e',
  'avertismentul WiFi socotit văzut rămâne pe ecran, cu „Pornește oricum”, cât rulează lucrarea (cum era)')
o('Y02', MX, "(cerere.fel !== 'verifica' && cerere.id === id)", "(cerere.fel !== 'verifica' && cerere.extensie === id)", 'm',
  'anularea se judecă iar după nume: alta cu același nume închide cererea celei care a cerut')
o('Y03', CA, 'masinaPentruExtensii.citeste()?.anuleaza(ext.id);', 'masinaPentruExtensii.citeste()?.anuleaza(ext.manifest.nume);', 'e2e',
  'cadrul cere anularea după nume: cererea extensiei închise rămâne deschisă (fereastra o judecă după id)')
o('Y04', 'src/extensii/masina.ts', 'm[metoda](ext.nume, ext.id)', 'm[metoda](ext.nume)', 'em',
  'serviciul nu mai dă id-ul la pornire și reluare: cererea se ține după nume')
o('Y05', MX, "porneste: (extensie, id = extensie) => intreaba('porneste', extensie, id)", "porneste: (extensie, id = extensie) => intreaba('porneste', extensie, extensie)", 'm',
  'pornirea cerută ține numele în locul id-ului: anularea după id n-o mai găsește')
o('Y06', MX, "reia: (extensie, id = extensie) => intreaba('reia', extensie, id)", "reia: (extensie, id = extensie) => intreaba('reia', extensie, extensie)", 'm',
  'reluarea cerută ține numele în locul id-ului: anularea după id n-o mai găsește')
o('Y07', MX, "nr: ++nrConfirmare, fel: 'incarca', extensie, id, program", "nr: ++nrConfirmare, fel: 'incarca', extensie, program", 'm',
  'înlocuirea cerută nu ține id-ul: extensia oprită nu-și mai închide cererea')
o('Y08', PM, "    if (s.stare().flux.program !== rez.program) { setRefuz(t('motiv.masina-lucrare-pornita')); return; }\n", '', 'e2e',
  'numele de pe ecran se schimbă și când fluxul refuză programul: după Oprește, Pornește rulează programul vechi sub numele nou')
o('Y09', PM, 'const incarcareOprita = lucrareInceputa(f.faza);', "const incarcareOprita = f.faza === 'trimite' || f.faza === 'golire' || f.faza === 'terminare';", 'e2e',
  'încărcarea e oprită doar cât programul pleacă (cum era): oprită pe o eroare sau la M0 / M6, butoanele încarcă, iar fluxul refuză')
o('Y10', PM, 'data-masina="fisier" disabled={incarcareOprita}', 'data-masina="fisier" disabled={false}', 'e2e',
  '„Fișier…” activ cât lucrarea e pornită și neterminată')
o('Y11', PM, 'disabled={!exportAles || incarcareOprita}', 'disabled={!exportAles}', 'e2e',
  '„Ultimul export” activ cât lucrarea e pornită și neterminată')
o('Y12', PM, 'data-masina="primit" disabled={incarcareOprita}', 'data-masina="primit" disabled={false}', 'e2e',
  '„Încarcă lucrarea” activ cât lucrarea e pornită și neterminată')
o('Y13', PM, "incarcareOprita ? 'motiv.masina-lucrare-pornita' : true", 'true', 'e2e',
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
o('Z04', PM, "faraPlan: () => { setRefuz(t('masina.fara-plan')); },", 'faraPlan: () => {},', 'e2e',
  'fereastra Mașina nu spune de ce n-a pornit nimic')
o('Z05', PM, '  useEffect(() => { if (!conectat) setAvertismentWifi(false); }, [conectat]);\n', '', 'e2e',
  'avertismentul WiFi rămâne în stare după Deconectează și reapare singur la legătura următoare (cum era)')
o('Z06', MX, "      if ((anulari.get(id) ?? 0) !== anulare) return { ok: false, cod: 'renuntat' };\n", '', 'm',
  'o încărcare pe drum a unei extensii anulate deschide fereastra de înlocuire sau pune programul (cum era)')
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

SETURI = {
    'm': ['test/unit/masina.extensii.test.ts'],
    'em': ['test/unit/extensii.masina.test.ts'],
    'st': ['test/unit/extensii.stocare.test.ts'],
    'tx': ['test/unit/extensii.texte.test.ts'],
}
E2E = ['test/e2e/extensii.masina.spec.ts', 'test/e2e/extensii.spec.ts']
