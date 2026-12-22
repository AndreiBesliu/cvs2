# Lista de otrăvuri a feliei 3.Bn (gărzile senderului, ADR 0151; felia 2 din auditul din 21.12), 22.12.2026, aleasă de autor:
# pornirea, continuarea și reluarea doar cu mașina oprită (un raport venit după ultimul răspuns); oprirea singură pe linia ei și
# axul la fiecare oprire; consola, cât lucrarea are un punct de reluare; Oprește și alarma golesc coada; citirile în Alarm;
# jog-ul anulat de `!` în emulator; senderul extensiilor cu `fara-idle`. Se rulează cu `scripts/otravuri.py`, dintr-o clonă a
# ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


FL = 'src/machine/flux.ts'
PR = 'src/machine/program.ts'
PC = 'src/machine/proceduri.ts'
EM = 'src/machine/emulator.ts'
MX = 'src/app/masinaExtensii.ts'

# Regulile 12–14: mașina oprită.
o('B01', FL, "  if (s.inZbor.length > 0 || s.coada.length > 0 || s.asteaptaBanner || !idleProaspat(s)) return 'fara-idle';",
  "  if (s.inZbor.length > 0 || s.coada.length > 0 || s.asteaptaBanner) return 'fara-idle';", 'garzi',
  'pornirea nu mai cere un Idle proaspăt: pleacă în Jog, iar antetul și M3 se pierd cu error:9')
o('B02', FL, "  if (s.inZbor.length > 0 || s.coada.length > 0 || !idleProaspat(s)) return 'fara-idle';",
  "  if (s.inZbor.length > 0 || s.coada.length > 0) return 'fara-idle';", 'garzi',
  'Continuă pleacă cât un jog lung încă merge')
o('B03', FL, "  if (!s.proaspat || !r || !(r.stare === 'Idle' || (r.stare === 'Hold' && r.sub === 0))) return 'fara-idle';",
  "  if (!r || !(r.stare === 'Idle' || r.stare === 'Hold')) return 'fara-idle';", 'garzi',
  'Reia pleacă în Hold:1 (încă frânează) și pe un raport vechi')
o('B04', FL, "const idleProaspat = (s: StareFlux): boolean => s.proaspat && s.raport?.stare === 'Idle';",
  "const idleProaspat = (s: StareFlux): boolean => s.raport?.stare === 'Idle';", 'garzi',
  'un Idle de dinaintea răspunsului unui jog e luat drept mașină oprită')
o('B05', FL, "      const r = refuzContinua(s);\n      if (r || !s.bariera) { refuza(r ?? 'faza'); break; }",
  "      const r = refuzContinua(s) === 'faza' ? 'faza' : null;\n      if (r || !s.bariera) { refuza(r ?? 'faza'); break; }", 'garzi',
  'evenimentul continua nu mai citește garda (butonul o citește, fluxul nu)')
# Regula 13: oprirea singură pe linie, axul la oprire.
o('B06', PR, "c.replace(/^N\\d+/, '').replace(/M0*[01](?![\\d.])/g, '') !== ''", "c.replace(/^N\\d+/, '').replace(/M0*[01](?![\\d.])/g, '') === 'X'", 'garzi',
  'o linie „G0 Z30 M5 M0” e primită întreagă ca barieră: nu pleacă nici retragerea, nici M5')
o('B07', PR, "c.replace(/^N\\d+/, '').replace(/M0*[01](?![\\d.])/g, '') !== ''", "c.replace(/M0*[01](?![\\d.])/g, '') !== ''", 'garzi',
  'o oprire cu număr de bloc („N10 M0”) e refuzată, deși e singură pe linie')
o('B08', PR, "        else if (ax) axPornit.add(i);", "        else if (ax && false) axPornit.add(i);", 'garzi',
  'o oprire după M3 e socotită cu axul oprit: jog-ul și palparea trec cu freza învârtindu-se')
o('B09', PR, "        if (br.includes('M6')) ax = false;\n", "", 'garzi',
  'după o schimbare de sculă (unde senderul oprește axul), o oprire e socotită cu axul pornit')
o('B10', PR, "ax = mm[1] === '3' || mm[1] === '4';", "ax = mm[1] === '3';", 'garzi',
  'M4 (axul invers) nu e socotit pornit')
o('B11', FL, "ax: g.m6 ? 'de-oprit' : p.axPornit.has(s.urm) ? 'pornit' : 'oprit' };",
  "ax: g.m6 ? 'de-oprit' : 'oprit' };", 'garzi',
  'fluxul uită axul pornit la oprire (codul de dinaintea feliei)')
o('B12', PC, "  if (o.faza === 'bariera' && o.ax === 'pornit') return 'ax-pornit';\n", "", 'garzi',
  'la o oprire cu axul pornit, jog-ul, palparea și zero-ul Z sunt permise')
# Regula 14: consola.
o('B13', FL, "      const cod = refuzManual(s, e.text) ?? (e.id.startsWith('#') ? null : refuzConsola(s, e.text));",
  "      const cod = refuzManual(s, e.text);", 'garzi',
  'consola trece pe lângă refuzurile butoanelor (G10 L20, G92, G91 la o barieră și în pauză)')
o('B14', FL, "  if (t.startsWith('$J=') && s.faza === 'bariera' && s.bariera?.ax === 'oprit') return null;",
  "  if (t.startsWith('$J=')) return null;", 'garzi',
  'jog-ul din consolă trece în pauza de după o eroare și la o oprire cu axul pornit')
o('B15', FL, "      const cod = refuzManual(s, e.text) ?? (e.id.startsWith('#') ? null : refuzConsola(s, e.text));",
  "      const cod = refuzManual(s, e.text) ?? refuzConsola(s, e.text);", 'garzi',
  'procedurile ferestrei (zero-ul, palparea) sunt refuzate de garda consolei')
# Regula 15: Oprește, bannerul, alarma.
o('B16', FL, "      golesteCoada();\n      s.asteaptaBanner = true;", "      s.asteaptaBanner = true;", 'garzi',
  'după Oprește, comenzile din coadă rămân și pleacă după banner')
o('B17', FL, "  if (s.inZbor.length > 0 || s.asteaptaBanner) return false;", "  if (s.inZbor.length > 0) return false;", 'garzi',
  'o comandă scrisă după Oprește pleacă înaintea bannerului, în resetul controlerului')
o('B18', FL, "        if (s.asteaptaBanner) s.asteaptaBanner = false;\n        else golesteCoada();",
  "        if (s.asteaptaBanner) s.asteaptaBanner = false;", 'garzi',
  'un banner neașteptat (controlerul repornit singur) lasă coada să plece')
# Citirile în Alarm.
o('B19', FL, "  return !citire || (s.proaspat && (s.raport?.stare === 'Idle' || s.raport?.stare === 'Alarm'));",
  "  return !citire || (s.proaspat && s.raport?.stare === 'Idle');", 'garzi',
  'în Alarm, o citire din consolă așteaptă un Idle care nu vine, iar $X stă în spatele ei')
# Emulatorul.
o('B20', EM, "        if (this.plan[0]?.jog && !this.hold) return this.timpReal(0x85);\n", "", 'garzi',
  'în emulator, `!` în timpul unui jog îl ține în Hold, ca un G-code (GRBL 1.1 îl anulează)')
# Senderul extensiilor.
o('B21', MX, "return refuzReia(st.flux) === 'fara-idle' ? { ok: false, cod: 'fara-idle' } : { ok: true, eveniment: 'reia' };",
  "return { ok: true, eveniment: 'reia' };", 'extensii',
  'o extensie primește întrebarea de reluare (și „ok”) cât mașina încă frânează')

# După recenzia Opus 5.5 (51030645903): Continuă cu ceva în drum sau în coadă, alarma resetului, citirea cu spații, procedura.
SE = 'src/machine/sesiune.ts'
o('B22', FL, "  if (s.inZbor.length > 0 || s.coada.length > 0 || !idleProaspat(s)) return 'fara-idle';",
  "  if (!idleProaspat(s)) return 'fara-idle';", 'garzi',
  'Continuă pleacă în spatele unui jog abia trimis (Idle-ul de dinaintea lui pare proaspăt)')
o('B23', FL, "        if (!s.asteaptaBanner) golesteCoada();", "        golesteCoada();", 'garzi',
  'ALARM:3 de după Oprește pierde comanda scrisă între Oprește și banner')
o('B24', FL, "  const citire = CITIRE.test(linieCurata(text));", "  const citire = CITIRE.test(text.toUpperCase());", 'garzi',
  'o citire cu spații („$ g”) e primită de consolă, dar coada n-o mai recunoaște: stă până după lucrare')
o('B25', SE, "    if ((e.tip === 'start' || e.tip === 'continua') && inCurs(this.s.procedura)) {",
  "    if (e.tip === 'start' && inCurs(this.s.procedura)) {", 'proceduri',
  'Continuă apăsat între pașii palpării pornește programul în spatele lui G38.2')
o('B26', FL, "  if (s.inZbor.length > 0 || s.coada.length > 0 || s.asteaptaBanner || !idleProaspat(s)) return 'fara-idle';",
  "  if (s.inZbor.length > 0 || s.coada.length > 0 || !idleProaspat(s)) return 'fara-idle';", 'garzi',
  'după Oprește, un raport Idle venit înaintea bannerului lasă Pornește să trimită programul în reset')

# După recenzia Opus 5.6 (51038105002), felia 3.Bn-2: Oprește încheie procedura cu ce aștepta un Idle proaspăt.
o('B27', SE, "    if (e.tip === 'opreste' && inCurs(this.s.procedura)) this.inainteaza({ tip: 'raspuns', date: [], rezultat: 'pierdut' });\n",
  "", 'garzi',
  'după Oprește, căutarea palpării (G38.2) amânată pleacă singură după banner, dacă un Idle vine înaintea lui: freza coboară')
o('B28', SE, "    if (!this.transport || f.asteaptaBanner || f.coada.length > 0 || !this.idleProaspat()) return;",
  "    if (!this.transport || f.coada.length > 0 || !this.idleProaspat()) return;", 'garzi',
  'înaintea bannerului de după Oprește, restaurarea palpării intră în coadă și pleacă singură după el')
o('B29', FL, "  if (s.inZbor.length > 0 || s.coada.length > 0 || !idleProaspat(s)) return 'fara-idle';",
  "  if (s.inZbor.length > 0 || !idleProaspat(s)) return 'fara-idle';", 'garzi',
  'Continuă pleacă cu o comandă a omului încă în coadă')

# După recenzia Opus 5.6 a lui 3.Bn-2 (51045249767), felia 3.Bn-3: nicio procedură nouă între Oprește și banner; motivul
# procedurii judecat înaintea lui `fara-idle` la butoanele lucrării.
o('B30', SE, "    const stare = f.asteaptaBanner ? null : f.raport?.stare ?? null;",
  "    const stare = f.raport?.stare ?? null;", 'garzi',
  'un zero apăsat între Oprește și banner (după un Idle venit înainte) intră în coadă: G10 pleacă după banner, deși zero-ul e „pierdut”')
o('B31', PC, "  return procedura && (refuz === null || refuz === 'fara-idle') ? 'procedura' : refuz;",
  "  return refuz ?? (procedura ? 'procedura' : null);", 'garzi',
  'Continuă, la o oprire M6 cu palparea în curs, spune „aștept oprirea mașinii”, nu capătul procedurii')

SETURI = {
  'garzi': ['test/unit/sender.garzi.test.ts', 'test/unit/sender.flux.test.ts'],
  'proceduri': ['test/unit/sender.proceduri.test.ts'],
  'extensii': ['test/unit/masina.extensii.test.ts'],
}
E2E = []
