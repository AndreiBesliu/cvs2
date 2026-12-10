/**
 * Distanțele vii (ADR 0331 §2, feliile 10.4↑s și s-2): cât se trage selecția, cât se trage de un mâner sau cât se desenează o
 * formă nouă, liniile punctate de la cutia ei (`cutie`, cea de acum) până la marginea foii (stânga, jos) și până la vecinul
 * cel mai apropiat pe X și pe Y, cu cifra lor. Doar desen: nimic nu intră în document.
 * Calculul e pur (`distanteVii`); comutatorul și pragul stau în Setări › Cotele › Măsurarea › „Cât desenezi”. Vine la
 * cerere, cu bucata lui, cât e ceva ales.
 */
import { useMemo, type ReactElement } from 'react';
import type { Vedere } from '../canvas/protocol.ts';
import type { Document } from '../model/document.ts';
import { scrieCifra } from '../model/desenCota.ts';
import { distanteVii, type Cutie } from '../model/distanteVii.ts';
import { cutiiAlese } from './editareCalcul.ts';
import { formatCote, useSetariCote } from './setariCote.ts';
import './distanteVii.css';

export function DistanteVii({ doc, indexFoaie, selectie, cutie, vedere, marime, virgula }: {
  readonly doc: Document;
  readonly indexFoaie: number;
  /** Instanțele care se schimbă (nu sunt vecini); goale la desenul unei forme noi. */
  readonly selectie: readonly string[];
  /** Cutia de acum a formei care se schimbă, în mm; null: nimic de arătat (și bucata rămâne adusă). */
  readonly cutie: Cutie | null;
  readonly vedere: Vedere;
  readonly marime: { readonly latime: number; readonly inaltime: number };
  readonly virgula: boolean;
}): ReactElement | null {
  const setari = useSetariCote();
  // Cutiile celorlalte instanțe ale foii: doar când se schimbă documentul sau selecția, nu la fiecare pas al mutării.
  const alte = useMemo(() => {
    const alese = new Set(selectie);
    const restul = new Set((doc.foi[indexFoaie]?.instante ?? []).map((i) => i.id).filter((id) => !alese.has(id)));
    return cutiiAlese(doc, restul, indexFoaie).map((x) => x.cutie);
  }, [doc, indexFoaie, selectie]);
  if (!setari.masurare.vii || !cutie) return null;
  const linii = distanteVii(cutie, alte, setari.masurare.pragVii / vedere.scara);
  if (linii.length === 0) return null;
  const format = formatCote(setari, virgula);
  const sx = (x: number): number => vedere.tx + x * vedere.scara;
  const sy = (y: number): number => vedere.ty - y * vedere.scara;
  return (
    <svg className="rigle-desen distante-vii" width={marime.latime} height={marime.inaltime} aria-hidden="true" data-testid="distante-vii">
      {linii.map((l) => {
        const ax = sx(l.a.x), ay = sy(l.a.y), bx = sx(l.b.x), by = sy(l.b.y);
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const cifra = scrieCifra(l.valoare, format);
        const orizontala = l.axa === 'x';
        return (
          <g key={`${l.fel}-${l.axa}`} className="distanta-vie" data-fel={l.fel} data-axa={l.axa} data-valoare={l.valoare}>
            <line x1={ax} y1={ay} x2={bx} y2={by} />
            {orizontala
              ? <><line x1={ax} y1={ay - 4} x2={ax} y2={ay + 4} /><line x1={bx} y1={by - 4} x2={bx} y2={by + 4} /></>
              : <><line x1={ax - 4} y1={ay} x2={ax + 4} y2={ay} /><line x1={bx - 4} y1={by} x2={bx + 4} y2={by} /></>}
            <text x={orizontala ? mx : mx + 6} y={orizontala ? my - 6 : my} textAnchor={orizontala ? 'middle' : 'start'}
              dominantBaseline={orizontala ? 'auto' : 'middle'}>{cifra}</text>
          </g>
        );
      })}
    </svg>
  );
}
