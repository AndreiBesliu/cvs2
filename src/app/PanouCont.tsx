import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { dreptLaZi, NUME_MAX, ZILE_PROBA, zileRamase, type Drept, type RaspunsDeschide } from '../../shared/conturi.ts';
import type { CerereAbonament, RaspunsCatalogCont, RaspunsPlata } from '../../shared/abonamentCont.ts';
import type { CerereFreze, RaspunsListaFreze, RaspunsScrieFreze } from '../../shared/freze.ts';
import type { CererePreferinte, RaspunsCitestePreferinte, RaspunsScriePreferinte } from '../../shared/preferinte.ts';
import type { CerereProiecte } from '../../shared/proiecteCont.ts';
import {
  apeleazaAbonamentul, apeleazaFrezele, apeleazaPreferintele, apeleazaProiectele, codEroare, conecteazaContul, creeazaCont, deschideContul, iesi, intraCuGoogle, intraCuParola, primaStare, reconfirma,
  retrimiteConfirmarea, schimbaNumele, trimiteLotul, trimiteResetarea, type ContEditor,
} from '../cloud/contEditor.ts';
import '../i18n/carcasa.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { limba, t } from '../i18n/t.ts';
import { useLimba } from '../ui/useLimba.ts';
import type { Config } from './config.ts';
import { contDinRaspuns, contTinut, puneCont, useContTinut } from './dreptCont.ts';
import { textEroareCont, useFereastraCont } from './ferestreCont.ts';
import { puneRaportariNecitite } from './raportariNecitite.ts';
import type { Inregistrator, RezultatPompa } from './utilizareTipuri.ts';
import { trimiteCoada } from './utilizareTrimitere.ts';

/** Raportările (ADR 0116 §C) stau în bucata panoului: aceeași legătură cu contul, tot doar online. */
export { RaportareNoua, RaportarileMele } from './Raportari.tsx';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

type Stare = 'indisponibil' | 'incarca' | 'iesit' | 'neconfirmat' | 'intrat';

/** Contul deschis pe server, ținut de aplicație, cu semnul raportărilor lui (câte au un răspuns necitit, ADR 0116 §14). */
function tine(uid: string, r: RaspunsDeschide): void {
  puneCont(contDinRaspuns(uid, r));
  puneRaportariNecitite(r.verificat ? r.raportariNecitite ?? 0 : 0);
}

/** Nimeni logat: contul ținut pleacă, cu semnul raportărilor. */
function uita(): void {
  puneCont(null);
  puneRaportariNecitite(0);
}

/**
 * Reconfirmarea de la pornire (ADR 0116 §8), cerută de editor odată cu el, doar când aplicația ține un cont: sesiunea din
 * browser și dreptul de azi de la server. Nimeni logat (ieșit din `/admin`, de pildă) = contul ținut pleacă.
 */
export async function reconfirmaContul(c: Config): Promise<void> {
  const x = await reconfirma(c);
  if (x === 'indisponibil') return;
  if (x === null) uita();
  else tine(x.uid, x.raspuns);
}

/** Cât așteaptă un lot răspunsul, cu tot cu tokenul aplicației (App Check poate să nu răspundă niciodată, ADR 0043). */
const TERMEN_LOT_MS = 60_000;

/**
 * Trimiterea cozii utilizării (ADR 0262, felia A.8b), cerută de pompa din pornire: contul Firebase al editorului (aceeași
 * legătură ca reconfirmarea), apoi loturile, pe rând (`trimiteCoada`). Stă aici, în bucata contului, ca pornirea să rămână
 * fără Firebase.
 */
export async function trimiteUtilizarea(c: Config, ins: Pick<Inregistrator, 'loturi' | 'scoate' | 'primesteSetari' | 'golesteTot'>): Promise<RezultatPompa> {
  const x = conecteazaContul(c);
  if (!x.ok) return 'stins';
  const u = await primaStare(x.cont);
  return trimiteCoada(ins, {
    uid: u?.uid ?? null,
    trimite: (lot) => Promise.race([
      trimiteLotul(x.cont, lot),
      new Promise<never>((_, nu) => { setTimeout(() => { nu(Object.assign(new Error('termen'), { code: 'functions/deadline-exceeded' })); }, TERMEN_LOT_MS); }),
    ]),
    cod: codEroare,
  });
}

/**
 * O cerere a bibliotecii de freze în cont (ADR 0300 §7, felia 16.A↑c), cerută de sincronizarea din fereastra „Frezele mele”:
 * doar cu contul Firebase al bibliotecii deschis în browser (altul, sau niciunul, e refuzat cu `cont/altul`).
 */
export async function cheamaFrezele(c: Config, uid: string, cerere: CerereFreze): Promise<RaspunsListaFreze | RaspunsScrieFreze> {
  const x = conecteazaContul(c);
  if (!x.ok) throw Object.assign(new Error('instanța n-are contul'), { code: 'cont/indisponibil' });
  const u = await primaStare(x.cont);
  if (u?.uid !== uid) throw Object.assign(new Error('alt cont'), { code: 'cont/altul' });
  return apeleazaFrezele(x.cont, cerere);
}

/**
 * O cerere a setărilor din cont (ADR 0330, felia 10.4↑g), cerută de sincronizarea setărilor cotelor: doar cu contul Firebase
 * al setărilor deschis în browser (altul, sau niciunul, e refuzat cu `cont/altul`).
 */
export async function cheamaPreferintele(c: Config, uid: string, cerere: CererePreferinte): Promise<RaspunsCitestePreferinte | RaspunsScriePreferinte> {
  const x = conecteazaContul(c);
  if (!x.ok) throw Object.assign(new Error('instanța n-are contul'), { code: 'cont/indisponibil' });
  const u = await primaStare(x.cont);
  if (u?.uid !== uid) throw Object.assign(new Error('alt cont'), { code: 'cont/altul' });
  return apeleazaPreferintele(x.cont, cerere);
}

/**
 * O cerere a proiectelor în cont (ADR 0371, felia 15.C↑e-3), din fereastra „Proiectele”: doar cu contul Firebase al
 * ferestrei deschis în browser (altul, sau niciunul, e refuzat cu `cont/altul`).
 */
export async function cheamaProiectele(c: Config, uid: string, cerere: CerereProiecte): Promise<unknown> {
  const x = conecteazaContul(c);
  if (!x.ok) throw Object.assign(new Error('instanța n-are contul'), { code: 'cont/indisponibil' });
  const u = await primaStare(x.cont);
  if (u?.uid !== uid) throw Object.assign(new Error('alt cont'), { code: 'cont/altul' });
  return apeleazaProiectele(x.cont, cerere);
}

/**
 * O cerere a panoului „Abonamentul” (ADR 0400 §D, felia 29.A↑e): doar cu contul Firebase al panoului deschis în browser (altul,
 * sau niciunul, e refuzat cu `cont/altul`).
 */
export async function cheamaAbonamentul(c: Config, uid: string, cerere: CerereAbonament): Promise<RaspunsCatalogCont | RaspunsPlata> {
  const x = conecteazaContul(c);
  if (!x.ok) throw Object.assign(new Error('instanța n-are contul'), { code: 'cont/indisponibil' });
  const u = await primaStare(x.cont);
  if (u?.uid !== uid) throw Object.assign(new Error('alt cont'), { code: 'cont/altul' });
  return apeleazaAbonamentul(x.cont, cerere);
}

/** Ieșirea din meniul contului (ADR 0120): contul Firebase se închide în browserul acesta, apoi pleacă și contul ținut. */
export async function iesiDinCont(c: Config): Promise<void> {
  const r = conecteazaContul(c);
  if (r.ok) await iesi(r.cont);
  uita();
}

/** Planul de acum, în cuvinte: dreptul ținut, judecat azi (după zilele offline, proba poate fi trecută). */
function textPlan(d: Drept, acum: number): string {
  const z = dreptLaZi(d, acum);
  if (z.plan === 'proba') {
    return z.pana === null ? t('cont.plan.expirat') : t('cont.plan.proba', { n: zileRamase(z.pana, acum), data: new Date(z.pana).toLocaleDateString(limba()) });
  }
  // Un abonament purtat ca expirat (ADR 0400) își ține nivelul: nu e „Proba s-a încheiat”.
  if (z.plan === 'expirat' && z.nivel !== undefined) return t('cont.plan.abonament-incheiat');
  return t(`cont.plan.${z.plan}`);
}

/**
 * Panoul contului (ADR 0116 §A3): logarea (Google, sau e-mail cu parolă, cu crearea contului și parola uitată), confirmarea
 * adresei, apoi numele, planul cu zilele rămase și ieșirea; nota de confidențialitate dedesubt. Doar online: bucata lui și
 * contul Firebase vin la cerere. Ce primește de la server ține în contul aplicației (`dreptCont.ts`), din care se judecă
 * exportul și senderul.
 */
export function PanouCont({ config, onInchide }: { readonly config: Config | null; readonly onInchide: () => void }): ReactElement {
  useLimba();
  const cont = useContTinut();
  const ce = useRef<ContEditor | null>(null);
  const [stare, setStare] = useState<Stare>(config?.firebase ? 'incarca' : 'indisponibil');
  const [lucreaza, setLucreaza] = useState(false);
  const [eroare, setEroare] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [parola, setParola] = useState('');
  const [nume, setNume] = useState(cont?.nume ?? '');
  const cutie = useFereastraCont(onInchide);

  /** Deschiderea pe server: contul nou cu proba, sau dreptul de azi; ce vine se ține în aplicație. */
  const deschide = async (): Promise<boolean | null> => {
    const c = ce.current;
    const u = c?.auth.currentUser;
    if (!c || !u) {
      setStare('iesit');
      return null;
    }
    const r = await deschideContul(c);
    tine(u.uid, r);
    setNume(r.verificat ? r.nume : '');
    setStare(r.verificat ? 'intrat' : 'neconfirmat');
    return r.verificat;
  };

  /** O acțiune a panoului: butoanele stau oprite cât lucrează, iar eroarea ei se spune sub formular. */
  const fa = (f: () => Promise<void>): void => {
    setLucreaza(true);
    setEroare(null);
    setInfo(null);
    f().catch((e: unknown) => { setEroare(textEroareCont(e)); }).finally(() => { setLucreaza(false); });
  };

  useEffect(() => {
    if (!config?.firebase) return;
    const r = conecteazaContul(config);
    if (!r.ok) {
      setStare('indisponibil');
      return;
    }
    ce.current = r.cont;
    let viu = true;
    primaStare(r.cont).then(async (u) => {
      if (!viu) return;
      if (!u) {
        uita();
        setStare('iesit');
        return;
      }
      await deschide();
    }).catch((e: unknown) => {
      // Fără server: un cont ținut rămâne cum era (dreptul lui ține zilele offline); altfel, formularul de logare.
      if (!viu) return;
      setStare(contTinut()?.drept ? 'intrat' : 'iesit');
      setEroare(textEroareCont(e));
    });
    return () => { viu = false; };
  }, []);

  const conectat = (): ContEditor => {
    if (!ce.current) throw new Error('contul nu e conectat');
    return ce.current;
  };

  let corp: ReactNode;
  if (stare === 'indisponibil') {
    corp = <p className="nota" data-cont="indisponibil">{t('cont.indisponibil')}</p>;
  } else if (stare === 'incarca') {
    corp = <p className="nota" data-cont="incarca">{t('cont.incarca')}</p>;
  } else if (stare === 'iesit') {
    corp = (
      <div data-cont="iesit">
        <p className="nota">{t('cont.proba', { n: ZILE_PROBA })}</p>
        <div className="cont-butoane">
          <button type="button" data-buton="cont-google" disabled={lucreaza}
            onClick={() => { fa(async () => { await intraCuGoogle(conectat()); await deschide(); }); }}>{t('cont.google')}</button>
        </div>
        <form className="cont-formular" onSubmit={(e) => { e.preventDefault(); fa(async () => { await intraCuParola(conectat(), email.trim(), parola); await deschide(); }); }}>
          <label>
            {t('cont.email')}
            <input type="email" data-camp="cont-email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); }} />
          </label>
          <label>
            {t('cont.parola')}
            <input type="password" data-camp="cont-parola" autoComplete="current-password" value={parola} onChange={(e) => { setParola(e.target.value); }} />
          </label>
          <div className="cont-butoane">
            <button type="submit" data-buton="cont-intra" disabled={lucreaza}>{t('cont.intra')}</button>
            <button type="button" data-buton="cont-creeaza" disabled={lucreaza}
              onClick={() => { fa(async () => { await creeazaCont(conectat(), email.trim(), parola); await deschide(); }); }}>{t('cont.creeaza')}</button>
            <button type="button" data-buton="cont-uitata" disabled={lucreaza}
              onClick={() => { fa(async () => { await trimiteResetarea(conectat(), email.trim()); setInfo(t('cont.resetare')); }); }}>{t('cont.uitata')}</button>
          </div>
        </form>
      </div>
    );
  } else if (stare === 'neconfirmat') {
    corp = (
      <div data-cont="neconfirmat">
        <p className="nota">{t('cont.neconfirmat', { email: cont?.email ?? '' })}</p>
        <div className="cont-butoane">
          <button type="button" data-buton="cont-confirmat" disabled={lucreaza}
            onClick={() => { fa(async () => { if ((await deschide()) === false) setInfo(t('cont.inca-neconfirmat')); }); }}>{t('cont.confirmat')}</button>
          <button type="button" data-buton="cont-retrimite" disabled={lucreaza}
            onClick={() => { fa(async () => { await retrimiteConfirmarea(conectat()); setInfo(t('cont.retrimis')); }); }}>{t('cont.retrimite')}</button>
          <button type="button" data-buton="cont-iesi" disabled={lucreaza}
            onClick={() => { fa(async () => { await iesi(conectat()); uita(); setStare('iesit'); }); }}>{t('cont.iesi')}</button>
        </div>
      </div>
    );
  } else {
    const drept = cont?.drept ?? null;
    corp = (
      <div data-cont="intrat">
        <p className="cont-email" data-cont-email="">{cont?.email}</p>
        <form className="cont-formular" onSubmit={(e) => {
          e.preventDefault();
          fa(async () => {
            const r = await schimbaNumele(conectat(), nume);
            const acum = contTinut();
            if (acum) puneCont({ ...acum, nume: r.nume });
          });
        }}>
          <label>
            {t('cont.nume')}
            <input type="text" data-camp="cont-nume" maxLength={NUME_MAX} value={nume} onChange={(e) => { setNume(e.target.value); }} />
          </label>
          <button type="submit" data-buton="cont-salveaza" disabled={lucreaza || nume.trim() === '' || nume.trim() === cont?.nume}>{t('cont.salveaza')}</button>
        </form>
        {drept && <p className="cont-plan" data-plan={dreptLaZi(drept, Date.now()).plan}>{textPlan(drept, Date.now())}</p>}
        {drept && <p className="nota">{t('cont.offline', { n: drept.zileOffline })}</p>}
        <div className="cont-butoane">
          <button type="button" data-buton="cont-iesi" disabled={lucreaza}
            onClick={() => { fa(async () => { await iesi(conectat()); uita(); setStare('iesit'); }); }}>{t('cont.iesi')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="dialog dialog-cont" role="dialog" aria-modal="true" aria-labelledby="cont-titlu" data-testid="dialog-cont">
      <div className="dialog-cutie" ref={cutie} tabIndex={-1}>
        <h2 id="cont-titlu">{t('cont.titlu')}</h2>
        {corp}
        {eroare !== null && <p className="camp-motiv" role="alert" data-motiv="cont">{eroare}</p>}
        {info !== null && <p className="nota" role="status" data-info="cont">{info}</p>}
        <details className="cont-nota" data-testid="cont-nota">
          <summary>{t('cont.nota.titlu')}</summary>
          <p>{t('cont.nota.text')}</p>
          <p>{t('cont.nota.operator')}</p>
        </details>
        <div className="butoane">
          <button type="button" data-buton="inchide-cont" onClick={onInchide}>{t('cont.inchide')}</button>
        </div>
      </div>
    </div>
  );
}
