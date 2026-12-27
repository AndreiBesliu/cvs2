/**
 * Curățarea de la pornire a resurselor nefolosite (imaginile de pe foi, ADR 0272 §2; reliefurile, ADR 0310 §2; rețelele
 * modelelor 3D, ADR 0350 §2), o dată, în fila care scrie. Folosite sunt cele ale documentului de acum, ale fiecărei versiuni
 * păstrate a fiecărui proiect (ADR 0370 §7) și ale piesei ținute în clipboard (ADR 0254 §3): lipită mai târziu, își cere
 * relieful sau modelul. Fiecare versiune se citește o singură dată (felia 3.Bv).
 *
 * **Cât altă filă scrie un proiect, curățarea se amână** (felia 3.Bv): în stiva ei de anulare pot fi piese pe care niciun
 * document păstrat nu le mai numește, iar Ctrl+Z le-ar aduce înapoi fără relief. O filă nouă curăță la pornirea următoare.
 */
import type { Document } from '../model/document.ts';
import type { Jurnal } from './jurnalErori.ts';
import { t } from '../i18n/t.ts';
import { plicDin } from '../model/clipboard.ts';
import { citestePlic } from './clipboardTinut.ts';
import { curata as curataImaginile, PASTRATA_CEL_PUTIN_MS, surseDinObiect } from './imaginiFoaie.ts';
import { curataModele, modeleDinObiect } from './modelStocare.ts';
import { numeBlocare } from './proiectFila.ts';
import { eroareDeMediu } from './proiectLocal.ts';
import { citesteVersiunile } from './proiectVersiuni.ts';
import { golesteCosul } from './proiecteBaza.ts';
import { curataReliefuri, hartiDinObiect } from './reliefStocare.ts';

/** Altă filă scrie un proiect (are blocarea de scriitor, alta decât a proiectului filei). Fără Web Locks, nu se poate ști. */
async function altaFilaScrie(idProiect: string): Promise<boolean> {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks;
  if (!locks) return false;
  const tinute = (await locks.query()).held ?? [];
  const aMea = numeBlocare(idProiect), oricare = numeBlocare('');
  return tinute.some((l) => l.name !== undefined && l.name !== aMea && l.name.startsWith(oricare.slice(0, -1)));
}

/** O singură dată pe filă (la trecerea în fila care scrie). */
let facuta = false;

/**
 * `documentul`: cel al filei, citit când se curăță. Ce nu merge ajunge în jurnal (local, dacă e de mediu), fără să oprească
 * restul. Întâi coșul proiectelor (ADR 0370 §8): cele șterse de 30 de zile pleacă de tot, cu versiunile lor; resursele pe
 * care nu le mai folosește nimeni pleacă apoi.
 */
export async function curata(documentul: () => Document, idProiect: string, jurnal: Jurnal): Promise<void> {
  if (facuta) return;
  facuta = true;
  const cadere = (e: unknown): void => {
    if (eroareDeMediu(e)) jurnal.adaugaLocala('salvare', e);
    else jurnal.adauga('salvare', e);
  };
  await golesteCosul(Date.now(), t('proiecte.prefix')).catch(cadere);
  const imagini = new Set<string>(), reliefuri = new Set<string>(), modele = new Set<string>();
  const dinObiect = (d: unknown): void => {
    surseDinObiect(d, imagini);
    hartiDinObiect(d, reliefuri);
    modeleDinObiect(d, modele);
  };
  const aduna = (text: unknown): void => {
    if (typeof text !== 'string' || !/"(imagini|relief|model)"/.test(text)) return;
    try { dinObiect(JSON.parse(text)); } catch { /* un text stricat nu are resurse */ }
  };
  // Cu vreo resursă folosită necitită, nimic nu pleacă: eroarea se spune și curățarea se oprește (felia 3.Bv-2).
  try {
    if (await altaFilaScrie(idProiect)) return;
    dinObiect(documentul());
    aduna(plicDin(citestePlic())?.fragment);
    await citesteVersiunile(aduna);
  } catch (e) {
    cadere(e);
    return;
  }
  // Fiecare bază pe rând, fiecare cu căderea ei.
  await curataImaginile(imagini, Date.now() - PASTRATA_CEL_PUTIN_MS).catch(cadere);
  await curataReliefuri(reliefuri).catch(cadere);
  await curataModele(modele).catch(cadere);
}
