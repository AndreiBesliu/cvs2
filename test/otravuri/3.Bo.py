# Lista de otrăvuri a feliei 3.Bo (palparea cu raportarea în inch și portul serial, ADR 0152; felia 3 din auditul din 21.12),
# 22.12.2026, aleasă de autor: unitatea citită înaintea căutării, conversia în mm a atingerii, a lui G92 și a lui TLO;
# FluidNC (`$Report/Inches`) și unitatea neștiută; unitatea în sesiune fără comenzi în plus; panoul; emulatorul în inch; bucla
# portului serial (erorile trecătoare, eroarea fatală, capătul fluxului, închiderea noastră). Se rulează cu
# `scripts/otravuri.py`, dintr-o clonă a ramurii, după commit.
# o(id, fis, vechi, nou, set, ce): `vechi` apare EXACT o dată în fișier; altfel VOID.
O = []


def o(id, fis, vechi, nou, set, ce):
    O.append(dict(id=id, fis=fis, vechi=vechi, nou=nou, set=set, ce=ce))


PC = 'src/machine/proceduri.ts'
RS = 'src/machine/raspunsuri.ts'
SE = 'src/machine/sesiune.ts'
EM = 'src/machine/emulator.ts'
SR = 'src/machine/serial.ts'
FX = 'src/machine/flux.ts'

# Palparea: unitatea, înainte de căutare; conversia.
o('U01', PC, "      return { stare: { ...s, pas: 'unitati', modal }, comanda: '$$' };",
  "      return { stare: { ...s, pas: 'offset', modal, unitati: 'mm' }, comanda: '$#' };", 'proceduri',
  'palparea nu mai citește unitatea: cu $13=1, atingerea în inch e luată drept mm și Z0 iese cu 24 mm greșit')
o('U02', PC, "      const z = inMm(zr, s.unitati);", "      const z = zr;", 'proceduri',
  'atingerea fină, în inch, intră în G10 L2 ca mm')
o('U03', PC, "        stare: { ...s, pas: 'cauta', decalajZ: inMm(decalajZ, s.unitati) },",
  "        stare: { ...s, pas: 'cauta', decalajZ },", 'proceduri',
  'G92 Z și TLO, în inch, scăzute ca mm')
o('U04', PC, "      if (unitati === null) return { stare: { ...s, pas: 'unitati-fluidnc' }, comanda: '$Report/Inches' };",
  "      if (unitati === null) return { stare: { ...s, pas: 'offset', unitati: 'mm' }, comanda: '$#' };", 'proceduri',
  'fără $13 în $$ (FluidNC), unitatea e presupusă mm: cu $Report/Inches=On, Z0 greșit')
o('U05', PC, "      if (unitati === null) return esuat('unitati');",
  "      if (unitati === null) return { stare: { ...s, pas: 'offset', unitati: 'mm' }, comanda: '$#' };", 'proceduri',
  'unitatea neștiută e ghicită mm: palparea coboară și scrie')
o('U06', PC, "  if (typeof e.rezultat === 'number') return s.pas === 'unitati-fluidnc' ? esuat('unitati', e.rezultat) : esuat('eroare', e.rezultat);",
  "  if (typeof e.rezultat === 'number') return esuat('eroare', e.rezultat);", 'proceduri',
  'un $Report/Inches refuzat (GRBL 1.1) spune „controlerul a refuzat o comandă”, nu „unitatea neștiută”')
o('U07', PC, "      return { stare: { ...s, pas: 'retrage', zAtingere: inMm(z, s.unitati) }, comanda: jog(p.retragere) };",
  "      return { stare: { ...s, pas: 'retrage', zAtingere: z }, comanda: jog(p.retragere) };", 'proceduri',
  'prima atingere, ținută în inch (panoul ar spune Z −0,984 al mașinii până la atingerea fină)')
# Analizorul și conversia.
o('U08', RS, "    if (v === '1' || v === 'on' || v === 'true') return 'inch';", "    if (v === '1') return 'inch';", 'proceduri',
  '$Report/Inches=On (FluidNC) nu e recunoscut drept inch')
o('U09', RS, "export const inMm = (v: number, u: UnitatiRaport | null): number => (u === 'inch' ? v * MM_PE_INCH : v);",
  "export const inMm = (v: number, u: UnitatiRaport | null): number => (u === 'inch' ? v : v);", 'proceduri',
  'nicio conversie: inch drept mm')
o('U10', RS, "  if (!p || u !== 'inch') return p;", "  return p;", 'proceduri',
  'panoul arată inch drept mm, deși unitatea e știută')
o('U11', RS, "    const m = /^\\$(?:13|report\\/inches)=(.*)$/i.exec(d.trim());",
  "    const m = /^\\$(?:13|report\\/inches)=(.*)$/.exec(d.trim());", 'proceduri',
  '„$Report/Inches=On” (cu majuscule, cum îl scrie FluidNC) nu se citește')
# Sesiunea: unitatea fără comenzi în plus.
o('U12', SE, "        this.manualeUnitati.set(e.id, unitatiDinSetari([linieCurata(e.text)]));",
  "        void e;", 'proceduri',
  'un $13=1 trimis de om nu schimbă unitatea: panoul arată inch drept mm')
o('U13', SE, "      if (a.rezultat === 'ok') this.puneUnitati(scrisa, true);",
  "      this.puneUnitati(scrisa, true);", 'proceduri',
  'un $13=… refuzat de controler schimbă totuși unitatea')
o('U14', SE, "    if (u !== null) this.puneUnitati(u);", "    void u;", 'proceduri',
  'un $$ citit de om nu spune unitatea')
o('U15', SE, "        this.s = { ...this.s, wcsActiv: null, repornire: false, unitatiRaport: null };",
  "        this.s = { ...this.s, wcsActiv: null, repornire: false };", 'proceduri',
  'după o repornire ($RST poate pune $13=0), unitatea de dinainte rămâne')
o('U16', SE, "      ...this.s, conexiune: 'deconectat', transport: null, eroare: motiv, wcsActiv: null, familie: null, alarma: null, repornire: false,\n      unitatiRaport: null,",
  "      ...this.s, conexiune: 'deconectat', transport: null, eroare: motiv, wcsActiv: null, familie: null, alarma: null, repornire: false,", 'proceduri',
  'după deconectare, unitatea controlerului de dinainte rămâne')
# U17 (unitatea palpării spusă sesiunii din starea procedurii) a scăpat: era de prisos, fiindcă răspunsul la `$$` al palpării
# trece oricum prin `raspuns`, care citește unitatea. Linia s-a scos, cu otrava.
o('U18', SE, "      if (!e.id.startsWith('#') && /^\\$(13|REPORT\\/INCHES)=/.test(linieCurata(e.text))) {",
  "      if (!e.id.startsWith('#') && /^\\$13=/.test(linieCurata(e.text))) {", 'proceduri',
  '$Report/Inches=On trimis de om (FluidNC) nu schimbă unitatea')
# Emulatorul.
o('U19', EM, "    if (!this.setari.get(13)) return f3(v);", "    return f3(v);", 'proceduri',
  'emulatorul raportează mereu în mm: probele cu $13=1 n-ar mai vedea inch')
o('U20', EM, "  private viteza0(v: number): string { return this.setari.get(13) ? (v / 25.4).toFixed(1) : String(Math.round(v)); }",
  "  private viteza0(v: number): string { return String(Math.round(v)); }", 'proceduri',
  'avansul raportat rămâne în mm/min cu $13=1')
# Portul serial.
o('U21', SR, "const trecatoare = (e: unknown): boolean => e instanceof DOMException && ERORI_TRECATOARE.has(e.name);",
  "const trecatoare = (e: unknown): boolean => e instanceof DOMException && e.name === '';", 'serial',
  'o eroare trecătoare de linie (perturbații de la ax) închide sesiunea în mijlocul lucrării')
o('U22', SR, "        await elibereaza();\n        laInchidere(motiv);", "        laInchidere(motiv);", 'serial',
  'după o eroare fatală portul rămâne deschis: „Conectează” cade până la reîncărcare')
o('U23', SR, "        if (inchis) { laInchidere(null); return; }", "", 'serial',
  'închiderea noastră e raportată ca pierderea portului (cu motiv)')
o('U24', SR, "              if (done) { capat = true; break; }", "              if (done) break;", 'serial',
  'după capătul fluxului, bucla ia altul: se învârte în gol dacă `readable` rămâne')
o('U25', SR, "    try { scriitor.releaseLock(); } catch { /* o scriere încă în drum: portul se închide oricum */ }", "", 'serial',
  'scriitorul rămâne luat: port.close() e refuzat, portul rămâne deschis')

# După recenziile 51038638745 (Opus 5.5) și 51038651965 (Opus 5.6), felia 3.Bo-2.
o('U26', RS, "/^\\$\\/?[A-Za-z0-9_]+(?:\\/[A-Za-z0-9_]+)*=/.test(t)", "/^\\$\\d+=/.test(t)", 'proceduri',
  '`$Report/Inches=Off` iese necunoscut: palparea la FluidNC primește un răspuns gol și se oprește mereu cu `unitati`')
o('U27', SR, "            pierdut?.();\n", "", 'serial',
  'după o eroare trecătoare, sesiunea nu află că s-au pierdut octeți: bucata de linie se lipește de cea de după')
# U28 (aruncarea cozii liniei rupte) a scăpat: coada singură nu face o linie validă, deci codul nu schimba nimic și a fost scos.
o('U29', SE, "  private datePierdute(t: Transport): void {\n    this.rest = '';", "  private datePierdute(t: Transport): void {", 'proceduri',
  'bucata de linie începută rămâne și se lipește de cea de după: un raport cu Z −2,010 în loc de −25,010')
o('U30', SE, "    if (f.inZbor.length > 0 || cuPunctDeReluare(f.faza) || f.asteaptaBanner || inCurs(this.s.procedura)) {\n      this.inchis('date-pierdute');",
  "    if (false) {\n      this.inchis('date-pierdute');", 'proceduri',
  'cu un jog (sau o atingere) în drum, octeții pierduți nu închid legătura: un ok sau PRB pierdut trece neobservat')
o('U31', EM, "    if (n === 13) this.contorWco = 0;\n", "", 'proceduri',
  'emulatorul nu retrimite WCO după $13: până la 9 rapoarte, panoul scade un WCO în mm dintr-o poziție în inch')
o('U32', SE, "    this.s = { ...this.s, unitatiRaport: u, ...(uita ? { flux: { ...this.s.flux, wco: null } } : {}) };",
  "    this.s = { ...this.s, unitatiRaport: u };", 'proceduri',
  'sesiunea ține WCO-ul în mm după $13=1: poziția de lucru afișată e greșită câteva secunde')
o('U33', SE, "    const uita = scrisa || veche !== null;", "    const uita = true;", 'proceduri',
  'unitatea aflată prima dată (un $$) uită WCO-ul, deși era deja în unitatea ei: poziția dispare fără motiv')

# După recenziile lui 3.Bo-2 (51045708002, Opus 5.5; 51045712730, Opus 5.6), felia 3.Bo-3; U13, U14 și U30 reancorate pe codul
# nou (rămăseseră VOID).
o('U34', SE, " || f.asteaptaBanner || inCurs(this.s.procedura)) {", " || inCurs(this.s.procedura)) {", 'proceduri',
  'bannerul de după Oprește, pierdut, lasă sesiunea să-l aștepte la nesfârșit, cu Pornește oprit și consola în coadă')
o('U35', SE, "    if (f.inZbor.length > 0 || cuPunctDeReluare(f.faza)", "    if (f.inZbor.length > 0 || IN_LUCRARE.has(f.faza)", 'proceduri',
  'la o oprire M0 / M6, bannerul unei reporniri pierdut: Continuă trimite restul programului după o placă fără poziție')
o('U36', SE, "    const uita = scrisa || veche !== null;", "    const uita = veche !== null;", 'proceduri',
  'un $13=1 scris imediat după conectare (unitatea neștiută) ține WCO-ul în mm: poziția de lucru greșită')

# După recenziile lui 3.Bn-3 și 3.Bo-3 (51052971539, Opus 5.5; 51052989739, Opus 5.6), felia 3.Bo-4: motivul procedurii
# înlocuiește doar „fără Idle”.
o('U37', PC, "  return procedura && (refuz === null || refuz === 'fara-idle') ? 'procedura' : refuz;",
  "  return procedura ? 'procedura' : refuz;", 'garzi',
  'fără program, cât ține un zero, Pornește spune „aștept procedura”, apoi rămâne oprit fără să spună de ce')

# După recenzia lui 3.Bo-4 (51054759155, Opus 5.5), felia 3.Bo-5: o comandă în drum sau în coadă e „fără Idle”, nu „faza”.
o('U38', FX, "  if (!['pregatit', 'terminat', 'pierdut'].includes(s.faza)) return 'faza';",
  "  if (!['pregatit', 'terminat', 'pierdut'].includes(s.faza) || s.inZbor.length > 0 || s.coada.length > 0) return 'faza';", 'garzi',
  'cât coboară palparea (G38.2 în drum), Pornește e oprit fără motiv: mesajul procedurii apare doar între pași')

SETURI = {
  'garzi': ['test/unit/sender.garzi.test.ts'],
  'proceduri': ['test/unit/sender.inch.test.ts', 'test/unit/sender.proceduri.test.ts'],
  'serial': ['test/unit/sender.serial.test.ts'],
}
E2E = []
