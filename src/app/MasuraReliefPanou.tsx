/**
 * Suprafața, volumul și greutatea reliefului ales, în panou (ADR 0325 §7, felia 19.1↑j), date pentru ofertă: aria proiectată,
 * aria suprafeței, volumul piesei (deasupra planului zero, tăiat la fața plăcii), lemnul scos și greutatea, pentru relieful
 * întreg (compusul straturilor vizibile) sau pentru un strat vizibil, singur. Socotite în workerul reliefului; fața plăcii la
 * vârful reliefului, ori la planul zero al finisării (sau al degroșării) lui. Densitatea vine din materialul foii, după nume
 * (`densitateDinMaterial`), ori se scrie, ținută în browser pentru acel material (`densitateTinuta.ts`). Pe o felie (felia
 * 21.C↑c-5), măsura e a ferestrei ei, ca lucrarea, iar panoul spune felia.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import type { Limba } from '../i18n/tipuri.ts';
import type { Document, FormaRelief } from '../model/document.ts';
import { DENSITATE_MAXIMA, densitateBuna, densitateDinMaterial, greutateGrame } from '../model/densitati.ts';
import type { MasuraRelief } from '../relief/masura.ts';
import { citesteNumar, citesteViteza, citiriMii, textNumar } from '../ui/numar.ts';
import { useLimba } from '../ui/useLimba.ts';
import { cheieDensitate, scrieDensitate, useDensitateScrisa } from './densitateTinuta.ts';
import { cheieDesen, planZeroRelief } from './reliefDesen.ts';

type Props = {
  readonly doc: Document;
  /** Piesa și elementul-relief: planul zero vine din finisarea (ori degroșarea) lui. */
  readonly piesa: string;
  readonly nod: string;
  readonly forma: FormaRelief;
  /** Eticheta de material a foii (null: nescrisă). */
  readonly material: string | null;
};

type Rezultat = { readonly relief: MasuraRelief; readonly straturi: readonly MasuraRelief[] };
type Stare = { readonly cheie: string; readonly r: Rezultat | null | 'eroare' };

function formate(limba: Limba): {
  readonly arie: (x: number) => string; readonly cm3: (x: number) => string; readonly gr: (x: number) => string; readonly mm: (x: number) => string;
} {
  const loc = limba === 'ro' ? 'ro-RO' : 'en-GB';
  const f1 = new Intl.NumberFormat(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const f2 = new Intl.NumberFormat(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return {
    arie: (x) => t('prop.relief.masura.mm2', { mm2: f1.format(x) }),
    cm3: (x) => t('prop.relief.masura.cm3', { cm3: f2.format(x / 1000) }),
    gr: (x) => (x < 1000 ? t('prop.relief.masura.g', { g: f1.format(x) }) : t('prop.relief.masura.kg', { kg: f2.format(x / 1000) })),
    mm: (x) => f2.format(x),
  };
}

export function MasuraReliefPanou({ doc, piesa, nod, forma: f, material }: Props): ReactNode {
  const limba = useLimba();
  const planZero = planZeroRelief(doc, piesa, nod);
  const cheie = JSON.stringify([cheieDesen(f), planZero ?? null]);
  const [stare, setStare] = useState<Stare | null>(null);
  useEffect(() => {
    let viu = true;
    import('./reliefDesenCalcul.ts').then((m) => m.masoaraRelief(f, planZero)).then(
      (r) => { if (viu) setStare({ cheie, r }); },
      () => { if (viu) setStare({ cheie, r: 'eroare' }); },
    );
    return () => { viu = false; };
  }, [cheie]);
  const r = stare?.cheie === cheie ? stare.r : undefined;
  // Ce se măsoară: relieful întreg sau un strat vizibil (după id; unul ascuns între timp întoarce alegerea la relief).
  const vizibile = f.straturi.filter((s) => s.vizibil);
  const [ales, setAles] = useState<string>('');
  const kAles = vizibile.findIndex((s) => s.id === ales);
  // Densitatea: cea scrisă pentru materialul foii, altfel a materialului din listă.
  const cheieMat = cheieDensitate(material);
  const scrisa = useDensitateScrisa(cheieMat);
  const dinLista = densitateDinMaterial(material);
  const densitate = scrisa ?? dinLista?.kgM3 ?? null;
  const [text, setText] = useState<{ readonly cheie: string; readonly valoare: string } | null>(null);
  // Valoarea ținută, cu zecimala limbii (felia 28.1↑v-5; „0.5” în română, lângă textele cu virgulă).
  const valoareText = text?.cheie === cheieMat ? text.valoare : scrisa === null ? '' : textNumar(scrisa, limba === 'ro');
  // „1.190” arată a separator de mii (felia 28.1↑v-4), deci se refuză, cu motivul lui. Ca la viteze (felia 28.1↑v-6), motivul
  // propune doar citirile bune: amândouă („1.190”: 1190 sau 1,19 kg/m³) spun ambiguitatea, una singură o spune pe ea („785,500”:
  // 785,5, fiindcă 785500 trece de plafon). Fără nicio citire bună, motivul obișnuit. „1 190”, cu spațiu, nu se citește deloc.
  const citiri = citiriMii(valoareText, limba === 'ro', false, DENSITATE_MAXIMA);
  const mii = citiri?.mii !== null && citiri?.mii !== undefined && densitateBuna(Number(citiri.mii)) ? citiri.mii : null;
  const zecimale = citiri?.zecimale !== null && citiri?.zecimale !== undefined && densitateBuna(citesteNumar(citiri.zecimale) ?? 0)
    ? citiri.zecimale : null;
  const motivMii = mii !== null && zecimale !== null
    ? t('prop.relief.masura.densitate.mii-sau', { scris: valoareText.trim(), mii, zecimale })
    : mii !== null ? t('prop.relief.masura.densitate.mii', { cifre: mii })
      : zecimale !== null ? t('prop.relief.masura.densitate.zecimale', { scris: valoareText.trim(), zecimale }) : null;
  const x = citesteViteza(valoareText);
  const textRau = valoareText.trim() !== '' && (x === null || !densitateBuna(x));
  const scrie = (v: string): void => {
    setText({ cheie: cheieMat, valoare: v });
    if (v.trim() === '') { scrieDensitate(cheieMat, null); return; }
    const n = citesteViteza(v);
    if (n !== null && densitateBuna(n)) scrieDensitate(cheieMat, n);
  };
  const fmt = formate(limba);
  const rand = (eticheta: string, valoare: ReactNode, test: string): ReactNode => (
    <><dt>{eticheta}</dt><dd data-testid={test}>{valoare}</dd></>
  );
  const proaspata = r && r !== 'eroare' ? (kAles >= 0 ? r.straturi[kAles] : r.relief) : undefined;
  // Cât se socotește o măsură nouă (felia 19.1↑j-4), rămân valorile de dinainte, estompate și „ocupate”: blocul își păstrează
  // înălțimea, deci ce stă sub el (lista straturilor, cu ochii lor) nu se mută sub cursor. Panoul are câte o secțiune pe element
  // (cheia ei e instanța și nodul), deci ultima măsură ținută aici e mereu a aceluiași element.
  const ultima = useRef<MasuraRelief | null>(null);
  if (proaspata) ultima.current = proaspata;
  const vechi = !proaspata && r === undefined ? ultima.current ?? undefined : undefined;
  const m = proaspata ?? vechi;
  const notaDensitate = scrisa !== null
    ? dinLista ? t('prop.relief.masura.densitate.scrisaLista', { material: t(`prop.relief.material.${dinLista.id}`), kg: dinLista.kgM3 }) : t('prop.relief.masura.densitate.scrisa')
    : dinLista ? t('prop.relief.masura.densitate.lista', { material: t(`prop.relief.material.${dinLista.id}`), kg: dinLista.kgM3 })
      : material === null ? t('prop.relief.masura.densitate.faraMaterial') : t('prop.relief.masura.densitate.necunoscut');
  return (
    <div className="prop-relief-masura" data-testid="prop-relief-masura">
      <p className="prop-grup">{t('prop.relief.masura')}</p>
      {vizibile.length > 1 && (
        <label>
          {t('prop.relief.masura.ce')}
          <select data-camp="relief-masura-ce" value={kAles >= 0 ? ales : ''} onChange={(e) => { setAles(e.target.value); }}>
            <option value="">{t('prop.relief.masura.ce.relief')}</option>
            {vizibile.map((s) => <option key={s.id} value={s.id}>{t('prop.relief.masura.ce.strat', { nume: s.nume ?? s.id })}</option>)}
          </select>
        </label>
      )}
      <label>
        {t('prop.relief.masura.densitate')}
        <input type="text" inputMode="decimal" autoComplete="off" data-camp="relief-densitate" value={valoareText}
          placeholder={dinLista ? String(dinLista.kgM3) : ''} aria-invalid={textRau} onChange={(e) => { scrie(e.target.value); }} />
      </label>
      {textRau
        ? <p className="camp-motiv" role="status" data-testid="relief-densitate-motiv">{motivMii ?? t('prop.relief.masura.densitate.motiv')}</p>
        : <p className="prop-nota-piesa" data-testid="relief-densitate-nota">{notaDensitate}</p>}
      {r === undefined && !vechi && <p className="prop-nota-piesa" data-testid="relief-masura-calcul">{t('prop.relief.masura.calcul')}</p>}
      {r === null && <p className="camp-motiv" data-testid="relief-masura-lipsa">{t('prop.relief.z.lipsa')}</p>}
      {r === 'eroare' && <p className="camp-motiv" data-testid="relief-masura-eroare">{t('prop.relief.masura.eroare')}</p>}
      {m && (
        <dl aria-busy={vechi ? true : undefined} data-vechi={vechi ? '' : undefined} title={vechi ? t('prop.relief.masura.calcul') : undefined}>
          {rand(t('prop.relief.masura.proiectata'), fmt.arie(m.ariaProiectata), 'relief-masura-proiectata')}
          {rand(t('prop.relief.masura.suprafata'), fmt.arie(m.ariaSuprafetei), 'relief-masura-suprafata')}
          {rand(t('prop.relief.masura.volum'), fmt.cm3(m.volumPiesa), 'relief-masura-volum')}
          {rand(t('prop.relief.masura.scos'), fmt.cm3(m.lemnScos), 'relief-masura-scos')}
          {rand(t('prop.relief.masura.greutate'), densitate === null ? '—' : fmt.gr(greutateGrame(m.volumPiesa, densitate)), 'relief-masura-greutate')}
        </dl>
      )}
      {m && f.felie && (
        <p className="prop-nota-piesa" data-testid="relief-masura-felie">
          {t('prop.relief.masura.felie', { jos: fmt.mm(f.felie.jos), sus: fmt.mm(f.felie.sus) })}
        </p>
      )}
      {m && (
        <p className="prop-nota-piesa" data-testid="relief-masura-fata">
          {planZero === undefined ? t('prop.relief.masura.fata.varf') : t('prop.relief.masura.fata.plan', { mm: limba === 'ro' ? String(planZero).replace('.', ',') : String(planZero) })}
          {kAles >= 0 && ` ${t('prop.relief.masura.strat')}`}
        </p>
      )}
      {m?.taiatLaFata && <p className="camp-motiv" data-testid="relief-masura-taiat">{t('prop.relief.masura.taiat')}</p>}
    </div>
  );
}
