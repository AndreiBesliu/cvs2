import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { t, type CheieSimpla } from '../i18n/t.ts';
import { modelInBazin, ModelAnulat } from '../jobs/bazinModel.ts';
import type { RaspunsModel } from '../jobs/calculModel.ts';
import { numeDinFisier } from '../io/piesa.ts';
import type { Asezare3D, Fata, Unitate } from '../model3d/asezare.ts';
import { FETE, UNITATI } from '../model3d/asezare.ts';
import { cerereCitire, cheieRefuzCitire, formatModel } from './citireModel.ts';
import { FELURI_VECTORI, type FelVectori, type GrupVectori } from '../model3d/vectori.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import type { ImportPregatit } from '../ui/actiuniImport.ts';
import { CampNumeric } from '../ui/CampNumeric.tsx';
import { useEscapeFereastra } from '../ui/escapeFereastra.ts';
import { useLimba } from '../ui/useLimba.ts';
import { AlegereModel, type CeModel } from './AlegereModel.tsx';
import { pregatitVectori } from './vectoriImport.ts';

/** Cât se așteaptă după o schimbare înainte de calcul (un câmp scris cifră cu cifră nu pornește un calcul pe fiecare). */
const ASTEPTARE_MS = 200;
/** Înălțimea implicită a unui strat (mm): a imprimantei, deci treptele unei piese tipărite (ADR 0342, „Implementarea (3.Cs)”). */
const STRAT_IMPLICIT = 0.2;


type Citit = Extract<RaspunsModel, { tip: 'citeste'; ok: true }>;
type Calculat = Extract<RaspunsModel, { tip: 'vectori' }>;

type Props = {
  readonly nume: string;
  readonly octeti: Uint8Array;
  readonly stareImporta: (p: ImportPregatit) => RezultatActiune;
  readonly importa: (p: ImportPregatit) => RezultatActiune;
  readonly onImportat: () => void;
  readonly onInchide: () => void;
  readonly coada?: { readonly k: number; readonly n: number };
  readonly onSari?: () => void;
  readonly de?: string;
  readonly jurnal: (e: unknown) => void;
  readonly alegere: { readonly ales: CeModel; readonly onAlege: (r: CeModel) => void };
};

/**
 * Fereastra „Vectori din model” (ADR 0342, felia 3.Ct, cererea 1a): piesa 3D (un STL, ori plasa dublă trimisă din Easy
 * 3Draw) intră în foaie ca vectori: câte un contur pe fiecare treaptă (implicit), conturul văzut de sus sau secțiunea la o
 * înălțime. În stânga, așezarea (unitatea unui STL, fața de sus, rotirea, mărimea) și ce vectori; în dreapta, vectorii văzuți
 * de sus. Citirea și vectorii se fac în workerul modelului; „Importă” pune câte o piesă pe treaptă, aliniate, într-un pas.
 */
// Butoanele radio cu valoarea scrisă ca uniune, ca numele lor să intre în catalogul controalelor (ADR 0262, felia 10.9↑f).
function radioUnitate(u: 'mm' | 'inch' | 'cm' | 'm', ales: boolean, alege: () => void): ReactElement {
  return <label key={u}><input type="radio" name="vectori3d-unitate" checked={ales} data-camp={`vectori3d-unitate-${u}`} onChange={alege} />{u}</label>;
}

function radioFata(f: 'sus' | 'jos' | 'fata' | 'spate' | 'stanga' | 'dreapta', ales: boolean, alege: () => void): ReactElement {
  return <label key={f}><input type="radio" name="vectori3d-fata" checked={ales} data-camp={`vectori3d-fata-${f}`} onChange={alege} />{t(`import.model.fata.${f}`)}</label>;
}

function radioFel(f: 'trepte' | 'umbra' | 'sectiune', ales: boolean, alege: () => void): ReactElement {
  return (
    <label key={f} className="rand">
      <input type="radio" name="vectori3d-fel" checked={ales} data-camp={`vectori3d-fel-${f}`} onChange={alege} />
      {t(`import.vectori3d.fel.${f}`)}
    </label>
  );
}

export function FereastraVectori3D({ nume, octeti, stareImporta, importa, onImportat, onInchide, coada, onSari, de, jurnal, alegere }: Props) {
  const limba = useLimba();
  const nr = (x: number, z = 2): string => new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: z }).format(x);
  const cvd = /\.cvd$/i.test(nume);
  const [citit, setCitit] = useState<Citit | { readonly ok: false; readonly motiv: CheieSimpla; readonly n?: number } | 'citire'>('citire');
  const [unitate, setUnitate] = useState<Unitate>('mm');
  const [fata, setFata] = useState<Fata>('sus');
  const [tura, setTura] = useState<0 | 1 | 2 | 3>(0);
  const [procent, setProcent] = useState(100);
  const [fel, setFel] = useState<FelVectori>('trepte');
  const [strat, setStrat] = useState(STRAT_IMPLICIT);
  /** Înălțimea secțiunii scrisă de om; null: mijlocul piesei. */
  const [z, setZ] = useState<number | null>(null);
  const [calculat, setCalculat] = useState<Calculat | 'calcul'>('calcul');
  const [motiv, setMotiv] = useState<CheieSimpla | null>(null);
  const cutie = useRef<HTMLDivElement>(null);
  useEffect(() => { cutie.current?.focus(); }, []);
  useEscapeFereastra(onInchide);

  // Citirea fișierului, o dată, în workerul modelului.
  useEffect(() => {
    const ac = new AbortController(), format = cvd ? 'cvd' : formatModel(nume, octeti) ?? 'stl';
    // Un 3MF se desface întâi (felia 20.1↑e); unitatea lui, scrisă în fișier, e deja aplicată (rețeaua e în mm).
    (cvd ? Promise.resolve({ tip: 'citeste', format: 'cvd', fisier: octeti.slice() } as const) : cerereCitire(nume, octeti)).then(async (c) => {
      if ('refuz' in c) { if (!ac.signal.aborted) setCitit({ ok: false, motiv: cheieRefuzCitire(format, c.refuz) }); return; }
      const r = await modelInBazin(c, { semnal: ac.signal, transfera: true });
      if (ac.signal.aborted || r.tip !== 'citeste') return;
      if (r.ok && r.unitate !== undefined) setUnitate('mm');
      const motivCitire = cvd && r.ok === false && r.motiv === 'format' ? 'import.vectori3d.refuz.cvd' : r.ok ? null : cheieRefuzCitire(format, r.motiv, r.triunghiuri);
      setCitit(r.ok ? r : { ok: false, motiv: motivCitire ?? 'import.model.refuz.altul', ...(r.triunghiuri === undefined ? {} : { n: r.triunghiuri }) });
    }).catch((e: unknown) => {
      if (e instanceof ModelAnulat || ac.signal.aborted) return;
      jurnal(e);
      setCitit({ ok: false, motiv: 'import.model.refuz.altul' });
    });
    return () => { ac.abort(); };
  }, [octeti]);

  const s = procent / 100;
  const asezare = useMemo<Asezare3D>(() => ({ unitate, fata, tura, ...(s === 1 ? {} : { scara: [s, s, s] as const }) }), [unitate, fata, tura, s]);
  const gata = citit !== 'citire' && citit.ok;
  // Plasa vectorilor: cea dublă a unui `.cvd` (la bit), altfel rețeaua canonică a STL-ului.
  const plasa = gata ? citit.plasa ?? citit.retea : null;

  // Vectorii, după o scurtă așteptare; o schimbare nouă (sau închiderea) îl oprește pe cel vechi.
  useEffect(() => {
    if (!plasa) return undefined;
    const ac = new AbortController();
    setCalculat('calcul');
    const ceas = setTimeout(() => {
      modelInBazin({ tip: 'vectori', plasa: plasa.slice(), asezare, fel, strat, ...(z === null ? {} : { z }) }, { semnal: ac.signal, transfera: true }).then((r) => {
        if (!ac.signal.aborted && r.tip === 'vectori') setCalculat(r);
      }, (e: unknown) => {
        if (e instanceof ModelAnulat || ac.signal.aborted) return;
        jurnal(e);
        setCalculat({ tip: 'vectori', ok: false, motiv: 'normalizare' });
      });
    }, ASTEPTARE_MS);
    return () => { clearTimeout(ceas); ac.abort(); };
  }, [plasa, asezare, fel, strat, z]);

  const ok = calculat !== 'calcul' && calculat.ok ? calculat : null;
  const baza = numeDinFisier(nume);
  const pregatit = useMemo(() => (ok ? pregatitVectori(ok.grupuri, { latime: ok.marime[0], inaltime: ok.marime[1] }, (g: GrupVectori) => (
    fel === 'trepte' ? t('import.vectori3d.nume.trepte', { nume: baza, z0: nr(g.z0), z1: nr(g.z1) })
      : fel === 'umbra' ? t('import.vectori3d.nume.umbra', { nume: baza }) : t('import.vectori3d.nume.sectiune', { nume: baza, z: nr(g.z0) }))) : null),
  [ok, fel, baza, limba]);
  const deImportat = pregatit && pregatit !== 'includeri' ? pregatit : null;
  const stare = deImportat ? stareImporta(deImportat) : null;
  const motivImport = stare && !stare.ok ? stare.motiv : null;

  const importaAcum = (): void => {
    if (!deImportat || motivImport) return;
    setMotiv(null);
    const r = importa(deImportat);
    if (r.ok) onImportat();
    else setMotiv(r.motiv);
  };

  /** Vectorii văzuți de sus: Y în sus (ca în foaie), câte o nuanță pe treaptă, de jos în sus. */
  const desen = useMemo(() => {
    if (!ok || ok.grupuri.length === 0) return null;
    const [Lx, Ly] = ok.marime, m = Math.max(Lx, Ly) * 0.04 || 1, n = ok.grupuri.length;
    const d = (c: GrupVectori['contururi'][number]): string => `M${c.varfuri.map((v) => `${v.p.x},${Ly - v.p.y}`).join('L')}Z`;
    return (
      <svg className="trasare-panza relief-previz" viewBox={`${-m} ${-m} ${Lx + 2 * m} ${Ly + 2 * m}`} role="img" aria-label={t('import.vectori3d.previzualizare')}
        data-testid="vectori3d-previz" data-grupuri={n}>
        {ok.grupuri.map((g, i) => (
          <path key={i} d={g.contururi.map(d).join('')} fill="currentColor" fillOpacity={0.12} fillRule="evenodd" stroke="currentColor"
            strokeOpacity={0.35 + 0.65 * (n === 1 ? 1 : i / (n - 1))} strokeWidth={Math.max(Lx, Ly) / 400} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
    );
  }, [ok]);

  const motivCalcul: string | null = calculat !== 'calcul' && !calculat.ok
    ? (calculat.motiv === 'deschisa' || calculat.motiv === 'normalizare'
      ? t(`import.vectori3d.refuz.${calculat.motiv}`, { z: nr(calculat.z ?? 0) }) : t('import.model.refuz.asezare'))
    : pregatit === 'includeri' ? t('import.vectori3d.refuz.includeri') : null;
  const piese = deImportat ? 1 + (deImportat.impreuna?.length ?? 0) : 0;
  /** Mărimea vectorilor (cutia tuturor contururilor), nu a plasei: secțiunea unei piese în trepte e mai mică decât ea. */
  const marimeVectori = useMemo(() => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const g of ok?.grupuri ?? []) for (const c of g.contururi) for (const v of c.varfuri) {
      x0 = Math.min(x0, v.p.x); y0 = Math.min(y0, v.p.y); x1 = Math.max(x1, v.p.x); y1 = Math.max(y1, v.p.y);
    }
    return x1 >= x0 ? [x1 - x0, y1 - y0] as const : null;
  }, [ok]);
  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="import-titlu">
      <div className="dialog-cutie dialog-trasare" ref={cutie} tabIndex={-1} data-testid="vectori3d-fereastra">
        <h2 id="import-titlu">
          {t('import.titlu', { nume })}
          {coada && <span data-testid="import-coada">{' '}{t('import.coada', { k: coada.k, n: coada.n })}</span>}
        </h2>
        {de !== undefined && <p className="mic" data-testid="import-de">{t('import.propus-de', { nume: de })}</p>}
        <div className="trasare-fereastra">
          <div className="trasare-corp">
            <div className="trasare-comenzi" data-testid="vectori3d-setari">
              <AlegereModel ales={alegere.ales} onAlege={alegere.onAlege} />
              <h3>{t('import.vectori3d.titlu')}</h3>
              <p className="mic">{t('import.vectori3d.sfat')}</p>
              <fieldset disabled={!gata}>
                <legend>{t('import.vectori3d.fel')}</legend>
                <div role="radiogroup" aria-label={t('import.vectori3d.fel')}>
                  {FELURI_VECTORI.map((f) => radioFel(f, fel === f, () => { setFel(f); }))}
                </div>
                {fel === 'trepte' && <p className="mic">{t('import.vectori3d.fel.trepte.sfat')}</p>}
              </fieldset>
              {fel === 'sectiune' && (
                <label className="rand">
                  {t('import.vectori3d.z')}
                  <CampNumeric eticheta={t('import.vectori3d.z')} valoare={z ?? (ok ? ok.marime[2] / 2 : null)} unitate="mm" camp="vectori3d-z" dezactivat={!gata}
                    onAplica={(x) => (x >= 0 && x <= 100_000 ? (setZ(x), { ok: true }) : { ok: false, motiv: 'motiv.valoare-invalida' })} />
                </label>
              )}
              {fel !== 'sectiune' && (
                <label className="rand">
                  {t('import.vectori3d.strat')}
                  <CampNumeric eticheta={t('import.vectori3d.strat')} valoare={strat} unitate="mm" camp="vectori3d-strat" dezactivat={!gata}
                    onAplica={(x) => (x >= 0.01 && x <= 100 ? (setStrat(x), { ok: true }) : { ok: false, motiv: 'motiv.valoare-invalida' })} />
                </label>
              )}
              {fel !== 'sectiune' && <p className="mic">{t('import.vectori3d.strat.sfat')}</p>}
              {!cvd && !(gata && citit.unitate !== undefined) && (
                <fieldset disabled={!gata}>
                  <legend>{t('import.model.unitate')}</legend>
                  <div className="segmentat" role="radiogroup" aria-label={t('import.model.unitate')}>
                    {(Object.keys(UNITATI) as Unitate[]).map((u) => radioUnitate(u, unitate === u, () => { setUnitate(u); }))}
                  </div>
                </fieldset>
              )}
              <fieldset disabled={!gata}>
                <legend>{t('import.model.fata')}</legend>
                <div className="segmentat" role="radiogroup" aria-label={t('import.model.fata')}>
                  {FETE.map((f) => radioFata(f, fata === f, () => { setFata(f); setZ(null); }))}
                </div>
                <button type="button" data-buton="vectori3d-roteste" onClick={() => { setTura(((tura + 1) % 4) as 0 | 1 | 2 | 3); }}>{t('import.model.roteste')}</button>
              </fieldset>
              <label className="rand">
                {t('import.model.scara')}
                <CampNumeric eticheta={t('import.model.scara')} valoare={procent} unitate="%" camp="vectori3d-scara" dezactivat={!gata}
                  onAplica={(x) => (x > 0 && x <= 100_000 ? (setProcent(x), { ok: true }) : { ok: false, motiv: 'motiv.valoare-invalida' })} />
              </label>
            </div>
            <div className="trasare-previz">
              <div className="trasare-panza-loc">{desen}</div>
            </div>
          </div>
          <div className="trasare-picior">
            <div aria-live="polite">
              {citit === 'citire' && <p role="status" data-testid="vectori3d-citire">{t('import.model.citire')}</p>}
              {gata && calculat === 'calcul' && <p role="status" data-testid="vectori3d-calcul">{t('import.vectori3d.calcul')}</p>}
              {gata && <p data-testid="vectori3d-triunghiuri">{t('import.model.triunghiuri', { n: citit.triunghiuri, fel: t(`import.model.fel.${citit.fel}`) })}</p>}
              {piese > 0 && marimeVectori && (
                <p data-testid="vectori3d-piese">{t('import.vectori3d.grupuri', { n: piese, x: nr(marimeVectori[0]), y: nr(marimeVectori[1]) })}</p>
              )}
              {ok && ok.grupuri.length === 0 && <p role="status" className="avertisment" data-testid="vectori3d-gol">{t('import.vectori3d.gol')}</p>}
              {citit !== 'citire' && !citit.ok && (
                <p role="alert" className="avertisment" data-testid="vectori3d-refuz">{t(citit.motiv, { n: nr(citit.n ?? 0, 0) })}</p>
              )}
              {motivCalcul && <p role="alert" className="avertisment" data-testid="vectori3d-refuz">{motivCalcul}</p>}
              {motivImport && <p role="status" className="avertisment" data-testid="import-motiv">{t(motivImport)}</p>}
              {motiv && <p role="alert" className="avertisment" data-testid="vectori3d-motiv">{t(motiv)}</p>}
            </div>
            <div className="trasare-actiuni">
              <div className="butoane">
                <button type="button" data-buton="importa" disabled={!deImportat || motivImport !== null} title={motivImport ? t(motivImport) : undefined}
                  onClick={(e) => { if (e.detail <= 1) importaAcum(); }}>
                  {t('import.importa')}
                </button>
                {coada && onSari && <button type="button" data-buton="sari" onClick={(e) => { if (e.detail <= 1) onSari(); }}>{t('import.sari')}</button>}
                <button type="button" data-buton="renunta" onClick={onInchide}>{t(coada ? 'import.renunta-toate' : 'import.renunta')}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
