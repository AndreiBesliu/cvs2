/**
 * Panoul „Abonamentul” (ADR 0400 §D, felia 29.A↑e), din meniul contului: planul de acum (proba cu zilele rămase, nivelul, data
 * reînnoirii sau a sfârșitului, plata eșuată cu ce face), nivelurile de vânzare cu ce conțin, lunar / anual, „Alege” (Checkout
 * Stripe) și „Gestionează plata și facturile” (portalul). Eticheta „MOD DE TEST” cât plata e de test; „Plata vine în curând”
 * fără Stripe (live până la CAEN, Q5 a). O bucată a ei, la cerere, doar online (`DOAR_ONLINE`, plafonul ei); cererile pleacă
 * prin bucata contului (`cheamaAbonamentul`), singura cu Firebase.
 */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { Perioada } from '../../shared/abonamente.ts';
import type { CerereAbonament, RaspunsCatalogCont, RaspunsPlata } from '../../shared/abonamentCont.ts';
import '../i18n/abonament.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import { useEscapeFereastra } from '../ui/escapeFereastra.ts';
import { useLimba } from '../ui/useLimba.ts';
import { abonamentPlatit, dreptInUrma, alegerea, liniaPlanului, pretText, type Intoarcere } from './abonamentPanou.ts';
import { refuzAbonament } from './refuzAbonament.ts';
import type { Config } from './config.ts';
import { useContTinut } from './dreptCont.ts';
import './abonament.css';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

type Citire = { readonly fel: 'se-incarca' } | { readonly fel: 'offline' } | { readonly fel: 'eroare'; readonly motiv: string } | { readonly fel: 'gata'; readonly r: RaspunsCatalogCont };

/** Motivul, în limba omului: refuzul serverului după codul lui (ADR 0156); altfel mesajul erorii de aici. */
const motivDin = (e: unknown): string => {
  const r = refuzAbonament(e);
  return r === null ? (e instanceof Error ? e.message : String(e)) : t(r.cheie);
};

/** De câte ori se recitește catalogul după `?abonament=platit`, la `PAUZA_PLATA_MS`, până ajunge abonamentul în cont. */
const INCERCARI_PLATA = 10;
const PAUZA_PLATA_MS = 3000;

export function PanouAbonament({ config, onInchide, intoarcere, mergi = (url) => { location.assign(url); } }: {
  readonly config: Config | null;
  /** Întoarcerea din Checkout (felia 29.A↑e-2): după plată, panoul așteaptă webhook-ul, apoi reconfirmă contul. */
  readonly intoarcere?: Intoarcere;
  readonly onInchide: () => void;
  /** Unde duce o adresă Stripe (Checkout, portalul); probele o înlocuiesc. */
  readonly mergi?: (url: string) => void;
}): ReactElement {
  const l = useLimba();
  const cont = useContTinut();
  const [citire, setCitire] = useState<Citire>({ fel: 'se-incarca' });
  const [rand, setRand] = useState(0);
  const [perioada, setPerioada] = useState<Perioada>('luna');
  const [lucreaza, setLucreaza] = useState<string | null>(null);
  const [refuz, setRefuz] = useState<string | null>(null);
  const [plata, setPlata] = useState<'asteapta' | 'gata' | 'intarzie' | null>(intoarcere === 'platit' ? 'asteapta' : null);
  const incercari = useRef(0);
  const cutie = useRef<HTMLDivElement>(null);

  const cheama = (cerere: CerereAbonament): Promise<RaspunsCatalogCont | RaspunsPlata> => {
    if (config === null) return Promise.reject(new Error(t('abonament.refuz.instanta')));
    if (cont === null) return Promise.reject(new Error(t('abonament.offline')));
    return import('./PanouCont.tsx').then((m) => m.cheamaAbonamentul(config, cont.uid, cerere));
  };

  useEffect(() => {
    let viu = true;
    if (!navigator.onLine) {
      setCitire({ fel: 'offline' });
      return undefined;
    }
    // O recitire după plată nu golește panoul: rămâne ce se vedea, cu nota întoarcerii deasupra.
    if (incercari.current === 0) setCitire({ fel: 'se-incarca' });
    cheama({ actiune: 'catalog' }).then(
      (r) => { if (viu) setCitire({ fel: 'gata', r: r as RaspunsCatalogCont }); },
      (e: unknown) => { if (viu) setCitire({ fel: 'eroare', motiv: motivDin(e) }); },
    );
    return () => { viu = false; };
    // Contul și configurația nu se schimbă cât panoul e deschis; „Încearcă din nou” crește `rand`.
  }, [rand]);
  // După plată, webhook-ul scrie abonamentul în cont în câteva secunde: catalogul se recitește până îl spune (sau până întârzie).
  useEffect(() => {
    if (plata !== 'asteapta' || citire.fel !== 'gata') return undefined;
    if (abonamentPlatit(citire.r)) { setPlata('gata'); return undefined; }
    if (incercari.current >= INCERCARI_PLATA) { setPlata('intarzie'); return undefined; }
    const ceas = setTimeout(() => { incercari.current += 1; setRand((n) => n + 1); }, PAUZA_PLATA_MS);
    return () => { clearTimeout(ceas); };
  }, [plata, citire]);
  // Catalogul spune un abonament plătit pe care dreptul ținut nu-l are încă: contul se reconfirmă (o dată pe deschidere), ca
  // exportul și senderul să se deschidă fără reîncărcare, oricând ar fi ajuns webhook-ul (ADR 0400 §C 9, 29.A↑e-3).
  const reconfirmat = useRef(false);
  useEffect(() => {
    if (reconfirmat.current || config === null || citire.fel !== 'gata' || !dreptInUrma(citire.r, cont?.drept ?? null, Date.now())) return;
    reconfirmat.current = true;
    void import('./PanouCont.tsx').then((m) => m.reconfirmaContul(config)).catch(() => undefined);
  }, [citire, cont]);
  useEffect(() => { cutie.current?.querySelector<HTMLElement>('[data-abonament="inchide"]')?.focus(); }, []);
  useEscapeFereastra(onInchide);

  const plateste = (cerere: CerereAbonament, cheie: string): void => {
    setLucreaza(cheie);
    setRefuz(null);
    cheama(cerere).then((r) => { mergi((r as RaspunsPlata).url); }, (e: unknown) => {
      setLucreaza(null);
      setRefuz(t('abonament.refuz', { motiv: motivDin(e) }));
    });
  };

  const continut = (): ReactElement => {
    if (citire.fel === 'se-incarca') return <p data-abonament="se-incarca" role="status">{t('abonament.se-incarca')}</p>;
    if (citire.fel === 'offline' || citire.fel === 'eroare') {
      return (
        <div role="alert" data-abonament="eroare">
          <p>{citire.fel === 'offline' ? t('abonament.offline') : t('abonament.necitit', { motiv: citire.motiv })}</p>
          <button type="button" data-abonament="reincearca" onClick={() => { setRand((n) => n + 1); }}>{t('abonament.reincearca')}</button>
        </div>
      );
    }
    const r = citire.r;
    const drept = cont?.drept ?? null;
    const ce = alegerea(r, drept);
    const alNivel = r.abonament !== null && (r.abonament.stare === 'active' || r.abonament.stare === 'trialing' || r.abonament.stare === 'past_due') ? r.abonament.nivel : null;
    return (
      <>
        <p className="abonament-plan" data-abonament="plan">{liniaPlanului(drept, r.abonament, r.niveluri, Date.now(), l)}</p>
        {r.plata === 'test' ? <p className="abonament-test" data-abonament="mod-test"><strong>{t('abonament.mod-test')}</strong> {t('abonament.mod-test.nota')}</p> : null}
        {ce === 'in-curand' ? <p data-abonament="in-curand" role="note">{t('abonament.in-curand')}</p> : null}
        {ce === 'are-abonament' ? <p data-abonament="are-abonament" role="note">{t('abonament.are-abonament')}</p> : null}
        {r.niveluri.length === 0 ? <p data-abonament="fara-niveluri">{t('abonament.fara-niveluri')}</p> : (
          <>
            <div className="segmentat" role="radiogroup" aria-label={t('abonament.comuta')}>
              {(['luna', 'an'] as const).map((p) => (
                <button key={p} type="button" role="radio" aria-checked={perioada === p} data-perioada={p} onClick={() => { setPerioada(p); }}>
                  {t(`abonament.comuta.${p}`)}
                </button>
              ))}
            </div>
            <ul className="abonament-niveluri">
              {r.niveluri.map((n) => {
                const nume = (l === 'ro' ? n.nume.ro : n.nume.en) || n.id;
                const descriere = l === 'ro' ? n.descriere.ro : n.descriere.en;
                return (
                  <li key={n.id} className="abonament-nivel" data-nivel={n.id} data-al-tau={alNivel === n.id ? '' : undefined}>
                    <h3>{nume}{alNivel === n.id ? <span className="abonament-al-tau"> {t('abonament.nivelul-tau')}</span> : null}</h3>
                    {descriere ? <p>{descriere}</p> : null}
                    <p className="abonament-pret" data-pret={perioada}>{t(`abonament.pret.${perioada}`, { pret: pretText(n.preturi[perioada], l) })}</p>
                    <ul className="abonament-caps">
                      {n.capabilitati.map((c) => <li key={c} data-cap={c}>{t(`abonament.cap.${c}`)}</li>)}
                    </ul>
                    {ce === 'alege' ? (
                      <button type="button" className="principal" data-abonament="alege" disabled={lucreaza !== null}
                        aria-label={t('abonament.alege.nume', { nivel: nume, perioada: t(`abonament.perioada.${perioada}`) })}
                        onClick={() => { plateste({ actiune: 'plateste', nivel: n.id, perioada }, n.id); }}>
                        {lucreaza === n.id ? t('abonament.se-deschide') : t('abonament.alege')}
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {refuz !== null ? <p role="alert" data-abonament="refuz">{refuz}</p> : null}
        {/* Portalul nu ține de alegere: și personalul sau un cont dezactivat cu un client Stripe își anulează abonamentul aici. */}
        {r.portal ? (
          <button type="button" data-abonament="portal" disabled={lucreaza !== null} onClick={() => { plateste({ actiune: 'portal' }, 'portal'); }}>
            {lucreaza === 'portal' ? t('abonament.se-deschide') : t('abonament.portal')}
          </button>
        ) : null}
      </>
    );
  };

  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="abonament-titlu" data-testid="dialog-abonament"
      onMouseDown={(ev) => { if (ev.target === ev.currentTarget) onInchide(); }}>
      <div ref={cutie} className="dialog-cutie dialog-abonament">
        <h2 id="abonament-titlu">{t('abonament.titlu')}</h2>
        {plata !== null ? <p role="status" data-abonament="intoarcere" data-plata={plata}>{t(`abonament.intoarcere.${plata}`)}</p> : null}
        {intoarcere === 'renuntat' ? <p role="status" data-abonament="intoarcere" data-plata="renuntat">{t('abonament.intoarcere.renuntat')}</p> : null}
        {continut()}
        <div className="abonament-jos">
          <button type="button" data-abonament="inchide" onClick={onInchide}>{t('abonament.inchide')}</button>
        </div>
      </div>
    </div>
  );
}
