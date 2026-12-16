/**
 * Cotele pe pânză și unealta Cote (ADR 0330 §5; felia 10.4↑a-2). Vine la cerere, într-o bucată a ei: la prima apăsare pe D sau
 * M, sau după prima randare a unei foi cu cote.
 *
 * - **Desenul:** cotele foii active, peste pânză, într-un strat care nu prinde evenimente (cu Selecția și cu celelalte unelte,
 *   clicul trece la forma de sub ele). Cele dezlegate, punctate, în roșu. Cifrele, sub 6 px pe ecran, se ascund.
 * - **Unealta** (doar cu ea aleasă): felurile în bara de sus (Automată, Orizontală, Verticală, Aliniată, Rază, Diametru, Unghi,
 *   Măsoară); pusul în trei clicuri (primul punct, al doilea, locul liniei), cu lipirea pe puncte (`lipirePuncte.ts`) și
 *   capetele legate de forme (setarea „Cotele noi sunt legate”). La Automată, un clic pe o latură dreaptă îi ia lungimea (iar
 *   un clic pe altă latură, înainte de locul liniei, face unghiul dintre ele, sau distanța, la laturi paralele), unul pe un
 *   cerc diametrul, pe un arc raza. Rază și Diametru: un clic pe un cerc sau pe un arc (pe o elipsă sau pe o curbă, refuzat),
 *   apoi locul cifrei; punctul de pe cerc e cel numit (vârf, mijloc, cadran) cel mai apropiat de cursor. Unghi: două laturi,
 *   sau trei puncte (vârful, apoi câte unul pe fiecare latură), apoi arcul, în sectorul cursorului (felia 10.4↑b). Măsoară:
 *   două puncte, fără urmă; Enter (sau „Păstrează”) o face cotă aliniată, Esc o șterge.
 * - **Alegerea:** un clic pe o cotă o alege; capetele se trag pe alt punct (se leagă din nou), linia se trage (sau săgețile o
 *   mută), Delete o șterge. Dublu clic pe o cotă, cu orice unealtă (afară de un desen Pen sau o tăiere începută), trece la Cote,
 *   cu ea aleasă.
 *
 * Fiecare schimbare e o listă nouă a cotelor foii, scrisă prin acțiunea `foaie.cote` (un pas de anulare).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import type { Zona } from '../canvas/Rigle.tsx';
import type { Vedere } from '../canvas/protocol.ts';
import { apropiat } from '../geom/apropiat.ts';
import { cerculArcului, numarSegmente, segment, type Contur, type Punct } from '../geom/conturBaza.ts';
import { lipestePunct, type FelPunct, type PunctTinta, type SursaPuncte } from '../geom/lipirePuncte.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import {
  centrulRazei, cotaCuDistanta, cotaCuText, cotaCuToleranta, cotaDezlegata, cotaVazuta, felCunoscut, indexLume, lungimeCota, masuraCota, punctAncora, stareCota,
  tolerantaCota, TOLERANTA_MAXIMA, type PunctCota,
} from '../model/cote.ts';
import {
  caleArc, cifraCuToleranta, desenCota, distantaDinCursor, distantaLaDesen, distantaRadiala, felAutomat, linieUnghiDinCursor, scrieArie, scrieCifra, scrieUnghi, textCota,
  textValoare,
  type CapatDesen, type DesenCota, type FelLiniar, type FormatCifre, type StilCota,
} from '../model/desenCota.ts';
import type { AncoraCota, Cota, Document, FelCota, FormaDoc, LegaturaCota } from '../model/document.ts';
import { locuriFoi } from '../model/foi.ts';
import type { ElementLume } from '../model/lume.ts';
// Judecata cotelor și dezlegarea lor în jurnal (ADR 0330 §2, §3): cu unealta, o cotă nouă trece de ușă și se dezleagă cinstit.
import '../model/judecataCote.ts';
import { cotaLungimeLa } from '../model/coteLungime.ts';
import { conducere, valoareGrade, valoareScrisa, type Conducere } from '../model/coteConducere.ts';
import { cotaLegataDinNou } from '../model/coteLegare.ts';
import { axaPozitie, coteGauri, type AxaPozitie } from '../model/cotePozitie.ts';
import { coteSelectie } from '../model/coteSelectie.ts';
import { aliniazaCote, departeazaCote, type RezultatOrdine } from '../model/coteOrdine.ts';
import { cotaLiniara, mutariCifre } from '../model/cifreSuprapuse.ts';
import { masuraForma, type MasuraForma } from '../model/masuraForma.ts';
import { noteFoaie } from '../model/noteOperatii.ts';
import { gauriFoaie } from '../model/gauriNumarate.ts';
import { textGauri, textNote } from './textNote.ts';
import { distantaInstante, frezaIntre, instantaLa } from '../model/distantaForme.ts';
import { coltContur, intreLaturi, unghiColt, type IntreLaturi } from '../model/masuraUnghi.ts';
import { puncteFoaie, surseCote, surseFoiVecine, type PunctVecin } from '../model/puncteCote.ts';
import { cotaUrmatoare, idCotaNou, pornesteSerie, type ModSerie, type StareSerie } from '../model/serieCote.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { alegeCota, comutaCota, publicaPanou, publicaRanduri, useAscunse, useStareCote } from '../ui/coteVedere.ts';
import { useInZona } from './inZona.ts';
import './cote.css';
import { usePragZoomCote } from './pragZoomCote.ts';
import { distantaPeEcran, formatCote, optiuniLipireCote, setariCote, stilCote, stilPeEcran, useSetariCote, type SetariCote } from './setariCote.ts';
import type { Config } from './config.ts';
import { useContTinut } from './dreptCont.ts';

/** Fâșia de jos a zonei ținută de sfatul uneltei (`top: zona.h - 44`, cu rândul lui și o margine). */
const REZERVA_SFAT = 48;

/** Felurile din bara uneltei, în ordine. */
export const FELURI_UNEALTA = ['automata', 'orizontala', 'verticala', 'aliniata', 'lant', 'baza', 'raza', 'diametru', 'unghi', 'pozitie', 'masoara'] as const;
export type FelUnealta = (typeof FELURI_UNEALTA)[number];

/** Ultimul fel folosit (setarea „Unealta pornește cu: ultimul fel folosit”), ținut în browser. */
const CHEIE_FEL = 'cncvs2.cote-fel';
/** Cât de departe de o cotă, de un capăt sau de o latură prinde un clic (px). */
const TOLERANTA_PX = 6;
/** O tragere mai scurtă (px) e un clic. */
const PRAG_TRAGERE_PX = 3;

const esteFel = (x: unknown): x is FelUnealta => (FELURI_UNEALTA as readonly unknown[]).includes(x);
function felTinut(): FelUnealta {
  try {
    const v = localStorage.getItem(CHEIE_FEL);
    return esteFel(v) && v !== 'masoara' ? v : 'automata';
  } catch {
    return 'automata';
  }
}
function tineFel(f: FelUnealta): void {
  if (f === 'masoara') return;
  try {
    localStorage.setItem(CHEIE_FEL, f);
  } catch {
    // Fără stocare: felul ține cât pagina.
  }
}
const felLaPornire = (s: SetariCote): FelUnealta => (s.comportament.pornire === 'ultimul' ? felTinut() : 'automata');

/** Un capăt ales: punctul (lipit) și legătura lui, dacă e lipit de o formă și cotele noi sunt legate. */
/** Un capăt pus: punctul și legătura lui; `foaie`, la Măsoară, când punctul e al altei foi (felia 10.4↑f). */
type Capat = { readonly p: Punct; readonly legatura: LegaturaCota | null; readonly foaie?: string };
const ancoraDin = (c: Capat): AncoraCota => (c.legatura ? { x: c.p.x, y: c.p.y, legatura: c.legatura } : { x: c.p.x, y: c.p.y });
/** O latură dreaptă pe care s-a dat clic în Măsoară (felia 10.4↑k): elementul, segmentul și capetele ei, vârfuri ale formei. */
type LaturaMasura = { readonly id: string; readonly k: number; readonly capete: readonly [Capat, Capat] };
/** Colțul de sub cursor în Măsoară: vârful, vecinii lui pe cele două laturi drepte și unghiul dintre ele, în grade. */
type ColtMasura = { readonly varf: Capat; readonly inainte: Capat; readonly dupa: Capat; readonly grade: number };
/** Măsura: cele două puncte și, dacă s-a dat clic pe laturi drepte, laturile lor (pentru unghiul dintre ele). */
type Masura = { readonly a: Capat; readonly b: Capat | null; readonly la: LaturaMasura | null; readonly lb: LaturaMasura | null };
const aceeasiLatura = (x: LaturaMasura, y: LaturaMasura): boolean => x.id === y.id && x.k === y.k;
/** Ce se vede între cele două laturi ale măsurii (a doua: cea apăsată, sau cea de sub cursor), sau null. */
function intreLaturileMasurii(m: Masura, a_doua: LaturaMasura | null, capat: Punct): IntreLaturi | null {
  if (!m.la || !a_doua || aceeasiLatura(m.la, a_doua)) return null;
  return intreLaturi([m.la.capete[0].p, m.la.capete[1].p], m.a.p, [a_doua.capete[0].p, a_doua.capete[1].p], capat);
}

/**
 * Ce s-a ales până acum din cota începută: capetele puse, felul hotărât de alegere (o latură: aliniata; două laturi: unghiul
 * sau, la laturi paralele, distanța; un cerc: raza sau diametrul), latura aleasă (un clic pe altă latură face unghiul) și
 * cercul ales (centrul, raza și punctele numite de pe el, dintre care cursorul îl alege pe cel de pe linie).
 */
type Puse = {
  readonly capete: readonly Capat[];
  readonly fix: FelCota | null;
  readonly latura: { readonly id: string; readonly k: number } | null;
  readonly cerc: { readonly c: Capat; readonly r: number; readonly pe: readonly Capat[] } | null;
};
const NIMIC: Puse = { capete: [], fix: null, latura: null, cerc: null };
/** Cota începută așteaptă doar locul liniei (al cifrei, al arcului). */
const asteapta = (p: Puse): boolean => p.cerc !== null || (p.fix === 'unghi' ? p.capete.length >= 3 : p.fix === 'pozitie' ? p.capete.length === 1 : p.capete.length === 2);
/**
 * Punctul de pe cercul ales, după cursor: cel numit (vârf, mijloc, cadran), legat, cel mai apropiat ca unghi de direcția
 * cursorului; fără puncte numite (cotele libere), chiar punctul de pe cerc din direcția cursorului.
 */
function peCercul(cerc: NonNullable<Puse['cerc']>, w: Punct): Capat {
  const c = cerc.c.p, u = Math.atan2(w.y - c.y, w.x - c.x);
  let cel: { readonly q: Capat; readonly d: number } | null = null;
  for (const q of cerc.pe) {
    const d = Math.abs(Math.atan2(Math.sin(Math.atan2(q.p.y - c.y, q.p.x - c.x) - u), Math.cos(Math.atan2(q.p.y - c.y, q.p.x - c.x) - u)));
    if (!cel || d < cel.d - 1e-12) cel = { q, d };
  }
  return cel?.q ?? { p: { x: c.x + cerc.r * Math.cos(u), y: c.y + cerc.r * Math.sin(u) }, legatura: null };
}
/** Conturul e un cerc întreg: închis, doar arce ale aceluiași cerc (centrul și raza la 1e-6), cu baleiajul de 360°. */
function eCerc(c: Contur): boolean {
  const n = numarSegmente(c);
  if (!c.inchis || n === 0) return false;
  let total = 0, cerc0: ReturnType<typeof cerculArcului> | null = null;
  for (let i = 0; i < n; i++) {
    const { a, b, s } = segment(c, i);
    if (s.tip !== 'A' || Math.abs(s.bulge) <= 1e-12) return false;
    const k = cerculArcului(a, b, s.bulge);
    const tol = 1e-6 * Math.max(1, k.raza);
    if (cerc0 && (Math.hypot(k.centru.x - cerc0.centru.x, k.centru.y - cerc0.centru.y) > tol || Math.abs(k.raza - cerc0.raza) > tol)) return false;
    cerc0 ??= k;
    total += Math.abs(k.baleiaj);
  }
  return Math.abs(total - 2 * Math.PI) < 1e-6;
}

type Desenata = {
  readonly cota: Cota;
  readonly puncte: readonly PunctCota[];
  readonly desen: DesenCota | null;
  readonly text: string;
  readonly valoare: number | null;
  readonly dezlegata: boolean;
};

/** Fără cote de desenat (ascunse): aceeași listă, ca alegerea să nu se refacă la fiecare randare. */
const FARA_COTE: readonly Desenata[] = [];

const esteLiniar = (f: string): f is FelLiniar => f === 'orizontala' || f === 'verticala' || f === 'aliniata';
const esteRadial = (f: string): f is 'raza' | 'diametru' => f === 'raza' || f === 'diametru';

/** Cota poate schimba desenul (ADR 0331 §1): liniară, rază, diametru, unghi (10.4↑z-9) sau lungime (10.4↑z-10), cu punctele legate. */
const conducatoare = (d: Desenata): boolean => ((esteLiniar(d.cota.fel) || esteRadial(d.cota.fel)) && d.puncte.length === 2
  || (d.cota.fel === 'unghi' && (d.puncte.length === 3 || d.puncte.length === 4))
  || (d.cota.fel === 'lungime' && d.puncte.length === 1))
  && d.puncte.every((p) => p.stare === 'legata');

/** mm pe unitatea cifrelor (fracțiile se scriu tot în inch, zecimal). */
const MM_UNITATE = { mm: 1, cm: 10, inch: 25.4, fractii: 25.4 } as const;

/** Aria, perimetrul și cutia unei forme, scrise în unitatea cifrelor (felia 10.4↑x). */
function textForma(f: MasuraForma, format: FormatCifre): string {
  const u = { ...format, cuUnitate: true };
  return t('editare.cote.masura.forma', {
    aria: scrieArie(f.aria, format), perimetru: scrieCifra(f.perimetru, u),
    latime: scrieCifra(f.cutie.maxX - f.cutie.minX, format), inaltime: scrieCifra(f.cutie.maxY - f.cutie.minY, u),
  });
}

/** Valoarea exactă a cotei, în unitatea cifrelor, pentru câmpul cotei conducătoare (șase zecimale, fără zerourile de la coadă). */
function textCamp(v: number | null, unitate: keyof typeof MM_UNITATE, virgula: boolean): string {
  if (v === null) return '';
  const x = String(Math.round((v / MM_UNITATE[unitate]) * 1e6) / 1e6);
  return virgula ? x.replace('.', ',') : x;
}

/** Desenul unei cote cu punctele ei citite, după setări (stilul și scrierea cifrelor, cu prefixul razei și al diametrului). */
function deseneaza(c: Cota, puncte: readonly PunctCota[], stil: StilCota, format: FormatCifre, lume: ReadonlyMap<string, ElementLume>, mutare = 0): Desenata {
  const p = puncte.map((x) => x.p);
  // Lungimea (felia 10.4↑e-2) se citește din conturul formei; celelalte, din puncte.
  const valoare = masuraCota(c, puncte, lume);
  const text = valoare === null ? '' : textCota(c, cifraCuToleranta(c, valoare, format));
  const desen = desenCota(c, p, stil, text, lungimeCota(c, lume)?.curba ?? false, mutare);
  return { cota: c, puncte, desen, text, valoare, dezlegata: puncte.some((x) => x.stare === 'dezlegata') };
}

/**
 * Linia cotei din cursor (tragerea liniei, locul ei la punere): la cotele liniare, distanța pe normală; la rază și diametru,
 * locul cifrei pe direcția razei; la unghi, raza arcului și sectorul. Null: un unghi fără vârf, ori cursorul în vârf.
 */
function linieDin(fel: string, p: readonly Punct[], w: Punct, veche: Cota['linie'], axa: AxaPozitie | null = null): NonNullable<Cota['linie']> | null {
  const [a, b] = p;
  if (fel === 'lungime') return a ? linieLungimeDin(a, w, veche) : null;
  // Poziția (ADR 0331 §4): lungimea liniei, din punct pe normala axei, cu semn; cotul rămâne.
  if (fel === 'pozitie') return a && axa ? { ...veche, d: axa === 'x' ? w.y - a.y : w.x - a.x } : null;
  if (!a || !b) return null;
  if (esteLiniar(fel)) return { ...veche, d: distantaDinCursor(fel, a, b, w) };
  if (esteRadial(fel)) return { ...veche, d: distantaRadiala(a, b, w) };
  if (fel === 'unghi') {
    const l = linieUnghiDinCursor(p, w);
    return l ? { ...veche, ...l } : null;
  }
  return null;
}

/**
 * Linia trasă cu mausul, lipită la 1 mm (felia 10.4↑p, constatarea 10 a auditului: altfel ieșea 29,216 mm); cu Alt, liberă. La
 * unghi, raza arcului rămâne cel puțin 1 mm.
 */
function laMilimetru(l: NonNullable<Cota['linie']>, fel: string): NonNullable<Cota['linie']> {
  const d = Math.round(l.d);
  return { ...l, d: fel === 'unghi' ? Math.max(1, d) : d };
}

/** Linia etichetei unei lungimi din cursor (felia 10.4↑e-2): cotul în cursor, deci lungimea și direcția din capăt spre el. */
function linieLungimeDin(a: Punct, w: Punct, veche: Cota['linie']): NonNullable<Cota['linie']> {
  const d = Math.hypot(w.x - a.x, w.y - a.y);
  return { ...veche, d, u: d > 1e-9 ? (Math.atan2(w.y - a.y, w.x - a.x) * 180) / Math.PI : veche?.u ?? 45 };
}

/** Un capăt al liniei de cotă, pe ecran: săgeata (plină sau doar conturul), bara oblică, punctul. */
function Capat({ c, sx, sy, scara }: { readonly c: CapatDesen; readonly sx: (x: number) => number; readonly sy: (y: number) => number; readonly scara: number }): ReactElement {
  if (c.fel === 'bara') return <line className="cota-capat-bara" x1={sx(c.bucata[0].x)} y1={sy(c.bucata[0].y)} x2={sx(c.bucata[1].x)} y2={sy(c.bucata[1].y)} />;
  if (c.fel === 'punct') return <circle className="cota-capat" cx={sx(c.centru.x)} cy={sy(c.centru.y)} r={Math.max(c.raza * scara, 1)} />;
  return <polygon className={c.plina ? 'cota-capat' : 'cota-capat cota-capat-deschis'} points={c.puncte.map((q) => `${sx(q.x)},${sy(q.y)}`).join(' ')} />;
}

/** O cotă desenată pe ecran: extensiile, linia (sau bucățile ei), capetele, cifra (sub prag, doar ca titlu) și mânerele alesei. */
function CotaSvg({ d, cls, sx, sy, scara, prag }: {
  readonly d: Desenata; readonly cls: string; readonly sx: (x: number) => number; readonly sy: (y: number) => number; readonly scara: number; readonly prag: number;
}): ReactElement | null {
  if (!d.desen) return null;
  const dc = d.desen, h = dc.text.inaltime * scara;
  const tp = { x: sx(dc.text.p.x), y: sy(dc.text.p.y) };
  return (
    <g className={`cota${d.dezlegata ? ' cota-dezlegata' : ''}${cls ? ` cota-${cls}` : ''}`} data-cota={d.cota.id}
      data-fel={d.cota.fel} data-stare={d.dezlegata ? 'dezlegata' : 'legata'} data-valoare={d.valoare ?? undefined} data-text={d.text}>
      {dc.extensii.map((e, k) => <line key={k} x1={sx(e[0].x)} y1={sy(e[0].y)} x2={sx(e[1].x)} y2={sy(e[1].y)} />)}
      {dc.bucati.map((b, k) => <line key={`l${k}`} className="cota-linie" x1={sx(b[0].x)} y1={sy(b[0].y)} x2={sx(b[1].x)} y2={sy(b[1].y)} />)}
      {dc.arce.map((a, k) => <path key={`a${k}`} className="cota-linie cota-arc" d={caleArc(a, sx, sy, scara)} />)}
      {dc.capete.map((c, k) => <Capat key={`c${k}`} c={c} sx={sx} sy={sy} scara={scara} />)}
      {h >= prag ? (
        <text x={tp.x} y={tp.y} fontSize={h} textAnchor="middle" transform={`rotate(${-dc.text.unghi} ${tp.x} ${tp.y})`}>{d.text}</text>
      ) : <title>{d.text}</title>}
      {cls === 'aleasa' ? d.puncte.map((q, k) => (
        <circle key={`m${k}`} className={`cota-maner${q.stare === 'dezlegata' ? ' cota-maner-dezlegat' : ''}`} data-maner={k} cx={sx(q.p.x)} cy={sy(q.p.y)} r={4} />
      )) : null}
    </g>
  );
}

/**
 * Cota începută, gata de pus cu linia din cursorul `w` (punerea și desenul ei elastic): felul, capetele și linia; la rază și
 * diametru, punctul de pe cerc ales de cursor. Null: nu așteaptă locul liniei, sau linia nu se poate (un unghi fără vârf).
 */
function cotaInceputa(p: Puse, fel: FelUnealta, w: Punct, shift: boolean, zero: Capat | null = null): CotaInceputa | null {
  if (!asteapta(p) || fel === 'masoara') return null;
  // Poziția (ADR 0331 §4): cursorul mai sus sau mai jos decât punctul dă X (linia verticală), la stânga sau la dreapta, Y.
  if (p.fix === 'pozitie') {
    const a = p.capete[0];
    if (!a) return null;
    const dx = w.x - a.p.x, dy = w.y - a.p.y;
    const axa: AxaPozitie = Math.abs(dy) >= Math.abs(dx) ? 'x' : 'y';
    return { fel: 'pozitie', capete: zero ? [a, zero] : [a], linie: { d: axa === 'x' ? dy : dx }, axa };
  }
  if (p.cerc) {
    const q = peCercul(p.cerc, w);
    return { fel: p.fix ?? 'raza', capete: [p.cerc.c, q], linie: { d: distantaRadiala(p.cerc.c.p, q.p, w) } };
  }
  const [a, b] = p.capete;
  if (!a || !b) return null;
  // Lanțul și linia de bază își pun prima cotă ca Automata între două puncte: orizontală, verticală sau aliniată.
  // Raza pusă de Automată (centrul și un punct de pe cerc, felia 10.4↑n) cedează la Shift, „aliniată oricum” (10.4↑n-2).
  const fix = p.fix === 'raza' && fel === 'automata' && shift ? null : p.fix;
  const f: FelCota = fix ?? (fel === 'automata' || esteSerie(fel) ? (shift ? 'aliniata' : felAutomat(a.p, b.p, w)) : fel);
  const linie = linieDin(f, p.capete.map((c) => c.p), w, undefined);
  return linie ? { fel: f, capete: p.capete, linie } : null;
}

/** Cota începută: felul, capetele, linia și, la poziție, axa. */
type CotaInceputa = { readonly fel: FelCota; readonly capete: readonly Capat[]; readonly linie: NonNullable<Cota['linie']>; readonly axa?: AxaPozitie };

/** Sfatul de jos al uneltei, după fel și după ce s-a ales până acum. */
function sfatCote(fel: FelUnealta, p: Puse, aleasa: boolean, serie: boolean, peCadran: boolean, zero = false): CheieSimpla {
  if (fel === 'masoara') return 'editare.cote.sfat.masoara';
  if (p.fix === 'pozitie') return 'editare.cote.sfat.pozitie-linia';
  if (fel === 'pozitie' && !aleasa) return zero ? 'editare.cote.sfat.pozitie-zero' : 'editare.cote.sfat.pozitie';
  if (serie) return fel === 'baza' ? 'editare.cote.sfat.baza' : 'editare.cote.sfat.lant';
  if (p.cerc) return 'editare.cote.sfat.cifra';
  if (p.latura && p.fix === 'unghi') return 'editare.cote.sfat.a-doua-latura';
  if (p.latura) return 'editare.cote.sfat.latura';
  if (p.fix === 'unghi') {
    if (p.capete.length === 1) return 'editare.cote.sfat.unghi-1';
    if (p.capete.length === 2) return 'editare.cote.sfat.unghi-2';
    return 'editare.cote.sfat.arc';
  }
  if (p.fix === 'raza' && p.capete.length === 2) return 'editare.cote.sfat.cifra';
  // Primul clic pe un vârf (felia 10.4↑p): pe o formă rotită, o orizontală între două vârfuri arată proiecția; latura dă lungimea.
  if (p.capete.length === 1) {
    const varf = p.capete[0]?.legatura?.loc.fel === 'varf' && (fel === 'automata' || fel === 'orizontala' || fel === 'verticala');
    return varf ? 'editare.cote.sfat.al-doilea-varf' : 'editare.cote.sfat.al-doilea';
  }
  if (p.capete.length === 2) return 'editare.cote.sfat.linia';
  if (aleasa) return 'editare.cote.sfat.aleasa';
  // Cadranul unui cerc, la Automată (felia 10.4↑p): punctul numit bate cercul, iar Shift + clic ia cercul.
  if (fel === 'automata' && peCadran) return 'editare.cote.sfat.cadran';
  if (fel === 'raza' || fel === 'diametru') return 'editare.cote.sfat.cerc';
  if (fel === 'unghi') return 'editare.cote.sfat.unghi';
  return 'editare.cote.sfat.primul';
}

/** Un id nou pe foaie: `c` și primul număr după cele folosite. */
const idCota = idCotaNou;
/** Lanțul și linia de bază (felia 10.4↑d-1): felul uneltei e o serie. */
const esteSerie = (f: FelUnealta): f is ModSerie => f === 'lant' || f === 'baza';
/** O serie pornită: starea ei (pură) și capătul din care pleacă cota următoare, cu legătura lui. */
type Serie = { readonly s: StareSerie; readonly din: Capat };
/** Depărtarea dintre liniile de bază: două înălțimi de cifră, cu stilul pânzei (24 px pe ecran la cifrele implicite de 12 px). */
const NICIUNA: readonly string[] = [];
const pasBaza = (stil: StilCota): number => 2 * stil.inaltime;

/**
 * Măsurile dintre două puncte (Măsoară, ADR 0330 §1): distanța, Δx, Δy, unghiul față de orizontală, ca text, după setări
 * (ce se arată; unitatea, separatorul și unitatea scrisă ale cifrelor, cu cel puțin 3 zecimale și fără rotunjirea la pas).
 */
function textMasura(a: Punct, b: Punct, s: SetariCote, format: FormatCifre): string {
  const dx = b.x - a.x, dy = b.y - a.y;
  const f: FormatCifre = { ...format, zecimale: Math.max(format.zecimale, 3), pas: null };
  const parti: string[] = [];
  // Distanța își scrie mereu unitatea (măsura nu e o cotă: fără ea, „120” nu spune în ce).
  if (s.masurare.distanta) parti.push(t('editare.cote.masura.distanta', { v: scrieCifra(Math.hypot(dx, dy), { ...f, cuUnitate: true }) }));
  if (s.masurare.delta) parti.push(t('editare.cote.masura.dx', { v: scrieCifra(dx, f) }), t('editare.cote.masura.dy', { v: scrieCifra(dy, f) }));
  if (s.masurare.unghi && (dx !== 0 || dy !== 0)) parti.push(t('editare.cote.masura.unghi', { v: textValoare((Math.atan2(dy, dx) * 180) / Math.PI, format.virgula, 2) }));
  return parti.join(' · ');
}

/**
 * D, M, „Cotează selecția” (`s`) sau, din meniul de clic dreapta, lungimea laturii (`l`) ori a conturului (`c`) de lângă
 * punctul `p` (în mm ai foii, cu toleranța `tol`, felia 10.4↑e-2), cu un număr care crește la fiecare cerere: un obiect nou
 * pentru fiecare.
 */
export type CerereCote = { readonly mod: 'd' | 'm' | 's' | 'l' | 'c' | 'g'; readonly n: number; readonly p?: Punct; readonly tol?: number };
/** Cererile „Cotează selecția” deja făcute: un strat montat din nou nu le repetă. */
const CERERI_FACUTE = new WeakSet<CerereCote>();

export function StratCote({ doc, indexFoaie, selectie, vedere, marime, zona, unealta, activ, loc, locJos, cerere, lipire, grila, virgula, toateFoile, config = null, spuneRefuz, onScrie, onDesen, onConduce, onUnealta, onSetari, poateDublu }: {
  readonly doc: Document;
  readonly indexFoaie: number;
  /** Instanțele alese în editor: „Cotează selecția” le cotează pe cele de pe foaie (felia 10.4↑d-1). */
  readonly selectie: readonly string[];
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  readonly zona: Zona;
  /** Unealta Cote e aleasă (și editorul e activ, nu doar de citit). */
  readonly unealta: boolean;
  /** Editorul e activ și se poate scrie: dublul clic pe o cotă trece la unealtă. */
  readonly activ: boolean;
  /** Locul barei uneltei, în bara de sus. */
  readonly loc: HTMLElement | null;
  /** Rândul de jos, pentru măsură (setarea „Unde: în bara de jos”). */
  readonly locJos: HTMLElement | null;
  /** D sau M apăsate (felul de pornire), cu un număr care crește la fiecare apăsare. */
  readonly cerere: CerereCote;
  /** Butonul Lipire (Alt îl inversează) și pasul grilei pornite. */
  readonly lipire: boolean;
  readonly grila: number | null;
  readonly virgula: boolean;
  /** „Toate foile pe pânză” (ADR 0210 §1): cotele foilor vecine se desenează lângă ale foii active, după setare (a-4). */
  readonly toateFoile: boolean;
  /** Configurația aplicației, pentru setările ținute în cont (felia 10.4↑g); null: fără cont. */
  readonly config?: Config | null;
  /** Lista nouă a cotelor foii (acțiunea `foaie.cote`), cu verdictul ei. */
  /** Un refuz al uneltei, în zona mesajelor (felia 28.1↑r); null îl strânge. */
  readonly spuneRefuz: (text: string | null) => void;
  readonly onScrie: (cote: readonly Cota[]) => RezultatActiune;
  /** „Fă desen din cotă” (felia 10.4↑d-2): formele desenului și, cu „Șterge cota”, lista fără ea (acțiunea `foaie.desen-din-cota`). */
  readonly onDesen: (forme: readonly FormaDoc[], cote: readonly Cota[] | null) => RezultatActiune;
  /** Cota conducătoare (ADR 0331 §1): mutarea sau întinderea instanței, într-un pas. */
  readonly onConduce: (r: Exclude<Conducere, { readonly fel: 'nimic' | 'refuz' }>) => RezultatActiune;
  readonly onUnealta: (u: 'cote' | 'selectie') => void;
  /** ⚙ din bara uneltei: fereastra Setări, la secțiunea Cotele (ADR 0330 §5, §6). */
  readonly onSetari?: () => void;
  /** Dublul clic poate trece la Cote (nu e un desen Pen sau o tăiere începută). */
  readonly poateDublu: () => boolean;
}): ReactElement | null {
  const setari = useSetariCote();
  // Setările cotelor în cont (felia 10.4↑g): cu unealta aleasă și contul deschis, o trecere prin bucata sincronizării.
  const cont = useContTinut();
  const uidCont = cont?.drept ? cont.uid : null;
  useEffect(() => {
    if (!unealta || uidCont === null || config === null) return;
    import('./preferinteSincronizare.ts').then((m) => { m.legaSetarileCotelor(uidCont, config); }, () => undefined);
  }, [unealta, uidCont, config]);
  // Stilul hârtiei (în mm: exportul, „Fă desen din cotă”) și cel al pânzei (felia 10.4↑h): cifra, capetele și golurile au pe
  // ecran mărimea aleasă în pixeli, la orice zoom de la pragul aplicației în sus.
  const stilHartie = useMemo(() => stilCote(setari), [setari]);
  // Pragul de zoom: cel hotărât de owner din /admin, venit din cont și ținut în browser (felia 10.4↑l); altfel implicitul.
  const pragZoom = usePragZoomCote();
  const stil = useMemo(() => stilPeEcran(stilHartie, setari.cifre.ecran, vedere.scara, pragZoom), [stilHartie, setari.cifre.ecran, vedere.scara, pragZoom]);
  // Distanțele puse de aplicație (linia din Setări, eticheta unei lungimi) urmează cifrele de pe ecran, în aceeași proporție.
  const distanta = distantaPeEcran(setari.linii.distanta, stilHartie, stil);
  const format = useMemo(() => formatCote(setari, virgula), [setari, virgula]);
  const foaie = doc.foi[indexFoaie];
  const idFoaie = foaie?.id ?? '';
  const cote = useMemo(() => foaie?.cote ?? [], [foaie]);
  const lume = useMemo(() => indexLume(doc, indexFoaie), [doc, indexFoaie]);
  // Toate cotele foii, desenate (lista și panoul le citesc și când nu se văd pe pânză).
  // Cifrele care s-ar suprapune se mută pe linia lor (ADR 0331 §3, felia 10.4↑v), după stilul de pe pânză.
  const toate = useMemo(() => {
    const d = cote.filter((c) => felCunoscut(c.fel) && Array.isArray(c.puncte))
      .map((c) => deseneaza(c, (c.puncte ?? []).map((a) => punctAncora(a, lume)), stil, format, lume));
    const mutari = mutariCifre(d.map((x) => ({ id: x.cota.id, liniara: cotaLiniara(x.cota.fel), dc: x.desen, text: x.text })));
    return mutari.size === 0 ? d : d.map((x) => {
      const m = mutari.get(x.cota.id);
      return m === undefined ? x : deseneaza(x.cota, x.puncte, stil, format, lume, m);
    });
  }, [cote, lume, stil, format]);
  // Ascunse din Setări („Cotele pe pânză”, „Arată cotele”) sau de ochiul listei, pe foaia lor, cotele nu se desenează și nu se
  // aleg; cu unealta Cote, se văd oricum.
  const ascunse = useAscunse();
  const vizibile = unealta || (setari.comportament.pePanza && !ascunse.has(idFoaie));
  const desenate = vizibile ? toate : FARA_COTE;
  // Cotele foilor vecine (ADR 0210 §1, felia a-4): cu „Toate foile pe pânză”, estompate, lângă foile lor, doar de văzut.
  const vecine = useMemo(() => {
    if (!toateFoile || doc.foi.length < 2 || setari.comportament.vecine === 'ascunse' || !setari.comportament.pePanza) return [];
    const locuri = locuriFoi(doc);
    const x0 = locuri[indexFoaie] ?? 0;
    return doc.foi.flatMap((f, k) => {
      if (k === indexFoaie || ascunse.has(f.id) || !(f.cote?.length)) return [];
      const lumeK = indexLume(doc, k);
      const desene = f.cote.filter((c) => felCunoscut(c.fel) && Array.isArray(c.puncte))
        .map((c) => deseneaza(c, (c.puncte ?? []).map((a) => punctAncora(a, lumeK)), stil, format, lumeK));
      return [{ foaie: f.id, dx: (locuri[k] ?? 0) - x0, desene }];
    });
  }, [toateFoile, doc, indexFoaie, setari, ascunse, stil, format]);
  // Notele operațiilor (ADR 0332 §2, felia 10.4↑z): din document, la fiecare desen, deci mereu la zi.
  const note = useMemo(() => (setari.comportament.note ? noteFoaie(doc, indexFoaie) : []), [setari.comportament.note, doc, indexFoaie]);
  // Găurile numărate (ADR 0332 §1, felia 10.4↑z-2): tot din document, la fiecare desen.
  const gauri = useMemo(() => (setari.comportament.gauri ? gauriFoaie(doc, indexFoaie) : []), [setari.comportament.gauri, doc, indexFoaie]);
  // Lipirea și laturile, doar cu unealta aleasă (un import mare nu-și face indexul degeaba).
  const surse = useMemo(() => (unealta ? surseCote(doc, indexFoaie) : []), [unealta, doc, indexFoaie]);
  const fixe = useMemo(() => (foaie ? puncteFoaie(foaie.stoc.latime, foaie.stoc.inaltime) : []), [foaie]);

  const [fel, setFel] = useState<FelUnealta>(() => (cerere.mod === 'm' ? 'masoara' : felLaPornire(setariCote())));
  const [puse, setPuse] = useState<Puse>(NIMIC);
  const [tinta, setTinta] = useState<PunctTinta<LegaturaCota | PunctVecin> | null>(null);
  // Măsoară între foi (ADR 0330, întrebarea 13a, felia 10.4↑f): cu „Toate foile pe pânză”, și punctele celorlalte foi, mutate
  // cu locul lor pe rând, fără legătură; doar la Măsoară (o cotă nu se leagă de altă foaie).
  const surseMasura = useMemo((): readonly SursaPuncte<LegaturaCota | PunctVecin>[] => {
    const v = unealta && fel === 'masoara' && toateFoile ? surseFoiVecine(doc, indexFoaie) : [];
    return v.length ? [...surse, ...v] : surse;
  }, [unealta, fel, toateFoile, doc, indexFoaie, surse]);
  const [cursor, setCursor] = useState<{ readonly p: Punct; readonly shift: boolean } | null>(null);
  const [masura, setMasura] = useState<Masura | null>(null);
  // Unghiurile din Măsoară (felia 10.4↑k): colțul de sub cursor (fără niciun clic) și latura de sub cursor, a doua a măsurii.
  const [coltM, setColtM] = useState<ColtMasura | null>(null);
  const [laturaM, setLaturaM] = useState<LaturaMasura | null>(null);
  // Aria, perimetrul și cutia formei de sub un clic liber în Măsoară (ADR 0331 §5, felia 10.4↑x), cu locul clicului.
  const [formaM, setFormaM] = useState<(MasuraForma & { readonly p: Punct }) | null>(null);
  // Distanța dintre două forme (ADR 0332 §3, felia 10.4↑z-3): Shift + clic pe una, apoi pe alta.
  const [perecheM, setPerecheM] = useState<{ readonly a: string; readonly b: string | null } | null>(null);
  // Lanțul sau linia de bază pornite: fiecare clic pune cota următoare, până la Esc (felia 10.4↑d-1).
  const [serie, setSerie] = useState<Serie | null>(null);
  // Zero-ul cotelor de poziție noi (ADR 0331 §4, răspunsul 4a): originea foii, sau punctul ales cu Shift + clic la Poziție.
  const [zeroPoz, setZeroPoz] = useState<Capat | null>(null);
  // Cota aleasă stă în depozitul cotelor (`coteVedere.ts`): panoul o descrie, iar lista o poate alege.
  const stareCote = useStareCote();
  const aleasa = stareCote.aleasa?.foaie === idFoaie ? stareCote.aleasa.id : null;
  // Celelalte cote alese cu Shift + clic (ADR 0331 §3, felia 10.4↑u): doar pe foaia cotei dintâi.
  const alteAlese = aleasa ? stareCote.alteAlese : NICIUNA;
  const idFoaieRef = useRef(idFoaie);
  idFoaieRef.current = idFoaie;
  const setAleasa = useCallback((id: string | null): void => { alegeCota(idFoaieRef.current, id); }, []);
  const [trage, setTrage] = useState<{ readonly fel: 'capat'; readonly k: number; readonly c: Capat } | { readonly fel: 'linie'; readonly linie: NonNullable<Cota['linie']> } | null>(null);
  // Refuzurile uneltei merg în zona mesajelor (felia 28.1↑r, ADR 0250); sfatul rămâne sfat.
  const setMotiv = spuneRefuz;
  // Câmpul cotei conducătoare (ADR 0331 §1), peste cifra cotei: textul scris și motivul unui refuz.
  const [camp, setCamp] = useState<{ readonly id: string; readonly text: string; readonly motiv: string | null } | null>(null);
  const radacina = useRef<HTMLDivElement | null>(null);
  // Cipurile măsurii rămân în zona liberă a pânzei, nu sub panouri (butoanele lor trebuie să se poată apăsa).
  const cipMasura = useRef<HTMLSpanElement | null>(null), cipColt = useRef<HTMLSpanElement | null>(null);
  // Sfatul uneltei stă jos în zonă (44 px de la margine, un rând): cipul măsurii rămâne deasupra lui (felia 10.4↑o).
  useInZona(cipMasura, REZERVA_SFAT);
  useInZona(cipColt, REZERVA_SFAT);

  // D (felul de pornire, după setare) sau M (Măsoară): o cerere nouă a editorului.
  const ultimaCerere = useRef(cerere.n);
  useEffect(() => {
    if (cerere.n === ultimaCerere.current) return;
    ultimaCerere.current = cerere.n;
    setFel(cerere.mod === 'm' ? 'masoara' : felLaPornire(setariCote()));
    setPuse(NIMIC);
    setMasura(null);
    setFormaM(null);
    setPerecheM(null);
    setSerie(null);
  }, [cerere]);
  // Altă foaie activă: zero-ul și cota începută erau ale celei dinainte (în coordonatele ei), deci pleacă.
  useEffect(() => {
    setPuse(NIMIC);
    setZeroPoz(null);
  }, [idFoaie]);
  // Fără unealtă: nimic început, nimic ales.
  useEffect(() => {
    if (unealta) return;
    setPuse(NIMIC);
    setMasura(null);
    setFormaM(null);
    setPerecheM(null);
    setSerie(null);
    setZeroPoz(null);
    setAleasa(null);
    setTrage(null);
    setTinta(null);
    setCursor(null);
    setMotiv(null);
    setCamp(null);
  }, [unealta]);
  // O cotă aleasă care nu mai e pe foaie (ștearsă, anulată) nu mai e aleasă.
  useEffect(() => {
    if (aleasa && !cote.some((c) => c.id === aleasa)) setAleasa(null);
  }, [cote, aleasa, setAleasa]);
  // Rândurile listei: toate cotele foii active, cu cifra lor (și ascunse pe pânză).
  useEffect(() => {
    publicaRanduri(idFoaie, toate.map((d) => ({ id: d.cota.id, fel: d.cota.fel, cifra: d.text, dezlegata: d.dezlegata })));
  }, [idFoaie, toate]);
  // Panoul cotei alese (ADR 0330 §5): felul, valoarea, cifra, textul, legătura, distanța și ce poate schimba.
  useEffect(() => {
    const d = aleasa ? toate.find((x) => x.cota.id === aleasa) : undefined;
    if (!d) {
      publicaPanou(null);
      return;
    }
    const id = d.cota.id;
    const ordine = (f: (cote: readonly Cota[], lume: ReturnType<typeof indexLume>) => RezultatOrdine): RezultatActiune => {
      const s = acum.current;
      const r = f(s.cote, indexLume(s.doc, s.indexFoaie));
      return r.ok ? s.onScrie(r.cote) : { ok: false, motiv: r.motiv === 'putine' ? 'prop.cota.ordine.putine' : 'prop.cota.ordine.paralele' };
    };
    const scrie = (f: (c: Cota) => Cota | null): RezultatActiune => {
      const s = acum.current;
      const noi = s.cote.flatMap((c) => {
        if (c.id !== id) return [c];
        const n = f(c);
        return n ? [n] : [];
      });
      return s.onScrie(noi);
    };
    publicaPanou({
      foaie: idFoaie, id, fel: d.cota.fel, valoare: d.valoare, cifra: d.text, text: typeof d.cota.text === 'string' ? d.cota.text : '',
      ...stareCota(d.puncte), d: d.cota.linie?.d ?? 0, toleranta: tolerantaCota(d.cota), conducatoare: conducatoare(d),
      alese: 1 + alteAlese.length,
      actiuni: {
        schimba: () => { deschideCamp.current(id); },
        // Aliniază și Depărtează (felia 10.4↑u): pe cotele alese, cu aceasta ca referință; un pas de anulare.
        aliniaza: () => ordine((cote, lume) => aliniazaCote(cote, [id, ...alteAlese], lume)),
        departeaza: () => ordine((cote, lume) => departeazaCote(cote, [id, ...alteAlese], lume, pasBaza(acum.current.stil))),
        // La lungime, întâi ultima lungime văzută (felia 10.4↑e-2): dezlegată, rămâne la ea.
        dezleaga: () => scrie((c) => cotaDezlegata(cotaVazuta(c, indexLume(acum.current.doc, acum.current.indexFoaie)), d.puncte)),
        // „Leagă din nou” (ADR 0333 §2): de punctul formei aflat exact unde a rămas capătul; fără niciunul, refuzul spune de ce.
        leaga: () => {
          const r = cotaLegataDinNou(d.cota, d.puncte, surseCote(acum.current.doc, acum.current.indexFoaie));
          return r && r.legate > 0 ? scrie(() => r.cota) : { ok: false, motiv: 'prop.cota.leaga.nimic' };
        },
        text: (t) => scrie((c) => cotaCuText(c, t)),
        // La unghi, raza arcului rămâne pozitivă (un arc de rază zero nu se desenează).
        distanta: (x) => scrie((c) => cotaCuDistanta(c, c.fel === 'unghi' ? Math.max(0.1, Math.abs(x)) : x)),
        sterge: () => scrie(() => null),
        // Toleranța (felia 10.4↑e-1): abaterile în ±TOLERANTA_MAXIMA, cea de sus nu sub cea de jos.
        toleranta: (t) => {
          const bune = t === null || [t.sus, t.jos].every((x) => Number.isFinite(x) && Math.abs(x) <= TOLERANTA_MAXIMA);
          if (!bune) return { ok: false, motiv: 'prop.cota.toleranta.margini' };
          if (t && t.sus < t.jos) return { ok: false, motiv: 'prop.cota.toleranta.ordine' };
          return scrie((c) => cotaCuToleranta(c, t));
        },
        // Desenul cotei, cu cifrele ca trăsăturile fontului cu o singură linie (adus la cerere, ca la export), ca o piesă nouă.
        desen: async (sterge) => {
          const [m, tx] = await Promise.all([import('../io/coteExport.ts'), import('../text/calcul.ts')]);
          const f = await tx.incarcaFont(tx.FONT_COTE);
          if (!f.ok) return { ok: false, motiv: 'editare.cote.motiv.font' };
          const s = acum.current;
          const g = m.geometrieCota(s.doc, s.indexFoaie, id, { stil: s.stilHartie, format: s.format, cifre: tx.cifreDinFont(f.font) });
          if (!g) return { ok: false, motiv: 'motiv.nimic-ales' };
          const forme: FormaDoc[] = g.contururi.map((k) => ({ tip: 'cale', inchis: k.inchis, varfuri: k.varfuri.map((v) => structuredClone(v)) }));
          const r = s.onDesen(forme, sterge ? s.cote.filter((c) => c.id !== id) : null);
          // Desenul e ales (de acțiune), cu Selecția: panoul îi arată tăierea, de unde primește un rol.
          if (r.ok) s.onUnealta('selectie');
          return r;
        },
      },
    });
  }, [aleasa, alteAlese, toate, idFoaie]);
  // „Cotează selecția” (felia 10.4↑d-1), cerută din extensia barei: lățimea și înălțimea fiecărei piese alese, legate de
  // colțurile cutiei, într-un singur pas. O cerere se face o singură dată, și după o montare din nou a stratului.
  const coteaza = useRef<() => void>(() => undefined);
  coteaza.current = (): void => {
    const noi = coteSelectie(doc, indexFoaie, selectie, distanta, cote, setari.comportament.legate);
    if (noi.length === 0) {
      // Fără cotele de pe foaie ar ieși ceva: toate există deja (felia 10.4↑t, ADR 0331 §3).
      const deja = coteSelectie(doc, indexFoaie, selectie, distanta, [], setari.comportament.legate).length > 0;
      setMotiv(t(deja ? 'editare.cote.motiv.selectie-cotata' : 'editare.cote.motiv.selectie'));
      return;
    }
    const r = onScrie([...cote, ...noi]);
    setMotiv(r.ok ? null : t(r.motiv));
    if (r.ok && setari.comportament.dupa === 'selectie') onUnealta('selectie');
  };
  // „Cotează găurile” (ADR 0331 §4), din meniul de clic dreapta: X și Y ale centrului fiecărui cerc ales, ca cote de poziție, într-un pas.
  const coteazaGauri = useRef<() => void>(() => undefined);
  coteazaGauri.current = (): void => {
    const noi = coteGauri(doc, indexFoaie, selectie, distanta, stil, cote, setari.comportament.legate);
    if (noi.length === 0) {
      const deja = coteGauri(doc, indexFoaie, selectie, distanta, stil, [], setari.comportament.legate).length > 0;
      setMotiv(t(deja ? 'editare.cote.motiv.gauri-cotate' : 'editare.cote.motiv.gauri'));
      return;
    }
    const r = onScrie([...cote, ...noi]);
    setMotiv(r.ok ? null : t(r.motiv));
    if (r.ok && setari.comportament.dupa === 'selectie') onUnealta('selectie');
  };
  useEffect(() => {
    if (cerere.mod !== 'g' || CERERI_FACUTE.has(cerere)) return;
    CERERI_FACUTE.add(cerere);
    coteazaGauri.current();
  }, [cerere]);
  // Lungimea laturii sau a conturului de lângă clicul dreapta (felia 10.4↑e-2): o cotă nouă, aleasă (cu panoul ei).
  const lungimea = useRef<(p: Punct, tol: number, pe: 'latura' | 'contur') => void>(() => undefined);
  lungimea.current = (p, tol, pe): void => {
    const c0 = cotaLungimeLa(doc, indexFoaie, p, tol, pe, idCotaNou(cote));
    // Linia etichetei, pe măsura cifrelor de pe ecran.
    const c: Cota | null = c0?.linie ? { ...c0, linie: { ...c0.linie, d: distantaPeEcran(c0.linie.d, stilHartie, stil) } } : c0;
    if (!c) {
      setMotiv(t('editare.cote.motiv.latura'));
      return;
    }
    const r = onScrie([...cote, c]);
    setMotiv(r.ok ? null : t(r.motiv));
    if (r.ok) setAleasa(c.id);
  };
  useEffect(() => {
    if ((cerere.mod !== 'l' && cerere.mod !== 'c') || !cerere.p || CERERI_FACUTE.has(cerere)) return;
    CERERI_FACUTE.add(cerere);
    lungimea.current(cerere.p, cerere.tol ?? 1, cerere.mod === 'c' ? 'contur' : 'latura');
  }, [cerere]);
  useEffect(() => {
    if (cerere.mod !== 's' || CERERI_FACUTE.has(cerere)) return;
    CERERI_FACUTE.add(cerere);
    coteaza.current();
  }, [cerere]);
  // Plecată (alt proiect, vederea 3D, nicio cotă), unealta nu mai publică nimic.
  useEffect(() => () => {
    publicaPanou(null);
    publicaRanduri('', []);
  }, []);

  const acum = useRef({ doc, indexFoaie, lume, cote, desenate, surse, surseMasura, fixe, vedere, setari, stil, stilHartie, distanta, format, lipire, grila, fel, puse, masura, coltM, formaM, perecheM, serie, zeroPoz, aleasa, unealta, activ, onScrie, onDesen, onConduce, onUnealta, poateDublu });
  acum.current = { doc, indexFoaie, lume, cote, desenate, surse, surseMasura, fixe, vedere, setari, stil, stilHartie, distanta, format, lipire, grila, fel, puse, masura, coltM, formaM, perecheM, serie, zeroPoz, aleasa, unealta, activ, onScrie, onDesen, onConduce, onUnealta, poateDublu };
  // Câmpul cotei conducătoare (ADR 0331 §1): deschis din panou („Schimbă valoarea…”) sau cu dublu clic pe cotă, în unealtă.
  const deschideCamp = useRef<(id: string) => void>(() => undefined);
  deschideCamp.current = (id: string): void => {
    const d = acum.current.desenate.find((x) => x.cota.id === id);
    if (!d) return;
    setAleasa(id);
    setCamp({ id, text: d.cota.fel === 'unghi' ? textCamp(d.valoare, 'mm', virgula) : textCamp(d.valoare, acum.current.setari.cifre.unitate, virgula), motiv: null });
  };
  /** Valoarea scrisă în câmp: schimbarea desenului (un pas de anulare), sau motivul, în câmp. */
  const aplicaCamp = (): void => {
    if (!camp) return;
    const s = acum.current;
    const d = s.desenate.find((x) => x.cota.id === camp.id);
    if (!d) { setCamp(null); return; }
    const v = d.cota.fel === 'unghi' ? valoareGrade(camp.text) : valoareScrisa(camp.text, s.setari.cifre.unitate);
    const r = v === null ? ({ fel: 'refuz', motiv: 'valoare' } as const) : conducere(d.cota, d.puncte, v, s.lume);
    if (r.fel === 'refuz') { setCamp({ ...camp, motiv: t(`editare.cote.conduce.${r.motiv}`) }); return; }
    if (r.fel === 'nimic') { setCamp(null); return; }
    const rez = s.onConduce(r);
    if (rez.ok) setCamp(null);
    else setCamp({ ...camp, motiv: t(rez.motiv) });
  };

  useEffect(() => {
    const el = radacina.current;
    const panza = el?.closest('.panza-cutie')?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !panza) return undefined;
    let spatiu = false;
    type Tragere = { readonly fel: 'capat'; readonly k: number; readonly c: Capat } | { readonly fel: 'linie'; readonly linie: NonNullable<Cota['linie']> };
    let apasat: { readonly id: number; readonly x: number; readonly y: number; readonly ce: 'capat' | 'linie'; readonly k: number; tras: boolean; tr: Tragere | null } | null = null;
    const rot = (v: number): number => Math.round(v * 1000) / 1000;
    const inLume = (e: { clientX: number; clientY: number }): Punct => {
      const r = el.getBoundingClientRect(), v = acum.current.vedere;
      return { x: (e.clientX - r.left - v.tx) / v.scara, y: (v.ty - (e.clientY - r.top)) / v.scara };
    };
    /** Punctul lipit de sub maus (sau rotunjit la 0,001 mm), cu legătura lui după setare. */
    const lipit = (e: PointerEvent | MouseEvent): { readonly c: Capat; readonly t: PunctTinta<LegaturaCota | PunctVecin> | null } => {
      const s = acum.current, w = inLume(e);
      const o = optiuniLipireCote(s.setari, { alt: e.altKey, ctrl: e.ctrlKey || e.metaKey }, s.lipire, s.grila, s.vedere.scara);
      const r = o ? lipestePunct(s.fel === 'masoara' ? s.surseMasura : s.surse, s.fixe, w, o) : null;
      if (!r) return { c: { p: { x: rot(w.x), y: rot(w.y) }, legatura: null }, t: null };
      const d = r.date;
      if (d && !('instanta' in d)) return { c: { p: r.p, legatura: null, foaie: d.foaie }, t: r };
      return { c: { p: r.p, legatura: s.setari.comportament.legate ? d : null }, t: r };
    };
    /**
     * Cota de sub punct (cea mai apropiată, la cel mult toleranța), sau null: doar linia de cotă și cifra, nu și liniile de
     * extensie, care pleacă chiar de lângă punctele formelor (un clic pe un vârf începe o cotă nouă, nu o alege pe cea veche).
     */
    const cotaLa = (w: Punct): Desenata | null => {
      const s = acum.current, tol = TOLERANTA_PX / s.vedere.scara;
      let cel: { readonly d: Desenata; readonly dist: number } | null = null;
      for (const d of s.desenate) {
        if (!d.desen) continue;
        const dist = distantaLaDesen({ ...d.desen, extensii: [] }, d.text, w);
        if (dist <= tol && (!cel || dist < cel.dist)) cel = { d, dist };
      }
      return cel?.d ?? null;
    };
    /**
     * Segmentul de sub cursor (cel mai apropiat, la cel mult toleranța), cu felul lui: o latură dreaptă (capetele ei, vârfurile,
     * legate după setare), un arc (centrul, raza și punctele numite de pe cercul lui) sau o curbă (cubica: refuzată la rază).
     */
    type SubCursor =
      | { readonly fel: 'latura'; readonly id: string; readonly k: number; readonly capete: readonly [Capat, Capat] }
      | { readonly fel: 'arc'; readonly cerc: NonNullable<Puse['cerc']>; readonly intreg: boolean }
      | { readonly fel: 'curba' };
    const segmentLa = (w: Punct): SubCursor | null => {
      const s = acum.current, tol = TOLERANTA_PX / s.vedere.scara, legate = s.setari.comportament.legate;
      let cel: { readonly sursa: (typeof s.surse)[number]; readonly c: Contur; readonly i: number; readonly d: number } | null = null;
      for (const sursa of s.surse) {
        const k = sursa.cutie;
        if (w.x < k.minX - tol || w.x > k.maxX + tol || w.y < k.minY - tol || w.y > k.maxY + tol || !sursa.contur) continue;
        const c = sursa.contur();
        const n = numarSegmente(c);
        for (let i = 0; i < n; i++) {
          const r = apropiat(c, i, w);
          if (r.d <= tol && (!cel || r.d < cel.d)) cel = { sursa, c, i, d: r.d };
        }
      }
      if (!cel) return null;
      const { sursa, c, i } = cel;
      const sg = segment(c, i);
      const pts = sursa.puncte();
      const leg = (q: PunctTinta<LegaturaCota>): Capat => ({ p: q.p, legatura: legate ? q.date : null });
      if (sg.s.tip === 'C') return { fel: 'curba' };
      if (sg.s.tip === 'A' && Math.abs(sg.s.bulge) > 1e-12) {
        const k = cerculArcului(sg.a, sg.b, sg.s.bulge);
        const tol6 = 1e-6 * Math.max(1, k.raza);
        const aici = (q: PunctTinta<LegaturaCota>, p: Punct): boolean => Math.hypot(q.p.x - p.x, q.p.y - p.y) <= tol6;
        const centru = pts.find((q) => q.fel === 'centru' && aici(q, k.centru));
        const pe = legate ? pts.filter((q) => (q.fel === 'varf' || q.fel === 'mijloc' || q.fel === 'cadran')
          && Math.abs(Math.hypot(q.p.x - k.centru.x, q.p.y - k.centru.y) - k.raza) <= tol6).map(leg) : [];
        return { fel: 'arc', cerc: { c: centru ? leg(centru) : { p: k.centru, legatura: null }, r: k.raza, pe }, intreg: eCerc(c) };
      }
      const v = (k2: number): PunctTinta<LegaturaCota> | undefined => pts.find((q) => q.fel === 'varf' && q.date?.loc.fel === 'varf' && q.date.loc.k === k2);
      const va = v(i), vb = v((i + 1) % c.varfuri.length);
      if (!va || !vb) return null;
      return { fel: 'latura', id: `${va.date?.instanta ?? ''}/${va.date?.nod ?? ''}`, k: i, capete: [leg(va), leg(vb)] };
    };
    /**
     * A doua latură aleasă (Automată, Unghi): unghiul dintre cele două, prin capetele lor (patru puncte), sau, la laturi
     * paralele, distanța dintre ele (doar la Automată): verticală între două laturi orizontale, orizontală între două
     * verticale, legate; între două oblice, aliniată de la primul capăt la piciorul lui pe cealaltă, liberă (un desen fix:
     * piciorul nu e un punct al formei). Null: paralele la Unghi (fără unghi), sau o latură de lungime zero.
     */
    const douaLaturi = (a: readonly [Capat, Capat], b: readonly [Capat, Capat], automata: boolean): Puse | null => {
      const e1 = { x: a[1].p.x - a[0].p.x, y: a[1].p.y - a[0].p.y }, e2 = { x: b[1].p.x - b[0].p.x, y: b[1].p.y - b[0].p.y };
      const l1 = Math.hypot(e1.x, e1.y), l2 = Math.hypot(e2.x, e2.y);
      if (!(l1 > 1e-12) || !(l2 > 1e-12)) return null;
      if (Math.abs(e1.x * e2.y - e1.y * e2.x) > 1e-9 * l1 * l2) return { capete: [...a, ...b], fix: 'unghi', latura: null, cerc: null };
      if (!automata) return null;
      const tol = 1e-9 * l1;
      if (Math.abs(e1.y) <= tol) return { capete: [a[0], b[0]], fix: 'verticala', latura: null, cerc: null };
      if (Math.abs(e1.x) <= tol) return { capete: [a[0], b[0]], fix: 'orizontala', latura: null, cerc: null };
      const t = ((a[0].p.x - b[0].p.x) * e2.x + (a[0].p.y - b[0].p.y) * e2.y) / (l2 * l2);
      const picior = { x: b[0].p.x + t * e2.x, y: b[0].p.y + t * e2.y };
      return { capete: [{ p: a[0].p, legatura: null }, { p: picior, legatura: null }], fix: 'aliniata', latura: null, cerc: null };
    };
    /**
     * Latura dreaptă de sub cursor, pentru unghiul din Măsoară (felia 10.4↑k): nu într-un vârf (acolo se întâlnesc două
     * laturi) și doar a unei forme de pe foaia activă.
     */
    const laturaMasurii = (w: Punct, tl: PunctTinta<LegaturaCota | PunctVecin> | null): LaturaMasura | null => {
      if (tl?.fel === 'varf') return null;
      const sub = segmentLa(w);
      return sub?.fel === 'latura' ? { id: sub.id, k: sub.k, capete: sub.capete } : null;
    };
    /**
     * Colțul din vârful de sub cursor: un vârf al unei forme de pe foaia activă, în care se întâlnesc două laturi drepte.
     * Vecinii lui sunt vârfuri ale formei (legate după setare, ca orice capăt), pentru cota păstrată cu Enter.
     */
    const coltLa = (tl: PunctTinta<LegaturaCota | PunctVecin> | null): ColtMasura | null => {
      const d = tl?.date;
      if (!tl || tl.fel !== 'varf' || !d || !('instanta' in d) || d.loc.fel !== 'varf') return null;
      const s = acum.current, tol = TOLERANTA_PX / s.vedere.scara, legate = s.setari.comportament.legate;
      const kVarf = d.loc.k;
      for (const sursa of s.surse) {
        const k = sursa.cutie;
        if (!sursa.contur || tl.p.x < k.minX - tol || tl.p.x > k.maxX + tol || tl.p.y < k.minY - tol || tl.p.y > k.maxY + tol) continue;
        const pts = sursa.puncte();
        const varf = (i: number): PunctTinta<LegaturaCota> | undefined =>
          pts.find((q) => q.fel === 'varf' && q.date?.instanta === d.instanta && q.date.nod === d.nod && q.date.loc.fel === 'varf' && q.date.loc.k === i);
        if (!varf(kVarf)) continue;
        const colt = coltContur(sursa.contur(), kVarf);
        if (!colt) return null;
        const grade = unghiColt(colt.inainte, colt.varf, colt.dupa);
        const va = varf(colt.kInainte), vv = varf(kVarf), vb = varf(colt.kDupa);
        if (grade === null || !va || !vv || !vb) return null;
        const leg = (q: PunctTinta<LegaturaCota>): Capat => ({ p: q.p, legatura: legate ? q.date : null });
        return { varf: leg(vv), inainte: leg(va), dupa: leg(vb), grade };
      }
      return null;
    };
    const scrie = (lista: readonly Cota[]): boolean => {
      const r = acum.current.onScrie(lista);
      if (!r.ok) setMotiv(t(r.motiv));
      else setMotiv(null);
      return r.ok;
    };
    const puneCota = (capete: readonly Capat[], felCota: FelCota, linie: NonNullable<Cota['linie']>, axa?: AxaPozitie): boolean => {
      const s = acum.current;
      const l = { ...linie, d: rot(linie.d) };
      const noua: Cota = { id: idCota(s.cote), fel: felCota, ...(axa ? { axa } : {}), puncte: capete.map(ancoraDin), linie: l };
      if (!scrie([...s.cote, noua])) return false;
      // Într-un lanț sau într-o linie de bază, unealta rămâne până la Esc (setarea „După o cotă” vine după ultima).
      if (s.setari.comportament.dupa === 'selectie' && !esteSerie(s.fel)) s.onUnealta('selectie');
      // „Alege cota nouă” (ADR 0332 §4): panoul trece pe ea; nu în serie, unde clicul următor pune cota următoare.
      else if (s.setari.comportament.alege && !esteSerie(s.fel)) setAleasa(noua.id);
      return true;
    };

    const peCote = (e: Event): boolean => e.target === panza && !spatiu;

    const apasa = (e: PointerEvent): void => {
      const s = acum.current;
      if (!s.unealta || !peCote(e) || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      panza.setPointerCapture(e.pointerId);
      const w = inLume(e);
      if (s.fel === 'masoara') {
        // Shift + clic pe o formă: prima, apoi a doua a distanței dintre ele (ADR 0332 §3). Pe nimic, nimic.
        if (e.shiftKey) {
          const id = instantaLa(s.doc, s.indexFoaie, w, TOLERANTA_PX / s.vedere.scara);
          if (id) {
            setMasura(null);
            setFormaM(null);
            setColtM(null);
            setLaturaM(null);
            setPerecheM((p) => (!p || p.b ? { a: id, b: null } : p.a === id ? p : { a: p.a, b: id }));
          }
          return;
        }
        setPerecheM(null);
        // Un clic pe o latură dreaptă ține minte și latura: cu amândouă punctele pe laturi, măsura spune și unghiul dintre ele.
        const { c, t: tl } = lipit(e);
        setFormaM(null);
        // Un clic liber (pe nimic de lipit, ori doar pe grilă, nu pe o latură sau o curbă, fără Alt), fără o măsură începută, în interiorul unei forme închise: aria ei.
        if ((!tl || tl.fel === 'grila') && !segmentLa(w) && !e.altKey && (!s.masura || s.masura.b) && c.foaie === undefined) {
          const f = masuraForma(s.doc, s.indexFoaie, w);
          if (f) {
            setMasura(null);
            setColtM(null);
            setLaturaM(null);
            setFormaM({ ...f, p: w });
            return;
          }
        }
        const lat = c.foaie === undefined ? laturaMasurii(w, tl) : null;
        setColtM(null);
        setLaturaM(null);
        setMasura((m) => (!m || m.b ? { a: c, b: null, la: lat, lb: null } : { a: m.a, b: c, la: m.la, lb: lat }));
        return;
      }
      // Lanțul sau linia de bază pornite: punctul de sub maus pune cota următoare, din capătul seriei.
      if (s.serie && esteSerie(s.fel)) {
        const { c } = lipit(e);
        const r = cotaUrmatoare(s.serie.s, c.p, pasBaza(s.stil));
        if (!r) {
          setMotiv(t('editare.cote.motiv.zero'));
          return;
        }
        if (puneCota([s.serie.din, c], s.serie.s.fel, { d: r.d })) setSerie({ s: r.stare, din: s.serie.s.mod === 'lant' ? c : s.serie.din });
        return;
      }
      const n = s.puse.capete.length;
      if (asteapta(s.puse)) {
        // La Automată, cu o latură aleasă, un clic pe altă latură face unghiul (sau distanța, la paralele).
        if (s.puse.latura && s.fel === 'automata') {
          const sub = segmentLa(w);
          const [a, b] = s.puse.capete;
          if (sub?.fel === 'latura' && a && b && (sub.id !== s.puse.latura.id || sub.k !== s.puse.latura.k)) {
            const d = douaLaturi([a, b], sub.capete, true);
            if (d) {
              setPuse(d);
              return;
            }
          }
        }
        const x = cotaInceputa(s.puse, s.fel, w, e.shiftKey, s.zeroPoz);
        if (!x) return;
        setPuse(NIMIC);
        const pusa = puneCota(x.capete, x.fel, x.linie, x.axa);
        // Prima cotă a unui lanț sau a unei linii de bază: seria pornește din ea.
        const [a, b] = x.capete;
        if (pusa && esteSerie(s.fel) && a && b && (x.fel === 'orizontala' || x.fel === 'verticala' || x.fel === 'aliniata')) {
          const st = pornesteSerie(s.fel, x.fel, a.p, b.p, rot(x.linie.d));
          if (st) setSerie({ s: st, din: s.fel === 'lant' ? b : a });
        }
        return;
      }
      // La Unghi, cu prima latură aleasă: a doua latură.
      if (s.puse.latura && s.puse.fix === 'unghi') {
        const sub = segmentLa(w);
        const [a, b] = s.puse.capete;
        if (sub?.fel !== 'latura' || !a || !b || (sub.id === s.puse.latura.id && sub.k === s.puse.latura.k)) return;
        const d = douaLaturi([a, b], sub.capete, false);
        if (!d) {
          setMotiv(t('editare.cote.motiv.paralele'));
          return;
        }
        setMotiv(null);
        setPuse(d);
        return;
      }
      if (n >= 1) {
        const { c } = lipit(e);
        const ultim = s.puse.capete[n - 1];
        if (ultim && Math.hypot(ultim.p.x - c.p.x, ultim.p.y - c.p.y) < 1e-9) return;
        // Automată (cererea owner-ului din 05.12.2026, felia 10.4↑n): centrul unui cerc sau al unui arc și un punct de pe el
        // fac raza, cu centrul întâi, ca să urmeze cercul la rotire; între alte două puncte, felul îl alege locul liniei. Cu
        // cotele noi legate, doar dacă ambele capete s-au legat: un capăt liber (lipit pe contur) ar rămâne pe loc la mutarea
        // cercului, iar raza ar arăta altă valoare fără nicio marcă (recenzia independentă a feliei).
        const prim = s.puse.capete[0];
        const legate = !s.setari.comportament.legate || (prim?.legatura && c.legatura);
        if (s.fel === 'automata' && n === 1 && !s.puse.fix && prim && legate) {
          const k = centrulRazei(prim.p, c.p, s.lume);
          if (k !== null) {
            setPuse({ ...s.puse, capete: k === 0 ? [prim, c] : [c, prim], fix: 'raza' });
            return;
          }
        }
        setPuse({ ...s.puse, capete: [...s.puse.capete, c] });
        return;
      }
      // Niciun punct pus: întâi o cotă (a aleasă: capetele ei; apoi orice cotă), apoi un punct nou.
      const tol = TOLERANTA_PX / s.vedere.scara;
      const aleasa = s.aleasa ? s.desenate.find((d) => d.cota.id === s.aleasa) : undefined;
      if (aleasa) {
        const k = aleasa.puncte.findIndex((q) => Math.hypot(q.p.x - w.x, q.p.y - w.y) <= tol);
        if (k >= 0) {
          apasat = { id: e.pointerId, x: e.clientX, y: e.clientY, ce: 'capat', k, tras: false, tr: null };
          return;
        }
      }
      // Un punct numit al unei forme (vârful, mijlocul, centrul, cadranul, cutia) bate cota de sub el: începe o cotă nouă.
      const { c, t: tl } = lipit(e);
      const numit = tl !== null && tl.date !== null;
      const sub = numit ? null : cotaLa(w);
      if (sub) {
        // Shift + clic adaugă cota la cele alese sau o scoate (felia 10.4↑u); nu o trage.
        if (e.shiftKey) { comutaCota(idFoaieRef.current, sub.cota.id); return; }
        setAleasa(sub.cota.id);
        apasat = { id: e.pointerId, x: e.clientX, y: e.clientY, ce: 'linie', k: -1, tras: false, tr: null };
        return;
      }
      setAleasa(null);
      setMotiv(null);
      // Automată, Shift + clic pe cadranul unui cerc (felia 10.4↑p): cercul (diametrul, ori raza pe un arc), nu punctul.
      if (s.fel === 'automata' && e.shiftKey && tl?.fel === 'cadran') {
        const sub = segmentLa(w);
        if (sub?.fel === 'arc') {
          setPuse({ ...NIMIC, fix: sub.intreg ? 'diametru' : 'raza', cerc: sub.cerc });
          return;
        }
      }
      // Rază și Diametru: doar pe un cerc sau pe un arc (ADR 0330 §4), oriunde pe el, și pe un punct numit al lui.
      if (s.fel === 'raza' || s.fel === 'diametru') {
        const sub = segmentLa(w);
        if (sub?.fel === 'arc') setPuse({ ...NIMIC, fix: s.fel, cerc: sub.cerc });
        else if (sub) setMotiv(t('editare.cote.motiv.arc'));
        return;
      }
      // Automată (fără un punct numit sub cursor): o latură dreaptă, un cerc (diametrul), un arc (raza). Unghi: o latură.
      if ((s.fel === 'automata' || s.fel === 'unghi') && (!tl || tl.fel === 'contur' || tl.fel === 'grila')) {
        const sub = segmentLa(w);
        if (sub?.fel === 'latura') {
          setPuse({ capete: sub.capete, fix: s.fel === 'unghi' ? 'unghi' : 'aliniata', latura: { id: sub.id, k: sub.k }, cerc: null });
          return;
        }
        if (sub?.fel === 'arc' && s.fel === 'automata') {
          setPuse({ ...NIMIC, fix: sub.intreg ? 'diametru' : 'raza', cerc: sub.cerc });
          return;
        }
      }
      // Poziție (ADR 0331 §4): un punct, apoi locul liniei; Shift + clic alege zero-ul cotelor noi (pe același punct: înapoi la originea foii).
      if (s.fel === 'pozitie') {
        if (e.shiftKey) {
          // Pe zero-ul de acum (la toleranța clicului, ca și când n-ar fi lipit de nimic): înapoi la originea foii.
          const z = s.zeroPoz;
          setZeroPoz(z && Math.hypot(z.p.x - c.p.x, z.p.y - c.p.y) <= TOLERANTA_PX / s.vedere.scara ? null : c);
          return;
        }
        setPuse({ ...NIMIC, capete: [c], fix: 'pozitie' });
        return;
      }
      setPuse({ ...NIMIC, capete: [c], fix: s.fel === 'unghi' ? 'unghi' : null });
    };
    const misca = (e: PointerEvent): void => {
      const s = acum.current;
      if (!s.unealta) return;
      if (apasat && e.pointerId === apasat.id) {
        if (!apasat.tras && Math.hypot(e.clientX - apasat.x, e.clientY - apasat.y) < PRAG_TRAGERE_PX) return;
        apasat.tras = true;
        const d = s.desenate.find((x) => x.cota.id === s.aleasa);
        if (!d) return;
        if (apasat.ce === 'capat') {
          const r = lipit(e);
          setTinta(r.t);
          apasat.tr = { fel: 'capat', k: apasat.k, c: r.c };
        } else {
          const l = linieDin(d.cota.fel, d.puncte.map((q) => q.p), inLume(e), d.cota.linie, axaPozitie(d.cota));
          if (l) apasat.tr = { fel: 'linie', linie: e.altKey ? l : laMilimetru(l, d.cota.fel) };
        }
        setTrage(apasat.tr);
        return;
      }
      if (e.target !== panza) return;
      const r = lipit(e);
      setTinta(r.t);
      if (s.fel === 'masoara') {
        // Fără nicio măsură: unghiul colțului de sub cursor. Cu primul punct pe o latură: latura de sub cursor, a doua.
        setColtM(!s.masura ? coltLa(r.t) : null);
        setLaturaM(s.masura && !s.masura.b && s.masura.la && r.c.foaie === undefined ? laturaMasurii(inLume(e), r.t) : null);
      }
      // Locul liniei de cotă urmează mausul liber; altfel cursorul lipit e capătul elastic al cotei începute sau al măsurii.
      setCursor({ p: s.fel !== 'masoara' && asteapta(s.puse) ? inLume(e) : r.c.p, shift: e.shiftKey });
    };
    const elibereaza = (e: PointerEvent): void => {
      if (!apasat || e.pointerId !== apasat.id) return;
      const x = apasat;
      apasat = null;
      const s = acum.current, tr = x.tr;
      setTrage(null);
      setTinta(null);
      if (!x.tras || !tr) return;
      const cota = s.cote.find((c) => c.id === s.aleasa);
      if (!cota) return;
      if (tr.fel === 'linie') {
        const linie = { ...tr.linie, d: rot(tr.linie.d), ...(typeof tr.linie.u === 'number' ? { u: rot(tr.linie.u) } : {}) };
        scrie(s.cote.map((c) => (c.id === cota.id ? { ...c, linie } : c)));
        return;
      }
      // Capătul tras: legat din nou de punctul de sub el, sau liber.
      const puncte = (cota.puncte ?? []).map((a, k) => (k === tr.k ? ancoraDin(tr.c) : a));
      scrie(s.cote.map((c) => (c.id === cota.id ? { ...c, puncte } : c)));
    };
    // O atingere pierdută, sau primul deget al gestului cu două degete (felia 28.1↑e): tragerea se lasă, fără nimic în document.
    const anuleaza = (e: PointerEvent): void => {
      if (!apasat || e.pointerId !== apasat.id) return;
      apasat = null;
      setTrage(null);
      setTinta(null);
    };
    const dublu = (e: MouseEvent): void => {
      const s = acum.current;
      if (e.target !== panza || !s.activ || spatiu || !s.poateDublu()) return;
      const sub = cotaLa(inLume(e));
      if (!sub) return;
      e.preventDefault();
      e.stopPropagation();
      // Cu unealta Cote, dublul clic pe o cotă deschide câmpul valorii (ADR 0331 §1); din altă unealtă, doar o alege.
      if (s.unealta) { deschideCamp.current(sub.cota.id); return; }
      s.onUnealta('cote');
      setAleasa(sub.cota.id);
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.code === 'Space') spatiu = e.type === 'keydown';
      const s = acum.current;
      if (e.type !== 'keydown' || !s.unealta || e.ctrlKey || e.metaKey) return;
      const tinta2 = e.target;
      if (tinta2 instanceof Element && tinta2.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], dialog') !== null) return;
      const ia = (): void => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (e.key === 'Escape') {
        if (s.puse.capete.length > 0 || s.puse.cerc) { ia(); setPuse(NIMIC); setMotiv(null); return; }
        if (s.serie) {
          ia();
          setSerie(null);
          setMotiv(null);
          if (s.setari.comportament.dupa === 'selectie') s.onUnealta('selectie');
          return;
        }
        if (s.masura) { ia(); setMasura(null); return; }
        if (s.formaM) { ia(); setFormaM(null); return; }
        if (s.perecheM) { ia(); setPerecheM(null); return; }
        if (s.aleasa) { ia(); setAleasa(null); return; }
        return;
      }
      // Măsoară, cu cursorul pe un colț și fără nicio măsură: unghiul colțului, păstrat ca o cotă (vârful și cele două laturi).
      if (e.key === 'Enter' && s.unealta && s.fel === 'masoara' && s.coltM) {
        ia();
        const { varf, inainte, dupa } = s.coltM;
        setMasura(null);
        setColtM(null);
        puneCota([varf, inainte, dupa], 'unghi', { d: s.distanta });
        return;
      }
      if (e.key === 'Enter' && s.masura?.b) {
        ia();
        const { a, b } = s.masura;
        // Un capăt pe altă foaie: doar măsura (foile sunt plăci separate, iar așezarea lor pe pânză e doar o vedere).
        if (a.foaie !== undefined || b.foaie !== undefined) {
          setMotiv(t('editare.cote.masura.alta-foaie'));
          return;
        }
        setMasura(null);
        if (Math.hypot(b.p.x - a.p.x, b.p.y - a.p.y) > 1e-9) puneCota([a, b], 'aliniata', { d: s.distanta });
        return;
      }
      if (!s.aleasa) return;
      const cota = s.cote.find((c) => c.id === s.aleasa);
      if (!cota) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        ia();
        scrie(s.cote.filter((c) => c.id !== cota.id));
        setAleasa(null);
        return;
      }
      const dir = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.key];
      if (!dir) return;
      ia();
      const d = s.desenate.find((x) => x.cota.id === cota.id);
      const [a, b] = d?.puncte ?? [];
      if (!d || !a || !b || !cota.linie) return;
      // Pasul ca la forme: 1 mm, cu Shift 10, cu Alt 0,1. La cotele liniare, doar partea de pe normala cotei mută linia; la
      // rază, diametru și unghi, săgețile sus și dreapta duc cifra (raza arcului) mai departe, jos și stânga mai aproape.
      const k = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
      let dd: number;
      if (esteLiniar(cota.fel)) {
        const p0 = { x: (a.p.x + b.p.x) / 2, y: (a.p.y + b.p.y) / 2 };
        dd = distantaDinCursor(cota.fel, a.p, b.p, { x: p0.x + dir[0] * k, y: p0.y + dir[1] * k }) - distantaDinCursor(cota.fel, a.p, b.p, p0);
      } else dd = (dir[0] + dir[1]) * k;
      const nou = cota.fel === 'unghi' ? Math.max(0.1, cota.linie.d + dd) : cota.linie.d + dd;
      if (Math.abs(nou - cota.linie.d) < 1e-12) return;
      scrie(s.cote.map((c) => (c.id === cota.id ? { ...c, linie: { ...cota.linie, d: rot(nou) } } : c)));
    };
    const iese = (): void => { if (!apasat) { setTinta(null); setCursor(null); } };
    const uita = (): void => { spatiu = false; };
    window.addEventListener('pointerdown', apasa, true);
    window.addEventListener('pointermove', misca, true);
    window.addEventListener('pointerup', elibereaza, true);
    window.addEventListener('pointercancel', anuleaza, true);
    window.addEventListener('dblclick', dublu, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    window.addEventListener('blur', uita);
    panza.addEventListener('pointerleave', iese);
    return () => {
      window.removeEventListener('pointerdown', apasa, true);
      window.removeEventListener('pointermove', misca, true);
      window.removeEventListener('pointerup', elibereaza, true);
      window.removeEventListener('pointercancel', anuleaza, true);
      window.removeEventListener('dblclick', dublu, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
      window.removeEventListener('blur', uita);
      panza.removeEventListener('pointerleave', iese);
    };
  }, []);

  if (!foaie) return null;
  const sx = (x: number): number => vedere.tx + x * vedere.scara;
  const sy = (y: number): number => vedere.ty - y * vedere.scara;
  // Locul câmpului cotei conducătoare: cifra cotei (sau mijlocul capetelor, fără desen).
  const campVazut = ((): { readonly p: Punct } | null => {
    if (!camp || !unealta) return null;
    const d = desenate.find((x) => x.cota.id === camp.id);
    if (!d) return null;
    if (d.desen) return { p: d.desen.text.p };
    const [a, b] = d.puncte;
    return a && b ? { p: { x: (a.p.x + b.p.x) / 2, y: (a.p.y + b.p.y) / 2 } } : null;
  })();

  // Cotele de desenat: cele ale foii (cea trasă, cu schimbarea ei) și cea începută.
  const desene: Array<Desenata & { readonly cls: string }> = desenate.map((d) => {
    if (d.cota.id !== aleasa || !trage) return { ...d, cls: d.cota.id === aleasa ? 'aleasa' : alteAlese.includes(d.cota.id) ? 'aleasa-alta' : '' };
    if (trage.fel === 'linie') {
      const c = { ...d.cota, linie: trage.linie };
      return { ...deseneaza(c, d.puncte, stil, format, lume), cls: 'aleasa' };
    }
    const puncte = d.puncte.map((q, k) => (k === trage.k ? { p: trage.c.p, stare: trage.c.legatura ? 'legata' as const : 'libera' as const } : q));
    return { ...deseneaza(d.cota, puncte, stil, format, lume), cls: 'aleasa' };
  });
  let elastic: ReactElement | null = null;
  const inceputa = unealta && cursor ? cotaInceputa(puse, fel, cursor.p, cursor.shift, zeroPoz) : null;
  const urmatoarea = unealta && cursor && serie && esteSerie(fel) ? cotaUrmatoare(serie.s, cursor.p, pasBaza(stil)) : null;
  if (serie && urmatoarea && cursor) {
    // Cota următoare a seriei, de la capătul ei la punctul lipit de sub maus.
    const c: Cota = { id: '-', fel: serie.s.fel, puncte: [ancoraDin(serie.din), { x: cursor.p.x, y: cursor.p.y }], linie: { d: urmatoarea.d } };
    desene.push({ ...deseneaza(c, [{ p: serie.din.p, stare: 'libera' }, { p: cursor.p, stare: 'libera' }], stil, format, lume), cls: 'noua' });
  } else if (inceputa) {
    const c: Cota = { id: '-', fel: inceputa.fel, ...(inceputa.axa ? { axa: inceputa.axa } : {}), puncte: inceputa.capete.map(ancoraDin), linie: inceputa.linie };
    desene.push({ ...deseneaza(c, inceputa.capete.map((q) => ({ p: q.p, stare: 'libera' as const })), stil, format, lume), cls: 'noua' });
  } else if (unealta && fel !== 'masoara' && !serie && !asteapta(puse) && !puse.latura && cursor) {
    // Capătul elastic: de la ultimul punct pus (la unghi, al doilea punct se leagă tot de vârf).
    const a = puse.fix === 'unghi' ? puse.capete[0] : puse.capete[puse.capete.length - 1];
    // Cifra vie (ADR 0333 §1): între primul și al doilea punct al unei cote liniare, valoarea pe care o va avea, în felul ales;
    // la automată, Δx și Δy (felul se alege abia după locul liniei).
    const dx = a ? Math.abs(cursor.p.x - a.p.x) : 0, dy = a ? Math.abs(cursor.p.y - a.p.y) : 0;
    const vie = !a || puse.fix !== null ? null
      : fel === 'orizontala' ? scrieCifra(dx, format) : fel === 'verticala' ? scrieCifra(dy, format)
        : fel === 'aliniata' ? scrieCifra(Math.hypot(dx, dy), format)
          : fel === 'automata' ? `${t('editare.cote.masura.dx', { v: scrieCifra(dx, format) })} · ${t('editare.cote.masura.dy', { v: scrieCifra(dy, format) })}` : null;
    if (a) {
      elastic = (
        <g className="cota-elastic-g">
          <line className="cota-elastic" x1={sx(a.p.x)} y1={sy(a.p.y)} x2={sx(cursor.p.x)} y2={sy(cursor.p.y)} />
          {vie ? (
            <text className="cota-elastic-cifra" data-testid="cota-elastic-cifra" textAnchor="middle" x={(sx(a.p.x) + sx(cursor.p.x)) / 2}
              y={(sy(a.p.y) + sy(cursor.p.y)) / 2 - 6} fontSize={stil.inaltime * vedere.scara}>{vie}</text>
          ) : null}
        </g>
      );
    }
  }
  // Măsura: de la primul punct la al doilea (sau la cursor), cu cifrele lângă capăt.
  const capatMasura = masura ? (masura.b?.p ?? cursor?.p ?? null) : null;
  const textM = masura && capatMasura ? textMasura(masura.a.p, capatMasura, setari, format) : null;
  // Unghiurile măsurii (felia 10.4↑k). Între cele două laturi pe care s-a dat clic (a doua: cea apăsată, sau cea de sub
  // cursor, cât se alege): unghiul dintre ele, de partea punctelor apăsate, sau, la paralele, distanța dintre ele.
  const aDoua = masura ? (masura.b ? masura.lb : laturaM) : null;
  // Distanța dintre cele două forme alese cu Shift, și freza care trebuie să încapă între ele.
  const intreForme = useMemo(() => {
    if (!perecheM?.b || !unealta || fel !== 'masoara') return null;
    const r = distantaInstante(doc, indexFoaie, perecheM.a, perecheM.b);
    return r ? { ...r, freza: frezaIntre(doc, indexFoaie, [perecheM.a, perecheM.b]) } : null;
  }, [perecheM, unealta, fel, doc, indexFoaie]);
  const intreM = unealta && fel === 'masoara' && masura && capatMasura ? intreLaturileMasurii(masura, aDoua, capatMasura) : null;
  const textLaturi = !intreM ? null
    : intreM.fel === 'unghi' ? t('editare.cote.masura.intre-laturi', { v: scrieUnghi(intreM.grade, format) })
      : t('editare.cote.masura.paralele', { v: scrieCifra(intreM.distanta, { ...format, cuUnitate: true }) });
  // Colțul de sub cursor (starea se pune doar cât nu e nicio măsură): unghiul dintre cele două laturi drepte din el.
  const coltVazut = unealta && fel === 'masoara' ? coltM : null;
  const textColt = coltVazut ? t('editare.cote.masura.colt', { v: scrieUnghi(coltVazut.grade, format) }) : null;
  const marcaj = unealta && tinta ? <Marcaj fel={tinta.fel} x={sx(tinta.p.x)} y={sy(tinta.p.y)} /> : null;
  // Numele felului ales, în fața sfatului (ADR 0331 §6, felia 10.4↑w): bara n-are loc de el la 1280 px cu fontul lat. Un motiv
  // (un refuz, o măsură între foi) se spune în zona mesajelor (felia 28.1↑r).
  const sfat = !unealta ? null : t('editare.cote.sfat.cu-nume', {
    nume: t(`editare.cote.nume.${fel}`), sfat: t(sfatCote(fel, puse, aleasa !== null, serie !== null, tinta?.fel === 'cadran', zeroPoz !== null)),
  });
  const alegeFel = (f: FelUnealta): void => {
    setFel(f);
    tineFel(f);
    setPuse(NIMIC);
    setMasura(null);
    setFormaM(null);
    setPerecheM(null);
    setColtM(null);
    setLaturaM(null);
    setMotiv(null);
    // Lanțul sau linia de bază cu o cotă liniară aleasă: seria pornește din ea (lanțul, din al doilea capăt; baza, din primul).
    const d = esteSerie(f) && aleasa ? toate.find((x) => x.cota.id === aleasa) : undefined;
    const [a, b] = d?.cota.puncte ?? [];
    const [pa, pb] = d?.puncte ?? [];
    const st = d && a && b && pa && pb && esteLiniar(d.cota.fel) && d.cota.linie ? pornesteSerie(f as ModSerie, d.cota.fel, pa.p, pb.p, d.cota.linie.d) : null;
    const capatDin = f === 'lant' ? { a: b, p: pb } : { a, p: pa };
    setSerie(st && capatDin.a && capatDin.p ? { s: st, din: { p: capatDin.p.p, legatura: capatDin.p.stare === 'legata' ? capatDin.a.legatura ?? null : null } } : null);
  };


  return (
    <div className="strat-cote" ref={radacina} data-testid="strat-cote" data-fel={unealta ? fel : undefined} data-puse={puse.capete.length} data-fix={puse.fix ?? undefined} data-cerc={puse.cerc ? '' : undefined} data-aleasa={aleasa ?? undefined} data-trage={trage ? '' : undefined}
      data-serie={serie ? serie.s.mod : undefined}
      data-ascunse={vizibile ? undefined : ''} style={setari.comportament.culoare ? ({ '--cota': setari.comportament.culoare } as CSSProperties) : undefined}>
      <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true">
        {vecine.map((v) => (
          <g key={`v${v.foaie}`} className="cote-vecine" data-foaie={v.foaie}>
            {v.desene.map((d) => <CotaSvg key={d.cota.id} d={d} cls="" sx={(x) => sx(x + v.dx)} sy={sy} scara={vedere.scara} prag={setari.comportament.pragCifre} />)}
          </g>
        ))}
        {desene.map((d) => <CotaSvg key={d.cota.id} d={d} cls={d.cls} sx={sx} sy={sy} scara={vedere.scara} prag={setari.comportament.pragCifre} />)}
        {note.length > 0 && stil.inaltime * vedere.scara >= setari.comportament.pragCifre ? (
          <g className="note-operatii" data-testid="note-operatii">
            {note.map((n) => (
              <text key={n.instanta} className="nota-operatie" data-instanta={n.instanta} x={sx((n.cutie.minX + n.cutie.maxX) / 2)}
                y={sy(n.cutie.maxY + stil.inaltime * 0.6)} fontSize={stil.inaltime * vedere.scara} textAnchor="middle">
                {textNote(n.note, format)}
              </text>
            ))}
          </g>
        ) : null}
        {gauri.length > 0 && stil.inaltime * vedere.scara >= setari.comportament.pragCifre ? (
          <g className="gauri-numarate" data-testid="gauri-numarate">
            {gauri.map((g, k) => {
              // Săgeata pleacă din cerc la 45°, iese cu o înălțime de cifră, apoi textul, spre dreapta.
              const c = g.ales.centru, r = g.ales.raza, u = Math.SQRT1_2, h = stil.inaltime;
              const a = { x: c.x + r * u, y: c.y + r * u }, b = { x: c.x + (r + h) * u, y: c.y + (r + h) * u };
              return (
                <g key={k} className="gaura-numarata" data-numar={g.cercuri.length} data-diametru={g.diametru}>
                  <line x1={sx(a.x)} y1={sy(a.y)} x2={sx(b.x)} y2={sy(b.y)} />
                  <line x1={sx(b.x)} y1={sy(b.y)} x2={sx(b.x + h * 0.5)} y2={sy(b.y)} />
                  <text x={sx(b.x + h * 0.7)} y={sy(b.y - h * 0.35)} fontSize={h * vedere.scara}>{textGauri(g, format, setari.raza.prefixD)}</text>
                </g>
              );
            })}
          </g>
        ) : null}
        {elastic}
        {unealta && puse.capete.map((c, k) => <circle key={`p${k}`} className="cota-pus" cx={sx(c.p.x)} cy={sy(c.p.y)} r={3} />)}
        {masura && capatMasura ? (
          <g className="masura" data-testid="masura-linie">
            <line x1={sx(masura.a.p.x)} y1={sy(masura.a.p.y)} x2={sx(capatMasura.x)} y2={sy(capatMasura.y)} />
            <circle cx={sx(masura.a.p.x)} cy={sy(masura.a.p.y)} r={3} />
            {masura.b ? <circle cx={sx(masura.b.p.x)} cy={sy(masura.b.p.y)} r={3} /> : null}
            {intreM && masura.la && aDoua ? [masura.la, aDoua].map((l, k) => (
              <line key={k} className="masura-latura" data-testid="masura-latura" x1={sx(l.capete[0].p.x)} y1={sy(l.capete[0].p.y)} x2={sx(l.capete[1].p.x)} y2={sy(l.capete[1].p.y)} />
            )) : null}
          </g>
        ) : null}
        {intreForme ? (
          <g className="masura" data-testid="masura-forme-linie">
            <line x1={sx(intreForme.a.x)} y1={sy(intreForme.a.y)} x2={sx(intreForme.b.x)} y2={sy(intreForme.b.y)} />
            <circle cx={sx(intreForme.a.x)} cy={sy(intreForme.a.y)} r={3} />
            <circle cx={sx(intreForme.b.x)} cy={sy(intreForme.b.y)} r={3} />
          </g>
        ) : null}
        {coltVazut ? (
          <g className="masura" data-testid="masura-colt-desen">
            <path className="masura-arc" d={arcColt(
              { x: sx(coltVazut.inainte.p.x), y: sy(coltVazut.inainte.p.y) }, { x: sx(coltVazut.varf.p.x), y: sy(coltVazut.varf.p.y) },
              { x: sx(coltVazut.dupa.p.x), y: sy(coltVazut.dupa.p.y) }, 18,
            )} />
          </g>
        ) : null}
        {marcaj}
        {unealta && fel === 'pozitie' && zeroPoz ? (
          <g className="cota-zero" data-testid="cote-zero">
            <circle cx={sx(zeroPoz.p.x)} cy={sy(zeroPoz.p.y)} r={6} />
            <path d={`M${sx(zeroPoz.p.x) - 9} ${sy(zeroPoz.p.y)} H${sx(zeroPoz.p.x) + 9} M${sx(zeroPoz.p.x)} ${sy(zeroPoz.p.y) - 9} V${sy(zeroPoz.p.y) + 9}`} />
          </g>
        ) : null}
      </svg>
      {textM && capatMasura && setari.masurare.cursor ? (
        <span ref={cipMasura} className="cip cip-masura" role="status" data-testid="masura" style={{ left: sx(capatMasura.x) + 12, top: sy(capatMasura.y) + 12 }}>
          {textM}
          {textLaturi ? <span className="masura-laturi" data-testid="masura-laturi">{textLaturi}</span> : null}
          {masura?.b && (masura.a.foaie !== undefined || masura.b.foaie !== undefined) ? (
            <span className="masura-nota" data-testid="masura-alta-foaie">{t('editare.cote.masura.alta-foaie')}</span>
          ) : masura?.b ? (
            <button type="button" data-testid="masura-pastreaza" onClick={() => {
              const m = masura;
              setMasura(null);
              if (m?.b && Math.hypot(m.b.p.x - m.a.p.x, m.b.p.y - m.a.p.y) > 1e-9) {
                const noua: Cota = { id: idCota(cote), fel: 'aliniata', puncte: [ancoraDin(m.a), ancoraDin(m.b)], linie: { d: distanta } };
                const r = onScrie([...cote, noua]);
                setMotiv(r.ok ? null : t(r.motiv));
                if (r.ok && setari.comportament.alege) setAleasa(noua.id);
              }
            }}>{t('editare.cote.pastreaza')}</button>
          ) : null}
          {masura?.b && masura.la && masura.lb && intreM?.fel === 'unghi' ? (
            <button type="button" data-testid="masura-pastreaza-unghi" onClick={() => {
              const m = masura, r = intreM;
              setMasura(null);
              if (m.la && m.lb) {
                const linie = { d: Math.round(r.linie.d * 1000) / 1000, s1: r.linie.s1, s2: r.linie.s2 };
                const noua: Cota = { id: idCota(cote), fel: 'unghi', puncte: [...m.la.capete, ...m.lb.capete].map(ancoraDin), linie };
                const rez = onScrie([...cote, noua]);
                setMotiv(rez.ok ? null : t(rez.motiv));
                if (rez.ok && setari.comportament.alege) setAleasa(noua.id);
              }
            }}>{t('editare.cote.pastreaza-unghiul')}</button>
          ) : null}
        </span>
      ) : null}
      {textM && locJos && setari.masurare.bara ? createPortal(
        <span className="cip cip-masura-jos" role="status" data-testid="masura-jos">{textLaturi ? `${textM} · ${textLaturi}` : textM}</span>, locJos) : null}
      {textColt && coltVazut && setari.masurare.cursor ? (
        <span ref={cipColt} className="cip cip-masura cip-masura-colt" role="status" data-testid="masura-colt" style={{ left: sx(coltVazut.varf.p.x) + 12, top: sy(coltVazut.varf.p.y) + 12 }}>{textColt}</span>
      ) : null}
      {intreForme ? (
        <span className="cip cip-masura" role="status" data-testid="masura-forme" data-valoare={intreForme.d}
          style={{ left: sx((intreForme.a.x + intreForme.b.x) / 2) + 12, top: sy((intreForme.a.y + intreForme.b.y) / 2) + 12 }}>
          {t('editare.cote.masura.intre-forme', { d: scrieCifra(intreForme.d, { ...format, cuUnitate: true }) })}
          {intreForme.freza && intreForme.d < intreForme.freza.diametru - 1e-9 ? (
            <span className="masura-nota cip-rosu" data-testid="masura-forme-freza">
              {t('editare.cote.masura.sub-freza', { n: String(intreForme.freza.numar), d: scrieCifra(intreForme.freza.diametru, format) })}
            </span>
          ) : null}
        </span>
      ) : null}
      {formaM && unealta && fel === 'masoara' ? (
        <span className="cip cip-masura" role="status" data-testid="masura-forma" style={{ left: sx(formaM.p.x) + 12, top: sy(formaM.p.y) + 12 }}>
          {textForma(formaM, format)}
          <button type="button" data-testid="masura-forma-copiaza" onClick={() => {
            void navigator.clipboard.writeText(textForma(formaM, format)).then(() => undefined, () => undefined);
          }}>{t('editare.cote.masura.copiaza')}</button>
        </span>
      ) : null}
      {textColt && locJos && setari.masurare.bara ? createPortal(<span className="cip cip-masura-jos" role="status" data-testid="masura-colt-jos">{textColt}</span>, locJos) : null}
      {campVazut ? (
        <span className="cota-camp" data-testid="cota-camp" style={{ left: sx(campVazut.p.x), top: sy(campVazut.p.y) }}>
          <input type="text" inputMode="decimal" autoFocus aria-label={t('editare.cote.conduce.eticheta')} data-testid="cota-camp-valoare"
            aria-invalid={camp?.motiv ? true : undefined} value={camp?.text ?? ''}
            onChange={(e) => { const text = e.currentTarget.value; setCamp((c) => (c ? { ...c, text, motiv: null } : c)); }}
            onFocus={(e) => { e.currentTarget.select(); }}
            onBlur={() => { setCamp(null); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); aplicaCamp(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setCamp(null); }
            }} />
          {camp?.motiv ? <span className="cip cip-rosu" role="alert" data-testid="cota-camp-motiv">{camp.motiv}</span> : null}
        </span>
      ) : null}
      {sfat ? (
        <span className="cip noduri-sfat" role="status" data-testid="cote-sfat" style={{ left: zona.x + 8, top: zona.y + zona.h - 44 }}>{sfat}</span>
      ) : null}
      {unealta && loc ? createPortal(
        <span className="cote-feluri" role="group" aria-label={t('editare.cote.bara')} data-testid="cote-bara">
          {FELURI_UNEALTA.map((f) => {
            const titlu = t(`editare.cote.fel.${f}`);
            return (
              <button key={f} type="button" className="aliniaza" aria-pressed={fel === f} title={titlu} aria-label={titlu} data-testid={`cote-fel-${f}`}
                onClick={() => { alegeFel(f); }}>
                <IconaFel f={f} />
              </button>
            );
          })}
          {onSetari ? (
            <button type="button" className="aliniaza cote-setari" title={t('editare.cote.setari')} aria-label={t('editare.cote.setari')} data-testid="cote-setari"
              onClick={onSetari}>
              <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path className="contur" d="M8 5.5 A2.5 2.5 0 1 0 8 10.5 A2.5 2.5 0 1 0 8 5.5 Z M7 1.5 H9 L9.4 3.4 L11 4.3 L12.8 3.6 L13.8 5.3 L12.4 6.6 V9.4 L13.8 10.7 L12.8 12.4 L11 11.7 L9.4 12.6 L9 14.5 H7 L6.6 12.6 L5 11.7 L3.2 12.4 L2.2 10.7 L3.6 9.4 V6.6 L2.2 5.3 L3.2 3.6 L5 4.3 L6.6 3.4 Z" />
              </svg>
            </button>
          ) : null}
        </span>,
        loc,
      ) : null}
    </div>
  );
}

/** Semnul punctului lipit (ADR 0330 §5): pătrat vârf, triunghi mijloc, cerc centru, romb cadran; restul, o cruce. */
function Marcaj({ fel, x, y }: { readonly fel: FelPunct; readonly x: number; readonly y: number }): ReactElement {
  const r = 5;
  const forma = fel === 'varf' ? <rect x={x - r} y={y - r} width={2 * r} height={2 * r} />
    : fel === 'mijloc' ? <polygon points={`${x},${y - r} ${x + r},${y + r * 0.8} ${x - r},${y + r * 0.8}`} />
      : fel === 'centru' ? <circle cx={x} cy={y} r={r} />
        : fel === 'cadran' ? <polygon points={`${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`} />
          : fel === 'cutie' || fel === 'foaie' ? <rect x={x - r} y={y - r} width={2 * r} height={2 * r} strokeDasharray="2 2" />
            : <path d={`M${x - r} ${y - r} L${x + r} ${y + r} M${x - r} ${y + r} L${x + r} ${y - r}`} />;
  return <g className="cota-lipire" data-testid="cote-lipire" data-fel={fel}>{forma}</g>;
}

/**
 * Arcul mic din colțul măsurat, pe ecran (px): de pe o latură pe cealaltă, pe drumul scurt, la raza `r` de vârf (cel mult
 * jumătatea laturii mai scurte). Gol: o latură de lungime zero.
 */
function arcColt(inainte: Punct, varf: Punct, dupa: Punct, r: number): string {
  const u1 = { x: inainte.x - varf.x, y: inainte.y - varf.y }, u2 = { x: dupa.x - varf.x, y: dupa.y - varf.y };
  const l1 = Math.hypot(u1.x, u1.y), l2 = Math.hypot(u2.x, u2.y);
  if (!(l1 > 1e-9) || !(l2 > 1e-9)) return '';
  const raza = Math.min(r, l1 / 2, l2 / 2);
  const p1 = { x: varf.x + (u1.x / l1) * raza, y: varf.y + (u1.y / l1) * raza }, p2 = { x: varf.x + (u2.x / l2) * raza, y: varf.y + (u2.y / l2) * raza };
  // Pe ecran, Y crește în jos: produsul vectorial pozitiv e sensul acelor de ceas, adică sweep-flag 1.
  const orar = u1.x * u2.y - u1.y * u2.x > 0 ? 1 : 0;
  return `M${p1.x} ${p1.y} A${raza} ${raza} 0 0 ${orar} ${p2.x} ${p2.y}`;
}

/** Pictogramele felurilor din bara uneltei. */
function IconaFel({ f }: { readonly f: FelUnealta }): ReactElement {
  const d: Record<FelUnealta, string> = {
    automata: 'M2 12 L14 4 M2 12 L2 9 M14 4 L14 7 M5 13.5 L15 6.5',
    orizontala: 'M2 4 V12 M14 4 V12 M2 8 H14 M2 8 L4.5 6.5 M2 8 L4.5 9.5 M14 8 L11.5 6.5 M14 8 L11.5 9.5',
    verticala: 'M4 2 H12 M4 14 H12 M8 2 V14 M8 2 L6.5 4.5 M8 2 L9.5 4.5 M8 14 L6.5 11.5 M8 14 L9.5 11.5',
    aliniata: 'M3 13 L13 3 M3 13 L3.4 10 M3 13 L6 12.6 M13 3 L10 3.4 M13 3 L12.6 6',
    lant: 'M1.5 4 V12 M8 4 V12 M14.5 4 V12 M1.5 8 H14.5 M1.5 8 L3.5 7 M1.5 8 L3.5 9 M8 8 L6 7 M8 8 L6 9 M8 8 L10 7 M8 8 L10 9 M14.5 8 L12.5 7 M14.5 8 L12.5 9',
    baza: 'M2 14 V3 M8 14 V8 M14 14 V3 M2 10 H8 M2 5 H14 M2 10 L4 9 M2 10 L4 11 M8 10 L6 9 M8 10 L6 11 M2 5 L4 4 M2 5 L4 6 M14 5 L12 4 M14 5 L12 6',
    raza: 'M14 8 A6 6 0 1 1 2 8 A6 6 0 1 1 14 8 M8 8 L12.2 3.8 M12.2 3.8 L9.8 4.4 M12.2 3.8 L11.6 6.2',
    diametru: 'M14 8 A6 6 0 1 1 2 8 A6 6 0 1 1 14 8 M3.8 12.2 L12.2 3.8 M12.2 3.8 L9.8 4.4 M12.2 3.8 L11.6 6.2 M3.8 12.2 L6.2 11.6 M3.8 12.2 L4.4 9.8',
    unghi: 'M2 13 H14 M2 13 L11 3 M10 13 A8 8 0 0 0 7.4 7.1',
    pozitie: 'M2 14 H14 M2 14 V2 M5 14 V6 M10 14 V9 M4 5 H6 M9 8 H11',
    masoara: 'M1.5 10.5 L10.5 1.5 L14.5 5.5 L5.5 14.5 Z M4 8 L5.5 9.5 M6 6 L8 8 M8 4 L9.5 5.5',
  };
  return (
    <svg className="icona-aliniere" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path className="contur" d={d[f]} />
    </svg>
  );
}
