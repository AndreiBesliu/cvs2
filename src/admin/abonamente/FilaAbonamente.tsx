import { useEffect, useState, type ReactElement } from 'react';
import { CATALOG_PORNIRE, type Catalog, type DurataReducere, type Nivel, type ProblemaCatalog } from '../../../shared/abonamente.ts';
import type { Confirmare, RaspunsCatalog, StareSincronizare } from '../../../shared/abonamenteCatalog.ts';
import { CAPABILITATI, type Capabilitate } from '../../../shared/capabilitati.ts';
import { useMesajDupaCitire } from '../setari/dupaCitire.ts';
import { citesteAbonamentele, scrieAbonamentele, type Conexiune } from '../../cloud/conexiune.ts';
import { t } from '../../i18n/t.ts';
import { useLimba } from '../../ui/useLimba.ts';
import { EroareCitire, SeIncarca } from '../carcasa/stari.tsx';
import { dataScurta, motivDin, type Masura } from '../erori/date.ts';
import {
  catalogDinFormular, cuCapabilitate, cuNivelNou, cuReducereNoua, durataNoua, formularDin, schimbat,
  type Formular, type NivelFormular, type ReducereFormular,
} from './formular.ts';
import { DiferenteStripe } from './Diferente.tsx';
import './abonamente.css';

/**
 * Fila Abonamente din `/admin` (ADR 0400 §G 25, felia 29.A↑d), pentru owner și cine are „Abonamente: administrează”:
 * nivelurile (numele și descrierea în ambele limbi, capabilitățile ca bife, prețurile pe lună și pe an, ordinea, vizibil),
 * reducerile, starea legăturii cu Stripe și istoricul versiunilor. Citirea și scrierea trec prin callable-ul
 * `administreazaAbonamentele`, pe versiunea văzută; o schimbare de capabilități pe un nivel cu abonați cere confirmarea, cu
 * numărul lor și ce câștigă sau pierd (Q9). Fără catalog în bază, „Pornește de la catalogul de pornire” pune în câmpuri
 * Hobby, Pro și Atelier; nimic nu pleacă fără „Salvează”.
 */

type Lucru =
  | { readonly faza: 'liber' | 'lucreaza' }
  | { readonly faza: 'gata'; readonly mesaj: string }
  | { readonly faza: 'eroare'; readonly motiv: string }
  | { readonly faza: 'confirma'; readonly confirmari: readonly Confirmare[]; readonly catalog: Catalog };

const DURATE: readonly DurataReducere['fel'][] = ['o-data', 'luni', 'totdeauna'];

export function FilaAbonamente({ con }: { readonly con: Conexiune }): ReactElement {
  const limba = useLimba();
  const [citit, setCitit] = useState<Masura<RaspunsCatalog> | null>(null);
  const [rev, setRev] = useState(0);
  const [formular, setFormular] = useState<Formular | null>(null);
  const [lucru, setLucru] = useState<Lucru>({ faza: 'liber' });
  // Mesajul salvării vine abia cu citirea de după: până atunci „Salvează” rămâne oprit, iar câmpurile și butoanele de adăugare
  // sunt oprite (fieldset), fiindcă citirea înlocuiește formularul (recenziile 47930612569 și 47959268906; tiparul din 3.At).
  const dupa = useMesajDupaCitire((mesaj) => { setLucru({ faza: 'gata', mesaj }); });
  useEffect(() => {
    let viu = true;
    citesteAbonamentele(con).then(
      (r) => {
        if (!viu) return;
        setCitit({ ok: true, valoare: r });
        setFormular(r.catalog === null ? null : formularDin(r.catalog, limba));
        dupa.citit();
      },
      (e: unknown) => {
        if (!viu) return;
        setCitit({ ok: false, motiv: motivDin(e) });
        dupa.citit();
      },
    );
    return () => { viu = false; };
  }, [con, rev]);

  const salveaza = (catalog: Catalog, vazuta: number, confirmat: boolean): void => {
    setLucru({ faza: 'lucreaza' });
    scrieAbonamentele(con, catalog, vazuta, confirmat).then((r) => {
      if (!r.ok) {
        setLucru({ faza: 'confirma', confirmari: r.confirmari, catalog });
        return;
      }
      dupa.tine(t(r.schimbat ? 'admin.ab.salvat' : 'admin.ab.neschimbat', { versiune: r.catalog.versiune }));
      setRev((n) => n + 1);
    }, (e: unknown) => { setLucru({ faza: 'eroare', motiv: motivDin(e) }); });
  };

  if (citit === null) return <section className="ab" aria-labelledby="ab-titlu"><h2 id="ab-titlu">{t('admin.fila.abonamente')}</h2><SeIncarca text={t('admin.ab.se-incarca')} /></section>;
  if (!citit.ok) {
    return (
      <section className="ab" aria-labelledby="ab-titlu">
        <h2 id="ab-titlu">{t('admin.fila.abonamente')}</h2>
        <EroareCitire text={t('admin.ab.citire', { motiv: citit.motiv })} motiv={citit.motiv} reincarca={() => { setRev((n) => n + 1); }} atribute={{ 'data-ab': 'eroare-citire' }} />
      </section>
    );
  }
  const r = citit.valoare;
  const vazuta = r.catalog?.versiune ?? 0;
  const rezultat = formular === null ? null : catalogDinFormular(formular);
  const deSalvat = formular !== null && schimbat(formular, r.catalog);
  const ocupat = lucru.faza === 'lucreaza';
  const pune = (f: Formular): void => {
    setFormular(f);
    if (lucru.faza !== 'lucreaza') setLucru({ faza: 'liber' });
  };

  return (
    <section className="ab" aria-labelledby="ab-titlu" data-ab="fila">
      <h2 id="ab-titlu">{t('admin.fila.abonamente')}</h2>
      <p className="admin-slab">{t('admin.ab.text')}</p>
      <StareStripe stare={r.stripe} eroare={r.eroare ?? null} versiune={vazuta} />
      <DiferenteStripe con={con} diferente={r.diferente} catalog={r.catalog} vazuta={vazuta} blocat={deSalvat || ocupat} limba={limba}
        dupa={() => { setRev((n) => n + 1); }}
        luat={(versiune) => { dupa.tine(t('admin.ab.salvat', { versiune })); setRev((n) => n + 1); }} />
      {lucru.faza === 'gata' ? <p className="admin-mesaj" role="status" data-ab="gata">{lucru.mesaj}</p> : null}
      {lucru.faza === 'eroare' ? <p className="admin-eroare" role="alert" data-ab="eroare">{t('admin.ab.eroare', { motiv: lucru.motiv })}</p> : null}
      {formular === null ? (
        <div className="admin-gol" data-ab="fara-catalog">
          <strong>{t('admin.ab.fara-catalog')}</strong>
          <button type="button" data-ab="porneste" disabled={ocupat} onClick={() => { pune(formularDin(CATALOG_PORNIRE, limba)); }}>{t('admin.ab.porneste')}</button>
        </div>
      ) : (
        <>
          {/* Cât se salvează și se recitește, formularul nu se poate scrie: citirea de după l-ar înlocui (recenzia 47959268906). */}
          <fieldset className="ab-formular" disabled={ocupat} data-ab="formular">
          <h3>{t('admin.ab.niveluri')}</h3>
          {formular.niveluri.map((n) => (
            <CardNivel key={n.cheie} n={n} abonati={r.abonati[n.nivel.id] ?? 0} greseli={rezultat !== null && !rezultat.ok ? rezultat.greseli.campuri[n.cheie] ?? [] : []}
              limba={limba} schimba={(x) => { pune({ ...formular, niveluri: formular.niveluri.map((y) => (y.cheie === n.cheie ? x : y)) }); }}
              scoate={() => { pune({ ...formular, niveluri: formular.niveluri.filter((y) => y.cheie !== n.cheie) }); }} />
          ))}
          <button type="button" data-ab="nivel-nou" onClick={() => { pune(cuNivelNou(formular)); }}>{t('admin.ab.nivel-nou')}</button>
          <h3>{t('admin.ab.reduceri')}</h3>
          {formular.reduceri.length === 0 ? <p className="admin-slab" data-ab="fara-reduceri">{t('admin.ab.fara-reduceri')}</p> : null}
          {formular.reduceri.map((x) => (
            <CardReducere key={x.cheie} r={x} niveluri={formular.niveluri.map((n) => n.nivel)} limba={limba}
              greseli={rezultat !== null && !rezultat.ok ? rezultat.greseli.campuri[x.cheie] ?? [] : []}
              schimba={(y) => { pune({ ...formular, reduceri: formular.reduceri.map((z) => (z.cheie === x.cheie ? y : z)) }); }}
              scoate={() => { pune({ ...formular, reduceri: formular.reduceri.filter((z) => z.cheie !== x.cheie) }); }} />
          ))}
          <button type="button" data-ab="reducere-noua" onClick={() => { pune(cuReducereNoua(formular)); }}>{t('admin.ab.reducere-noua')}</button>
          </fieldset>
          {rezultat !== null && !rezultat.ok && rezultat.greseli.probleme.length > 0 ? (
            <ul className="admin-eroare" data-ab="probleme">
              {rezultat.greseli.probleme.map((p) => <li key={p} data-problema={p}>{textProblema(p)}</li>)}
            </ul>
          ) : null}
          {lucru.faza === 'confirma' ? (
            <div className="ab-confirma" role="alertdialog" aria-labelledby="ab-confirma" data-ab="confirma">
              <strong id="ab-confirma">{t('admin.ab.confirma.titlu')}</strong>
              <ul>
                {lucru.confirmari.map((c) => (
                  <li key={c.nivel} data-confirmare={c.nivel}>
                    {t('admin.ab.confirma.rand', { nivel: c.nivel, n: c.abonati })}
                    {c.adaugate.length > 0 ? ` ${t('admin.ab.confirma.castiga', { lista: c.adaugate.map(textCap).join(', ') })}` : ''}
                    {c.scoase.length > 0 ? ` ${t('admin.ab.confirma.pierd', { lista: c.scoase.map(textCap).join(', ') })}` : ''}
                  </li>
                ))}
              </ul>
              <div className="admin-randuri">
                <button type="button" data-ab="confirma-da" onClick={() => { salveaza(lucru.catalog, vazuta, true); }}>{t('admin.ab.confirma.da')}</button>
                <button type="button" data-ab="confirma-nu" onClick={() => { setLucru({ faza: 'liber' }); }}>{t('admin.ab.confirma.nu')}</button>
              </div>
            </div>
          ) : null}
          <div className="admin-randuri ab-salveaza">
            <button type="button" className="principal" data-ab="salveaza" disabled={ocupat || !deSalvat || rezultat === null || !rezultat.ok}
              aria-busy={ocupat} onClick={() => { if (rezultat?.ok) salveaza(rezultat.catalog, vazuta, false); }}>
              {ocupat ? t('admin.ab.se-salveaza') : t('admin.ab.salveaza')}
            </button>
            <button type="button" data-ab="renunta" disabled={ocupat || !deSalvat}
              onClick={() => { setFormular(r.catalog === null ? null : formularDin(r.catalog, limba)); setLucru({ faza: 'liber' }); }}>{t('admin.ab.renunta')}</button>
          </div>
        </>
      )}
      <h3>{t('admin.ab.istoric')}</h3>
      {r.istoric.length === 0 ? <p className="admin-slab" data-ab="fara-istoric">{t('admin.ab.fara-istoric')}</p> : (
        <table className="ab-istoric" data-ab="istoric">
          <thead><tr><th>{t('admin.ab.istoric.versiune')}</th><th>{t('admin.ab.istoric.cand')}</th><th>{t('admin.ab.istoric.cine')}</th><th>{t('admin.ab.istoric.stripe')}</th></tr></thead>
          <tbody>
            {r.istoric.map((v) => (
              <tr key={v.versiune} data-versiune={v.versiune}>
                <td>{v.versiune}</td><td>{dataScurta(new Date(v.cand), limba)}</td><td><code>{v.cine}</code></td><td>{textStare(v.stripe)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

const textCap = (c: Capabilitate): string => t(`admin.ab.cap.${c}`);
const textStare = (s: StareSincronizare): string => t(`admin.ab.stripe.${s}`);
const textProblema = (p: ProblemaCatalog): string => t(`admin.ab.problema.${p}`);

function StareStripe({ stare, eroare, versiune }: { readonly stare: StareSincronizare; readonly eroare: string | null; readonly versiune: number }): ReactElement {
  return (
    <p className={`ab-stare ab-stare-${stare}`} data-ab="stare" data-stare={stare}>
      <strong>{textStare(stare)}</strong>
      {versiune > 0 ? ` · ${t('admin.ab.versiunea', { versiune })}` : ''}
      {eroare !== null ? <span className="admin-slab" data-ab="stare-eroare">{` ${t('admin.ab.ultima-eroare', { eroare })}`}</span> : null}
    </p>
  );
}

function Camp({ eticheta, valoare, schimba, atribut, gresit = false, latime }: {
  readonly eticheta: string; readonly valoare: string; readonly schimba: (v: string) => void; readonly atribut: string; readonly gresit?: boolean; readonly latime?: number;
}): ReactElement {
  return (
    <label className="ab-camp">
      <span>{eticheta}</span>
      <input value={valoare} data-camp={atribut} aria-invalid={gresit} size={latime} onChange={(e) => { schimba(e.target.value); }} />
    </label>
  );
}

function CardNivel({ n, abonati, greseli, limba, schimba, scoate }: {
  readonly n: NivelFormular; readonly abonati: number; readonly greseli: readonly string[]; readonly limba: 'ro' | 'en';
  readonly schimba: (n: NivelFormular) => void; readonly scoate: () => void;
}): ReactElement {
  const v = n.nivel;
  const nivel = (x: Partial<Nivel>): void => { schimba({ ...n, nivel: { ...v, ...x } }); };
  const titlu = (limba === 'ro' ? v.nume.ro : v.nume.en) || v.id;
  return (
    <fieldset className="ab-card" data-nivel={v.id}>
      <legend>{titlu} {abonati > 0 ? <span className="admin-slab" data-ab="abonati">{t('admin.ab.abonati', { n: abonati })}</span> : null}</legend>
      <div className="ab-rand">
        {n.existent ? <span className="admin-slab">{t('admin.ab.id')}: <code>{v.id}</code></span>
          : <Camp eticheta={t('admin.ab.id')} valoare={v.id} atribut="id" latime={14} schimba={(x) => { nivel({ id: x.trim().toLowerCase() }); }} />}
        <label className="ab-bifa"><input type="checkbox" data-camp="vizibil" checked={v.vizibil} onChange={(e) => { nivel({ vizibil: e.target.checked }); }} />{t('admin.ab.vizibil')}</label>
        <Camp eticheta={t('admin.ab.ordine')} valoare={n.ordine} atribut="ordine" latime={3} gresit={greseli.includes('ordine')}
          schimba={(x) => { schimba({ ...n, ordine: x }); }} />
      </div>
      <div className="ab-rand">
        <Camp eticheta={t('admin.ab.nume-ro')} valoare={v.nume.ro} atribut="nume-ro" schimba={(x) => { nivel({ nume: { ...v.nume, ro: x } }); }} />
        <Camp eticheta={t('admin.ab.nume-en')} valoare={v.nume.en} atribut="nume-en" schimba={(x) => { nivel({ nume: { ...v.nume, en: x } }); }} />
      </div>
      <div className="ab-rand">
        <Camp eticheta={t('admin.ab.descriere-ro')} valoare={v.descriere.ro} atribut="descriere-ro" latime={40} schimba={(x) => { nivel({ descriere: { ...v.descriere, ro: x } }); }} />
        <Camp eticheta={t('admin.ab.descriere-en')} valoare={v.descriere.en} atribut="descriere-en" latime={40} schimba={(x) => { nivel({ descriere: { ...v.descriere, en: x } }); }} />
      </div>
      <div className="ab-rand">
        <Camp eticheta={t('admin.ab.pret-luna')} valoare={n.luna} atribut="luna" latime={8} gresit={greseli.includes('luna')} schimba={(x) => { schimba({ ...n, luna: x }); }} />
        <Camp eticheta={t('admin.ab.pret-an')} valoare={n.an} atribut="an" latime={8} gresit={greseli.includes('an')} schimba={(x) => { schimba({ ...n, an: x }); }} />
      </div>
      <div className="ab-caps" role="group" aria-label={t('admin.ab.capabilitati')}>
        {CAPABILITATI.map((c) => (
          <label key={c} className="ab-bifa"><input type="checkbox" data-cap={c} checked={v.capabilitati.includes(c)}
            onChange={(e) => { nivel(cuCapabilitate(v, c, e.target.checked)); }} />{textCap(c)}</label>
        ))}
      </div>
      <button type="button" data-ab="scoate-nivel" disabled={abonati > 0} title={abonati > 0 ? t('admin.ab.scoate-cu-abonati') : undefined} onClick={scoate}>
        {t('admin.ab.scoate')}
      </button>
      {abonati > 0 ? <span className="admin-slab"> {t('admin.ab.scoate-cu-abonati')}</span> : null}
    </fieldset>
  );
}

function CardReducere({ r, niveluri, greseli, limba, schimba, scoate }: {
  readonly r: ReducereFormular; readonly niveluri: readonly Nivel[]; readonly greseli: readonly string[]; readonly limba: 'ro' | 'en';
  readonly schimba: (r: ReducereFormular) => void; readonly scoate: () => void;
}): ReactElement {
  const x = r.reducere;
  const red = (o: Partial<ReducereFormular['reducere']>): void => { schimba({ ...r, reducere: { ...x, ...o } }); };
  return (
    <fieldset className="ab-card" data-reducere={x.id}>
      <legend>{x.cod || x.id}</legend>
      <div className="ab-rand">
        <Camp eticheta={t('admin.ab.cod')} valoare={x.cod} atribut="cod" latime={14} schimba={(v) => { red({ cod: v.toUpperCase() }); }} />
        <label className="ab-camp"><span>{t('admin.ab.fel')}</span>
          <select data-camp="fel" value={x.fel} onChange={(e) => { red({ fel: e.target.value === 'suma' ? 'suma' : 'procent' }); }}>
            <option value="procent">{t('admin.ab.fel.procent')}</option><option value="suma">{t('admin.ab.fel.suma')}</option>
          </select>
        </label>
        <Camp eticheta={x.fel === 'procent' ? t('admin.ab.valoare-procent') : t('admin.ab.valoare-suma')} valoare={r.valoare} atribut="valoare" latime={6}
          gresit={greseli.includes('valoare')} schimba={(v) => { schimba({ ...r, valoare: v }); }} />
        <label className="ab-bifa"><input type="checkbox" data-camp="activa" checked={x.activa} onChange={(e) => { red({ activa: e.target.checked }); }} />{t('admin.ab.activa')}</label>
      </div>
      <div className="ab-rand">
        <label className="ab-camp"><span>{t('admin.ab.durata')}</span>
          <select data-camp="durata" value={x.durata.fel} onChange={(e) => {
            const fel = e.target.value as DurataReducere['fel'];
            const luni = x.durata.fel === 'luni' ? x.durata.luni : 3;
            schimba({ ...r, reducere: { ...x, durata: durataNoua(fel, luni) }, luni: fel === 'luni' ? (r.luni === '' ? String(luni) : r.luni) : '' });
          }}>
            {DURATE.map((d) => <option key={d} value={d}>{t(`admin.ab.durata.${d}`)}</option>)}
          </select>
        </label>
        {x.durata.fel === 'luni' ? (
          <Camp eticheta={t('admin.ab.luni')} valoare={r.luni} atribut="luni" latime={3} gresit={greseli.includes('luni')}
            schimba={(v) => { schimba({ ...r, luni: v }); }} />
        ) : null}
        <label className="ab-camp"><span>{t('admin.ab.pana')}</span>
          <input type="date" data-camp="pana" value={r.pana} aria-invalid={greseli.includes('pana')} onChange={(e) => { schimba({ ...r, pana: e.target.value }); }} />
        </label>
        <Camp eticheta={t('admin.ab.max-folosiri')} valoare={r.maxFolosiri} atribut="max-folosiri" latime={6} gresit={greseli.includes('maxFolosiri')}
          schimba={(v) => { schimba({ ...r, maxFolosiri: v }); }} />
      </div>
      <div className="ab-caps" role="group" aria-label={t('admin.ab.pe-niveluri')}>
        <span className="admin-slab">{x.niveluri.length === 0 ? t('admin.ab.pe-toate') : t('admin.ab.pe-niveluri')}</span>
        {niveluri.map((n) => (
          <label key={n.id} className="ab-bifa"><input type="checkbox" data-pe={n.id} checked={x.niveluri.includes(n.id)}
            onChange={(e) => { red({ niveluri: e.target.checked ? [...x.niveluri, n.id] : x.niveluri.filter((y) => y !== n.id) }); }} />
            {(limba === 'ro' ? n.nume.ro : n.nume.en) || n.id}</label>
        ))}
      </div>
      <button type="button" data-ab="scoate-reducere" onClick={scoate}>{t('admin.ab.scoate')}</button>
    </fieldset>
  );
}
