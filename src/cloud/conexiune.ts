import type { Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore/lite';
import { httpsCallable } from 'firebase/functions';
import type { Catalog } from '../../shared/abonamente.ts';
import type { CerereAbonamente, RaspunsCatalog, RaspunsLasaDiferenta, RaspunsReducereCont, RaspunsScrieCatalog } from '../../shared/abonamenteCatalog.ts';
import type { CerereConturi, RaspunsPlan, RaspunsProiecteCont, RaspunsSetari } from '../../shared/conturiPlan.ts';
import type { CererePersonal, RaspunsInvitatie, RaspunsPersonal } from '../../shared/personal.ts';
import type { CerereSetariAplicatie } from '../../shared/preferinte.ts';
import type { CerereRaspunsuriRapide, RaspunsRapid, RaspunsRaspunsuriRapide } from '../../shared/raspunsuriRapide.ts';
import type { RaspunsSetariAplicatie, SetariAplicatie } from '../../shared/setariAplicatie.ts';
import type { CerereSugestie, RaspunsSugestie } from '../../shared/sugestii.ts';
import type { CerereTichet, RaspunsProiectTichet, RaspunsTichet } from '../../shared/tichete.ts';
import type {
  CerereCronologie, CerereDisociere, CerereSetariUtilizare, RaspunsDisociere, RaspunsSetariUtilizare, SetariUtilizare,
} from '../../shared/utilizare.ts';
import { conecteazaBaza, hostPort, type ConexiuneBaza, type ConfigCloud, type MotivFaraConexiune } from './conexiuneBaza.ts';
import { contAplicatiei } from './contEditor.ts';

/**
 * Conexiunea paginii `/admin` (ADR 0040 §2, §9): baza (aplicația, App Check, funcțiile; `conexiuneBaza.ts`, împărțită cu
 * raportorul de erori) plus contul și Firestore. Modulul se încarcă doar la cerere: Firebase nu intră în pachetul de
 * pornire.
 */

export { gazdaLocala, REGIUNE_FUNCTII, type ConfigCloud, type StareAppCheck } from './conexiuneBaza.ts';
// Contul Firebase stă în `contEditor.ts` (ADR 0116), împărțit cu panoul contului din editor; numele de aici rămân.
export {
  adaugaParola, ascultaContul, iesi, intraCuGoogle, intraCuParola, leagaGoogle, metodeCont, schimbaParola, trimiteResetarea,
} from './contEditor.ts';

export interface Conexiune extends ConexiuneBaza {
  readonly auth: Auth;
  readonly db: Firestore;
}

export type RezultatConexiune =
  | { readonly ok: true; readonly conexiune: Conexiune }
  | { readonly ok: false; readonly motiv: MotivFaraConexiune };

let curenta: Conexiune | null = null;

/** O singură conexiune pe pagină: a doua cerere o întoarce pe prima. Baza poate exista deja (raportorul a trimis întâi). */
export function conecteaza(c: ConfigCloud, gazda: string = location.hostname): RezultatConexiune {
  if (curenta) return { ok: true, conexiune: curenta };
  const baza = conecteazaBaza(c, gazda);
  if (!baza.ok) return baza;
  const auth = contAplicatiei(baza.conexiune.app, c.emulatoare?.auth);
  const db = getFirestore(baza.conexiune.app);
  if (c.emulatoare) {
    const f = hostPort(c.emulatoare.firestore);
    connectFirestoreEmulator(db, f.host, f.port);
  }
  curenta = { ...baza.conexiune, auth, db };
  return { ok: true, conexiune: curenta };
}

/* ── Funcțiile ─────────────────────────────────────────────────────────────────────────────────────────────────── */

/** Administrarea personalului (ADR 0049): doar owner-ul; refuzurile vin cu motivul serverului. */
export async function administreazaPersonalul(c: Conexiune, cerere: CererePersonal): Promise<RaspunsPersonal> {
  return (await httpsCallable<CererePersonal, RaspunsPersonal>(c.functii, 'administreazaPersonalul')(cerere)).data;
}

/** Invitația pe adresa contului deschis (verificată): intrarea în personal, cu rolul invitației; fără ea, `{ ok: false }`. */
export async function acceptaInvitatia(c: Conexiune): Promise<RaspunsInvitatie> {
  return (await httpsCallable<null, RaspunsInvitatie>(c.functii, 'acceptaInvitatia')(null)).data;
}

/** Sugestiile personalului (ADR 0107): scrierea, editarea autorului, decizia owner-ului; refuzurile vin cu motivul serverului. */
export async function sugestii(c: Conexiune, cerere: CerereSugestie): Promise<RaspunsSugestie> {
  return (await httpsCallable<CerereSugestie, RaspunsSugestie>(c.functii, 'sugestii')(cerere)).data;
}

/** Răspunsul și starea unui tichet din fila Tichete (ADR 0116 §13): cu `tichete.raspunde`, pe versiunea văzută. */
export async function tichete(c: Conexiune, cerere: Extract<CerereTichet, { actiune: 'raspunde' | 'stare' }>): Promise<RaspunsTichet> {
  return (await httpsCallable<CerereTichet, RaspunsTichet>(c.functii, 'tichete')(cerere)).data;
}

/**
 * Proiectul atașat unui tichet (ADR 0116 §12, felia 15.B↑b), cui poate citi tichetul: fișierul comprimat, în base64, cu meta
 * lui. Poate avea câțiva MB: termenul e cât al funcției (120 s).
 */
export async function proiectulTichetului(c: Conexiune, id: string): Promise<RaspunsProiectTichet> {
  return (await httpsCallable<CerereTichet, RaspunsProiectTichet>(c.functii, 'tichete', { timeout: 125_000 })({ actiune: 'proiect', id })).data;
}

/** Planul unui cont din fila Utilizatori (ADR 0116 §19): cu `conturi.administreaza`, pe planul văzut; refuzurile vin cu motivul. */
export async function planulContului(c: Conexiune, cerere: Extract<CerereConturi, { actiune: 'plan' }>): Promise<RaspunsPlan> {
  return (await httpsCallable<CerereConturi, RaspunsPlan>(c.functii, 'administreazaConturile')(cerere)).data;
}

/** Proiectele din cont ale unui cont, în fila Utilizatori (ADR 0371 §4, felia 15.C↑e-4): cu citirea conturilor. */
export async function proiecteleContului(c: Conexiune, uid: string): Promise<RaspunsProiecteCont> {
  return (await httpsCallable<CerereConturi, RaspunsProiecteCont>(c.functii, 'administreazaConturile')({ actiune: 'proiecte', uid })).data;
}

/** Setările conturilor din fila Setări (ADR 0116 §20): doar owner-ul; refuzurile vin cu motivul serverului. */
export async function setarileConturilor(c: Conexiune, cerere: Extract<CerereConturi, { actiune: 'setari' }>): Promise<RaspunsSetari> {
  return (await httpsCallable<CerereConturi, RaspunsSetari>(c.functii, 'administreazaConturile')(cerere)).data;
}

/**
 * Răspunsurile rapide ale tichetelor (ADR 0261), doar owner-ul, din fila Setări: lista întreagă, pe versiunea văzută (0 = niciun
 * document încă), prin callable-ul `tichete`; refuzurile vin cu motivul.
 */
export async function salveazaRaspunsurileRapide(c: Conexiune, lista: readonly RaspunsRapid[], versiune: number): Promise<RaspunsRaspunsuriRapide> {
  return (await httpsCallable<CerereRaspunsuriRapide, RaspunsRaspunsuriRapide>(c.functii, 'tichete')({ actiune: 'raspunsuriRapide', lista, versiune })).data;
}

/**
 * Setările utilizării aplicației (ADR 0262 §8), doar owner-ul, din fila Setări: toate, pe versiunea văzută (0 = niciun document
 * încă), prin callable-ul `utilizare`; refuzurile vin cu motivul.
 */
export async function salveazaSetarileUtilizarii(c: Conexiune, setari: SetariUtilizare, versiune: number): Promise<RaspunsSetariUtilizare> {
  return (await httpsCallable<CerereSetariUtilizare, RaspunsSetariUtilizare>(c.functii, 'utilizare')({ actiune: 'setari', setari, versiune })).data;
}

/**
 * Setările aplicației (felia 10.4↑l: pragul de zoom al cotelor), doar owner-ul, din fila Setări: pe versiunea văzută (0 =
 * niciun document încă), prin callable-ul `preferinte`; refuzurile vin cu motivul.
 */
export async function salveazaSetarileAplicatiei(c: Conexiune, setari: SetariAplicatie, versiune: number): Promise<RaspunsSetariAplicatie> {
  return (await httpsCallable<CerereSetariAplicatie, RaspunsSetariAplicatie>(c.functii, 'preferinte')({ actiune: 'aplicatie', setari, versiune })).data;
}

/** Catalogul abonamentelor (ADR 0400 §G 25, felia 29.A↑d): citit cu abonații, starea față de Stripe și istoricul. */
export async function citesteAbonamentele(c: Conexiune): Promise<RaspunsCatalog> {
  return (await httpsCallable<CerereAbonamente, RaspunsCatalog>(c.functii, 'administreazaAbonamentele')({ actiune: 'citeste' })).data;
}

/** „Lasă” pe un obiect Stripe diferit de catalog (ADR 0400 §G 23, felia 29.A↑f-7). */
export async function lasaDiferenta(c: Conexiune, id: string): Promise<RaspunsLasaDiferenta> {
  return (await httpsCallable<CerereAbonamente, RaspunsLasaDiferenta>(c.functii, 'administreazaAbonamentele')({ actiune: 'lasa-diferenta', id })).data;
}

/** „Ia-l în catalog”: prețul străin din Stripe devine prețul nivelului (ADR 0400 §G 23, felia 29.A↑f-8), pe versiunea văzută. */
export async function iaDiferenta(c: Conexiune, id: string, vazuta: number): Promise<RaspunsScrieCatalog> {
  return (await httpsCallable<CerereAbonamente, RaspunsScrieCatalog>(c.functii, 'administreazaAbonamentele')({ actiune: 'ia-diferenta', id, vazuta })).data;
}

/**
 * Reducerea pusă pe abonamentul unui cont, sau scoasă (`null`), din fila Utilizatori (ADR 0400 §G 22, felia 29.A↑f-6): pleacă
 * în Stripe, iar contul o arată după evenimentul abonamentului.
 */
export async function reducereaContului(c: Conexiune, cont: string, reducere: string | null): Promise<RaspunsReducereCont> {
  return (await httpsCallable<CerereAbonamente, RaspunsReducereCont>(c.functii, 'administreazaAbonamentele', { timeout: 70_000 })({
    actiune: 'reducere-cont', cont, reducere,
  })).data;
}

/**
 * Catalogul scris, pe versiunea văzută; fără `confirmat`, o schimbare de capabilități pe un nivel cu abonați întoarce
 * confirmările (fără nicio scriere). Pașii din Stripe pot ține zeci de secunde.
 */
export async function scrieAbonamentele(c: Conexiune, catalog: Catalog, vazuta: number, confirmat: boolean): Promise<RaspunsScrieCatalog> {
  return (await httpsCallable<CerereAbonamente, RaspunsScrieCatalog>(c.functii, 'administreazaAbonamentele', { timeout: 70_000 })({
    actiune: 'scrie', catalog, vazuta, confirmat,
  })).data;
}

/** Cronologia unui cont (ADR 0262 §6, felia A.11c): o pagină, prin callable-ul `utilizare`; cere „Utilizare: sesiuni”. */
export async function cronologiaContului(c: Conexiune, uid: string, pana?: number, sesiune?: string): Promise<unknown> {
  return (await httpsCallable<CerereCronologie, unknown>(c.functii, 'utilizare')({
    actiune: 'cronologie', uid, ...(pana === undefined ? {} : { pana }), ...(sesiune === undefined ? {} : { sesiune }),
  })).data;
}

/** Disocierea utilizării unui cont (ADR 0262 §3, felia A.11e), prin callable-ul `utilizare`; cere „Conturi: administrează”. */
export async function disociazaUtilizarea(c: Conexiune, uid: string): Promise<RaspunsDisociere> {
  return (await httpsCallable<CerereDisociere, RaspunsDisociere>(c.functii, 'utilizare')({ actiune: 'disociaza', uid })).data;
}

export async function marcheazaEroarea(c: Conexiune, amprenta: string, rezolvat: boolean): Promise<{ ok: true; schimbat: boolean }> {
  const r = await httpsCallable<{ amprenta: string; rezolvat: boolean }, { ok: true; schimbat: boolean }>(c.functii, 'marcheazaEroarea')({ amprenta, rezolvat });
  return r.data;
}
