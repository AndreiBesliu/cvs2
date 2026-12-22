import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { t, type CheieSimpla } from '../i18n/t.ts';
import { modelInBazin, ModelAnulat } from '../jobs/bazinModel.ts';
import type { MotivCamp, RaspunsModel } from '../jobs/calculModel.ts';
import type { Asezare3D, Fata, Unitate } from '../model3d/asezare.ts';
import { FETE, UNITATI } from '../model3d/asezare.ts';
import { celulaAutomata } from '../model3d/camp.ts';
import { octetiRetea, type Retea } from '../model3d/retea.ts';
import { cerereCitire, cheieRefuzCitire, formatModel } from './citireModel.ts';
import type { RezultatActiune } from '../ui/actiuni.ts';
import type { ImportPregatit } from '../ui/actiuniImport.ts';
import { CampNumeric } from '../ui/CampNumeric.tsx';
import { useEscapeFereastra } from '../ui/escapeFereastra.ts';
import { useLimba } from '../ui/useLimba.ts';
import { AlegereModel, type CeModel } from './AlegereModel.tsx';
import type { ModelDeImportat } from './modelImport.ts';

/** Cât se așteaptă după o schimbare înainte de previzualizare (un câmp scris cifră cu cifră nu pornește un calcul pe fiecare). */
const ASTEPTARE_MS = 200;

/** Unitatea aleasă, ținută cât stă modulul încărcat (un atelier își primește STL-urile din același program). */
let unitateTinuta: Unitate = 'mm';

const REFUZ_CAMP: Readonly<Record<MotivCamp, CheieSimpla>> = {
  celula: 'import.model.refuz.celula', latura: 'import.model.refuz.latura', banda: 'import.model.refuz.altul',
  unitate: 'import.model.refuz.asezare', fata: 'import.model.refuz.asezare', tura: 'import.model.refuz.asezare',
  unghiuri: 'import.model.refuz.asezare', scara: 'import.model.refuz.asezare',
};

type Citit = Extract<RaspunsModel, { tip: 'citeste'; ok: true }>;
type Previz = Extract<RaspunsModel, { tip: 'previzualizare' }>;

type Props = {
  readonly nume: string;
  readonly octeti: Uint8Array;
  /** Importul pregătit al modelului (documentul cu forma `model`); lipsă: „Importă” rămâne oprit. */
  readonly pregateste?: (m: ModelDeImportat) => ImportPregatit;
  readonly stareImporta: (p: ImportPregatit) => RezultatActiune;
  readonly importa: (p: ImportPregatit) => RezultatActiune;
  readonly onImportat: () => void;
  readonly onInchide: () => void;
  readonly coada?: { readonly k: number; readonly n: number };
  readonly onSari?: () => void;
  readonly de?: string;
  /** O excepție (un defect, nu un fișier greșit): în jurnalul de erori. */
  readonly jurnal: (e: unknown) => void;
  /** „Vectori / Model 3D” în capul ferestrei (ADR 0342, felia 3.Ct): pe „Vectori”, aplicația deschide fereastra vectorilor. */
  readonly alegere?: { readonly ales: CeModel; readonly onAlege: (r: CeModel) => void };
};

// Butoanele radio cu valoarea scrisă ca uniune, ca numele lor să intre în catalogul controalelor (ADR 0262, felia 10.9↑f).
function radioUnitate(u: 'mm' | 'inch' | 'cm' | 'm', ales: boolean, alege: () => void): ReactElement {
  return <label key={u}><input type="radio" name="model-unitate" checked={ales} data-camp={`model-unitate-${u}`} onChange={alege} />{u}</label>;
}

function radioFata(f: 'sus' | 'jos' | 'fata' | 'spate' | 'stanga' | 'dreapta', ales: boolean, alege: () => void): ReactElement {
  return <label key={f}><input type="radio" name="model-fata" checked={ales} data-camp={`model-fata-${f}`} onChange={alege} />{t(`import.model.fata.${f}`)}</label>;
}

/**
 * Fereastra „Model 3D” (ADR 0350 §8, felia 20.1↑c): în stânga unitatea, fața de sus cu „Rotește 90°”, oglindirea, mărimea și
 * precizia (cu surplusul ei); în dreapta modelul văzut de sus, umbrit, din câmpul conservativ (cel care se taie); jos
 * triunghiurile și mărimea așezată. Citirea și câmpul se fac în workerul modelului. „Importă” păstrează întâi rețeaua în
 * baza modelelor, apoi adaugă piesa prin `document.importa`.
 */
export function FereastraModel({ nume, octeti, pregateste, stareImporta, importa, onImportat, onInchide, coada, onSari, de, jurnal, alegere }: Props) {
  const limba = useLimba();
  const nr = (x: number, z = 3): string => new Intl.NumberFormat(limba === 'ro' ? 'ro-RO' : 'en-GB', { maximumFractionDigits: z }).format(x);
  const [citit, setCitit] = useState<Citit | { readonly ok: false; readonly motiv: CheieSimpla; readonly n?: number } | 'citire'>('citire');
  const [unitate, setUnitate] = useState<Unitate>(unitateTinuta);
  const [fata, setFata] = useState<Fata>('sus');
  const [tura, setTura] = useState<0 | 1 | 2 | 3>(0);
  const [oglX, setOglX] = useState(false);
  const [oglY, setOglY] = useState(false);
  const [procent, setProcent] = useState(100);
  /** Celula scrisă de om; null: aleasă singură din mărimea așezată (ADR 0350 §4). */
  const [celulaScrisa, setCelulaScrisa] = useState<number | null>(null);
  const [previz, setPreviz] = useState<Previz | 'calcul'>('calcul');
  const [lucru, setLucru] = useState(false);
  const [motiv, setMotiv] = useState<CheieSimpla | null>(null);
  const panza = useRef<HTMLCanvasElement>(null);
  const cutie = useRef<HTMLDivElement>(null);
  useEffect(() => { cutie.current?.focus(); }, []);
  useEscapeFereastra(onInchide);

  // Citirea fișierului, o dată, în workerul modelului (copia octeților trece în worker fără încă o copie). Un `.cvd` (plasa
  // dublă din Easy 3Draw, ADR 0342) trece prin rețeaua canonică, ca un STL; un 3MF, desfăcut întâi (felia 20.1↑e).
  useEffect(() => {
    const ac = new AbortController(), format = formatModel(nume, octeti) ?? 'stl';
    cerereCitire(nume, octeti).then(async (c) => {
      if ('refuz' in c) { if (!ac.signal.aborted) setCitit({ ok: false, motiv: cheieRefuzCitire(format, c.refuz) }); return; }
      const r = await modelInBazin(c, { semnal: ac.signal, transfera: true });
      if (ac.signal.aborted || r.tip !== 'citeste') return;
      // Unitatea scrisă în fișier (3MF) e deja aplicată: rețeaua e în mm.
      if (r.ok && r.unitate !== undefined) setUnitate('mm');
      setCitit(r.ok ? r : { ok: false, motiv: cheieRefuzCitire(format, r.motiv, r.triunghiuri), ...(r.triunghiuri === undefined ? {} : { n: r.triunghiuri }) });
    }).catch((e: unknown) => {
      if (e instanceof ModelAnulat || ac.signal.aborted) return;
      jurnal(e);
      setCitit({ ok: false, motiv: 'import.model.refuz.altul' });
    });
    return () => { ac.abort(); };
  }, [octeti]);

  const s = procent / 100;
  const asezare = useMemo<Asezare3D>(() => ({
    unitate, fata, tura, ...(oglX ? { oglX } : {}), ...(oglY ? { oglY } : {}), ...(s === 1 ? {} : { scara: [s, s, s] as const }),
  }), [unitate, fata, tura, oglX, oglY, s]);
  const retea: Retea | null = citit !== 'citire' && citit.ok ? citit.retea : null;
  // Celula automată din mărimea așezată, socotită din cutia rețelei (o față întoarsă schimbă doar ordinea laturilor).
  const celula = useMemo(() => {
    if (celulaScrisa !== null) return celulaScrisa;
    if (citit === 'citire' || !citit.ok) return null;
    const u = UNITATI[unitate] * s, d = [0, 1, 2].map((k) => (citit.cutie.max[k] ?? 0) - (citit.cutie.min[k] ?? 0)).sort((a, b) => b - a);
    return celulaAutomata([u * (d[0] ?? 0), u * (d[0] ?? 0), u * (d[2] ?? 0)]);
  }, [celulaScrisa, citit, unitate, s]);

  // Previzualizarea, după o scurtă așteptare; o schimbare nouă (sau închiderea) o oprește pe cea veche.
  useEffect(() => {
    if (!retea || celula === null) return undefined;
    const ac = new AbortController();
    setPreviz('calcul');
    const ceas = setTimeout(() => {
      modelInBazin({ tip: 'previzualizare', retea: retea.slice(), asezare, celula }, { semnal: ac.signal, transfera: true }).then((r) => {
        if (!ac.signal.aborted && r.tip === 'previzualizare') setPreviz(r);
      }, (e: unknown) => {
        if (e instanceof ModelAnulat || ac.signal.aborted) return;
        jurnal(e);
        setPreviz({ tip: 'previzualizare', ok: false, motiv: 'banda' });
      });
    }, ASTEPTARE_MS);
    return () => { clearTimeout(ceas); ac.abort(); };
  }, [retea, asezare, celula]);

  const ok = previz !== 'calcul' && previz.ok ? previz : null;
  useEffect(() => {
    const c = panza.current;
    if (!c || !ok) return;
    c.width = ok.umbrit.latime;
    c.height = ok.umbrit.inaltime;
    c.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(ok.umbrit.rgba), ok.umbrit.latime, ok.umbrit.inaltime), 0, 0);
  }, [ok]);

  const model: ModelDeImportat | null = useMemo(() => (citit !== 'citire' && citit.ok && ok && celula !== null ? {
    retea: citit.amprenta, nume, triunghiuri: citit.triunghiuri, cutie: citit.cutie, asezare, celula, marime: ok.marime,
  } : null), [citit, ok, celula, asezare, nume]);
  const pregatit = useMemo(() => (model && pregateste ? pregateste(model) : null), [model, pregateste]);
  const stare = pregatit ? stareImporta(pregatit) : null;
  const motivImport = stare && !stare.ok ? stare.motiv : null;

  const importaAcum = (): void => {
    if (!pregatit || !retea || citit === 'citire' || !citit.ok || lucru || motivImport) return;
    setLucru(true);
    setMotiv(null);
    import('./modelStocare.ts').then((m) => m.pastreazaRetea(citit.amprenta, octetiRetea(retea))).then(() => {
      const r = importa(pregatit);
      setLucru(false);
      if (r.ok) onImportat();
      else setMotiv(r.motiv);
    }, (e: unknown) => {
      jurnal(e);
      setLucru(false);
      setMotiv('import.model.nepastrat');
    });
  };

  const schimbaUnitate = (u: Unitate): void => {
    unitateTinuta = u;
    setUnitate(u);
    setCelulaScrisa(null);
  };
  const gata = citit !== 'citire' && citit.ok;
  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="import-titlu">
      <div className="dialog-cutie dialog-trasare" ref={cutie} tabIndex={-1} data-testid="model-fereastra">
        <h2 id="import-titlu">
          {t('import.titlu', { nume })}
          {coada && <span data-testid="import-coada">{' '}{t('import.coada', { k: coada.k, n: coada.n })}</span>}
        </h2>
        {de !== undefined && <p className="mic" data-testid="import-de">{t('import.propus-de', { nume: de })}</p>}
        <div className="trasare-fereastra">
          <div className="trasare-corp">
            <div className="trasare-comenzi" data-testid="model-setari">
              {alegere && <AlegereModel ales={alegere.ales} onAlege={alegere.onAlege} dezactivat={lucru} />}
              <h3>{t('import.model.titlu')}</h3>
              <p className="mic">{t('import.model.sfat')}</p>
              <fieldset disabled={!gata || lucru || (gata && citit.unitate !== undefined)}>
                <legend>{t('import.model.unitate')}</legend>
                <div className="segmentat" role="radiogroup" aria-label={t('import.model.unitate')}>
                  {(Object.keys(UNITATI) as Unitate[]).map((u) => radioUnitate(u, unitate === u, () => { schimbaUnitate(u); }))}
                </div>
                <p className="mic" data-testid="model-unitate-sfat">
                  {gata && citit.unitate !== undefined ? t('import.model.unitate.fisier', { unitate: citit.unitate }) : t('import.model.unitate.sfat')}
                </p>
              </fieldset>
              <fieldset disabled={!gata || lucru}>
                <legend>{t('import.model.fata')}</legend>
                <div className="segmentat" role="radiogroup" aria-label={t('import.model.fata')}>
                  {FETE.map((f) => radioFata(f, fata === f, () => { setFata(f); setCelulaScrisa(null); }))}
                </div>
                <button type="button" data-buton="model-roteste" onClick={() => { setTura(((tura + 1) % 4) as 0 | 1 | 2 | 3); }}>{t('import.model.roteste')}</button>
                <label className="rand">
                  <input type="checkbox" checked={oglX} data-camp="model-oglX" onChange={(e) => { setOglX(e.target.checked); }} />
                  {t('import.model.oglX')}
                </label>
                <label className="rand">
                  <input type="checkbox" checked={oglY} data-camp="model-oglY" onChange={(e) => { setOglY(e.target.checked); }} />
                  {t('import.model.oglY')}
                </label>
              </fieldset>
              <label className="rand">
                {t('import.model.scara')}
                <CampNumeric eticheta={t('import.model.scara')} valoare={procent} unitate="%" camp="model-scara" dezactivat={!gata || lucru}
                  onAplica={(x) => (x > 0 && x <= 100_000 ? (setProcent(x), setCelulaScrisa(null), { ok: true }) : { ok: false, motiv: 'motiv.valoare-invalida' })} />
              </label>
              <label className="rand">
                {t('import.model.precizia')}
                <CampNumeric eticheta={t('import.model.precizia')} valoare={celula} unitate="mm" camp="model-celula" dezactivat={!gata || lucru}
                  onAplica={(x) => (x >= 0.001 && x <= 100 ? (setCelulaScrisa(x), { ok: true }) : { ok: false, motiv: 'motiv.valoare-invalida' })} />
              </label>
              {celula !== null && <p className="mic" data-testid="model-surplus">{t('import.model.precizia.sfat', { surplus: nr(celula, 4) })}</p>}
            </div>
            <div className="trasare-previz">
              <div className="trasare-panza-loc">
                <canvas ref={panza} className="trasare-panza relief-previz" role="img" aria-label={t('import.model.previzualizare')} data-testid="model-previz"
                  hidden={!ok} />
              </div>
            </div>
          </div>
          <div className="trasare-picior">
            <div aria-live="polite">
              {citit === 'citire' && <p role="status" data-testid="model-citire">{t('import.model.citire')}</p>}
              {gata && previz === 'calcul' && <p role="status" data-testid="model-calcul">{t('import.model.calcul')}</p>}
              {gata && (
                <>
                  <p data-testid="model-triunghiuri">{t('import.model.triunghiuri', { n: citit.triunghiuri, fel: t(`import.model.fel.${citit.fel}`) })}</p>
                  {citit.scoase > 0 && <p className="mic" data-testid="model-scoase">{t('import.model.scoase', { n: citit.scoase })}</p>}
                  {(citit.sarite ?? 0) > 0 && <p className="mic" data-testid="model-sarite">{t('import.model.sarite', { n: citit.sarite ?? 0 })}</p>}
                </>
              )}
              {ok && (
                <>
                  <p data-testid="model-marime">{t('import.model.marime', { x: nr(ok.marime[0], 2), y: nr(ok.marime[1], 2), z: nr(ok.marime[2], 2) })}</p>
                  <p className="mic" data-testid="model-grila">{t('import.model.grila', { nx: ok.nx, ny: ok.ny, celula: nr(celula ?? 0, 4) })}</p>
                </>
              )}
              {citit !== 'citire' && !citit.ok && (
                <p role="alert" className="avertisment" data-testid="model-refuz">{t(citit.motiv, { n: nr(citit.n ?? 0, 0) })}</p>
              )}
              {previz !== 'calcul' && !previz.ok && (
                <p role="alert" className="avertisment" data-testid="model-refuz">{t(REFUZ_CAMP[previz.motiv])}</p>
              )}
              {motivImport && <p role="status" className="avertisment" data-testid="import-motiv">{t(motivImport)}</p>}
              {motiv && <p role="alert" className="avertisment" data-testid="model-motiv">{t(motiv)}</p>}
              {lucru && <p role="status" data-testid="model-lucru">{t('import.model.lucru')}</p>}
            </div>
            <div className="trasare-actiuni">
              <div className="butoane">
                <button type="button" data-buton="importa" disabled={!pregatit || lucru || motivImport !== null} title={motivImport ? t(motivImport) : undefined}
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
