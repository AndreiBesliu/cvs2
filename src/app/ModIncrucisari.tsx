/**
 * Modul încrucișărilor (ADR 0306 §2, „Inversează încrucișarea” pe desen; felia 16.B↑c-2): pânza arată căile operației pe fiecare
 * copie a piesei de pe foaie, ca o împletitură (calea de dedesubt întreruptă la fiecare încrucișare). Un clic pe o încrucișare o
 * întoarce, pe toate copiile (punctele stau în coordonatele piesei). „Gata” (sau Enter) dă punctele aplicației, care le scrie
 * într-un singur pas; „Renunță” (sau Escape) le lasă cum erau. Încrucișările le dă workerul CAM, cu aceeași funcție ca lucrarea;
 * regula întoarcerii e în `incrucisariAleseCalcul.ts`. Vine la cerere, cu fereastra exportului.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement, type RefObject } from 'react';
import type { Punct } from '../geom/contur.ts';
import type { Document, Operatie } from '../model/document.ts';
import type { RezultatIncrucisariPiesei } from '../cam/incrucisariPiesei.ts';
import type { Vedere } from '../canvas/protocol.ts';
import '../i18n/export.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import { incrucisariPeDesen } from '../ui/actiuniExportCalcul.ts';
import type { ParametriIncrucisariRand } from '../ui/exportRand.ts';
import { intoarce, intoarse, inversateDeScris, numarare, operatiiCuInversate } from './incrucisariAleseCalcul.ts';
import { drumSvg } from './noduriCalcul.ts';

/** Mesajele modulului (ale exportului), ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/** Cât de departe de o încrucișare (pe ecran) o prinde un clic. */
const PRINDERE_PX = 10;
/** Jumătatea golului desenat pe calea de dedesubt, și a bucății de deasupra desenate peste el (pe ecran). */
const GOL_PX = 9;
const PESTE_PX = 12;

type Props = {
  readonly doc: Document;
  readonly indexFoaie: number;
  readonly piesa: string;
  readonly operatie: string;
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  /** Zona liberă a pânzei: banda stă sus, pe mijlocul ei. */
  readonly zona: RefObject<HTMLElement | null>;
  /** Operațiile piesei, cu punctele întoarse (`operatiiCuInversate`): aplicația le scrie ca o singură comandă. */
  readonly onGata: (operatii: readonly Operatie[]) => CheieSimpla | null;
  readonly onRenunta: () => void;
} & ParametriIncrucisariRand;

/** Punctele întoarse ale operației, din document (în coordonatele piesei). */
function dinDocument(doc: Document, piesa: string, operatie: string): Punct[] {
  const o = doc.piese.find((p) => p.id === piesa)?.operatii.find((x) => x.id === operatie);
  return (o?.incrucisari?.inversate ?? []).map((q) => ({ x: q.x, y: q.y }));
}

export function ModIncrucisari({ doc, indexFoaie, piesa, operatie, joc, lungimeRampa, forma, vedere, marime, zona, onGata, onRenunta }: Props): ReactElement {
  // Valorile rândului ferestrei (jocul și rampa intră în refuzurile lucrării, ca „prea aproape”) și piesa, în cuvinte.
  const parametri: ParametriIncrucisariRand = { joc, lungimeRampa, ...(forma !== undefined ? { forma } : {}) };
  const nume = doc.piese.find((p) => p.id === piesa)?.nume ?? piesa;
  const [rez, setRez] = useState<RezultatIncrucisariPiesei | null>(null);
  const [inversate, setInversate] = useState<Punct[]>(() => dinDocument(doc, piesa, operatie));
  const radacina = useRef<HTMLDivElement>(null);
  // Încrucișările se caută o dată, la deschidere: căile nu se schimbă cât ține modul (acțiunile documentului stau oprite).
  useEffect(() => {
    const c = new AbortController();
    incrucisariPeDesen(doc, { piesa, operatie, ...parametri }, c.signal, indexFoaie)
      .then((r) => { if (!c.signal.aborted) setRez(r); })
      .catch((e: unknown) => { if (!c.signal.aborted) setRez({ ok: false, motiv: e instanceof Error ? e.message : String(e) }); });
    return () => { c.abort(); };
  }, []);
  const [loc, setLoc] = useState<{ readonly top: number; readonly left: number; readonly maxWidth: number } | null>(null);
  useLayoutEffect(() => {
    const masoara = (): void => {
      const z = zona.current?.getBoundingClientRect();
      const c = radacina.current?.parentElement?.getBoundingClientRect();
      const n = z && c && z.width > 100 && z.height > 100
        ? { top: Math.round(z.top - c.top) + 8, left: Math.round(z.left - c.left + z.width / 2), maxWidth: Math.round(z.width) - 16 } : null;
      setLoc((v) => (v && n && v.top === n.top && v.left === n.left && v.maxWidth === n.maxWidth ? v : n));
    };
    masoara();
    const ro = new ResizeObserver(masoara);
    if (zona.current) ro.observe(zona.current);
    return () => { ro.disconnect(); };
  }, [marime.latime, marime.inaltime, zona]);

  const copii = rez?.ok ? rez.copii : [];
  const raza = rez?.ok ? rez.raza : 0.5;
  const banda = useRef<HTMLDivElement>(null);
  // Focusul (M11): la intrare pe banda modului, la ieșire înapoi pe butonul din fișă. Fereastra exportului e iar la vedere în
  // aceeași trecere în care modul pleacă, deci butonul primește focusul la curățarea efectului.
  useEffect(() => {
    banda.current?.focus();
    return () => { document.querySelector<HTMLElement>(`[data-fisa="op"][data-operatie="${piesa}/${operatie}"] [data-buton="incrucisari-alege"]`)?.focus(); };
  }, [piesa, operatie]);
  const acum = useRef({ copii, raza, inversate, vedere, onRenunta, gata: (): void => undefined });
  const [refuz, setRefuz] = useState<CheieSimpla | null>(null);
  /** „Gata”: punctele care mai țin o încrucișare intră în operație; dacă piesa nu mai e, ca „Renunță”. */
  const gata = (): void => {
    const s = acum.current;
    const operatii = operatiiCuInversate(doc, piesa, operatie, parametri, inversateDeScris(s.copii, s.inversate, s.raza).puncte);
    if (operatii) setRefuz(onGata(operatii));
    else onRenunta();
  };
  acum.current = { copii, raza, inversate, vedere, onRenunta, gata };

  useEffect(() => {
    const el = radacina.current;
    const cutie = el?.closest('.panza-cutie');
    const panza = cutie?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !cutie || !panza) return undefined;
    let spatiu = false;
    // Pe faza de capturare, pe cutia pânzei: clicul stâng e al modului (nu alege și nu mută piese); spațiul și rotița rămân ale
    // pânzei (mutarea și apropierea vederii).
    const apasa = (e: PointerEvent): void => {
      if (e.target !== panza || e.button !== 0 || spatiu) return;
      e.preventDefault();
      e.stopPropagation();
      const s = acum.current, r = el.getBoundingClientRect(), v = s.vedere;
      const w = { x: (e.clientX - r.left - v.tx) / v.scara, y: (v.ty - (e.clientY - r.top)) / v.scara };
      let best: { readonly c: number; readonly k: number; readonly d: number } | null = null;
      s.copii.forEach((c, ci) => c.incrucisari.forEach((x, k) => {
        const d = Math.hypot(x.punct.x - w.x, x.punct.y - w.y);
        if (!best || d < best.d) best = { c: ci, k, d };
      }));
      const b = best as { readonly c: number; readonly k: number; readonly d: number } | null;
      if (!b || b.d > PRINDERE_PX / v.scara) return;
      const copie = s.copii[b.c];
      if (!copie) return;
      const l = intoarce(copie, b.k, s.inversate, s.raza);
      acum.current.inversate = l;
      setInversate(l);
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.key === ' ') spatiu = e.type === 'keydown';
      if (e.type !== 'keydown') return;
      if (e.key === 'Escape') { e.preventDefault(); acum.current.onRenunta(); return; }
      // Enter e „Gata” doar de pe pânză (nu dintr-un câmp sau de pe un buton, care își au Enter-ul lor).
      const tinta = e.target;
      if (e.key !== 'Enter' || tinta instanceof HTMLInputElement || tinta instanceof HTMLTextAreaElement || tinta instanceof HTMLSelectElement
        || tinta instanceof HTMLButtonElement) return;
      e.preventDefault();
      acum.current.gata();
    };
    cutie.addEventListener('pointerdown', apasa as EventListener, true);
    window.addEventListener('keydown', tasta);
    window.addEventListener('keyup', tasta);
    // Fereastra pierde focusul cu Spațiul ținut (Alt+Tab): ridicarea tastei ajunge în altă parte, deci Spațiul se uită aici, ca
    // la pânză (felia 28.1↑v).
    const uita = (): void => { spatiu = false; };
    window.addEventListener('blur', uita);
    document.addEventListener('visibilitychange', uita);
    return () => {
      cutie.removeEventListener('pointerdown', apasa as EventListener, true);
      window.removeEventListener('keydown', tasta);
      window.removeEventListener('keyup', tasta);
      window.removeEventListener('blur', uita);
      document.removeEventListener('visibilitychange', uita);
    };
  }, []);

  // Pe fiecare copie: care încrucișări sunt întoarse acum.
  const stari = useMemo(() => copii.map((c) => intoarse(c, inversate, raza)), [copii, inversate, raza]);
  const ecran = (p: Punct): Punct => ({ x: vedere.tx + p.x * vedere.scara, y: vedere.ty - p.y * vedere.scara });
  const cate = numarare(copii, inversate, raza);
  const moarte = rez?.ok ? inversateDeScris(copii, inversate, raza).moarte : 0;
  const stare = rez === null ? t('export.incrucisari.mod.calcul')
    : !rez.ok ? rez.motiv
      : cate.total === 0 ? t('export.incrucisari.mod.fara') : '';
  return (
    <div ref={radacina} className="mod-urechi mod-incrucisari" data-testid="mod-incrucisari">
      <svg className="rigle-desen urechi-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true">
        {copii.map((c) => c.cai.map((k, j) => <path key={`${c.instanta}/${j}`} className="urechi-contur" d={drumSvg(k, vedere)} />))}
        {copii.map((c, ci) => c.incrucisari.map((x, k) => {
          const intoarsa = stari[ci]?.[k] === true;
          const sus = intoarsa ? (1 - x.sus) as 0 | 1 : x.sus;
          const p = ecran(x.punct), peste = x.treceri[sus].t, sub = x.treceri[1 - sus as 0 | 1].t;
          return (
            <g key={`${c.instanta}/${k}`} className={intoarsa ? 'incrucisare intoarsa' : 'incrucisare'} data-incrucisare={`${c.instanta}/${k}`}
              data-sus={x.treceri[sus].cale} data-intoarsa={intoarsa ? 'da' : 'nu'}>
              <line className="incrucisare-gol" x1={p.x - sub.x * GOL_PX} y1={p.y + sub.y * GOL_PX} x2={p.x + sub.x * GOL_PX} y2={p.y - sub.y * GOL_PX} />
              <line className="incrucisare-peste" x1={p.x - peste.x * PESTE_PX} y1={p.y + peste.y * PESTE_PX} x2={p.x + peste.x * PESTE_PX}
                y2={p.y - peste.y * PESTE_PX} />
              <circle className="incrucisare-tinta" cx={p.x} cy={p.y} r={PRINDERE_PX} />
            </g>
          );
        }))}
      </svg>
      <div ref={banda} tabIndex={-1} className="banda-urechi insula" role="toolbar" aria-label={t('export.incrucisari.mod.titlu', { nume })} style={loc ?? undefined}>
        <strong>{t('export.incrucisari.mod.titlu', { nume })}</strong>
        <span className="nota">{t('export.incrucisari.mod.ajutor')}</span>
        {rez?.ok && cate.total > 0 && (
          <span data-testid="incrucisari-numar">{t('export.incrucisari.mod.numar', { n: cate.total, m: cate.intoarse })}</span>
        )}
        {moarte > 0 && <span className="nota" data-testid="incrucisari-moarte">{t('export.incrucisari.mod.moarte', { n: moarte })}</span>}
        <span className="motiv-urechi" role="status" data-testid="incrucisari-motiv">{stare}</span>
        {refuz && <span className="motiv-urechi" role="alert" data-testid="incrucisari-refuz">{t(refuz)}</span>}
        <button type="button" data-buton="incrucisari-renunta" onClick={onRenunta}>{t('export.incrucisari.mod.renunta')}</button>
        <button type="button" className="principal" data-buton="incrucisari-gata" disabled={!rez?.ok} onClick={gata}>
          {t('export.incrucisari.mod.gata')}
        </button>
      </div>
    </div>
  );
}
