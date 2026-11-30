/**
 * Piesele trimise din Easy 3Draw la imprimantă (ADR 0342, răspunsul 3B, felia 3.Cu-2), în dialogul „Din desen…” al ferestrei
 * Imprimanta, deschis pe ele:
 * - **Treptele**, în workerul modelului (cererea `vectori`, cu straturile calității alese: `strat` și `strat1`), câte una pe
 *   piesă, din nou doar la altă calitate. Consola, lărgirea și așezarea pe pat se fac aici (`pieseDinPlase`, în bucata
 *   feliatorului, care are deja offsetul lui Cavalier).
 * - **Lista**: fiecare piesă cu bucățile ei și verdictul (în trepte, deci feliată aici; cu o consolă, la ce înălțime; fără
 *   nimic de imprimat); una refuzată are „Descarcă STL”, pentru OrcaSlicer.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { t } from '../i18n/t.ts';
import { arieCuSemn } from '../geom/contur.ts';
import { pieseDinPlase, type PieseAlese, type PlasaRefuzata, type SetariFeliere } from '../cam/feliere/index.ts';
import { modelInBazin } from '../jobs/bazinModel.ts';
import type { Treapta3D } from '../model3d/sectiuni.ts';
import { scrieStlBinar } from '../model3d/stl.ts';
import type { PiesaTrimisa } from '../extensii/imprimanta.ts';

/** Ce trimite extensia: piesele și numele ei. */
export type DinEasy3Draw = { readonly piese: readonly PiesaTrimisa[]; readonly de: string };

/** Treptele unei piese, sau motivul pentru care nu s-a putut tăia (o plasă deschisă, o normalizare refuzată). */
type Taiata = readonly Treapta3D[] | { readonly eroare: string };

/**
 * Piesele așezate pe pat și cele refuzate, pentru setările `s`: null cât se taie straturile (la prima deschidere și la altă
 * calitate). Brim-ul și spațiul dintre piese schimbă doar așezarea, fără o tăiere nouă.
 */
export function useAleseEasy3Draw(e: DinEasy3Draw, s: SetariFeliere, pat: readonly [number, number]):
  { readonly alese: PieseAlese; readonly refuzate: readonly PlasaRefuzata[] } | null {
  const cheie = `${s.strat}|${s.strat1}`;
  const [taiate, setTaiate] = useState<{ readonly cheie: string; readonly t: readonly Taiata[] } | null>(null);
  useEffect(() => {
    let viu = true;
    void Promise.all(e.piese.map(async (p): Promise<Taiata> => {
      const r = await modelInBazin({ tip: 'vectori', plasa: p.plasa, asezare: {}, fel: 'trepte', strat: s.strat, strat1: s.strat1 });
      if (r.tip !== 'vectori') return { eroare: 'worker' };
      if (!r.ok) return { eroare: r.motiv };
      return r.grupuri.map((g) => ({ z0: g.z0, z1: g.z1, contururi: g.contururi, arie: g.contururi.reduce((a, c) => a + arieCuSemn(c), 0) }));
    })).then((t) => { if (viu) setTaiate({ cheie, t }); }, () => { if (viu) setTaiate({ cheie, t: e.piese.map(() => ({ eroare: 'worker' })) }); });
    return () => { viu = false; };
  }, [e, cheie]);
  const gata = taiate !== null && taiate.cheie === cheie ? taiate.t : null;
  return useMemo(() => {
    if (gata === null) return null;
    const bune = gata.flatMap((x, i) => ('eroare' in x ? [] : [{ i, x }]));
    const r = pieseDinPlase(bune.map(({ i, x }) => ({ nume: e.piese[i]!.nume, bucati: e.piese[i]!.bucati, trepte: x })), s, pat);
    // Indicii refuzaților sunt ai listei bune; înapoi la ai listei trimise, cu piesele care nu s-au putut tăia.
    const refuzate: PlasaRefuzata[] = r.refuzate.map((x) => ({ ...x, i: bune[x.i]!.i }));
    gata.forEach((x, i) => {
      if ('eroare' in x) refuzate.push({ nume: e.piese[i]!.nume, bucati: e.piese[i]!.bucati, i, motiv: 'eroare', detaliu: x.eroare });
    });
    return { alese: r.alese, refuzate: refuzate.sort((a, b) => a.i - b.i) };
  }, [gata, e, s, pat]);
}

/** STL-ul unei piese, descărcat din pagina lui cvs2 (pentru OrcaSlicer). */
function descarcaStl(p: PiesaTrimisa): void {
  const nume = (p.nume.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'piesa') + '.stl';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([scrieStlBinar(p.plasa, `cvs2 ${nume}`)], { type: 'model/stl' }));
  a.download = nume;
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); }, 30_000);
}

const zText = (z: number): string => z.toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'ro-RO', { maximumFractionDigits: 2 });

/** Lista pieselor trimise, cu verdictul fiecăreia (în locul alegerii „Ce se imprimă” a desenului). */
export function ListaEasy3Draw({ e, rez }: {
  readonly e: DinEasy3Draw; readonly rez: { readonly refuzate: readonly PlasaRefuzata[] } | null;
}): ReactNode {
  return (
    <fieldset className="imprimanta-felie-ce imprimanta-e3d" data-testid="imprimanta-e3d">
      <legend>{t('imprimanta.e3d.piese', { de: e.de })}</legend>
      <ul className="imprimanta-e3d-lista">
        {e.piese.map((p, i) => {
          const r = rez?.refuzate.find((x) => x.i === i);
          const verdict = rez === null ? 'taie' : r === undefined ? 'bun' : r.motiv;
          return (
            <li key={i} data-e3d={verdict}>
              <span className="imprimanta-e3d-nume" translate="no">{p.nume}</span>
              <span className="imprimanta-slab">{t('imprimanta.e3d.bucati', { n: p.bucati })}</span>
              <span className="imprimanta-e3d-verdict">
                {rez === null ? t('imprimanta.e3d.taie')
                  : r === undefined ? t('imprimanta.e3d.trepte')
                    : r.motiv === 'consola' ? t('imprimanta.e3d.consola', { z: zText(r.z) })
                      : r.motiv === 'gol' ? t('imprimanta.e3d.gol')
                        : t('imprimanta.e3d.eroare', { motiv: r.detaliu })}
              </span>
              {r !== undefined && (
                <button type="button" data-imprimanta="e3d-stl" onClick={() => { descarcaStl(p); }}>{t('imprimanta.e3d.stl')}</button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="imprimanta-ajutor">{t('imprimanta.e3d.ajutor')}</p>
    </fieldset>
  );
}
