import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { LinieGhid } from '../canvas/protocol.ts';
import type { Contur } from '../geom/conturBaza.ts';
import type { lipeste } from '../geom/lipire.ts';
import { t } from '../i18n/t.ts';
import { baleiajUrmator, formaArcCentru, formaArcTrei, type FelArc } from './arcCalcul.ts';
import type { FormaDesenata } from './desenCalcul.ts';
import { drumSvg } from './noduriCalcul.ts';

type Punct = { readonly x: number; readonly y: number };
type Vedere = { readonly scara: number; readonly tx: number; readonly ty: number };
type Zona = { readonly x: number; readonly y: number; readonly w: number; readonly h: number };

/** O tragere sub atâția pixeli nu face un arc (ca la celelalte unelte de desen). */
const MINIM_PX = 3;

/**
 * Unealta Arc (felia 6.X↑, cererea owner-ului din 30.11.2026): arcul de cerc din trei clicuri. Felul „prin trei puncte”: un
 * capăt, celălalt capăt, un punct de pe arc (Shift: semicercul de partea cursorului). Felul „din centru”: centrul, începutul
 * (raza), sfârșitul; arcul urmează mausul în jurul centrului, în sensul în care se mișcă, și trece de 180° (Shift: din 15° în
 * 15°). Punctele se lipesc (Alt inversează lipirea); Backspace scoate ultimul punct, Esc renunță la arcul început. Forma
 * pleacă prin `termina` (`document.deseneaza`): o cale deschisă, ca linia. Apăsările pe pânză sunt ale uneltei cât e aleasă,
 * afară de deplasarea cu Space.
 */
export function Arc({ vedere, marime, zona, lipire, onLinii, termina, fel, oprit = false }: {
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  readonly zona: Zona;
  readonly lipire: (alt: boolean) => ((p: Punct) => ReturnType<typeof lipeste>) | null;
  readonly onLinii: (l: readonly LinieGhid[]) => void;
  readonly termina: (f: FormaDesenata) => void;
  readonly fel: FelArc;
  /** Editorul nu e activ (un mod al pânzei ori o fereastră peste el): arcul început rămâne, dar clicurile nu-l ating. */
  readonly oprit?: boolean;
}): ReactElement {
  const [puncte, setPuncte] = useState<readonly Punct[]>([]);
  const [cursor, setCursor] = useState<Punct | null>(null);
  const [shift, setShift] = useState(false);
  // Baleiajul strâns din mișcare (felul „din centru”), cu unghiul mausului văzut ultima oară.
  const [baleiaj, setBaleiaj] = useState(0);
  const radacina = useRef<HTMLDivElement | null>(null);
  const acum = useRef({ puncte, vedere, lipire, onLinii, termina, fel, oprit, baleiaj: 0, unghi: 0 });
  acum.current = { ...acum.current, vedere, lipire, onLinii, termina, fel, oprit };

  // Alt fel: arcul început se lasă (punctele lui înseamnă altceva).
  useEffect(() => {
    acum.current.puncte = [];
    acum.current.baleiaj = 0;
    setPuncte([]);
    setBaleiaj(0);
    setCursor(null);
  }, [fel]);

  useEffect(() => {
    const el = radacina.current;
    const panza = el?.closest('.panza-cutie')?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !panza) return undefined;
    let spatiu = false;
    const rot = (v: number): number => Math.round(v * 1000) / 1000;
    const scrie = (p: readonly Punct[]): void => { acum.current.puncte = p; setPuncte(p); };
    const scrieBaleiaj = (b: number): void => { acum.current.baleiaj = b; setBaleiaj(b); };
    /** Punctul lumii de sub maus, lipit (sau rotunjit la 0,001 mm), cu liniile de aliniere. */
    const lipit = (e: PointerEvent): { readonly q: Punct; readonly linii: readonly LinieGhid[] } => {
      const r0 = el.getBoundingClientRect(), v = acum.current.vedere;
      const w = { x: (e.clientX - r0.left - v.tx) / v.scara, y: (v.ty - (e.clientY - r0.top)) / v.scara };
      const l = acum.current.lipire(e.altKey);
      const r = l ? l(w) : null;
      if (!r || r.linii.length === 0) return { q: { x: rot(w.x), y: rot(w.y) }, linii: [] };
      return { q: { x: r.linii.some((x) => x.axa === 'x') ? w.x + r.dx : rot(w.x), y: r.linii.some((x) => x.axa === 'y') ? w.y + r.dy : rot(w.y) }, linii: r.linii };
    };
    const unghiFata = (c: Punct, q: Punct): number => Math.atan2(q.y - c.y, q.x - c.x);
    /** Mausul s-a mutat în `q`: la felul din centru, cu centrul și începutul puse, baleiajul îl urmează. */
    const urmeaza = (q: Punct): void => {
      const s = acum.current, c = s.puncte[0];
      if (s.fel !== 'centru' || s.puncte.length < 2 || !c || (q.x === c.x && q.y === c.y)) return;
      const u = unghiFata(c, q);
      scrieBaleiaj(baleiajUrmator(s.baleiaj, s.unghi, u));
      s.unghi = u;
    };
    const gata = (): void => {
      scrie([]);
      scrieBaleiaj(0);
      setCursor(null);
      acum.current.onLinii([]);
    };
    const apasa = (e: PointerEvent): void => {
      if (e.target !== panza || e.button !== 0 || spatiu || acum.current.oprit) return;
      e.preventDefault();
      e.stopPropagation();
      const s = acum.current, p = s.puncte, r = lipit(e);
      s.onLinii([]);
      const ultim = p[p.length - 1];
      if (p.length < 2) {
        // Al doilea punct peste primul: fără coardă, respectiv fără rază; clicul nu pune nimic.
        if (ultim && ultim.x === r.q.x && ultim.y === r.q.y) return;
        scrie([...p, r.q]);
        if (p.length === 1 && p[0]) {
          s.baleiaj = 0;
          s.unghi = unghiFata(p[0], r.q);
          setBaleiaj(0);
        }
        setCursor(r.q);
        return;
      }
      const [a, b] = p;
      if (!a || !b) return;
      urmeaza(r.q);
      const minim = MINIM_PX / s.vedere.scara;
      const f = s.fel === 'trei' ? formaArcTrei(a, b, r.q, e.shiftKey, minim) : formaArcCentru(a, b, s.baleiaj, e.shiftKey, minim);
      // Un al treilea punct din care nu iese un arc (pe coardă, fără baleiaj): arcul început rămâne, pentru alt clic.
      if (!f) return;
      s.termina(f);
      gata();
    };
    const misca = (e: PointerEvent): void => {
      const s = acum.current;
      setShift(e.shiftKey);
      if (s.puncte.length === 0 || e.target !== panza || s.oprit) return;
      const r = lipit(e);
      urmeaza(r.q);
      setCursor(r.q);
      s.onLinii(r.linii);
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.code === 'Space') spatiu = e.type === 'keydown';
      if (e.key === 'Shift') setShift(e.type === 'keydown');
      const p = acum.current.puncte;
      if (e.type !== 'keydown' || acum.current.oprit || p.length === 0) return;
      const tinta = e.target;
      if (tinta instanceof Element && tinta.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], dialog') !== null) return;
      if (e.key !== 'Escape' && e.key !== 'Backspace' && e.key !== 'Delete') return;
      // Cât e un arc început, tastele sunt ale lui: Esc nu schimbă unealta, Delete nu șterge selecția.
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Escape') gata();
      else {
        scrie(p.slice(0, -1));
        scrieBaleiaj(0);
      }
    };
    const iese = (): void => { setCursor(null); acum.current.onLinii([]); };
    const uita = (): void => { spatiu = false; setShift(false); };
    window.addEventListener('pointerdown', apasa, true);
    window.addEventListener('pointermove', misca, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    window.addEventListener('blur', uita);
    panza.addEventListener('pointerleave', iese);
    return () => {
      window.removeEventListener('pointerdown', apasa, true);
      window.removeEventListener('pointermove', misca, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
      window.removeEventListener('blur', uita);
      panza.removeEventListener('pointerleave', iese);
      acum.current.onLinii([]);
    };
  }, []);

  const sx = (x: number): number => vedere.tx + x * vedere.scara;
  const sy = (y: number): number => vedere.ty - y * vedere.scara;
  const [a, b] = puncte;
  const minim = MINIM_PX / vedere.scara;
  const forma = a && b && cursor ? (fel === 'trei' ? formaArcTrei(a, b, cursor, shift, minim) : formaArcCentru(a, b, baleiaj, shift, minim)) : null;
  // Calea formei, în mm ai foii (forma are originea în primul ei vârf).
  const contur: Contur | null = forma && forma.forma.tip === 'cale'
    ? { inchis: false, varfuri: forma.forma.varfuri.map((v) => ({ p: { x: v.p.x + forma.x, y: v.p.y + forma.y }, s: v.s })) as Contur['varfuri'] }
    : null;
  const pas = puncte.length;
  const sfat = t(fel === 'trei'
    ? (pas === 0 ? 'editare.arc.sfat.trei.0' : pas === 1 ? 'editare.arc.sfat.trei.1' : 'editare.arc.sfat.trei.2')
    : (pas === 0 ? 'editare.arc.sfat.centru.0' : pas === 1 ? 'editare.arc.sfat.centru.1' : 'editare.arc.sfat.centru.2'));
  return (
    <div className="pen arc" ref={radacina} data-testid="arc" data-puse={pas} data-fel={fel} data-arc={contur ? 'da' : 'nu'}>
      {pas > 0 ? (
        <svg className="rigle-desen" width={marime.latime} height={marime.inaltime} aria-hidden="true">
          {contur ? <path className="drum-pen" d={drumSvg(contur, vedere)} /> : null}
          {a && cursor && (pas === 1 || fel === 'centru' || !contur)
            ? <path className="pen-elastic" d={`M ${sx(a.x)} ${sy(a.y)} L ${sx(pas === 1 || fel === 'centru' ? cursor.x : (b ?? cursor).x)} ${sy(pas === 1 || fel === 'centru' ? cursor.y : (b ?? cursor).y)}`} />
            : null}
          {a && b && fel === 'centru' ? <path className="pen-elastic" d={`M ${sx(a.x)} ${sy(a.y)} L ${sx(b.x)} ${sy(b.y)}`} /> : null}
          {puncte.map((p, k) => (fel === 'centru' && k === 0
            ? <circle key={k} className="nod nod-curba" cx={sx(p.x)} cy={sy(p.y)} r={3.5} />
            : <rect key={k} className="nod" x={sx(p.x) - 4} y={sy(p.y) - 4} width={8} height={8} />))}
        </svg>
      ) : null}
      <span className="cip noduri-sfat" role="status" data-testid="arc-sfat" style={{ left: zona.x + 8, top: zona.y + zona.h - 44 }}>{sfat}</span>
    </div>
  );
}
