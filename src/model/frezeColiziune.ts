/**
 * Frezele pe care le judecă coliziunea cu mandrina și cu motorul (ADR 0392 §1, §3, felia 21.A↑c-1), din document: doar cele cu
 * lungimea liberă, după numărul T, de pe orice freză a unei operații (`frezeleOperatiei`). Un T are o singură freză (regula T),
 * dar copiile ei din proiect pot avea valori diferite (scrise de mână, luate din bibliotecă în momente diferite): atunci se
 * judecă pesimist, lungimea liberă cea mai mică, tăișul cel mai mic și coada cea mai groasă. Forma e a lui `AnsambluSim`
 * (`src/sim/coliziune.ts`), fără import: modelul nu știe de simulare.
 */
import type { Document, Scula } from './document.ts';
import { frezeleOperatiei } from './formaFrezei.ts';

export type FrezaColiziune = { readonly lungime: number; readonly tais?: number; readonly coada?: number };

const minim = (a: number | undefined, b: number | undefined): number | undefined => (a === undefined ? b : b === undefined ? a : Math.min(a, b));
const maxim = (a: number | undefined, b: number | undefined): number | undefined => (a === undefined ? b : b === undefined ? a : Math.max(a, b));

/** Frezele cu lungimea liberă ale documentului, după T (pesimist pe același T). */
export function frezeColiziune(doc: Document): Map<number, FrezaColiziune> {
  const rez = new Map<number, FrezaColiziune>();
  for (const p of doc.piese) {
    for (const o of p.operatii) {
      for (const { scula: s } of frezeleOperatiei(o)) {
        if (s.lungimeLibera === undefined) continue;
        const v = rez.get(s.numar);
        const lungime = v ? Math.min(v.lungime, s.lungimeLibera) : s.lungimeLibera;
        const tais = minim(v?.tais, s.tais), coada = maxim(v?.coada, s.coada);
        rez.set(s.numar, { lungime, ...(tais !== undefined ? { tais } : {}), ...(coada !== undefined ? { coada } : {}) });
      }
    }
  }
  return rez;
}

/**
 * Operațiile pe relief și pe model (finisarea și degroșarea), după cheia `piesă/operație` din program (ADR 0392 §3): o
 * atingere pe ele oprește exportul fără „Exportă oricum” (acolo lemnul e chiar cel din document).
 */
export function operatii3D(doc: Document): Set<string> {
  const rez = new Set<string>();
  for (const p of doc.piese) for (const o of p.operatii) if (o.tip === 'finisare' || o.tip === 'degrosare') rez.add(`${p.id}/${o.id}`);
  return rez;
}

/**
 * Operațiile pe relief și pe model al căror tăiș se judecă exact (ADR 0392 §5): toate frezele lor au lungimea liberă și tăișul.
 * Pe ele, refuzul pesimist al tăișului (`refuzTais`) nu se dă; coada se judecă la export, pe lemnul de atunci. Pe orice drum
 * fără judecată (fără mașină în cererea exportului, fără freze cu lungimea liberă, un program pe care simularea nu-l primește),
 * tăișul se judecă din nou ca azi (felia 21.A↑c-3): nimic nu trece nejudecat.
 */
export function operatiiTaisExact(doc: Document): Set<string> {
  const rez = new Set<string>();
  for (const p of doc.piese) {
    for (const o of p.operatii) {
      if (o.tip !== 'finisare' && o.tip !== 'degrosare') continue;
      if (frezeleOperatiei(o).every(({ scula: s }) => s.lungimeLibera !== undefined && s.tais !== undefined)) rez.add(`${p.id}/${o.id}`);
    }
  }
  return rez;
}

/** Frezele documentului după T (prima copie a fiecărui număr, ca în lucrare), pentru refuzul tăișului. */
export function frezeDocument(doc: Document): Map<number, Scula> {
  const rez = new Map<number, Scula>();
  for (const p of doc.piese) for (const o of p.operatii) for (const { scula: s } of frezeleOperatiei(o)) if (!rez.has(s.numar)) rez.set(s.numar, s);
  return rez;
}
