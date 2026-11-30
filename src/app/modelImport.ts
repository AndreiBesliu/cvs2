/**
 * Modelul 3D ca import (ADR 0350 §1, §8, felia 20.1↑c): ce a citit fereastra „Model 3D” (amprenta rețelei, păstrată în baza
 * modelelor înaintea importului, numele, triunghiurile, cutia rețelei în unitățile fișierului, așezarea și celula câmpului).
 * Piesa (forma `model` a documentului) se face din el (felia 20.1↑c-7): un singur element, fără operații (modelele nu se taie
 * încă), prin aceeași acțiune ca orice import (`document.importa`), într-un pas de anulare.
 */
import type { Asezare3D } from '../model3d/asezare.ts';
import type { ImportPregatit } from '../io/piesa.ts';
import { numeDinFisier } from '../io/piesa.ts';
import type { AsezareModel } from '../model/document.ts';
import { PLAFON } from '../model/document.ts';
import { incarca } from '../model/incarcare.ts';

export type ModelDeImportat = {
  readonly retea: string;
  readonly nume: string;
  readonly triunghiuri: number;
  readonly cutie: { readonly min: readonly [number, number, number]; readonly max: readonly [number, number, number] };
  readonly asezare: Asezare3D;
  readonly celula: number;
  /** Mărimea rețelei așezate, în mm (cutia ei, cu colțul de jos în 0). */
  readonly marime: readonly [number, number, number];
};

const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } as const;
const t3 = (v: readonly [number, number, number]): [number, number, number] => [v[0], v[1], v[2]];

/** Așezarea documentului din cea a ferestrei: doar câmpurile scrise (o valoare implicită nu se scrie). */
export function asezareDocument(a: Asezare3D): AsezareModel {
  return {
    ...(a.unitate === undefined || a.unitate === 'mm' ? {} : { unitate: a.unitate }),
    ...(a.fata === undefined || a.fata === 'sus' ? {} : { fata: a.fata }),
    ...(a.tura ? { tura: a.tura } : {}),
    ...(a.unghiuri && a.unghiuri.some((x) => x !== 0) ? { unghiuri: t3(a.unghiuri) } : {}),
    ...(a.oglX ? { oglX: true } : {}),
    ...(a.oglY ? { oglY: true } : {}),
    ...(a.scara && a.scara.some((x) => x !== 1) ? { scara: t3(a.scara) } : {}),
  };
}

/** Importul pregătit al modelului: piesa cu un element de forma `model`, colțul de jos al rețelei așezate în originea paginii. */
export function pregatitModel(m: ModelDeImportat): ImportPregatit {
  const nume = numeDinFisier(m.nume);
  const latime = m.marime[0], inaltime = m.marime[1];
  return {
    nume, cai: [], laturi: [], pagina: { latime, inaltime },
    piesa: (id) => ({
      piesa: {
        id, nume, operatii: [],
        radacina: {
          tip: 'grup', id: 'g', matrice: { ...I },
          copii: [{
            tip: 'element', id: 'm1', nume, matrice: { ...I },
            forma: {
              tip: 'model', retea: m.retea, fisier: m.nume.slice(0, PLAFON.numeLungime), triunghiuri: m.triunghiuri,
              cutie: { min: t3(m.cutie.min), max: t3(m.cutie.max) }, asezare: asezareDocument(m.asezare), celula: m.celula,
              marime: t3(m.marime),
            },
          }],
        },
      },
      x: 0, y: 0, latime, inaltime,
    }),
    treceDeUsa: (doc) => incarca(doc).ok,
  };
}
