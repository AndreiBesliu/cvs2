/**
 * Laserul în fereastra exportului (ADR 0390 §1–§3, felia 17.D↑b): cartonașul „Laser”, cu fișierul (SVG pentru LightBurn,
 * implicit, sau DXF pentru RDWorks), straturile laserului cu culoarea, ce fac și câte forme au, și tabelul felurilor: pe ce
 * strat merge fiecare fel de formă, cu schimbarea lui doar pentru acest export (nu intră în document). Puterea și viteza rămân
 * ale programului laserului. Modulul laserului (`src/io/laser.ts`) vine la cerere, la deschiderea fișei: nu stă nici în pornire,
 * nici în bucata ferestrei.
 */
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { t } from '../i18n/t.ts';
import type { Document } from '../model/document.ts';

type ModulLaser = typeof import('../io/laser.ts');
type StratLaser = import('../io/laser.ts').StratLaser;
type FelLaser = import('../io/laser.ts').FelLaser;
type SchimbariLaser = import('../io/laser.ts').SchimbariLaser;

/** Descarcă textul unui fișier: aceleași caractere, fără nicio prelucrare. */
function descarcaText(text: string, nume: string, tip: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: tip }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nume;
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, 10_000);
}

export function FisaLaser({ doc, indexFoaie, onInchide }: {
  readonly doc: Document;
  readonly indexFoaie: number;
  readonly onInchide: () => void;
}): ReactElement {
  const [m, setM] = useState<ModulLaser | null>(null);
  const [eroare, setEroare] = useState(false);
  const [fisier, setFisier] = useState<'svg' | 'dxf'>('svg');
  const [schimbari, setSchimbari] = useState<SchimbariLaser>({});
  const [stare, setStare] = useState<string | null>(null);
  useEffect(() => {
    let viu = true;
    import('../io/laser.ts').then((x) => { if (viu) setM(x); }, () => { if (viu) setEroare(true); });
    return () => { viu = false; };
  }, []);
  const randuri = useMemo(() => (m ? m.rezumatLaser(doc, indexFoaie, schimbari) : []), [m, doc, indexFoaie, schimbari]);
  const pe = (s: StratLaser): number => randuri.reduce((n, r) => n + (r.strat === s ? r.forme : 0), 0);
  const schimba = (fel: FelLaser, v: string): void => {
    if (!m) return;
    const strat = v === 'nimic' ? null : (v as StratLaser);
    const rest: Partial<Record<FelLaser, StratLaser | null>> = { ...schimbari };
    if (strat === m.STRAT_IMPLICIT[fel]) delete rest[fel];
    else rest[fel] = strat;
    setSchimbari(rest);
    setStare(null);
  };
  const exporta = (): void => {
    if (!m) return;
    const f = m.exportaLaser(doc, indexFoaie, fisier, schimbari);
    if (f.entitati === 0) { setStare(t('export.laser.gol')); return; }
    descarcaText(f.text, f.nume, f.tip);
    setStare(t('export.laser.gata', { nume: f.nume, n: String(f.entitati), s: String(f.straturi) }));
  };
  const schimbat = Object.keys(schimbari).length > 0;
  return (
    <>
      <div className="dx-vectori dx-laser" data-fisa-laser="">
        <p className="nota">{t('export.laser.nota')}</p>
        <fieldset className="dx-laser-fisier" role="radiogroup" aria-label={t('export.laser.fisier')}>
          <legend>{t('export.laser.fisier')}</legend>
          {(['svg', 'dxf'] as const).map((f) => (
            <label key={f} className="dx-bifa">
              <input type="radio" name="laser-fisier" data-laser={f} checked={fisier === f}
                onChange={() => { setFisier(f); setStare(null); }} />
              <span>{t(`export.laser.fisier.${f}`)}</span>
            </label>
          ))}
        </fieldset>
        {eroare ? <p role="status" className="avertisment">{t('export.vectori.neincarcat')}</p> : null}
        {m === null && !eroare ? <p className="nota">{t('export.laser.incarc')}</p> : null}
        {m !== null ? (
          <>
            <table className="dx-laser-straturi" data-laser-straturi="">
              <caption>{t('export.laser.straturi')}</caption>
              <thead>
                <tr><th scope="col">{t('export.laser.col.strat')}</th><th scope="col">{t('export.laser.col.face')}</th><th scope="col">{t('export.laser.col.forme')}</th></tr>
              </thead>
              <tbody>
                {m.STRATURI_LASER.map((s) => (
                  <tr key={s} data-laser-strat={s}>
                    <th scope="row">
                      <span className="dx-laser-culoare" style={{ background: m.CULORI_LASER[s] }} aria-hidden="true" />
                      {t(`export.laser.strat.${s}`)} <span className="nota">{m.CULORI_LASER[s]}</span>
                    </th>
                    <td>{t(`export.laser.face.${s}`)}</td>
                    <td data-laser-numar="">{pe(s)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {randuri.length > 0 ? (
              <table className="dx-laser-feluri" data-laser-feluri="">
                <caption>{t('export.laser.feluri')}</caption>
                <thead>
                  <tr><th scope="col">{t('export.laser.col.fel')}</th><th scope="col">{t('export.laser.col.forme')}</th><th scope="col">{t('export.laser.col.strat')}</th></tr>
                </thead>
                <tbody>
                  {randuri.map((r) => (
                    <tr key={r.fel} data-laser-fel={r.fel}>
                      <th scope="row">{t(`export.laser.fel.${r.fel}`)}</th>
                      <td>{r.forme}</td>
                      <td>
                        <select data-laser-alege={r.fel} value={r.strat ?? 'nimic'} aria-label={t('export.laser.alege', { fel: t(`export.laser.fel.${r.fel}`) })}
                          onChange={(e) => { schimba(r.fel, e.target.value); }}>
                          {m.STRATURI_LASER.map((s) => <option key={s} value={s}>{t(`export.laser.strat.${s}`)}</option>)}
                          <option value="nimic">{t('export.laser.nimic')}</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
            <p className="nota" data-testid="nota-laser-afara">{t('export.laser.afara')}</p>
            {schimbat ? (
              <p className="nota" data-testid="nota-laser-schimbat">
                {t('export.laser.schimbat')}{' '}
                <button type="button" className="legatura" data-laser="implicit" onClick={() => { setSchimbari({}); setStare(null); }}>
                  {t('export.laser.implicit')}
                </button>
              </p>
            ) : null}
            <p className="nota">{t('export.laser.putere')}</p>
          </>
        ) : null}
      </div>
      <div className="dx-jos">
        {stare ? <p role="status" className="nota" data-testid="stare-laser">{stare}</p> : null}
        <div className="butoane">
          <button type="button" data-laser="exporta" disabled={m === null} onClick={exporta}>{t('export.vectori.exporta')}</button>
          <button type="button" data-laser="inchide" onClick={onInchide}>{t('export.inchide')}</button>
        </div>
      </div>
    </>
  );
}
