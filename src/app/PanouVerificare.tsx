import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import type { Vedere } from '../canvas/protocol.ts';
import '../i18n/editare.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import type { Document } from '../model/document.ts';
import type { CerereLegare } from '../model/legareCai.ts';
import { instantaDin } from '../model/lume.ts';
import type { CerereReparare, Reparabil, VerificarePanou } from '../model/reparare.ts';
import type { Problema } from '../model/verificare.ts';
import {
  INCHIDERE_MAXIMA, INCHIDERE_MINIMA, PRAG_BUCLA, PRAG_INCHIDERE, TOLERANTA_MAXIMA, TOLERANTA_MINIMA, TOLERANTA_VERIFICARE,
} from '../model/verificareLimite.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import type { ReparatieCalculata } from '../ui/actiuniDocument.ts';
import { citesteNumar, textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import { optiuniLegare } from './optiuniLegare.ts';
import { motivLegare, textLegare } from './textLegare.ts';
import './verificare.css';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`); un refuz îl vede tot el. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/**
 * Verificarea vectorilor (ADR 0124 §7, §10–§16; feliile 10.1↑ și 10.2↑), adusă la cerere din extensia barei: toleranța,
 * pragul buclei mici, pragul de închidere, „doar formele alese”, lista problemelor pe feluri; pe pânză, locul fiecăreia
 * (roșu în aceeași formă, verde între forme). Calculul e al workerului CAM, cerut prin bucata calculului exportului; cât
 * panoul e deschis, o schimbare a documentului îl reface (după 300 ms). Un clic pe un rând alege instanțele formelor
 * problemei și o scoate în față pe pânză. Reparațiile sunt puține și cerute (verificarea ajută întâi la găsit): „Scoate
 * toate copiile”, „Închide” pe o cale deschisă, bucla scoasă sau despărțită, nodurile unite; fiecare, un pas de anulare,
 * calculat de worker pe documentul din clipa clicului și aplicat doar dacă desenul nu s-a schimbat între timp. Capetele a
 * două căi (ADR 0182, felia 10.3↑o) se leagă pe rând („Leagă”) sau toate („Leagă toate căile”), prin lipire, cu toleranța
 * panoului și opțiunile legării ținute în browser.
 */

/** Ce arată pânza: rezultatul și rândul ales (indicele în `probleme`). */
export type StareVerificare = { readonly rezultat: VerificarePanou | 'calcul' | 'eroare'; readonly aleasa: number | null };

const FELURI: ReadonlyArray<Problema['fel']> = ['duplicat', 'intersectie', 'autointersectie', 'noduri', 'deschis'];
/** Câte rânduri arată un fel; restul se spun printr-un număr. */
const RANDURI_PE_FEL = 200;
const ASTEPTARE_MS = 300;

/** Un număr rotunjit la `zecimale`, cu virgulă în română (ca dialogul exportului). */
const numar = (x: number, zecimale: number, virgula: boolean): string => textNumar(Math.round(x * 10 ** zecimale) / 10 ** zecimale, virgula);
const lungime = (p: Problema): number => (p.puncte.length === 2 ? Math.hypot(p.puncte[1].x - p.puncte[0].x, p.puncte[1].y - p.puncte[0].y) : 0);

/** Textul rândului unei probleme; `prag` e pragul buclei mici, în procente. */
function textProblema(p: Problema, prag: number, virgula: boolean): string {
  const mm = (x: number): string => numar(x, 4, virgula);
  switch (p.fel) {
    case 'duplicat':
      return t('editare.verificare.rand.duplicat', { n: String(p.elemente.length) });
    case 'intersectie':
      return p.puncte.length === 2 ? t('editare.verificare.rand.suprapunere', { mm: mm(lungime(p)) }) : t('editare.verificare.rand.intersectie');
    case 'autointersectie': {
      if (p.puncte.length === 2) return t('editare.verificare.rand.suprapunere-singura', { mm: mm(lungime(p)) });
      const b = p.bucla;
      if (!b) return t('editare.verificare.rand.autointersectie');
      const arie = numar(b.arie, 3, virgula);
      if (b.procent === null) return t('editare.verificare.rand.bucla-deschisa', { arie });
      const procent = numar(b.procent, 2, virgula);
      return t(b.procent < prag ? 'editare.verificare.rand.bucla-mica' : 'editare.verificare.rand.bucla', { arie, procent });
    }
    case 'noduri':
      return t(p.elemente.length === 1 ? 'editare.verificare.rand.noduri' : p.capete ? 'editare.verificare.rand.capete' : 'editare.verificare.rand.noduri-intre', { mm: mm(p.distanta) });
    case 'deschis':
      return t('editare.verificare.rand.deschis', { mm: mm(p.distanta) });
  }
}

type CheieRand = 'inchide' | 'scoate' | 'desparte' | 'uneste';
type CheieFel = 'copii' | 'bucle' | 'toate-nodurile';

/** Reparația rândului, dacă are una acum: „Închide” doar cu golul cel mult pragul de închidere. */
function reparatiaRandului(p: Problema, r: Reparabil | undefined, prag: number, inchidere: number): { readonly cerere: CerereReparare; readonly cheie: CheieRand } | null {
  const id = p.elemente[0] as string;
  if (r?.cum === 'inchide' && p.fel === 'deschis' && p.distanta <= inchidere) return { cerere: { fel: 'inchide', element: id }, cheie: 'inchide' };
  if (r?.cum === 'bucla' && p.fel === 'autointersectie') {
    return { cerere: { fel: 'bucla', element: id, punct: p.puncte[0] }, cheie: (p.bucla?.procent ?? 0) < prag ? 'scoate' : 'desparte' };
  }
  if (r?.cum === 'noduri' && p.fel === 'noduri') return { cerere: { fel: 'noduri', element: id, punct: p.puncte[0] }, cheie: 'uneste' };
  return null;
}

/** Ce spune rândul despre ce nu se repară: copiile care rămân, piesa pusă de mai multe ori. */
function notaRandului(p: Problema, r: Reparabil | undefined, inchidere: number): string {
  if (r?.cum === 'copii') {
    const parti = [
      r.operatie > 0 ? t('editare.verificare.rand.copii-operatie', { n: String(r.operatie) }) : '',
      r.impartita > 0 ? t('editare.verificare.rand.copii-impartita', { n: String(r.impartita) }) : '',
    ].filter((x) => x !== '');
    return parti.length > 0 ? `; ${parti.join('; ')}` : '';
  }
  if (r?.cum === 'impartita' && !(r.ce === 'inchide' && p.fel === 'deschis' && p.distanta > inchidere)) {
    return ` (${t('editare.verificare.rand.impartita', { n: String(r.ori) })})`;
  }
  return '';
}

/** Butonul „pentru toate” al unui fel (copiile, buclele, nodurile din aceeași formă), cu câte probleme repară. */
function reparatiaFelului(fel: Problema['fel'], randuri: ReadonlyArray<{ readonly r: Reparabil | undefined }>): { readonly cerere: CerereReparare; readonly cheie: CheieFel; readonly n: number } | null {
  if (fel === 'duplicat') {
    const n = randuri.reduce((s, { r }) => s + (r?.cum === 'copii' ? r.scoase : 0), 0);
    return n > 0 ? { cerere: { fel: 'copii' }, cheie: 'copii', n } : null;
  }
  if (fel === 'autointersectie') {
    const n = randuri.filter(({ r }) => r?.cum === 'bucla').length;
    return n > 0 ? { cerere: { fel: 'bucle' }, cheie: 'bucle', n } : null;
  }
  if (fel === 'noduri') {
    const n = randuri.filter(({ r }) => r?.cum === 'noduri').length;
    return n > 0 ? { cerere: { fel: 'toate-nodurile' }, cheie: 'toate-nodurile', n } : null;
  }
  return null;
}

/** Rândul „Capetele a două căi”: legarea lui (ADR 0182), cu cele două forme. */
function legareaRandului(p: Problema): CerereLegare | null {
  if (p.fel !== 'noduri' || !p.capete || p.elemente.length !== 2) return null;
  return { fel: 'capete', elemente: [p.elemente[0] as string, p.elemente[1] as string] };
}

/** Cât lucrează o reparație; rezultatul (reușita sau refuzul) merge în zona mesajelor (felia 28.1↑q, ADR 0250). */
type StareReparare = { readonly fel: 'calcul' };

export function PanouVerificare({ doc, indexFoaie = 0, selectie, stare, onStare, onAlege, onRepara, spuneRefuz, onInchide }: {
  readonly doc: Document;
  /** Foaia activă (ADR 0210 §1): pe ea se verifică și se repară. */
  readonly indexFoaie?: number;
  /** Selecția aplicației: id-urile instanțelor. */
  readonly selectie: readonly string[];
  readonly stare: StareVerificare | null;
  readonly onStare: (s: StareVerificare) => void;
  /** Alege instanțele formelor unei probleme (selecția e pe instanțe). */
  readonly onAlege: (alese: readonly string[]) => void;
  /** Aplică o reparație calculată (acțiunea `document.repara`), cu verdictul ei. */
  readonly onRepara: (r: ReparatieCalculata, text: string) => RezultatActiune;
  /** Un refuz, în zona mesajelor (felia 28.1↑q). */
  readonly spuneRefuz: (text: string) => void;
  readonly onInchide: () => void;
}): ReactElement {
  const virgula = useLimba() === 'ro';
  const [textToleranta, setTextToleranta] = useState(() => textNumar(TOLERANTA_VERIFICARE, virgula));
  const [textPrag, setTextPrag] = useState(() => textNumar(PRAG_BUCLA, virgula));
  const [textInchidere, setTextInchidere] = useState(() => textNumar(PRAG_INCHIDERE, virgula));
  // Formele alese la bifă: un clic pe un rând schimbă selecția, dar nu și ce se verifică.
  const [alese, setAlese] = useState<readonly string[] | null>(null);
  const toleranta = citesteNumar(textToleranta);
  const tolerantaBuna = toleranta !== null && toleranta >= TOLERANTA_MINIMA && toleranta <= TOLERANTA_MAXIMA ? toleranta : null;
  const prag = citesteNumar(textPrag);
  const pragBun = prag !== null && prag <= 100 ? prag : null;
  const inchidere = citesteNumar(textInchidere);
  const inchidereBuna = inchidere !== null && inchidere >= INCHIDERE_MINIMA && inchidere <= INCHIDERE_MAXIMA ? inchidere : null;
  const prima = useRef(true);
  const [reparare, setReparare] = useState<StareReparare | null>(null);
  const semnalReparare = useRef<AbortController | null>(null);
  useEffect(() => () => { semnalReparare.current?.abort(); }, []);
  const refuz = (text: string): void => { setReparare(null); spuneRefuz(text); };

  useEffect(() => {
    if (tolerantaBuna === null) return undefined;
    const semnal = new AbortController();
    // Calculul trece prin bucata calculului exportului (ca vederea 3D): bazinul CAM stă doar acolo. Un eșec care nu e o
    // anulare (workerul căzut, o excepție a verificării) e o defecțiune: merge în jurnal.
    const cade = (e: unknown): void => {
      if (semnal.signal.aborted) return;
      reportError(new Error(`verificarea vectorilor: ${e instanceof Error ? e.message : String(e)}`));
      onStare({ rezultat: 'eroare', aleasa: null });
    };
    const porneste = (): void => {
      onStare({ rezultat: 'calcul', aleasa: null });
      import('../ui/actiuniExportCalcul.ts').then((calc) => {
        if (semnal.signal.aborted) return;
        calc.verificaVectorii(doc, { toleranta: tolerantaBuna, alese }, semnal.signal, indexFoaie).then(
          (r) => { if (!semnal.signal.aborted) onStare({ rezultat: r, aleasa: null }); },
          (e: unknown) => { if (!(e instanceof calc.CalculAnulat)) cade(e); },
        );
      }, cade);
    };
    // La deschidere, imediat; după o schimbare a documentului sau a toleranței, după o pauză.
    const ceas = setTimeout(porneste, prima.current ? 0 : ASTEPTARE_MS);
    prima.current = false;
    return () => { clearTimeout(ceas); semnal.abort(); };
  }, [doc, tolerantaBuna, alese, onStare]);

  /**
   * Reparația cerută, calculată de worker pe documentul de acum; aplicată prin acțiunea documentului, care o refuză dacă
   * desenul s-a schimbat între timp. Un eșec al calculului (nu o anulare) merge în jurnal.
   */
  const repara = (cerere: CerereReparare): void => {
    if (tolerantaBuna === null || pragBun === null || inchidereBuna === null || reparare?.fel === 'calcul') return;
    const laCerere = doc;
    const semnal = new AbortController();
    semnalReparare.current?.abort();
    semnalReparare.current = semnal;
    setReparare({ fel: 'calcul' });
    const cade = (e: unknown): void => {
      if (semnal.signal.aborted) return;
      reportError(new Error(`repararea vectorilor: ${e instanceof Error ? e.message : String(e)}`));
      refuz(t('editare.verificare.reparare.eroare'));
    };
    import('../ui/actiuniExportCalcul.ts').then((calc) => {
      if (semnal.signal.aborted) return;
      calc.reparaVectorii(laCerere, cerere, { toleranta: tolerantaBuna, alese, pragBucla: pragBun, pragInchidere: inchidereBuna }, semnal.signal, indexFoaie).then((x) => {
        if (semnal.signal.aborted) return;
        if (!x.ok) { refuz(t(`editare.verificare.reparare.motiv.${x.motiv}`)); return; }
        const facut = x.ramase > 0
          ? t('editare.verificare.reparare.gata-ramase', { n: String(x.reparate), r: String(x.ramase) })
          : t('editare.verificare.reparare.gata', { n: String(x.reparate) });
        const v = onRepara({ doc: laCerere, piese: x.piese, sterse: x.sterse }, facut);
        if (v.ok) setReparare(null);
        else refuz(t(v.motiv));
      }, (e: unknown) => { if (!(e instanceof calc.CalculAnulat)) cade(e); });
    }, cade);
  };

  /**
   * Legarea capetelor (ADR 0182): ca reparația, calculată de worker pe documentul de acum și aplicată prin aceeași acțiune;
   * lipirea e toleranța panoului, restul opțiunilor, ale legării.
   */
  const leaga = (cerere: CerereLegare): void => {
    if (tolerantaBuna === null || reparare?.fel === 'calcul') return;
    const laCerere = doc;
    const semnal = new AbortController();
    semnalReparare.current?.abort();
    semnalReparare.current = semnal;
    setReparare({ fel: 'calcul' });
    const cade = (e: unknown): void => {
      if (semnal.signal.aborted) return;
      reportError(new Error(`legarea căilor: ${e instanceof Error ? e.message : String(e)}`));
      refuz(t('editare.legare.eroare'));
    };
    import('../ui/actiuniExportCalcul.ts').then((calc) => {
      if (semnal.signal.aborted) return;
      calc.leagaVectorii(laCerere, cerere, { ...optiuniLegare(), toleranta: tolerantaBuna }, semnal.signal, indexFoaie).then((x) => {
        if (semnal.signal.aborted) return;
        if (!x.ok) { refuz(motivLegare(x, virgula)); return; }
        const v = onRepara({ doc: laCerere, piese: x.piese, sterse: x.sterse }, textLegare(x));
        if (v.ok) setReparare(null);
        else refuz(t(v.motiv));
      }, (e: unknown) => { if (!(e instanceof calc.CalculAnulat)) cade(e); });
    }, cade);
  };

  const r = stare?.rezultat;
  const gata = r && typeof r !== 'string' && r.ok ? r : null;
  const grupe = useMemo(() => {
    if (!gata) return [];
    return FELURI.map((fel) => ({ fel, randuri: gata.probleme.flatMap((p, k) => (p.fel === fel ? [{ p, k, r: gata.reparabile[k] }] : [])) }))
      .filter((g) => g.randuri.length > 0);
  }, [gata]);

  const stareRea = tolerantaBuna === null || pragBun === null || inchidereBuna === null || r === 'eroare' || (r !== undefined && typeof r !== 'string' && !r.ok);
  const stareText = tolerantaBuna === null ? t('editare.verificare.motiv.toleranta')
    : pragBun === null ? t('editare.verificare.motiv.prag')
      : inchidereBuna === null ? t('editare.verificare.motiv.inchidere')
        : r === undefined || r === 'calcul' ? t('editare.verificare.calcul')
          : r === 'eroare' ? t('editare.verificare.eroare')
            : !r.ok ? t('editare.verificare.motiv.toleranta')
              : r.probleme.length === 0 ? t('editare.verificare.nimic', { n: String(r.forme) })
                : t('editare.verificare.gasite', { n: String(r.probleme.length), forme: String(r.forme) });
  const ocupat = reparare?.fel === 'calcul' || stareRea;

  return (
    <>
      <div className="campuri-retea">
        <label className="camp-retea" title={t('editare.verificare.toleranta.titlu')}>
          <span>{t('editare.verificare.toleranta')}</span>
          <input value={textToleranta} inputMode="decimal" data-verificare="toleranta" onChange={(e) => { setTextToleranta(e.target.value); }} />
        </label>
        <label className="camp-retea" title={t('editare.verificare.prag.titlu')}>
          <span>{t('editare.verificare.prag')}</span>
          <input value={textPrag} inputMode="decimal" data-verificare="prag" onChange={(e) => { setTextPrag(e.target.value); }} />
        </label>
        <label className="camp-retea" title={t('editare.verificare.inchidere.titlu')}>
          <span>{t('editare.verificare.inchidere')}</span>
          <input value={textInchidere} inputMode="decimal" data-verificare="inchidere" onChange={(e) => { setTextInchidere(e.target.value); }} />
        </label>
      </div>
      <label className="bifa-verificare">
        <input type="checkbox" checked={alese !== null} disabled={alese === null && selectie.length === 0} data-verificare="alese"
          onChange={(e) => { setAlese(e.target.checked ? [...selectie] : null); }} />
        <span>{t('editare.verificare.alese', { n: String((alese ?? selectie).length) })}</span>
      </label>
      <p className={stareRea ? 'motiv-retea' : 'stare-verificare'} role="status" data-testid="verificare-stare">{stareText}</p>
      {reparare ? (
        <p className="stare-verificare" role="status" data-testid="verificare-reparare">
          {t('editare.verificare.reparare.calcul')}
        </p>
      ) : null}
      {gata && gata.neverificate > 0 ? <p className="motiv-retea" data-testid="verificare-neverificate">{t('editare.verificare.neverificate', { n: String(gata.neverificate) })}</p> : null}
      {gata?.oprit ? <p className="motiv-retea" data-testid="verificare-oprit">{t('editare.verificare.oprit')}</p> : null}
      {grupe.length > 0 ? (
        <>
          <p className="legenda-verificare">
            <span className="punct-verificare in-forma" aria-hidden="true" />{t('editare.verificare.legenda.forma')}
            <span className="punct-verificare intre-forme" aria-hidden="true" />{t('editare.verificare.legenda.intre')}
          </p>
          <div className="lista-verificare" data-testid="verificare-lista">
            {grupe.map((g) => {
              const toate = reparatiaFelului(g.fel, g.randuri);
              const capete = g.randuri.filter(({ p }) => legareaRandului(p) !== null).length;
              return (
                <section key={g.fel} data-fel={g.fel}>
                  <h3>{t(`editare.verificare.fel.${g.fel}`, { n: String(g.randuri.length) })}</h3>
                  {g.fel === 'intersectie' ? <p className="stare-verificare" data-testid="verificare-nota-intersectii">{t('editare.verificare.nota.intersectii')}</p> : null}
                  {toate || capete > 0 ? (
                    <div className="butoane-verificare">
                      {toate ? (
                        <button type="button" className="repara-verificare" data-repara={toate.cheie} disabled={ocupat} title={t(`editare.verificare.repara.${toate.cheie}.titlu`)}
                          onClick={() => { repara(toate.cerere); }}>
                          {t(`editare.verificare.repara.${toate.cheie}`, { n: String(toate.n) })}
                        </button>
                      ) : null}
                      {capete > 0 ? (
                        <button type="button" className="repara-verificare" data-repara="leaga-toate" disabled={ocupat} title={t('editare.verificare.repara.leaga-toate.titlu')}
                          onClick={() => { leaga({ fel: 'toate', alese }); }}>
                          {t('editare.verificare.repara.leaga-toate', { n: String(capete) })}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  <ul>
                    {g.randuri.slice(0, RANDURI_PE_FEL).map(({ p, k, r: rep }) => {
                      const reparatie = pragBun !== null && inchidereBuna !== null ? reparatiaRandului(p, rep, pragBun, inchidereBuna) : null;
                      const legare = legareaRandului(p);
                      const arata = (): void => { onStare({ rezultat: gata as VerificarePanou, aleasa: k }); onAlege([...new Set(p.elemente.map(instantaDin))]); };
                      return (
                        <li key={k}>
                          <button type="button" aria-pressed={stare?.aleasa === k} data-problema={k} data-fel={p.fel} onClick={arata}>
                            <span className={`punct-verificare ${p.elemente.length > 1 ? 'intre-forme' : 'in-forma'}`} aria-hidden="true" />
                            {textProblema(p, pragBun ?? PRAG_BUCLA, virgula)}{notaRandului(p, rep, inchidereBuna ?? PRAG_INCHIDERE)}
                          </button>
                          {/* „Arată” (felia 28.1↑s): în Atelier, problema e un card, iar rândul de text nu mai e o țintă evidentă; în
                              celelalte aranjamente butonul stă ascuns (CSS), fiindcă rândul însuși alege. */}
                          <button type="button" className="arata-verificare" data-arata={k} title={t('editare.verificare.arata.titlu')} onClick={arata}>
                            {t('editare.verificare.arata')}
                          </button>
                          {reparatie ? (
                            <button type="button" className="repara-verificare" data-repara={reparatie.cheie} data-problema={k} disabled={ocupat}
                              title={t(`editare.verificare.repara.${reparatie.cheie}.titlu`)} onClick={() => { repara(reparatie.cerere); }}>
                              {t(`editare.verificare.repara.${reparatie.cheie}`)}
                            </button>
                          ) : null}
                          {legare ? (
                            <button type="button" className="repara-verificare" data-repara="leaga" data-problema={k} disabled={ocupat}
                              title={t('editare.verificare.repara.leaga.titlu')} onClick={() => { leaga(legare); }}>
                              {t('editare.verificare.repara.leaga')}
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                  {g.randuri.length > RANDURI_PE_FEL ? <p className="motiv-retea">{t('editare.verificare.inca', { n: String(g.randuri.length - RANDURI_PE_FEL) })}</p> : null}
                </section>
              );
            })}
          </div>
        </>
      ) : null}
      <div className="butoane-retea">
        <button type="button" data-verificare="inchide" onClick={onInchide}>{t('editare.retea.inchide')}</button>
      </div>
    </>
  );
}

/**
 * Locurile problemelor pe pânză, cât panoul e deschis: un cerc de mărime fixă pe ecran (o problemă de 0,005 mm se vede la
 * orice apropiere), o linie pentru o suprapunere, una punctată între capetele unei căi deschise; roșu în aceeași formă,
 * verde între forme; rândul ales, mai mare.
 */
export function MarcajeVerificare({ stare, vedere, marime }: {
  readonly stare: StareVerificare | null;
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
}): ReactElement | null {
  const r = stare?.rezultat;
  if (!r || typeof r === 'string' || !r.ok || r.probleme.length === 0) return null;
  const x = (p: { readonly x: number }): number => vedere.tx + p.x * vedere.scara;
  const y = (p: { readonly y: number }): number => vedere.ty - p.y * vedere.scara;
  return (
    <svg className="rigle-desen marcaje-verificare" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="verificare-marcaje"
      data-numar={r.probleme.length}>
      {r.probleme.map((p, k) => {
        const aleasa = stare?.aleasa === k;
        const clasa = `${p.elemente.length > 1 ? 'intre-forme' : 'in-forma'}${aleasa ? ' aleasa' : ''}`;
        const raza = aleasa ? 11 : 7;
        const [a, b] = [p.puncte[0], p.puncte[1]];
        const departe = b !== undefined && Math.hypot(x(b) - x(a), y(b) - y(a)) > 2 * raza;
        return (
          <g key={k} className={clasa} data-problema={k} data-fel={p.fel}>
            {b !== undefined && departe ? (
              <>
                <line className={p.fel === 'deschis' ? 'gol' : 'bucata'} x1={x(a)} y1={y(a)} x2={x(b)} y2={y(b)} />
                <circle cx={x(a)} cy={y(a)} r={raza} />
                <circle cx={x(b)} cy={y(b)} r={raza} />
              </>
            ) : (
              <circle cx={b !== undefined ? (x(a) + x(b)) / 2 : x(a)} cy={b !== undefined ? (y(a) + y(b)) / 2 : y(a)} r={raza} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
