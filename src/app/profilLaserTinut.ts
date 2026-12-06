/**
 * Programul laserului ales și Personalizatul (ADR 0391 §3, felia 17.D↑f), ținute în browser pentru toate proiectele (o setare a
 * omului, nu ceva din proiect; nu pleacă pe server): `cncvs2.laser.profil` (id-ul) și `cncvs2.laser.personalizat` (`v: 1`).
 * Fără stocare (fereastră privată), alegerea ține cât e deschisă fila; un text stricat dă profilul implicit (LightBurn).
 */
import { personalizatDin, PROFILURI_LASER, textPersonalizat, type IdProfil, type ProfilLaser } from '../io/profilLaser.ts';

const CHEIE_PROFIL = 'cncvs2.laser.profil';
const CHEIE_PERSONALIZAT = 'cncvs2.laser.personalizat';

export type AlegereLaser = { readonly id: IdProfil; readonly personalizat: ProfilLaser | null };

const esteId = (x: string | null): x is IdProfil => x === 'personalizat' || PROFILURI_LASER.some((p) => p.id === x);

/** Alegerea ținută: programul și Personalizatul (null până îl reglează omul). */
export function citesteAlegereLaser(): AlegereLaser {
  try {
    const id = localStorage.getItem(CHEIE_PROFIL);
    const t = localStorage.getItem(CHEIE_PERSONALIZAT);
    const personalizat = t === null ? null : personalizatDin(t);
    return { id: esteId(id) && (id !== 'personalizat' || personalizat !== null) ? id : 'lightburn', personalizat };
  } catch {
    return { id: 'lightburn', personalizat: null };
  }
}

/** Ține programul ales și, dacă e dat, Personalizatul. */
export function tineAlegereLaser(id: IdProfil, personalizat?: ProfilLaser): void {
  try {
    localStorage.setItem(CHEIE_PROFIL, id);
    if (personalizat) localStorage.setItem(CHEIE_PERSONALIZAT, textPersonalizat(personalizat));
  } catch {
    // Fără stocare: alegerea ține doar cât e deschisă fila.
  }
}
