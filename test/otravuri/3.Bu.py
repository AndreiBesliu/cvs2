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
o('E10', MX, "      if (cerere && (extensie === undefined || (cerere.fel !== 'verifica' && cerere.extensie === extensie))) cerere.raspunde(false);",
  "      if (cerere && (extensie === undefined || cerere.extensie === extensie)) cerere.raspunde(false);", 'm',
  'extensia care se oprește închide și verificarea omului')
o('E11', PM, '    if (m) m.verificaPornire(pornesteVerificat); else pornesteVerificat();', '    pornesteVerificat();', 'e2e',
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

SETURI = {
    'm': ['test/unit/masina.extensii.test.ts'],
    'em': ['test/unit/extensii.masina.test.ts'],
    'st': ['test/unit/extensii.stocare.test.ts'],
    'tx': ['test/unit/extensii.texte.test.ts'],
}
E2E = ['test/e2e/extensii.masina.spec.ts', 'test/e2e/extensii.spec.ts']
