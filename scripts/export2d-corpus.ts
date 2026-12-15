/**
 * Corpusul exportului 2D (ADR 0088, ADR 0089): un document cu cazurile grele, trecut prin ușă, exportat ca `corpus.dxf`,
 * `corpus.svg`, `corpus.pdf` și `corpus.eps` în dosarul dat. Oracolul independent (`test/oracles-py/export2d.py`, ezdxf) îl recitește și îl compară cu
 * valorile pe hârtie, scrise acolo din aceeași descriere, nu din cod. Descrierea, pe scurt (foaia 600 × 400):
 * - piesa A (instanța în (0, 0)):
 *   - `drept`: dreptunghiul 200 × 100 cu colțurile R10, rotit 30° în jurul colțului lui stânga-jos, mutat în (150, 100);
 *     profil exterior;
 *   - `cerc`: R50 în (400, 250), profil interior; `mic`: R0,01 în (10, 10), fără operație; `mare`: R10 sub scara 2,5,
 *     rotit 45°, în (300, 330), adică R25, tot interior;
 *   - `s`: calea deschisă: cubica (300, 50) → (400, 50) cu punctele (330, 110), (370, −10), linia până la (450, 50), apoi
 *     semicercul cu bulge 1 până la (500, 50) (centrul (475, 50), R25, trece prin (475, 25)); profil pe linie;
 *   - `oval`: calea închisă din 4 cubice, „elipsa” 40 × 20 cu centrul (100, 300), k = 0,5522847498; buzunar;
 *   - `d`: calea închisă amestecată: (200, 300) L (260, 300) C[(290, 300), (290, 350)] (260, 350) L (200, 350)
 *     A[bulge −0,5] (200, 300); profil exterior;
 * - piesa B (instanța în (0, 0)), rădăcina oglindită (x → 560 − x): dreptunghiul 40 × 20 cu colțurile R5 în (0, 0) și
 *   cercul R3 în (20, 380), cu găurire;
 * - piesa C, instanța rotită 90° în (580, 20): cercul R5 în (10, 0) al piesei ajunge în (580, 30); profil exterior.
 * Cu conturul foii (stratul FOAIE).
 *
 * Al doilea document, al cotelor (ADR 0330 §7, felia 10.4↑c-1), exportat ca `cote.dxf`, `cote.svg`, `cote.pdf` și `cote.eps`
 * prin intrarea aplicației (`exportaVectori`, cu „Cu cotele”): foaia 300 × 200 cu conturul ei, fără forme, cu patru cote
 * dezlegate, desenate cu stilul și cifrele implicite (săgeți pline de 2,5 mm, cifrele de 3,5 mm deasupra, golul 1, depășirea
 * 2; zecimalele tăiate, virgula), pe stratul `DIM_1`, portocaliu (#ff8800), cu liniile de 0,25 mm:
 * - `h`: orizontala între (20, 20) și (120, 40), cu linia la d = 15;
 * - `v`: verticala între (200, 20) și (210, 80), cu linia la d = 20;
 * - `u`: unghiul cu vârful (40, 120), laturile spre (60, 120) și (40, 140), arcul de rază 25;
 * - `d`: diametrul cercului cu centrul (240, 150) și punctul (260, 150), cifra în afară, la d = 8.
 * Cifrele sunt trăsăturile fontului inclus cu o singură linie (Relief SingleLine), citit aici de cititorul aplicației.
 * Fișierele `cote.*` se scriu cu felul de dinainte (cotele DXF-ului ca linii și cifre, cifrele ca trăsături).
 *
 * Al treilea document (felia 10.4↑c-2): aceleași patru cote, plus încă trei, toate dezlegate, pe același strat:
 * - `a`: aliniata între (130, 80) și (160, 120), lungă de 50, cu linia la d = 10;
 * - `r`: raza cercului cu centrul (110, 175) prin (125, 175), R15, cifra în afară, la d = 6;
 * - `w`: unghiul dintre laturile (245, 30)–(285, 30) și (250, 45)–(270, 65), cu arcul de rază 30 și textul „2x<>”.
 * Exportat ca `cote-dim.dxf` (cotele ca DIMENSION, cifrele ca trăsături) și `cote-text.dxf`, `.svg`, `.pdf`, `.eps` (cotele ca
 * DIMENSION, cifrele ca text).
 *
 * Al patrulea document (felia 10.4↑c-2), exportat ca `cote-ascii.pdf`, cu cifrele ca text: o orizontală între (20, 100) și
 * (280, 100), cu linia la d = 20 și textul ei, `TEXT_ASCII`: toate semnele ASCII tipăribile (fără `<>` alăturate), apoi ° ± × Ø;
 * centrarea lui în PDF cere lățimea lui Helvetica a fiecărui semn.
 *
 * Al cincilea document (felia 10.4↑e-2), exportat ca `cote-lungime.dxf`, `.svg` și `.pdf` (cu cotele DXF-ului ca DIMENSION:
 * lungimea n-are una și iese ca linii și cifre), cu cifrele ca trăsături: două lungimi dezlegate, la ultima lungime văzută:
 * - `L`: latura curbă de 63 mm, cu capătul în (150, 160) și eticheta în sus (u = 90°, d = 10), cu simbolul arcului;
 * - `K`: conturul de 320 mm, cu capătul în (60, 180) și eticheta spre stânga (u = 180°, d = 6), „L 320”.
 *
 * Al șaselea document (ADR 0331 §4, documentul v46), exportat ca `cote-pozitie.dxf` (cotele ca DIMENSION ordinate, cifrele ca
 * trăsături) și `cote-pozitie.svg`: două cote de poziție libere, cu golul de 1 mm și cifrele de 3,5 mm (late de 0,6 · 3,5 pe
 * semn), fiecare cu cifra după capătul liniei, la golul ei, centrată pe linie:
 * - `P`: X-ul punctului (60, 50) față de originea foii, linia în sus, lungă de 40: din (60, 51) până la (60, 90), „60”;
 * - `R`: Y-ul punctului (200, 120) față de zero-ul ales (150, 100), linia la stânga, lungă de 30, cu cotul de 4 pe Y: drept
 *   până la x = 175, oblic până la (172,5; 124), drept până la (170, 124), „20”.
 *
 * Notele operațiilor (ADR 0332, felia 10.4↑z-6), pe foaia goală a cotelor, fără conturul foii, ca `note.dxf`, `note.svg`
 * și `note.pdf`, pe stratul DIM_1 (#ff8800, 0,25), la înălțimea de 3,5 mm (`NOTE_COTE`): nota „Exterior 3 mm” a unei piese
 * cu cutia (50, 40)–(150, 100), centrată deasupra ei, cu mijlocul bazei la (100, 102,1); găurile „2× Ø30 adânc 8 mm” la
 * cercul cu centrul (220, 100) și raza 15: săgeata din (220 + 15·√½, 100 + 15·√½) până la (220 + 18,5·√½, 100 + 18,5·√½),
 * umărul de 1,75 spre dreapta, textul cu baza la 1,225 sub cot, începând la 2,45 după el (lățimea lui, în Helvetica).
 * Felia 10.4↑z-7: încă o notă, „Degroșare 2 mm”, a piesei cu cutia (50, 130)–(150, 170), cu mijlocul bazei la (100, 172,1): ș
 * scris cu glifa lui (scommaaccent), pe codul 130 al codării PDF-ului și al EPS-ului (`note.eps`, trecut prin Ghostscript).
 * Felia 10.4↑z-8: aceleași trei note ca trăsăturile fontului cu o singură linie (Relief SingleLine, al cifrelor cotelor), în
 * `note-trasaturi.dxf`: fără MTEXT, cu fiecare notă centrată unde era mijlocul bazei textului, majuscula de 3,5 mm.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { VERSIUNE_SCHEMA } from '../src/model/document.ts';
import { incarca } from '../src/model/incarcare.ts';
import { vectoriFoaie } from '../src/io/vectori.ts';
import { scrieDxf } from '../src/io/dxfExport.ts';
import { scrieSvg } from '../src/io/svgExport.ts';
import { scriePdf } from '../src/io/pdfExport.ts';
import { scrieEps } from '../src/io/epsExport.ts';
import { readFileSync } from 'node:fs';
import { exportaVectori } from '../src/io/exportVectori.ts';
import { exportaLaser } from '../src/io/laser.ts';
import { feliiPeZ, type GrilaZ } from '../src/io/feliiZ.ts';
import { profilLaser } from '../src/io/profilLaser.ts';
import { formatImplicit, STIL_IMPLICIT } from '../src/model/desenCota.ts';
import { cifreDinFont } from '../src/text/cifreCote.ts';
import { citesteFont } from '../src/text/font.ts';

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const SCULA = { numar: 1, nume: 'freza plata', diametru: 6 };
type Op = Record<string, unknown>;
const op = (id: string, noduri: string[], extra: Op = {}): Op => ({
  id, tip: 'profil', noduri, scula: { ...SCULA }, latura: 'exterior', sens: 'urcare', adancime: 3, pas: 3,
  urechi: null, rampa: null, intrari: null, colturi: null, ...extra,
});
const L = { tip: 'L' }, A = (bulge: number) => ({ tip: 'A', bulge }), C = (c1: [number, number], c2: [number, number]) => ({ tip: 'C', c1: { x: c1[0], y: c1[1] }, c2: { x: c2[0], y: c2[1] } });
const v = (x: number, y: number, s: object) => ({ p: { x, y }, s });
const K = 0.5522847498;
const cos30 = Math.cos(Math.PI / 6), sin30 = Math.sin(Math.PI / 6);

export const CORPUS = {
  schema: 13, rev: 0,
  piese: [
    {
      id: 'A',
      radacina: {
        tip: 'grup', id: 'ra', matrice: { ...I }, copii: [
          { tip: 'element', id: 'drept', matrice: { a: cos30, b: sin30, c: -sin30, d: cos30, e: 150, f: 100 }, forma: { tip: 'dreptunghi', latime: 200, inaltime: 100, razaColt: 10 } },
          { tip: 'element', id: 'cerc', matrice: { ...I, e: 400, f: 250 }, forma: { tip: 'cerc', raza: 50 } },
          { tip: 'element', id: 'mic', matrice: { ...I, e: 10, f: 10 }, forma: { tip: 'cerc', raza: 0.01 } },
          { tip: 'element', id: 'mare', matrice: { a: 2.5 * Math.SQRT1_2, b: 2.5 * Math.SQRT1_2, c: -2.5 * Math.SQRT1_2, d: 2.5 * Math.SQRT1_2, e: 300, f: 330 }, forma: { tip: 'cerc', raza: 10 } },
          {
            tip: 'element', id: 's', matrice: { ...I }, forma: {
              tip: 'cale', inchis: false, varfuri: [v(300, 50, C([330, 110], [370, -10])), v(400, 50, L), v(450, 50, A(1)), v(500, 50, L)],
            },
          },
          {
            tip: 'element', id: 'oval', matrice: { ...I }, forma: {
              tip: 'cale', inchis: true, varfuri: [
                v(140, 300, C([140, 300 + 20 * K], [100 + 40 * K, 320])),
                v(100, 320, C([100 - 40 * K, 320], [60, 300 + 20 * K])),
                v(60, 300, C([60, 300 - 20 * K], [100 - 40 * K, 280])),
                v(100, 280, C([100 + 40 * K, 280], [140, 300 - 20 * K])),
              ],
            },
          },
          {
            tip: 'element', id: 'd', matrice: { ...I }, forma: {
              tip: 'cale', inchis: true, varfuri: [v(200, 300, L), v(260, 300, C([290, 300], [290, 350])), v(260, 350, L), v(200, 350, A(-0.5))],
            },
          },
        ],
      },
      operatii: [
        op('o1', ['drept', 'd']),
        op('o2', ['cerc', 'mare'], { latura: 'interior' }),
        op('o3', ['s'], { latura: 'pe-linie' }),
        op('o4', ['oval'], { tip: 'buzunar', latura: 'interior', pasLateral: 2.4 }),
      ],
    },
    {
      id: 'B',
      radacina: {
        tip: 'grup', id: 'rb', matrice: { a: -1, b: 0, c: 0, d: 1, e: 560, f: 0 }, copii: [
          { tip: 'element', id: 'mdrept', matrice: { ...I }, forma: { tip: 'dreptunghi', latime: 40, inaltime: 20, razaColt: 5 } },
          { tip: 'element', id: 'gaura', matrice: { ...I, e: 20, f: 380 }, forma: { tip: 'cerc', raza: 3 } },
        ],
      },
      operatii: [op('o5', ['gaura'], { tip: 'gaurire', latura: 'interior' })],
    },
    {
      id: 'C',
      radacina: { tip: 'element', id: 'rc', matrice: { ...I, e: 10, f: 0 }, forma: { tip: 'cerc', raza: 5 } },
      operatii: [op('o6', ['rc'])],
    },
  ],
  foi: [{
    id: 'f1', stoc: { latime: 600, inaltime: 400, grosime: 18 }, instante: [
      { id: 'ia', piesa: 'A', x: 0, y: 0, rotire: 0 },
      { id: 'ib', piesa: 'B', x: 0, y: 0, rotire: 0 },
      { id: 'ic', piesa: 'C', x: 580, y: 20, rotire: 90 },
    ],
  }],
};

/** Notele corpusului (felia 10.4↑z-6), cu textele gata scrise, ca în aplicație. */
export const NOTE_COTE = {
  note: [
    { fel: 'nota', cutie: { minX: 50, minY: 40, maxX: 150, maxY: 100 }, text: 'Exterior 3 mm' },
    { fel: 'gauri', centru: { x: 220, y: 100 }, raza: 15, text: '2× Ø30 adânc 8 mm' },
    { fel: 'nota', cutie: { minX: 50, minY: 130, maxX: 150, maxY: 170 }, text: 'Degroșare 2 mm' },
  ],
  inaltime: 3.5,
  strat: { nume: 'DIM_1', culoare: '#ff8800', grosime: 0.25 },
} as const;

const Q = (x: number, y: number): { x: number; y: number } => ({ x, y });
export const CORPUS_COTE = {
  schema: 28, rev: 0, piese: [],
  foi: [{
    id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 18 }, instante: [], cote: [
      { id: 'h', fel: 'orizontala', puncte: [Q(20, 20), Q(120, 40)], linie: { d: 15 } },
      { id: 'v', fel: 'verticala', puncte: [Q(200, 20), Q(210, 80)], linie: { d: 20 } },
      { id: 'u', fel: 'unghi', puncte: [Q(40, 120), Q(60, 120), Q(40, 140)], linie: { d: 25, s1: 1, s2: 1 } },
      { id: 'd', fel: 'diametru', puncte: [Q(240, 150), Q(260, 150)], linie: { d: 8 } },
    ],
  }],
};
export const STRAT_COTE = { nume: 'DIM_1', culoare: '#ff8800', grosime: 0.25 };
export const TEXT_ASCII = `${Array.from({ length: 95 }, (_, k) => String.fromCharCode(32 + k)).join('')}°±×Ø`;
export const CORPUS_COTE_ASCII = {
  ...CORPUS_COTE,
  foi: [{ ...CORPUS_COTE.foi[0]!, cote: [{ id: 'q', fel: 'orizontala', puncte: [Q(20, 100), Q(280, 100)], linie: { d: 20 }, text: TEXT_ASCII }] }],
};
export const CORPUS_COTE_LUNGIME = {
  ...CORPUS_COTE,
  foi: [{
    ...CORPUS_COTE.foi[0]!, cote: [
      { id: 'L', fel: 'lungime', puncte: [Q(150, 160)], linie: { d: 10, u: 90 }, urma: { l: 63, curba: true } },
      { id: 'K', fel: 'lungime', puncte: [Q(60, 180)], linie: { d: 6, u: 180 }, pe: 'contur', urma: { l: 320, curba: false } },
    ],
  }],
};
// Cotele de poziție (ADR 0331 §4, documentul v46): schema curentă, fiindcă felul `pozitie` e al lui v46.
export const CORPUS_COTE_POZITIE = {
  ...CORPUS_COTE, schema: VERSIUNE_SCHEMA,
  foi: [{
    ...CORPUS_COTE.foi[0]!, cote: [
      { id: 'P', fel: 'pozitie', axa: 'x', puncte: [Q(60, 50)], linie: { d: 40 } },
      { id: 'R', fel: 'pozitie', axa: 'y', puncte: [Q(200, 120), Q(150, 100)], linie: { d: -30, u: 4 } },
      { id: 'N', fel: 'pozitie', axa: 'x', puncte: [Q(40, 150), Q(100, 0)], linie: { d: 20 } },
    ],
  }],
};
export const CORPUS_COTE_2 = {
  ...CORPUS_COTE,
  foi: [{
    ...CORPUS_COTE.foi[0]!, cote: [
      ...CORPUS_COTE.foi[0]!.cote,
      { id: 'a', fel: 'aliniata', puncte: [Q(130, 80), Q(160, 120)], linie: { d: 10 } },
      { id: 'r', fel: 'raza', puncte: [Q(110, 175), Q(125, 175)], linie: { d: 6 } },
      { id: 'w', fel: 'unghi', puncte: [Q(245, 30), Q(285, 30), Q(250, 45), Q(270, 65)], linie: { d: 30, s1: 1, s2: 1 }, text: '2x<>' },
    ],
  }],
};

/**
 * Corpusul laserului (ADR 0390, feliile 17.D↑a și 17.D↑a-2), la schema curentă, exportat ca `laser.svg` și `laser.dxf`
 * (`exportaLaser`). Oracolul lui e `test/oracles-py/export2d_laser.py`, cu valorile pe hârtie scrise din descrierea de aici.
 * Foaia 300 × 200, groasă de 6; un profil sau un buzunar „prin foaie” are adâncimea 6, unul „puțin adânc”, 3:
 * - piesa P (instanța în (0, 0)):
 *   - `rama`: dreptunghiul 120 × 80 în (20, 20), profil exterior prin foaie → TAIERE; `gaura`: cercul R10 în (50, 60) și
 *     `fanta`: dreptunghiul 30 × 10 în (90, 55), profil interior prin foaie → TAIERE, înăuntrul ramei;
 *   - `linie`: calea deschisă (30, 30) → (130, 30), profil pe linie puțin adânc → MARCARE;
 *   - `rotund`: cercul R6 în (110, 85), buzunar puțin adânc → GRAVARE; `v`: dreptunghiul 20 × 10 în (30, 80), V-carve →
 *     GRAVARE;
 *   - `burghiu`: cercul R3 în (130, 40), găurire → nu iese; `nota`: cercul R2 în (200, 150), fără operație → nu iese;
 *   - `treapta`: dreptunghiul 20 × 10 în (60, 35), profil exterior puțin adânc → MARCARE (o linie arsă, nu o tăietură);
 *   - `fanta2`: calea deschisă (95, 70) → (125, 70), profil pe stânga prin foaie → TAIERE, înăuntrul ramei și după ea în
 *     arbore (se taie înaintea ramei);
 *   - `prin`: calea deschisă (150, 120) → (290, 120), profil pe linie prin foaie → TAIERE;
 *   - `gol`: cercul R5 în (240, 160), buzunar prin foaie → TAIERE (o gaură);
 *   - `margine`: calea deschisă (0, 95) → (40, 95), profil pe stânga prin foaie → TAIERE, o fantă care intră în ramă din
 *     marginea ei, desenată de afară (17.D↑a-3: se taie înaintea ramei);
 *   - `traversa`: calea deschisă (5, 75) → (150, 75), profil pe linie prin foaie → TAIERE, cu ambele capete afară, care
 *     traversează rama (se taie înaintea ei);
 *   - `sus` și `dreapta`: căile deschise (100, 100) → (100, 85) și (140, 50) → (125, 50), profil pe linie prin foaie → TAIERE,
 *     care pornesc chiar de pe latura de sus, respectiv din dreapta, a ramei și intră în ea (recenzia 47599617696: se taie
 *     înaintea ramei);
 * - piesa Q (instanța în (160, 20)): `q`: dreptunghiul 100 × 60 cu colțurile R5, profil exterior prin foaie → TAIERE; `qg`:
 *   cercul R5 în (50, 30) al piesei, adică (210, 50), profil interior prin foaie → TAIERE, înăuntrul lui `q`.
 * Ordinea: GRAVARE (rotund, v), MARCARE (linie, treapta), TAIERE cu cele dinăuntru întâi, în ordinea arborelui (gaura, fanta,
 * fanta2, margine, traversa, sus, dreapta, qg), apoi cele de afară (rama, prin, gol, q).
 */
export const CORPUS_LASER = {
  schema: 41, rev: 0,
  piese: [
    {
      id: 'P',
      radacina: {
        tip: 'grup', id: 'rp', matrice: { ...I }, copii: [
          { tip: 'element', id: 'rama', matrice: { ...I, e: 20, f: 20 }, forma: { tip: 'dreptunghi', latime: 120, inaltime: 80, razaColt: 0 } },
          { tip: 'element', id: 'gaura', matrice: { ...I, e: 50, f: 60 }, forma: { tip: 'cerc', raza: 10 } },
          { tip: 'element', id: 'fanta', matrice: { ...I, e: 90, f: 55 }, forma: { tip: 'dreptunghi', latime: 30, inaltime: 10, razaColt: 0 } },
          { tip: 'element', id: 'linie', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(30, 30, L), v(130, 30, L)] } },
          { tip: 'element', id: 'rotund', matrice: { ...I, e: 110, f: 85 }, forma: { tip: 'cerc', raza: 6 } },
          { tip: 'element', id: 'v', matrice: { ...I, e: 30, f: 80 }, forma: { tip: 'dreptunghi', latime: 20, inaltime: 10, razaColt: 0 } },
          { tip: 'element', id: 'burghiu', matrice: { ...I, e: 130, f: 40 }, forma: { tip: 'cerc', raza: 3 } },
          { tip: 'element', id: 'nota', matrice: { ...I, e: 200, f: 150 }, forma: { tip: 'cerc', raza: 2 } },
          { tip: 'element', id: 'treapta', matrice: { ...I, e: 60, f: 35 }, forma: { tip: 'dreptunghi', latime: 20, inaltime: 10, razaColt: 0 } },
          { tip: 'element', id: 'fanta2', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(95, 70, L), v(125, 70, L)] } },
          { tip: 'element', id: 'prin', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(150, 120, L), v(290, 120, L)] } },
          { tip: 'element', id: 'gol', matrice: { ...I, e: 240, f: 160 }, forma: { tip: 'cerc', raza: 5 } },
          { tip: 'element', id: 'margine', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(0, 95, L), v(40, 95, L)] } },
          { tip: 'element', id: 'traversa', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(5, 75, L), v(150, 75, L)] } },
          { tip: 'element', id: 'sus', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(100, 100, L), v(100, 85, L)] } },
          { tip: 'element', id: 'dreapta', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(140, 50, L), v(125, 50, L)] } },
        ],
      },
      operatii: [
        op('t1', ['rama'], { adancime: 6 }),
        op('t2', ['gaura', 'fanta'], { latura: 'interior', adancime: 6 }),
        op('m1', ['linie'], { latura: 'pe-linie' }),
        op('s1', ['treapta']),
        op('t5', ['fanta2'], { latura: 'stanga', adancime: 6 }),
        op('t6', ['prin'], { latura: 'pe-linie', adancime: 6 }),
        op('t8', ['margine'], { latura: 'stanga', adancime: 6 }),
        op('t9', ['traversa'], { latura: 'pe-linie', adancime: 6 }),
        op('t10', ['sus', 'dreapta'], { latura: 'pe-linie', adancime: 6 }),
        op('t7', ['gol'], { tip: 'buzunar', latura: 'interior', pasLateral: 2.4, adancime: 6 }),
        op('b1', ['rotund'], { tip: 'buzunar', latura: 'interior', pasLateral: 2.4 }),
        op('v1', ['v'], { tip: 'vcarve', latura: 'interior', scula: { numar: 3, nume: 'V60', diametru: 12, forma: { tip: 'v', unghi: 60 } } }),
        op('g1', ['burghiu'], { tip: 'gaurire', latura: 'interior' }),
      ],
    },
    {
      id: 'Q',
      radacina: {
        tip: 'grup', id: 'rq', matrice: { ...I }, copii: [
          { tip: 'element', id: 'q', matrice: { ...I }, forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 5 } },
          { tip: 'element', id: 'qg', matrice: { ...I, e: 50, f: 30 }, forma: { tip: 'cerc', raza: 5 } },
        ],
      },
      operatii: [op('t3', ['q'], { adancime: 6 }), op('t4', ['qg'], { latura: 'interior', adancime: 6 })],
    },
    {
      // Recenzia 47606396836: o piesă concavă, cu o crestătură în V din latura de sus până în (30, 30), și o tăietură pe linie
      // prin foaie, (50, 30) → (10, 30), cu capetele strict înăuntru, care atinge vârful crestăturii exact la mijloc.
      id: 'R',
      radacina: {
        tip: 'grup', id: 'rr', matrice: { ...I }, copii: [
          { tip: 'element', id: 'cresta', matrice: { ...I }, forma: { tip: 'cale', inchis: true, varfuri: [
            v(0, 0, L), v(60, 0, L), v(60, 60, L), v(40, 60, L), v(30, 30, L), v(20, 60, L), v(0, 60, L),
          ] } },
          { tip: 'element', id: 'prinvarf', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(50, 30, L), v(10, 30, L)] } },
        ],
      },
      operatii: [op('t11', ['cresta'], { adancime: 6 }), op('t12', ['prinvarf'], { latura: 'pe-linie', adancime: 6 })],
    },
    {
      // Recenzia 47614420078: o piesă în S (o coloană și un pătrat sus-dreapta) și oglinda ei, fiecare cu o tăietură pe linie
      // prin foaie care intră în piesă și apoi merge pe latura (25, 25)–(50, 25), în sensul în care codul de dinainte greșea.
      id: 'S',
      radacina: {
        tip: 'grup', id: 'rs', matrice: { ...I }, copii: [
          { tip: 'element', id: 'es', matrice: { ...I }, forma: { tip: 'cale', inchis: true, varfuri: [
            v(0, 0, L), v(25, 0, L), v(25, 25, L), v(50, 25, L), v(50, 50, L), v(0, 50, L),
          ] } },
          { tip: 'element', id: 'pes', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(22.5, 25, L), v(47.5, 25, L)] } },
        ],
      },
      operatii: [op('t13', ['es'], { adancime: 6 }), op('t14', ['pes'], { latura: 'pe-linie', adancime: 6 })],
    },
    {
      id: 'O',
      radacina: {
        tip: 'grup', id: 'ro', matrice: { ...I }, copii: [
          { tip: 'element', id: 'eo', matrice: { ...I }, forma: { tip: 'cale', inchis: true, varfuri: [
            v(0, 50, L), v(25, 50, L), v(25, 25, L), v(50, 25, L), v(50, 0, L), v(0, 0, L),
          ] } },
          { tip: 'element', id: 'peo', matrice: { ...I }, forma: { tip: 'cale', inchis: false, varfuri: [v(47.5, 25, L), v(22.5, 25, L)] } },
        ],
      },
      operatii: [op('t15', ['eo'], { adancime: 6 }), op('t16', ['peo'], { latura: 'pe-linie', adancime: 6 })],
    },
  ],
  foi: [{
    id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 6 }, instante: [
      { id: 'ip', piesa: 'P', x: 0, y: 0, rotire: 0 },
      { id: 'iq', piesa: 'Q', x: 160, y: 20, rotire: 0 },
      { id: 'ir', piesa: 'R', x: 160, y: 130, rotire: 0 },
      { id: 'is', piesa: 'S', x: 20, y: 130, rotire: 0 },
      { id: 'io', piesa: 'O', x: 80, y: 130, rotire: 0 },
    ],
  }],
};

/**
 * Gravarea umplută cu două operații suprapuse (ADR 0391 §5, recenzia 47633004840), foaia 300 × 200, groasă de 6: buzunarul de
 * 3 (`b`) pe `buz`, dreptunghiul 40 × 30 în (10, 10), cu insula lui `ins`, cercul R5 în (30, 25); într-o operație a ei,
 * V-carve-ul (`v`) pe `lit`, dreptunghiul 8 × 6 în (14, 14), înăuntrul buzunarului. Exportat cu Glowforge și cu driverele de
 * imprimare (`laser-suprapuse-glowforge.svg`, `laser-suprapuse-imprimanta.pdf`).
 */
export const CORPUS_LASER_SUPRAPUSE = {
  schema: 41, rev: 0,
  piese: [{
    id: 'S',
    radacina: {
      tip: 'grup', id: 'rs', matrice: { ...I }, copii: [
        { tip: 'element', id: 'buz', matrice: { ...I, e: 10, f: 10 }, forma: { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 } },
        { tip: 'element', id: 'ins', matrice: { ...I, e: 30, f: 25 }, forma: { tip: 'cerc', raza: 5 } },
        { tip: 'element', id: 'lit', matrice: { ...I, e: 14, f: 14 }, forma: { tip: 'dreptunghi', latime: 8, inaltime: 6, razaColt: 0 } },
      ],
    },
    operatii: [
      op('b', ['buz', 'ins'], { tip: 'buzunar', latura: 'interior', pasLateral: 2.4 }),
      op('v', ['lit'], { tip: 'vcarve', latura: 'interior', scula: { numar: 3, nume: 'V60', diametru: 12, forma: { tip: 'v', unghi: 60 } } }),
    ],
  }],
  foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 6 }, instante: [{ id: 'i', piesa: 'S', x: 0, y: 0, rotire: 0 }] }],
};

/**
 * Feliile pe Z ale laserului (ADR 0390 §5, felia 17.D↑d-2), foaia 300 × 200, groasă de 6: ramă 50 × 40 în (20, 20), un profil
 * exterior prin foaie (pe TAIERE), plus feliile unei grile date pe hârtie: 24 × 18 celule de 1,5 mm, rotită cu 90° și mutată în
 * (100, 40) (x' = 100 − y, y' = 40 + x; centrul celulei (i, j) la ((i + ½)·1,5, (j + ½)·1,5) în grilă), cu adâncimea
 * d(i, j) = min(3, ((7i + 13j + ij) mod 11) · 0,4) (z = −d înaintea podelei; podeaua 3). Cu pasul 0,6 (`laser-felii.svg`,
 * `laser-felii.dxf`, LightBurn și RDWorks): cinci felii, pragurile (k − ½)·0,6. Cu pasul 0,1 (`laser-felii-mult.zip`,
 * LightBurn): 30 de felii, peste cele 27 dintr-un fișier, deci arhiva, câte un fișier pe strat, numerotate în ordinea tăierii
 * (feliile, apoi rama, ultima).
 */
export const GRILA_FELII: GrilaZ = (() => {
  const nx = 24, ny = 18, z = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = -(((7 * i + 13 * j + i * j) % 11) * 0.4);
  return { nx, ny, celula: 1.5, z, m: { a: 0, b: 1, c: -1, d: 0, e: 100, f: 40 } };
})();
export const PODEA_FELII = 3;
export const CORPUS_LASER_FELII = {
  schema: 41, rev: 0,
  piese: [{
    id: 'F',
    radacina: { tip: 'grup', id: 'rf', matrice: { ...I }, copii: [
      { tip: 'element', id: 'rama', matrice: { ...I, e: 20, f: 20 }, forma: { tip: 'dreptunghi', latime: 50, inaltime: 40, razaColt: 0 } },
    ] },
    operatii: [op('t', ['rama'], { adancime: 6 })],
  }],
  foi: [{ id: 'f1', stoc: { latime: 300, inaltime: 200, grosime: 6 }, instante: [{ id: 'i', piesa: 'F', x: 0, y: 0, rotire: 0 }] }],
};

// Doar pornit direct (`node scripts/export2d-corpus.ts <dosar>`): testele îl importă pentru CORPUS, fără să scrie nimic.
const dosar = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href ? process.argv[2] : undefined;
if (dosar) {
  const r = incarca(structuredClone(CORPUS));
  if (!r.ok) throw new Error(`corpusul nu trece de ușă: ${r.motiv}`);
  const vec = vectoriFoaie(r.doc, 0, true);
  mkdirSync(dosar, { recursive: true });
  writeFileSync(join(dosar, 'corpus.dxf'), scrieDxf(vec));
  writeFileSync(join(dosar, 'corpus.svg'), scrieSvg(vec));
  writeFileSync(join(dosar, 'corpus.pdf'), scriePdf(vec));
  writeFileSync(join(dosar, 'corpus.eps'), scrieEps(vec, 'corpus'));
  console.log(`corpusul exportului 2D: ${vec.entitati.length} entități, în ${dosar}`);
  const rc = incarca(structuredClone(CORPUS_COTE));
  if (!rc.ok) throw new Error(`corpusul cotelor nu trece de ușă: ${rc.motiv}`);
  const f = citesteFont(new Uint8Array(readFileSync(new URL('../public/fonturi/relief-singleline.ttf', import.meta.url))));
  if (!f.ok) throw new Error('fontul cifrelor nu s-a citit');
  const cerute = { stil: STIL_IMPLICIT, format: formatImplicit(true), cifre: cifreDinFont(f.font), strat: STRAT_COTE, dxf: 'linii', ca: 'trasaturi' } as const;
  for (const fmt of ['dxf', 'svg', 'pdf', 'eps'] as const) {
    const x = exportaVectori(rc.doc, 0, fmt, true, cerute);
    if (x.cote !== 4 || x.lipsa.length > 0) throw new Error(`corpusul cotelor: ${x.cote} cote, lipsă: ${x.lipsa.join(' ')}`);
    writeFileSync(join(dosar, `cote.${fmt}`), x.text);
  }
  const r2 = incarca(structuredClone(CORPUS_COTE_2));
  if (!r2.ok) throw new Error(`corpusul al doilea al cotelor nu trece de ușă: ${r2.motiv}`);
  const scrie = (fisier: string, fmt: 'dxf' | 'svg' | 'pdf' | 'eps', ca: 'trasaturi' | 'text'): void => {
    const x = exportaVectori(r2.doc, 0, fmt, true, { ...cerute, dxf: 'dimension', ca });
    if (x.cote !== 7 || x.lipsa.length > 0) throw new Error(`corpusul al doilea al cotelor: ${x.cote} cote, lipsă: ${x.lipsa.join(' ')}`);
    writeFileSync(join(dosar, fisier), x.text);
  };
  scrie('cote-dim.dxf', 'dxf', 'trasaturi');
  for (const fmt of ['dxf', 'svg', 'pdf', 'eps'] as const) scrie(`cote-text.${fmt}`, fmt, 'text');
  const r3 = incarca(structuredClone(CORPUS_COTE_ASCII));
  if (!r3.ok) throw new Error(`corpusul ASCII al cotelor nu trece de ușă: ${r3.motiv}`);
  const ascii = exportaVectori(r3.doc, 0, 'pdf', false, { ...cerute, dxf: 'dimension', ca: 'text' });
  if (ascii.cote !== 1 || ascii.lipsa.length > 0) throw new Error(`corpusul ASCII al cotelor: ${ascii.cote} cote, lipsă: ${ascii.lipsa.join(' ')}`);
  writeFileSync(join(dosar, 'cote-ascii.pdf'), ascii.text);
  const r5 = incarca(structuredClone(CORPUS_COTE_LUNGIME));
  if (!r5.ok) throw new Error(`corpusul lungimilor nu trece de ușă: ${r5.motiv}`);
  for (const fmt of ['dxf', 'svg', 'pdf'] as const) {
    const x = exportaVectori(r5.doc, 0, fmt, true, { ...cerute, dxf: 'dimension' });
    if (x.cote !== 2 || x.lipsa.length > 0) throw new Error(`corpusul lungimilor: ${x.cote} cote, lipsă: ${x.lipsa.join(' ')}`);
    writeFileSync(join(dosar, `cote-lungime.${fmt}`), x.text);
  }
  const rp = incarca(structuredClone(CORPUS_COTE_POZITIE));
  if (!rp.ok) throw new Error(`corpusul pozițiilor nu trece de ușă: ${rp.motiv}`);
  for (const fmt of ['dxf', 'svg'] as const) {
    const x = exportaVectori(rp.doc, 0, fmt, true, { ...cerute, dxf: 'dimension' });
    if (x.cote !== 3 || x.lipsa.length > 0) throw new Error(`corpusul pozițiilor: ${x.cote} cote, lipsă: ${x.lipsa.join(' ')}`);
    writeFileSync(join(dosar, `cote-pozitie.${fmt}`), x.text);
  }
  for (const fmt of ['dxf', 'svg', 'pdf', 'eps'] as const) {
    const x = exportaVectori(rc.doc, 0, fmt, false, undefined, NOTE_COTE);
    if (x.note !== 3 || x.lipsa.length > 0) throw new Error(`corpusul notelor: ${x.note} note, lipsă: ${x.lipsa.join(' ')}`);
    writeFileSync(join(dosar, `note.${fmt}`), x.text);
  }
  // Felia 10.4↑z-8: aceleași note, ca trăsăturile fontului cu o singură linie, în DXF.
  const nt = exportaVectori(rc.doc, 0, 'dxf', false, undefined, { ...NOTE_COTE, trasaturi: cifreDinFont(f.font) });
  if (nt.note !== 3 || nt.lipsa.length > 0) throw new Error(`corpusul notelor ca trăsături: ${nt.note} note, lipsă: ${nt.lipsa.join(' ')}`);
  writeFileSync(join(dosar, 'note-trasaturi.dxf'), nt.text);
  console.log(`corpusul cotelor: 4 cote, apoi 7 (ca DIMENSION și cu cifrele ca text), apoi 2 lungimi, în ${dosar}`);
  const rl = incarca(structuredClone(CORPUS_LASER));
  if (!rl.ok) throw new Error(`corpusul laserului nu trece de ușă: ${rl.motiv}`);
  for (const fmt of ['svg', 'dxf'] as const) writeFileSync(join(dosar, `laser.${fmt}`), exportaLaser(rl.doc, 0, fmt).text);
  // Profilurile programelor (ADR 0391): gravarea umplută în SVG (Glowforge), hairline și umplerea în PDF (driverele de
  // imprimare), câte un fișier pe strat într-o arhivă (LaserGRBL).
  writeFileSync(join(dosar, 'laser-glowforge.svg'), exportaLaser(rl.doc, 0, profilLaser('glowforge')!).text);
  writeFileSync(join(dosar, 'laser-imprimanta.pdf'), exportaLaser(rl.doc, 0, profilLaser('imprimanta')!).text);
  writeFileSync(join(dosar, 'laser-lasergrbl.zip'), exportaLaser(rl.doc, 0, profilLaser('lasergrbl')!).arhiva!);
  const rs = incarca(structuredClone(CORPUS_LASER_SUPRAPUSE));
  if (!rs.ok) throw new Error(`corpusul gravării suprapuse nu trece de ușă: ${rs.motiv}`);
  writeFileSync(join(dosar, 'laser-suprapuse-glowforge.svg'), exportaLaser(rs.doc, 0, profilLaser('glowforge')!).text);
  writeFileSync(join(dosar, 'laser-suprapuse-imprimanta.pdf'), exportaLaser(rs.doc, 0, profilLaser('imprimanta')!).text);
  console.log(`corpusul laserului: laser.svg, laser.dxf și trei profiluri (Glowforge, drivere, LaserGRBL), în ${dosar}`);
  const rf = incarca(structuredClone(CORPUS_LASER_FELII));
  if (!rf.ok) throw new Error(`corpusul feliilor nu trece de ușă: ${rf.motiv}`);
  const felii = (pas: number) => [{ element: 'grila', felii: feliiPeZ(GRILA_FELII, PODEA_FELII, pas) }];
  writeFileSync(join(dosar, 'laser-felii.svg'), exportaLaser(rf.doc, 0, profilLaser('lightburn')!, {}, felii(0.6)).text);
  writeFileSync(join(dosar, 'laser-felii.dxf'), exportaLaser(rf.doc, 0, profilLaser('rdworks')!, {}, felii(0.6)).text);
  writeFileSync(join(dosar, 'laser-felii-mult.zip'), exportaLaser(rf.doc, 0, profilLaser('lightburn')!, {}, felii(0.1)).arhiva!);
  console.log(`corpusul feliilor pe Z: laser-felii.svg, laser-felii.dxf (pasul 0,6) și laser-felii-mult.zip (pasul 0,1), în ${dosar}`);
}
