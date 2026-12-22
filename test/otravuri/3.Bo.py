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
o('U13', SE, "      if (a.rezultat === 'ok') this.s = { ...this.s, unitatiRaport: scrisa };",
  "      this.s = { ...this.s, unitatiRaport: scrisa };", 'proceduri',
  'un $13=… refuzat de controler schimbă totuși unitatea')
o('U14', SE, "    if (u !== null) this.s = { ...this.s, unitatiRaport: u };", "    void u;", 'proceduri',
  'un $$ citit de om nu spune unitatea')
o('U15', SE, "        this.s = { ...this.s, wcsActiv: null, repornire: false, unitatiRaport: null };",
  "        this.s = { ...this.s, wcsActiv: null, repornire: false };", 'proceduri',
  'după o repornire ($RST poate pune $13=0), unitatea de dinainte rămâne')
o('U16', SE, "      ...this.s, conexiune: 'deconectat', transport: null, eroare: motiv, wcsActiv: null, familie: null, alarma: null, repornire: false,\n      unitatiRaport: null,",
  "      ...this.s, conexiune: 'deconectat', transport: null, eroare: motiv, wcsActiv: null, familie: null, alarma: null, repornire: false,", 'proceduri',
  'după deconectare, unitatea controlerului de dinainte rămâne')
o('U17', SE, "    this.s = { ...this.s, procedura: { fel: 'palpare', stare }, ...(stare.unitati !== null ? { unitatiRaport: stare.unitati } : {}) };",
  "    this.s = { ...this.s, procedura: { fel: 'palpare', stare } };", 'proceduri',
  'unitatea citită de palpare nu ajunge la panou')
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

SETURI = {
  'proceduri': ['test/unit/sender.inch.test.ts', 'test/unit/sender.proceduri.test.ts'],
  'serial': ['test/unit/sender.serial.test.ts'],
}
E2E = []
