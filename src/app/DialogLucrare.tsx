/**
 * Dialogul primirii unei lucrări (ADR 0126 §C). Se aduce la cerere, când fila a fost deschisă de o aplicație care trimite
 * (ancora `#primeste-lucrare` și `window.opener`) sau când o extensie trimite o lucrare (`masina.trimite`, ADR 0160 §B), cu
 * mesajele panoului mașinii (ADR 0086).
 *
 * Ascultarea ține cererea care așteaptă omul. O lucrare nouă o înlocuiește, iar celei vechi i se răspunde „renuntat”: omul
 * care apasă din nou „Trimite” vrea ultima variantă. Nimic nu pornește singur: după „Primește”, fișierele verificate stau
 * în panoul mașinii, iar încărcarea și pornirea rămân ale omului.
 *
 * Dialogul are mereu o ieșire (felia 3.Bu-10): „Renunță” și Escape îl închid oricum, iar o lucrare a unei extensii venită cât
 * e deschis nu-l schimbă pe sub mână, ci primește `ocupat`. Înainte, o lucrare nouă înlocuia cererea deschisă din bandă, iar
 * dialogul rămânea pe cea veche, fără „Renunță” care să-l închidă: aplicația stătea inertă, cu Oprește sub ea.
 */
import { useState, type ReactNode } from 'react';
import { OpresteMasina, useEscapeFereastra } from '../ui/escapeFereastra.ts';
import '../i18n/masina.ts';
import { mesajeGata } from '../i18n/laCerere.ts';
import { t } from '../i18n/t.ts';
import { useLimba } from '../ui/useLimba.ts';
import { ORIGINE_EXTENSIE, raspundeLa, type CerereLucrare } from './cererileLucrarii.ts';
import { verificaLucrare, type FisierLucrare, type LucrarePrimita } from './primireLucrare.ts';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`). */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

export { ascultaPrimirea, cereDeLaExtensie, OCUPAT, ORIGINE_EXTENSIE, type CerereLucrare } from './cererileLucrarii.ts';

/** De unde vine lucrarea, în limba omului. */
function deUnde(origine: string): string {
  if (origine === 'null') return t('masina.lucrare.origine-fisier');
  if (origine.startsWith(ORIGINE_EXTENSIE)) return t('masina.lucrare.origine-extensie', { nume: origine.slice(ORIGINE_EXTENSIE.length) });
  return origine;
}

/** Placa, fața, freza și timpul unui fișier, când lucrarea le are. */
function detalii(f: FisierLucrare): string {
  const d = [
    f.placa !== undefined ? t('masina.lucrare.placa', { placa: f.placa }) : null,
    f.fata !== undefined ? t('masina.lucrare.fata', { fata: f.fata }) : null,
    f.scula ?? null,
    f.timp_s !== undefined ? t('masina.lucrare.timp', { m: Math.max(1, Math.round(f.timp_s / 60)) }) : null,
  ].filter((x) => x !== null);
  return d.length > 0 ? ` · ${d.join(' · ')}` : '';
}

export function DialogLucrare({ cerere, onPrimita, onInchide }: {
  readonly cerere: CerereLucrare;
  /** Lucrarea verificată; cel care a trimis și-a primit deja răspunsul. */
  readonly onPrimita: (l: LucrarePrimita) => void;
  /**
   * Dialogul cererii `c` se închide: gazda îl închide doar dacă încă arată cererea aceea (felia 3.Bu-12). Altfel, verificarea unei
   * cereri înlocuite, terminată după, închidea dialogul cererii noi, iar cererea nouă rămânea „cea care așteaptă” fără dialog.
   * Fără cerere: dialogul de rezervă (bucata lui n-a venit), închis oricum.
   */
  readonly onInchide: (c?: CerereLucrare) => void;
}): ReactNode {
  useLimba();
  const [verific, setVerific] = useState(false);
  const { lucrare: l, origine } = cerere;
  const primeste = async (): Promise<void> => {
    setVerific(true);
    const r = await verificaLucrare(l);
    // Cererea nu mai e a dialogului (a răspuns altcineva între timp): dialogul se închide fără ea.
    if (raspundeLa(cerere, r)) onPrimita({ id: l.id, titlu: l.titlu, de_la: l.de_la, origine, ...r });
    else onInchide(cerere);
  };
  // „Renunță” și Escape închid dialogul oricum (felia 3.Bu-10): o cerere înlocuită și-a primit deja „renuntat”. Și cât se verifică
  // fișierele (felia 3.Bu-12): orice dialog deschis cât mașina se mișcă are o ieșire, în orice stare; verificarea terminată după
  // nu mai găsește cererea (`raspundeLa` dă fals) și nu mai închide nimic al altei cereri.
  const nu = (): void => { raspundeLa(cerere, null); onInchide(cerere); };
  // Escape răspunde „Nu”, oriunde ar fi focusul (felia 3.Aw).
  useEscapeFereastra(nu, true);
  const aplicatie = l.de_la.versiune ? `${l.de_la.aplicatie} ${l.de_la.versiune}` : l.de_la.aplicatie;
  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="lucrare-titlu" data-testid="dialog-lucrare">
      <div className="dialog-cutie">
        <OpresteMasina />
        <h2 id="lucrare-titlu">{t('masina.lucrare.titlu')}</h2>
        <p data-testid="lucrare-de-la">
          {t('masina.lucrare.de-la', { aplicatie, titlu: l.titlu || '—', origine: deUnde(origine) })}
        </p>
        <p>{t('masina.lucrare.fisiere', { n: l.fisiere.length })}</p>
        <ul className="masina-erori" data-testid="lucrare-fisiere">
          {l.fisiere.map((f) => <li key={f.nume}><strong>{f.nume}</strong>{detalii(f)}</li>)}
        </ul>
        <p>{verific ? t('masina.lucrare.verific') : t('masina.lucrare.intrebare')}</p>
        <div className="butoane">
          <button type="button" data-masina="lucrare-primeste" autoFocus disabled={verific} onClick={() => { void primeste(); }}>
            {t('masina.lucrare.primeste')}
          </button>
          <button type="button" data-masina="lucrare-renunta" onClick={nu}>{t('masina.lucrare.renunta')}</button>
        </div>
      </div>
    </div>
  );
}
