/**
 * Fereastra „Proiectele” (ADR 0370 §1, §2, §6, felia 15.C↑a-2; tabla „Proiectele” a schițelor): proiectele din browser, cu
 * cel deschis în filă marcat. Deschide (fila se reîncarcă pe proiectul ales), „În filă nouă”, Redenumește, Duplică, Șterge
 * (în „Proiecte șterse”, de unde se readuce 30 de zile, ADR 0370 §8), Proiect nou.
 * Se deschide din meniul contului („Proiectele…”), din paletă (`vedere.proiecte`) și cu Ctrl+O. În Chrome și Edge, un proiect
 * salvat ca fișier sau adus dintr-un fișier rămâne legat de el (ADR 0370 §4, felia 15.C↑d): Ctrl+S îl scrie din nou acolo.
 *
 * Lista e un catalog (`proiecteBaza.ts`): versiunile fiecărui proiect stau în depozit (`proiectLocal.ts`). Nimic nu se
 * acoperă: un proiect nou cu numele altuia primește „(2)”. Vine la cerere, cu mesajele ei (`proiecte`).
 */
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { ZILE_COS_CONT, type CerereProiecte, type ProiectInCont, type RaspunsListaProiecte } from '../../shared/proiecteCont.ts';
import { useEscapeFereastra } from '../ui/escapeFereastra.ts';
import '../i18n/proiecte.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { limba, t } from '../i18n/t.ts';
import { useLimba } from '../ui/useLimba.ts';
import type { Document } from '../model/document.ts';
import { numeFoaie } from '../model/foi.ts';
import { adaugaProiect, adresaProiect, citesteLista, duplica, readu, redenumeste, sterge, stergeDeTot, tineMiniatura, titluProiect, treciPeProiect, ultimaRevizie, versiunileProiectului } from './proiecteBaza.ts';
import { active, atins, numeCurat, numeIncaput, numeNou, ordonate, sterse, zileRamase, ZILE_COS, type FoaiePeScurt, type ProiectListat, type RandVersiune } from './proiecteLista.ts';
import { descarca, deschideFisier, deschideVersiunea, pregatesteFisier, type FisierPregatit } from './proiectFisier.ts';
import { VERSIUNI_PASTRATE } from './proiectLocal.ts';
import { seLeaga, stareLegatura, type StareLegatura } from './legaturaFisier.ts';
import { citesteLegaturile, dezleaga } from './legaturiBaza.ts';
import { alegeDeDeschis, alegeDeSalvat, areFerestre, leagaDeschis, laCtrlS, salveazaLegat, scrieSiLeaga, type CumSeScrie, type RezultatScriere } from './proiectLegat.ts';
import type { Config } from './config.ts';
import { useContTinut } from './dreptCont.ts';
import { stareInCont, zileRamaseCont } from './proiectContCalcul.ts';
import { peTelefon } from './pornireTelefon.ts';
import { refuzProiecte } from './refuzProiecte.ts';
import './proiecte.css';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

const motiv = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Mărimea unui fișier, în limba omului. */
const marime = (octeti: number): string => {
  const numar = new Intl.NumberFormat(limba(), { maximumFractionDigits: 1, useGrouping: false });
  return octeti < 1024 * 1024 ? `${numar.format(Math.max(0.1, octeti / 1024))} kB` : `${numar.format(octeti / (1024 * 1024))} MB`;
};

/** Ce spune fereastra la un refuz al contului (ADR 0156): textul codului, în limba omului; altfel motivul erorii de aici. */
function refuzCont(e: unknown, nume: string): string {
  const r = refuzProiecte(e, nume, marime);
  return r === null ? motiv(e) : t(r.cheie, r.val);
}

/** Ce spune cartonașul despre fișierul de care e legat proiectul. */
interface Legat { readonly fisier: string; readonly stare: StareLegatura; readonly faraResurse: boolean }

/** Foaia activă a proiectului, pe scurt: numele ei, mărimea, piesele; cu mai multe foi, și câte are proiectul. */
const foaiePeRand = (f: FoaiePeScurt): string => [
  numeFoaie(f.nume === undefined ? { id: f.id } : { id: f.id, nume: f.nume }, f.index, (n) => t('foaia.n', { n })),
  t('arbore.foaia', { latime: f.latime, inaltime: f.inaltime, grosime: f.grosime }), t('lista.foaie-piese', { n: f.piese }),
  ...(f.foi > 1 ? [t('proiecte.foi', { n: f.foi })] : []),
].join(' · ');

/** Desenul foii active, ca imagine: nimic din el nu rulează. Fără desen (un proiect de dinaintea miniaturii), locul rămâne gol. */
function Miniatura({ p }: { readonly p: ProiectListat }): ReactNode {
  return (
    <div className="proiect-miniatura" data-gol={p.miniatura ? undefined : ''} aria-hidden="true">
      {p.miniatura ? <img className="proiect-desen" alt="" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(p.miniatura)}`} /> : null}
    </div>
  );
}

export function Proiectele({ idProiect, lucrare, asteaptaSalvarea, nesalvat, plecare, cip, onInchide, desen, fisierLasat, numeActiune, cerere, config = null, trimite = null }: {
  /** Configurația instanței: cu ea și cu contul deschis, fereastra arată și proiectele din cont (ADR 0371, felia 15.C↑e-3). */
  readonly config?: Config | null;
  /**
   * Ce se cere la deschidere (Ctrl+S): panoul „Salvează ca fișier…” al proiectului filei, întrebarea fișierului schimbat pe disc
   * ori a resurselor care lipsesc.
   */
  readonly cerere?: 'salveaza' | 'schimbat' | 'lipsa' | 'cont' | null;
  /**
   * „Trimite la mașină” pentru proiectul filei (ADR 0371 §5, felia 15.C↑e-5), pe telefon: fereastra se închide, iar exportul se
   * deschide cu butonul lui; null când acțiunea e oprită (fără nimic de tăiat, fără drept).
   */
  readonly trimite?: (() => void) | null;
  /** Numele unei acțiuni din registru, în limba de acum (ce a scris o versiune, ADR 0370 §5); null pentru una pe care registrul n-o mai are. */
  readonly numeActiune: (id: string) => string | null;
  /** Un `.cvs2` lăsat pe planșă: fereastra întreabă dacă îl aduce în listă. */
  readonly fisierLasat?: File | null;
  /** Proiectul deschis în fila aceasta. */
  readonly idProiect: string;
  /** Documentul și foaia activă a filei, dacă fila scrie proiectul: la deschidere, cartonașul lui primește desenul de acum. */
  readonly desen: { readonly doc: Document; readonly indexFoaie: number } | null;
  /** O lucrare e pornită pe mașină din fila aceasta: proiectul filei nu se schimbă (reîncărcarea ar opri-o). */
  readonly lucrare: boolean;
  /** Ultima salvare pornită a proiectului filei, cu nota ei din listă: fila nu pleacă pe alt proiect înaintea ei. */
  readonly asteaptaSalvarea: () => Promise<unknown>;
  /** Documentul filei nu e (încă) în browser: la „Deschide” alt proiect, întrebare întâi (felia 3.Bv). */
  readonly nesalvat: () => boolean;
  /** Omul pleacă oricum: browserul nu mai întreabă a doua oară. */
  readonly plecare: { current: boolean };
  /** „Salvat în …” de la un Ctrl+S dat din fereastră, și în bara de jos. */
  readonly cip: (c: { readonly fel: 'ok' | 'refuz'; readonly text: string }) => void;
  readonly onInchide: () => void;
}): ReactNode {
  useLimba();
  const prefix = t('proiecte.prefix');
  /** Toate proiectele din catalog, și cele șterse; null cât se citește. */
  const [toate, setToate] = useState<readonly ProiectListat[] | null>(null);
  const lista = toate ? ordonate(active(toate)) : null;
  const cosul = toate ? sterse(toate) : [];
  const [eroare, setEroare] = useState('');
  /** Ce s-a făcut ultima oară (o copie, o ștergere, o readucere), spus sub listă. */
  const [stare, setStare] = useState('');
  /** Proiectul șters pentru care se întreabă „Ștergi de tot?”. */
  const [intrebare, setIntrebare] = useState<string | null>(null);
  /** Proiectul pe care fila vrea să treacă, cât se întreabă ce se face cu munca nesalvată (felia 3.Bv). */
  const [pleaca, setPleaca] = useState<(() => void) | null>(null);
  // Plecarea întrebată acum, știută pe loc (nu abia la randare): o cerere nouă, „Renunță” sau „Deschide oricum” o scot, iar
  // salvarea terminată apoi n-o mai pornește (felia 3.Bv-6).
  const intrebareVie = useRef<(() => void) | null>(null);
  const scoateIntrebarea = (): void => { intrebareVie.current = null; setPleaca(null); };
  /** Proiectul care se redenumește acum, cu textul din câmp și greșeala lui. */
  const [redenumit, setRedenumit] = useState<{ readonly id: string; readonly text: string; readonly gresit: boolean } | null>(null);
  const [numeNouScris, setNumeNouScris] = useState('');
  /** Proiectul pentru care se alege fișierul de descărcat (ADR 0370 §3): arhiva lui, în ambele feluri, și bifa. */
  const [fisier, setFisier] = useState<{ readonly p: ProiectListat; readonly f: FisierPregatit; readonly fara: boolean } | null>(null);
  const intrareFisier = useRef<HTMLInputElement>(null);
  /** Proiectele legate de un fișier (ADR 0370 §4, felia 15.C↑d): numele fișierului și dacă e la zi. */
  const [legaturi, setLegaturi] = useState<ReadonlyMap<string, Legat>>(new Map());
  /** Proiectul al cărui fișier s-a schimbat pe disc de la ultima noastră scriere, cât se întreabă dacă se scrie peste el. */
  const [schimbat, setSchimbat] = useState<{ readonly p: ProiectListat; readonly fisier: string; readonly fara?: boolean } | null>(null);
  /** Salvarea care ar pierde resurse, cât se întreabă: în fișierul legat (cu felul ei) sau în cont (peste versiunea ei). */
  const [lipsesc, setLipsesc] = useState<{ readonly n: number; readonly cont?: boolean; readonly da: () => void } | null>(null);
  /** Versiunile păstrate ale proiectului filei (ADR 0370 §5), cât panoul lor e deschis. */
  const [versiuni, setVersiuni] = useState<readonly RandVersiune[] | null>(null);
  /** Fișierul lăsat pe planșă, cât se întreabă. */
  const [lasat, setLasat] = useState<File | null>(fisierLasat ?? null);
  const [ocupat, setOcupat] = useState(false);
  const cutie = useRef<HTMLDivElement>(null);
  /** Contul deschis, cu dreptul lui: doar atunci fereastra arată proiectele din cont (ADR 0371 §1). */
  const contul = useContTinut();
  const uid = config !== null && contul?.drept ? contul.uid : null;
  /** Lista din cont (proiectele, spațiul, dreptul de scriere); null cât se citește. */
  const [dinCont, setDinCont] = useState<RaspunsListaProiecte | null>(null);
  const [eroareCont, setEroareCont] = useState('');
  /** Ultima revizie din browser a proiectelor legate de cont (cartonașul spune, din ea, dacă aici e mai nou). */
  const [revizii, setRevizii] = useState<ReadonlyMap<string, number | null>>(new Map());
  /** Proiectul a cărui salvare în cont a găsit acolo o versiune mai nouă, cât se întreabă ce se face. */
  const [versiuniCont, setVersiuniCont] = useState<string | null>(null);
  const [conflict, setConflict] = useState<{ readonly p: ProiectListat; readonly versiune: number; readonly la: number } | null>(null);
  /** După o redenumire, focusul se întoarce pe butonul ei. */
  const focusDupa = useRef<string | null>(null);

  // Desenul de la deschiderea ferestrei: cât e deschisă, documentul nu se schimbă.
  const laDeschidere = useRef(desen);
  /**
   * Legăturile cu fișiere, fiecare cu starea ei. Pentru proiectul filei, versiunea de acum e a documentului din filă (salvarea
   * ei poate fi încă pe drum); pentru celelalte, ultima păstrată. Fără legături, nicio bază nu se deschide.
   */
  const citesteLegate = async (): Promise<ReadonlyMap<string, Legat>> => {
    const m = new Map<string, Legat>();
    for (const l of await citesteLegaturile().catch(() => [])) {
      const rev = l.id === idProiect && laDeschidere.current ? laDeschidere.current.doc.rev : await ultimaRevizie(l.id).catch(() => null);
      m.set(l.id, { fisier: l.fisier, stare: stareLegatura(l, rev), faraResurse: l.faraResurse });
    }
    return m;
  };
  const cerut = useRef(cerere ?? null);
  /** Ctrl+S: pentru proiectul filei, panoul salvării ori întrebarea fișierului schimbat pe disc. */
  // Fereastra închisă: nu se mai pleacă de aici, iar acordul de plecare dat în ea se ia înapoi (felia 3.Bv-4).
  const inchisa = useRef(false);
  useEffect(() => {
    inchisa.current = false;
    return () => { inchisa.current = true; plecare.current = false; };
  }, []);
  const raspundeLaCtrlS = (ce: 'salveaza' | 'schimbat' | 'lipsa', l: readonly ProiectListat[], leg: ReadonlyMap<string, Legat>): void => {
    const p = l.find((x) => x.id === idProiect), legat = leg.get(idProiect);
    if (!p) return;
    // Scrierea spune din nou câte lipsesc și pune întrebarea (voia a fost dată la Ctrl+S).
    if (ce === 'lipsa' && legat) scrieInLegat(p, {});
    else if (ce === 'schimbat' && legat) setSchimbat({ p, fisier: legat.fisier });
    else alegeFisierul(p, leg);
  };
  useEffect(() => {
    let viu = true;
    const d = laDeschidere.current;
    // Întâi desenul de acum al proiectului filei (o salvare abia făcută încă nu l-a ținut); fără el, lista vine oricum.
    (d ? tineMiniatura(idProiect, d.doc, d.indexFoaie, prefix).catch(() => undefined) : Promise.resolve())
      .then(() => Promise.all([citesteLista(prefix, idProiect), citesteLegate()]))
      .then(([l, leg]) => {
        if (!viu) return;
        setLegaturi(leg);
        setToate(l);
        // Ctrl+S a deschis fereastra.
        const ce = cerut.current;
        cerut.current = null;
        if (ce !== null && ce !== 'cont') raspundeLaCtrlS(ce, l, leg);
      }, (e: unknown) => { if (viu) setEroare(t('proiecte.necitita', { motiv: motiv(e) })); });
    return () => { viu = false; };
    // O singură citire la deschidere: ce se cere (`cerut`) și desenul de atunci sunt ținute în ref-uri.
  }, [prefix, idProiect]);
  // Ctrl+S cu fereastra deja deschisă (felia 3.Bv-3): aplicația nu rulează acțiuni sub un dialog, deci răspunde fereastra,
  // cât timp gestul omului e viu (voia de scriere a fișierului se cere din el).
  useEffect(() => {
    const laCtrlSAici = (e: globalThis.KeyboardEvent): void => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 's' || toate === null) return;
      e.preventDefault();
      void laCtrlS(idProiect, prefix, asteaptaSalvarea).then(async (r) => {
        if (r.cerere !== null) raspundeLaCtrlS(r.cerere, toate, await citesteLegate());
        else if (r.cip !== null) {
          cip(r.cip);
          (r.cip.fel === 'ok' ? setStare : setEroare)(r.cip.text);
        }
      }).catch(nereusit);
    };
    window.addEventListener('keydown', laCtrlSAici);
    return () => { window.removeEventListener('keydown', laCtrlSAici); };
  });
  // Pornirea pe telefon a deschis fereastra la proiectele din cont (ADR 0371 §5): odată citite, secțiunea lor vine în vedere.
  const laCont = useRef(cerere === 'cont');
  useEffect(() => {
    if (!laCont.current || dinCont === null) return;
    laCont.current = false;
    const titlu = document.getElementById('proiecte-cont-titlu');
    titlu?.scrollIntoView({ block: 'start' });
    titlu?.focus();
  }, [dinCont]);
  // Proiectele din cont: la deschidere și când se schimbă contul.
  useEffect(() => {
    setDinCont(null);
    setEroareCont('');
    void citesteCont();
    // `citesteCont` citește contul de acum; doar schimbarea lui cere o citire nouă.
  }, [uid]);
  // Revizia fiecărui proiect legat de cont: pentru proiectul filei, a documentului din filă; altfel, ultima păstrată.
  useEffect(() => {
    if (!toate) return undefined;
    let viu = true;
    void Promise.all(toate.filter((p) => p.cont).map(async (p) => [
      p.id, p.id === idProiect && laDeschidere.current ? laDeschidere.current.doc.rev : await ultimaRevizie(p.id).catch(() => null),
    ] as const)).then((x) => { if (viu) setRevizii(new Map(x)); });
    return () => { viu = false; };
  }, [toate, idProiect]);
  // Întrebarea versiunii mai noi din cont: focusul pe „Renunță”.
  useEffect(() => { if (conflict) cutie.current?.querySelector<HTMLElement>('[data-buton="conflict-renunta"]')?.focus(); }, [conflict]);
  // Întrebarea fișierului schimbat pe disc: focusul pe „Renunță”, răspunsul care nu pierde nimic.
  useEffect(() => { if (schimbat) cutie.current?.querySelector<HTMLElement>('[data-buton="schimbat-renunta"]')?.focus(); }, [schimbat]);
  useEffect(() => { if (lipsesc) cutie.current?.querySelector<HTMLElement>('[data-buton="lipsa-renunta"]')?.focus(); }, [lipsesc]);
  // Focusul pe proiectul deschis aici, de îndată ce lista a venit; după o redenumire, pe butonul ei.
  const primit = useRef(false);
  useEffect(() => {
    if (!toate) return;
    if (focusDupa.current !== null) {
      cutie.current?.querySelector<HTMLElement>(`[data-proiect="${focusDupa.current}"] [data-buton="redenumeste"]`)?.focus();
      focusDupa.current = null;
    } else if (!primit.current) {
      primit.current = true;
      (cutie.current?.querySelector<HTMLElement>('.proiect:has([data-deschis]) [data-buton="deschide"]')
        ?? cutie.current?.querySelector<HTMLElement>('[data-buton="deschide"], [data-buton="inchide"]'))?.focus();
    } else if (cutie.current && !cutie.current.contains(document.activeElement)) {
      // Butonul apăsat a plecat odată cu rândul lui (un proiect șters sau readus): focusul rămâne în fereastră.
      cutie.current.querySelector<HTMLElement>('[data-buton="deschide"], [data-buton="inchide"]')?.focus();
    }
  }, [toate]);
  // Escape renunță întâi la redenumire (câmpul îl oprește), apoi închide fereastra, oriunde ar fi focusul.
  useEscapeFereastra(onInchide);

  /** Fila pleacă pe alt proiect abia după salvarea celui de acum; ce rămâne nesalvat se întreabă întâi (`mergi` pleacă). */
  const cerePlecarea = (mergi: () => void): void => {
    scoateIntrebarea();
    setOcupat(true);
    // Cel mult 3 s: o salvare blocată (IndexedDB ocupat) nu ține „Deschide” oprit; ce e nesalvat se întreabă (felia 3.Bv-3).
    void Promise.race([asteaptaSalvarea().catch(() => undefined), new Promise((gata) => { setTimeout(gata, 3000); })]).then(() => {
      if (inchisa.current) return;
      // Butoanele revin și când reîncărcarea e oprită de alt ascultător.
      setOcupat(false);
      if (!nesalvat()) {
        mergi();
        return;
      }
      const intrebarea = (): void => { mergi(); };
      intrebareVie.current = intrebarea;
      setPleaca(() => intrebarea);
      // Salvarea se poate termina după întrebare: atunci n-are ce întreba și pleacă (felia 3.Bv-5). Doar dacă întrebarea e
      // tot a ei: după „Renunță”, o altă întrebare sau fereastra închisă, nu mai mută nimic.
      void asteaptaSalvarea().then(() => {
        if (inchisa.current || intrebareVie.current !== intrebarea || nesalvat()) return;
        scoateIntrebarea();
        intrebarea();
      }, () => undefined);
    });
  };
  const pleacaPe = (id: string): void => { cerePlecarea(() => { treciPeProiect(id); }); };
  const creeaza = (ev: FormEvent): void => {
    ev.preventDefault();
    if (ocupat || lucrare) return;
    setEroare('');
    const nume = numeNouScris;
    // Întrebarea vine înaintea proiectului nou (felia 3.Bv-2): la „Renunță” nu rămâne unul gol în listă.
    cerePlecarea(() => {
      setOcupat(true);
      adaugaProiect(nume, prefix, Date.now()).then((p) => {
        // Fereastra închisă cât s-a făcut: omul a rămas la lucru; proiectul nou rămâne în listă.
        if (inchisa.current) return;
        treciPeProiect(p.id);
        // O reîncărcare oprită de alt ascultător lasă butoanele folosibile (felia 3.Bv-4).
        setOcupat(false);
      }, (e: unknown) => {
        // Nu se mai pleacă: acordul de plecare se ia înapoi.
        plecare.current = false;
        setOcupat(false);
        setEroare(t('proiecte.nereusit', { motiv: motiv(e) }));
      });
    });
  };
  const salveazaNumele = (ev: FormEvent): void => {
    ev.preventDefault();
    if (!redenumit) return;
    if (numeCurat(redenumit.text) === null) {
      setRedenumit({ ...redenumit, gresit: true });
      return;
    }
    const { id } = redenumit;
    redenumeste(id, redenumit.text, prefix).then(() => citesteLista(prefix, idProiect)).then((l) => {
      // Numele proiectului filei stă și în titlul ei.
      if (id === idProiect) titluProiect(l.find((p) => p.id === id)?.nume ?? null);
      focusDupa.current = id;
      setRedenumit(null);
      setToate(l);
    }, (e: unknown) => { setEroare(t('proiecte.nereusit', { motiv: motiv(e) })); });
  };
  const nereusit = (e: unknown): void => { setEroare(t('proiecte.nereusit', { motiv: motiv(e) })); };
  const reciteste = (): Promise<void> => Promise.all([citesteLista(prefix, idProiect), citesteLegate()]).then(([l, leg]) => { setLegaturi(leg); setToate(l); });
  const curata = (): void => { setEroare(''); setStare(''); scoateIntrebarea(); setIntrebare(null); setFisier(null); setVersiuni(null); setSchimbat(null); setConflict(null); setLipsesc(null); };
  /** O cerere a proiectelor din cont, prin bucata contului (cu contul deschis aici). */
  const cheama = (c: CerereProiecte): Promise<unknown> => (config !== null && uid !== null
    ? import('./PanouCont.tsx').then((m) => m.cheamaProiectele(config, uid, c))
    : Promise.reject(Object.assign(new Error('fără cont'), { code: 'cont/indisponibil' })));
  const modulCont = (): Promise<typeof import('./proiectCont.ts')> => import('./proiectCont.ts');
  function citesteCont(): Promise<void> {
    if (uid === null) return Promise.resolve();
    return modulCont().then((m) => m.listaCont(cheama)).then((r) => { setDinCont(r); setEroareCont(''); }, (e: unknown) => {
      setEroareCont(t('proiecte.cont.necitit', { motiv: refuzCont(e, '') }));
    });
  }
  /**
   * „Salvează în cont”: o versiune nouă a proiectului din cont (pentru proiectul filei, după salvarea lui). `peste`: după
   * întrebare, omul a ales să scrie peste versiunea mai nouă de acolo (care rămâne în lista versiunilor din cont).
   */
  const salveazaInContul = (p: ProiectListat, peste?: number, faraCeLipseste?: boolean): void => {
    if (uid === null || ocupat) return;
    curata();
    setOcupat(true);
    void (p.id === idProiect ? asteaptaSalvarea().catch(() => undefined) : Promise.resolve())
      .then(() => modulCont())
      .then((m) => m.salveazaInCont({
        id: p.id, prefix, uid, cheama, ...(peste === undefined ? {} : { peste }), ...(faraCeLipseste ? { faraCeLipseste } : {}),
        progres: (gata, total) => { setStare(t('proiecte.cont.trimite', { gata: marime(gata), total: marime(total) })); },
      }))
      .then((r) => {
        if (r.stare === 'gol') {
          setStare('');
          setEroare(t('proiecte.cont.nimic', { nume: p.nume }));
          return undefined;
        }
        if (r.stare === 'lipsa') {
          setStare('');
          setLipsesc({ n: r.n, cont: true, da: () => { salveazaInContul(p, peste, true); } });
          return undefined;
        }
        if (r.stare === 'conflict') {
          return citesteCont().then(() => { setStare(''); setConflict({ p, versiune: r.versiune, la: r.la }); });
        }
        return Promise.all([reciteste(), citesteCont()]).then(() => { setStare(t('proiecte.cont.salvat', { nume: p.nume, v: r.versiune })); });
      })
      .catch((e: unknown) => { setStare(''); setEroare(refuzCont(e, p.nume)); })
      .finally(() => { setOcupat(false); });
  };
  /** „Adu aici”: proiectul din cont intră în listă ca proiect nou, legat de cel de acolo; nimic de aici nu se acoperă. */
  const aduDinCont = (pc: ProiectInCont, versiune?: number): void => {
    if (uid === null || ocupat) return;
    curata();
    setOcupat(true);
    // O versiune mai veche vine ca proiect nou, nelegat de cont (legat, „Salvează în cont” ar acoperi versiunile de după ea).
    const veche = versiune !== undefined && versiune !== pc.versiune;
    modulCont()
      .then((m) => m.aduAici({
        inCont: pc, uid, prefix, cheama,
        ...(veche ? { versiune, nume: `${pc.nume} ${t('proiecte.cont.versiuni.nume', { v: versiune })}` } : {}),
        progres: (gata, total) => { setStare(t('proiecte.cont.aduce', { gata: marime(gata), total: marime(total) })); },
      }))
      .then((r) => {
        if (!r.ok) {
          setStare('');
          setEroare(t('proiecte.cont.refuz.fisier', { detaliu: r.detaliu ?? r.motiv }));
          return undefined;
        }
        return reciteste().then(() => {
          setStare(veche
            ? t('proiecte.cont.versiuni.adusa', { v: versiune, din: pc.nume, nume: r.proiect.nume })
            : t('proiecte.cont.adus', { nume: r.proiect.nume }));
        });
      })
      .catch((e: unknown) => { setStare(''); setEroare(refuzCont(e, pc.nume)); })
      .finally(() => { setOcupat(false); });
  };
  /**
   * Coșul contului: „Șterge din cont” îl duce acolo (se readuce `ZILE_COS_CONT` zile), „Readu” îl scoate, „Șterge de tot…”
   * (după întrebare) îl scoate din cont. Proiectul din browser, chiar legat, nu se atinge.
   */
  const cosulContului = (pc: ProiectInCont, actiune: 'sterge' | 'readu' | 'stergeDeTot'): void => {
    if (uid === null || ocupat) return;
    curata();
    setOcupat(true);
    modulCont()
      .then((m) => m.cosCont(cheama, actiune, pc.id))
      .then(() => citesteCont())
      .then(() => {
        setStare(actiune === 'sterge' ? t('proiecte.cont.sters', { nume: pc.nume, zile: ZILE_COS_CONT })
          : actiune === 'readu' ? t('proiecte.cont.readus', { nume: pc.nume }) : t('proiecte.cont.sters-de-tot', { nume: pc.nume }));
      })
      .catch((e: unknown) => { setEroare(refuzCont(e, pc.nume)); })
      .finally(() => { setOcupat(false); });
  };
  /** „Versiunile”: cele păstrate ale proiectului filei, după salvarea lui și nota ei; a doua apăsare le închide. */
  const arataVersiunile = (): void => {
    const deschise = versiuni !== null;
    curata();
    if (!deschise) void asteaptaSalvarea().catch(() => undefined).then(() => versiunileProiectului(idProiect)).then(setVersiuni).catch(nereusit);
  };
  /** „Deschide ca proiect nou”: versiunea intră în listă alături; proiectul filei nu se atinge. */
  const deschideVersiuneaAleasa = (rev: number): void => {
    const din = toate?.find((p) => p.id === idProiect)?.nume ?? prefix;
    curata();
    deschideVersiunea(idProiect, rev, numeIncaput(din, ` ${t('proiecte.versiuni.nume', { rev })}`), prefix).then((r) => {
      if (!r.ok) {
        setEroare(t(`proiecte.versiuni.refuz.${r.motiv}`, { rev, detaliu: r.detaliu ?? '' }));
        return undefined;
      }
      return reciteste().then(() => { setStare(t('proiecte.versiuni.adusa', { rev, nume: r.proiect.nume, din })); });
    }).catch(nereusit);
  };
  /** „Salvează ca fișier…”: arhiva se pregătește din ultima versiune păstrată (pentru proiectul filei, după salvarea lui). */
  const alegeFisierul = (p: ProiectListat, leg: ReadonlyMap<string, Legat> = legaturi): void => {
    curata();
    void (p.id === idProiect ? asteaptaSalvarea().catch(() => undefined) : Promise.resolve())
      .then(() => pregatesteFisier(p.id, prefix))
      .then((f) => {
        // Un proiect legat pornește cu bifa cu care a fost scris fișierul lui ultima oară.
        // O arhivă cu resurse prea mare ca să se deschidă se salvează doar fără ele.
        if (f) setFisier({ p, f, fara: f.cu === null || (leg.get(p.id)?.faraResurse ?? false) });
        else setEroare(t('proiecte.fisier.gol', { nume: p.nume }));
      })
      .catch(nereusit);
  };
  /** Ce s-a ales dintr-o scriere în fișierul legat: mesajul, întrebarea fișierului schimbat pe disc sau refuzul. */
  const dupaScriere = (p: ProiectListat, r: RezultatScriere, fara?: boolean): Promise<void> | undefined => {
    curata();
    if (r.ok) return reciteste().then(() => { setStare(t('proiecte.fisier.salvat.in', { fisier: r.fisier })); });
    if (r.motiv === 'schimbat') setSchimbat({ p, fisier: r.fisier, ...(fara === undefined ? {} : { fara }) });
    else if (r.motiv === 'gol') setEroare(t('proiecte.fisier.gol', { nume: p.nume }));
    else if (r.motiv === 'nelegat') return reciteste();
    else if (r.motiv === 'lipsa') setLipsesc({ n: r.lipsa ?? 0, da: () => { scrieInLegat(p, { peste: true, faraCeLipseste: true, ...(fara === undefined ? {} : { faraResurse: fara }) }); } });
    else setEroare(t(`proiecte.legat.refuz.${r.motiv}`, { fisier: r.fisier, detaliu: r.detaliu ?? '' }));
    return undefined;
  };
  /** Scrie proiectul în fișierul de care e legat (din panou, cu bifa lui; ori „Scrie peste”, după întrebare). */
  const scrieInLegat = (p: ProiectListat, cum: CumSeScrie): void => {
    salveazaLegat(p.id, prefix, p.id === idProiect ? asteaptaSalvarea : () => Promise.resolve(), cum).then((r) => dupaScriere(p, r, cum.faraResurse)).catch(nereusit);
  };
  /**
   * „Salvează” din panou. Cu ferestrele de fișiere ale browserului (Chrome, Edge), omul alege unde, iar proiectul rămâne
   * legat de fișierul ales; fără ele, fișierul se descarcă. Dacă omul închide fereastra fără să aleagă, panoul rămâne.
   */
  const salveazaFisierul = (): void => {
    if (!fisier) return;
    const { p, f, fara } = fisier;
    if (!areFerestre()) {
      descarca(f.nume, (fara ? null : f.cu) ?? f.fara);
      curata();
      setStare(t('proiecte.fisier.salvat', { fisier: f.nume }));
      return;
    }
    alegeDeSalvat(f.nume, t('proiecte.fisier.tip')).then((maner) => {
      if (!maner) return undefined;
      return scrieSiLeaga(p.id, maner, f, fara).then((r) => {
        curata();
        if (!r.ok) {
          setEroare(t('proiecte.legat.refuz.scriere', { fisier: r.fisier, detaliu: r.detaliu ?? '' }));
          return undefined;
        }
        return reciteste().then(() => { setStare(t('proiecte.fisier.salvat.legat', { fisier: r.fisier })); });
      });
    }).catch(nereusit);
  };
  /**
   * „Deschide un fișier…”: fișierul intră în listă ca proiect nou; un refuz își spune motivul și nu schimbă nimic. Cu mânerul
   * lui (ales în fereastra de fișiere a browserului), o arhivă `.cvs2` rămâne legată de proiectul adus.
   */
  const aduFisierul = (fis: File, maner?: FileSystemFileHandle): void => {
    curata();
    fis.arrayBuffer().then((b) => deschideFisier(new Uint8Array(b), fis.name, prefix)).then((r) => {
      if (!r.ok) {
        setEroare(t(`proiecte.fisier.refuz.${r.motiv}`, { fisier: fis.name, detaliu: r.detaliu ?? '' }));
        return undefined;
      }
      const legat = maner !== undefined && seLeaga(r.fel);
      return (legat ? leagaDeschis(r.proiect.id, maner, fis, r.rev, r.faraResurse) : Promise.resolve()).then(reciteste).then(() => {
        const nume = r.proiect.nume;
        const adus = r.faraResurse ? t('proiecte.fisier.adus.fara', { nume }) : r.lipsa > 0 ? t('proiecte.fisier.adus.lipsa', { nume, n: r.lipsa }) : t('proiecte.fisier.adus', { nume });
        setStare(legat ? `${adus} ${t('proiecte.legat.adus', { fisier: maner.name })}` : adus);
      });
    }).catch(nereusit);
  };
  /** Fișierul de deschis: din fereastra de fișiere a browserului, unde există; altfel din câmpul paginii. */
  const alegeDeschiderea = (): void => {
    if (!areFerestre()) {
      intrareFisier.current?.click();
      return;
    }
    curata();
    alegeDeDeschis(t('proiecte.fisier.tip')).then((maner) => (maner ? maner.getFile().then((f) => { aduFisierul(f, maner); }) : undefined)).catch(nereusit);
  };
  /** „Dezleagă”: proiectul nu mai e legat de fișier; fișierul de pe disc rămâne cum era. */
  const dezleagaProiectul = (p: ProiectListat, fisierLegat: string): void => {
    curata();
    dezleaga(p.id).then(reciteste).then(() => { setStare(t('proiecte.legat.dezlegat', { nume: p.nume, fisier: fisierLegat })); }).catch(nereusit);
  };
  /** O copie a proiectului; pentru cel al filei, întâi salvarea lui, ca să fie copiată ultima versiune. */
  const duplicaProiectul = (p: ProiectListat): void => {
    curata();
    void (p.id === idProiect ? asteaptaSalvarea().catch(() => undefined) : Promise.resolve())
      .then(() => duplica(p.id, prefix, Date.now()))
      .then((c) => reciteste().then(() => { if (c) setStare(t('proiecte.stare.copie', { copie: c.nume, nume: p.nume })); }))
      .catch(nereusit);
  };
  /** „Șterge” mută proiectul în „Proiecte șterse”: se poate readuce, deci nu întreabă. */
  const stergeProiectul = (p: ProiectListat): void => {
    curata();
    sterge(p.id, prefix, Date.now(), idProiect).then((r) => {
      if (r === 'deschis') {
        setEroare(t('proiecte.sterge.deschis', { nume: p.nume }));
        return undefined;
      }
      return reciteste().then(() => { if (r === 'ok') setStare(t('proiecte.stare.sters', { nume: p.nume, zile: ZILE_COS })); });
    }).catch(nereusit);
  };
  const readuProiectul = (p: ProiectListat): void => {
    curata();
    readu(p.id, prefix).then((x) => reciteste().then(() => { if (x) setStare(t('proiecte.stare.readus', { nume: x.nume })); })).catch(nereusit);
  };
  const stergeDeTotProiectul = (p: ProiectListat): void => {
    curata();
    stergeDeTot(p.id).then((r) => {
      if (r === 'deschis') {
        setEroare(t('proiecte.sterge.deschis', { nume: p.nume }));
        return undefined;
      }
      return reciteste();
    }).catch(nereusit);
  };
  const tastaInNume = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape') return;
    // Escape în câmp renunță la redenumire, nu închide fereastra.
    ev.preventDefault();
    ev.stopPropagation();
    focusDupa.current = redenumit?.id ?? null;
    setRedenumit(null);
    setToate((l) => (l ? [...l] : l));
  };
  const cand = new Intl.DateTimeFormat(limba(), { dateStyle: 'medium', timeStyle: 'short' });
  /** Versiunile vin una după alta, la secunde: clipa lor se scrie cu secundele. */
  const candVersiune = new Intl.DateTimeFormat(limba(), { dateStyle: 'medium', timeStyle: 'medium' });
  const data = (p: ProiectListat): string => {
    const x = atins(p);
    if (x === null) return '';
    return t(p.schimbat !== null ? 'proiecte.schimbat' : 'proiecte.facut', { cand: cand.format(x) });
  };

  /** De ce nu se poate schimba proiectul filei acum (în sfatul butoanelor oprite), sau nimic. */
  const oprit = lucrare ? t('proiecte.lucrare') : undefined;

  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="proiecte-titlu" data-testid="dialog-proiecte"
      onMouseDown={(ev) => { if (ev.target === ev.currentTarget) onInchide(); }}>
      <div ref={cutie} className="dialog-cutie dialog-proiecte">
        <h2 id="proiecte-titlu">{t('vedere.proiecte')}</h2>
        <p className="proiecte-intro">{t('proiecte.intro')}</p>
        {lucrare ? <p className="proiecte-lucrare" data-testid="proiecte-lucrare" role="note">{t('proiecte.lucrare')}</p> : null}
        {lasat ? (
          <div className="proiecte-fisier" data-testid="proiecte-lasat" role="group">
            <p>{t('proiecte.fisier.lasat', { fisier: lasat.name })}</p>
            <div className="proiect-butoane">
              <button type="button" data-buton="lasat-deschide" onClick={() => { setLasat(null); aduFisierul(lasat); }}>{t('proiecte.fisier.lasat.da')}</button>
              <button type="button" data-buton="lasat-renunta" onClick={() => { setLasat(null); }}>{t('proiecte.renunta')}</button>
            </div>
          </div>
        ) : null}
        {pleaca !== null ? (
          <div className="proiecte-fisier" data-testid="proiecte-pleaca" role="group" aria-labelledby="proiecte-pleaca-text">
            <p id="proiecte-pleaca-text">{t('proiecte.pleaca')}</p>
            <div className="proiect-butoane">
              <button type="button" data-buton="pleaca-da" onClick={() => {
                plecare.current = true;
                // Acordul e pentru plecarea de acum: un gest al omului pe pagina încă aici îl ia înapoi (felia 3.Bv-4).
                const gest = new AbortController();
                for (const tip of ['pointerdown', 'keydown']) {
                  addEventListener(tip, () => { gest.abort(); plecare.current = false; }, { capture: true, signal: gest.signal });
                }
                scoateIntrebarea();
                pleaca();
              }}>{t('proiecte.pleaca.da')}</button>
              <button type="button" data-buton="pleaca-renunta" autoFocus onClick={scoateIntrebarea}>{t('proiecte.renunta')}</button>
            </div>
          </div>
        ) : null}
        {lipsesc ? (
          <div className="proiecte-fisier" data-testid="proiecte-lipsa" role="group" aria-labelledby="proiecte-lipsa-text">
            <p id="proiecte-lipsa-text">{t(lipsesc.cont ? 'proiecte.cont.lipsa' : 'proiecte.lipsa', { n: lipsesc.n })}</p>
            <div className="proiect-butoane">
              <button type="button" data-buton="lipsa-da" onClick={() => { setLipsesc(null); lipsesc.da(); }}>{t('proiecte.lipsa.da')}</button>
              <button type="button" data-buton="lipsa-renunta" onClick={() => { setLipsesc(null); }}>{t('proiecte.renunta')}</button>
            </div>
          </div>
        ) : null}
        {schimbat ? (
          <div className="proiecte-fisier" data-testid="proiecte-schimbat" role="group" aria-labelledby="proiecte-pe-disc">
            <p id="proiecte-pe-disc">{t('proiecte.pe-disc', { fisier: schimbat.fisier })}</p>
            <p className="proiecte-nota">{t('proiecte.pe-disc.nota')}</p>
            <div className="proiect-butoane">
              <button type="button" data-buton="schimbat-scrie"
                onClick={() => { scrieInLegat(schimbat.p, { peste: true, ...(schimbat.fara === undefined ? {} : { faraResurse: schimbat.fara }) }); }}>{t('proiecte.pe-disc.scrie')}</button>
              <button type="button" data-buton="schimbat-renunta" onClick={() => { setSchimbat(null); }}>{t('proiecte.renunta')}</button>
            </div>
          </div>
        ) : null}
        {conflict ? (
          <div className="proiecte-fisier" data-testid="proiecte-conflict" role="group" aria-labelledby="proiecte-conflict-titlu">
            <p id="proiecte-conflict-titlu">{t('proiecte.cont.conflict', { nume: conflict.p.nume, v: conflict.versiune, cand: cand.format(conflict.la) })}</p>
            <p className="proiecte-nota">{t('proiecte.cont.conflict.nota')}</p>
            <div className="proiect-butoane">
              <button type="button" data-buton="conflict-scrie" disabled={ocupat} onClick={() => { salveazaInContul(conflict.p, conflict.versiune); }}>{t('proiecte.cont.conflict.scrie')}</button>
              {(() => {
                const pc = dinCont?.proiecte.find((x) => x.id === conflict.p.cont?.id && x.stersLa === null);
                return pc ? <button type="button" data-buton="conflict-adu" disabled={ocupat} onClick={() => { aduDinCont(pc); }}>{t('proiecte.cont.conflict.adu')}</button> : null;
              })()}
              <button type="button" data-buton="conflict-renunta" onClick={() => { setConflict(null); }}>{t('proiecte.renunta')}</button>
            </div>
          </div>
        ) : null}
        <div className="proiecte-corp">
          <section className="proiecte-lista" aria-labelledby="proiecte-lista-titlu">
            <h3 id="proiecte-lista-titlu">{t('proiecte.lista')}</h3>
            {lista === null && eroare === '' ? <p role="status">{t('proiecte.se-citeste')}</p> : null}
            <ul data-testid="proiecte-lista">
              {(lista ?? []).map((p) => {
                const aici = p.id === idProiect;
                const seRedenumeste = redenumit?.id === p.id;
                const legat = legaturi.get(p.id);
                return (
                  <li key={p.id} className="proiect" data-proiect={p.id}>
                    <Miniatura p={p} />
                    <div className="proiect-corp">
                    {seRedenumeste ? (
                      <form className="proiect-redenumire" onSubmit={salveazaNumele}>
                        <input data-camp="nume" type="text" autoFocus aria-label={t('proiecte.nume')} value={redenumit.text} maxLength={200}
                          aria-invalid={redenumit.gresit} aria-describedby={redenumit.gresit ? `proiect-gresit-${p.id}` : undefined}
                          onChange={(ev) => { setRedenumit({ id: p.id, text: ev.currentTarget.value, gresit: false }); }} onKeyDown={tastaInNume} />
                        <button type="submit" data-buton="salveaza">{t('proiecte.salveaza')}</button>
                        <button type="button" data-buton="renunta" onClick={() => { focusDupa.current = p.id; setRedenumit(null); setToate((l) => (l ? [...l] : l)); }}>{t('proiecte.renunta')}</button>
                        {redenumit.gresit ? <p id={`proiect-gresit-${p.id}`} className="proiect-gresit" role="alert">{t('proiecte.nume-gresit')}</p> : null}
                      </form>
                    ) : (
                      <>
                        <div className="proiect-cap">
                          <strong className="proiect-nume" translate="no">{p.nume}</strong>
                          {aici ? <span className="proiect-deschis" data-deschis="">{t('proiecte.deschis')}</span> : null}
                          <small className="proiect-cand">{data(p)}</small>
                          {p.foaie ? <small className="proiect-foaie">{foaiePeRand(p.foaie)}</small> : null}
                        </div>
                        {legat ? (
                          <p className="proiect-legat" data-legat="">
                            <span>
                              {t('proiecte.legat.inainte')}<span data-legat-fisier="" translate="no">{legat.fisier}</span>{t('proiecte.legat.dupa')}
                              {' · '}<span data-legat-stare={legat.stare}>{t(`proiecte.legat.${legat.stare}`)}</span>
                            </span>
                            <button type="button" data-buton="dezleaga" onClick={() => { dezleagaProiectul(p, legat.fisier); }}>{t('proiecte.legat.dezleaga')}</button>
                          </p>
                        ) : null}
                        {uid !== null && dinCont && p.cont ? (() => {
                          const s = stareInCont(p.cont, uid, revizii.get(p.id) ?? null, dinCont.proiecte.find((x) => x.id === p.cont?.id));
                          return s === 'nelegat' ? null : <p className="proiect-legat proiect-in-cont" data-cont-stare={s}>{t(`proiecte.cont.stare.${s}`)}</p>;
                        })() : null}
                        <div className="proiect-butoane">
                          {aici && trimite && peTelefon() ? (
                            <button type="button" className="principal" data-buton="trimite-masina" disabled={ocupat} onClick={() => { onInchide(); trimite(); }}>{t('proiecte.trimite')}</button>
                          ) : null}
                          <button type="button" data-buton="deschide" disabled={ocupat || (lucrare && !aici)} title={aici ? undefined : oprit}
                            onClick={() => { if (aici) onInchide(); else pleacaPe(p.id); }}>
                            {t(aici ? 'proiecte.inapoi' : 'proiecte.deschide')}
                          </button>
                          {aici ? null : (
                            <button type="button" data-buton="fila-noua" onClick={() => { window.open(adresaProiect(p.id), '_blank', 'noopener'); }}>{t('proiecte.fila-noua')}</button>
                          )}
                          <button type="button" data-buton="redenumeste" onClick={() => { setRedenumit({ id: p.id, text: p.nume, gresit: false }); }}>{t('proiecte.redenumeste')}</button>
                          <button type="button" data-buton="duplica" onClick={() => { duplicaProiectul(p); }}>{t('proiecte.duplica')}</button>
                          <button type="button" data-buton="fisier" onClick={() => { alegeFisierul(p); }}>{t('proiecte.fisier')}</button>
                          {uid !== null ? (
                            <button type="button" data-buton="salveaza-cont" disabled={ocupat || dinCont?.poateScrie === false}
                              title={dinCont?.poateScrie === false ? t('proiecte.cont.refuz.drept') : undefined}
                              onClick={() => { salveazaInContul(p); }}>{t('proiecte.cont.salveaza')}</button>
                          ) : null}
                          {aici ? <button type="button" data-buton="versiuni" aria-expanded={versiuni !== null} onClick={arataVersiunile}>{t('proiecte.versiuni')}</button> : null}
                          <button type="button" data-buton="sterge" disabled={aici} title={aici ? t('proiecte.sterge.aici') : undefined}
                            onClick={() => { stergeProiectul(p); }}>{t('proiecte.sterge')}</button>
                        </div>
                      </>
                    )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {fisier ? (
              <div className="proiecte-fisier" data-testid="proiecte-fisier" role="group" aria-labelledby="proiecte-fisier-titlu">
                <p id="proiecte-fisier-titlu"><strong>{t('proiecte.fisier.titlu', { nume: fisier.p.nume })}</strong></p>
                {fisier.f.resurse > 0 ? (
                  <>
                    <p data-fisier="marime-cu">{fisier.f.cu ? t('proiecte.fisier.marime-cu', { marime: marime(fisier.f.cu.length) }) : t('proiecte.fisier.prea-mare')}</p>
                    <p data-fisier="marime-fara">{t('proiecte.fisier.marime-fara', { marime: marime(fisier.f.fara.length) })}</p>
                    <label>
                      <input type="checkbox" data-camp="fisier-fara-resurse" checked={fisier.fara} disabled={fisier.f.cu === null} onChange={(ev) => { setFisier({ ...fisier, fara: ev.currentTarget.checked }); }} />
                      {' '}{t('proiecte.fisier.fara')}
                    </label>
                    {fisier.fara ? <p className="proiecte-nota">{t('proiecte.fisier.fara.nota')}</p> : null}
                  </>
                ) : <p data-fisier="marime">{t('proiecte.fisier.marime', { marime: marime(fisier.f.fara.length) })}</p>}
                {fisier.f.lipsa > 0 ? <p className="proiecte-nota" data-fisier="lipsa">{t('proiecte.fisier.lipsa', { n: fisier.f.lipsa })}</p> : null}
                <div className="proiect-butoane">
                  {legaturi.has(fisier.p.id) && areFerestre() ? (
                    <button type="button" data-buton="fisier-salveaza-legat" onClick={() => { scrieInLegat(fisier.p, { faraResurse: fisier.fara }); }}>
                      {t('proiecte.fisier.salveaza-legat', { fisier: legaturi.get(fisier.p.id)?.fisier ?? '' })}
                    </button>
                  ) : null}
                  <button type="button" data-buton="fisier-salveaza" onClick={salveazaFisierul}>
                    {t(legaturi.has(fisier.p.id) && areFerestre() ? 'proiecte.fisier.salveaza-alt' : 'proiecte.fisier.salveaza')}
                  </button>
                  <button type="button" data-buton="fisier-renunta" onClick={() => { setFisier(null); }}>{t('proiecte.renunta')}</button>
                </div>
              </div>
            ) : null}
            {versiuni ? (
              <div className="proiecte-fisier proiecte-versiuni" data-testid="proiecte-versiuni" role="group" aria-labelledby="proiecte-versiuni-titlu">
                <h4 id="proiecte-versiuni-titlu">{t('proiecte.versiuni.titlu', { nume: toate?.find((p) => p.id === idProiect)?.nume ?? prefix })}</h4>
                {versiuni.length === 0 ? <p data-versiuni-gol="">{t('proiecte.versiuni.gol')}</p> : (
                  <>
                    <p className="proiecte-nota" data-versiuni-nota="">{t('proiecte.versiuni.nota', { n: VERSIUNI_PASTRATE })}</p>
                    <ul className="versiuni-lista">
                      {versiuni.map((v) => {
                        const actiune = v.actiune === null ? null : numeActiune(v.actiune);
                        return (
                          <li key={v.rev} data-versiune={v.rev} data-acum={v.curenta ? '' : undefined}>
                            <span className="versiune-cap">
                              <strong id={`versiune-${v.rev}`} data-versiune-rev="">{t('proiecte.versiuni.rev', { rev: v.rev })}</strong>
                              {v.curenta ? <span className="proiect-deschis" data-versiune-acum="">{t('proiecte.versiuni.acum')}</span> : null}
                              {v.la === null ? null : <time dateTime={new Date(v.la).toISOString()}>{candVersiune.format(v.la)}</time>}
                              {actiune === null ? null : <span data-versiune-actiune="">{actiune}</span>}
                            </span>
                            {v.curenta ? null : (
                              <button type="button" data-buton="versiune-deschide" aria-describedby={`versiune-${v.rev}`}
                                onClick={() => { deschideVersiuneaAleasa(v.rev); }}>{t('proiecte.versiuni.deschide')}</button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
                <div className="proiect-butoane">
                  <button type="button" data-buton="versiuni-inchide" onClick={() => { setVersiuni(null); }}>{t('proiecte.inchide')}</button>
                </div>
              </div>
            ) : null}
            {cosul.length > 0 ? (
              <details className="proiecte-sterse" data-testid="proiecte-sterse">
                <summary>{t('proiecte.sterse', { cate: cosul.length })}</summary>
                <ul>
                  {cosul.map((p) => {
                    const zile = zileRamase(p, Date.now()) ?? 0;
                    return (
                      <li key={p.id} className="proiect" data-proiect-sters={p.id}>
                        <Miniatura p={p} />
                        <div className="proiect-corp">
                        <div className="proiect-cap">
                          <strong className="proiect-nume" translate="no">{p.nume}</strong>
                          <small className="proiect-cand">{zile > 0 ? t('proiecte.sterse.zile', { n: zile }) : t('proiecte.sterse.azi')}</small>
                        </div>
                        {intrebare === p.id ? (
                          <div className="proiect-butoane proiect-intrebare" data-intrebare="" role="group">
                            <p>{t('proiecte.sterge-de-tot.intrebare', { nume: p.nume })}</p>
                            <button type="button" data-buton="da-sterge" onClick={() => { stergeDeTotProiectul(p); }}>{t('proiecte.sterge-de-tot.da')}</button>
                            <button type="button" data-buton="nu-sterge" onClick={() => { setIntrebare(null); }}>{t('proiecte.renunta')}</button>
                          </div>
                        ) : (
                          <div className="proiect-butoane">
                            <button type="button" data-buton="readu" onClick={() => { readuProiectul(p); }}>{t('proiecte.readu')}</button>
                            <button type="button" data-buton="sterge-de-tot" onClick={() => { setIntrebare(p.id); }}>{t('proiecte.sterge-de-tot')}</button>
                          </div>
                        )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ) : null}
            {uid !== null ? (
              <section className="proiecte-cont" data-testid="proiecte-cont" aria-labelledby="proiecte-cont-titlu">
                <h3 id="proiecte-cont-titlu" tabIndex={-1}>{t('proiecte.cont.titlu')}</h3>
                <p className="proiecte-nota">{t('proiecte.cont.intro')}</p>
                {dinCont === null && eroareCont === '' ? <p role="status">{t('proiecte.cont.se-citeste')}</p> : null}
                {eroareCont !== '' ? <p className="proiecte-eroare" data-cont-eroare="">{eroareCont}</p> : null}
                {dinCont ? (
                  <>
                    <p data-cont-spatiu="">{t('proiecte.cont.spatiu', { folosit: marime(dinCont.folosit), spatiu: marime(dinCont.spatiu) })}</p>
                    {dinCont.poateScrie ? null : <p className="proiecte-nota" data-cont-doar-citire="">{t('proiecte.cont.doar-citire')}</p>}
                    {dinCont.proiecte.filter((x) => x.stersLa === null).length === 0 ? <p data-cont-gol="">{t('proiecte.cont.gol')}</p> : (
                      <ul data-testid="proiecte-cont-lista">
                        {dinCont.proiecte.filter((x) => x.stersLa === null).map((pc) => {
                          const v = pc.versiuni.find((x) => x.v === pc.versiune) ?? pc.versiuni[0];
                          return (
                            <li key={pc.id} className="proiect" data-proiect-cont={pc.id}>
                              <div className="proiect-corp">
                                <div className="proiect-cap">
                                  <strong className="proiect-nume" translate="no">{pc.nume}</strong>
                                  {v ? <small className="proiect-cand" data-cont-versiune={pc.versiune}>{t('proiecte.cont.versiunea', { v: pc.versiune, cand: cand.format(v.la), marime: marime(v.marime) })}</small> : null}
                                </div>
                                <div className="proiect-butoane">
                                  <button type="button" data-buton="adu-aici" disabled={ocupat} onClick={() => { aduDinCont(pc); }}>{t('proiecte.cont.adu')}</button>
                                  {pc.versiuni.length > 1 ? (
                                    <button type="button" data-buton="versiuni-cont" aria-expanded={versiuniCont === pc.id}
                                      onClick={() => { setVersiuniCont(versiuniCont === pc.id ? null : pc.id); }}>{t('proiecte.cont.versiuni', { n: pc.versiuni.length })}</button>
                                  ) : null}
                                  <button type="button" data-buton="sterge-cont" disabled={ocupat} onClick={() => { cosulContului(pc, 'sterge'); }}>{t('proiecte.cont.sterge')}</button>
                                </div>
                                {versiuniCont === pc.id ? (
                                  <ol className="versiuni-lista" data-testid="proiecte-cont-versiuni">
                                    {pc.versiuni.map((x) => (
                                      <li key={x.v} data-versiune-cont={x.v}>
                                        <span>{t('proiecte.cont.versiunea', { v: x.v, cand: cand.format(x.la), marime: marime(x.marime) })}</span>
                                        {x.v === pc.versiune ? <small> · {t('proiecte.cont.versiuni.acum')}</small> : (
                                          <button type="button" data-buton="adu-versiunea" disabled={ocupat} onClick={() => { aduDinCont(pc, x.v); }}>{t('proiecte.cont.versiuni.adu')}</button>
                                        )}
                                      </li>
                                    ))}
                                  </ol>
                                ) : null}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {dinCont.proiecte.some((x) => x.stersLa !== null) ? (
                      <details className="proiecte-sterse" data-testid="proiecte-cont-cos">
                        <summary>{t('proiecte.cont.cos', { cate: dinCont.proiecte.filter((x) => x.stersLa !== null).length })}</summary>
                        <ul>
                          {dinCont.proiecte.filter((x) => x.stersLa !== null).map((pc) => {
                            const zile = zileRamaseCont(pc.stersLa ?? 0, Date.now());
                            return (
                              <li key={pc.id} className="proiect" data-proiect-cont-sters={pc.id}>
                                <div className="proiect-corp">
                                  <div className="proiect-cap">
                                    <strong className="proiect-nume" translate="no">{pc.nume}</strong>
                                    <small className="proiect-cand">{zile > 0 ? t('proiecte.cont.cos.zile', { n: zile }) : t('proiecte.cont.cos.azi')}</small>
                                  </div>
                                  {intrebare === `cont:${pc.id}` ? (
                                    <div className="proiect-butoane proiect-intrebare" data-intrebare="" role="group">
                                      <p>{t('proiecte.cont.sterge-de-tot.intrebare', { nume: pc.nume })}</p>
                                      <button type="button" data-buton="da-sterge-cont" disabled={ocupat} onClick={() => { cosulContului(pc, 'stergeDeTot'); }}>{t('proiecte.cont.sterge-de-tot.da')}</button>
                                      <button type="button" data-buton="nu-sterge-cont" onClick={() => { setIntrebare(null); }}>{t('proiecte.renunta')}</button>
                                    </div>
                                  ) : (
                                    <div className="proiect-butoane">
                                      <button type="button" data-buton="readu-cont" disabled={ocupat || !dinCont.poateScrie} onClick={() => { cosulContului(pc, 'readu'); }}>{t('proiecte.cont.readu')}</button>
                                      <button type="button" data-buton="sterge-de-tot-cont" disabled={ocupat} onClick={() => { setIntrebare(`cont:${pc.id}`); }}>{t('proiecte.cont.sterge-de-tot')}</button>
                                    </div>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </details>
                    ) : null}
                  </>
                ) : null}
              </section>
            ) : null}
          </section>
          <form className="proiecte-nou" aria-labelledby="proiecte-nou-titlu" onSubmit={creeaza}>
            <h3 id="proiecte-nou-titlu">{t('proiecte.nou')}</h3>
            <label htmlFor="proiect-nou-nume">{t('proiecte.nou.nume')}</label>
            <input id="proiect-nou-nume" type="text" value={numeNouScris} maxLength={200} placeholder={lista ? numeNou(lista.map((p) => p.nume), prefix) : ''}
              onChange={(ev) => { setNumeNouScris(ev.currentTarget.value); }} />
            <button type="submit" data-buton="creeaza" disabled={ocupat || lucrare || lista === null} title={oprit}>{t('proiecte.nou.creeaza')}</button>
            <p className="proiecte-nota">{t('proiecte.nou.nota')}</p>
            <h3>{t('proiecte.fisier.deschide.titlu')}</h3>
            <button type="button" data-buton="deschide-fisier" onClick={alegeDeschiderea}>{t('proiecte.fisier.deschide')}</button>
            <input ref={intrareFisier} type="file" accept=".cvs2,.json,.gz" hidden data-camp="fisier-proiect"
              onChange={(ev) => {
                const f = ev.currentTarget.files?.[0];
                ev.currentTarget.value = '';
                if (f) aduFisierul(f);
              }} />
            <p className="proiecte-nota">{t('proiecte.fisier.deschide.nota')}</p>
          </form>
        </div>
        <p className="proiecte-stare" data-testid="proiecte-stare" role="status">{stare}</p>
        <p className="proiecte-eroare" role="alert">{eroare}</p>
        <div className="butoane">
          <button type="button" data-buton="inchide" onClick={onInchide}>{t('proiecte.inchide')}</button>
        </div>
      </div>
    </div>
  );
}
