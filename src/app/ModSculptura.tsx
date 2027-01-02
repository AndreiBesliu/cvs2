/**
 * Sculptura pe relief (ADR 0381 §4–§5, felia 22.A↑c): un mod al pânzei, pornit din secțiunea Relieful a panoului (evenimentul
 * ferestrei `cncvs2-sculptura`, ascultat de editare), cu banda lui sus (ca bagheta). Pensula se trage pe relief cu butonul stâng:
 * fiecare segment nou schimbă doar celulele din jurul lui, cu aceeași funcție pură ca workerul (`src/relief/sculptura.ts`), iar
 * peticul compusului, umbrit ca desenul de pe planșă, se pune peste relief într-o pânză a modului, la fiecare cadru. La ridicarea
 * mausului, tușa merge în workerul reliefului (doar dalele citite), dalele noi se păstrează, iar forma nouă trece prin
 * `document.forma`: un pas de anulare pe tușă. Tușele trase repede merg la rând; un relief schimbat altfel între timp (o anulare)
 * oprește coada și reîncarcă modul. Toate ieșirile trec prin aceeași funcție (`iesire`, felia 22.A↑-5), după lista lor din
 * `sculpturaIesiri.ts`: fiecare fie pune ce e nepus (tragerea în curs și tușele trimise), fie îl spune, numărat; niciodată tăcere.
 * Gata și Escape așteaptă tușele de la rând (felia 22.A↑-2), cu „Renunță la tușele de la rând”; Escape în timpul tragerii o
 * renunță (spus pe bandă); vederea 3D, bagheta și alt relief îl fac să plece (`pleaca`: ascuns, își pune tușele, apoi iese), iar
 * fereastra Mașina sau alt mod al pânzei îl opresc (`inert`: tușele se pun la întoarcere; felia 22.A↑-3). Ce nu se mai poate pune
 * (altă foaie, relieful scos, renunțarea, demontarea) și oprirea unui șir după ieșire se spun în bara de jos (`onMesaj`). Tușele
 * nepuse sunt muncă nesalvată (`usaSculptura.nepuse`), iar cât ușa refuză pentru un dialog (`usaSculptura.dialog`), tușele își
 * așteaptă pasul de anulare. Spațiul și rotița rămân ale pânzei; `[` și `]` schimbă raza. Vine la cerere, la prima folosire.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import type { Vedere } from '../canvas/protocol.ts';
import type { Matrice } from '../geom/matrice.ts';
import '../i18n/editare.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import { STRATURI_RELIEF_MAXIM, type FormaRelief, type ModRelief } from '../model/document.ts';
import { INALTIME_MAXIMA, motivTusa, punctTusa, RAZA_MAXIMA_CELULE, tusaNoua, type Cadere, type Cutie, type FelPensula, type Pensula, type TintaStergere, type Tusa, type TusaDate } from '../relief/sculptura.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { citesteNumar, textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import { aplicaTusa, cereSub, citesteStraturi, compusTusa, formaDupaTusa, subDala, type StratLucru } from './reliefSculptura.ts';
import { marimeImagine, petic } from './sculpturaDesen.ts';
import { IESIRI_SCULPTURA, type IesireSculptura, type PlecareSculptura } from './sculpturaIesiri.ts';
import { usaSculptura } from './usaSculptura.ts';
import './sculptura.css';

/** Mesajele modulului (ale editării), ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/** Ce cere panoul: relieful (instanța și nodul). */
export type CerereSculptura = { readonly instanta: string; readonly nod: string };

/** Relieful de pe foaia activă: forma și matricea elementului (din grilă pe foaie). */
export type ReliefSculptat = { readonly forma: FormaRelief; readonly matrice: Matrice };

type Props = {
  readonly cerere: CerereSculptura;
  /** Relieful, cât e pe foaia activă (null: modul se închide). */
  readonly relief: ReliefSculptat | null;
  readonly vedere: Vedere;
  readonly zona: RefObject<HTMLElement | null>;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  readonly onAplica: (f: FormaRelief) => RezultatActiune;
  readonly onIesi: () => void;
  /** Modul pleacă, pe ieșirea dată (vederea 3D, bagheta, alt relief: ascuns, își pune tușele, apoi iese; altă foaie: le spune). */
  readonly pleaca: PlecareSculptura | null;
  /** Proiectarea e acoperită (fereastra Mașina, alt mod al pânzei): ascuns și fără gesturi; tușele se pun la întoarcere. */
  readonly inert: boolean;
  /** Un mesaj pentru bara de jos (tușe nepuse, oprirea unui șir după ieșire). */
  readonly onMesaj: (text: string) => void;
  /** Relieful e pe un strat de pe ecran blocat sau ascuns (Clasicul, 28.2↑-14): motivul refuzului, sau null. */
  readonly blocat: CheieSimpla | null;
};

/** Câmpurile benzii, ținute cât stă modulul încărcat (ca la panouri). */
type Campuri = { readonly fel: FelPensula; readonly raza: string; readonly taria: string; readonly inaltime: string; readonly cadere: Cadere; readonly spre: TintaStergere };
let tinute: Campuri | null = null;
const campuriImplicite = (ro: boolean): Campuri => ({ fel: 'adauga', raza: '5', taria: '50', inaltime: ro ? '0,5' : '0.5', cadere: 'neteda', spre: 'dedesubt' });
/** Stratul ales pe fiecare relief (`instanta/nod`): id-ul lui sau „nou”. */
const tinteTinute = new Map<string, string>();
const NOU = 'nou';

type Stare =
  | { readonly fel: 'incarca' | 'gata' | 'lucru' | 'ok' | 'nimic' }
  /** O oprire a șirului: încă `alte` tușe de la rând n-au fost puse (felia 22.A↑-4). */
  | { readonly fel: 'lipsa' | 'plin'; readonly alte?: number }
  /** Relieful s-a schimbat altfel decât prin tușe (o anulare, aceeași piesă pe altă instanță): `n` tușe nepuse (cel puțin una). */
  | { readonly fel: 'schimbat'; readonly n: number }
  /** Un șir de tușe cu unele puse și altele fără nicio schimbare. */
  | { readonly fel: 'sir'; readonly puse: number; readonly nimic: number }
  | { readonly fel: 'ascuns'; readonly nume: string }
  | { readonly fel: 'refuz' | 'eroare'; readonly motiv: string; readonly alte?: number }
  | { readonly fel: 'camp'; readonly camp: string }
  | { readonly fel: 'raza'; readonly min: string; readonly max: string };

/** Semnul a ce citește modul dintr-un relief: grila, straturile (id, mod, ochi, hartă) și felia. */
const semn = (f: FormaRelief): string => JSON.stringify([f.nx, f.ny, f.celula, f.straturi.map((s) => [s.id, s.mod, s.vizibil, s.dale]), f.felie ?? null]);
const scara = (m: Matrice): number => Math.sqrt(m.a * m.a + m.b * m.b);
/** Punctul de pe foaie dus în grila reliefului (inversa matricei elementului, o asemănare). */
function inGrila(m: Matrice, x: number, y: number): { readonly x: number; readonly y: number } | null {
  const det = m.a * m.d - m.b * m.c;
  if (!(Math.abs(det) > 1e-300)) return null;
  const dx = x - m.e, dy = y - m.f;
  return { x: punctTusa((m.d * dx - m.c * dy) / det), y: punctTusa((-m.b * dx + m.a * dy) / det) };
}

const FELURI: readonly FelPensula[] = ['adauga', 'scoate', 'netezeste', 'sterge', 'intinde'];

/** Textul unei stări a modului (al benzii, și al mesajului din bara de jos după ieșire); „gata”: nimic. */
function textStare(stare: Stare): string {
  const alte = 'alte' in stare && stare.alte ? ` ${t('editare.sculptura.oprite', { n: stare.alte })}` : '';
  return (stare.fel === 'refuz' || stare.fel === 'eroare' ? t(`editare.sculptura.${stare.fel}`, { motiv: stare.motiv })
    : stare.fel === 'camp' ? t('editare.sculptura.camp', { camp: stare.camp })
      : stare.fel === 'raza' ? t('editare.sculptura.raza-margini', { min: stare.min, max: stare.max })
        : stare.fel === 'ascuns' ? t('editare.sculptura.ascuns', { nume: stare.nume })
          : stare.fel === 'plin' ? t('editare.sculptura.plin', { n: STRATURI_RELIEF_MAXIM })
            : stare.fel === 'schimbat' ? t('editare.sculptura.schimbate', { n: stare.n })
              : stare.fel === 'sir' ? t('editare.sculptura.sir', { n: stare.puse, nimic: stare.nimic })
                : stare.fel === 'gata' ? '' : t(`editare.sculptura.${stare.fel}` as CheieSimpla)) + alte;
}

/** Oprirea `s` cu încă o tușă nepusă (o tragere pierdută cât șirul era oprit). */
function cuIncaUna(s: Stare): Stare {
  if (s.fel === 'schimbat') return { fel: 'schimbat', n: s.n + 1 };
  if (s.fel === 'refuz' || s.fel === 'eroare' || s.fel === 'lipsa' || s.fel === 'plin') return { ...s, alte: (s.alte ?? 0) + 1 };
  return s;
}

/**
 * Tastele nu sunt ale modului (felia 22.A↑-5): cât ușa acțiunilor refuză pentru un dialog (același criteriu, `usaSculptura.dialog`,
 * și cât bucata dialogului încă se încarcă) sau cât focusul stă într-un dialog ori un meniu deschis (meniul contului), ca la F6.
 */
const tasteleAltcuiva = (): boolean => usaSculptura.dialog || document.activeElement?.closest('dialog, [role="dialog"], [role="menu"]') != null;

/** Textul tușelor nepuse, pe ieșirile care le spun (ieșirile cu `intreaba` ajung aici doar la demontare, odată cu pagina). */
const TEXT_NEPUSE: Readonly<Partial<Record<IesireSculptura, 'plecat' | 'renuntat'>>> = { renunta: 'renuntat', foaie: 'plecat', sterge: 'plecat' };

export function ModSculptura({ cerere, relief, vedere: v, zona, marime, onAplica, onIesi, pleaca, inert, onMesaj, blocat }: Props): ReactElement | null {
  const limba = useLimba();
  const cheieRelief = `${cerere.instanta}/${cerere.nod}`;
  const [campuri, setCampuri] = useState<Campuri>(() => tinute ?? campuriImplicite(limba === 'ro'));
  const scrie = (c: Partial<Campuri>): void => { setCampuri((x) => { const n = { ...x, ...c }; tinute = n; return n; }); };
  const f = relief?.forma ?? null;
  const implicit = f && f.straturi.length > 0 ? f.straturi[f.straturi.length - 1]!.id : NOU;
  const [alegere, setAlegere] = useState<string>(() => tinteTinute.get(cheieRelief) ?? implicit);
  // Stratul ales: „nou” (null) sau un strat al reliefului; dacă acela a plecat (o anulare a stratului nou, o ștergere), „nou”:
  // o tușă nu atinge niciodată un strat pe care omul nu l-a ales.
  const idTinta: string | null = alegere !== NOU && f?.straturi.some((s) => s.id === alegere) ? alegere : null;
  // Alegerea și în ref: tușa care începe imediat după o alta (înaintea randării) citește alegerea de acum, nu pe cea randată.
  const alegereRef = useRef(alegere);
  const alege = (id: string): void => { tinteTinute.set(cheieRelief, id); alegereRef.current = id; setAlegere(id); };
  const [iese, setIese] = useState(false);
  /** Ținta după alegerea de acum, pe forma dată: „nou” (null) sau stratul ales, dacă e încă în relief. */
  const tintaDorita = (fv: FormaRelief): string | null => {
    const a = alegereRef.current;
    return a !== NOU && fv.straturi.some((s) => s.id === a) ? a : null;
  };
  /** Ieșirea, o singură dată, și doar cât modul e montat (ieșirea amânată a unui mod demontat nu închide altul). */
  const termina = (): void => {
    const l = L.current;
    if (l.iesit) return;
    l.iesit = true;
    if (montat.current) acum.current.onIesi();
  };
  /**
   * Ce e nepus în mod (felia 22.A↑-5): tragerea în curs (dacă a atins relieful și nu s-a spus deja, la o reîncărcare) și tușele
   * trimise încă nepuse (la rând, în worker sau așteptând ușa). Un singur loc: ieșirile, `nesalvat()` și mesajele citesc de aici.
   */
  const nepuse = (): number => {
    const l = L.current;
    return (l.trage && !l.tusaPierduta && l.puncte.length > 0 ? 1 : 0) + l.deLaRand;
  };
  /** Șirul tușelor trimise se oprește (o generație nouă): cele încă nepuse sunt de acum ale celui care l-a oprit (spuse de el). */
  const opresteSirul = (): void => {
    const l = L.current;
    l.gen++;
    l.deLaRand = 0;
  };
  /**
   * Ieșirea (sau oprirea) modului, singura cale (felia 22.A↑-5), după politica ei din `IESIRI_SCULPTURA`:
   * - `spune` (și `intreaba`, la demontare): nimic nu se mai poate pune; bara de jos spune câte tușe n-au fost puse, apoi iese;
   * - `renunta` (Escape) în timpul tragerii: tragerea nu se pune, iar banda o spune; modul rămâne deschis;
   * - `pune` (și Escape fără tragere): tragerea se încheie ca tușă; cu tușe la rând, ieșirea așteaptă să se pună (un Ctrl+Z de după
   *   n-ar mai putea fi acoperit de ele);
   * - `asteapta`: tragerea se încheie ca tușă, iar modul, oprit, nu iese (tușele se pun la întoarcere).
   */
  const iesire = (cum: IesireSculptura): void => {
    const l = L.current;
    if (l.iesit) return;
    const politica = IESIRI_SCULPTURA[cum];
    if (politica === 'renunta' && l.trage) { renuntaLaTragere(); return; }
    if (politica === 'spune' || politica === 'intreaba') {
      const n = nepuse();
      l.trage = false;
      l.tusa = null;
      opresteSirul();
      if (n > 0) acum.current.onMesaj(t(`editare.sculptura.nepuse.${TEXT_NEPUSE[cum] ?? 'inchis'}`, { n }));
      termina();
      return;
    }
    incheieTragerea();
    if (politica === 'asteapta') return;
    if (l.inZbor > 0) { l.iese = true; setIese(true); return; }
    termina();
  };
  const [stare, setStare] = useState<Stare>({ fel: 'incarca' });
  /** Tragerile renunțate cu Escape (felia 22.A↑-5), spuse pe bandă până la tragerea următoare. */
  const [renuntate, setRenuntate] = useState(0);
  const montat = useRef(false);
  const radacina = useRef<HTMLDivElement>(null);
  const desen = useRef<HTMLCanvasElement>(null);
  const [loc, setLoc] = useState<{ readonly top: number; readonly left: number; readonly maxWidth: number } | null>(null);

  // Ce ține modul între cadre și între tușe (nu e stare React: se schimbă la fiecare mișcare a mausului).
  const L = useRef({
    gen: 0, semn: '', straturi: null as Map<string, StratLucru> | null, tinta: null as string | null,
    /** Valorile tușelor încă neaplicate, pe dale: baza tușei următoare. */
    local: new Map<number, Float32Array>(),
    tusa: null as Tusa | null, date: null as Omit<TusaDate, 'puncte'> | null, puncte: [] as number[], ultim: null as { readonly x: number; readonly y: number } | null,
    /** Mausul apăsat pe pânză: tragerea în curs (și după o reîncărcare, când `tusa` e null, iar tragerea e pierdută). */
    trage: false,
    /** Celulele schimbate de tragerea în curs (cu ele se șterge peticul ei, la Escape). */
    cutie: null as Cutie | null,
    /** Tușa trasă cât relieful s-a reîncărcat (o anulare, aceeași piesă pe altă instanță): nu se pune, dar se spune. */
    tusaPierduta: false,
    pas: 0, coada: Promise.resolve(), inZbor: 0, formaUltima: null as FormaRelief | null,
    /** Tușele trimise în generația de acum, încă nepuse (felia 22.A↑-5): la o oprire a șirului trec la cel care l-a oprit. */
    deLaRand: 0,
    imagine: null as HTMLCanvasElement | null, areDesen: false, cursor: null as { readonly x: number; readonly y: number } | null,
    deAdaugat: [] as Array<{ readonly x: number; readonly y: number }>, cadru: 0,
    /** Alegerea stratului la începutul tușei în lucru (ca sosirea ei să n-o suprascrie pe una făcută între timp). */
    alegereTusa: NOU,
    /** Ieșirea cerută cât erau tușe la rând: se iese când se termină. */
    iese: false,
    /** Modul a ieșit (o dată): nimic nu se mai pune și nimic nu mai iese. */
    iesit: false,
    /** Șirul de tușe de acum (de la prima trimisă până se golește coada): câte s-au pus, câte n-au schimbat nimic, oprirea. */
    puse: 0, nimicuri: 0, problema: null as Stare | null,
    /** Tușele care așteaptă să nu mai fie modul oprit (`inert`) sau un dialog deschis, înaintea pasului de anulare. */
    laActiv: [] as Array<() => void>,
  });
  const acum = useRef({ v, relief, campuri, idTinta, onAplica, onIesi, onMesaj, iesire, pleaca, inert, blocat });
  acum.current = { v, relief, campuri, idTinta, onAplica, onIesi, onMesaj, iesire, pleaca, inert, blocat };

  useLayoutEffect(() => {
    const masoara = (): void => {
      const z = zona.current?.getBoundingClientRect();
      const c = radacina.current?.parentElement?.getBoundingClientRect();
      const n = z && c && z.width > 100 && z.height > 100
        ? { top: Math.round(z.top - c.top) + 8, left: Math.round(z.left - c.left + z.width / 2), maxWidth: Math.round(z.width) - 16 } : null;
      setLoc((x) => (x && n && x.top === n.top && x.left === n.left && x.maxWidth === n.maxWidth ? x : n));
    };
    masoara();
    const ro = new ResizeObserver(masoara);
    if (zona.current) ro.observe(zona.current);
    return () => { ro.disconnect(); };
  }, [marime.latime, marime.inaltime, zona]);

  // Relieful a plecat de pe foaia activă (altă foaie) sau din desen (Delete, o anulare): ce e nepus nu mai are unde să se pună.
  useEffect(() => { if (!relief) iesire(pleaca === 'foaie' ? 'foaie' : 'sterge'); }, [relief === null]);
  // Pleacă (vederea 3D, bagheta, alt relief): ieșirea, cu ce e nepus pus întâi; cerut din nou (același relief), rămâne.
  useEffect(() => {
    const l = L.current;
    if (l.iesit) return;
    if (pleaca) iesire(pleaca);
    else if (l.iese) { l.iese = false; setIese(false); }
  }, [pleaca]);
  // Oprit cât Proiectarea e acoperită (o ieșire care așteaptă): tragerea se încheie ca tușă, iar tușele își așteaptă pasul de anulare
  // până la întoarcere.
  useEffect(() => {
    if (inert) { L.current.cursor = null; iesire('masina'); return; }
    const w = L.current.laActiv;
    L.current.laActiv = [];
    for (const r of w) r();
  }, [inert]);
  // Montat, cu tușele lui nepuse socotite de `nesalvat()` (felia 22.A↑-5); la demontare (sau la cea simulată de StrictMode), coada se
  // oprește și semnul se uită, ca montarea de după să citească relieful din nou (felia 22.A↑-3); ce e încă nepus se spune în bara de
  // jos (o demontare vine doar cu pagina, după întrebarea ei).
  useLayoutEffect(() => {
    montat.current = true;
    const deSalvat = (): number => (L.current.iesit ? 0 : nepuse());
    usaSculptura.nepuse.add(deSalvat);
    return () => {
      usaSculptura.nepuse.delete(deSalvat);
      montat.current = false;
      const l = L.current;
      if (!l.iesit && nepuse() > 0) iesire('reincarcare');
      opresteSirul();
      l.semn = '';
      const w = l.laActiv;
      l.laActiv = [];
      for (const r of w) r();
    };
  }, []);

  /** Pânza modului, cu peticele tușelor peste relief (în sistemul lui) și cercul pensulei. */
  const deseneaza = (): void => {
    const p = desen.current, r = radacina.current, l = L.current, rel = acum.current.relief;
    if (!p || !r) return;
    const dpr = window.devicePixelRatio || 1, box = r.getBoundingClientRect();
    const w = Math.max(1, Math.round(box.width * dpr)), h = Math.max(1, Math.round(box.height * dpr));
    if (p.width !== w || p.height !== h) { p.width = w; p.height = h; }
    const x = p.getContext('2d');
    if (!x) return;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, w, h);
    const vd = acum.current.v;
    if (rel && l.imagine && l.areDesen) {
      const m = rel.matrice, fr = rel.forma, im = l.imagine;
      x.setTransform(vd.scara * dpr, 0, 0, -vd.scara * dpr, vd.tx * dpr, vd.ty * dpr);
      x.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      x.translate(0, fr.ny * fr.celula);
      x.scale((fr.nx * fr.celula) / im.width, -(fr.ny * fr.celula) / im.height);
      x.imageSmoothingEnabled = true;
      x.imageSmoothingQuality = 'medium';
      x.drawImage(im, 0, 0);
    }
    const raza = citesteNumar(acum.current.campuri.raza);
    if (l.cursor && raza !== null && raza > 0) {
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.beginPath();
      x.arc(l.cursor.x, l.cursor.y, raza * vd.scara, 0, 2 * Math.PI);
      x.lineWidth = 1.5;
      x.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      x.stroke();
      x.beginPath();
      x.arc(l.cursor.x, l.cursor.y, Math.max(0, raza * vd.scara - 1.5), 0, 2 * Math.PI);
      x.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      x.lineWidth = 1;
      x.stroke();
    }
  };
  const programeaza = (): void => {
    const l = L.current;
    if (l.cadru) return;
    l.cadru = requestAnimationFrame(() => { l.cadru = 0; cadru(); });
  };
  /** Punctele adunate de la cadrul trecut intră în tușă; peticul celulelor schimbate se pune în imaginea modului. */
  const cadru = (): void => {
    const l = L.current, rel = acum.current.relief;
    if (l.tusa && rel && l.straturi && l.imagine) {
      let i0 = Infinity, j0 = Infinity, i1 = -Infinity, j1 = -Infinity;
      for (const q of l.deAdaugat) {
        const b = l.tusa.adauga(q.x, q.y);
        if (!b) continue;
        i0 = Math.min(i0, b.i0); j0 = Math.min(j0, b.j0); i1 = Math.max(i1, b.i1); j1 = Math.max(j1, b.j1);
      }
      l.deAdaugat = [];
      if (i0 <= i1) {
        const c = l.cutie;
        l.cutie = c ? { i0: Math.min(c.i0, i0), j0: Math.min(c.j0, j0), i1: Math.max(c.i1, i1), j1: Math.max(c.j1, j1) } : { i0, j0, i1, j1 };
        const tusa = l.tusa, p = petic(compusTusa(rel.forma, l.straturi, l.tinta, tusa.valoare), { i0, j0, i1, j1 });
        l.imagine.getContext('2d')?.putImageData(new ImageData(p.rgba, p.latime, p.inaltime), p.x, p.y);
        l.areDesen = true;
      }
    }
    deseneaza();
  };

  /** Tragerea în curs se încheie ca tușă (mausul ridicat, sau o ieșire care o pune): la rând, în worker, apoi pasul de anulare. */
  const incheieTragerea = (): void => {
    const l = L.current;
    if (!l.trage) return;
    l.trage = false;
    if (l.cadru) { cancelAnimationFrame(l.cadru); l.cadru = 0; }
    cadru();
    aplica();
  };
  /**
   * Tragerea în curs nu se pune (Escape, felia 22.A↑-5): peticul ei se șterge (celulele ei, din valorile de dinaintea tușei), iar
   * banda o spune, dacă atinsese relieful și nu fusese spusă deja (o tragere pierdută la o reîncărcare).
   */
  const renuntaLaTragere = (): void => {
    const l = L.current, tusa = l.tusa, rel = acum.current.relief, spusa = l.tusaPierduta || l.puncte.length === 0;
    l.trage = false; l.tusa = null; l.tusaPierduta = false; l.puncte = []; l.deAdaugat = [];
    if (l.cadru) { cancelAnimationFrame(l.cadru); l.cadru = 0; }
    if (tusa && rel && l.straturi && l.imagine && l.cutie) {
      const p = petic(compusTusa(rel.forma, l.straturi, l.tinta, tusa.vechi), l.cutie);
      l.imagine.getContext('2d')?.putImageData(new ImageData(p.rgba, p.latime, p.inaltime), p.x, p.y);
    }
    l.cutie = null;
    if (!spusa) setRenuntate((n) => n + 1);
    deseneaza();
  };

  /** Totul de la capăt: coada oprită, peticele șterse, straturile citite din nou; apoi starea `dupa` (implicit „gata”). */
  const reincarca = (f0: FormaRelief, tinta: string | null, dupa0: Stare = { fel: 'gata' }): void => {
    const l = L.current;
    opresteSirul();
    const gen = l.gen;
    // O tușă trasă acum nu se mai poate pune (fusese socotită pe relieful de dinainte): se spune, la ridicarea mausului și pe bandă.
    let dupa = dupa0;
    if (l.tusa) { l.tusaPierduta = true; dupa = dupa.fel === 'gata' ? { fel: 'schimbat', n: 1 } : cuIncaUna(dupa); }
    l.straturi = null; l.local = new Map(); l.tusa = null; l.formaUltima = null; l.areDesen = false; l.semn = semn(f0); l.tinta = tinta;
    const mi = marimeImagine(f0.nx, f0.ny), im = document.createElement('canvas');
    im.width = mi.latime; im.height = mi.inaltime;
    l.imagine = im;
    setStare({ fel: 'incarca' });
    citesteStraturi(f0, tinta).then((m) => {
      if (gen !== L.current.gen) return;
      if (!m) { setStare({ fel: 'lipsa' }); return; }
      l.straturi = m;
      setStare(dupa);
    }, (e: unknown) => { if (gen === L.current.gen) setStare({ fel: 'eroare', motiv: String(e) }); });
    deseneaza();
  };

  // Relieful se citește la pornire și ori de câte ori s-a schimbat altfel decât prin tușele modului (o anulare, alt strat). O
  // schimbare din afară cât sunt tușe la rând le oprește (altfel una ar acoperi, de pildă, un Ctrl+Z): spus pe bandă. Tușa pusă
  // de mod își scrie semnul înaintea pasului de anulare, în același cadru, deci randarea de după îl găsește la zi. Efectul e
  // de așezare (felia 22.A↑-3): rulează odată cu randarea, deci nu poate veni după ce tușa următoare și-a scris semnul nou.
  useLayoutEffect(() => {
    const l = L.current;
    if (!f || l.iesit) return;
    if (semn(f) === l.semn) {
      l.formaUltima = null;
      if (idTinta !== l.tinta && l.inZbor === 0) schimbaTinta(f, idTinta);
      return;
    }
    const n = l.deLaRand, oprita: Stare = { fel: 'schimbat', n };
    if (n > 0) l.problema = oprita;
    reincarca(f, idTinta, n > 0 ? oprita : { fel: 'gata' });
  }, [f, idTinta]);
  /**
   * Alt strat ales, fără tușe în lucru: dacă e citit, doar ținta se schimbă; un strat ascuns rămâne neales (tușa pe el e
   * refuzată, deci nu se citește); altfel se citește.
   */
  function schimbaTinta(f0: FormaRelief, tinta: string | null): void {
    const l = L.current;
    if (tinta === null || l.straturi?.has(tinta)) { l.tinta = tinta; return; }
    if (f0.straturi.some((s) => s.id === tinta && !s.vizibil)) return;
    reincarca(f0, tinta);
  }
  useEffect(() => { deseneaza(); }, [v.tx, v.ty, v.scara, relief?.matrice]);

  /** Așteptarea până nu mai e oprit modul (efectul lui `inert`) sau dialogul se închide (privit din 150 în 150 ms). */
  const asteaptaLiber = (): Promise<void> => new Promise<void>((gata) => {
    const l = L.current;
    const fa = (): void => {
      clearTimeout(ceas);
      const i = l.laActiv.indexOf(fa);
      if (i >= 0) l.laActiv.splice(i, 1);
      gata();
    };
    const ceas = setTimeout(fa, 150);
    l.laActiv.push(fa);
  });

  /** Tușa terminată: la rând, în worker, apoi pasul de anulare. */
  const aplica = (): void => {
    const l = L.current, tusa = l.tusa, date = l.date, rel = acum.current.relief, pierduta = l.tusaPierduta;
    l.tusa = null;
    l.tusaPierduta = false;
    if (pierduta) {
      // Tragerea pierdută la o reîncărcare: în șirul oprit, încă una nepusă; altfel, banda (sau bara de jos, dacă modul nu se vede).
      if (l.inZbor > 0 && l.problema) { l.problema = cuIncaUna(l.problema); setStare(l.problema); return; }
      const s: Stare = { fel: 'schimbat', n: 1 };
      if (acum.current.pleaca || acum.current.inert) acum.current.onMesaj(textStare(s));
      else setStare(s);
      return;
    }
    if (!tusa || !date || !rel || !l.straturi) return;
    // Tușa toată dincolo de relief (plus 2R): niciun punct, nimic de pus.
    if (l.puncte.length === 0) { if (l.inZbor === 0) setStare({ fel: 'nimic' }); return; }
    const d: TusaDate = { ...date, puncte: l.puncte };
    const noi = tusa.dale(), citite = tusa.citite(), cititeSub = tusa.cititeSub(), tintaLaApasare = l.tinta, gen = l.gen;
    const alegereLaApasare = l.alegereTusa;
    for (const [k, x] of noi) l.local.set(k, x);
    if (l.inZbor === 0) { l.puse = 0; l.nimicuri = 0; l.problema = null; }
    l.inZbor++;
    l.deLaRand++;
    setStare({ fel: 'lucru' });
    /**
     * Oprirea șirului la tușa aceasta: ea și cele de după ea nu se pun (numărate, felia 22.A↑-4); fără relief pe foaia activă,
     * ieșirea care urmează (relieful plecat) le spune, deci rămân nepuse până atunci.
     */
    const opreste = (s0: Stare): void => {
      if (gen !== L.current.gen) return;
      const fa = acum.current.relief?.forma;
      if (!fa) return;
      const n = l.deLaRand, alte = n - 1;
      const s: Stare = s0.fel === 'schimbat' ? { fel: 'schimbat', n } : alte > 0 && (s0.fel === 'refuz' || s0.fel === 'eroare' || s0.fel === 'lipsa' || s0.fel === 'plin') ? { ...s0, alte } : s0;
      l.problema = s;
      reincarca(fa, acum.current.idTinta, s);
    };
    l.coada = l.coada.then(async () => {
      if (gen !== L.current.gen || !l.straturi) return;
      const fPrinsa = l.formaUltima ?? acum.current.relief?.forma ?? null;
      if (!fPrinsa || semn(fPrinsa) !== l.semn) { opreste({ fel: 'schimbat', n: 1 }); return; }
      // O tușă începută pe „Strat nou”, cât prima tușă a lui era încă la rând, merge pe stratul făcut de aceea (ținta nu se
      // poate schimba altfel cât sunt tușe la rând); workerul o refă din puncte, peste dalele lui.
      const tinta = tintaLaApasare ?? l.tinta;
      const baza = tinta === null ? null : l.straturi.get(tinta)?.amprenta ?? null;
      const r = await aplicaTusa(fPrinsa, l.straturi, tinta, d, citite, cititeSub);
      if (gen !== L.current.gen) return;
      if (!r.ok) { opreste(r.fel === 'refuz' || r.fel === 'eroare' ? { fel: r.fel, motiv: r.motiv ?? '?' } : { fel: 'lipsa' }); return; }
      // Nicio dală schimbată (sub pasul cuantizării): nimic de pus, niciun pas de anulare.
      if (r.strat === null) { l.nimicuri++; l.deLaRand--; for (const [k, x] of noi) if (l.local.get(k) === x) l.local.delete(k); return; }
      // Cât Proiectarea e acoperită (fereastra Mașina, alt mod al pânzei) sau ușa refuză pentru un dialog (același criteriu,
      // `usaSculptura.dialog`, și cât bucata lui se încarcă; felia 22.A↑-5), pasul de anulare așteaptă.
      while (acum.current.inert || usaSculptura.dialog) {
        await asteaptaLiber();
        if (gen !== L.current.gen) return;
      }
      const fAcum = l.formaUltima ?? acum.current.relief?.forma ?? null;
      if (!fAcum || semn(fAcum) !== l.semn) { opreste({ fel: 'schimbat', n: 1 }); return; }
      const nou = formaDupaTusa(fAcum, tinta, baza, r.strat.amprenta, t('editare.sculptura.strat-nou.nume'));
      if (!nou) { opreste(tinta === null && fAcum.straturi.length >= STRATURI_RELIEF_MAXIM ? { fel: 'plin' } : { fel: 'schimbat', n: 1 }); return; }
      l.straturi.set(nou.id, { ...r.strat, id: nou.id });
      l.semn = semn(nou.forma);
      l.formaUltima = nou.forma;
      l.tinta = nou.id;
      // Pe „Strat nou”, ținta devine stratul făcut, dacă omul n-a ales între timp altul.
      if (tinta === null && alegereRef.current === alegereLaApasare) alege(nou.id);
      const a = acum.current.onAplica(nou.forma);
      if (!a.ok) { opreste({ fel: 'refuz', motiv: t(a.motiv) }); return; }
      l.puse++;
      l.deLaRand--;
      for (const [k, x] of noi) if (l.local.get(k) === x) l.local.delete(k);
    }).catch((e: unknown) => { opreste({ fel: 'eroare', motiv: String(e) }); }).finally(() => {
      l.inZbor--;
      // Relieful plecat: ieșirea lui (efectul de după randare) spune ce n-a fost pus.
      if (l.iesit || l.inZbor > 0 || !acum.current.relief) return;
      const p = l.problema;
      // Ieșirea cerută cât erau tușe la rând: acum, oricum s-au terminat; oprirea șirului rămâne în bara de jos.
      if (l.iese) { if (p) acum.current.onMesaj(textStare(p)); termina(); return; }
      // Rezultatul întregului șir, nu doar al ultimei tușe.
      const rezultat: Stare = l.puse > 0 && l.nimicuri > 0 ? { fel: 'sir', puse: l.puse, nimic: l.nimicuri } : { fel: l.nimicuri > 0 ? 'nimic' : 'ok' };
      if (p === null && gen === L.current.gen) setStare((s) => (s.fel === 'lucru' ? rezultat : s));
    });
  };

  /** Pensula din câmpuri (raza dusă în grilă), sau câmpul greșit; motivul pensulei pe grila reliefului. */
  const pensula = (rel: ReliefSculptat, mod: ModRelief): { readonly p: Pensula } | Stare => {
    const c = acum.current.campuri;
    const raza = citesteNumar(c.raza), taria = citesteNumar(c.taria), cuInaltime = c.fel === 'adauga' || c.fel === 'scoate';
    if (raza === null || !(raza > 0)) return { fel: 'camp', camp: t('editare.sculptura.raza') };
    if (taria === null || !(taria > 0 && taria <= 100)) return { fel: 'camp', camp: t('editare.sculptura.taria') };
    // Înălțimea e doar a lui Adaugă și Scoate (câmpul lor); celelalte pensule n-o citesc, deci una greșită rămasă nu le oprește.
    const inaltime = cuInaltime ? citesteNumar(c.inaltime) : 1;
    if (inaltime === null || !(inaltime > 0 && inaltime <= INALTIME_MAXIMA)) return { fel: 'camp', camp: t('editare.sculptura.inaltime') };
    const k = scara(rel.matrice), celula = rel.forma.celula;
    const p: Pensula = { fel: c.fel, raza: raza / k, taria: taria / 100, inaltime, cadere: c.cadere, spre: c.spre };
    if (!(p.raza >= celula / 2 && p.raza <= RAZA_MAXIMA_CELULE * celula)) {
      // Marginile, în mm pe foaie, rotunjite spre interior la 0,001 mm (o rază scrisă exact așa trece).
      const ro = limba === 'ro';
      return { fel: 'raza', min: textNumar(Math.ceil((celula / 2) * k * 1000) / 1000, ro), max: textNumar(Math.floor(RAZA_MAXIMA_CELULE * celula * k * 1000) / 1000, ro) };
    }
    const motiv = motivTusa({ pensula: p, mod, puncte: [0, 0] }, rel.forma.celula);
    return motiv ? { fel: 'refuz', motiv } : { p };
  };

  useEffect(() => {
    const el = radacina.current;
    const cutie = el?.closest('.panza-cutie');
    const panza = cutie?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !cutie || !panza) return undefined;
    let spatiu = false;
    const peFoaie = (e: { clientX: number; clientY: number }): { readonly x: number; readonly y: number; readonly sx: number; readonly sy: number } => {
      const r = el.getBoundingClientRect(), w = acum.current.v, sx = e.clientX - r.left, sy = e.clientY - r.top;
      return { x: (sx - w.tx) / w.scara, y: (w.ty - sy) / w.scara, sx, sy };
    };
    /**
     * Un punct al tușei, din evenimentul mausului: în grilă, rărit la max(c / 2, R / 8) față de cel dinainte; apoi tăiat la grila
     * plus 2R (felia 22.A↑-4: segmentul, nu punctul, deci drumul dinăuntru rămâne același), unde workerul îl primește. Tăietorul e
     * al tușei (`Tusa.taie`, felia 22.A↑-5), cu raza pensulei ei.
     */
    const punct = (e: PointerEvent, ultimul = false): void => {
      const l = L.current, rel = acum.current.relief, tusa = l.tusa;
      if (!rel || !l.date || !tusa) return;
      const q = peFoaie(e), g = inGrila(rel.matrice, q.x, q.y);
      if (!g) return;
      const prag = Math.max(rel.forma.celula / 2, l.date.pensula.raza / 8);
      if (l.ultim && !ultimul && Math.hypot(g.x - l.ultim.x, g.y - l.ultim.y) < prag) return;
      if (l.ultim && g.x === l.ultim.x && g.y === l.ultim.y) return;
      l.ultim = g;
      const noi = tusa.taie(g.x, g.y);
      for (let k = 0; k + 1 < noi.length && l.puncte.length < 40_000; k += 2) {
        const x = noi[k]!, y = noi[k + 1]!;
        l.puncte.push(x, y);
        l.deAdaugat.push({ x, y });
      }
    };
    /** Modul nu primește gesturi cât pleacă, a ieșit sau Proiectarea e acoperită (alt mod al pânzei le ia). */
    const opritAcum = (): boolean => acum.current.inert || acum.current.pleaca !== null || L.current.iesit;
    const apasa = (e: PointerEvent): void => {
      if (opritAcum() || e.target !== panza || e.button !== 0 || spatiu || L.current.trage) return;
      e.preventDefault();
      e.stopPropagation();
      const l = L.current, rel = acum.current.relief;
      // Focusul lăsat într-un câmp al benzii ar lua tastele de după tușă (Ctrl+Z, [ și ]): apăsarea pe pânză nu-l mută singură
      // (prevenită), deci îl scoatem.
      const activ = document.activeElement;
      if (activ instanceof HTMLElement && el.contains(activ)) activ.blur();
      if (!rel || !l.straturi || l.iese) return;
      // Relieful pe un strat de pe ecran blocat sau ascuns (Clasicul): tușa nu se trage (n-ar fi primită nici la pasul de anulare).
      const blocat = acum.current.blocat;
      if (blocat) { setStare({ fel: 'refuz', motiv: t(blocat) }); return; }
      // Forma de acum: cea pusă de ultima tușă, dacă randarea n-a ajuns-o încă din urmă; ținta, din alegerea de acum (ref).
      const fv = l.formaUltima ?? rel.forma, dorita = tintaDorita(fv);
      // Un strat ascuns nu se sculptează: tușa nu s-ar vedea nici pe planșă, nici în compus (refuzat înainte de orice citire).
      const ascuns = dorita === null ? undefined : fv.straturi.find((s) => s.id === dorita && !s.vizibil);
      if (ascuns) { setStare({ fel: 'ascuns', nume: ascuns.nume ?? ascuns.id }); return; }
      // Alt strat ales între timp: întâi tușele în lucru, apoi ținta nouă.
      if (dorita !== l.tinta) {
        if (l.inZbor > 0) return;
        schimbaTinta(fv, dorita);
        if (!l.straturi) return;
      }
      const tinta = l.tinta, mod: ModRelief = (tinta === null ? undefined : fv.straturi.find((s) => s.id === tinta)?.mod) ?? 'aduna';
      const r = pensula(rel, mod);
      if (!('p' in r)) { setStare(r); return; }
      const date = { pensula: r.p, mod };
      const straturi = l.straturi, local = l.local;
      const baza = tinta === null ? null : straturi.get(tinta);
      const sub = cereSub({ ...date, puncte: [] }) ? subDala(fv, straturi, tinta) : undefined;
      l.alegereTusa = alegereRef.current;
      l.tusa = tusaNoua(rel.forma, date, {
        strat: (k) => local.get(k) ?? baza?.dala(k) ?? new Float32Array(65_536).fill(NaN),
        ...(sub ? { sub } : {}),
      });
      l.date = date; l.puncte = []; l.ultim = null; l.deAdaugat = []; l.tusaPierduta = false; l.cutie = null;
      l.trage = true;
      setStare((s) => (s.fel === 'lucru' ? s : { fel: 'gata' }));
      setRenuntate(0);
      punct(e, true);
      programeaza();
    };
    const misca = (e: PointerEvent): void => {
      const trage = L.current.trage;
      if (opritAcum() && !trage) return;
      const q = peFoaie(e), r = el.getBoundingClientRect();
      L.current.cursor = trage || (e.target === panza && q.sx >= 0 && q.sy >= 0 && q.sx <= r.width && q.sy <= r.height) ? { x: q.sx, y: q.sy } : null;
      if (trage) {
        e.stopPropagation();
        const ev = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
        for (const c of ev.length > 0 ? ev : [e]) punct(c);
      }
      programeaza();
    };
    const ridica = (e: PointerEvent): void => {
      if (!L.current.trage) return;
      e.stopPropagation();
      if (e.type === 'pointerup') punct(e, true);
      incheieTragerea();
    };
    const iese = (): void => { L.current.cursor = null; programeaza(); };
    const opresteClic = (e: Event): void => { if (!opritAcum() && e.target === panza && !spatiu) e.stopPropagation(); };
    const tasta = (e: KeyboardEvent): void => {
      // Spațiul eliberat, oricând (și sub un dialog), nu mai e ținut (felia 22.A↑-5).
      if (e.key === ' ' && e.type === 'keyup') spatiu = false;
      // Cu un dialog sau un meniu deschis peste mod, tastele (și Escape) sunt ale lui (felia 22.A↑-4, 22.A↑-5).
      if (opritAcum() || tasteleAltcuiva()) return;
      if (e.key === ' ') spatiu = e.type === 'keydown';
      if (e.type !== 'keydown') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        acum.current.iesire('escape');
        return;
      }
      const tinta = e.target as HTMLElement | null;
      if ((e.key === '[' || e.key === ']') && !(tinta?.closest('input, select, textarea'))) {
        const r = citesteNumar(acum.current.campuri.raza);
        if (r === null || !(r > 0)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        const nou = Math.max(0.01, Number((r * (e.key === ']' ? 1.1 : 1 / 1.1)).toPrecision(3)));
        scrie({ raza: textNumar(nou, limba === 'ro') });
        programeaza();
      }
    };
    cutie.addEventListener('pointerdown', apasa as EventListener, true);
    cutie.addEventListener('pointerleave', iese);
    cutie.addEventListener('click', opresteClic, true);
    window.addEventListener('pointermove', misca as EventListener, true);
    window.addEventListener('pointerup', ridica as EventListener, true);
    window.addEventListener('pointercancel', ridica as EventListener, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    const uita = (): void => { spatiu = false; };
    window.addEventListener('blur', uita);
    document.addEventListener('visibilitychange', uita);
    return () => {
      cutie.removeEventListener('pointerdown', apasa as EventListener, true);
      cutie.removeEventListener('pointerleave', iese);
      cutie.removeEventListener('click', opresteClic, true);
      window.removeEventListener('pointermove', misca as EventListener, true);
      window.removeEventListener('pointerup', ridica as EventListener, true);
      window.removeEventListener('pointercancel', ridica as EventListener, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
      window.removeEventListener('blur', uita);
      document.removeEventListener('visibilitychange', uita);
      const l = L.current;
      if (l.cadru) cancelAnimationFrame(l.cadru);
    };
  }, []);

  // Cursorul de cruce pe pânză doar cât modul e deschis, nu cât e montat (felia 22.A↑-4): un mod care pleacă îl pune la loc chiar
  // atunci, înaintea celui nou (React curăță efectele vechi înaintea celor noi), deci cel nou îl găsește pe cel de dinainte.
  // Pus la montare și scos la demontare, cum era, două moduri suprapuse îl lăsau pe dos.
  const deschis = !pleaca && !inert;
  useEffect(() => {
    if (!deschis) return undefined;
    const panza = radacina.current?.closest('.panza-cutie')?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!panza) return undefined;
    const vechi = panza.style.cursor;
    panza.style.cursor = 'crosshair';
    return () => { panza.style.cursor = vechi; };
  }, [deschis]);

  if (!f) return null;
  const tintaStrat = idTinta === null ? null : f.straturi.find((s) => s.id === idTinta);
  const numeStrat = (s: { readonly id: string; readonly nume?: string }): string => s.nume ?? s.id;
  const text = textStare(stare);
  const greseala = stare.fel === 'refuz' || stare.fel === 'eroare' || stare.fel === 'camp' || stare.fel === 'raza' || stare.fel === 'ascuns' || stare.fel === 'plin' || stare.fel === 'lipsa' || stare.fel === 'schimbat';
  return (
    <div ref={radacina} className="mod-urechi" data-testid="mod-sculptura" style={inert || pleaca ? { display: 'none' } : undefined}>
      <canvas ref={desen} className="sculptura-desen" aria-hidden="true" />
      {/* Banda doar a modului deschis: unul care pleacă sau e oprit n-o arată (și nu dublează câmpurile ei în pagină). */}
      {!(inert || pleaca) && <div className="banda-urechi banda-sculptura insula" role="toolbar" data-testid="banda-sculptura" style={loc ?? undefined} aria-label={t('editare.sculptura.titlu')}>
        <strong>{t('editare.sculptura.titlu')}</strong>
        <div className="sculptura-pensule" role="radiogroup" aria-label={t('editare.sculptura.pensula')}>
          {FELURI.map((x) => (
            <label key={x}>
              <input type="radio" name="sculptura-pensula" value={x} checked={campuri.fel === x} data-camp="sculptura-pensula" onChange={() => { scrie({ fel: x }); }} />
              {t(`editare.sculptura.fel.${x}`)}
            </label>
          ))}
        </div>
        <label>
          {t('editare.sculptura.strat')}
          <select value={idTinta ?? NOU} data-camp="sculptura-strat" onChange={(e) => { alege(e.target.value); }}>
            {[...f.straturi].reverse().map((s) => (
              <option key={s.id} value={s.id}>{s.vizibil ? numeStrat(s) : t('editare.sculptura.strat.ascuns', { nume: numeStrat(s) })}</option>
            ))}
            {f.straturi.length < STRATURI_RELIEF_MAXIM && <option value={NOU}>{t('editare.sculptura.strat.nou')}</option>}
          </select>
        </label>
        <label>
          {t('editare.sculptura.raza')}
          <input type="text" inputMode="decimal" value={campuri.raza} data-camp="sculptura-raza" onChange={(e) => { scrie({ raza: e.target.value }); }} />
        </label>
        <label>
          {t('editare.sculptura.taria')}
          <input type="text" inputMode="decimal" value={campuri.taria} data-camp="sculptura-taria" onChange={(e) => { scrie({ taria: e.target.value }); }} />
        </label>
        {(campuri.fel === 'adauga' || campuri.fel === 'scoate') && (
          <label>
            {t('editare.sculptura.inaltime')}
            <input type="text" inputMode="decimal" value={campuri.inaltime} data-camp="sculptura-inaltime" onChange={(e) => { scrie({ inaltime: e.target.value }); }} />
          </label>
        )}
        <label>
          {t('editare.sculptura.cadere')}
          <select value={campuri.cadere} data-camp="sculptura-cadere" onChange={(e) => { scrie({ cadere: e.target.value as Cadere }); }}>
            <option value="neteda">{t('editare.sculptura.cadere.neteda')}</option>
            <option value="sferica">{t('editare.sculptura.cadere.sferica')}</option>
            <option value="liniara">{t('editare.sculptura.cadere.liniara')}</option>
            <option value="plata">{t('editare.sculptura.cadere.plata')}</option>
          </select>
        </label>
        {campuri.fel === 'sterge' && (
          <label>
            {t('editare.sculptura.spre')}
            <select value={campuri.spre} data-camp="sculptura-spre" onChange={(e) => { scrie({ spre: e.target.value as TintaStergere }); }}>
              <option value="dedesubt">{t('editare.sculptura.spre.dedesubt')}</option>
              <option value="zero">{t('editare.sculptura.spre.zero')}</option>
            </select>
          </label>
        )}
        {tintaStrat?.reteta && <span className="nota" data-testid="sculptura-copt">{t('editare.sculptura.copt', { nume: numeStrat(tintaStrat) })}</span>}
        <span className="nota" data-testid="sculptura-ajutor">{t('editare.sculptura.ajutor')}</span>
        <span className={greseala ? 'motiv-urechi' : 'nota'} role="status" data-testid="sculptura-stare" data-stare={stare.fel}>{text}</span>
        {renuntate > 0 && <span className="motiv-urechi" role="status" data-testid="sculptura-renuntate">{t('editare.sculptura.nepuse.escape', { n: renuntate })}</span>}
        {iese && <button type="button" data-buton="sculptura-renunta" onClick={() => { iesire('renunta'); }}>{t('editare.sculptura.renunta')}</button>}
        <button type="button" className="principal" data-buton="sculptura-gata" disabled={iese} onClick={() => { iesire('gata'); }}>{t('editare.sculptura.gata')}</button>
      </div>}
    </div>
  );
}
