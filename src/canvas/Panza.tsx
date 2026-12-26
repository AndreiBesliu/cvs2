import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { susBaraPeVedere } from './locBara.ts';
import {
  type CerereDesen, type CerereFoi, type CerereImagini, type FoaieVecina, type FormaDesen, type GestDesen,
  type ImaginePeFoaie, type LinieGhid, type Lipeste, type RaspunsDesen, type Vedere,
} from './protocol.ts';
import { vedereaPotrivita } from './potrivire.ts';
import { zoomInJurul } from './gesturi.ts';
import type { Ascultatori } from './douaDegete.ts';

type Props = {
  readonly forme: readonly FormaDesen[];
  readonly foaie: { readonly latime: number; readonly inaltime: number };
  readonly selectie: readonly string[];
  /** Clicul, în mm, cu toleranța de 4 pixeli convertită în mm. */
  readonly onClic: (x: number, y: number, toleranta: number) => void;
  /** O mutare terminată a selecției, în mm. */
  readonly onMutare: (dx: number, dy: number) => void;
  /**
   * Zona pânzei pe care n-o acoperă barele și panourile care plutesc deasupra ei: foaia se potrivește în ea. Fără ea (sau
   * mai mică de 100 px), foaia se potrivește în toată pânza.
   */
  readonly zona?: RefObject<HTMLElement | null>;
  /** Crește la fiecare „arată toată foaia”: vederea se potrivește din nou. */
  readonly potrivire?: number;
  /**
   * Zoomul cerut din afara pânzei (butoanele − / +, ADR 0250, felia 28.1↑e): la fiecare `n` nou, scara se înmulțește cu
   * `factor`, în jurul mijlocului zonei libere.
   */
  readonly zoomCerut?: { readonly n: number; readonly factor: number };
  /** Ce încadrează potrivirea de acum, în mm ai foii active (toate foile, ADR 0210 §1); fără ea, foaia. */
  readonly cadru?: { readonly x: number; readonly y: number; readonly latime: number; readonly inaltime: number } | null;
  /**
   * Foile de lângă cea activă (ADR 0210 §1), estompate și needitabile, cu numele lor. Dublu-clic pe una o face activă
   * (`onActiveaza`), cu vederea mutată odată cu ea.
   */
  readonly vecine?: readonly FoaieVecina[];
  readonly onActiveaza?: (id: string) => void;
  /** Imaginile vizibile ale foii active (ADR 0272), sub vectori, estompate. */
  readonly imagini?: readonly ImaginePeFoaie[];
  /** Cutia selecției, în mm: bara selecției (`children`) stă lângă ea, sub ea dacă încape, altfel deasupra. */
  readonly cutie?: { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number } | null;
  readonly children?: ReactNode;
  /**
   * Cursorul deasupra pânzei, în mm ai foii (ca documentul: originea în colțul stânga-jos, Y în sus), la fiecare mișcare;
   * `null` când iese de pe pânză (și când trece peste o bară care plutește deasupra ei).
   */
  readonly onCursor?: (p: { readonly x: number; readonly y: number } | null) => void;
  /** Scara vederii (px CSS pe mm), la fiecare vedere nouă: zoom, deplasare, potrivire. */
  readonly onScara?: (scara: number) => void;
  /** Mânerul de rotire al Transformării e pe pânză, deasupra cutiei: bara selecției, deasupra cutiei, îi lasă loc (28.2↑-41). */
  readonly cuRotire?: boolean;
  /**
   * Fișierele lăsate pe pânză (trase din sistem), cu punctul lăsării în mm ai foii (felia 2.8b). Fără el, pânza nu primește
   * fișiere. `textLasare`: textul arătat cât se trag fișiere deasupra ei.
   */
  readonly onFisiere?: (fisiere: readonly File[], punct: { readonly x: number; readonly y: number } | null) => void;
  readonly textLasare?: string;
  /**
   * Un strat deasupra vectorilor (traseul pe WebGL2, ADR 0038 §3), cu vederea și mărimea pânzei: fără evenimente, ca
   * gesturile să ajungă tot la pânză.
   */
  readonly strat?: (vedere: Vedere, marime: { readonly latime: number; readonly inaltime: number; readonly dpr: number }) => ReactNode;
  /**
   * Riglele, ghidajele și liniile de aliniere (ADR 0050), deasupra pânzei, cu vederea, mărimea, liniile mutării de acum și
   * schimbarea vederii (ghidajul tras pe lângă margine nu mută vederea; zoomul rămâne al pânzei). `deplasare`: mutarea de
   * acum a selecției, în mm (zero fără mutare), pentru distanțele vii (ADR 0331 §2).
   */
  readonly suprapunere?: (vedere: Vedere, marime: { readonly latime: number; readonly inaltime: number }, linii: readonly LinieGhid[], deplasare: { readonly dx: number; readonly dy: number }) => ReactNode;
  /** Lipirea mutării (ADR 0050 §2); Alt o inversează pe durata gestului (ADR 0052). */
  readonly lipeste?: Lipeste;
  /** O unealtă de desen aleasă (ADR 0051): apăsarea stângă desenează, în loc să aleagă. */
  readonly desen?: GestDesen;
};

/** Fără foi vecine: aceeași listă, ca workerul să nu le primească din nou la fiecare randare. */
const FARA_VECINE: readonly FoaieVecina[] = [];
/** Fără imagini pe foaie: la fel. */
const FARA_IMAGINI: readonly ImaginePeFoaie[] = [];

/** Pixelii de toleranță ai clicului și pragul de la care o apăsare devine tragere. */
const TOLERANTA_PX = 4;
const PRAG_TRAGERE_PX = 3;

function culori(): CerereDesen['culori'] {
  const s = getComputedStyle(document.documentElement);
  const v = (nume: string, implicit: string): string => s.getPropertyValue(nume).trim() || implicit;
  return {
    fundal: v('--panza-fundal', '#e9e6df'),
    foaie: v('--panza-foaie', '#fbfaf7'),
    linie: v('--panza-linie', '#1d232b'),
    selectie: v('--panza-selectie', '#c25e00'),
  };
}

// Eroarea bucății regulii căzute, scrisă deja în jurnal în această sesiune (felia 28.2↑-46).
let eroareRegula = false;
// Rezerva locului barei, cât bucata regulii (`locBara.ts`) n-a venit: sub formă, în zona liberă (fără ea, 72 px sus, 66 jos);
// cu Transformarea, sub locul etichetei gestului de sub formă, ca regula (felia 28.2↑-45).
const rezerva: typeof susBaraPeVedere = (v, c, zona, m, _l, _w, h, rotire) => {
  const z = zona ?? { y: 64, h: m.inaltime - 122 };
  return Math.max(z.y + 8, Math.min(v.ty - c.minY * v.scara + (rotire ? 60 : 12), z.y + z.h - 8 - h));
};

/**
 * Pânza v0: vectorii exacți desenați de worker (`lucrator.ts`), afișați pe o pânză `bitmaprenderer`. Pânza nu știe de
 * document: primește formele gata descrise și trimite înapoi gesturile (clic, mutare), pe care aplicația le rulează
 * prin registrul de acțiuni.
 */
export function Panza({
  forme, foaie, selectie, onClic, onMutare, zona, potrivire, zoomCerut, cadru, vecine = FARA_VECINE, onActiveaza, imagini = FARA_IMAGINI, cutie, children,
  onCursor, onScara, cuRotire = false, onFisiere, textLasare, strat, suprapunere, lipeste, desen,
}: Props) {
  const [trage, setTrage] = useState(false);
  const cuFisiere = (e: { readonly dataTransfer: DataTransfer }): boolean => [...e.dataTransfer.types].includes('Files');
  const panzaRef = useRef<HTMLCanvasElement | null>(null);
  const lucratorRef = useRef<Worker | null>(null);
  const cerereRef = useRef(0);
  // Ultimele foi vecine trimise workerului: se trimit din nou doar când se schimbă.
  const foiTrimise = useRef<readonly FoaieVecina[] | null>(null);
  const imaginiTrimise = useRef<readonly ImaginePeFoaie[] | null>(null);
  const [marime, setMarime] = useState({ latime: 0, inaltime: 0, dpr: 1 });
  const [vedere, setVedere] = useState<Vedere | null>(null);
  const [deplasare, setDeplasare] = useState({ dx: 0, dy: 0 });
  // Înălțimea barei traseului de sub bara selecției (ADR 0183 §1), măsurată: 0 fără ea, deci locul barei rămâne cel de azi.
  const [inaltimeTraseu, setInaltimeTraseu] = useState(0);
  // Și jumătatea lățimii barei, cât trece de 96 px (bara traseului e mai lată): bara rămâne întreagă în pânză.
  const [jumatateBara, setJumatateBara] = useState(96);
  // Înălțimea barei selecției, cu bara traseului de sub ea (locul ei îl caută `susBara`, felia 28.2↑-42).
  const [inaltimeBara, setInaltimeBara] = useState(46);
  // Regula locului barei (`locBara.ts`) vine la cerere, la prima selecție: pornirea n-o poartă (felia 28.2↑-42). Până sosește,
  // bara stă ascunsă (oricum apare abia după 0,3 s la o selecție nouă, din stil). Dacă bucata nu se încarcă, bara stă sub
  // formă, ca înainte de regulă, iar eroarea merge în jurnal (felia 28.2↑-43).
  const [regulaBara, setRegulaBara] = useState<typeof susBaraPeVedere | null>(null);
  const areCutie = cutie !== null && cutie !== undefined;
  // Căzută, bucata se cere din nou la selecția următoare, iar rezerva ține cât se reîncearcă (felia 28.2↑-45). Edge din
  // Windows ține eșecul unui `import()` până la reîncărcare (ADR 0042): acolo rezerva rămâne toată sesiunea, deci eroarea
  // se scrie în jurnal o singură dată (28.2↑-46).
  const reincearca = useRef(false);
  useEffect(() => {
    if (!areCutie) {
      reincearca.current = regulaBara === rezerva;
      return;
    }
    if (regulaBara && !reincearca.current) return;
    reincearca.current = false;
    void import('./locBara.ts').then((m) => { setRegulaBara(() => m.susBaraPeVedere); }, (e: unknown) => {
      setRegulaBara(() => rezerva);
      if (!eroareRegula) reportError(e); // un import căzut e mereu un TypeError
      eroareRegula = true;
    });
  }, [areCutie, regulaBara]);
  const observaBara = useRef<ResizeObserver | null>(null);
  const refBara = useCallback((el: HTMLDivElement | null) => {
    observaBara.current?.disconnect();
    observaBara.current = null;
    setInaltimeTraseu(0);
    setJumatateBara(96);
    setInaltimeBara(46);
    if (!el) return; // ResizeObserver: și mărimea pânzei îl cere, fără gardă
    const masoara = (): void => {
      const t = el.querySelector<HTMLElement>('#loc-bara-traseu');
      setInaltimeTraseu(t && t.offsetHeight > 0 ? t.offsetHeight + 4 : 0);
      setJumatateBara(Math.max(96, Math.ceil(el.offsetWidth / 2) + 8));
      if (el.offsetHeight > 0) setInaltimeBara(el.offsetHeight);
    };
    const o = new ResizeObserver(masoara);
    o.observe(el);
    observaBara.current = o;
  }, []);
  const [linii, setLinii] = useState<readonly LinieGhid[]>([]);
  const [afisata, setAfisata] = useState(0);
  const [sageti, setSageti] = useState(0);
  const [trimisa, setTrimisa] = useState(0);
  const gest = useRef<{ tip: 'pan' | 'mutare' | 'apasare' | 'desen'; x0: number; y0: number; v0: Vedere } | null>(null);
  // Vederea de acum, pentru ascultătorii de pe fereastră (gestul cu două degete).
  const vedereRef = useRef<Vedere | null>(null);
  vedereRef.current = vedere;
  const spatiu = useRef(false);
  // Culorile se citesc din CSS la fiecare desen: o temă schimbată (aleasă sau a sistemului) cere un desen nou.
  const [tema, setTema] = useState(0);
  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)');
    const schimbata = (): void => { setTema((n) => n + 1); };
    const o = new MutationObserver(schimbata);
    o.observe(document.documentElement, { attributeFilter: ['data-tema'] });
    m.addEventListener('change', schimbata);
    return () => { o.disconnect(); m.removeEventListener('change', schimbata); };
  }, []);

  /**
   * Grupurile de pe planșă pe care potrivirea foii le ocolește (felia 28.1↑f: Lipire și Grilă, în Atelier), în pixeli din
   * colțul pânzei; doar cele care se văd.
   */
  const ocolite = (): { x: number; y: number; w: number; h: number }[] => {
    const c = panzaRef.current?.getBoundingClientRect();
    if (!c) return [];
    return [...document.querySelectorAll('[data-ocolit-potrivirea]')].map((e) => e.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0).map((r) => ({ x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }));
  };
  /** Ultima vedere pusă de potrivire: cât omul n-a mutat-o, o schimbare a grupurilor ocolite o potrivește din nou. */
  const vedereAutomata = useRef<Vedere | null>(null);
  /** Mărimile grupurilor ocolite la ultima potrivire: doar o mărime schimbată (sosirea lor, limba, fontul) o reface. */
  const ocoliteFolosite = useRef('');
  const marimiOcolite = (g: { w: number; h: number }[]): string => g.map((r) => `${Math.round(r.w)}x${Math.round(r.h)}`).join(' ');
  const potriveste = (cutie: typeof foaie): Vedere => {
    const g = ocolite();
    ocoliteFolosite.current = marimiOcolite(g);
    const v = vedereaPotrivita(marime.latime, marime.inaltime, cutie, zonaLibera(), g);
    vedereAutomata.current = v;
    return v;
  };

  /** Zona liberă, în pixeli din colțul pânzei, dacă e destul de mare. */
  const zonaLibera = (): { x: number; y: number; w: number; h: number } | undefined => {
    const z = zona?.current?.getBoundingClientRect();
    const c = panzaRef.current?.getBoundingClientRect();
    return z && c && z.width > 100 && z.height > 100 ? { x: z.left - c.left, y: z.top - c.top, w: z.width, h: z.height } : undefined;
  };

  // Workerul: unul pe pânză, închis la demontare.
  useEffect(() => {
    const w = new Worker(new URL('./lucrator.ts', import.meta.url), { type: 'module' });
    lucratorRef.current = w;
    w.onmessage = (e: MessageEvent<RaspunsDesen>) => {
      const ctx = panzaRef.current?.getContext('bitmaprenderer');
      if (ctx) ctx.transferFromImageBitmap(e.data.imagine);
      else e.data.imagine.close();
      setAfisata(e.data.cerere);
      setSageti(e.data.sageti);
    };
    return () => { w.terminate(); };
  }, []);

  // Mărimea pânzei urmărește cutia ei din pagină.
  useEffect(() => {
    const el = panzaRef.current;
    if (!el) return;
    let cadru = 0;
    // Pânza e poziționată absolut în cutia ei, deci mărimea ei nu schimbă layout-ul; lucrul se face în cadrul următor,
    // ca observatorul să nu raporteze „ResizeObserver loop” (o eroare de fereastră, prinsă de jurnal).
    const reia = (): void => { cancelAnimationFrame(cadru); cadru = requestAnimationFrame(masoara); };
    const ro = new ResizeObserver(reia);
    const masoara = (): void => {
      const r = el.getBoundingClientRect();
      const m = { latime: Math.max(1, Math.round(r.width)), inaltime: Math.max(1, Math.round(r.height)), dpr: window.devicePixelRatio || 1 };
      // Dimensiunile pânzei se schimbă doar aici: altfel fiecare redesen ar goli-o până vine imaginea nouă.
      el.width = Math.round(m.latime * m.dpr);
      el.height = Math.round(m.inaltime * m.dpr);
      setMarime(m);
    };
    ro.observe(el);
    // Fereastra mutată pe un monitor cu altă densitate de pixeli (felia 28.1↑v): mărimea CSS rămâne, deci observatorul tace.
    // Fereastra spune `resize` (modulul editării îl trimite și când doar interogarea densității se schimbă: `densitate.ts`).
    addEventListener('resize', reia);
    return () => { ro.disconnect(); cancelAnimationFrame(cadru); removeEventListener('resize', reia); };
  }, []);

  // La prima mărime reală, foaia întreagă în vedere. O cutie încă nemăsurată (0 px) ar da scara minimă.
  useEffect(() => {
    if (!vedere && marime.latime > 100 && marime.inaltime > 100) setVedere(potriveste(foaie));
  }, [marime, foaie, vedere]);

  // Grupurile ocolite vin după prima vedere (Lipire și Grilă sunt ale modulului editării, adus după prima randare) sau își
  // schimbă mărimea (limba, fontul): cât vederea e încă cea pusă de potrivire, foaia se potrivește din nou, pe lângă ele.
  const cadruOcolit = useRef(cadru);
  cadruOcolit.current = cadru;
  useEffect(() => {
    const grupuri = [...document.querySelectorAll('[data-ocolit-potrivirea]')];
    if (grupuri.length === 0) return undefined;
    // Observatorul raportează și la prima observare (deci după fiecare document nou, care îl reface): foaia se mută doar
    // când mărimile grupurilor chiar diferă de cele ale ultimei potriviri, altfel ar sări la fiecare formă adăugată sau
    // la fiecare panou care schimbă zona liberă (grupurile se mută cu ea, dar nu-și schimbă mărimea).
    const o = new ResizeObserver(() => {
      if (marimiOcolite(ocolite()) === ocoliteFolosite.current) return;
      setVedere((v) => (v !== null && v === vedereAutomata.current && marime.latime > 100 && marime.inaltime > 100
        ? potriveste(cadruOcolit.current ?? foaie) : v));
    });
    for (const g of grupuri) o.observe(g);
    return () => { o.disconnect(); };
  }, [marime, foaie, potrivire]);

  // „Arată toată foaia”: aceeași potrivire, la cerere; sau cutia cerută (toate foile).
  useEffect(() => {
    if (potrivire && marime.latime > 100 && marime.inaltime > 100) setVedere(potriveste(cadru ?? foaie));
  }, [potrivire]);

  // Orice schimbare → o cerere nouă către worker. Foile vecine și imaginile foii pleacă înaintea ei, doar când s-au schimbat.
  useEffect(() => {
    const w = lucratorRef.current;
    if (!w || !vedere) return;
    if (foiTrimise.current !== vecine) {
      foiTrimise.current = vecine;
      const foi: CerereFoi = { tip: 'foi', foi: vecine };
      w.postMessage(foi);
    }
    if (imaginiTrimise.current !== imagini) {
      imaginiTrimise.current = imagini;
      const im: CerereImagini = { tip: 'imagini', imagini };
      w.postMessage(im);
    }
    cerereRef.current += 1;
    setTrimisa(cerereRef.current);
    const cerere: CerereDesen = {
      tip: 'deseneaza', cerere: cerereRef.current, latime: marime.latime, inaltime: marime.inaltime, dpr: marime.dpr,
      vedere, foaie, forme, selectie, deplasare, culori: culori(),
    };
    w.postMessage(cerere);
  }, [marime, vedere, foaie, forme, selectie, deplasare, tema, vecine, imagini]);

  // Butoanele − / + (felia 28.1↑e): zoomul în jurul mijlocului zonei libere (altfel, al pânzei), ca foaia să rămână în vedere.
  useEffect(() => {
    if (!zoomCerut || zoomCerut.n === 0) return;
    const z = zonaLibera();
    const sx = z ? z.x + z.w / 2 : marime.latime / 2, sy = z ? z.y + z.h / 2 : marime.inaltime / 2;
    setVedere((v) => (v ? zoomInJurul(v, zoomCerut.factor, sx, sy) : v));
  }, [zoomCerut?.n]);

  // Scara, spusă afară o dată pe vedere nouă (zoomul din bara de jos).
  useEffect(() => { if (vedere) onScara?.(vedere.scara); }, [vedere]);

  // Cursorul, din vederea nouă (recenzia lui 28.2↑-26): zoomul cerut sau potrivirea mută desenul sub mausul nemișcat (rotița
  // ține punctul de sub cursor), iar bara de jos l-ar arăta după vederea veche până la mișcarea următoare. `mausPePanza` e
  // ultimul loc văzut pe pânză.
  const mausPePanza = useRef<{ clientX: number; clientY: number } | null>(null);

  const laDocument = useCallback((ev: { clientX: number; clientY: number }, v: Vedere) => {
    const r = panzaRef.current?.getBoundingClientRect();
    const sx = ev.clientX - (r?.left ?? 0), sy = ev.clientY - (r?.top ?? 0);
    return { x: (sx - v.tx) / v.scara, y: (v.ty - sy) / v.scara, sx, sy };
  }, []);

  useEffect(() => {
    const m = mausPePanza.current;
    if (!vedere || !onCursor || !m) return;
    const p = laDocument(m, vedere);
    onCursor({ x: p.x, y: p.y });
  }, [vedere]);

  useEffect(() => {
    const jos = (e: KeyboardEvent): void => { if (e.code === 'Space') spatiu.current = true; };
    const sus = (e: KeyboardEvent): void => { if (e.code === 'Space') spatiu.current = false; };
    // Fereastra pierde focusul cu Space ținut (alt-tab): keyup ajunge în altă parte, deci Space se uită aici (recenzia A).
    const uita = (): void => { spatiu.current = false; };
    window.addEventListener('keydown', jos);
    window.addEventListener('keyup', sus);
    window.addEventListener('blur', uita);
    document.addEventListener('visibilitychange', uita);
    return () => {
      window.removeEventListener('keydown', jos); window.removeEventListener('keyup', sus);
      window.removeEventListener('blur', uita); document.removeEventListener('visibilitychange', uita);
    };
  }, []);

  // Rotița: zoom în jurul cursorului. Ascultătorul e pasiv=false, ca pagina să nu se deruleze.
  useEffect(() => {
    const el = panzaRef.current;
    if (!el) return;
    const roata = (e: WheelEvent): void => {
      e.preventDefault();
      setVedere((v) => {
        if (!v) return v;
        const p = laDocument(e, v);
        return zoomInJurul(v, Math.exp(-e.deltaY * 0.0015), p.sx, p.sy);
      });
    };
    el.addEventListener('wheel', roata, { passive: false });
    return () => { el.removeEventListener('wheel', roata); };
  }, [laDocument]);

  // Două degete pe pânză (felia 28.1↑e): dispecerul stă pe fereastră de la montare (înaintea uneltelor editării), iar gestul
  // vine la cerere (`douaDegete.ts`). Până sosește bucata, atingerile merg ca înainte.
  useEffect(() => {
    let a: Ascultatori | null = null;
    let viu = true;
    void import('./douaDegete.ts').then((m) => {
      if (viu) a = m.douaDegete(() => panzaRef.current, () => vedereRef.current, setVedere);
    }, () => undefined);
    const jos = (e: PointerEvent): void => { a?.jos(e); };
    const misca = (e: PointerEvent): void => { a?.misca(e); };
    const sus = (e: PointerEvent): void => { a?.sus(e); };
    const perechi = [['pointerdown', jos], ['pointermove', misca], ['pointerup', sus], ['pointercancel', sus]] as const;
    for (const [n, f] of perechi) window.addEventListener(n, f, true);
    return () => {
      viu = false;
      for (const [n, f] of perechi) window.removeEventListener(n, f, true);
    };
  }, []);

  const apasa = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    if (!vedere) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.button === 1 || (e.button === 0 && spatiu.current)) {
      gest.current = { tip: 'pan', x0: e.clientX, y0: e.clientY, v0: vedere };
      return;
    }
    if (e.button !== 0) return;
    const p = laDocument(e, vedere);
    const mod = { alt: e.altKey, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey };
    if (desen) {
      gest.current = { tip: 'desen', x0: e.clientX, y0: e.clientY, v0: vedere };
      desen('start', p.x, p.y, vedere.scara, mod);
      return;
    }
    onClic(p.x, p.y, TOLERANTA_PX / vedere.scara);
    gest.current = { tip: 'apasare', x0: e.clientX, y0: e.clientY, v0: vedere };
  };

  const misca = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    mausPePanza.current = { clientX: e.clientX, clientY: e.clientY };
    if (vedere && onCursor) {
      const p = laDocument(e, vedere);
      onCursor({ x: p.x, y: p.y });
    }
    const g = gest.current;
    if (!g) return;
    if (g.tip === 'desen') {
      const p = laDocument(e, g.v0);
      desen?.('misca', p.x, p.y, g.v0.scara, { alt: e.altKey, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey });
      return;
    }
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (g.tip === 'pan') {
      setVedere({ ...g.v0, tx: g.v0.tx + dx, ty: g.v0.ty + dy });
    } else if (g.tip === 'apasare' && Math.hypot(dx, dy) >= PRAG_TRAGERE_PX && selectie.length > 0) {
      gest.current = { ...g, tip: 'mutare' };
    }
    if (gest.current?.tip === 'mutare') {
      const l = lipeste ? lipeste(dx / g.v0.scara, -dy / g.v0.scara, g.v0.scara, e.altKey) : { dx: dx / g.v0.scara, dy: -dy / g.v0.scara, linii: [] };
      setDeplasare({ dx: l.dx, dy: l.dy });
      setLinii(l.linii);
    }
  };

  const elibereaza = (e: React.PointerEvent<HTMLCanvasElement>): void => {
    const g = gest.current;
    gest.current = null;
    if (g?.tip === 'desen') {
      const p = laDocument(e, g.v0);
      desen?.('gata', p.x, p.y, g.v0.scara, { alt: e.altKey, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey });
    }
    if (g?.tip === 'mutare') {
      const dx = (e.clientX - g.x0) / g.v0.scara, dy = -(e.clientY - g.y0) / g.v0.scara;
      const l = lipeste ? lipeste(dx, dy, g.v0.scara, e.altKey) : { dx, dy };
      setDeplasare({ dx: 0, dy: 0 });
      setLinii([]);
      onMutare(l.dx, l.dy);
    }
  };

  return (
    <div className="panza-cutie">
    <canvas
      ref={panzaRef}
      className="panza"
      data-testid="panza"
      data-scara={vedere?.scara}
      data-tx={vedere?.tx}
      data-ty={vedere?.ty}
      data-dpr={marime.dpr}
      data-afisata={afisata}
      data-sageti={sageti}
      data-cerere={trimisa}
      data-desen={desen ? '' : undefined}
      onPointerDown={apasa}
      onPointerMove={misca}
      onPointerUp={elibereaza}
      onPointerCancel={() => { if (gest.current?.tip === 'desen') desen?.('anulat', 0, 0, 1, { alt: false, shift: false, ctrl: false }); gest.current = null; setDeplasare({ dx: 0, dy: 0 }); setLinii([]); }}
      onPointerLeave={() => { mausPePanza.current = null; onCursor?.(null); }}
      onContextMenu={(e) => { e.preventDefault(); }}
      // Dublu-clic pe o foaie estompată (ADR 0210 §1): devine activă, iar vederea se mută odată cu originea, deci pânza nu sare.
      onDoubleClick={(e) => {
        if (!vedere || !onActiveaza) return;
        const p = laDocument(e, vedere);
        const f = vecine.find((v) => p.x >= v.x && p.x <= v.x + v.latime && p.y >= v.y && p.y <= v.y + v.inaltime);
        if (!f) return;
        setVedere({ ...vedere, tx: vedere.tx + f.x * vedere.scara, ty: vedere.ty - f.y * vedere.scara });
        // Cursorul, din colțul foii noi: altfel bara de jos l-ar arăta față de cea veche până la mișcarea următoare.
        onCursor?.({ x: p.x - f.x, y: p.y - f.y });
        onActiveaza(f.id);
      }}
      onDragOver={(e) => {
        if (!onFisiere || !cuFisiere(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        if (!trage) setTrage(true);
      }}
      onDragLeave={() => { setTrage(false); }}
      onDrop={(e) => {
        setTrage(false);
        if (!onFisiere || !cuFisiere(e)) return;
        e.preventDefault();
        const p = vedere ? laDocument(e, vedere) : null;
        onFisiere([...e.dataTransfer.files], p ? { x: p.x, y: p.y } : null);
      }}
    />
    {strat && vedere && marime.latime > 0 && strat(vedere, marime)}
    {suprapunere && vedere && marime.latime > 0 && suprapunere(vedere, marime, linii, deplasare)}
    {trage && textLasare && <div className="lasa-aici" data-testid="lasa-aici">{textLasare}</div>}
    {/* Bara selecției, după regula din `locBara.ts` (sub cutie, deasupra ei, în ea; fără să atingă un mâner al Transformării,
        toată în zona liberă); ascunsă cât se mută selecția. */}
    {children && cutie && vedere && deplasare.dx === 0 && deplasare.dy === 0 && (() => {
      // Bara traseului de sub bara selecției (ADR 0183 §1) e în înălțimea măsurată a barei, ca bara de jos să n-o acopere.
      const left = Math.min(Math.max(vedere.tx + ((cutie.minX + cutie.maxX) / 2) * vedere.scara, jumatateBara), marime.latime - jumatateBara);
      // Zona liberă (sub bara de sus, extensia ei și bara de meniuri a Clasicului; deasupra barei de jos) și cutia pe ecran le
      // socotește regula, în bucata ei; bara traseului de sub bara selecției e în înălțimea măsurată.
      const inaltime = Math.max(inaltimeBara, 46 + inaltimeTraseu);
      const top = regulaBara?.(vedere, cutie, zonaLibera(), marime, left, 2 * jumatateBara - 16, inaltime, cuRotire);
      return (
        <div ref={refBara} className="bara-selectie" style={top === undefined ? { left, top: 0, visibility: 'hidden' } : { left, top }}>
          {children}
        </div>
      );
    })()}
    </div>
  );
}
