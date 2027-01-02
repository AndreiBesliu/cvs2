/**
 * Confirmarea omului la o pornire sau o reluare cerută de o extensie (ADR 0160 §B), la înlocuirea programului de acum de către
 * o extensie și la primul Pornește pe un program venit de la o extensie (ADR 0154): o fereastră a lui cvs2, peste toată
 * pagina, pe care extensia, din cadrul ei izolat, n-o poate atinge. Spune cine cere, ce program (numele, liniile, începutul
 * amprentei), ce se reia și, prin WiFi, ce se întâmplă dacă legătura cade. „Pornește” sau „Reia” se poate apăsa abia după o
 * secundă (un clic pornit spre extensie nu cade pe el), focusul stă pe „Nu”, iar Escape e „Nu”.
 */
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n/t.ts';
import { OpresteMasina, useEscapeFereastra } from '../ui/escapeFereastra.ts';
import type { ProgramIncarcat } from '../machine/program.ts';

/** O cerere care așteaptă omul; `raspunde` o închide (o singură dată). */
export type CerereConfirmare = {
  /** Numărul cererii: fiecare își are fereastra ei (și întârzierea butonului). */
  readonly nr: number;
  /**
   * `porneste` și `reia`: cerute de o extensie; `incarca`: o extensie înlocuiește programul de acum (al omului sau al altei
   * extensii); `verifica`: omul apasă Pornește pe un program venit de la o extensie, prima dată (felia 3.Bu).
   */
  readonly fel: 'porneste' | 'reia' | 'incarca' | 'verifica';
  /** Numele extensiei care cere (din manifestul ei). */
  readonly extensie: string;
  /**
   * Identitatea ei (unică la instalare), după care se judecă anularea cererii când extensia se oprește (felia 3.Bu-3); la
   * `verifica`, a extensiei de la care a venit programul.
   */
  readonly id?: string;
  /** Programul arătat: confirmarea e a lui, nu a celui încărcat între timp. */
  readonly program: ProgramIncarcat;
  readonly nume: string | null;
  /** Ce trimite confirmarea: `start`, sau la reluare eliberarea din pauză ori reluarea după o eroare. */
  readonly eveniment: 'start' | 'eliberare' | 'reia';
  /** Linia (de la 1) de la care continuă o reluare după eroare. */
  readonly linie: number;
  readonly wifi: boolean;
  /** La `incarca`: programul înlocuit, cu numele lui și extensia de la care a venit (null: al omului). */
  readonly inlocuit?: { readonly program: ProgramIncarcat; readonly nume: string | null; readonly deLa: string | null };
  readonly raspunde: (da: boolean) => void;
};

/** Cât stă dezactivat butonul care mișcă mașina, după ce apare fereastra. */
export const INTARZIERE_CONFIRMARE_MS = 1000;

export function ConfirmareMasina({ cerere: c }: { readonly cerere: CerereConfirmare }): ReactNode {
  const [activ, setActiv] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => { setActiv(true); }, INTARZIERE_CONFIRMARE_MS);
    return () => { clearTimeout(id); };
  }, []);
  const tasta = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape') return;
    // Portalul trimite evenimentul și ferestrei Mașina (React urcă pe arborele lui): Escape-ul de aici nu închide altceva.
    e.preventDefault();
    e.stopPropagation();
    c.raspunde(false);
  };
  // Și cu focusul căzut pe pagină (un clic pe textul ferestrei; 3.Ay). În fereastră, `tasta` o oprește întâi.
  useEscapeFereastra(() => { c.raspunde(false); });
  const porneste = c.fel === 'porneste' || c.fel === 'verifica';
  const titlu = c.fel === 'incarca' ? 'masina.confirmare.incarca.titlu' : porneste ? 'masina.confirmare.porneste.titlu' : 'masina.confirmare.reia.titlu';
  const cere = c.fel === 'incarca'
    ? (c.inlocuit?.deLa ? 'masina.confirmare.incarca.cere-extensie' : 'masina.confirmare.incarca.cere')
    : c.fel === 'verifica' ? 'masina.confirmare.verifica.cere' : porneste ? 'masina.confirmare.porneste.cere' : 'masina.confirmare.reia.cere';
  const buton = c.fel === 'incarca' ? 'masina.confirmare.incarca.da' : porneste ? 'masina.start' : 'masina.eliberare';
  return createPortal(
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="confirmare-masina-titlu" data-testid="confirmare-masina"
      data-fel={c.fel} onKeyDown={tasta}>
      <div className="dialog-cutie">
        <OpresteMasina />
        <h2 id="confirmare-masina-titlu">{t(titlu)}</h2>
        {/* Semnul extensiilor (piesa de puzzle de pe butonul Extensii, nu semnul ales de extensie) și „(extensie)” lângă nume:
            cererea vine de la o extensie, nu de la cvs2 (felia 3.Bu-11). */}
        <p className="confirmare-extensie" data-testid="confirmare-masina-cere">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" data-testid="confirmare-masina-semn">
            <path d="M10 3a2 2 0 0 1 4 0v2h4a1 1 0 0 1 1 1v4h-2a2 2 0 0 0 0 4h2v4a1 1 0 0 1-1 1h-4v-2a2 2 0 0 0-4 0v2H6a1 1 0 0 1-1-1v-4h2a2 2 0 0 0 0-4H5V6a1 1 0 0 1 1-1h4z"
              fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
          {' '}{t(cere, { extensie: c.extensie, alta: c.inlocuit?.deLa ?? '' })}
        </p>
        {c.inlocuit && (
          <p className="masina-program" data-testid="confirmare-masina-inlocuit">
            {t('masina.confirmare.incarca.acum')}{' '}<strong>{c.inlocuit.nume ?? '—'}</strong>{' · '}{t('masina.program.linii', { n: c.inlocuit.program.numar })}<br />
            <span className="masina-sha" data-sha={c.inlocuit.program.sha256}>SHA-256 {c.inlocuit.program.sha256.slice(0, 16)}…</span>
          </p>
        )}
        {c.inlocuit && <p>{t('masina.confirmare.incarca.nou')}</p>}
        <p className="masina-program" data-testid="confirmare-masina-program">
          <strong>{c.nume ?? '—'}</strong>{' · '}{t('masina.program.linii', { n: c.program.numar })}<br />
          <span className="masina-sha" data-sha={c.program.sha256}>SHA-256 {c.program.sha256.slice(0, 16)}…</span>
        </p>
        {c.eveniment === 'eliberare' && <p>{t('masina.confirmare.reia.pauza')}</p>}
        {c.eveniment === 'reia' && <p>{t('masina.confirmare.reia.eroare', { linie: c.linie })}</p>}
        {c.wifi && porneste && <p className="masina-nota masina-avertisment">{t('masina.wifi.avertisment')}</p>}
        <p>{t(c.fel === 'incarca' ? 'masina.confirmare.incarca.atentie' : 'masina.confirmare.atentie')}</p>
        <div className="butoane">
          <button type="button" className="principal" data-masina="confirma" disabled={!activ} onClick={() => { c.raspunde(true); }}>
            {t(buton)}
          </button>
          <button type="button" data-masina="confirma-renunta" autoFocus onClick={() => { c.raspunde(false); }}>{t('masina.confirmare.nu')}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
