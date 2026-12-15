import type { BandaDop, CaneluraDoc, FrezaRest, IncrucisariDoc, FundPlat, Incrustatie, IncrustatieDreapta, IncrustatieV, Operatie, Urechi } from '../model/document.ts';
import { cuDegrosare, cuFinisare, type SchimbareDegrosare, type SchimbareFinisare } from '../model/finisare.ts';
import { PUNTI_DOP_DREPT } from '../model/incrustatie.ts';
import { pasLateralTextura, texturaImplicita } from '../model/texturaDoc.ts';
import { formaPeRandRelief } from '../model/formaFrezei.ts';
import type { ValoriRelief } from '../ui/exportRelief.ts';
import type {
  BandaOperatie, FormaRand, FrezaRestOperatie, FundPlatOperatie, IncrustatieDreaptaOperatie, IncrustatieOperatie, OrigineFreza, SculaOperatie,
  ValoriLucru, ValoriOperatie,
} from '../ui/exportRand.ts';

/**
 * Originea unei freze scrise de Exportă (ADR 0300 §4–§5; frezele operației din 16.A↑b-3, cele în plus din 16.A↑b-5), peste
 * freza `x` (cea din document cu valorile rândului): fără câmpul `origine` (un apelant fără rând în fereastră), `x` rămâne cu
 * originea din document; `null` (scrisă de mână) scoate originea, valorile de lucru și tăișul, iar numele, dacă era al frezei
 * din bibliotecă (`vechi` are origine), devine `numeMana`; o origine scrie numele, id-ul și versiunea, valorile de lucru și
 * tăișul ei, la locul lor dacă documentul le avea (un Exportă fără nicio schimbare scrie aceeași freză, la octet), iar cele pe
 * care freza aleasă nu le are pleacă.
 */
function cuOrigine(
  vechi: Operatie['scula'] | undefined, x: Operatie['scula'], origine: OrigineFreza | null | undefined, numeMana: string, regimMana?: ValoriLucru | null,
): Operatie['scula'] {
  if (origine === undefined) return x;
  if (origine === null) {
    if (!vechi?.biblioteca) return cuRegimMana(x, regimMana);
    const { biblioteca: _b, regim: _r, tais: _t, lungimeLibera: _l, coada: _c, ...fara } = x;
    void _b; void _r; void _t; void _l; void _c;
    return cuRegimMana({ ...fara, nume: numeMana }, regimMana);
  }
  const c: Record<string, unknown> = {
    ...x, nume: origine.nume, biblioteca: { id: origine.biblioteca.id, rev: origine.biblioteca.rev },
    ...(origine.regim ? { regim: { turatie: origine.regim.turatie, avans: origine.regim.avans, plonjare: origine.regim.plonjare } } : {}),
    ...(origine.tais !== undefined ? { tais: origine.tais } : {}),
    ...(origine.lungimeLibera !== undefined ? { lungimeLibera: origine.lungimeLibera } : {}),
    ...(origine.coada !== undefined ? { coada: origine.coada } : {}),
  };
  if (origine.regim === undefined) delete c['regim'];
  if (origine.tais === undefined) delete c['tais'];
  if (origine.lungimeLibera === undefined) delete c['lungimeLibera'];
  if (origine.coada === undefined) delete c['coada'];
  return c as Operatie['scula'];
}

/**
 * Valorile de lucru scrise de mână pe o freză fără origine (ADR 0291 §3, felia 28.8↑p): `undefined` le lasă pe cele din `x`;
 * `null` scoate câmpul; altfel îl scrie, la locul lui dacă `x` îl avea (cu aceleași valori, aceeași freză, la octet).
 */
function cuRegimMana(x: Operatie['scula'], regim: ValoriLucru | null | undefined): Operatie['scula'] {
  if (regim === undefined) return x;
  if (regim === null) {
    if (!('regim' in x)) return x;
    const { regim: _r, ...fara } = x;
    void _r;
    return fara;
  }
  return { ...x, regim: { turatie: regim.turatie, avans: regim.avans, plonjare: regim.plonjare } };
}

/**
 * Numele unei freze scrise de mână, după formă: „freza plata”, „freza V60”, „freza V30 varf 0.25”, „freza bila”, „freza toroidala
 * r1”, „freza profilata”.
 */
function numeDupaForma(f: FormaRand | undefined): string {
  if (!f) return 'freza plata';
  if (f.tip === 'bila') return 'freza bila';
  if (f.tip === 'toroidala') return `freza toroidala r${f.raza}`;
  if (f.tip === 'profil') return 'freza profilata';
  return `freza V${f.unghi}${(f.varf ?? 0) > 0 ? ` varf ${f.varf}` : ''}`;
}

/**
 * Scula scrisă de Exportă (ADR 0084, ADR 0090, ADR 0303): numărul și diametrul rândului, forma lui (în V cu unghiul și vârful,
 * bila, toroidala cu raza colțului, sau plată: câmpul pleacă); forma de pe același fel se ÎMBINĂ cu cea din document (un câmp
 * necunoscut rămâne), iar vârful 0 (ascuțit) nu se scrie (ADR 0092). Numele urmează forma doar când ea se schimbă (`numeDupaForma`),
 * ca un Exportă fără schimbare să nu scrie o comandă.
 */
function sculaScrisa(o: Operatie['scula'], s: SculaOperatie): Operatie['scula'] {
  // Scrisă de mână (ADR 0300 §4, felia 16.A↑b-3): numele vechi era al frezei din bibliotecă, deci și el pleacă, după formă.
  const numeMana = numeDupaForma(s.forma);
  const { forma: vechea, ...baza } = o;
  const f = s.forma;
  if (f?.tip === 'v') {
    const varf = f.varf ?? 0;
    const v = vechea?.tip === 'v' ? vechea : undefined;
    const nume = v && v.unghi === f.unghi && (v.varf ?? 0) === varf ? o.nume : numeMana;
    const { varf: _v, ...formaVeche } = v ?? {};
    void _v;
    return cuOrigine(o, { ...baza, numar: s.numar, diametru: s.diametru, nume, forma: { ...formaVeche, tip: 'v', unghi: f.unghi, ...(varf > 0 ? { varf } : {}) } }, s.origine, numeMana, s.regim);
  }
  if (f?.tip === 'profil') {
    // Profilul desenat (ADR 0304, felia 16.A↑f-3): punctele rândului (aceleași ca în document, cât nu vine altă freză); pe același
    // fel, câmpurile necunoscute ale formei rămân, iar numele rămâne cât silueta e aceeași.
    const vechiul = vechea?.tip === 'profil' ? vechea : undefined;
    const puncte = f.puncte.map(([r, h]): [number, number] => [r, h]);
    const aceeasi = vechiul !== undefined && vechiul.puncte.length === puncte.length
      && vechiul.puncte.every(([r, h], i) => r === puncte[i]![0] && h === puncte[i]![1]);
    return cuOrigine(o, { ...baza, numar: s.numar, diametru: s.diametru, nume: aceeasi ? o.nume : numeMana, forma: { ...(vechiul ?? {}), tip: 'profil', puncte } }, s.origine, numeMana, s.regim);
  }
  if (f) {
    // Bila și toroidala (ADR 0303, felia 16.A↑e-4): pe același fel, forma din document se îmbină (un câmp necunoscut rămâne),
    // iar numele rămâne cât forma e aceeași.
    const acelasiFel = vechea?.tip === f.tip ? vechea : undefined;
    const aceeasi = acelasiFel !== undefined && (f.tip === 'bila' || (acelasiFel.tip === 'toroidala' && acelasiFel.raza === f.raza));
    const forma = f.tip === 'bila' ? { ...(acelasiFel ?? {}), tip: 'bila' as const } : { ...(acelasiFel ?? {}), tip: 'toroidala' as const, raza: f.raza };
    return cuOrigine(o, { ...baza, numar: s.numar, diametru: s.diametru, nume: aceeasi ? o.nume : numeMana, forma }, s.origine, numeMana, s.regim);
  }
  return cuOrigine(o, { ...baza, numar: s.numar, diametru: s.diametru, nume: vechea ? 'freza plata' : o.nume }, s.origine, numeMana, s.regim);
}

/**
 * Fundul plat scris de Exportă (ADR 0091): freza dreaptă și pasul rândului peste cel din document (ÎMBINAT: un câmp
 * necunoscut rămâne, ordinea cheilor la fel); freza e plată, deci o `forma` veche pleacă; numele nou, „freza dreapta”; originea
 * din „Frezele mele” ca la freza operației (`cuOrigine`, felia 16.A↑b-5).
 */
function fundScris(o: FundPlat | undefined, f: FundPlatOperatie): FundPlat {
  const { forma: _forma, ...baza } = o?.scula ?? { numar: f.numar, nume: 'freza dreapta', diametru: f.diametru };
  void _forma;
  const { rest: _rest, ...fara } = o ?? {};
  void _rest;
  const rest = restScris(o?.rest, f.rest ?? [], 'freza dreapta');
  const scula = cuOrigine(o?.scula, { ...baza, numar: f.numar, diametru: f.diametru }, f.origine, 'freza dreapta');
  return { ...fara, scula, pasLateral: f.pasLateral, ...(rest.length > 0 ? { rest } : {}) };
}

/**
 * Frezele de rest scrise de Exportă (ADR 0093), pe poziție peste cele din document (ÎMBINATE: un câmp necunoscut rămâne);
 * fiecare e plată, deci o `forma` veche pleacă; una nouă se cheamă `nume`, ca și una scrisă de mână peste una din bibliotecă
 * (`cuOrigine`, felia 16.A↑b-5).
 */
function restScris(vechi: readonly FrezaRest[] | undefined, noi: readonly FrezaRestOperatie[], nume: string): FrezaRest[] {
  return noi.map((r, i) => {
    const o = vechi?.[i];
    const { forma: _forma, ...baza } = o?.scula ?? { numar: r.numar, nume, diametru: r.diametru };
    void _forma;
    return { ...(o ?? {}), scula: cuOrigine(o?.scula, { ...baza, numar: r.numar, diametru: r.diametru }, r.origine, nume), pasLateral: r.pasLateral };
  });
}

/**
 * Incrustația cu pereți drepți scrisă de Exportă (ADR 0171): valorile rândului peste cea din document, dacă și ea are pereți
 * drepți (ÎMBINATĂ: un câmp necunoscut rămâne); frezele dopului peste ale ei, pe poziție, ca frezele de rest (fără ele, câmpul
 * pleacă: dopul se taie cu frezele locașului). Punțile dopului decupat (ADR 0174) se îmbină ca urechile, dar cele implicite nu
 * se scriu peste un dop care nu le are (un Exportă fără schimbare nu scrie o comandă); pe dopul ridicat, câmpul pleacă.
 */
function incrustatieDreaptaScrisa(o: Incrustatie | undefined, i: IncrustatieDreaptaOperatie): IncrustatieDreapta {
  const vechi = o?.fel === 'drept' ? o : undefined;
  // Locașul (ADR 0175) e al rândului: gaura se scrie din el, iar fără el câmpul pleacă (buzunarul). Treapta la fel: a rândului,
  // îmbinată peste cea veche (un câmp necunoscut al ei rămâne), cu încotro scris doar spre exterior.
  const { frezeDop: _vechi, punti: puntiVechi, locas: _locas, treapta: treaptaVeche, ...fara } = vechi ?? {};
  void _locas;
  void _vechi;
  const { frezeDop: noi, punti: puntiNoi, treapta: treaptaNoua, ...valori } = i;
  let treapta: IncrustatieDreapta['treapta'];
  if (treaptaNoua) {
    const { spre: _spre, ...baza } = treaptaVeche ?? {};
    void _spre;
    treapta = { ...baza, adancime: treaptaNoua.adancime, latime: treaptaNoua.latime, ...(treaptaNoua.spre === 'exterior' ? { spre: 'exterior' as const } : {}) };
  }
  const frezeDop = restScris(vechi?.frezeDop, noi ?? [], 'freza plata');
  const implicite = (p: Urechi): boolean => p.numar === PUNTI_DOP_DREPT.numar && p.latime === PUNTI_DOP_DREPT.latime && p.grosime === PUNTI_DOP_DREPT.grosime;
  const punti = puntiNoi && (puntiVechi || !implicite(puntiNoi)) ? { ...(puntiVechi ?? {}), ...puntiNoi } : undefined;
  return { ...fara, ...valori, fel: 'drept', ...(frezeDop.length > 0 ? { frezeDop } : {}), ...(punti ? { punti } : {}), ...(treapta ? { treapta } : {}) };
}

/**
 * Banda dopului scrisă de Exportă (ADR 0172): valorile rândului peste cea din document (ÎMBINATĂ: un câmp necunoscut rămâne, la
 * locul lui); lățimea și freza lipsă pleacă (cea mai mică, a fundului plat); freza e dreaptă (o `forma` veche pleacă), una nouă
 * se cheamă „freza dreapta”; punțile se îmbină ca urechile.
 */
function bandaScrisa(o: BandaDop | undefined, b: BandaOperatie): BandaDop {
  const vechi: Record<string, unknown> = { ...(o ?? {}) };
  if (b.latime === undefined) delete vechi['latime'];
  if (!b.freza) delete vechi['freza'];
  let freza: BandaDop['freza'];
  if (b.freza) {
    const { forma: _forma, ...baza } = o?.freza ?? { numar: b.freza.numar, nume: 'freza dreapta', diametru: b.freza.diametru };
    void _forma;
    freza = cuOrigine(o?.freza, { ...baza, numar: b.freza.numar, diametru: b.freza.diametru }, b.freza.origine, 'freza dreapta');
  }
  return {
    ...vechi, ...(b.latime !== undefined ? { latime: b.latime } : {}), decupare: b.decupare, grosimePlaca: b.grosimePlaca,
    ...(freza ? { freza } : {}), punti: { ...(o?.punti ?? {}), ...b.punti },
  } as BandaDop;
}

/**
 * Incrustația în V scrisă de Exportă (ADR 0170, ADR 0172): valorile rândului peste cea din document, dacă și ea e în V
 * (ÎMBINATĂ: un câmp necunoscut rămâne); banda, doar cu `jurDop: 'banda'` (altfel câmpul pleacă).
 */
function incrustatieVScrisa(o: Incrustatie | undefined, i: IncrustatieOperatie): IncrustatieV {
  const vechi: Record<string, unknown> = { ...(o?.fel === 'v' ? o : {}) };
  const { banda: noua, ...valori } = i;
  if (!noua) delete vechi['banda'];
  const banda = noua ? bandaScrisa(o?.fel === 'v' ? o.banda : undefined, noua) : undefined;
  return { ...vechi, ...valori, fel: 'v', ...(banda ? { banda } : {}) } as IncrustatieV;
}

/**
 * Urechile scrise de Exportă (ADR 0211): ale dialogului peste ale documentului (îmbinate, ca restul). Cu „alese pe desen”,
 * locurile alese rămân ale documentului (le scrie modul pânzei); cu „unde ține” sau cu o regulă pe laturi (c), modul ei, iar
 * locurile pleacă; la distanțe egale, modul și locurile pleacă („egale” scris de mână rămâne: un Exportă fără schimbare nu scrie
 * nimic). Numărul arătat al urechilor alese nu intră în document.
 */
function urechiDinDialog(o: Operatie['urechi'], v: ValoriOperatie['urechi']): Operatie['urechi'] {
  if (!v) return v;
  const { alese: _alese, ...dialog } = v;
  void _alese;
  if (!o) return dialog;
  const imbinate: Record<string, unknown> = { ...o, ...dialog };
  if (dialog.mod !== 'alese') delete imbinate['locuri'];
  if (dialog.mod === undefined && o.mod !== undefined && o.mod !== 'egale') delete imbinate['mod'];
  return imbinate as NonNullable<Operatie['urechi']>;
}

/**
 * Operația pe care o scrie Exportă: valorile din dialog peste cea din document, cu freza arătată. Urechile, rampa,
 * intrările, degajările și scula se
 * ÎMBINĂ, nu se înlocuiesc: un câmp necunoscut din ele rămâne (ADR 0016), iar ordinea cheilor din document (cea salvată,
 * canonică) nu se schimbă, ca un Exportă fără nicio schimbare să nu scrie o comandă (recenzia feliei 2.4).
 */
export function operatieDinDialog(o: Operatie, v: ValoriOperatie | undefined, scula: SculaOperatie): Operatie {
  const urechi = v === undefined ? o.urechi : urechiDinDialog(o.urechi, v.urechi);
  const rampa = v === undefined ? o.rampa : v.rampa && o.rampa ? { ...o.rampa, ...v.rampa } : v.rampa;
  const intrari = v === undefined ? o.intrari : v.intrari && o.intrari ? { ...o.intrari, ...v.intrari } : v.intrari;
  const colturi = v === undefined ? o.colturi : v.colturi && o.colturi ? { ...o.colturi, ...v.colturi } : v.colturi;
  // Despărțirea (ADR 0037 §8): bifată, `true`; nebifată, câmpul pleacă (lipsă = false), ca un document fără marcaj să rămână
  // octet cu octet ce era.
  const {
    despartire: _vechi, pasLateral: _pas, tip: _tip, coborare: _cob, retragereCompleta: _retr, fundPlat: _fund, directie: _dir, rest: _rest, strategie: _str,
    incrustatie: _inc, incrustatieDreapta: _incDreapta, tesire: _tes, textura: _tx, ...rest
  } = {
    ...o, ...(v ?? {}), urechi, rampa, intrari, colturi, scula: sculaScrisa(o.scula, scula),
  };
  void _vechi; void _pas; void _tip; void _cob; void _retr; void _fund; void _dir; void _rest; void _str; void _inc; void _incDreapta; void _tes;
  void _tx;
  // Decalarea (ADR 0306 §5) și capetele canelurii (§1) sunt doar ale profilului: buzunarul, găurirea și V-carve-ul nu le primesc.
  // Perna (§4, v39) e doar a teșirii, care s-a întors mai sus (`tesireScrisa`): pe orice alt fel, pleacă.
  const { decalare: _dec, canelura: _can, incrucisari: _incr, perna: _perna, ...faraDecalare } = rest;
  void _dec; void _can; void _incr; void _perna;
  // Buzunarul (ADR 0069 §1): latura interior, nimic din profil, cu pasul lateral (al rândului, al operației, sau 40 % din D).
  const tip = v === undefined ? o.tip : v.tip ?? 'profil';
  // Teșirea (ADR 0306 §3, felia 16.B↑d-4): latura interior, nimic din profil, cu peretele, pasul lateral și fundul plat ale
  // rândului (bifa scoasă: fundul pleacă). Cheile rămân la locul lor din document (`{ ...o }`, apoi atribuiri), iar `tesire` se
  // ÎMBINĂ (un câmp necunoscut rămâne), ca un Exportă fără nicio schimbare să scrie aceeași operație, octet cu octet.
  if (tip === 'tesire') return tesireScrisa(o, v, scula);
  // Textura (ADR 0307, felia 17.A↑d): la fel, cu textura și distanța dintre rânduri ale rândului.
  if (tip === 'textura') return texturaScrisa(o, v, scula);
  // Găurirea (ADR 0087 §1): latura interior, nimic din profil; ieșirea la al câtelea pas, a rândului sau a operației. Implicitul
  // (1) nu se scrie pe o operație care nu-l avea, ca un Exportă fără nicio schimbare să nu scrie o comandă.
  // V-carve-ul (ADR 0090): latura interior, nimic din profil (freza în V o cere CAM-ul, cu motiv). Fundul plat (ADR 0091): al
  // rândului (bifa scoasă: câmpul pleacă), sau al operației fără valori din dialog.
  if (tip === 'vcarve') {
    const fundPlat = v === undefined ? o.fundPlat : v.fundPlat ? fundScris(o.fundPlat, v.fundPlat) : undefined;
    // Incrustația (ADR 0170): a rândului (fără ea, câmpul pleacă), ÎMBINATĂ cu cea din document (un câmp necunoscut rămâne), sau
    // a operației fără valori din dialog.
    const incrustatie = v === undefined ? o.incrustatie : v.incrustatie ? incrustatieVScrisa(o.incrustatie, v.incrustatie) : undefined;
    return {
      ...faraDecalare, tip, latura: 'interior', urechi: null, rampa: null, intrari: null, colturi: null, ...(fundPlat ? { fundPlat } : {}),
      ...(incrustatie ? { incrustatie } : {}),
    };
  }
  if (tip === 'gaurire') {
    const retragereCompleta = v === undefined ? o.retragereCompleta : v.retragereCompleta ?? o.retragereCompleta;
    const scrie = retragereCompleta !== undefined && (retragereCompleta !== 1 || o.retragereCompleta !== undefined);
    return { ...faraDecalare, tip, latura: 'interior', urechi: null, rampa: null, intrari: null, colturi: null, ...(scrie ? { retragereCompleta } : {}) };
  }
  if (tip === 'buzunar') {
    const pasLateral = v?.pasLateral ?? o.pasLateral ?? Math.round(scula.diametru * 4) / 10;
    // Coborârea (ADR 0076): a rândului (lipsă = plonjarea, care nu se scrie), sau a operației fără valori din dialog; pe
    // același fel se ÎMBINĂ cu cea din document, ca restul (un câmp necunoscut rămâne, ordinea cheilor la fel).
    const coborare = v === undefined ? o.coborare
      : v.coborare && o.coborare?.fel === v.coborare.fel ? { ...o.coborare, ...v.coborare } : v.coborare;
    // Frezele de rest (ADR 0093): ale rândului (goală: câmpul pleacă), sau ale operației fără valori din dialog.
    const frezeRest = v === undefined ? o.rest : restScris(o.rest, v.rest ?? [], 'freza plata');
    // Strategia (ADR 0094): a rândului (inelele: câmpul pleacă), îmbinată cu cea din document; sau a operației.
    const strategie = v === undefined ? o.strategie : v.strategie ? { ...(o.strategie ?? {}), ...v.strategie } : undefined;
    // Incrustația cu pereți drepți (ADR 0171): a rândului (fără ea, câmpul pleacă), sau a operației fără valori din dialog.
    const incrustatie = v === undefined ? o.incrustatie : v.incrustatieDreapta ? incrustatieDreaptaScrisa(o.incrustatie, v.incrustatieDreapta) : undefined;
    return {
      ...faraDecalare, tip, pasLateral, latura: 'interior', urechi: null, rampa: null, intrari: null, colturi: null, ...(coborare ? { coborare } : {}),
      ...(frezeRest && frezeRest.length > 0 ? { rest: frezeRest } : {}), ...(strategie ? { strategie } : {}), ...(incrustatie ? { incrustatie } : {}),
    };
  }
  const despartire = v?.despartire ?? o.despartire;
  // Direcția pe linie (ADR 0092 §4): a rândului (ca desenul: câmpul pleacă), sau a operației fără valori din dialog; pe altă
  // latură pleacă.
  const directie = rest.latura !== 'pe-linie' ? undefined : v === undefined ? o.directie : v.directie;
  // Decalarea marginii profilate (ADR 0306 §5, felia 16.B↑a): a rândului (0 sau lipsă: câmpul pleacă), sau a operației fără
  // valori din dialog; la locul ei din document, ca un Exportă fără schimbare să scrie aceeași operație.
  const decalare = v === undefined ? o.decalare : v.decalare;
  // Capetele canelurii (ADR 0306 §1, felia 16.B↑b): ale rândului (drepte sau lipsă: câmpul pleacă), sau ale operației fără
  // valori din dialog; tot la locul lor.
  const canelura = v === undefined ? o.canelura : caneluraScrisa(o.canelura, v.canelura);
  // Încrucișările împletite (ADR 0306 §2, felia 16.B↑c): ale rândului (nebifate: câmpul pleacă), îmbinate cu cele din document,
  // deci inversările rămân; sau ale operației fără valori din dialog.
  const incrucisari = v === undefined ? o.incrucisari : incrucisariScrise(o.incrucisari, v.incrucisari);
  // Perna (ADR 0306 §4, v39) e doar a teșirii: pe un profil, pleacă.
  const { perna: _pernaProfil, ...restProfil } = rest;
  void _pernaProfil;
  const baza = laLoc(laLoc(laLoc(restProfil, 'decalare', decalare), 'canelura', canelura), 'incrucisari', incrucisari);
  return { ...baza, tip, ...(despartire ? { despartire: true } : {}), ...(directie ? { directie } : {}) };
}

/** Câmpurile altor feluri, care nu stau pe o teșire (lucrarea le refuză acolo). */
const STRAINE_TESIRII = [
  'despartire', 'coborare', 'retragereCompleta', 'directie', 'rest', 'strategie', 'incrustatie', 'incrustatieDreapta', 'decalare', 'canelura',
  'incrucisari', 'textura',
] as const;

/** Câmpurile altor feluri, care nu stau pe o textură (ușa sau lucrarea le refuză acolo). */
const STRAINE_TEXTURII = [
  'despartire', 'coborare', 'retragereCompleta', 'directie', 'rest', 'strategie', 'incrustatie', 'incrustatieDreapta', 'decalare', 'canelura',
  'incrucisari', 'fundPlat', 'tesire', 'perna',
] as const;

/**
 * Textura scrisă de Exportă (ADR 0307, felia 17.A↑d): valorile rândului ÎMBINATE peste textura din document (o cheie necunoscută
 * rămâne, la locul ei), cu distanța dintre rânduri a rândului; latura interior, nimic din profil, teșire sau pernă. Fără valori
 * (nici în rând, nici în document), cele implicite ale rolului, cu sămânța 1. Un Exportă fără nicio schimbare scrie aceeași
 * operație, octet cu octet (`{ ...o }`, apoi atribuiri pe cheile ei).
 */
function texturaScrisa(o: Operatie, v: ValoriOperatie | undefined, scula: SculaOperatie): Operatie {
  const adancime = v?.adancime ?? o.adancime;
  const pasLateral = v?.pasLateral ?? o.pasLateral ?? pasLateralTextura(scula.diametru);
  const valori = v?.textura ?? o.textura ?? texturaImplicita(scula.diametru, adancime, 1);
  const textura = { ...(o.textura ?? {}), ...valori } as NonNullable<Operatie['textura']>;
  const r: Record<string, unknown> = {
    ...o, ...(v ?? {}), scula: sculaScrisa(o.scula, scula), tip: 'textura', latura: 'interior', urechi: null, rampa: null, intrari: null,
    colturi: null, pasLateral, textura,
  };
  for (const k of STRAINE_TEXTURII) delete r[k];
  return r as Operatie;
}

/**
 * Teșirea scrisă de Exportă (felia 16.B↑d-4): peretele și pasul lateral ale rândului (altfel ale operației; o teșire nouă, V-ul de
 * 90° și 10 % din freză, ca rolul din Tăierea), fundul plat al rândului (îmbinat cu cel din document, ca la V-carve).
 */
function tesireScrisa(o: Operatie, v: ValoriOperatie | undefined, scula: SculaOperatie): Operatie {
  const fundPlat = v === undefined ? o.fundPlat : v.fundPlat ? fundScris(o.fundPlat, v.fundPlat) : undefined;
  const pasLateral = v?.pasLateral ?? o.pasLateral ?? Math.round(scula.diametru) / 10;
  const sectiune = v?.tesire?.sectiune ?? o.tesire?.sectiune ?? { fel: 'v' as const, unghi: 90 };
  const tesire = { ...(o.tesire ?? {}), sectiune: structuredClone(sectiune) } as NonNullable<Operatie['tesire']>;
  const r: Record<string, unknown> = {
    ...o, ...(v ?? {}), scula: sculaScrisa(o.scula, scula), tip: 'tesire', latura: 'interior', urechi: null, rampa: null, intrari: null,
    colturi: null, pasLateral, tesire,
  };
  for (const k of STRAINE_TESIRII) delete r[k];
  if (fundPlat) r['fundPlat'] = fundPlat;
  else delete r['fundPlat'];
  // Perna (ADR 0306 §4, felia 16.B↑e-6): a rândului, îmbinată cu cea din document (o cheie necunoscută și marginea unei perne
  // trecute pe adâncită rămân, cu ordinea cheilor la locul ei); `null` o scoate; lipsă, neschimbată (`{ ...o }` o aduce).
  if (v?.perna === null) delete r['perna'];
  else if (v?.perna !== undefined) r['perna'] = { ...(o.perna ?? {}), ...v.perna };
  return r as Operatie;
}

/**
 * Capetele canelurii scrise (felia 16.B↑b): ale rândului, îmbinate cu cele din document (un câmp necunoscut rămâne, ordinea
 * cheilor la fel); lungimea pleacă la „fus”, iar forma liniară scrisă în document rămâne (lipsa ei înseamnă tot liniară).
 */
function caneluraScrisa(vechi: CaneluraDoc | undefined, nou: ValoriOperatie['canelura']): CaneluraDoc | undefined {
  if (nou === undefined) return undefined;
  const r = { ...(vechi ?? {}), ...nou } as Record<string, unknown>;
  if (nou.lungimeRampa === undefined) delete r['lungimeRampa'];
  if (nou.forma === undefined && vechi?.forma !== 'liniar') delete r['forma'];
  return r as CaneluraDoc;
}

/**
 * Încrucișările scrise (felia 16.B↑c): ale rândului, îmbinate cu cele din document (inversările și un câmp necunoscut rămân,
 * ordinea cheilor la fel); forma liniară scrisă în document rămâne (lipsa ei înseamnă tot liniară).
 */
function incrucisariScrise(vechi: IncrucisariDoc | undefined, nou: ValoriOperatie['incrucisari']): IncrucisariDoc | undefined {
  if (nou === undefined) return undefined;
  const r = { ...(vechi ?? {}), ...nou } as Record<string, unknown>;
  if (nou.forma === undefined && vechi?.forma !== 'liniar') delete r['forma'];
  return r as IncrucisariDoc;
}

/** Câmpul opțional `k` cu valoarea dată, la locul lui din obiect (nou: la capăt); `undefined` îl scoate. */
function laLoc<T extends object>(o: T, k: string, valoare: unknown): T {
  const r = { ...o } as Record<string, unknown>;
  if (valoare === undefined) delete r[k];
  else r[k] = valoare;
  return r as T;
}

/**
 * Operația reliefului (finisarea sau degroșarea) cu valorile rândului ei din fereastra exportului (felia 18.1↑d-4, ADR 0315).
 * Se scrie doar ce s-a schimbat, la locul lui: un Exportă fără nicio schimbare dă aceeași operație, la octet. Freza: alt T o
 * păstrează (cu originea din bibliotecă); alt diametru sau altă formă o face scrisă de mână, ca în panou (`frezaFinisare`):
 * numărul, numele după formă, diametrul și forma, fără origine, valori de lucru și tăiș; pe aceeași formă în V (și toroidală, din
 * felia 18.1↑e), un câmp necunoscut al ei rămâne. Din felia 18.1↑d-5 (ADR 0316), originea frezei din „Frezele mele” se scrie ca la celelalte rânduri.
 * Degroșarea rămâne cu freza plată. Câmpurile finisării și ale degroșării se îmbină (`cuFinisare`,
 * `cuDegrosare`), iar cele opționale lăsate la implicit pleacă. O operație de alt fel rămâne cum e.
 */
export function operatieReliefDinDialog(o: Operatie, v: ValoriRelief): Operatie {
  // Doar o operație cu rândul reliefului (`operatieCuRandRelief`): un profil desenat (v32) sau o formă necunoscută rămân neatinse.
  const s = o.scula;
  if ((o.tip !== 'finisare' && o.tip !== 'degrosare') || !formaPeRandRelief(s.forma)) return o;
  const deg = o.tip === 'degrosare';
  const formaNoua = deg ? null : v.scula.forma;
  const formaVeche = s.forma?.tip === 'bila' ? 'bila' : s.forma?.tip === 'v' ? 'v' : s.forma?.tip === 'toroidala' ? 'toroidala' : null;
  const aceeasiForma = formaNoua === null ? formaVeche === null : formaNoua.tip === 'bila' ? formaVeche === 'bila'
    : formaNoua.tip === 'toroidala' ? s.forma?.tip === 'toroidala' && s.forma.raza === formaNoua.raza
    : s.forma?.tip === 'v' && s.forma.unghi === formaNoua.unghi && (s.forma.varf ?? 0) === (formaNoua.varf ?? 0);
  let scula: Operatie['scula'] = s;
  const alta = s.diametru !== v.scula.diametru || !aceeasiForma;
  if (alta) {
    if (formaNoua === null) scula = { numar: v.scula.numar, nume: 'freza plata', diametru: v.scula.diametru };
    else if (formaNoua.tip === 'bila') scula = { numar: v.scula.numar, nume: 'freza bila', diametru: v.scula.diametru, forma: { tip: 'bila' } };
    else if (formaNoua.tip === 'toroidala') {
      // Toroidala (felia 18.1↑e, ADR 0319): pe aceeași formă, un câmp necunoscut al ei rămâne, ca la V.
      const vechi = s.forma?.tip === 'toroidala' ? s.forma : { tip: 'toroidala' as const };
      scula = {
        numar: v.scula.numar, nume: numeDupaForma({ tip: 'toroidala', raza: formaNoua.raza }), diametru: v.scula.diametru,
        forma: { ...vechi, tip: 'toroidala', raza: formaNoua.raza },
      };
    } else {
      const { varf: _v, ...vechi } = s.forma?.tip === 'v' ? s.forma : { tip: 'v' as const };
      void _v;
      const varf = formaNoua.varf ?? 0;
      scula = {
        numar: v.scula.numar, nume: `freza V${formaNoua.unghi}${varf > 0 ? ` varf ${varf}` : ''}`, diametru: v.scula.diametru,
        forma: { ...vechi, tip: 'v', unghi: formaNoua.unghi, ...(varf > 0 ? { varf } : {}) },
      };
    }
  } else if (s.numar !== v.scula.numar) scula = { ...s, numar: v.scula.numar };
  // Freza din „Frezele mele” (felia 18.1↑d-5, ADR 0316), ca la celelalte rânduri (`cuOrigine`): o origine scrie numele, id-ul
  // și versiunea, valorile de lucru și tăișul; `null` (scrisă de mână) le scoate, cu numele după formă. Aceeași origine pe
  // aceeași freză lasă scula neatinsă, la octet. Un diametru sau o formă schimbate de mână, cu originea documentului încă pe
  // rând, rămân scrise de mână (ca în panou).
  const orig = v.scula.origine;
  const deMana = alta && orig !== null && orig !== undefined && s.biblioteca?.id === orig.biblioteca.id && s.biblioteca.rev === orig.biblioteca.rev;
  if (orig !== undefined && !deMana) {
    const cu = cuOrigine(s, scula, orig, scula === s ? numeDupaForma(s.forma) : scula.nume);
    if (scula !== s || JSON.stringify(cu) !== JSON.stringify(s)) scula = cu;
  }
  let r: Operatie = scula === s ? o : { ...o, scula };
  if (r.pasLateral !== v.pasLateral) r = { ...r, pasLateral: v.pasLateral };
  if (r.adancime !== v.adancime) r = { ...r, adancime: v.adancime };
  if (r.pas !== v.pas) r = { ...r, pas: v.pas };
  const c = deg ? o.degrosare : o.finisare;
  const comun: { margine?: 'trece' | null; planZero?: number | null; unghi?: number; podea?: 'plan-zero' | null } = {};
  if (c?.unghi !== v.unghi) comun.unghi = v.unghi;
  // Podeaua (felia 19.1↑l): scrisă doar când s-a schimbat.
  if ((c?.['podea'] === 'plan-zero') !== (v.podea === 'plan-zero')) comun.podea = v.podea;
  if ((c?.margine === 'trece') !== (v.margine === 'trece')) comun.margine = v.margine === 'trece' ? 'trece' : null;
  if ((c?.planZero ?? null) !== v.planZero) comun.planZero = v.planZero;
  if (deg) {
    const ch: SchimbareDegrosare = { ...comun, ...(c?.adaos !== v.adaos ? { adaos: v.adaos } : {}) };
    return Object.keys(ch).length > 0 ? cuDegrosare(r, ch) : r;
  }
  const nealiniat = o.finisare?.nealiniat === true;
  const ch: SchimbareFinisare = { ...comun, ...(nealiniat === v.aliniat ? { nealiniat: v.aliniat ? null : true } : {}) };
  return Object.keys(ch).length > 0 ? cuFinisare(r, ch) : r;
}
