import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type KeyboardEvent as TastaReact, type ReactNode } from 'react';
import { seteazaManerMeniu } from '../ui/tasteMeniu.ts';
import { createPortal } from 'react-dom';
import '../i18n/carcasa.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { limba, t } from '../i18n/t.ts';
import type { ElementPaleta } from '../ui/Paleta.tsx';
import type { Semnal } from '../ui/CipuriVedere.tsx';
import { zoomProcente } from '../ui/zoom.ts';
import { useLimba } from '../ui/useLimba.ts';
import { tastaActiunii } from '../ui/scurtaturi.ts';
import { MENIURI_CLASIC } from '../ui/aranjamentClasic.ts';
import type { IdStrat } from './straturiRol.ts';
import type { Document } from '../model/document.ts';
import { durata } from '../ui/durata.ts';
import '../i18n/traseu.ts';
import { randuriTrasee, type TraseuFila } from './traseeFila.ts';
import { incarcaMeniuFoaie, type ActiuniFoi, type FoaieLista } from '../ui/ListaVectori.tsx';
import { aratata, rotireDinText, scalareDinMarime, type DinContext } from './contextClasic.ts';
import { CONTINUT_MENIURI, LIPSA, LITERE_MENIURI, RAND_MANUAL, type RandMeniu } from './meniuriClasic.ts';
import './baraMeniuri.css';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/**
 * Bara de meniuri a Clasicului (ADR 0254 §2, felia 28.2↑-3), pusă de modulul editării în locul `meniuri` al aranjamentului,
 * peste numele scheletului (aceeași mărime, deci nimic nu se mută). Fiecare rând e o acțiune a registrului, cu eticheta,
 * starea, motivul și tasta ei (aceleași elemente ca paleta), rulată prin ușa carcasei (`executa`).
 *
 * Tastatura, ca în programele de birou: Alt + litera deschide un meniu, F10 duce focusul pe bară, săgețile trec între meniuri
 * și rânduri (dreapta deschide un submeniu, stânga îl închide), Enter rulează, Escape închide și întoarce focusul.
 */
export type PropsBaraMeniuri = {
  readonly tinta: HTMLElement;
  /** Acțiunile registrelor, cu starea de acum (aceeași listă ca a paletei). */
  readonly elemente: () => readonly ElementPaleta[];
  /** Ușa acțiunilor carcasei. */
  readonly executa: (id: string) => unknown;
  /** Manualul (F1), din modulul editării. */
  readonly manual: () => void;
};

/** Treptele zoomului din bara de stare (felia 28.2↑-4), în procente. */
export const TREPTE_ZOOM = [10, 25, 50, 75, 100, 150, 200, 400] as const;

/**
 * Zoomul ca listă, în bara de stare a Clasicului (ADR 0254 §2, felia 28.2↑-4): zoomul de acum (pus întâi dacă nu e o treaptă;
 * cu o zecimală când rotunjit ar da o treaptă, ca acea treaptă să rămână de ales, felia 28.2↑-21), treptele și „Toată foaia”. O treaptă aleasă cere un zoom relativ în jurul mijlocului zonei libere, ca
 * „Mărește”; „Toată foaia” e acțiunea „Arată toată foaia”.
 */
export function ZoomLista(p: { readonly tinta: HTMLElement; readonly scara: Semnal<number | null>; readonly zoomLa: (factor: number) => void; readonly executa: (id: string) => unknown }): ReactNode {
  useLimba();
  const s = useSyncExternalStore(p.scara.asculta, p.scara.citeste);
  if (s === null) return null;
  const exact = zoomProcente(s);
  const treapta = TREPTE_ZOOM.find((z) => Math.abs(z - exact) < 0.05);
  const intreg = Math.round(exact);
  const peTreapta = (TREPTE_ZOOM as readonly number[]).includes(intreg);
  const textAcum = peTreapta ? (Math.round(exact * 10) / 10).toLocaleString(limba() === 'ro' ? 'ro-RO' : 'en-US') : String(intreg);
  return createPortal(
    <select className="zoom-lista" data-clasic="zoom" aria-label={t('clasic.zoom')} title={t('stare.zoom.titlu')} value={treapta === undefined ? 'acum' : String(treapta)}
      onChange={(e) => {
        const v = e.target.value;
        if (v === 'foaia') p.executa('vedere.potriveste');
        else if (v !== 'acum') p.zoomLa(Number(v) / exact);
      }}>
      {treapta === undefined ? <option value="acum">{t('clasic.zoom.treapta', { p: textAcum })}</option> : null}
      {TREPTE_ZOOM.map((z) => <option key={z} value={String(z)}>{t('clasic.zoom.treapta', { p: z })}</option>)}
      <option value="foaia">{t('clasic.zoom.foaia')}</option>
    </select>,
    p.tinta,
  );
}

type Rand = { readonly id: string; readonly nume: string; readonly tasta: string | undefined; readonly motiv: string | null };
type Linie = Rand | '-' | { readonly sub: string; readonly nume: string; readonly randuri: readonly (Rand | '-')[] };

/** Rândurile unui meniu, din registru: un rând lipsă din registru apare oprit doar dacă `LIPSA` îl știe, altfel nu apare. */
function linii(randuri: readonly RandMeniu[], dupaId: ReadonlyMap<string, ElementPaleta>): Linie[] {
  const unul = (id: string): Rand | null => {
    if (id === RAND_MANUAL) return { id, nume: t('clasic.rand.manual'), tasta: 'F1', motiv: null };
    const e = dupaId.get(id);
    if (e) {
      const nume = e.nume === undefined ? t(e.eticheta) : t(e.eticheta, { nume: e.nume });
      // Tasta din registru sau, ca în paletă, din tabelul scurtăturilor (felia 28.2↑-12).
      return { id, nume, tasta: e.tasta ?? tastaActiunii(id), motiv: e.stare.ok ? null : t(e.stare.motiv) };
    }
    const l = LIPSA[id];
    return l ? { id, nume: t(l.eticheta), tasta: undefined, motiv: t(l.motiv) } : null;
  };
  const curat = <T,>(xs: readonly (T | '-')[]): (T | '-')[] => xs.filter((x, k, a) => x !== '-' || (k > 0 && k < a.length - 1 && a[k - 1] !== '-'));
  const r: Linie[] = [];
  for (const x of randuri) {
    if (x === '-') r.push('-');
    else if (typeof x === 'string') {
      const u = unul(x);
      if (u) r.push(u);
    }
    else {
      const sub = curat(x.randuri.map((y) => (y === '-' ? '-' : unul(y))).filter((y): y is Rand | '-' => y !== null));
      if (sub.some((y) => y !== '-')) r.push({ sub: x.sub, nume: t(x.sub), randuri: sub });
    }
  }
  return curat(r);
}

/** Locul unui meniu deschis, fix pe ecran: sub titlul lui, sau, la un submeniu, în dreapta rândului (în fereastră). */
function pozitie(el: HTMLElement | null | undefined, unde: 'jos' | 'dreapta'): { left: number; top: number } | undefined {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  return unde === 'jos' ? { left: Math.max(0, r.left), top: r.bottom } : { left: Math.min(r.right, window.innerWidth - 224), top: r.top };
}

/** Ce citesc titlurile și meniurile dintr-o tastă: la fel dintr-un eveniment React și dintr-unul al ferestrei. */
interface TastaMeniu { readonly key: string; preventDefault(): void; stopPropagation(): void }

const focusabile = (m: HTMLElement | null): HTMLElement[] => (m ? [...m.querySelectorAll<HTMLElement>(':scope > [role="menuitem"]')] : []);

export function BaraMeniuri(p: PropsBaraMeniuri): ReactNode {
  useLimba();
  const [deschis, setDeschis] = useState<number | null>(null);
  const deschisRef = useRef(deschis);
  deschisRef.current = deschis;
  const [sub, setSub] = useState<string | null>(null);
  const subRef = useRef(sub);
  subRef.current = sub;
  const bara = useRef<HTMLDivElement>(null);
  const meniu = useRef<HTMLDivElement>(null);
  const submeniu = useRef<HTMLDivElement>(null);
  /** Unde se întoarce focusul după Escape (sau după F10 fără alegere). */
  const inapoi = useRef<Element | null>(null);
  /** Primul rând primește focusul la deschiderea cu tastatura; cu mausul, rămâne pe titlu. */
  const focusPrimul = useRef<'meniu' | 'sub' | null>(null);
  const acum = useRef(p);
  acum.current = p;

  const titluri = (): HTMLElement[] => (bara.current ? [...bara.current.querySelectorAll<HTMLElement>(':scope > [role="menuitem"]')] : []);
  const inchide = (focusTitlu: boolean): void => {
    const k = deschis;
    setDeschis(null);
    setSub(null);
    if (focusTitlu && k !== null) titluri()[k]?.focus();
  };
  // Focusul pe primul rând al meniului k, deschis din tastatură. Dacă meniul e deja deschis, fără submeniu, starea nu se
  // schimbă și efectul de mai jos nu rulează: focusul se pune acum, nu rămâne o cerere agățată (recenzia lui 28.2↑-18).
  const cuPrimulRand = (k: number): void => {
    if (deschisRef.current === k && subRef.current === null && meniu.current) {
      focusPrimul.current = null;
      focusabile(meniu.current)[0]?.focus();
    }
    else focusPrimul.current = 'meniu';
  };
  const deschide = (k: number, cuTastatura: boolean): void => {
    if (deschis === null && !inapoi.current) inapoi.current = document.activeElement;
    if (cuTastatura) cuPrimulRand(k);
    else focusPrimul.current = null;
    setDeschis(k);
    setSub(null);
    // Cu mausul, focusul merge pe titlul meniului: nu cade pe `body` când rândul focusat al meniului de dinainte dispare,
    // iar în Safari, unde un clic nu focusează butonul, meniul deschis are tot focusul în bară (recenzia lui 28.2↑-13).
    if (!cuTastatura) titluri()[k]?.focus();
  };
  const ruleaza = (id: string): void => {
    setDeschis(null);
    setSub(null);
    const tinta = inapoi.current;
    inapoi.current = null;
    // Focusul se întoarce unde era înaintea meniului; deschis cu mausul, „unde era” e chiar titlul (focusat de clic), deci
    // focusul pleacă de pe bară, înapoi pe pagină, unde ascultă tastele desenului (felia 28.2↑-12).
    if (tinta instanceof HTMLElement && tinta.isConnected && !bara.current?.contains(tinta)) tinta.focus();
    else if (document.activeElement instanceof HTMLElement && bara.current?.contains(document.activeElement)) document.activeElement.blur();
    // După închidere: ca la paletă, acțiunea rulează cu meniul plecat (o fereastră a ei își ia focusul).
    setTimeout(() => {
      if (id === RAND_MANUAL) acum.current.manual();
      else acum.current.executa(id);
    }, 0);
  };

  // Cât un meniu e deschis, orice tastă vine întâi aici, înaintea uneltelor (ascultătorul din `tasteMeniu.ts`, pus la pornire;
  // recenzia lui 28.2↑-17): cu focusul pe pagină, e tasta titlului meniului deschis (focusul merge pe el); în bară și în
  // meniuri, a titlului sau a rândului. Tastele ținute (Shift, Ctrl, Alt) rămân ale desenului (lipirea, ancora); o scurtătură
  // cu Ctrl închide meniul și merge mai departe ca fără el (paleta, anularea căii Pen). Enter și Space pe un rând își fac
  // treaba lor (clicul butonului): tasta nu mai ajunge la unelte, dar nu e oprită pentru browser.
  const tastaDeschis = useRef<(e: KeyboardEvent) => void>(() => undefined);
  tastaDeschis.current = (e: KeyboardEvent): void => {
    const k = deschisRef.current;
    if (k === null || !bara.current || bara.current.closest('[inert]') || bara.current.offsetParent === null) return;
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    const inauntru = (n: unknown): boolean =>
      n instanceof Node && (bara.current?.contains(n) === true || meniu.current?.contains(n) === true || submeniu.current?.contains(n) === true);
    const f = document.activeElement;
    if (e.ctrlKey || e.metaKey) {
      setDeschis(null);
      setSub(null);
      const tinta = inapoi.current;
      inapoi.current = null;
      if (tinta instanceof HTMLElement && tinta.isConnected && !inauntru(tinta)) tinta.focus();
      // `body.focus()` nu face nimic (locul de întoarcere după un meniu deschis de pe pagină, sau cu un clic ca în Safari):
      // dacă focusul a rămas în bară sau în meniu, iese de tot, ca garda Pen-ului să lase anularea căii.
      const ramas = document.activeElement;
      if (ramas instanceof HTMLElement && inauntru(ramas)) ramas.blur();
      return;
    }
    e.stopImmediatePropagation();
    // Tasta nu mai ajunge la `focusInapoi` (pe `document`): îi spunem că rândul s-a ales din tastatură (recenzia lui
    // 28.1↑v-6). Un eveniment, nu un import: bara și modulul editării sunt bucăți separate, iar pornirea nu crește. Numele
    // e și în `focusInapoi.ts` (`TASTA_MENIU`).
    document.dispatchEvent(new Event('cncvs2-tasta-meniu'));
    if (e.key === 'F10' && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      setDeschis(null);
      setSub(null);
      titluri()[0]?.focus();
      return;
    }
    if (e.altKey) {
      const j = LITERE_MENIURI.indexOf(e.key.toLowerCase());
      if (j < 0 || e.shiftKey) return;
      e.preventDefault();
      cuPrimulRand(j);
      setDeschis(j);
      setSub(null);
      return;
    }
    if (f instanceof Node && submeniu.current?.contains(f)) inMeniu(e, true);
    else if (f instanceof Node && meniu.current?.contains(f)) inMeniu(e, false);
    else {
      const j = f instanceof HTMLElement ? titluri().indexOf(f) : -1;
      peBara(e, j < 0 ? k : j);
    }
  };

  // Cât un meniu e deschis, se închide doar la evenimente explicite (recenzia lui 28.2↑-16): (a) apăsarea în afara barei și a
  // meniurilor (`apasa`, mai jos); (b) focusul venit pe un element din afara lor (un dialog, paleta, un câmp), nu focusul
  // căzut pe pagină (blur-ul WebKit la `mousedown`, clicul pe un separator); fereastra browserului care pierde focusul;
  // (c) Escape, din mânerul pus la pornire (`tasteMeniu.ts`), oricare ar fi focusul în pagină; (d) un rând ales (`ruleaza`).
  useEffect(() => {
    if (deschis === null) return;
    const inauntru = (n: unknown): boolean =>
      n instanceof Node && (bara.current?.contains(n) === true || meniu.current?.contains(n) === true || submeniu.current?.contains(n) === true);
    const inchideAcum = (): void => {
      setDeschis(null);
      setSub(null);
      inapoi.current = null;
    };
    // (b) după `focusin`, nu după `relatedTarget`: la paletă, aplicația devine întâi inertă (focusul cade pe pagină, fără
    // `relatedTarget`), abia apoi câmpul paletei ia focusul; de pe pagină nu pleacă niciun `focusout`.
    const vine = (e: FocusEvent): void => {
      if (e.target instanceof Element && !inauntru(e.target)) inchideAcum();
    };
    document.addEventListener('focusin', vine, true);
    window.addEventListener('blur', inchideAcum);
    seteazaManerMeniu((e) => { tastaDeschis.current(e); });
    return () => {
      document.removeEventListener('focusin', vine, true);
      window.removeEventListener('blur', inchideAcum);
      seteazaManerMeniu(null);
    };
  }, [deschis]);

  // Focusul pe primul rând, după deschiderea cu tastatura (meniul sau submeniul abia randat).
  useEffect(() => {
    if (focusPrimul.current === 'meniu' && deschis !== null) focusabile(meniu.current)[0]?.focus();
    if (focusPrimul.current === 'sub' && sub !== null) focusabile(submeniu.current)[0]?.focus();
    focusPrimul.current = null;
  }, [deschis, sub]);

  // Alt + litera și F10, de oriunde (nu dintr-un dialog și nu cât aplicația e inertă); un clic în afara barei o închide.
  useEffect(() => {
    const tasta = (e: KeyboardEvent): void => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || !bara.current || bara.current.closest('[inert]') || bara.current.offsetParent === null) return;
      if (e.key === 'F10' && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        if (!inapoi.current) inapoi.current = document.activeElement;
        setDeschis(null);
        titluri()[0]?.focus();
        return;
      }
      if (!e.altKey || e.shiftKey) return;
      const k = LITERE_MENIURI.indexOf(e.key.toLowerCase());
      if (k < 0) return;
      e.preventDefault();
      if (!inapoi.current) inapoi.current = document.activeElement;
      cuPrimulRand(k);
      setDeschis(k);
      setSub(null);
    };
    const apasa = (e: PointerEvent): void => {
      const t = e.target;
      if (bara.current && t instanceof Node && !bara.current.contains(t) && !meniu.current?.contains(t) && !submeniu.current?.contains(t)) {
        setDeschis(null);
        setSub(null);
        inapoi.current = null;
      }
    };
    window.addEventListener('keydown', tasta);
    document.addEventListener('pointerdown', apasa, true);
    return () => {
      window.removeEventListener('keydown', tasta);
      document.removeEventListener('pointerdown', apasa, true);
    };
  }, []);

  const peBara = (e: TastaMeniu, k: number): void => {
    const n = MENIURI_CLASIC.length;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const j = (k + (e.key === 'ArrowRight' ? 1 : n - 1)) % n;
      titluri()[j]?.focus();
      if (deschis !== null) deschide(j, false);
    }
    else if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      deschide(k, true);
    }
    else if (e.key === 'Escape') {
      e.preventDefault();
      if (deschis !== null) inchide(true);
      else {
        const tinta = inapoi.current;
        inapoi.current = null;
        // Deschis cu mausul, „unde era” e chiar titlul (focusat de clic): atunci focusul pleacă de pe bară, ca la `ruleaza`.
        if (tinta instanceof HTMLElement && tinta.isConnected && !bara.current?.contains(tinta)) tinta.focus();
        else titluri()[k]?.blur();
      }
    }
  };
  /** Săgețile, Escape și Tab într-un meniu (sau submeniu). */
  const inMeniu = (e: TastaMeniu, esteSub: boolean): void => {
    // Submeniul stă în meniu: tastele lui nu mai ajung la meniu.
    if (esteSub) e.stopPropagation();
    const lista = focusabile(esteSub ? submeniu.current : meniu.current);
    const k = lista.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      const j = k < 0 ? 0 : (k + (e.key === 'ArrowDown' ? 1 : lista.length - 1)) % lista.length;
      lista[j]?.focus();
    }
    else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (esteSub) {
        const s = sub;
        setSub(null);
        meniu.current?.querySelector<HTMLElement>(`[data-sub="${s ?? ''}"]`)?.focus();
      }
      else inchide(true);
    }
    else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      if (esteSub) {
        const s = sub;
        setSub(null);
        meniu.current?.querySelector<HTMLElement>(`[data-sub="${s ?? ''}"]`)?.focus();
      }
      else if (deschis !== null) {
        const j = (deschis + MENIURI_CLASIC.length - 1) % MENIURI_CLASIC.length;
        titluri()[j]?.focus();
        deschide(j, true);
      }
    }
    else if (e.key === 'ArrowRight' && !esteSub) {
      e.preventDefault();
      const el = document.activeElement;
      if (el instanceof HTMLElement && el.dataset['sub']) {
        setSub(el.dataset['sub']);
        focusPrimul.current = 'sub';
      }
      else if (deschis !== null) {
        const j = (deschis + 1) % MENIURI_CLASIC.length;
        titluri()[j]?.focus();
        deschide(j, true);
      }
    }
    else if (e.key === 'Tab') inchide(false);
  };

  const randButon = (r: Rand, peDeasupra?: () => void): ReactNode => (
    <button key={r.id} type="button" role="menuitem" data-actiune={r.id} aria-disabled={r.motiv !== null}
      title={r.motiv ?? undefined} {...(r.tasta ? { 'aria-keyshortcuts': r.tasta } : {})} onPointerEnter={(e) => { e.currentTarget.focus(); peDeasupra?.(); }}
      onClick={() => { if (r.motiv === null) ruleaza(r.id); }}>
      <span className="meniu-nume">{r.nume}</span>
      {r.motiv !== null ? <span className="meniu-motiv">{r.motiv}</span> : r.tasta && <kbd>{r.tasta}</kbd>}
    </button>
  );

  const dupaId = deschis === null ? null : new Map(p.elemente().map((e) => [e.id, e]));
  const cheie = deschis === null ? null : MENIURI_CLASIC[deschis];
  const liniiDeschise = cheie && dupaId ? linii(CONTINUT_MENIURI[cheie], dupaId) : [];

  return createPortal(
    <div ref={bara} className="bara-meniuri" role="menubar" aria-label={t('clasic.bara')}>
      {MENIURI_CLASIC.map((m, k) => (
        <button key={m} type="button" role="menuitem" aria-haspopup="menu" aria-expanded={deschis === k} data-meniu={m}
          aria-keyshortcuts={`Alt+${(LITERE_MENIURI[k] ?? '').toUpperCase()}`} tabIndex={k === 0 ? 0 : -1}
          onClick={() => { if (deschis === k) inchide(false); else deschide(k, false); }}
          onPointerEnter={() => { if (deschis !== null && deschis !== k) deschide(k, false); }}
          onKeyDown={(e) => { peBara(e, k); }}>
          {t(m)}
        </button>
      ))}
      {cheie && dupaId && createPortal(
        <>
          {/* Fundalul ia apăsarea din afara meniului înaintea gesturilor pânzei (ele ascultă pe `window`, la captură); începe sub
              bara de meniuri, deci mausul trece liber între titluri. Meniurile stau pe `body`: în locul lor ar fi sub bara de context. */}
          <div className="meniu-fundal" aria-hidden="true" style={{ top: bara.current?.getBoundingClientRect().bottom ?? 0 }}
            onPointerDown={(e) => { e.preventDefault(); inchide(false); inapoi.current = null; }} />
          <div ref={meniu} className="meniu-clasic" role="menu" aria-label={t(cheie)} data-meniu-deschis={cheie}
          style={pozitie(titluri()[deschis ?? 0], 'jos')} onKeyDown={(e) => { inMeniu(e, false); }}>
          {liniiDeschise.map((l, k) => {
            if (l === '-') return <div key={`-${k}`} role="separator" className="meniu-separator" />;
            if ('sub' in l) {
              return (
                <button key={l.sub} type="button" role="menuitem" aria-haspopup="menu" aria-expanded={sub === l.sub} data-sub={l.sub}
                  onClick={() => { setSub(sub === l.sub ? null : l.sub); }} onPointerEnter={(e) => { e.currentTarget.focus(); setSub(l.sub); }}>
                  <span className="meniu-nume">{l.nume}</span><span aria-hidden="true">›</span>
                </button>
              );
            }
            return randButon(l, () => { setSub(null); });
          })}
          {(() => {
            const s = liniiDeschise.find((l): l is Extract<Linie, { sub: string }> => typeof l === 'object' && 'sub' in l && l.sub === sub);
            if (!s) return null;
            const titlu = meniu.current?.querySelector<HTMLElement>(`[data-sub="${s.sub}"]`);
            return (
              <div ref={submeniu} className="meniu-clasic submeniu" role="menu" aria-label={s.nume} style={pozitie(titlu, 'dreapta')}
                onKeyDown={(e) => { inMeniu(e, true); }}>
                {s.randuri.map((r, k) => (r === '-' ? <div key={`-${k}`} role="separator" className="meniu-separator" /> : randButon(r)))}
              </div>
            );
          })()}
        </div>
        </>,
        document.body,
      )}
    </div>,
    p.tinta,
  );
}

/** Un strat al filei Vectori: felul tăieturii și câte instanțe are pe foaia activă. */
export type StratFila = { readonly id: IdStrat; readonly n: number };

/** Culoarea fiecărui strat, ca pastilă lângă nume (doar în panou: pânza nu-și schimbă culorile). */
const CULOARE_STRAT: { readonly [S in IdStrat]: string } = {
  exterior: '#0a7d53', interior: '#1f8a3a', 'pe-linie': '#6b7280', stanga: '#8a5a00', dreapta: '#a0522d', buzunar: '#0f8c7a',
  gaurire: '#1f5fbf', vcarve: '#6d3fc0', tesire: '#b0306a', textura: '#7a6a00', degrosare: '#4b5563', finisare: '#374151',
  fara: '#c25e00',
};

/**
 * Filele docului din dreapta ale Clasicului (ADR 0254, felia 28.2↑-38), puse de modulul editării în panoul proprietăților:
 * Proprietăți (grila de azi) și Unealta (opțiunile uneltei alese, date de editare ca `unealta`). Fila aleasă e a editării
 * (o acțiune ca înclinarea o poate deschide) și stă pe panou (`data-fila`), iar CSS-ul ascunde grila cât e aleasă Unealta.
 */
export function FileDreapta(p: {
  readonly tinta: HTMLElement;
  readonly fila: 'proprietati' | 'unealta';
  readonly onFila: (f: 'proprietati' | 'unealta') => void;
  readonly unealta: ReactNode;
  /** Escape pe file sau în fila Unealta: închide panoul deschis acolo (înclinarea), dacă e unul (felia 28.2↑-49). */
  readonly onEscape?: (() => void) | undefined;
}): ReactNode {
  useLimba();
  // Escape din file sau din fila Unealta: dacă fila se schimbă după el (înclinarea închisă, o unealtă fără opțiuni), focusul
  // trece pe fila aleasă, nu rămâne pe cea nealeasă (`tabindex=-1`) sau pe pagină (felia 28.2↑-50).
  const dupaEscape = useRef(false);
  const escape = (e: TastaReact<HTMLElement>): void => {
    if (e.key !== 'Escape' || !p.onEscape || e.defaultPrevented) return;
    e.preventDefault();
    dupaEscape.current = true;
    p.onEscape();
    // Dacă fila nu se schimbă (Transformarea își păstrează fila), semnul nu rămâne pentru o schimbare de mai târziu.
    requestAnimationFrame(() => { dupaEscape.current = false; });
  };
  useEffect(() => {
    if (!dupaEscape.current) return;
    dupaEscape.current = false;
    p.tinta.querySelector<HTMLElement>(`[data-fila-dreapta="${p.fila}"]`)?.focus();
  }, [p.tinta, p.fila]);
  useEffect(() => {
    p.tinta.dataset['fila'] = p.fila;
    return () => { delete p.tinta.dataset['fila']; };
  }, [p.tinta, p.fila]);
  const tasta = (e: TastaReact<HTMLButtonElement>): void => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const urm = p.fila === 'proprietati' ? 'unealta' : 'proprietati';
    p.onFila(urm);
    e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-fila-dreapta="${urm}"]`)?.focus();
  };
  const propsFila = (f: 'proprietati' | 'unealta') => ({
    type: 'button' as const, role: 'tab', 'data-fila-dreapta': f, 'aria-selected': p.fila === f,
    'aria-controls': f === 'unealta' ? 'panou-unealta' : undefined, tabIndex: p.fila === f ? 0 : -1,
    onClick: () => { p.onFila(f); }, onKeyDown: tasta,
  });
  return createPortal(
    <>
      <div className="file-stanga file-dreapta" role="tablist" aria-label={t('clasic.file-dreapta')} onKeyDown={escape}>
        <button {...propsFila('proprietati')} data-buton="fila-proprietati">{t('clasic.fila.proprietati')}</button>
        <button {...propsFila('unealta')} data-buton="fila-unealta">{t('clasic.fila.unealta')}</button>
      </div>
      {p.fila === 'unealta' ? (
        <section className="straturi-ecran fila-unealta" id="panou-unealta" role="tabpanel" aria-label={t('clasic.fila.unealta')} data-testid="fila-unealta"
          onKeyDown={escape}>
          {p.unealta}
        </section>
      ) : null}
    </>,
    p.tinta,
  );
}

/**
 * Filele docului din stânga ale Clasicului (ADR 0254 §2, felia 28.2↑-14), puse de modulul editării în panoul listei:
 * Proiect (arborele de azi) și Vectori (straturile foii active după rol, cu ochiul și lacătul doar pe ecran). Fila aleasă
 * stă pe panou (`data-fila`), iar CSS-ul ascunde arborele cât e aleasă Vectori. Strâns, panoul nu-și arată filele.
 */
export function FileStanga(p: {
  readonly tinta: HTMLElement;
  readonly straturi: readonly StratFila[];
  readonly ascunse: ReadonlySet<IdStrat>;
  readonly blocate: ReadonlySet<IdStrat>;
  readonly onAscunde: (id: IdStrat) => void;
  readonly onBlocheaza: (id: IdStrat) => void;
  /** Fila Trasee (felia 28.2↑-29): documentul și foaia activă, pentru numele rândurilor. */
  readonly doc: Document;
  readonly indexFoaie: number;
  readonly traseu: TraseuFila;
  /** O acțiune a registrului (Arată traseul, Animează), din butoanele filei Trasee. */
  readonly onActiune: (id: string) => void;
  /** Clicul pe un rând al filei Trasee alege instanța lui. */
  readonly onAlege: (instanta: string) => void;
}): ReactNode {
  const lb = useLimba();
  const [fila, setFila] = useState<'proiect' | 'vectori' | 'trasee'>('proiect');
  const traseu = p.traseu;
  useEffect(() => {
    p.tinta.dataset['fila'] = fila;
    return () => { delete p.tinta.dataset['fila']; };
  }, [p.tinta, fila]);
  const file = ['proiect', 'vectori', 'trasee'] as const;
  const tasta = (e: TastaReact<HTMLButtonElement>): void => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const urm = file[(file.indexOf(fila) + (e.key === 'ArrowRight' ? 1 : file.length - 1)) % file.length] ?? 'proiect';
    setFila(urm);
    e.currentTarget.parentElement?.querySelector<HTMLElement>(`[data-fila-stanga="${urm}"]`)?.focus();
  };
  const propsFila = (f: (typeof file)[number]) => ({
    type: 'button' as const, role: 'tab', 'data-fila-stanga': f, 'aria-selected': fila === f,
    'aria-controls': f === 'proiect' ? undefined : `panou-${f}`, tabIndex: fila === f ? 0 : -1,
    onClick: () => { setFila(f); }, onKeyDown: tasta,
  });
  return createPortal(
    <>
      <div className="file-stanga" role="tablist" aria-label={t('clasic.file')}>
        {/* Numele fiecărei file e scris literal (`data-buton`), ca utilizarea să numească clicul (recenzia lui -29). */}
        <button {...propsFila('proiect')} data-buton="fila-proiect">{t('clasic.fila.proiect')}</button>
        <button {...propsFila('vectori')} data-buton="fila-vectori">{t('clasic.fila.vectori')}</button>
        <button {...propsFila('trasee')} data-buton="fila-trasee">{t('clasic.fila.trasee')}</button>
      </div>
      {fila === 'vectori' ? (
        <section className="straturi-ecran" id="panou-vectori" role="tabpanel" aria-label={t('clasic.fila.vectori')} data-testid="straturi-ecran">
          <h2>{t('clasic.straturi.titlu')}</h2>
          {p.straturi.length === 0 ? <p className="straturi-gol">{t('clasic.straturi.gol')}</p> : (
            <table>
              <tbody>
                {p.straturi.map((s) => {
                  const nume = t(`clasic.strat.${s.id}`);
                  return (
                    <tr key={s.id} data-strat={s.id} data-ascuns={p.ascunse.has(s.id)} data-blocat={p.blocate.has(s.id)}>
                      <td><span className="pastila-strat" style={{ background: CULOARE_STRAT[s.id] }} /></td>
                      <th scope="row">{nume}</th>
                      <td className="nr-strat">{t('clasic.strat.n', { n: s.n })}</td>
                      <td>
                        <button type="button" data-strat-ochi={s.id} aria-pressed={!p.ascunse.has(s.id)} aria-label={t('clasic.strat.arata', { nume })}
                          title={t('clasic.strat.arata', { nume })} onClick={() => { p.onAscunde(s.id); }}>
                          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                            <path d="M2.5 10s3-5.5 7.5-5.5S17.5 10 17.5 10 14.5 15.5 10 15.5 2.5 10 2.5 10z" /><circle cx="10" cy="10" r="2.2" />
                            {p.ascunse.has(s.id) ? <path d="M3 17L17 3" /> : null}
                          </svg>
                        </button>
                      </td>
                      <td>
                        <button type="button" data-strat-lacat={s.id} aria-pressed={p.blocate.has(s.id)} aria-label={t('clasic.strat.blocheaza', { nume })}
                          title={t('clasic.strat.blocheaza', { nume })} onClick={() => { p.onBlocheaza(s.id); }}>
                          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                            <rect x="4.5" y="9" width="11" height="8" rx="1.5" />
                            <path d={p.blocate.has(s.id) ? 'M7 9V6.5a3 3 0 016 0V9' : 'M7 9V6.5a3 3 0 015.8-1'} />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <p className="straturi-nota">{t('clasic.straturi.nota')}</p>
        </section>
      ) : null}
      {fila === 'trasee' ? (
        <section className="straturi-ecran trasee-ecran" id="panou-trasee" role="tabpanel" aria-label={t('clasic.fila.trasee')} data-testid="trasee-ecran" data-stare={traseu.stare}>
          <h2>{t('clasic.trasee.titlu')}</h2>
          {traseu.stare === 'ascuns' ? (
            <>
              <p className="straturi-gol">{t('clasic.trasee.ascuns')}</p>
              <button type="button" className="trasee-buton" data-trasee-arata onClick={() => { p.onActiune('vedere.traseu'); }}>{t('clasic.trasee.arata')}</button>
            </>
          ) : traseu.stare === 'calcul' ? <p className="straturi-gol" role="status">{t('clasic.trasee.calcul')}</p>
            : traseu.stare === 'refuz' ? <p className="straturi-gol trasee-refuz" role="status">{t('clasic.trasee.refuz', { motiv: traseu.motiv })}</p>
              : !traseu.r.ok ? <p className="straturi-gol trasee-refuz" role="status">{t('clasic.trasee.fara-timp', { motiv: traseu.r.motiv })}</p>
                : (
                  <>
                    <table className="trasee-ordine">
                      <tbody>
                        {randuriTrasee(p.doc, p.indexFoaie, traseu.r.peOperatie).map((r, k) => (
                          <tr key={r.cheie} data-trasee-rand={r.cheie}>
                            <td className="nr-strat">{k + 1}</td>
                            <td><span className="pastila-strat" style={{ background: CULOARE_STRAT[r.fel] }} /></td>
                            <th scope="row">
                              {r.instanta === null ? <span title={r.nume}>{r.nume}</span> : (
                                <button type="button" className="trasee-alege" title={r.nume} onClick={() => { if (r.instanta !== null) p.onAlege(r.instanta); }}>{r.nume}</button>
                              )}
                              <span className="trasee-fel">{t(`clasic.strat.${r.fel}`)}</span>
                            </th>
                            <td className="nr-strat">{durata(r.secunde, lb)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr data-trasee-total>
                          <td colSpan={3}>{t('clasic.trasee.total')}</td>
                          <td className="nr-strat">{durata(traseu.r.total.secunde, lb)}</td>
                        </tr>
                      </tfoot>
                    </table>
                    <h3>{t('clasic.trasee.freze')}</h3>
                    <ul className="trasee-freze">
                      {traseu.r.peScula.map((f) => (
                        <li key={f.numar} data-trasee-freza={f.numar}>
                          <span>{t('clasic.trasee.freza', { numar: f.numar, nume: f.nume })}</span>
                          <span className="nr-strat">{durata(f.secunde, lb)}</span>
                        </li>
                      ))}
                    </ul>
                    {traseu.r.opriri > 0 ? <p className="straturi-nota">{t('clasic.trasee.opriri', { n: traseu.r.opriri })}</p> : null}
                    <button type="button" className="trasee-buton" data-trasee-animeaza onClick={() => { p.onActiune('trasee.animeaza'); }}>{t('clasic.trasee.animeaza')}</button>
                  </>
                )}
        </section>
      ) : null}
    </>,
    p.tinta,
  );
}

/** Meniul unei foi (ADR 0210 §1), același ca în listă și sub foaia de pe pânză: la cerere, la primul clic dreapta pe o filă. */
const MeniuFoaie = lazy(() => incarcaMeniuFoaie().then((m) => ({ default: m.MeniuFoaie }), () => ({ default: () => null })));

/**
 * Filele foilor ale Clasicului (ADR 0254, felia 28.2↑-15), sub pânză, ca foile unui tabel: o filă pe foaie, cu numele ei (și
 * mărimea, materialul și piesele în sfat); clicul face foaia activă; clic dreapta (sau tasta Meniu, Shift+F10) dă meniul foii,
 * cu aceleași rânduri ca în listă; „+” adaugă o foaie. Săgețile, Home și End trec între file, ca în orice listă de file. Într-o
 * filă care doar citește (`actiuni` null) rămân doar filele. Prea multe pentru lățime: rândul se derulează, cu fila activă la vedere.
 */
export function FileFoi(p: {
  readonly tinta: HTMLElement; readonly foi: readonly FoaieLista[]; readonly onActiveaza: (id: string) => void; readonly actiuni: ActiuniFoi | null;
}): ReactNode {
  useLimba();
  const rand = useRef<HTMLDivElement>(null);
  const cutieMeniu = useRef<HTMLDivElement>(null);
  // Meniul deschis: foaia lui și locul filei (stânga ei în locul filelor), ca meniul să iasă deasupra ei.
  const [meniu, setMeniu] = useState<{ readonly id: string; readonly x: number } | null>(null);
  const activa = p.foi.find((f) => f.activa)?.id ?? null;
  // Fila activă rămâne la vedere când rândul se derulează (fără `scrollIntoView`: ar putea derula și grila aplicației).
  useEffect(() => {
    const r = rand.current;
    const b = activa === null ? null : r?.querySelector<HTMLElement>(`[data-fila-foaie="${CSS.escape(activa)}"]`);
    if (!r || !b) return;
    if (b.offsetLeft < r.scrollLeft) r.scrollLeft = b.offsetLeft;
    else if (b.offsetLeft + b.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollLeft = b.offsetLeft + b.offsetWidth - r.clientWidth;
  }, [activa, p.foi.length]);
  // Meniul nu iese din locul filelor nici la dreapta (felia 28.2↑-32): la o filă spre capăt, se mută spre stânga cât e lat.
  // Meniul vine la cerere, deci lățimea lui sosește după prima așezare: o urmărește un ResizeObserver.
  useLayoutEffect(() => {
    const el = cutieMeniu.current;
    if (!el || meniu === null) return undefined;
    const aseaza = (): void => { el.style.left = `${Math.max(0, Math.min(meniu.x, p.tinta.clientWidth - el.offsetWidth))}px`; };
    aseaza();
    const ro = new ResizeObserver(aseaza);
    ro.observe(el);
    return () => { ro.disconnect(); };
  }, [meniu, p.tinta]);
  // Cu foaia meniului ștearsă (din alt loc), meniul pleacă.
  const meniuFoaie = meniu === null ? null : p.foi.find((f) => f.id === meniu.id) ?? null;
  const deschideMeniul = (id: string, b: HTMLElement): void => {
    setMeniu({ id, x: b.getBoundingClientRect().left - p.tinta.getBoundingClientRect().left });
  };
  const tasta = (e: TastaReact<HTMLButtonElement>, k: number): void => {
    // Meniul deschis de la tastatură (tasta Meniu, Shift+F10) lasă focusul pe filă: Escape îl închide și de aici (28.2↑-32).
    if (e.key === 'Escape' && meniu !== null) {
      e.preventDefault();
      e.stopPropagation();
      setMeniu(null);
      return;
    }
    const n = p.foi.length;
    const j = e.key === 'ArrowRight' ? (k + 1) % n : e.key === 'ArrowLeft' ? (k - 1 + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    const f = p.foi[j];
    if (!f) return;
    e.preventDefault();
    // Meniul era al foii de până acum: se închide, ca „Duplică” sau „Șterge” să nu lucreze pe ea (recenzia lotului -15…-33).
    if (meniu !== null) setMeniu(null);
    p.onActiveaza(f.id);
    rand.current?.querySelector<HTMLButtonElement>(`[data-fila-foaie="${CSS.escape(f.id)}"]`)?.focus();
  };
  return createPortal(
    <>
      <div ref={rand} className="file-foi" role="tablist" aria-label={t('clasic.foi')} data-testid="file-foi">
        {p.foi.map((f, k) => (
          <button key={f.id} type="button" role="tab" className="fila-foaie" data-fila-foaie={f.id} data-buton="fila-foaie" aria-selected={f.activa}
            tabIndex={f.activa || (activa === null && k === 0) ? 0 : -1} title={[f.eticheta, ...f.detalii].join(' · ')}
            aria-haspopup={p.actiuni ? 'menu' : undefined} aria-expanded={p.actiuni ? meniuFoaie?.id === f.id : undefined}
            onClick={() => { p.onActiveaza(f.id); }} onKeyDown={(e) => { tasta(e, k); }}
            onContextMenu={p.actiuni ? (e) => { e.preventDefault(); deschideMeniul(f.id, e.currentTarget); } : undefined}>
            {f.eticheta}
          </button>
        ))}
        {p.actiuni && (
          <button type="button" className="fila-foaie-noua" data-actiune="foaie.adauga" aria-label={t('actiune.foaie-adauga')}
            title={t('actiune.foaie-adauga')} onClick={p.actiuni.adauga}>+</button>
        )}
      </div>
      {p.actiuni && meniu && meniuFoaie && (
        <div ref={cutieMeniu} className="file-foi-meniu" style={{ left: Math.max(0, meniu.x) }}>
          <Suspense fallback={null}>
            <MeniuFoaie foaie={meniuFoaie.id} piese={meniuFoaie.piese} actiuni={p.actiuni} inchide={() => { setMeniu(null); }} focus={false} />
          </Suspense>
        </div>
      )}
    </>,
    p.tinta,
  );
}

/** Lacătul proporției din bara de context (felia 28.2↑-5), ținut în browser: rămâne cum l-a lăsat omul. */
const CHEIE_LACAT = 'cncvs2.context-lacat';
const citesteLacat = (): boolean => {
  try { return localStorage.getItem(CHEIE_LACAT) !== '0'; } catch { return true; }
};

/** O mărime a cutiei, ca text în câmp: două zecimale, cu virgula în română (cum o scrie omul înapoi). */
const textMarime = (x: number): string => {
  const r = String(aratata(x));
  return limba() === 'ro' ? r.replace('.', ',') : r;
};

/**
 * Un câmp al barei de context: arată valoarea de acum, iar ce scrie omul se aplică la Enter (ori la ieșirea din câmp cu
 * altă valoare); Escape pune valoarea la loc. Un refuz rămâne în câmp, cu motivul în zona „mesaj” a aplicației.
 */
function CampContext(p: {
  readonly camp: 'latime' | 'inaltime' | 'rotire'; readonly eticheta: string; readonly titlu: string; readonly valoare: string;
  readonly aplica: (text: string) => boolean;
}): ReactNode {
  const [text, setText] = useState(p.valoare);
  const [scris, setScris] = useState(false);
  useEffect(() => { setText(p.valoare); setScris(false); }, [p.valoare]);
  const trimite = (): void => {
    if (!scris) return;
    // Aplicat: câmpul ia valoarea de acum (a cutiei noi, când sosește; rotirea se golește).
    if (p.aplica(text)) { setText(p.valoare); setScris(false); }
  };
  // Numele câmpului, scris literal pe fiecare ramură: așa intră în catalogul controalelor, deci clicul pe el pleacă în
  // utilizare (ADR 0262). `data-context` e al registrului de acțiuni (felia 28.2↑-33, recenzia lui -5).
  const camp = {
    type: 'text', inputMode: 'decimal', value: text, 'aria-label': p.eticheta, size: 7,
    onChange: (e: ChangeEvent<HTMLInputElement>) => { setText(e.target.value); setScris(true); },
    onKeyDown: (e: TastaReact<HTMLInputElement>) => {
      if (e.key === 'Enter') { e.preventDefault(); trimite(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setText(p.valoare); setScris(false); }
    },
    onBlur: trimite,
  } as const;
  return (
    <label className="context-camp" title={p.titlu}>
      <span>{p.eticheta}</span>
      {p.camp === 'latime' ? <input data-camp="context-latime" {...camp} />
        : p.camp === 'inaltime' ? <input data-camp="context-inaltime" {...camp} />
        : <input data-camp="context-rotire" {...camp} />}
    </label>
  );
}

/**
 * Bara de context a Transformării în Clasic (ADR 0254 §2, felia 28.2↑-5), pusă de modulul editării în locul `context` cât
 * e aleasă unealta Transformare și ceva e ales: lățimea și înălțimea cutiei selecției, scrise; lacătul proporției; rotirea
 * scrisă. Fiecare se aplică față de ancoră, prin aceeași acțiune ca mânerele (`aplica` întoarce motivul unui refuz, sau null).
 */
export function BaraContext(p: {
  readonly tinta: HTMLElement; readonly latime: number; readonly inaltime: number;
  readonly aplica: (r: DinContext & { readonly ok: true }) => string | null;
  readonly refuza: (motiv: string) => void;
}): ReactNode {
  useLimba();
  const [lacat, setLacat] = useState(citesteLacat);
  const cutie = { latime: p.latime, inaltime: p.inaltime };
  const pune = (r: DinContext): boolean => {
    if (!r.ok) { p.refuza(t(r.motiv)); return false; }
    const motiv = p.aplica(r);
    return motiv === null;
  };
  return createPortal(
    <div className="bara-context" role="toolbar" aria-label={t('clasic.context')} title={t('clasic.context.titlu')} data-clasic="context">
      <span className="context-nume">{t('clasic.context')}</span>
      <CampContext camp="latime" eticheta={t('clasic.context.latime')} titlu={t('clasic.context.titlu')} valoare={textMarime(p.latime)}
        aplica={(s) => pune(scalareDinMarime(cutie, 'latime', s, lacat))} />
      <button type="button" className="context-lacat" aria-pressed={lacat} aria-label={t('clasic.context.lacat')} title={t('clasic.context.lacat.titlu')}
        data-clasic="context-lacat" data-buton="context-lacat" onClick={() => {
          const v = !lacat;
          setLacat(v);
          try { localStorage.setItem(CHEIE_LACAT, v ? '1' : '0'); } catch { /* fără stocare: rămâne doar în fereastră */ }
        }}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d={lacat ? 'M5.5 7V5a2.5 2.5 0 0 1 5 0v2' : 'M5.5 7V5a2.5 2.5 0 0 1 5 0'} fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <CampContext camp="inaltime" eticheta={t('clasic.context.inaltime')} titlu={t('clasic.context.titlu')} valoare={textMarime(p.inaltime)}
        aplica={(s) => pune(scalareDinMarime(cutie, 'inaltime', s, lacat))} />
      <CampContext camp="rotire" eticheta={t('clasic.context.rotire')} titlu={t('clasic.context.rotire.titlu')} valoare=""
        aplica={(s) => s.trim() === '' || pune(rotireDinText(s))} />
    </div>,
    p.tinta,
  );
}
