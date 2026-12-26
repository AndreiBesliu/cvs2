/**
 * Rețeta corpusului de aur al documentului (ADR 0121): proiectul de probă al unui atelier, salvat de aplicația fiecărei
 * versiuni a schemei. Rulează în codul unei versiuni (sursele ei, scoase din git de `corpus-documente.ts --istorie`) și
 * folosește doar ce are orice versiune: `documentNou`, `operatieImplicita` (din v3), ușa `incarca` și `jsonCanonic`.
 *
 * Proiectul trăiește prin versiuni, ca al unui om: versiunea N deschide salvarea versiunii N − 1 cu ușa ei (deci cu
 * migrarea ei), adaugă ce a adus versiunea N (v2 grupul și a doua instanță, v3 operațiile … v23 literele unei plăcuțe, v24
 * punțile dopului decupat, v25 gaura prin foaie, v26 urechile capacului la locuri alese, v27 frezele din bibliotecă, v28 un
 * medalion în relief, v29 finisarea lui cu freza bilă, v30 degroșarea lui cu freza plată), apoi
 * salvează, după ce ușa ei a primit documentul neschimbat. v1 îl desenează de la zero. `gol` e documentul nou al lui v1.
 *
 *   node scripts/corpus-documente-reteta.ts <salvarea N − 1 | -> <ieșirea> proiect|gol [<deschis>]
 *
 * Cu `<deschis>`, rețeta scrie și documentul deschis de ușa versiunii N din salvarea N − 1, înaintea adăugirii: ce a făcut
 * atunci migrarea N − 1 → N. Proba corpusului îl compară cu migrarea de azi.
 *
 * O versiune nouă (v24) își scrie aici adăugirea, la `ADAUGIRI[24]`, cu câmpul ei.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as D from '../src/model/document.ts';
import { incarca, jsonCanonic } from '../src/model/incarcare.ts';

type Obj = Record<string, any>;

const N: number = (D as Obj)['VERSIUNE_SCHEMA'];
// Amprenta contururilor unui bloc de text (ADR 0105 §4), doar din v23 (plăcuța ei): o versiune mai veche n-are modulul.
const amprentaContururi: ((copii: unknown[]) => string) | null = N >= 23 ? (await import('../src/model/amprentaBloc.ts')).amprentaContururi as (copii: unknown[]) => string : null;
const [intrare, iesire, fel, deschis] = process.argv.slice(2);
if (!intrare || !iesire || (fel !== 'proiect' && fel !== 'gol')) throw new Error('folosire: <salvarea N − 1 | -> <ieșirea> proiect|gol [<deschis>]');

const STOC = { latime: 600, inaltime: 400, grosime: 18 };
const rad = (grade: number): number => (grade * Math.PI) / 180;
/** Rotirea cu translația, calculată ca în aplicație (cosinusul și sinusul, cu ultimele lor zecimale). */
const rot = (grade: number, e = 0, f = 0) => ({ a: Math.cos(rad(grade)), b: Math.sin(rad(grade)), c: -Math.sin(rad(grade)), d: Math.cos(rad(grade)), e, f });
const tr = (e: number, f: number, k = 1) => ({ a: k, b: 0, c: 0, d: k, e, f });

const piesa = (d: Obj, id: string): Obj => {
  const p = d['piese'].find((x: Obj) => x['id'] === id);
  if (!p) throw new Error(`v${N}: lipsește piesa ${id}`);
  return p;
};
/** Prima operație a piesei (fiecare piesă a proiectului are una). */
const op = (d: Obj, id: string): Obj => {
  const o = piesa(d, id)['operatii']?.[0];
  if (!o) throw new Error(`v${N}: piesa ${id} n-are operație`);
  return o;
};
const operatie = (id: string, forma: Obj): Obj => (D as Obj)['operatieImplicita'](id, forma);
/** O piesă nouă cu un singur element, pe foaia 1, cu operația implicită a versiunii, peste care se pun valorile date. */
function adaugaPiesa(d: Obj, id: string, forma: Obj, x: number, y: number, valori: Obj, matrice = tr(0, 0)): void {
  d['piese'].push({ id, radacina: { tip: 'element', id, forma, matrice }, operatii: [{ ...operatie(id, forma), ...valori }] });
  d['foi'][0]['instante'].push({ id, piesa: id, x, y, rotire: 0 });
}

/** v1: proiectul desenat de la zero: un capac rotit cu colțuri rotunjite, două găuri (una scalată), o plăcuță. */
function proiectV1(): Obj {
  const d: Obj = D.documentNou(STOC);
  d['elemente'].push(
    { id: 'capac', nume: 'Capac', forma: { tip: 'dreptunghi', latime: 120, inaltime: 80, razaColt: 6 }, matrice: rot(30, 120, 140) },
    { id: 'gaura-mare', forma: { tip: 'cerc', raza: 25 }, matrice: tr(400, 250) },
    { id: 'gaura-mica', forma: { tip: 'cerc', raza: 10 }, matrice: tr(300, 100, 1.5) },
    { id: 'placuta', nume: 'Plăcuță', forma: { tip: 'dreptunghi', latime: 50, inaltime: 30, razaColt: 0 }, matrice: tr(480, 60) },
  );
  d['rev'] = 4;
  return d;
}

/** Ce adaugă fiecare versiune, pe proiectul migrat de ușa ei; `rev` crește cu fiecare pas al omului. */
const ADAUGIRI: Readonly<Record<number, (d: Obj) => void>> = {
  // v2 (ADR 0024): un grup de două cercuri ca o piesă și a doua instanță a găurii mari, rotită.
  2: (d) => {
    d['piese'].push({
      id: 'pereche', nume: 'Pereche', radacina: {
        tip: 'grup', id: 'pereche', matrice: tr(0, 0), copii: [
          { tip: 'element', id: 'pereche-a', forma: { tip: 'cerc', raza: 8 }, matrice: tr(-20, 0) },
          { tip: 'element', id: 'pereche-b', forma: { tip: 'cerc', raza: 8 }, matrice: tr(20, 0) },
        ],
      },
    });
    d['foi'][0]['instante'].push({ id: 'pereche', piesa: 'pereche', x: 200, y: 300, rotire: 0 });
    d['foi'][0]['instante'].push({ id: 'gaura-mare-2', piesa: 'gaura-mare', x: 520, y: 320, rotire: 90 });
    d['rev'] += 2;
  },
  // v3 (ADR 0025): operațiile au venit din migrare; capacul se taie prin foaie cu o freză de 1/8", gaura mare mai adânc.
  3: (d) => {
    Object.assign(op(d, 'capac'), { adancime: 18.2, pas: 6.1, scula: { numar: 2, nume: 'freza 1/8', diametru: 3.175 } });
    Object.assign(op(d, 'gaura-mare'), { adancime: 10, pas: 5 });
    d['rev'] += 2;
  },
  // v4 (ADR 0027): gaura mare, în opoziție.
  4: (d) => { op(d, 'gaura-mare')['sens'] = 'opozitie'; d['rev'] += 1; },
  // v5 (ADR 0028): urechile capacului.
  5: (d) => { op(d, 'capac')['urechi'] = { numar: 4, latime: 6, grosime: 2 }; d['rev'] += 1; },
  // v6 (ADR 0029): rampa plăcuței.
  6: (d) => { op(d, 'placuta')['rampa'] = { lungime: 20 }; d['rev'] += 1; },
  // v7 (ADR 0030): intrările găurii mari.
  7: (d) => { op(d, 'gaura-mare')['intrari'] = { raza: 3 }; d['rev'] += 1; },
  // v8 (ADR 0032): plăcuța devine un locaș (interior), cu degajări dog-bone în colțuri.
  8: (d) => { Object.assign(op(d, 'placuta'), { latura: 'interior', colturi: { tip: 'dog-bone' } }); d['rev'] += 1; },
  // v9 (ADR 0034): o cale închisă, din linii, un arc și o cubică, rotită.
  9: (d) => {
    const forma = {
      tip: 'cale', inchis: true, varfuri: [
        { p: { x: 0, y: 0 }, s: { tip: 'L' } },
        { p: { x: 40, y: 0 }, s: { tip: 'A', bulge: 1 } },
        { p: { x: 40, y: 40 }, s: { tip: 'L' } },
        { p: { x: 0, y: 40 }, s: { tip: 'C', c1: { x: -15, y: 30 }, c2: { x: -15, y: 10 } } },
      ],
    };
    adaugaPiesa(d, 'semn', forma, 250, 200, { adancime: 4, pas: 2 }, rot(15));
    d['rev'] += 1;
  },
  // v10 (ADR 0037): o cale deschisă gravată pe linie; ghidajele foii (ADR 0050), unde versiunea le are.
  10: (d) => {
    const forma = {
      tip: 'cale', inchis: false, varfuri: [
        { p: { x: 0, y: 0 }, s: { tip: 'L' } },
        { p: { x: 60, y: 10 }, s: { tip: 'A', bulge: -0.4 } },
        { p: { x: 120, y: 0 }, s: { tip: 'L' } },
      ],
    };
    adaugaPiesa(d, 'linie', forma, 60, 330, { latura: 'pe-linie', adancime: 2, pas: 1 });
    if ((D as Obj)['PLAFON']?.['ghidaje'] !== undefined) d['foi'][0]['ghidaje'] = [{ id: 'g1', axa: 'x', poz: 300 }, { id: 'g2', axa: 'y', poz: 200 }];
    d['rev'] += 2;
  },
  // v11 (ADR 0069): un buzunar cu colțuri rotunjite.
  11: (d) => {
    adaugaPiesa(d, 'buzunar', { tip: 'dreptunghi', latime: 80, inaltime: 50, razaColt: 5 }, 120, 260,
      { tip: 'buzunar', latura: 'interior', adancime: 6, pas: 3, pasLateral: 2.5 });
    d['rev'] += 1;
  },
  // v12 (ADR 0076): coborârea în buzunar, în elice.
  12: (d) => { op(d, 'buzunar')['coborare'] = { fel: 'elice', unghi: 3, raza: 2 }; d['rev'] += 1; },
  // v13 (ADR 0087): o gaură de șurub cât freza, ciocănită, cu retragerea completă la a doua trecere.
  13: (d) => {
    adaugaPiesa(d, 'gaura-surub', { tip: 'cerc', raza: 3 }, 560, 40, { tip: 'gaurire', latura: 'interior', adancime: 12, pas: 4, retragereCompleta: 2 });
    d['rev'] += 1;
  },
  // v14 (ADR 0090): un V-carve cu freza V60.
  14: (d) => {
    adaugaPiesa(d, 'eticheta', { tip: 'dreptunghi', latime: 60, inaltime: 20, razaColt: 2 }, 400, 60,
      { tip: 'vcarve', latura: 'interior', adancime: 3, pas: 3, scula: { numar: 3, nume: 'V60', diametru: 12, forma: { tip: 'v', unghi: 60 } } });
    d['rev'] += 1;
  },
  // v15 (ADR 0091): fundul plat al V-carve-ului, cu o freză dreaptă.
  15: (d) => { op(d, 'eticheta')['fundPlat'] = { scula: { numar: 4, nume: 'freza plata', diametru: 3.175 }, pasLateral: 1.2 }; d['rev'] += 1; },
  // v16 (ADR 0092): gravarea pe linie cu freza de gravare (V cu vârf plat), în sens invers.
  16: (d) => {
    Object.assign(op(d, 'linie'), { scula: { numar: 5, nume: 'gravare', diametru: 3.175, forma: { tip: 'v', unghi: 30, varf: 0.2 } }, directie: 'invers' });
    d['rev'] += 1;
  },
  // v17 (ADR 0093): o freză de rest în buzunar.
  17: (d) => { op(d, 'buzunar')['rest'] = [{ scula: { numar: 6, nume: 'freza plata', diametru: 2 }, pasLateral: 0.8 }]; d['rev'] += 1; },
  // v18 (ADR 0094): buzunarul în linii paralele, la 45°.
  18: (d) => { op(d, 'buzunar')['strategie'] = { fel: 'paralel', unghi: 45 }; d['rev'] += 1; },
  // v19 (ADR 0133): ordinea de mână: fiecare operație primește rangul ei, în ordinea inversă a pieselor din listă.
  19: (d) => {
    const ops: Obj[] = d['piese'].flatMap((p: Obj) => p['operatii'] as Obj[]);
    ops.reverse().forEach((o, k) => { o['rang'] = k; });
    d['rev'] += 1;
  },
  // v20 (ADR 0170): eticheta V-carve devine locașul unei incrustații în V (jocul 0,5, fierăstrăul 2, marginea 5, fața coborâtă).
  20: (d) => { op(d, 'eticheta')['incrustatie'] = { fel: 'v', joc: 0.5, fierastrau: 2, margine: 5, jurDop: 'fata' }; d['rev'] += 1; },
  // v21 (ADR 0171): buzunarul devine locașul unei incrustații cu pereți drepți (jocul lateral 0,1, dopul ridicat, pe fund, g 0,5,
  // H 2, marginea 5), cu freza lui pentru dop (T7, Ø1,5).
  21: (d) => {
    op(d, 'buzunar')['incrustatie'] = {
      fel: 'drept', jocLateral: 0.1, dop: 'ridicat', sprijin: 'fund', joc: 0.5, fierastrau: 2, margine: 5,
      frezeDop: [{ scula: { numar: 7, nume: 'freza plata', diametru: 1.5 }, pasLateral: 0.6 }],
    };
    d['rev'] += 1;
  },
  // v22 (ADR 0172): dopul etichetei se taie cu banda îngustă, lată de 8 mm, decupat din placa de 6 mm cu freza lui (T8, Ø2) și
  // cu 3 punți de 5 × 1,5 mm.
  22: (d) => {
    const inc = op(d, 'eticheta')['incrustatie'];
    inc['jurDop'] = 'banda';
    inc['banda'] = {
      latime: 8, decupare: true, grosimePlaca: 6, freza: { numar: 8, nume: 'freza dreapta', diametru: 2 }, punti: { numar: 3, latime: 5, grosime: 1.5 },
    };
    d['rev'] += 1;
  },
  // v23 (ADR 0210 §4, §7): o plăcuță de masă, textul șablonului „Masa {nr}” (două litere-dreptunghi, cu blocul de text valid)
  // și instanța ei cu nr = 7, cu literele ei (trei), tăiate de profilul piesei.
  23: (d) => {
    if (!amprentaContururi) throw new Error('v23 fără amprenta blocului');
    const litera = (g: string, c: string, x: number, latime: number): Obj => ({
      tip: 'grup', id: g, matrice: tr(x, 0), copii: [{ tip: 'element', id: c, forma: { tip: 'dreptunghi', latime, inaltime: 8, razaColt: 0 }, matrice: tr(0, 0) }],
    });
    const sablon = [litera('l1', 'c1', 0, 5), litera('l2', 'c2', 7, 4)];
    const forma = { tip: 'dreptunghi', latime: 5, inaltime: 8, razaColt: 0 };
    const bloc = { continut: 'Masa {nr}', font: 'f:roboto', inaltime: 8, spatiere: 0, interlinie: 1.2, aliniere: 'stanga', amprenta: amprentaContururi(sablon) };
    d['piese'].push({
      id: 'masa', nume: 'Plăcuță de masă', radacina: { tip: 'grup', id: 'g', matrice: tr(0, 0), copii: sablon, text: bloc },
      operatii: [{ ...operatie('litere', forma), noduri: ['c1', 'c2'], latura: 'pe-linie', adancime: 1, pas: 1 }],
    });
    const placuta = [litera('p1', 'q1', 0, 5), litera('p2', 'q2', 7, 4), litera('p3', 'q3', 14, 3)];
    d['foi'][0]['instante'].push({
      id: 'masa-7', piesa: 'masa', x: 60, y: 330, rotire: 0, campuri: { nr: '7' },
      texte: { g: { continut: 'Masa 7', copii: placuta, operatii: { litere: ['q1', 'q2', 'q3'] } } },
    });
    d['rev'] += 1;
  },
  // v24 (ADR 0174): dopul buzunarului se decupează prin placă, cu 2 punți pe buclă de 6 × 0,8 mm.
  24: (d) => {
    const inc = op(d, 'buzunar')['incrustatie'];
    inc['dop'] = 'decupat';
    inc['punti'] = { numar: 2, latime: 6, grosime: 0.8 };
    d['rev'] += 1;
  },
  // v25 (ADR 0175): locașul buzunarului devine o gaură prin foaie; fereastra mută atunci sprijinul de pe fund pe față.
  25: (d) => {
    const inc = op(d, 'buzunar')['incrustatie'];
    inc['locas'] = 'gaura';
    inc['sprijin'] = 'fata';
    d['rev'] += 1;
  },
  // v26 (ADR 0211): urechile capacului, la locuri alese cu mausul (în coordonatele dreptunghiului lui, 120 × 80): la mijlocul
  // laturilor lungi și pe latura dreaptă.
  26: (d) => {
    const u = op(d, 'capac')['urechi'];
    u['mod'] = 'alese';
    u['locuri'] = { capac: [{ x: 60, y: 0 }, { x: 60, y: 80 }, { x: 120, y: 40 }] };
    d['rev'] += 1;
  },
  // v27 (ADR 0300 §5): freza capacului vine din bibliotecă, cu valorile ei de lucru și tăișul; freza de rest a buzunarului
  // are valorile ei, freza fundului plat al etichetei tăișul, iar freza benzii doar originea.
  27: (d) => {
    Object.assign(op(d, 'capac')['scula'], {
      biblioteca: { id: '5d0c7a2e-41f3-4b8e-9a6d-2c1e8f7b3a90', rev: 3 }, regim: { turatie: 20_000, avans: 1_200, plonjare: 400 }, tais: 22,
    });
    op(d, 'buzunar')['rest'][0]['scula']['regim'] = { turatie: 24_000, avans: 600, plonjare: 200 };
    op(d, 'eticheta')['fundPlat']['scula']['tais'] = 12;
    op(d, 'eticheta')['incrustatie']['banda']['freza']['biblioteca'] = { id: 'e9b4f1d3-07a2-4c5e-8b6f-1a3d5c7e9f02', rev: 1 };
    d['rev'] += 1;
  },
  // v28 (ADR 0310 §1, ADR 0311): o piesă nouă, „Medalion”, doar cu un relief de 240 × 160 de celule de 0,5 mm, rotit cu 15°, cu
  // două straturi (al doilea ascuns); dalele lor stau în afara documentului, aici doar amprentele hărților. Fără operații: ale
  // reliefului vin cu finisarea (18.1↑c).
  28: (d) => {
    const strat = (id: string, nume: string, mod: string, vizibil: boolean, dale: string): Obj => ({ id, nume, mod, vizibil, dale });
    d['piese'].push({
      id: 'medalion', nume: 'Medalion', operatii: [],
      radacina: {
        tip: 'element', id: 'medalion', matrice: rot(15),
        forma: {
          tip: 'relief', nx: 240, ny: 160, celula: 0.5,
          straturi: [
            strat('rozeta', 'Rozeta', 'aduna', true, '3c9a1e5b7d2f4a6c8e0b1d3f5a7c9e1b2d4f6a8c0e2b4d6f8a1c3e5b7d9f0a2c'),
            strat('chenar', 'Chenarul', 'inalt', false, 'f0e1d2c3b4a5968778695a4b3c2d1e0ff0e1d2c3b4a5968778695a4b3c2d1e0f'),
          ],
        },
      },
    });
    d['foi'][0]['instante'].push({ id: 'medalion', piesa: 'medalion', x: 200, y: 250, rotire: 0 });
    d['rev'] += 1;
  },
  // v29 (ADR 0312): medalionul se finisează cu o bilă de Ø6 (T9), liniile la 45° nealiniate, peste margine, cu planul zero la
  // 1,5 mm sub față: 8 mm podeaua, 3 mm pe trecere, 0,5 mm între linii.
  29: (d) => {
    const medalion = d['piese'].find((p: Obj) => p['id'] === 'medalion');
    medalion['operatii'].push({
      id: 'finisare', tip: 'finisare', noduri: ['medalion'], scula: { numar: 9, nume: 'Bilă 6', diametru: 6, forma: { tip: 'bila' } },
      latura: 'pe-linie', sens: 'urcare', adancime: 8, pas: 3, pasLateral: 0.5, urechi: null, rampa: null, intrari: null, colturi: null,
      finisare: { unghi: 45, nealiniat: true, margine: 'trece', planZero: 1.5 },
    });
    d['rev'] += 1;
  },
  // v30 (ADR 0313): medalionul se degroșează înaintea finisării, cu freza plată de Ø6 (T1, aceeași cu a profilurilor), cu
  // 0,5 mm adaos, liniile la 0°, peste margine și cu planul zero ca la finisare: 8 mm podeaua, 3 mm pe trecere, 2,4 mm între
  // linii.
  30: (d) => {
    const medalion = d['piese'].find((p: Obj) => p['id'] === 'medalion');
    medalion['operatii'].unshift({
      id: 'degrosare', tip: 'degrosare', noduri: ['medalion'], scula: { numar: 1, nume: 'freza plata', diametru: 6 },
      latura: 'pe-linie', sens: 'urcare', adancime: 8, pas: 3, pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null,
      degrosare: { adaos: 0.5, unghi: 0, margine: 'trece', planZero: 1.5 },
    });
    d['rev'] += 1;
  },
  // v31 (ADR 0303): o canelură pe linie, pe o cale deschisă cu un arc, cu o freză toroidală de Ø6 cu raza colțului de 1 mm
  // (T10): 1,5 mm adâncimea, într-o trecere. Lucrarea o refuză încă (CAM-ul toroidalei vine pe sub-felii); ușa o primește.
  31: (d) => {
    const forma = {
      tip: 'cale', inchis: false, varfuri: [
        { p: { x: 0, y: 0 }, s: { tip: 'L' } },
        { p: { x: 50, y: 0 }, s: { tip: 'A', bulge: 0.5 } },
        { p: { x: 80, y: 30 }, s: { tip: 'L' } },
      ],
    };
    adaugaPiesa(d, 'canelura', forma, 420, 330, {
      latura: 'pe-linie', adancime: 1.5, pas: 1.5,
      scula: { numar: 10, nume: 'Toroidală 6 r1', diametru: 6, forma: { tip: 'toroidala', raza: 1 } },
    });
    d['rev'] += 2;
  },
  // v32 (ADR 0304): o canelură pe linie cu o freză cu profilul desenat (o rotunjire Ø8, T11, fundul plat până la 1,5, apoi
  // colțul până la (4, 3)), pe o linie dreaptă: 2 mm adâncimea, într-o trecere. Lucrarea o refuză încă (CAM-ul profilului
  // vine pe sub-felii); ușa o primește.
  32: (d) => {
    const forma = {
      tip: 'cale', inchis: false, varfuri: [
        { p: { x: 0, y: 0 }, s: { tip: 'L' } },
        { p: { x: 60, y: 0 }, s: { tip: 'L' } },
      ],
    };
    adaugaPiesa(d, 'profilata', forma, 420, 380, {
      latura: 'pe-linie', adancime: 2, pas: 2,
      scula: { numar: 11, nume: 'Rotunjire 8', diametru: 8, forma: { tip: 'profil', puncte: [[0, 0], [1.5, 0], [2.2, 0.3], [3, 0.9], [3.6, 1.8], [4, 3]] } },
    });
    d['rev'] += 2;
  },
  // v33 (ADR 0306 §5): o margine profilată pe exterior, pe un dreptunghi de 40 × 30, cu aceeași rotunjire Ø8 (T11) și decalarea
  // −1 spre piesă (umărul de 1 mm la fund): 2 mm adâncimea, câte 1 mm pe trecere.
  33: (d) => {
    adaugaPiesa(d, 'margine', { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 }, 540, 340, {
      latura: 'exterior', adancime: 2, pas: 1, decalare: -1,
      scula: { numar: 11, nume: 'Rotunjire 8', diametru: 8, forma: { tip: 'profil', puncte: [[0, 0], [1.5, 0], [2.2, 0.3], [3, 0.9], [3.6, 1.8], [4, 3]] } },
    });
    d['rev'] += 2;
  },
  // v34 (ADR 0306 §1): o canelură pe linie, pe o linie deschisă de 50 mm, cu freza plată de Ø6 (T1) și rampele line de 10 mm la
  // amândouă capetele: 3 mm adâncimea, câte 1,5 mm pe trecere.
  34: (d) => {
    const forma = {
      tip: 'cale', inchis: false, varfuri: [
        { p: { x: 0, y: 0 }, s: { tip: 'L' } },
        { p: { x: 50, y: 0 }, s: { tip: 'L' } },
      ],
    };
    adaugaPiesa(d, 'rampe', forma, 520, 390, {
      latura: 'pe-linie', adancime: 3, pas: 1.5, canelura: { capete: 'amandoua', lungimeRampa: 10, forma: 'lin' },
    });
    d['rev'] += 2;
  },
  // v35 (ADR 0306 §2): o canelură împletită pe o cale deschisă care se taie pe ea însăși în (20, 20), la 90°, cu freza plată
  // de Ø6 (T1): 3 mm adâncimea, câte 1,5 mm pe trecere, jocul 0,5, rampa lină de 8 mm, încrucișarea întoarsă din punctul ei.
  35: (d) => {
    const forma = {
      tip: 'cale', inchis: false, varfuri: [
        { p: { x: 0, y: 0 }, s: { tip: 'L' } },
        { p: { x: 40, y: 40 }, s: { tip: 'L' } },
        { p: { x: 40, y: 0 }, s: { tip: 'L' } },
        { p: { x: 0, y: 40 }, s: { tip: 'L' } },
      ],
    };
    adaugaPiesa(d, 'impletita', forma, 330, 300, {
      latura: 'pe-linie', adancime: 3, pas: 1.5, incrucisari: { joc: 0.5, lungimeRampa: 8, forma: 'lin', inversate: [{ x: 20, y: 20 }] },
    });
    d['rev'] += 2;
  },
  // v36 (ADR 0306 §3): o teșire cu rotunjirea convexă de 3 mm, pe un dreptunghi de 30 × 20, cu bila de Ø6 (T9) și fundul plat
  // cu freza plată de Ø6 (T1): 4 mm adâncimea, câte 2 mm pe trecere, 0,5 mm între inele, 2,4 mm pe fund.
  36: (d) => {
    adaugaPiesa(d, 'tesita', { tip: 'dreptunghi', latime: 30, inaltime: 20, razaColt: 0 }, 260, 350, {
      tip: 'tesire', latura: 'interior', adancime: 4, pas: 2, pasLateral: 0.5,
      scula: { numar: 9, nume: 'Bilă 6', diametru: 6, forma: { tip: 'bila' } },
      tesire: { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' } },
      fundPlat: { scula: { numar: 1, nume: 'freza plata', diametru: 6 }, pasLateral: 2.4 },
    });
    d['rev'] += 2;
  },
  // v37 (ADR 0325 §1, „Implementarea 19.1↑c”): medalionul primește al treilea strat, „Monograma”, făcut dintr-o formă, cu
  // rețeta lui în document: un pătrat de 40 mm cu latura de sus în arc și o gaură triunghiulară, profilul rotunjit cu raza de
  // 3 mm și 2 mm înălțime, pe celula de 0,5 mm, de la 0,5 mm, la scara 1, cu limita la 2,5 mm. Dalele coapte stau în afara
  // documentului, aici doar amprenta lor.
  37: (d) => {
    const medalion = d['piese'].find((p: Obj) => p['id'] === 'medalion');
    const v = (x: number, y: number, s: Obj = { tip: 'L' }): Obj => ({ p: { x, y }, s });
    medalion['radacina']['forma']['straturi'].push({
      id: 'monograma', nume: 'Monograma', mod: 'aduna', vizibil: true,
      dale: '7a1c3e5f9b2d4f6a8c0e1b3d5f7a9c2e4b6d8f0a1c3e5b7d9f2a4c6e8b0d1f3a',
      reteta: {
        tip: 'forma', celula: 0.5,
        contururi: [
          { varfuri: [v(40, 20), v(80, 20), v(80, 60, { tip: 'A', bulge: 0.25 }), v(40, 60)] },
          { varfuri: [v(52, 30), v(68, 30), v(60, 48)] },
        ],
        profil: { fel: 'rotunjit', raza: 3, inaltime: 2 },
        start: 0.5, scara: 1, limita: 2.5,
      },
    });
    d['rev'] += 1;
  },
  // v38 (ADR 0350 §1, „Implementarea 20.1↑c-5”): un model 3D, „vaza.stl” (2 480 de triunghiuri, în inch), culcat pe fața „față”,
  // cu un sfert de tură și oglindit pe X, la scara 0,8 și celula 0,1 mm: 60,96 × 40,64 × 25,4 mm după așezare, rotit cu 20° pe
  // foaie. Rețeaua stă în afara documentului, aici doar amprenta ei.
  38: (d) => {
    d['piese'].push({
      id: 'vaza', nume: 'Vaza', operatii: [],
      radacina: {
        tip: 'element', id: 'vaza', matrice: rot(20),
        forma: {
          tip: 'model', retea: '5e0b9a7c3d1f2e4a6c8b0d9f7e5a3c1b2d4f6e8a0c9b7d5f3e1a2c4b6d8f0e9a', fisier: 'vaza.stl', triunghiuri: 2480,
          cutie: { min: [-1.25, -1, 0], max: [1.25, 1, 3] },
          asezare: { unitate: 'inch', fata: 'fata', tura: 1, oglX: true, scara: [0.8, 0.8, 0.8] },
          celula: 0.1, marime: [60.96, 40.64, 25.4],
        },
      },
    });
    d['foi'][0]['instante'].push({ id: 'vaza', piesa: 'vaza', x: 470, y: 230, rotire: 0 });
    d['rev'] += 1;
  },
  // v39 (ADR 0306 §4, „Documentul (v39)”): o pernă ridicată (Raised Round) pe un dreptunghi de 50 × 30 mm cu colțurile de
  // 12 mm: secțiunea rotundă convexă de 3 mm, înălțimea scalată pe lățimea locală, banda coborâtă de 8 mm, cu fundul plat pe
  // bandă (freza dreaptă Ø6), la 4 mm.
  39: (d) => {
    adaugaPiesa(d, 'perna', { tip: 'dreptunghi', latime: 50, inaltime: 30, razaColt: 12 }, 140, 120, {
      tip: 'tesire', latura: 'interior', adancime: 4, pas: 2, pasLateral: 0.5,
      scula: { numar: 9, nume: 'Bilă 6', diametru: 6, forma: { tip: 'bila' } },
      tesire: { sectiune: { fel: 'rotund', raza: 3, spre: 'convex' } },
      perna: { sens: 'ridicat', inaltime: 'latime', margine: 8 },
      fundPlat: { scula: { numar: 1, nume: 'freza plata', diametru: 6 }, pasLateral: 2.4 },
    });
    d['rev'] += 2;
  },
  // v40 (ADR 0350 §4, „Documentul (v40)”): vaza din v38 se degroșează cu freza plată de Ø6 (T1, 0,5 mm adaos, liniile la 0°) și
  // se finisează cu bila de Ø6 (T9, liniile la 90°, 0,8 mm între ele), amândouă cu vârful modelului la fața plăcii, podeaua
  // la fundul plăcii (18 mm: vaza e mai înaltă, ADR 0350 §3, deci se taie doar până acolo), 4 mm pe trecere.
  40: (d) => {
    const vaza = d['piese'].find((p: Obj) => p['id'] === 'vaza');
    vaza['operatii'].push(
      {
        id: 'degrosare', tip: 'degrosare', noduri: ['vaza'], scula: { numar: 1, nume: 'freza plata', diametru: 6 },
        latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null,
        degrosare: { adaos: 0.5, unghi: 0 },
      },
      {
        id: 'finisare', tip: 'finisare', noduri: ['vaza'], scula: { numar: 9, nume: 'Bilă 6', diametru: 6, forma: { tip: 'bila' } },
        latura: 'pe-linie', sens: 'urcare', adancime: 18, pas: 4, pasLateral: 0.8, urechi: null, rampa: null, intrari: null, colturi: null,
        finisare: { unghi: 90 },
      },
    );
    d['rev'] += 2;
  },
  // v41 (ADR 0307, „Documentul (v41)”): o textură pe un dreptunghi de 60 × 30 mm, cu bila de Ø6 (T9): rândurile la 20°, la
  // 4 mm, scobiturile în arc de 6–14 mm, suprapuse cu cel mult 2 mm, adânci de 0,4–1 mm, sămânța 2026, „Înăuntru”.
  41: (d) => {
    adaugaPiesa(d, 'textura', { tip: 'dreptunghi', latime: 60, inaltime: 30, razaColt: 0 }, 220, 120, {
      tip: 'textura', latura: 'interior', adancime: 1, pas: 3, pasLateral: 4,
      scula: { numar: 9, nume: 'Bilă 6', diametru: 6, forma: { tip: 'bila' } },
      textura: { unghi: 20, lungimeMin: 6, lungimeMax: 14, suprapunere: 2, adancimeMin: 0.4, samanta: 2026, forma: 'arc', margine: 'inauntru' },
    });
    d['rev'] += 1;
  },
  // v42 (ADR 0392 §1): un profil pe dinafară al unui pătrat de 40 mm, cu freza plată Ø6 (T10) prinsă cu 25 mm afară, coada Ø6 și
  // tăișul de 22 mm; adânc de 12, deci judecata de la export are ce socoti (mandrina la 25 de vârf, lemnul la 12).
  42: (d) => {
    adaugaPiesa(d, 'prindere', { tip: 'dreptunghi', latime: 40, inaltime: 40, razaColt: 0 }, 300, 120, {
      latura: 'exterior', adancime: 12, pas: 3,
      scula: { numar: 10, nume: 'Plată 6, prinsă la 25', diametru: 6, tais: 22, lungimeLibera: 25, coada: 6 },
    });
    d['rev'] += 1;
  },
  // v43 (ADR 0394 §2, „Documentul (v43)”): vaza din v38 (25,4 mm, mai înaltă decât placa de 18) se taie doar în felia ei de
  // sus, de la 7,4 la 25,4 mm (cât placa); medalionul din v28 doar în felia lui de jos, de la 0 la 2,5 mm.
  43: (d) => {
    d['piese'].find((p: Obj) => p['id'] === 'vaza')['radacina']['forma']['felie'] = { jos: 7.4, sus: 25.4 };
    d['piese'].find((p: Obj) => p['id'] === 'medalion')['radacina']['forma']['felie'] = { jos: 0, sus: 2.5 };
    d['rev'] += 2;
  },
  // v44 (ADR 0350, „Forma în document (20.1↑f-3)”): finisarea vazei din v40 se face doar până la 2 mm în jurul siluetei
  // modelului, iar celulele fără rețea primesc nivelul 3 mm (zona `contur`, cu marginea implicită: freza rămâne înăuntru).
  44: (d) => {
    const vaza = d['piese'].find((p: Obj) => p['id'] === 'vaza');
    const finisare = vaza['operatii'].find((o: Obj) => o['id'] === 'finisare');
    finisare['zona'] = { fel: 'contur', distanta: 2, inJur: 'nivel', nivel: 3 };
    d['rev'] += 1;
  },
  // v45 (ADR 0327, felia 19.1↑l): degroșarea și finisarea vazei cu podeaua la planul zero (`podea: 'plan-zero'`), cum le pune
  // rolul „Relief 3D”; adâncimea scrisă rămâne marginea de jos.
  45: (d) => {
    const vaza = d['piese'].find((p: Obj) => p['id'] === 'vaza');
    for (const o of vaza['operatii']) if (o['tip'] === 'degrosare' || o['tip'] === 'finisare') o[o['tip']]['podea'] = 'plan-zero';
    d['rev'] += 1;
  },
  // v46 (ADR 0331 §4, felia 10.4↑y): două cote de poziție pe foaia 0, libere: X-ul colțului (300, 200) față de originea foii
  // și Y-ul lui față de zero-ul (100, 50), cu linia la stânga și cotul de 4. Cotele nu se taie: programul rămâne același.
  46: (d) => {
    const f = d['foi'][0];
    f['cote'] = [
      ...(Array.isArray(f['cote']) ? f['cote'] : []),
      { id: 'poz-x', fel: 'pozitie', axa: 'x', puncte: [{ x: 300, y: 200 }], linie: { d: 40 } },
      { id: 'poz-y', fel: 'pozitie', axa: 'y', puncte: [{ x: 300, y: 200 }, { x: 100, y: 50 }], linie: { d: -60, u: 4 } },
    ];
    d['rev'] += 1;
  },
  // v47 (ADR 0350, „Implementarea (20.1↑k)”): medalionul primește un strat conservativ, „Din model”, făcut de „Fă relief din
  // model” (valorile sunt maximul suprafeței pe celulă); dalele lui stau în afara documentului, aici doar amprenta lor.
  47: (d) => {
    const medalion = d['piese'].find((p: Obj) => p['id'] === 'medalion');
    medalion['radacina']['forma']['straturi'].push({
      id: 'din-model', nume: 'Din model', mod: 'inalt', vizibil: true,
      dale: '3c5e7a9b1d2f4a6c8e0b2d4f6a8c1e3b5d7f9a2c4e6b8d0f1a3c5e7b9d2f4a6c', conservativ: true,
    });
    d['rev'] += 1;
  },
  // v48 (ADR 0352, felia 20.2↑a): decuparea 3D. Un model nou, „brosa.stl” (960 de triunghiuri, 30 × 20 × 8 mm, așezat drept,
  // celula 0,25), degroșat cu freza plată Ø6 (T1) și decupat din placă cu aceeași freză: profilul pe dinafară pe model, cât
  // placa (18 mm), 6 mm pe trecere, patru urechi de 8 × 3 mm. Rețeaua stă în afara documentului, aici doar amprenta ei.
  48: (d) => {
    const plata = { numar: 1, nume: 'freza plata', diametru: 6 };
    d['piese'].push({
      id: 'brosa', nume: 'Broșa',
      radacina: {
        tip: 'element', id: 'brosa', matrice: tr(0, 0),
        forma: {
          tip: 'model', retea: '7a1c3e5b9d2f4a6c8e0b1d3f5a7c9e2b4d6f8a0c1e3b5d7f9a2c4e6b8d0f1a3c', fisier: 'brosa.stl', triunghiuri: 960,
          cutie: { min: [0, 0, 0], max: [30, 20, 8] }, asezare: {}, celula: 0.25, marime: [30, 20, 8],
        },
      },
      operatii: [
        {
          id: 'degrosare', tip: 'degrosare', noduri: ['brosa'], scula: plata, latura: 'pe-linie', sens: 'urcare', adancime: 8, pas: 4,
          pasLateral: 2.4, urechi: null, rampa: null, intrari: null, colturi: null, degrosare: { adaos: 0.5, unghi: 0 },
        },
        {
          id: 'decupare', tip: 'profil', noduri: ['brosa'], scula: plata, latura: 'exterior', sens: 'urcare', adancime: 18, pas: 6,
          urechi: { numar: 4, latime: 8, grosime: 3 }, rampa: null, intrari: null, colturi: null,
        },
      ],
    });
    d['foi'][0]['instante'].push({ id: 'brosa', piesa: 'brosa', x: 60, y: 300, rotire: 0 });
    d['rev'] += 2;
  },
};

let doc: Obj;
if (fel === 'gol') {
  if (N !== 1) throw new Error('documentul gol e al versiunii 1');
  doc = D.documentNou(STOC);
} else if (N === 1) {
  doc = proiectV1();
} else {
  const r = incarca(JSON.parse(readFileSync(intrare, 'utf8')));
  if (!r.ok) throw new Error(`v${N} nu deschide salvarea versiunii dinainte: ${r.motiv}`);
  doc = structuredClone(r.doc) as Obj;
  if (deschis) writeFileSync(deschis, jsonCanonic(doc));
  const adauga = ADAUGIRI[N];
  if (!adauga) throw new Error(`v${N} n-are adăugirea ei în rețetă`);
  adauga(doc);
}
// Salvarea, ca în aplicație: JSON-ul canonic; ușa versiunii trebuie s-o redeschidă neschimbată.
const text = jsonCanonic(doc);
const inapoi = incarca(JSON.parse(text));
if (!inapoi.ok) throw new Error(`v${N}: ușa refuză proiectul salvat: ${inapoi.motiv}`);
if (jsonCanonic(inapoi.doc) !== text) throw new Error(`v${N}: ușa schimbă proiectul salvat`);
writeFileSync(iesire, text);
console.log(`v${N} ${fel}: ${text.length} octeți`);
