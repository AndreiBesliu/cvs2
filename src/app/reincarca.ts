/**
 * „Reîncarcă” din oferta versiunii noi (felia 3.Bv, 3.Bv-2): întâi salvarea, cel mult câteva secunde (una blocată nu ține
 * butonul mut), apoi întrebarea pentru ce rămâne nesalvat, înainte de a schimba workerul: după el, „rămân” ar lăsa pagina
 * veche sub un worker nou. Clicurile de până la răspuns nu pun alte întrebări la coadă. Vine la cerere, ca pornirea să nu crească.
 */
import { t } from '../i18n/t.ts';

const ASTEPTARE_MS = 3000;
/** Cât are reîncărcarea să înceapă; dacă pagina e tot aici după, acordul de plecare se ia înapoi. */
const PLECARE_MS = 5000;
let inCurs = false;

export function reincarca(
  salvare: Promise<unknown>, nesalvat: () => boolean, plecare: { current: boolean }, aplica: () => void,
): void {
  if (inCurs) return;
  inCurs = true;
  void Promise.race([salvare, new Promise((gata) => { setTimeout(gata, ASTEPTARE_MS); })]).then(() => {
    inCurs = false;
    // Omul pleacă știind ce se pierde: browserul nu mai întreabă a doua oară.
    if (nesalvat() && !(plecare.current = window.confirm(t('actualizare.nesalvat')))) return;
    aplica();
    // Alt `beforeunload` (o extensie) poate opri reîncărcarea: fila rămâne, deci întreabă din nou.
    setTimeout(() => { plecare.current = false; }, PLECARE_MS);
  });
}
