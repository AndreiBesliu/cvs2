/**
 * Analiza reliefului ales, în panou (ADR 0325 §6, felia 19.1↑i-1): ce arată planșa (umbrirea, culorile înălțimii, pantele),
 * pragul pantelor (după freza finisării, scris, fără), scara hărții arătate și numerele (panta cea mai mare, aria plină, aria
 * peste prag), socotite în workerul reliefului pe compusul întreg. Vederea e a browserului, pentru toate reliefurile planșei;
 * numerele sunt ale reliefului acestuia.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import type { Limba } from '../i18n/tipuri.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import { CULOARE_PESTE, OPRIRI_INALTIMI, OPRIRI_PANTE, pragBun, type NumereAnaliza, type Rgb } from '../relief/analiza.ts';
import { citesteNumar, textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import { scrieAnalizaRelief, useAnalizaRelief, type HartaPlansa } from './analizaReliefTinuta.ts';
import { cheieDesen, pragFinisare } from './reliefDesen.ts';

type Props = {
  readonly doc: Document;
  /** Piesa și elementul-relief: pragul „după freza finisării” vine din finisările lui. */
  readonly piesa: string;
  readonly nod: string;
  readonly forma: FormaRelief;
  /** Z-ul compusului, din desen (null: gol; undefined: încă nu). */
  readonly z: { readonly min: number; readonly max: number } | null | undefined;
};

const HARTI: readonly HartaPlansa[] = ['umbrit', 'inaltimi', 'pante'];
const FELURI_PRAG = ['freza', 'scris', 'fara'] as const;
type FelPrag = (typeof FELURI_PRAG)[number];

/** Numerele analizei, în formatul limbii (felia 28.1↑v-4): ca în Măsura de dedesubt, cu virgula și gruparea românei. */
function numere(limba: Limba): { readonly mm: (x: number) => string; readonly grade: (x: number) => string } {
  const loc = limba === 'ro' ? 'ro-RO' : 'en-GB';
  const f1 = new Intl.NumberFormat(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const f2 = new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { mm: (x) => f2.format(x), grade: (x) => f1.format(x) };
}
const css = (c: Rgb): string => `rgb(${c.map((x) => Math.round(255 * x)).join(', ')})`;
/** Scara unei palete, ca degrade CSS de la stânga la dreapta. */
const degrade = (p: readonly Rgb[]): string => `linear-gradient(to right, ${p.map((c, k) => `${css(c)} ${(100 * k) / (p.length - 1)}%`).join(', ')})`;

type Stare = { readonly cheie: string; readonly numere: NumereAnaliza | null | 'eroare' };

export function AnalizaRelief({ doc, piesa, nod, forma: f, z }: Props): ReactNode {
  const limbaPrag = useLimba();
  const { mm, grade } = numere(limbaPrag);
  const vedere = useAnalizaRelief();
  const felPrag: FelPrag = typeof vedere.prag === 'number' ? 'scris' : vedere.prag;
  // Pragul scris, cu zecimala limbii (felia 28.1↑v-5; după reîncărcare era „37.5” lângă „peste 37,5°”).
  const textPrag = (x: number): string => textNumar(x, limbaPrag === 'ro');
  const [scris, setScris] = useState(typeof vedere.prag === 'number' ? textPrag(vedere.prag) : '');
  const [motivPrag, setMotivPrag] = useState(false);
  const dinFreza = pragFinisare(doc, piesa, nod);
  const prag = vedere.prag === 'freza' ? dinFreza : vedere.prag === 'fara' ? null : vedere.prag;
  const cheie = JSON.stringify([cheieDesen(f), prag]);
  const [stare, setStare] = useState<Stare | null>(null);
  useEffect(() => {
    let viu = true;
    import('./reliefDesenCalcul.ts').then((m) => m.analizeazaRelief(f, prag)).then(
      (numere) => { if (viu) setStare({ cheie, numere }); },
      () => { if (viu) setStare({ cheie, numere: 'eroare' }); },
    );
    return () => { viu = false; };
  }, [cheie]);
  const n = stare?.cheie === cheie ? stare.numere : undefined;
  const scriePrag = (text: string): void => {
    setScris(text);
    const x = citesteNumar(text);
    const bun = x !== null && pragBun(x);
    setMotivPrag(!bun);
    if (bun) scrieAnalizaRelief({ prag: x });
  };
  const rand = (eticheta: string, valoare: ReactNode, test: string): ReactNode => (
    <><dt>{eticheta}</dt><dd data-testid={test}>{valoare}</dd></>
  );
  return (
    <div className="prop-relief-analiza" data-testid="prop-relief-analiza">
      <p className="prop-grup">{t('prop.relief.analiza')}</p>
      <label>
        {t('prop.relief.analiza.harta')}
        <select data-camp="relief-harta" value={vedere.harta} onChange={(e) => {
          const v = e.target.value;
          if ((HARTI as readonly string[]).includes(v)) scrieAnalizaRelief({ harta: v as HartaPlansa });
        }}>
          {HARTI.map((h) => <option key={h} value={h}>{t(`prop.relief.analiza.harta.${h}`)}</option>)}
        </select>
      </label>
      {vedere.harta === 'pante' && (
        <label>
          {t('prop.relief.analiza.prag')}
          <select data-camp="relief-prag-fel" value={felPrag} onChange={(e) => {
            const v = e.target.value;
            if (v === 'freza' || v === 'fara') { setMotivPrag(false); scrieAnalizaRelief({ prag: v }); }
            else if (v === 'scris') scriePrag(scris === '' ? textPrag(dinFreza ?? 45) : scris);
          }}>
            {FELURI_PRAG.map((p) => <option key={p} value={p}>{t(`prop.relief.analiza.prag.${p}`)}</option>)}
          </select>
        </label>
      )}
      {vedere.harta === 'pante' && felPrag === 'scris' && (
        <label>
          {t('prop.relief.analiza.unghi')}
          <input type="text" inputMode="decimal" autoComplete="off" data-camp="relief-prag" value={scris}
            aria-invalid={motivPrag} onChange={(e) => { scriePrag(e.target.value); }} />
        </label>
      )}
      {vedere.harta === 'pante' && felPrag === 'scris' && motivPrag && (
        <p className="camp-motiv" role="status" data-testid="relief-prag-motiv">{t('prop.relief.analiza.unghi.motiv')}</p>
      )}
      {vedere.harta === 'pante' && felPrag === 'freza' && (
        <p className="prop-nota-piesa" data-testid="relief-prag-freza">
          {dinFreza === null ? t('prop.relief.analiza.prag.oricare') : t('prop.relief.analiza.prag.v', { prag: grade(dinFreza) })}
        </p>
      )}
      {/* Scara hărții arătate: înălțimile între Z-ul de jos și cel de sus; pantele de la 0° la 90°, cu roșul peste prag. */}
      {vedere.harta === 'inaltimi' && (
        <div className="relief-scara" data-testid="relief-scara" data-harta="inaltimi">
          <span className="relief-scara-bara" style={{ background: degrade(OPRIRI_INALTIMI) }} />
          <span className="relief-scara-capete">
            <span data-testid="relief-scara-jos">{z ? t('prop.relief.analiza.mm', { mm: mm(z.min) }) : '—'}</span>
            <span data-testid="relief-scara-sus">{z ? t('prop.relief.analiza.mm', { mm: mm(z.max) }) : '—'}</span>
          </span>
        </div>
      )}
      {vedere.harta === 'pante' && (
        <div className="relief-scara" data-testid="relief-scara" data-harta="pante">
          <span className="relief-scara-bara" style={{ background: degrade(OPRIRI_PANTE) }} />
          <span className="relief-scara-capete"><span>0°</span><span>90°</span></span>
          {prag !== null && (
            <span className="relief-scara-peste" data-testid="relief-scara-peste">
              <i style={{ background: css(CULOARE_PESTE) }} />{t('prop.relief.analiza.peste.legenda', { prag: grade(prag) })}
            </span>
          )}
        </div>
      )}
      {n === undefined && <p className="prop-nota-piesa" data-testid="relief-analiza-calcul">{t('prop.relief.analiza.calcul')}</p>}
      {n === null && <p className="camp-motiv" data-testid="relief-analiza-lipsa">{t('prop.relief.z.lipsa')}</p>}
      {n === 'eroare' && <p className="camp-motiv" data-testid="relief-analiza-eroare">{t('prop.relief.analiza.eroare')}</p>}
      {n && n !== 'eroare' && (
        <dl>
          {rand(t('prop.relief.analiza.panta'), t('prop.relief.analiza.grade', { grade: grade(n.pantaMaxima) }), 'relief-analiza-panta')}
          {rand(t('prop.relief.analiza.aria'), t('prop.relief.analiza.mm2', { mm2: mm(n.ariaPlina) }), 'relief-analiza-aria')}
          {prag !== null && rand(t('prop.relief.analiza.peste'), t('prop.relief.analiza.peste.valoare', {
            mm2: mm(n.peste), procent: grade(n.ariaPlina > 0 ? (100 * n.peste) / n.ariaPlina : 0),
          }), 'relief-analiza-peste')}
        </dl>
      )}
    </div>
  );
}
