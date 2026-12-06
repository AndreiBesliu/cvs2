/**
 * Laserul în fereastra exportului (ADR 0390 §1–§3, felia 17.D↑b): cartonașul „Laser”, cu programul laserului (ADR 0391, felia
 * 17.D↑f: un profil gata, LightBurn implicit, sau Personalizat, reglat aici și ținut în browser), straturile laserului cu
 * culoarea și numele din profil, ce fac și câte forme au, și tabelul felurilor: pe ce strat merge fiecare fel de formă, cu
 * schimbarea lui doar pentru acest export (nu intră în document). Puterea și viteza rămân ale programului laserului. Modulul
 * laserului (`src/io/laser.ts`) vine la cerere, la deschiderea fișei: nu stă nici în pornire, nici în bucata ferestrei.
 */
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { limba, t } from '../i18n/t.ts';
import { PROFILURI_LASER, problemeProfil, type IdProfil, type ProfilLaser, type ProblemaProfil } from '../io/profilLaser.ts';
import type { FeliiLaser } from '../io/feliiZ.ts';
import type { Document } from '../model/document.ts';
import { citesteAlegereLaser, tineAlegereLaser } from './profilLaserTinut.ts';

/** Marginile pasului feliilor pe Z (ADR 0390 §5), în mm. */
const PAS_MIN = 0.05, PAS_MAX = 10;
type StareFelii = { readonly fel: 'calcul' } | { readonly fel: 'gata'; readonly felii: FeliiLaser } | { readonly fel: 'refuz'; readonly motiv: string };

type ModulLaser = typeof import('../io/laser.ts');
type StratLaser = import('../io/laser.ts').StratLaser;
type FelLaser = import('../io/laser.ts').FelLaser;
type SchimbariLaser = import('../io/laser.ts').SchimbariLaser;

/** Descarcă un fișier: textul (aceleași caractere) sau octeții arhivei, fără nicio prelucrare. */
function descarca(continut: string | Uint8Array<ArrayBuffer>, nume: string, tip: string): void {
  const url = URL.createObjectURL(new Blob([continut], { type: tip }));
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
  const [alegere, setAlegere] = useState(citesteAlegereLaser);
  const [schimbari, setSchimbari] = useState<SchimbariLaser>({});
  const [stare, setStare] = useState<string | null>(null);
  // Feliile pe Z (ADR 0390 §5, felia 17.D↑d-2): pasul exportului (nu intră în document) și feliile calculate în workerul CAM.
  const [pasFelii, setPasFelii] = useState(0.5);
  const [felii, setFelii] = useState<StareFelii | null>(null);
  useEffect(() => {
    let viu = true;
    import('../io/laser.ts').then((x) => { if (viu) setM(x); }, () => { if (viu) setEroare(true); });
    return () => { viu = false; };
  }, []);
  const nReliefuri = useMemo(() => (m ? m.reliefuriLaser(doc, indexFoaie) : 0), [m, doc, indexFoaie]);
  const pasBun = Number.isFinite(pasFelii) && pasFelii >= PAS_MIN && pasFelii <= PAS_MAX;
  useEffect(() => {
    if (nReliefuri === 0 || !pasBun) { setFelii(null); return undefined; }
    const ctrl = new AbortController();
    setFelii({ fel: 'calcul' });
    import('../ui/actiuniExportCalcul.ts')
      .then((x) => x.feliiLaser(doc, indexFoaie, pasFelii, ctrl.signal))
      .then((r) => { if (!ctrl.signal.aborted) setFelii(r.ok ? { fel: 'gata', felii: r.elemente } : { fel: 'refuz', motiv: r.motiv }); })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setFelii({ fel: 'refuz', motiv: e instanceof Error ? e.message : String(e) });
      });
    return () => { ctrl.abort(); };
  }, [nReliefuri, pasBun, pasFelii, doc, indexFoaie]);
  const feliiGata = felii?.fel === 'gata' ? felii.felii : [];
  const nFelii = feliiGata.reduce((n, e) => Math.max(n, e.felii.length), 0);
  const feliiOpresc = nReliefuri > 0 && (!pasBun || felii?.fel !== 'gata');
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
  const profil: ProfilLaser = alegere.id === 'personalizat' && alegere.personalizat
    ? alegere.personalizat : PROFILURI_LASER.find((p) => p.id === alegere.id) ?? PROFILURI_LASER[0]!;
  const probleme = problemeProfil(profil);
  const problema = (camp: ProblemaProfil['camp']): string | null => {
    const x = probleme.find((p) => p.camp === camp);
    return x ? t(`export.laser.problema.${x.motiv}`) : null;
  };
  /** Alege programul; la primul Personalizat, pornește de la profilul ales până atunci. */
  const alege = (id: IdProfil): void => {
    const personalizat = id === 'personalizat' && !alegere.personalizat ? { ...profil, id } : alegere.personalizat ?? undefined;
    setAlegere({ id, personalizat: personalizat ?? null });
    tineAlegereLaser(id, id === 'personalizat' ? personalizat : undefined);
    setStare(null);
  };
  /** Schimbă un câmp al Personalizatului și îl ține. */
  const regleaza = (schimbare: Partial<ProfilLaser>): void => {
    const nou: ProfilLaser = { ...profil, ...schimbare, id: 'personalizat' };
    setAlegere({ id: 'personalizat', personalizat: nou });
    tineAlegereLaser('personalizat', nou);
    setStare(null);
  };
  const exporta = (): void => {
    if (!m || probleme.length > 0 || feliiOpresc) return;
    const f = m.exportaLaser(doc, indexFoaie, profil, schimbari, feliiGata);
    if (f.entitati === 0) { setStare(t('export.laser.gol')); return; }
    descarca(f.arhiva ? new Uint8Array(f.arhiva) : f.text, f.nume, f.tip);
    setStare(f.arhiva
      ? t(profil.fisiere === 'unul' ? 'export.laser.gata.felii' : 'export.laser.gata.arhiva', { nume: f.nume, n: String(f.entitati), s: String(f.straturi) })
      : t('export.laser.gata', { nume: f.nume, n: String(f.entitati), s: String(f.straturi) }));
  };
  const personal = alegere.id === 'personalizat';
  const grosime = !Number.isFinite(profil.grosime) ? '—' : limba() === 'ro' ? String(profil.grosime).replace('.', ',') : String(profil.grosime);
  const schimbat = Object.keys(schimbari).length > 0;
  return (
    <>
      <div className="dx-vectori dx-laser" data-fisa-laser="">
        <p className="nota">{t('export.laser.nota')}</p>
        <label className="dx-laser-program">
          <span>{t('export.laser.program')}</span>
          <select data-laser-profil="" value={alegere.id} onChange={(e) => { alege(e.target.value as IdProfil); }}>
            {PROFILURI_LASER.map((p) => <option key={p.id} value={p.id}>{t(`export.laser.profil.${p.id}`)}</option>)}
            <option value="personalizat">{t('export.laser.profil.personalizat')}</option>
          </select>
        </label>
        <p className="nota" data-laser-rezumat="">
          {t('export.laser.rezumat', {
            format: profil.format.toUpperCase(),
            linia: profil.format === 'dxf' ? t('export.laser.linia.dxf') : t('export.laser.linia', { g: grosime }),
            fisiere: t(`export.laser.fisiere.${profil.fisiere}`),
            gravarea: t(`export.laser.gravare.${profil.format === 'dxf' ? 'linie' : profil.gravare}`),
          })}
        </p>
        <p className="nota" data-laser-despre="">{t(`export.laser.profil.${alegere.id}.nota`)}</p>
        {personal ? (
          <fieldset className="dx-laser-personalizat" data-laser-personalizat="">
            <legend>{t('export.laser.personalizat')}</legend>
            <label>
              <span>{t('export.laser.camp.format')}</span>
              <select data-laser-camp="format" value={profil.format}
                onChange={(e) => { const f = e.target.value as ProfilLaser['format']; regleaza({ format: f, ...(f === 'dxf' ? { gravare: 'linie' } : {}) }); }}>
                {(['svg', 'dxf', 'pdf'] as const).map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
              </select>
            </label>
            <label>
              <span>{t('export.laser.camp.fisiere')}</span>
              <select data-laser-camp="fisiere" value={profil.fisiere}
                onChange={(e) => { regleaza({ fisiere: e.target.value as ProfilLaser['fisiere'] }); }}>
                {(['unul', 'pe-strat'] as const).map((f) => <option key={f} value={f}>{t(`export.laser.fisiere.${f}`)}</option>)}
              </select>
            </label>
            <label>
              <span>{t('export.laser.camp.gravare')}</span>
              <select data-laser-camp="gravare" value={profil.gravare} disabled={profil.format === 'dxf'}
                onChange={(e) => { regleaza({ gravare: e.target.value as ProfilLaser['gravare'] }); }}>
                {(['linie', 'umpluta'] as const).map((g) => <option key={g} value={g}>{t(`export.laser.gravare.${g}`)}</option>)}
              </select>
            </label>
            <label>
              <span>{t('export.laser.camp.grosime')}</span>
              <input type="number" data-laser-camp="grosime" min={0.001} max={1} step={0.001} value={Number.isFinite(profil.grosime) ? profil.grosime : ''}
                disabled={profil.format === 'dxf'} aria-invalid={problema('grosime') ? true : undefined}
                onChange={(e) => { regleaza({ grosime: e.target.valueAsNumber }); }} />
            </label>
            {problema('grosime') ? <p className="eroare" data-laser-problema="grosime">{problema('grosime')}</p> : null}
            {problema('gravare') ? <p className="eroare" data-laser-problema="gravare">{problema('gravare')}</p> : null}
          </fieldset>
        ) : null}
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
                      <span className="dx-laser-culoare" style={{ background: profil.culori[s] }} aria-hidden="true" />
                      {t(`export.laser.strat.${s}`)} <span className="nota" data-laser-cod="">{profil.culori[s]} · {profil.nume[s]}</span>
                      {personal ? (
                        <span className="dx-laser-regleaza">
                          <input type="color" data-laser-culoare={s} value={/^#[0-9a-f]{6}$/i.test(profil.culori[s]) ? profil.culori[s] : '#000000'}
                            aria-label={t('export.laser.camp.culoare', { strat: t(`export.laser.strat.${s}`) })}
                            onChange={(e) => { regleaza({ culori: { ...profil.culori, [s]: e.target.value } }); }} />
                          <input type="text" data-laser-nume={s} value={profil.nume[s]} maxLength={31} spellCheck={false}
                            aria-label={t('export.laser.camp.nume', { strat: t(`export.laser.strat.${s}`) })}
                            aria-invalid={problema(`nume-${s}`) ? true : undefined}
                            onChange={(e) => { regleaza({ nume: { ...profil.nume, [s]: e.target.value } }); }} />
                        </span>
                      ) : null}
                      {problema(`culoare-${s}`) ? <span className="eroare" data-laser-problema={`culoare-${s}`}>{problema(`culoare-${s}`)}</span> : null}
                      {problema(`nume-${s}`) ? <span className="eroare" data-laser-problema={`nume-${s}`}>{problema(`nume-${s}`)}</span> : null}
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
            {nReliefuri > 0 ? (
              <fieldset className="dx-laser-felii" data-laser-felii="">
                <legend>{t('export.laser.felii')}</legend>
                <p className="nota">{t('export.laser.felii.nota')}</p>
                <label>
                  <span>{t('export.laser.felii.pas')}</span>
                  <input type="number" data-laser-felii-pas="" min={PAS_MIN} max={PAS_MAX} step={0.05} value={Number.isFinite(pasFelii) ? pasFelii : ''}
                    aria-invalid={pasBun ? undefined : true} onChange={(e) => { setPasFelii(e.target.valueAsNumber); setStare(null); }} />
                </label>
                <p role="status" className={felii?.fel === 'refuz' || !pasBun ? 'eroare' : 'nota'} data-laser-felii-stare="">
                  {!pasBun ? t('export.laser.felii.pasGresit')
                    : felii === null || felii.fel === 'calcul' ? t('export.laser.felii.calcul')
                      : felii.fel === 'refuz' ? felii.motiv
                        : nFelii === 0 ? t('export.laser.felii.goale')
                          : t('export.laser.felii.gata', { n: nFelii })}
                </p>
                {nFelii > m.FELII_PE_FISIER && profil.fisiere === 'unul' ? (
                  <p className="nota" data-laser-felii-arhiva="">{t('export.laser.felii.arhiva', { n: m.FELII_PE_FISIER })}</p>
                ) : null}
              </fieldset>
            ) : null}
            <p className="nota">{t('export.laser.putere')}</p>
          </>
        ) : null}
      </div>
      <div className="dx-jos">
        {stare ? <p role="status" className="nota" data-testid="stare-laser">{stare}</p> : null}
        <div className="butoane">
          <button type="button" data-laser="exporta" disabled={m === null || probleme.length > 0 || feliiOpresc} onClick={exporta}>{t('export.vectori.exporta')}</button>
          <button type="button" data-laser="inchide" onClick={onInchide}>{t('export.inchide')}</button>
        </div>
      </div>
    </>
  );
}
