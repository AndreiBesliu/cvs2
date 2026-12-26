import { useEffect, useRef, useState } from 'react';
import '../i18n/carcasa.ts';
// Etichetele acțiunilor planșelor stau în mesajele editorului (ADR 0210): fereastra le așteaptă înainte de randare.
import '../i18n/editare.ts';
import { t, type CheieSimpla } from '../i18n/t.ts';
import type { RezultatActiune } from './actiuni.ts';
import { useLimba } from './useLimba.ts';
import { mesajeGata } from '../i18n/laCerere.ts';

/** Mesajele modulului, ca date (ADR 0086): cine îl încarcă le așteaptă (`cuMesaje`); un refuz îl vede tot el. */
export const mesaje = mesajeGata();
mesaje.catch(() => undefined);

/** O acțiune a registrului, cum o arată paleta: din `toate()` (`actiuni.ts`). `nume`: parametrul etichetei (o extensie). */
export type ElementPaleta = { readonly id: string; readonly eticheta: CheieSimpla; readonly stare: RezultatActiune; readonly nume?: string; readonly tasta?: string | undefined };

/**
 * Extensiile instalate ajung în paletă fără registru (ADR 0232 §C.14), ca pornirea să nu crească: paleta întreabă gazda
 * lor printr-un eveniment pe `window`, iar gazda, dacă e încărcată, răspunde pe loc, în `detail`. Tot prin el, paleta îi
 * cere s-o deschidă pe cea aleasă. Numele evenimentului stă și în gazdă (`src/extensii/descoperire.ts`). Cu `imprimanta`
 * („Din Easy 3Draw…” din fereastra Imprimanta, ADR 0342, felia 3.Cu-3, `src/app/PieseEasy3Draw.tsx`), gazda îi cere extensiei
 * `deschide` piesele de imprimat (pornind-o dacă e închisă), iar dacă nu e instalată, îi deschide pagina din bibliotecă.
 */
export type CerereExtensiiPaleta = {
  instalate?: Array<{ id: string; nume: string }>; readonly deschide?: string; readonly imprimanta?: true;
  /** Instalarea din fișier (felia 28.2↑-7): gazda cere fișierul `.zip`, ca butonul din bibliotecă. */
  readonly fisier?: true;
  /** Cu `deschide`, o extensie neinstalată își arată pagina din bibliotecă (felia 28.2↑-7). */
  readonly pagina?: true;
};
const EVENIMENT_EXTENSII = 'cncvs2-extensii';
const DESCHIDE_EXTENSIA = 'extensii.deschide:';
const numeleLui = (e: ElementPaleta): string => (e.nume === undefined ? t(e.eticheta) : t(e.eticheta, { nume: e.nume }));

type Props = {
  readonly elemente: readonly ElementPaleta[];
  /** Scurtătura arătată a unei acțiuni (`scurtaturi.ts`, primită de la aplicație: paleta nu-și aduce o copie). */
  readonly tasta: (id: string) => string | undefined;
  /** O acțiune activă, aleasă: paleta se închide, iar aplicația o rulează prin registru. */
  readonly onAlege: (id: string) => void;
  readonly onInchide: () => void;
};

/**
 * Acțiunile care pornesc dintr-un gest (clicul, tragerea) sau dintr-o fereastră, nu dintr-o comandă: paleta le arată,
 * ca registrul să se vadă întreg, dar spune unde se fac, nu motivul tehnic („nu s-a dat niciun punct”).
 */
const GESTURI: Readonly<Record<string, CheieSimpla>> = {
  'selectie.la-punct': 'paleta.gest.selectie.la-punct',
  'selectie.din-lista': 'paleta.gest.selectie.din-lista',
  'document.muta-selectia': 'paleta.gest.document.muta-selectia',
  'document.importa': 'paleta.gest.document.importa',
  'document.aplica-operatii': 'paleta.gest.document.aplica-operatii',
  'document.pozitioneaza': 'paleta.gest.panou',
  'document.roteste': 'paleta.gest.panou',
  'foaie.stoc': 'paleta.gest.panou',
  'document.rol': 'paleta.gest.panou',
};

/**
 * Rândurile care deschid o fereastră a aplicației (felia 28.1↑v-10): doar alegerea lor se ține pentru fereastra care vine
 * (`focusInapoi.ts`, după `data-fereastra`). Toate rândurile `export.`, plus acestea. Lista vine dintr-o sondă care a rulat
 * fiecare rând activ al paletei; `vedere.salveaza-fisier` lipsește: un proiect legat se scrie fără fereastră.
 */
const DESCHID_FEREASTRA: ReadonlySet<string> = new Set(['import.svg', 'vedere.aspect', 'vedere.freze', 'vedere.setari',
  'vedere.proiecte', 'extensii.biblioteca', 'extensii.din-fisier', 'extensii.easy3draw']);
const deschideFereastra = (id: string): boolean => id.startsWith('export.') || DESCHID_FEREASTRA.has(id);

/** Grupurile, în ordinea paletei, după prefixul id-ului. */
const GRUPURI: ReadonlyArray<readonly [CheieSimpla, readonly string[]]> = [
  ['paleta.grup.fisier', ['import', 'export']],
  ['paleta.grup.unelte', ['unealta']],
  ['paleta.grup.document', ['document']],
  ['paleta.grup.vectori', ['vectori']],
  ['paleta.grup.trasee', ['trasee', 'taiere']],
  ['paleta.grup.masina', ['masina']],
  ['paleta.grup.istoric', ['istoric']],
  ['paleta.grup.selectie', ['selectie']],
  ['paleta.grup.vedere', ['vedere']],
  ['paleta.grup.extensii', ['extensii']],
];

/** Fără diacritice și fără majuscule: „sterge” găsește „Șterge selecția”. */
const simplu = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Paleta de comenzi (Ctrl+K): toate acțiunile registrelor, cu numele traduse, scurtătura și, pentru cele inactive,
 * motivul. Se încarcă la cerere, ca dialogurile. Doar o acțiune activă se poate alege; aplicația o rulează tot prin
 * registru, deci starea și motivul sunt aceleași ca în bară.
 */
export function Paleta({ elemente, tasta, onAlege, onInchide }: Props) {
  useLimba();
  const [text, setText] = useState('');
  const [activ, setActiv] = useState(0);
  const camp = useRef<HTMLInputElement>(null);
  // „Deschide <nume>” pentru fiecare extensie instalată, în ordinea meniului ei (după nume); fără gazdă (încă neîncărcată), niciuna.
  const [extensii] = useState<readonly ElementPaleta[]>(() => {
    const d: CerereExtensiiPaleta = { instalate: [] };
    window.dispatchEvent(new CustomEvent(EVENIMENT_EXTENSII, { detail: d }));
    return (d.instalate ?? []).map((x) => ({ id: `${DESCHIDE_EXTENSIA}${x.id}`, eticheta: 'paleta.deschide-extensie', nume: x.nume, stare: { ok: true } }));
  });
  // Focusul intră în câmp. La închidere, focusul îl întoarce `focusInapoi` doar unei ferestre deschise din tastatură (felia 28.1↑v-5).
  useEffect(() => { camp.current?.focus(); }, []);

  const q = simplu(text.trim());
  const grupuri = GRUPURI.map(([cheie, prefixe]) => ({
    cheie,
    elemente: [...elemente, ...extensii]
      .filter((e) => prefixe.includes(e.id.split('.')[0] ?? '') && (!q || simplu(`${numeleLui(e)} ${t(cheie)}`).includes(q)))
      // În grup, cele care se pot rula acum vin primele; gesturile, la urmă.
      .sort((a, b) => Number(a.id in GESTURI) - Number(b.id in GESTURI) || Number(!a.stare.ok) - Number(!b.stare.ok)),
  })).filter((g) => g.elemente.length > 0);
  const lista = grupuri.flatMap((g) => g.elemente);
  const curent = lista[Math.min(activ, lista.length - 1)];

  useEffect(() => {
    if (curent) document.getElementById(`paleta-${curent.id}`)?.scrollIntoView({ block: 'nearest' });
  }, [curent]);

  const alege = (e: ElementPaleta | undefined): void => {
    if (e?.id.startsWith(DESCHIDE_EXTENSIA)) {
      // O extensie: paleta se închide, iar gazda extensiilor o deschide (ca din meniul ei).
      onInchide();
      window.dispatchEvent(new CustomEvent(EVENIMENT_EXTENSII, { detail: { deschide: e.id.slice(DESCHIDE_EXTENSIA.length) } satisfies CerereExtensiiPaleta }));
    } else if (e?.stare.ok && !(e.id in GESTURI)) onAlege(e.id);
  };

  const apasa = (ev: React.KeyboardEvent<HTMLInputElement>): void => {
    const pas = ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowUp' ? -1 : 0;
    if (pas !== 0) {
      ev.preventDefault();
      setActiv((Math.min(activ, lista.length - 1) + pas + lista.length) % Math.max(lista.length, 1));
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      alege(curent);
    } else if (ev.key === 'Escape' || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k')) {
      // Ctrl+K o închide, ca pe un comutator (și nu ajunge la căutarea browserului).
      ev.preventDefault();
      onInchide();
    } else if (ev.key === 'Tab') {
      // Câmpul e singurul loc cu focus: Tab nu iese din paletă, în spatele căreia aplicația e inertă.
      ev.preventDefault();
    }
  };

  return (
    <div className="paleta-fond" onPointerDown={(e) => { if (e.target === e.currentTarget) onInchide(); }}>
      {/* Un clic în paletă (pe o opțiune, chiar inactivă) nu ia focusul din câmp: săgețile și Escape merg mai departe. */}
      <div className="paleta" role="dialog" aria-modal="true" aria-label={t('paleta.titlu')} data-icona="vedere.paleta"
        onMouseDown={(e) => { if (e.target !== camp.current) e.preventDefault(); }}>
        <input
          ref={camp}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="paleta-lista"
          aria-autocomplete="list"
          aria-activedescendant={curent ? `paleta-${curent.id}` : undefined}
          aria-label={t('paleta.cauta')}
          placeholder={t('paleta.cauta')}
          value={text}
          onChange={(e) => { setText(e.target.value); setActiv(0); }}
          onKeyDown={apasa}
        />
        <div id="paleta-lista" role="listbox" aria-label={t('paleta.titlu')} className="paleta-lista">
          {grupuri.map((g) => (
            <div key={g.cheie} role="group" aria-labelledby={`paleta-${g.cheie}`}>
              <div id={`paleta-${g.cheie}`} className="paleta-grup" role="presentation">{t(g.cheie)}</div>
              {g.elemente.map((e) => {
                const gest = GESTURI[e.id];
                const k = e.tasta ?? tasta(e.id);
                return (
                  <div
                    key={e.id}
                    id={`paleta-${e.id}`}
                    role="option"
                    aria-selected={e === curent}
                    aria-disabled={!e.stare.ok || gest !== undefined}
                    data-icona={e.id}
                    data-fereastra={deschideFereastra(e.id) ? '' : undefined}
                    className="paleta-optiune"
                    onPointerMove={() => { if (e !== curent) setActiv(lista.indexOf(e)); }}
                    onClick={() => { alege(e); }}
                  >
                    <span className="paleta-nume">{numeleLui(e)}</span>
                    {gest ? <span className="paleta-motiv">{t(gest)}</span>
                      : !e.stare.ok && <span className="paleta-motiv">{t(e.stare.motiv)}</span>}
                    {k && <kbd>{k}</kbd>}
                  </div>
                );
              })}
            </div>
          ))}
          {lista.length === 0 && <p className="paleta-gol">{t('paleta.niciuna', { text })}</p>}
        </div>
        <p className="paleta-ajutor" aria-hidden="true">{t('paleta.ajutor')}</p>
      </div>
    </div>
  );
}
