/**
 * Densitatea scrisă de mână pentru greutatea unui relief (ADR 0325 §7, răspunsul 5a, felia 19.1↑j), ținută în browser pentru
 * toate proiectele, după materialul foii (cuvintele etichetei, fără majuscule și diacritice; fără etichetă, cheia goală): o
 * densitate scrisă o dată pentru „Wenge 20” revine la orice foaie cu același material. O valoare scrisă trece înaintea listei
 * (`densitateDinMaterial`), deci un lemn anume se poate potrivi și când numele e în listă.
 */
import { useSyncExternalStore } from 'react';
import { densitateBuna } from '../model/densitati.ts';
import { cuvinteMaterial } from '../model/freza.ts';

const CHEIE = 'cncvs2.relief-densitati';
/** Câte materiale se țin: cele mai vechi pleacă primele. */
const TINUTE = 64;

/** Cheia materialului: cuvintele etichetei, fără dubluri, în ordine (ca seturile frezelor); fără etichetă, șirul gol. */
export function cheieDensitate(eticheta: string | null): string {
  return eticheta === null ? '' : [...new Set(cuvinteMaterial(eticheta))].sort().join(' ');
}

function citeste(): ReadonlyMap<string, number> {
  try {
    const t = localStorage.getItem(CHEIE);
    if (t === null) return new Map();
    const o = JSON.parse(t) as { v?: unknown; valori?: unknown };
    if (o.v !== 1 || !Array.isArray(o.valori)) return new Map();
    const m = new Map<string, number>();
    for (const x of o.valori) {
      if (Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'number' && densitateBuna(x[1])) m.set(x[0], x[1]);
    }
    return m;
  } catch {
    return new Map();
  }
}

let acum = citeste();
const ascultatori = new Set<() => void>();

/** Scrie (sau șterge, cu null) densitatea materialului; una rea nu se primește (câmpul o spune). */
export function scrieDensitate(cheie: string, kgM3: number | null): void {
  if (kgM3 !== null && !densitateBuna(kgM3)) return;
  const m = new Map(acum);
  m.delete(cheie);
  if (kgM3 !== null) m.set(cheie, kgM3);
  while (m.size > TINUTE) m.delete(m.keys().next().value!);
  acum = m;
  try {
    localStorage.setItem(CHEIE, JSON.stringify({ v: 1, valori: [...m] }));
  } catch {
    // Fără stocare (fereastră privată): densitatea ține doar cât e deschisă fila.
  }
  for (const f of ascultatori) f();
}

function asculta(f: () => void): () => void {
  ascultatori.add(f);
  return () => { ascultatori.delete(f); };
}

/** Densitatea scrisă pentru material (null: nescrisă), cu redesenarea la fiecare schimbare. */
export function useDensitateScrisa(cheie: string): number | null {
  const m = useSyncExternalStore(asculta, () => acum, () => acum);
  return m.get(cheie) ?? null;
}
