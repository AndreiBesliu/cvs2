/**
 * Panoul „Abonamentul” (ADR 0400 §D, felia 29.A↑e), pe hârtie: prețul în euro în limba omului, data, linia planului de acum și
 * ce se poate apăsa. Pur: primește răspunsul callable-ului `abonament` (`catalog`) și dreptul ținut de aplicație.
 */
import type { Abonament } from '../../shared/abonamente.ts';
import { abonamentExistent } from '../../shared/abonamentStare.ts';
import type { NivelAfisat, RaspunsCatalogCont } from '../../shared/abonamentCont.ts';
import { dreptLaZi, zileRamase, type Drept } from '../../shared/conturi.ts';
import { traduce } from '../i18n/t.ts';
import type { Limba } from '../i18n/tipuri.ts';

/** Cenții în euro: „9,99 €” în română, „€9.99” în engleză; fără zecimale când sunt zero. */
export function pretText(centi: number, l: Limba): string {
  const e = Math.floor(centi / 100);
  const c = centi % 100;
  const suma = c === 0 ? String(e) : `${e}${l === 'ro' ? ',' : '.'}${String(c).padStart(2, '0')}`;
  return l === 'ro' ? `${suma} €` : `€${suma}`;
}

/** Ziua, cu luna în cuvinte, în ora României (acolo e atelierul; data reînnoirii nu sare cu fusul browserului). */
export function dataText(ms: number, l: Limba): string {
  return new Date(ms).toLocaleDateString(l === 'ro' ? 'ro-RO' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Bucharest' });
}

const numeNivel = (id: string, niveluri: readonly NivelAfisat[], l: Limba): string => {
  const n = niveluri.find((x) => x.id === id);
  return (n === undefined ? '' : l === 'ro' ? n.nume.ro : n.nume.en) || id;
};

/**
 * Linia planului de acum. Ordinea e a serverului (ADR 0400 §C 7): personalul și contul dezactivat înaintea abonamentului.
 * Plata eșuată spune sfârșitul grației (din drept), nu al perioadei; o stare Stripe care nu dă drept (neplătit, în pauză), oprit.
 */
export function liniaPlanului(drept: Drept | null, ab: Abonament | null, niveluri: readonly NivelAfisat[], acum: number, l: Limba): string {
  if (drept === null) return traduce(l, 'abonament.neconfirmat');
  const d = dreptLaZi(drept, acum);
  if (d.plan === 'personal') return traduce(l, 'abonament.plan.personal');
  if (d.plan === 'dezactivat') return traduce(l, 'abonament.plan.dezactivat');
  if (ab !== null) {
    const nivel = numeNivel(ab.nivel, niveluri, l);
    const perioada = traduce(l, `abonament.perioada.${ab.perioada}`);
    switch (ab.stare) {
      case 'active':
      case 'trialing':
        return traduce(l, ab.anulatLaCapat ? 'abonament.plan.se-incheie' : 'abonament.plan.reinnoire', { nivel, perioada, data: dataText(ab.perioadaPana, l) });
      case 'past_due':
        return d.plan === 'abonament' && d.pana !== null
          ? traduce(l, 'abonament.plan.esuata', { nivel, data: dataText(d.pana, l) })
          : traduce(l, 'abonament.plan.esuata-trecuta', { nivel });
      case 'canceled':
      case 'incomplete_expired':
        break;
      default:
        return traduce(l, 'abonament.plan.oprit', { nivel });
    }
  }
  switch (d.plan) {
    case 'proba':
      return d.pana === null ? traduce(l, 'abonament.plan.proba-incheiata') : traduce(l, 'abonament.plan.proba', { n: zileRamase(d.pana, acum) });
    case 'gratuit':
      return traduce(l, 'abonament.plan.gratuit');
    case 'abonament':
    case 'expirat': {
      const id = ab?.nivel ?? d.nivel;
      return id === undefined ? traduce(l, 'abonament.plan.proba-incheiata') : traduce(l, 'abonament.plan.incheiat', { nivel: numeNivel(id, niveluri, l) });
    }
  }
}

/**
 * Ce se poate apăsa: „Alege” (Checkout); plata vine în curând (fără Stripe, ca pe live până la CAEN, Q5 a); un abonament care
 * încă există în Stripe se schimbă doar din portal (serverul n-ar da a doua plată, §B 4); adresa neconfirmată; nimic de cumpărat
 * pentru personal și un cont dezactivat. Portalul nu ține de alegere: se arată cât serverul spune `portal` (un client Stripe
 * în cont), oricare ar fi ea, ca un cont dezactivat să-și poată anula abonamentul și vedea facturile (29.A↑e-3).
 */
export type Alegerea = 'alege' | 'in-curand' | 'are-abonament' | 'neconfirmat' | 'nimic';

export function alegerea(r: RaspunsCatalogCont, drept: Drept | null): Alegerea {
  if (drept === null) return 'neconfirmat';
  if (drept.plan === 'personal' || drept.plan === 'dezactivat') return 'nimic';
  if (r.plata === 'indisponibila') return 'in-curand';
  if (r.abonament !== null && abonamentExistent(r.abonament)) return 'are-abonament';
  return 'alege';
}

export { adresaFaraIntoarcere, intoarcereDinAdresa, type Intoarcere } from './intoarcereAbonament.ts';

/** Plata a ajuns în cont: webhook-ul a scris un abonament care dă drept acum (activ sau în probă). */
export function abonamentPlatit(r: RaspunsCatalogCont): boolean {
  return r.abonament !== null && (r.abonament.stare === 'active' || r.abonament.stare === 'trialing');
}

/**
 * Dreptul ținut a rămas în urma plății: catalogul spune un abonament care dă drept acum, dar contul ținut nu-l are încă (proba,
 * expirat, gratuit) sau îl are pe alt nivel. Panoul reconfirmă atunci contul, ori de câte ori se deschide (ADR 0400 §C 9),
 * nu doar cât așteaptă plata: webhook-ul poate ajunge după reconfirmarea de la pornire, iar omul poate închide panoul înainte
 * (29.A↑e-3). Dreptul se judecă așa cum îl vede poarta exportului (`dreptLaZi` la `acum`): un abonament pe același nivel, dar
 * expirat local (grația trecută sau zilele offline depășite cu fila deschisă), e tot în urmă (29.A↑e-4). Personalul, contul
 * dezactivat și adresa neconfirmată n-au ce aduce la zi.
 */
export function dreptInUrma(r: RaspunsCatalogCont, drept: Drept | null, acum: number): boolean {
  if (drept === null || drept.plan === 'personal' || drept.plan === 'dezactivat' || r.abonament === null || !abonamentPlatit(r)) return false;
  const d = dreptLaZi(drept, acum);
  return d.plan !== 'abonament' || d.nivel !== r.abonament.nivel;
}
