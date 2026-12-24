/**
 * Bagheta pe relief (ADR 0328, felia 19.1↑m-3): un mod al pânzei, pornit din blocul „Contur din relief” al panoului (evenimentul
 * ferestrei `cncvs2-bagheta`, ascultat de editare), cu banda lui sus, pe mijlocul zonei libere (ca modul imaginii). Un clic stâng
 * pe relief alege celula de sub el, iar conturul zonei legate cu înălțimea la cel mult ± toleranța de a ei ajunge pe foaie ca o
 * piesă nouă, fără operații, prin acțiunea `foaie.contur-relief`; modul rămâne, pentru alt clic. Spațiul și rotița rămân ale
 * pânzei. Escape și „Gata” ies; modul se închide singur dacă relieful nu mai e pe foaia activă. Vine la cerere, la prima folosire.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import type { Vedere } from '../canvas/protocol.ts';
import '../i18n/editare.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import type { Document, FormaDoc } from '../model/document.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import { textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';

/** Mesajele modulului (ale editării), ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/** Ce cere panoul: relieful (instanța și nodul) și toleranța, în mm. */
export type CerereBagheta = { readonly instanta: string; readonly nod: string; readonly toleranta: number };

type Props = {
  readonly cerere: CerereBagheta;
  readonly doc: Document;
  readonly idFoaie: string | undefined;
  /** Relieful e încă pe foaia activă (altfel modul se închide). */
  readonly pePlansa: boolean;
  readonly vedere: Vedere;
  readonly zona: RefObject<HTMLElement | null>;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  readonly onPune: (forme: readonly FormaDoc[]) => RezultatActiune;
  readonly onIesi: () => void;
};

type Stare =
  | { readonly fel: 'lucru' }
  | { readonly fel: 'ok'; readonly n: number }
  | { readonly fel: 'punct' | 'gol' | 'prea-multe' | 'lipsa' | 'eroare' | 'refuz' | 'toleranta'; readonly motiv?: string };

export function ModBagheta({ cerere, doc, idFoaie, pePlansa, vedere: v, zona, marime, onPune, onIesi }: Props): ReactElement | null {
  const limba = useLimba();
  const [stare, setStare] = useState<Stare | null>(null);
  const radacina = useRef<HTMLDivElement>(null);
  const [loc, setLoc] = useState<{ readonly top: number; readonly left: number; readonly maxWidth: number } | null>(null);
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

  useEffect(() => { if (!pePlansa) onIesi(); }, [pePlansa]);

  /** Clicul: celula de sub punct, conturul din worker, piesa pusă; un clic nou cât lucrează unul se ignoră. */
  const alege = (x: number, y: number): void => {
    if (acum.current.lucreaza) return;
    acum.current.lucreaza = true;
    setStare({ fel: 'lucru' });
    const { doc: d, idFoaie: f, cerere: c } = acum.current;
    import('./reliefConturCalcul.ts').then((m) => m.conturDinRelief(d, f, c.instanta, c.nod, { fel: 'punct', x, y, toleranta: c.toleranta })).then((r) => {
      acum.current.lucreaza = false;
      if (!r.ok) {
        setStare({ fel: r.fel === 'interval' ? 'eroare' : r.fel, ...(r.motiv !== undefined ? { motiv: r.motiv } : {}) });
        return;
      }
      const a = acum.current.onPune(r.forme);
      setStare(a.ok ? { fel: 'ok', n: r.forme.length } : { fel: 'refuz', motiv: t(a.motiv) });
    }, () => { acum.current.lucreaza = false; setStare({ fel: 'eroare' }); });
  };
  const acum = useRef({ v, doc, idFoaie, cerere, onPune, onIesi, alege, lucreaza: false });
  acum.current = { ...acum.current, v, doc, idFoaie, cerere, onPune, onIesi, alege };

  useEffect(() => {
    const el = radacina.current;
    const cutie = el?.closest('.panza-cutie');
    const panza = cutie?.querySelector<HTMLCanvasElement>('canvas.panza');
    if (!el || !cutie || !panza) return undefined;
    let spatiu = false;
    const apasa = (e: PointerEvent): void => {
      if (e.target !== panza || e.button !== 0 || spatiu) return;
      e.preventDefault();
      e.stopPropagation();
      const r = el.getBoundingClientRect(), w = acum.current.v;
      acum.current.alege((e.clientX - r.left - w.tx) / w.scara, (w.ty - (e.clientY - r.top)) / w.scara);
    };
    // Ridicarea și mișcarea apăsării stângi nu ajung la pânză (n-ar avea apăsarea lor).
    const opreste = (e: PointerEvent): void => {
      if (e.target === panza && e.button === 0 && !spatiu) e.stopPropagation();
    };
    const tasta = (e: KeyboardEvent): void => {
      if (e.key === ' ') spatiu = e.type === 'keydown';
      if (e.type === 'keydown' && e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        acum.current.onIesi();
      }
    };
    cutie.addEventListener('pointerdown', apasa as EventListener, true);
    cutie.addEventListener('pointerup', opreste as EventListener, true);
    window.addEventListener('keydown', tasta, true);
    window.addEventListener('keyup', tasta, true);
    // Fereastra pierde focusul cu Spațiul ținut (Alt+Tab): ridicarea tastei ajunge în altă parte, deci Spațiul se uită aici, ca
    // la pânză (felia 28.1↑v).
    const uita = (): void => { spatiu = false; };
    window.addEventListener('blur', uita);
    document.addEventListener('visibilitychange', uita);
    return () => {
      cutie.removeEventListener('pointerdown', apasa as EventListener, true);
      cutie.removeEventListener('pointerup', opreste as EventListener, true);
      window.removeEventListener('keydown', tasta, true);
      window.removeEventListener('keyup', tasta, true);
      window.removeEventListener('blur', uita);
      document.removeEventListener('visibilitychange', uita);
    };
  }, []);

  const tol = textNumar(cerere.toleranta, limba === 'ro');
  const text = stare === null ? '' : stare.fel === 'lucru' ? t('editare.bagheta.lucru')
    : stare.fel === 'ok' ? t('editare.bagheta.ok', { n: stare.n })
      : t(`editare.bagheta.${stare.fel}`, { motiv: ('motiv' in stare ? stare.motiv : undefined) ?? '?' });
  return (
    <div ref={radacina} className="mod-urechi" data-testid="mod-bagheta">
      <div className="banda-urechi insula" role="toolbar" data-testid="banda-bagheta" style={loc ?? undefined} aria-label={t('editare.bagheta.titlu')}>
        <strong>{t('editare.bagheta.titlu')}</strong>
        <span className="nota" data-testid="bagheta-ajutor">{t('editare.bagheta.ajutor', { mm: tol })}</span>
        <span className="motiv-urechi" role="status" data-testid="bagheta-stare" data-stare={stare?.fel}>{text}</span>
        <button type="button" className="principal" data-buton="bagheta-gata" onClick={onIesi}>{t('editare.bagheta.gata')}</button>
      </div>
    </div>
  );
}
