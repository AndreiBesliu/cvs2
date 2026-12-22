/**
 * Invarianta 14 (i) pe programele aplicației (ADR 0037 §13, „Echivalența”), împărțită pe părți (felia 28.2↑-29: proba
 * întreagă ținea 3 minute într-un singur test, iar o felie a rapidului a trecut de 15). Judecata, neschimbată, e cea din
 * proba de dinainte; aici stau corpusul (ca descrieri, ieftine), programele unei părți, împărțirea și paza ei.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programulAplicatiei } from './ajutor-lipire.ts';
import { ctxDoc, SCHEMA } from './ajutor-degajari.ts';
import { cazurilePartii, cereImpartirea, cereMinimele } from './ajutor-parti.ts';
import { poarta, parteaDeTaiere, type ContextPoarta } from '../oracles/poarta.ts';
import { citeste } from '../oracles/gcode.ts';
import { citesteEticheta, verificaEticheta } from '../oracles/regiune.ts';
import { lanturiPeLinie, TOL_14, verificaPeLinie } from '../oracles/pe-linie.ts';
import { corpusDegajari, CAZURI_DEG } from '../oracles/degajari.cazuri.ts';
import { corpusIntrariRampa } from '../oracles/intrari-rampa.cazuri.ts';
import { corpusIntrari } from '../oracles/intrari.cazuri.ts';
import { corpusRampa } from '../oracles/rampa.cazuri.ts';
import { corpus } from '../oracles/regiune.cazuri.ts';
import { corpusUrechi } from '../oracles/urechi.cazuri.ts';
import { docPlaca1 } from '../oracles/sens.cazuri.ts';
import { CAZURI_POARTA_CALE } from '../oracles/poarta-cale.cazuri.ts';
import type { DocV8O } from '../oracles/document.ts';

const ORIGINI = ['stanga-jos', 'dreapta-jos', 'dreapta-sus', 'stanga-sus'] as const;
// Corpusurile poartă tipul oracolului, care are și centrul (ADR 0291 §6); aici nu-l aleg, dar îl primesc.
type Origine = (typeof ORIGINI)[number] | 'centru';
type Caz = { readonly familie: string; readonly nume: string; readonly doc: unknown; readonly origine: Origine; readonly z0: 'sus' | 'jos' };
type Prog = { readonly familie: string; readonly nume: string; readonly text: string; readonly ctx: ContextPoarta };

/** Cazurile tuturor corpusurilor, în ordinea probei de dinainte (fără programe: ieftin). */
export function cazurile(): Caz[] {
  const rez: Caz[] = [];
  const pune = (familie: string, nume: string, doc: unknown, origine: Origine, z0: 'sus' | 'jos'): void => { rez.push({ familie, nume, doc, origine, z0 }); };
  for (const [k, c] of corpusDegajari(0x2600, 110).entries()) pune('degajări', `#${k}`, c.doc, c.origine, c.z0);
  for (const c of CAZURI_DEG) for (const [k, o] of ORIGINI.entries()) pune('cazuri §8', c.nume, c.doc, o, k % 2 ? 'jos' : 'sus');
  for (const [k, c] of corpusIntrariRampa().entries()) pune('intrări cu rampă', `#${k}`, c.doc, c.origine, c.z0);
  for (const [k, c] of corpusIntrari().entries()) pune('intrări', `#${k}`, c.doc, c.origine, c.z0);
  for (const [k, c] of corpusRampa().entries()) pune('rampa', `#${k}`, c.doc, c.origine, c.z0);
  for (const c of corpus()) pune('regiunea', c.nume, c.doc, c.origine, c.z0);
  for (const [k, c] of corpusUrechi().entries()) pune('urechi', `#${k}`, c.doc, c.origine, c.z0);
  for (const c of CAZURI_POARTA_CALE) pune('căi', c.nume, c.doc, c.montaj.origine, c.montaj.z0);
  for (const o of ORIGINI) for (const z0 of ['sus', 'jos'] as const) pune('placa 1', `${o} ${z0}`, docPlaca1(), o, z0);
  return rez;
}

/** Programele aplicației pe cazurile unei părți (o singură dată pe fișier). */
async function programelePartii(parte: number): Promise<{ readonly programe: Prog[]; readonly refuzuri: number }> {
  const programe: Prog[] = [];
  let refuzuri = 0;
  for (const c of cazurilePartii(cazurile(), parte, PARTI_PE_LINIE)) {
    const r = await programulAplicatiei(c.doc as never, { origine: c.origine, z0: c.z0 });
    if (!r.ok) { refuzuri++; continue; }
    programe.push({ familie: c.familie, nume: c.nume, text: r.text, ctx: ctxDoc(c.doc as DocV8O, { origine: c.origine, z0: c.z0 }) });
  }
  return { programe, refuzuri };
}

const arePeLinie = (text: string): boolean => /, pe-linie, /.test(text);

/** Lanțurile și etichetele, ca în poartă (etichetele valide, singure pe linie, ale unei tăieturi din document). */
function judecata(p: Prog): { readonly lanturi: ReturnType<typeof lanturiPeLinie>; readonly etichete: Parameters<typeof verificaPeLinie>[2] } {
  const reg = p.ctx.regiune!;
  const { evenimente, comentarii } = citeste(p.text);
  const etichete = comentarii.flatMap((c) => {
    const e = citesteEticheta(c.text);
    if (e === null) return [];
    return [{ linia: c.linia, eticheta: e !== 'stricata' && c.singur && verificaEticheta(reg, e) === null ? e : null }];
  });
  return { lanturi: lanturiPeLinie(evenimente, etichete, (m) => parteaDeTaiere(m, p.ctx)), etichete };
}

/**
 * O margine de sus a abaterii (în ambele sensuri): cea mai mică dintre TOL_14, TOL_14 / 2, …, TOL_14 / 16 la care 14 (i)
 * încă trece (scara se oprește la primul refuz; toleranțele mici cer rafinări fine, deci costă).
 */
function abaterea(p: Prog): number {
  const { lanturi, etichete } = judecata(p);
  const trece = (T: number): boolean => verificaPeLinie(lanturi.lanturi, lanturi.fara, etichete, p.ctx.regiune!, T).length === 0;
  let sus = TOL_14;
  for (const k of [2, 4, 8, 16]) {
    if (!trece(TOL_14 / k)) break;
    sus = TOL_14 / k;
  }
  return sus;
}

const DOAR_V9 = SCHEMA >= 9 ? false : `aplicația e pe schema ${SCHEMA}; căile cer v9 (ADR 0034)`;

/** În câte părți se împarte proba: tot atâtea fișiere. */
export const PARTI_PE_LINIE = 4;

/** Pragurile probei întregi, de dinaintea împărțirii. */
export const PRAGURI_PE_LINIE = { programe: 1001, cuPeLinie: 20, lanturi: 25, cai: 2 } as const;

/** Minimele fiecărei părți: partea ei din pragul întreg, pe măsura a ce a numărat pe 21.12.2026 (rotunjită în sus). Pe toate
 * cazurile, atunci: 1 259 de programe (293, 336, 297, 333), 46 cu etichete pe linie (10, 13, 12, 11), 137 de lanțuri (34, 50,
 * 20, 33); cele două căi pe linie cad amândouă în partea 3. */
export const MINIME_PE_LINIE: readonly Readonly<Record<keyof typeof PRAGURI_PE_LINIE, number>>[] = [
  { programe: 251, cuPeLinie: 5, lanturi: 7, cai: 0 },
  { programe: 251, cuPeLinie: 5, lanturi: 7, cai: 0 },
  { programe: 251, cuPeLinie: 5, lanturi: 7, cai: 2 },
  { programe: 251, cuPeLinie: 5, lanturi: 7, cai: 0 },
];

/** Înregistrează proba unei părți (apelată din fișierul ei). */
export function probaPeLinie(parte: number): void {
  if (parte === 1) {
    test('echivalența 14 (i), împărțirea: exact câte un fișier pe parte, cazurile acoperite toate, fiecare o dată, iar minimele pe părți nu coboară sub pragurile probei întregi', () => {
      cereImpartirea(import.meta.dirname, /^pe-linie\.echivalenta\..*\.test\.ts$/, (n) => `pe-linie.echivalenta.${n}.oracol.test.ts`, PARTI_PE_LINIE,
        cazurile().map((c, k) => `${k}: ${c.familie} ${c.nume} ${c.origine} ${c.z0}`));
      cereMinimele(PRAGURI_PE_LINIE, MINIME_PE_LINIE, PARTI_PE_LINIE);
    });
  }
  const minime = MINIME_PE_LINIE[parte - 1]!;
  let partea: ReturnType<typeof programelePartii> | null = null;
  const programe = (): ReturnType<typeof programelePartii> => (partea ??= programelePartii(parte));
  test(`echivalența: pe programele aplicației cu etichete pe linie, pe căi și pe placa 1, poarta de acum = poarta de dinainte de ADR 0037; lanțurile chiar sunt judecate, partea ${parte} din ${PARTI_PE_LINIE}`, { skip: DOAR_V9 }, async () => {
    const { programe: toate } = await programe();
    const alese = toate.filter((p) => arePeLinie(p.text) || p.familie === 'căi' || p.familie === 'placa 1');
    const rele: string[] = [];
    let cuPeLinie = 0, lant = 0, maxAbatere = 0, unde = '';
    const pe = new Map<string, number>();
    for (const p of alese) {
      const nou = poarta(p.text, p.ctx), vechi = poarta(p.text, p.ctx, { inainteDe0037: true });
      if (JSON.stringify(nou) !== JSON.stringify(vechi)) {
        rele.push(`${p.familie} ${p.nume}: ${nou.filter((i) => i.invarianta === 14).slice(0, 2).map((i) => `${i.linia}: ${i.mesaj}`).join('; ')}`);
      }
      if (!arePeLinie(p.text)) continue;
      cuPeLinie++;
      pe.set(p.familie, (pe.get(p.familie) ?? 0) + 1);
      const j = judecata(p);
      lant += j.lanturi.lanturi.length;
      const a = abaterea(p);
      if (a > maxAbatere) { maxAbatere = a; unde = `${p.familie} ${p.nume}`; }
    }
    console.log(`14 (i) pe aplicație, partea ${parte}: ${alese.length} programe judecate de două ori, ${cuPeLinie} cu etichete pe linie (${[...pe].map(([f, n]) => `${f} ${n}`).join(', ')}), ${lant} lanțuri; abaterea cea mai mare ≤ ${maxAbatere.toFixed(5)} mm (${unde}), toleranța ${TOL_14}`);
    assert.deepEqual(rele, []);
    assert.ok(cuPeLinie >= minime.cuPeLinie && lant >= minime.lanturi, `${cuPeLinie} programe pe linie, ${lant} lanțuri; minimele părții: ${minime.cuPeLinie}, ${minime.lanturi}`);
    assert.ok((pe.get('căi') ?? 0) >= minime.cai, `${pe.get('căi') ?? 0} căi pe linie; minimul părții: ${minime.cai}`);
  });
  test(`echivalența: restul programelor aplicației n-au nicio etichetă pe linie, deci 14 (i) n-are ce judeca, partea ${parte} din ${PARTI_PE_LINIE}`, { skip: DOAR_V9 }, async () => {
    const { programe: toate, refuzuri } = await programe();
    const rest = toate.filter((p) => !arePeLinie(p.text));
    let fara = 0;
    for (const p of rest) {
      const j = judecata(p);
      if (j.lanturi.lanturi.length === 0 && j.lanturi.fara.length === 0) fara++;
    }
    console.log(`partea ${parte}: ${toate.length} programe (${refuzuri} refuzuri), ${rest.length} fără etichete pe linie`);
    assert.equal(fara, rest.length);
    assert.ok(toate.length >= minime.programe, `${toate.length}; minimul părții: ${minime.programe}`);
  });
}
