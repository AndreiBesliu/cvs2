import * as v from 'valibot';
import { SchemaDocumentV1, type DocumentV1 } from './schemaV1.ts';
import { motivSchema, type Brut, type Migrare } from './usaCurenta.ts';

/**
 * Migrările pure ale ușii (T16, ADR 0024), vN → vN+1, într-un modul al lor (ADR 0070): un proiect salvat de versiunea
 * curentă nu le aduce la pornire. Textul lor e mutat neschimbat din `incarcare.ts`.
 */

/**
 * v1 → v2 (ADR 0024): fiecare element devine o piesă cu o singură instanță, ambele cu id-ul elementului. Translația
 * matricei trece pe instanță, restul rămâne pe element, deci matricea în lume e numeric aceeași (instanța are rotirea 0).
 * Câmpurile necunoscute rămân: ale elementului pe elementul-rădăcină, ale matricei pe matrice, ale foii pe `stoc`, cele
 * de sus pe document. Primește intrarea BRUTĂ, deja validată: ieșirea valibot ar fi scos tăcut cheile `__proto__`,
 * `constructor` și `prototype`.
 */
function v1v2(doc: DocumentV1): Brut {
  const { schema: _schema, rev, foaie, elemente, ...restDoc } = doc;
  const piese: Brut[] = [];
  const instante: Brut[] = [];
  for (const el of elemente) {
    const { id, nume, matrice, ...restEl } = el;
    piese.push({
      id,
      ...(nume === undefined ? {} : { nume }),
      radacina: { ...restEl, tip: 'element', id, matrice: { ...matrice, e: 0, f: 0 } },
    });
    instante.push({ id, piesa: id, x: matrice.e, y: matrice.f, rotire: 0 });
  }
  return { ...restDoc, schema: 2, rev, piese, foi: [{ id: 'f1', stoc: foaie, instante }] };
}

/**
 * v2 → v3 (ADR 0025): fiecare piesă primește câte o operație de profil pe fiecare element al ei, în preordine, cu exact
 * implicitele cu care aplicația v2 exporta. ÎNGHEȚATĂ: are propria copie a implicitelor (operația implicită a aplicației
 * poate evolua, migrarea nu). Lucrează defensiv pe orice formă: nu adaugă nimic din ce schema v3 n-ar refuza oricum, iar
 * v3 conține toate regulile v2, deci un v2 stricat rămâne stricat și e refuzat după migrare.
 */
function v2v3(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return { ok: true, doc: { ...doc, schema: 3 } };
  const noi: unknown[] = [];
  for (const p of piese) {
    if (typeof p !== 'object' || p === null || Array.isArray(p)) {
      noi.push(p);
      continue;
    }
    const piesa = p as Brut;
    if (Object.hasOwn(piesa, 'operatii')) {
      return { ok: false, motiv: `piesa v2 ${String(piesa['id'])} are câmpul „operatii”, pe care v3 îl folosește: nu se poate migra fără să-l piardă` };
    }
    const operatii: Brut[] = [];
    const stiva: unknown[] = [piesa['radacina']];
    while (stiva.length > 0) {
      const nod = stiva.pop();
      if (typeof nod !== 'object' || nod === null) continue;
      const n = nod as Brut;
      if (n['tip'] === 'element') {
        const forma = n['forma'] as Brut | undefined;
        const scula = { numar: 1, nume: 'freza plata', diametru: 6 };
        if (forma?.['tip'] === 'cerc') {
          operatii.push({ id: n['id'], tip: 'profil', noduri: [n['id']], scula, latura: 'interior', adancime: 8, pas: 4 });
        } else if (forma?.['tip'] === 'dreptunghi') {
          operatii.push({ id: n['id'], tip: 'profil', noduri: [n['id']], scula, latura: 'exterior', adancime: 3, pas: 3 });
        }
      } else if (n['tip'] === 'grup' && Array.isArray(n['copii'])) {
        for (let k = n['copii'].length - 1; k >= 0; k--) stiva.push(n['copii'][k]);
      }
    }
    noi.push({ ...piesa, operatii });
  }
  return { ok: true, doc: { ...doc, schema: 3, piese: noi } };
}

/**
 * v3 → v4 (ADR 0027): fiecare operație primește `sens: 'urcare'`, implicitul owner-ului. Defensivă, ca v2 → v3: o
 * operație care are deja un câmp `sens` e o ciocnire de nume și e refuzată; restul formelor le judecă schema v4.
 */
function v3v4(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return { ok: true, doc: { ...doc, schema: 4 } };
  const noi: unknown[] = [];
  for (const p of piese) {
    if (typeof p !== 'object' || p === null || Array.isArray(p) || !Array.isArray((p as Brut)['operatii'])) {
      noi.push(p);
      continue;
    }
    const piesa = p as Brut;
    const operatii: unknown[] = [];
    for (const o of piesa['operatii'] as unknown[]) {
      if (typeof o !== 'object' || o === null || Array.isArray(o)) {
        operatii.push(o);
        continue;
      }
      if (Object.hasOwn(o, 'sens')) {
        return { ok: false, motiv: `operația v3 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are câmpul „sens”, pe care v4 îl folosește: nu se poate migra fără să-l piardă` };
      }
      operatii.push({ ...(o as Brut), sens: 'urcare' });
    }
    noi.push({ ...piesa, operatii });
  }
  return { ok: true, doc: { ...doc, schema: 4, piese: noi } };
}

/**
 * v4 → v5 (ADR 0028): fiecare operație primește `urechi: null`, adică fără urechi, deci programul rămâne același octet cu
 * octet. Defensivă, ca v3 → v4: o operație care are deja un câmp `urechi` e o ciocnire de nume și e refuzată.
 */
function v4v5(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return { ok: true, doc: { ...doc, schema: 5 } };
  const noi: unknown[] = [];
  for (const p of piese) {
    if (typeof p !== 'object' || p === null || Array.isArray(p) || !Array.isArray((p as Brut)['operatii'])) {
      noi.push(p);
      continue;
    }
    const piesa = p as Brut;
    const operatii: unknown[] = [];
    for (const o of piesa['operatii'] as unknown[]) {
      if (typeof o !== 'object' || o === null || Array.isArray(o)) {
        operatii.push(o);
        continue;
      }
      if (Object.hasOwn(o, 'urechi')) {
        return { ok: false, motiv: `operația v4 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are câmpul „urechi”, pe care v5 îl folosește: nu se poate migra fără să-l piardă` };
      }
      operatii.push({ ...(o as Brut), urechi: null });
    }
    noi.push({ ...piesa, operatii });
  }
  return { ok: true, doc: { ...doc, schema: 5, piese: noi } };
}

/**
 * v5 → v6 (ADR 0029): fiecare operație primește `rampa: null`, adică fără rampă, deci programul rămâne același octet cu
 * octet. Defensivă, ca v4 → v5: o operație care are deja un câmp `rampa` e o ciocnire de nume și e refuzată.
 */
function v5v6(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return { ok: true, doc: { ...doc, schema: 6 } };
  const noi: unknown[] = [];
  for (const p of piese) {
    if (typeof p !== 'object' || p === null || Array.isArray(p) || !Array.isArray((p as Brut)['operatii'])) {
      noi.push(p);
      continue;
    }
    const piesa = p as Brut;
    const operatii: unknown[] = [];
    for (const o of piesa['operatii'] as unknown[]) {
      if (typeof o !== 'object' || o === null || Array.isArray(o)) {
        operatii.push(o);
        continue;
      }
      if (Object.hasOwn(o, 'rampa')) {
        return { ok: false, motiv: `operația v5 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are câmpul „rampa”, pe care v6 îl folosește: nu se poate migra fără să-l piardă` };
      }
      operatii.push({ ...(o as Brut), rampa: null });
    }
    noi.push({ ...piesa, operatii });
  }
  return { ok: true, doc: { ...doc, schema: 6, piese: noi } };
}

/**
 * v6 → v7 (ADR 0030): fiecare operație primește `intrari: null`, adică fără intrări, deci programul rămâne același octet
 * cu octet. Defensivă, ca v5 → v6: o operație care are deja un câmp `intrari` e o ciocnire de nume și e refuzată.
 */
function v6v7(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return { ok: true, doc: { ...doc, schema: 7 } };
  const noi: unknown[] = [];
  for (const p of piese) {
    if (typeof p !== 'object' || p === null || Array.isArray(p) || !Array.isArray((p as Brut)['operatii'])) {
      noi.push(p);
      continue;
    }
    const piesa = p as Brut;
    const operatii: unknown[] = [];
    for (const o of piesa['operatii'] as unknown[]) {
      if (typeof o !== 'object' || o === null || Array.isArray(o)) {
        operatii.push(o);
        continue;
      }
      if (Object.hasOwn(o, 'intrari')) {
        return { ok: false, motiv: `operația v6 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are câmpul „intrari”, pe care v7 îl folosește: nu se poate migra fără să-l piardă` };
      }
      operatii.push({ ...(o as Brut), intrari: null });
    }
    noi.push({ ...piesa, operatii });
  }
  return { ok: true, doc: { ...doc, schema: 7, piese: noi } };
}

/**
 * v7 → v8 (ADR 0032): fiecare operație primește `colturi: null`, adică fără degajări, deci programul rămâne același octet
 * cu octet. Defensivă, ca v6 → v7: o operație care are deja un câmp `colturi` e o ciocnire de nume și e refuzată.
 */
function v7v8(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  if (!Array.isArray(piese)) return { ok: true, doc: { ...doc, schema: 8 } };
  const noi: unknown[] = [];
  for (const p of piese) {
    if (typeof p !== 'object' || p === null || Array.isArray(p) || !Array.isArray((p as Brut)['operatii'])) {
      noi.push(p);
      continue;
    }
    const piesa = p as Brut;
    const operatii: unknown[] = [];
    for (const o of piesa['operatii'] as unknown[]) {
      if (typeof o !== 'object' || o === null || Array.isArray(o)) {
        operatii.push(o);
        continue;
      }
      if (Object.hasOwn(o, 'colturi')) {
        return { ok: false, motiv: `operația v7 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are câmpul „colturi”, pe care v8 îl folosește: nu se poate migra fără să-l piardă` };
      }
      operatii.push({ ...(o as Brut), colturi: null });
    }
    noi.push({ ...piesa, operatii });
  }
  return { ok: true, doc: { ...doc, schema: 8, piese: noi } };
}

/**
 * v8 → v9 (ADR 0034 §3): doar numărul. v9 adaugă o formă, „cale”, fără niciun câmp nou pe ce exista, deci un document v8
 * e un document v9 valid, iar programul lui rămâne același, octet cu octet. Un document marcat v8 care conține o cale e
 * refuzat: v8 n-o cunoaște, deci nu e un v8 valid (oracolul 2.7b), iar ușa nu ghicește cine l-a scris.
 */
function v8v9(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const stiva: unknown[] = [(p as Brut)['radacina']];
    while (stiva.length > 0) {
      const nod = stiva.pop();
      if (typeof nod !== 'object' || nod === null) continue;
      const n = nod as Brut;
      const forma = n['forma'];
      if (n['tip'] === 'element' && typeof forma === 'object' && forma !== null && (forma as Brut)['tip'] === 'cale') {
        return { ok: false, motiv: `elementul v8 ${String(n['id'])} are o formă „cale”, pe care v8 n-o cunoaște: nu e un document v8 valid` };
      }
      if (n['tip'] === 'grup' && Array.isArray(n['copii'])) for (const c of n['copii']) stiva.push(c);
    }
  }
  return { ok: true, doc: { ...doc, schema: 9 } };
}

/**
 * v9 → v10 (ADR 0037 §2): doar numărul. v10 adaugă calea deschisă (`inchis: false`), laturile `stanga` / `dreapta` și
 * marcajul `despartire`, fără niciun câmp nou obligatoriu, deci un document v9 e un document v10 valid, iar programul lui
 * rămâne același, octet cu octet. Un document marcat v9 care conține una din ele e refuzat, ca la v8 → v9: v9 n-o
 * cunoaște, deci nu e un v9 valid, iar ușa nu ghicește cine l-a scris. (O versiune v9 refuză la rândul ei un document
 * v10: nu poate tăia o cale deschisă închizând-o.)
 */
function v9v10(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    const stiva: unknown[] = [piesa['radacina']];
    while (stiva.length > 0) {
      const nod = stiva.pop();
      if (typeof nod !== 'object' || nod === null) continue;
      const n = nod as Brut;
      const forma = n['forma'];
      if (n['tip'] === 'element' && typeof forma === 'object' && forma !== null && (forma as Brut)['tip'] === 'cale' && (forma as Brut)['inchis'] !== true) {
        return { ok: false, motiv: `elementul v9 ${String(n['id'])} are o cale care nu e închisă, pe care v9 n-o cunoaște: nu e un document v9 valid` };
      }
      if (n['tip'] === 'grup' && Array.isArray(n['copii'])) for (const c of n['copii']) stiva.push(c);
    }
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const op = o as Brut;
      const unde = `operația v9 ${String(op['id'])} din piesa ${String(piesa['id'])}`;
      if (op['latura'] === 'stanga' || op['latura'] === 'dreapta') {
        return { ok: false, motiv: `${unde} are latura „${op['latura']}”, pe care v9 n-o cunoaște: nu e un document v9 valid` };
      }
      if (Object.hasOwn(op, 'despartire')) {
        return { ok: false, motiv: `${unde} are câmpul „despartire”, pe care v10 îl folosește: nu e un document v9 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 10 } };
}

/**
 * v10 → v11 (ADR 0069 §2): doar numărul. v11 adaugă felul `buzunar` al operației, cu `pasLateral`, fără niciun câmp nou
 * obligatoriu pe ce exista, deci un document v10 e un document v11 valid, iar programul lui rămâne același, octet cu
 * octet. Un document marcat v10 cu un buzunar sau cu un câmp propriu `pasLateral` pe o operație e refuzat, ca la v9 → v10:
 * v10 nu le cunoaște, deci nu e un v10 valid. (O versiune v10 refuză la rândul ei un document v11: ar tăia buzunarul ca
 * profil, adică l-ar decupa.)
 */
function v10v11(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const op = o as Brut;
      const unde = `operația v10 ${String(op['id'])} din piesa ${String(piesa['id'])}`;
      if (op['tip'] !== 'profil') return { ok: false, motiv: `${unde} are tipul „${String(op['tip'])}”, pe care v10 nu-l cunoaște: nu e un document v10 valid` };
      if (Object.hasOwn(op, 'pasLateral')) {
        return { ok: false, motiv: `${unde} are câmpul „pasLateral”, pe care v11 îl folosește: nu e un document v10 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 11 } };
}

/**
 * v11 → v12 (ADR 0076): doar numărul. v12 adaugă coborârea în buzunar (`coborare`, opțională), deci un document v11 e un
 * document v12 valid, cu același program (fără coborare, plonjarea de până acum). Un document marcat v11 cu un câmp propriu
 * `coborare` pe o operație e refuzat: v11 nu-l cunoaște, deci nu e un v11 valid. (O versiune v11 refuză un document v12:
 * ar plonja acolo unde omul a cerut rampa, iar o freză care nu taie în centru s-ar rupe.)
 */
function v11v12(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const op = o as Brut;
      if (Object.hasOwn(op, 'coborare')) {
        return { ok: false, motiv: `operația v11 ${String(op['id'])} din piesa ${String(piesa['id'])} are câmpul „coborare”, pe care v12 îl folosește: nu e un document v11 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 12 } };
}

/**
 * v12 → v13 (ADR 0087): doar numărul. v13 adaugă felul `gaurire` al operației, cu `retragereCompleta` (opțională), deci un
 * document v12 e un document v13 valid, cu același program. Un document marcat v12 cu o găurire sau cu un câmp propriu
 * `retragereCompleta` pe o operație e refuzat: v12 nu le cunoaște, deci nu e un v12 valid. (O versiune v12 refuză un
 * document v13: n-ar ști să găurească cercul.)
 */
function v12v13(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const op = o as Brut;
      const unde = `operația v12 ${String(op['id'])} din piesa ${String(piesa['id'])}`;
      if (op['tip'] === 'gaurire') return { ok: false, motiv: `${unde} are tipul „gaurire”, pe care v12 nu-l cunoaște: nu e un document v12 valid` };
      if (Object.hasOwn(op, 'retragereCompleta')) {
        return { ok: false, motiv: `${unde} are câmpul „retragereCompleta”, pe care v13 îl folosește: nu e un document v12 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 13 } };
}

/**
 * v13 → v14 (ADR 0090): doar numărul. v14 adaugă felul `vcarve` al operației și forma frezei (`scula.forma`, opțională), deci
 * un document v13 e un document v14 valid, cu același program. Un document marcat v13 cu un V-carve sau cu un câmp propriu
 * `forma` pe scula unei operații e refuzat: v13 nu le cunoaște, deci nu e un v13 valid. (O versiune v13 refuză un document
 * v14: n-ar ști să sape cu freza în V.)
 */
function v13v14(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const op = o as Brut;
      const unde = `operația v13 ${String(op['id'])} din piesa ${String(piesa['id'])}`;
      if (op['tip'] === 'vcarve') return { ok: false, motiv: `${unde} are tipul „vcarve”, pe care v13 nu-l cunoaște: nu e un document v13 valid` };
      const scula = op['scula'];
      if (typeof scula === 'object' && scula !== null && Object.hasOwn(scula, 'forma')) {
        return { ok: false, motiv: `${unde} are câmpul „forma” pe sculă, pe care v14 îl folosește: nu e un document v13 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 14 } };
}

/**
 * v14 → v15 (ADR 0091): doar numărul. v15 adaugă fundul plat al V-carve-ului (`fundPlat`, opțional), deci un document v14
 * e un document v15 valid, cu același program. Un document marcat v14 cu un câmp propriu `fundPlat` pe o operație e refuzat:
 * v14 nu-l cunoaște, deci nu e un v14 valid. (O versiune v14 refuză un document v15: ar lăsa fundul plat netăiat.)
 */
function v14v15(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const op = o as Brut;
      if (Object.hasOwn(op, 'fundPlat')) {
        return { ok: false, motiv: `operația v14 ${String(op['id'])} din piesa ${String(piesa['id'])} are câmpul „fundPlat”, pe care v15 îl folosește: nu e un document v14 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 15 } };
}

/**
 * v15 → v16 (ADR 0092): doar numărul. v16 adaugă vârful plat al frezei în V (`scula.forma.varf`) și direcția tăieturii pe
 * linie (`directie`), ambele opționale, deci un document v15 e un document v16 valid, cu același program. Un document marcat
 * v15 cu un câmp propriu `directie` pe o operație sau `varf` în forma unei freze (a operației sau a fundului plat) e refuzat:
 * v15 nu le cunoaște, deci nu e un v15 valid. (O versiune v15 refuză un document v16: ar tăia cu un vârf ascuțit unde freza
 * are un platou, sau în sensul desenului.)
 */
function v15v16(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  const areVarf = (s: unknown): boolean => {
    const f = typeof s === 'object' && s !== null ? (s as Brut)['forma'] : undefined;
    return typeof f === 'object' && f !== null && Object.hasOwn(f, 'varf');
  };
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const op = o as Brut;
      const unde = `operația v15 ${String(op['id'])} din piesa ${String(piesa['id'])}`;
      if (Object.hasOwn(op, 'directie')) {
        return { ok: false, motiv: `${unde} are câmpul „directie”, pe care v16 îl folosește: nu e un document v15 valid` };
      }
      const fp = op['fundPlat'];
      if (areVarf(op['scula']) || (typeof fp === 'object' && fp !== null && areVarf((fp as Brut)['scula']))) {
        return { ok: false, motiv: `${unde} are câmpul „varf” în forma frezei, pe care v16 îl folosește: nu e un document v15 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 16 } };
}

/**
 * v16 → v17 (ADR 0093): doar numărul. v17 adaugă frezele de rest (`rest`, opțional, pe operație și pe fundul plat), deci un
 * document v16 e un document v17 valid, cu același program. Un document marcat v16 cu un câmp propriu `rest` pe o operație sau
 * pe fundul ei plat e refuzat: v16 nu-l cunoaște, deci nu e un v16 valid. (O versiune v16 refuză un document v17: ar lăsa
 * colțurile și fâșiile înguste netăiate.)
 */
function v16v17(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const op = o as Brut;
      const fp = op['fundPlat'];
      if (Object.hasOwn(op, 'rest') || (typeof fp === 'object' && fp !== null && Object.hasOwn(fp, 'rest'))) {
        return { ok: false, motiv: `operația v16 ${String(op['id'])} din piesa ${String(piesa['id'])} are câmpul „rest”, pe care v17 îl folosește: nu e un document v16 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 17 } };
}

/**
 * v17 → v18 (ADR 0094): doar numărul. v18 adaugă strategia buzunarului (`strategie`, opțional), deci un document v17 e un
 * document v18 valid, cu același program. Un document marcat v17 cu un câmp propriu `strategie` pe o operație e refuzat: v17 nu
 *-l cunoaște, deci nu e un v17 valid. (O versiune v17 refuză un document v18: ar tăia în inele ce trebuia tăiat în linii.)
 */
function v17v18(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o === 'object' && o !== null && Object.hasOwn(o, 'strategie')) {
        return { ok: false, motiv: `operația v17 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are câmpul „strategie”, pe care v18 îl folosește: nu e un document v17 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 18 } };
}

/**
 * v18 → v19 (ADR 0133): doar numărul. v19 adaugă locul operației în ordinea de mână (`rang`, opțional), deci un document v18 e
 * un document v19 valid, tăiat în aceeași ordine (automată). Un document marcat v18 cu un câmp propriu `rang` pe o operație e
 * refuzat: v18 nu-l cunoaște, deci nu e un v18 valid. (O versiune v18 refuză un document v19: ar tăia în altă ordine.)
 */
function v18v19(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o === 'object' && o !== null && Object.hasOwn(o, 'rang')) {
        return { ok: false, motiv: `operația v18 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are câmpul „rang”, pe care v19 îl folosește: nu e un document v18 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 19 } };
}

/**
 * v19 → v20 (ADR 0170): doar numărul. v20 adaugă incrustația pe operație (`incrustatie`, opțională), deci un document v19 e
 * un document v20 valid, tăiat la fel. Un document marcat v19 cu un câmp propriu `incrustatie` pe o operație e refuzat: v19
 * nu-l cunoaște, deci nu e un v19 valid. (O versiune v19 refuză un document v20: ar tăia un V-carve fără dopul lui.)
 */
function v19v20(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o === 'object' && o !== null && Object.hasOwn(o, 'incrustatie')) {
        return { ok: false, motiv: `operația v19 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are câmpul „incrustatie”, pe care v20 îl folosește: nu e un document v19 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 20 } };
}

/**
 * v20 → v21 (ADR 0171 §1): incrustația cu pereți drepți schimbă doar numărul. Un v20 nu poate avea `fel: 'drept'` (ușa lui îl
 * refuză), dar poate avea, ca necunoscute, câmpurile pe care v21 le folosește în `incrustatie`: un astfel de document nu e un
 * v20 valid.
 */
const CAMPURI_INCRUSTATIE_V21 = ['jocLateral', 'dop', 'sprijin', 'frezeDop'] as const;
function v20v21(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const inc = (o as Brut)['incrustatie'];
      if (typeof inc !== 'object' || inc === null) continue;
      const camp = CAMPURI_INCRUSTATIE_V21.find((c) => Object.hasOwn(inc, c));
      if (camp) {
        return { ok: false, motiv: `operația v20 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are în incrustație câmpul „${camp}”, pe care v21 îl folosește: nu e un document v20 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 21 } };
}

/**
 * v21 → v22 (ADR 0172): banda dopului în V schimbă doar numărul. Un v21 poate avea, ca necunoscut, câmpul `banda` în
 * `incrustatie`, pe care v22 îl folosește: un astfel de document nu e un v21 valid.
 */
function v21v22(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const inc = (o as Brut)['incrustatie'];
      if (typeof inc === 'object' && inc !== null && Object.hasOwn(inc, 'banda')) {
        return { ok: false, motiv: `operația v21 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are în incrustație câmpul „banda”, pe care v22 îl folosește: nu e un document v21 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 22 } };
}

/**
 * v22 → v23 (ADR 0210 §4, §7): literele plăcuțelor (`texte` pe instanță) schimbă doar numărul. Un v22 poate avea, ca
 * necunoscut, câmpul `texte` pe o instanță, pe care v23 îl folosește: un astfel de document nu e un v22 valid (ciocnire,
 * ca la ADR 0024 §7).
 */
function v22v23(doc: Brut): ReturnType<Migrare> {
  const foi = doc['foi'];
  for (const f of Array.isArray(foi) ? foi : []) {
    if (typeof f !== 'object' || f === null) continue;
    const instante = (f as Brut)['instante'];
    for (const i of Array.isArray(instante) ? instante as unknown[] : []) {
      if (typeof i === 'object' && i !== null && Object.hasOwn(i, 'texte')) {
        return { ok: false, motiv: `instanța v22 ${String((i as Brut)['id'])} are câmpul „texte”, pe care v23 îl folosește: nu e un document v22 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 23 } };
}

/**
 * v23 → v24 (ADR 0174): punțile dopului drept decupat schimbă doar numărul. Un v23 poate avea, ca necunoscut, câmpul `punti` în
 * `incrustatie`, pe care v24 îl folosește: un astfel de document nu e un v23 valid.
 */
function v23v24(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const inc = (o as Brut)['incrustatie'];
      if (typeof inc === 'object' && inc !== null && Object.hasOwn(inc, 'punti')) {
        return { ok: false, motiv: `operația v23 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are în incrustație câmpul „punti”, pe care v24 îl folosește: nu e un document v23 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 24 } };
}

/**
 * v24 → v25 (ADR 0175): gaura și treptele schimbă doar numărul. Un v24 poate avea, ca necunoscute, câmpurile `locas` sau
 * `treapta` în `incrustatie`, pe care v25 le folosește, iar sprijinul „umar” nu e o valoare a lui v24: un astfel de document nu
 * e un v24 valid.
 */
function v24v25(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const inc = (o as Brut)['incrustatie'];
      if (typeof inc !== 'object' || inc === null) continue;
      const unde = `operația v24 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])}`;
      for (const camp of ['locas', 'treapta']) {
        if (Object.hasOwn(inc, camp)) return { ok: false, motiv: `${unde} are în incrustație câmpul „${camp}”, pe care v25 îl folosește: nu e un document v24 valid` };
      }
      if ((inc as Brut)['sprijin'] === 'umar') return { ok: false, motiv: `${unde} are sprijinul „umar”, pe care v24 nu-l cunoaște: nu e un document v24 valid` };
    }
  }
  return { ok: true, doc: { ...doc, schema: 25 } };
}

/**
 * v25 → v26 (ADR 0211): locurile urechilor schimbă doar numărul. Un v25 poate avea, ca necunoscute, câmpurile `mod` sau `locuri`
 * în urechile unei operații, pe care v26 le folosește: un astfel de document nu e un v25 valid.
 */
function v25v26(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      const u = (o as Brut)['urechi'];
      if (typeof u !== 'object' || u === null) continue;
      for (const camp of ['mod', 'locuri']) {
        if (Object.hasOwn(u, camp)) {
          return { ok: false, motiv: `operația v25 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are în urechi câmpul „${camp}”, pe care v26 îl folosește: nu e un document v25 valid` };
        }
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 26 } };
}

/**
 * Frezele unei operații, cu calea lor (ADR 0300 §5): a operației, ale frezelor de rest, a fundului plat și ale frezelor lui de
 * rest, ale dopului drept și freza benzii. Doar obiectele; o formă greșită o judecă schema.
 */
function frezeOperatie(op: Brut): Array<readonly [string, Brut]> {
  const rez: Array<readonly [string, Brut]> = [];
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const scula = (cale: string, x: unknown): void => { if (ob(x)) rez.push([cale, x]); };
  const lista = (cale: string, x: unknown): void => {
    if (Array.isArray(x)) x.forEach((f, k) => { if (ob(f)) scula(`${cale}[${k}].scula`, f['scula']); });
  };
  scula('scula', op['scula']);
  lista('rest', op['rest']);
  const fp = op['fundPlat'];
  if (ob(fp)) { scula('fundPlat.scula', fp['scula']); lista('fundPlat.rest', fp['rest']); }
  const inc = op['incrustatie'];
  if (ob(inc)) {
    lista('incrustatie.frezeDop', inc['frezeDop']);
    const b = inc['banda'];
    if (ob(b)) scula('incrustatie.banda.freza', b['freza']);
  }
  return rez;
}

/**
 * v26 → v27 (ADR 0300 §5): originea, valorile de lucru și tăișul frezei schimbă doar numărul. Un v26 poate avea, ca
 * necunoscute, câmpurile `biblioteca`, `regim` sau `tais` pe una din frezele unei operații, pe care v27 le folosește: un astfel
 * de document nu e un v26 valid.
 */
function v26v27(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      for (const [cale, s] of frezeOperatie(o as Brut)) {
        for (const camp of ['biblioteca', 'regim', 'tais']) {
          if (Object.hasOwn(s, camp)) {
            return { ok: false, motiv: `operația v26 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are în ${cale} câmpul „${camp}”, pe care v27 îl folosește: nu e un document v26 valid` };
          }
        }
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 27 } };
}

/**
 * v27 → v28 (ADR 0310 §1, ADR 0311): relieful, o formă nouă a elementului, schimbă doar numărul. Un v27 nu poate avea un
 * element cu forma `relief` (la v27, o formă necunoscută): un astfel de document nu e un v27 valid, iar migrarea îl refuză,
 * ca să nu-l facă v28 pe tăcute (schema curentă l-ar primi).
 */
function v27v28(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p)) continue;
    const stiva: unknown[] = [p['radacina']];
    while (stiva.length > 0) {
      const n = stiva.pop();
      if (!ob(n)) continue;
      const f = n['forma'];
      if (n['tip'] === 'element' && ob(f) && f['tip'] === 'relief') {
        return { ok: false, motiv: `elementul v27 ${String(n['id'])} din piesa ${String(p['id'])} are forma „relief”, pe care v28 o aduce: nu e un document v27 valid` };
      }
      if (Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));
    }
  }
  return { ok: true, doc: { ...doc, schema: 28 } };
}

/**
 * Frezele unei operații brute, cu calea lor (ADR 0300 §5: scula, frezele de rest, fundul plat și frezele lui de rest, frezele
 * dopului, freza benzii), pentru ciocnirea formei `bila` (ADR 0312 §3).
 */
function frezeOperatieBrute(o: Brut): Array<readonly [string, unknown]> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const rez: Array<readonly [string, unknown]> = [['scula', o['scula']]];
  const lista = (cale: string, l: unknown): void => {
    if (Array.isArray(l)) l.forEach((r: unknown, k) => { if (ob(r)) rez.push([`${cale}[${k}].scula`, r['scula']]); });
  };
  lista('rest', o['rest']);
  const fp = o['fundPlat'];
  if (ob(fp)) { rez.push(['fundPlat.scula', fp['scula']]); lista('fundPlat.rest', fp['rest']); }
  const inc = o['incrustatie'];
  if (ob(inc)) {
    lista('incrustatie.frezeDop', inc['frezeDop']);
    const b = inc['banda'];
    if (ob(b)) rez.push(['incrustatie.banda.freza', b['freza']]);
  }
  return rez;
}

/**
 * v28 → v29 (ADR 0312): finisarea reliefului și freza bilă, schimbă doar numărul. Un v28 cu o operație `finisare`, cu câmpul
 * `finisare` (necunoscut la v28) sau cu o freză `{ tip: 'bila' }` nu e un v28 valid: migrarea îl refuză, ca să nu-l facă v29
 * pe tăcute (schema curentă l-ar primi).
 */
function v28v29(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o)) continue;
      const unde = `operația v28 ${String(o['id'])} din piesa ${String(p['id'])}`;
      if (o['tip'] === 'finisare') return { ok: false, motiv: `${unde} e o finisare, pe care v29 o aduce: nu e un document v28 valid` };
      if (Object.hasOwn(o, 'finisare')) return { ok: false, motiv: `${unde} are câmpul „finisare”, pe care v29 îl folosește: nu e un document v28 valid` };
      for (const [cale, s] of frezeOperatieBrute(o)) {
        if (ob(s) && ob(s['forma']) && s['forma']['tip'] === 'bila') {
          return { ok: false, motiv: `${unde} are o freză bilă (${cale}), pe care v29 o aduce: nu e un document v28 valid` };
        }
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 29 } };
}

/**
 * v29 → v30 (ADR 0313): degroșarea reliefului, schimbă doar numărul. Un v29 cu o operație `degrosare` sau cu câmpul
 * `degrosare` (necunoscut la v29) nu e un v29 valid: migrarea îl refuză, ca să nu-l facă v30 pe tăcute (schema curentă l-ar
 * primi).
 */
function v29v30(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o)) continue;
      const unde = `operația v29 ${String(o['id'])} din piesa ${String(p['id'])}`;
      if (o['tip'] === 'degrosare') return { ok: false, motiv: `${unde} e o degroșare, pe care v30 o aduce: nu e un document v29 valid` };
      if (Object.hasOwn(o, 'degrosare')) return { ok: false, motiv: `${unde} are câmpul „degrosare”, pe care v30 îl folosește: nu e un document v29 valid` };
    }
  }
  return { ok: true, doc: { ...doc, schema: 30 } };
}

/**
 * v30 → v31 (ADR 0303 §1): freza toroidală, schimbă doar numărul. Un v30 cu o freză `{ tip: 'toroidala' }` (pe oricare
 * freză a unei operații) nu e un v30 valid: migrarea îl refuză, ca să nu-l facă v31 pe tăcute (schema curentă l-ar primi).
 */
function v30v31(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o)) continue;
      const unde = `operația v30 ${String(o['id'])} din piesa ${String(p['id'])}`;
      for (const [cale, s] of frezeOperatieBrute(o)) {
        if (ob(s) && ob(s['forma']) && s['forma']['tip'] === 'toroidala') {
          return { ok: false, motiv: `${unde} are o freză toroidală (${cale}), pe care v31 o aduce: nu e un document v30 valid` };
        }
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 31 } };
}

/**
 * v31 → v32 (ADR 0304 §1): profilul desenat, schimbă doar numărul. Un v31 cu o freză `{ tip: 'profil' }` (pe oricare freză a
 * unei operații) nu e un v31 valid: migrarea îl refuză, ca să nu-l facă v32 pe tăcute (schema curentă l-ar primi).
 */
function v31v32(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o)) continue;
      const unde = `operația v31 ${String(o['id'])} din piesa ${String(p['id'])}`;
      for (const [cale, s] of frezeOperatieBrute(o)) {
        if (ob(s) && ob(s['forma']) && s['forma']['tip'] === 'profil') {
          return { ok: false, motiv: `${unde} are o freză cu profil desenat (${cale}), pe care v32 o aduce: nu e un document v31 valid` };
        }
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 32 } };
}

/**
 * v32 → v33 (ADR 0306 §5, „Documentul (v33)”): decalarea marginii profilate, schimbă doar numărul. Un v32 cu `decalare` pe o
 * operație (un câmp necunoscut atunci, oricare ar fi felul ei) nu e un v32 valid: migrarea îl refuză, ca să nu-l facă v33 pe
 * tăcute (schema curentă l-ar primi și l-ar tăia).
 */
function v32v33(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (ob(o) && Object.hasOwn(o, 'decalare')) {
        return { ok: false, motiv: `operația v32 ${String(o['id'])} din piesa ${String(p['id'])} are deja \`decalare\`, pe care v33 îl aduce: nu e un document v32 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 33 } };
}

/**
 * v33 → v34 (ADR 0306 §1, „Documentul (v34)”): capetele canelurii, schimbă doar numărul. Un v33 cu `canelura` pe o operație (un
 * câmp necunoscut atunci, oricare ar fi felul ei) nu e un v33 valid: migrarea îl refuză, ca să nu-l facă v34 pe tăcute (schema
 * curentă l-ar primi și l-ar tăia).
 */
function v33v34(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (ob(o) && Object.hasOwn(o, 'canelura')) {
        return { ok: false, motiv: `operația v33 ${String(o['id'])} din piesa ${String(p['id'])} are deja \`canelura\`, pe care v34 îl aduce: nu e un document v33 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 34 } };
}

/**
 * v34 → v35 (ADR 0306 §2, „Documentul (v35)”): încrucișările împletite, schimbă doar numărul. Un v34 cu `incrucisari` pe o
 * operație (un câmp necunoscut atunci, oricare ar fi felul ei) nu e un v34 valid: migrarea îl refuză, ca să nu-l facă v35 pe
 * tăcute (schema curentă l-ar primi și l-ar tăia).
 */
function v34v35(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (ob(o) && Object.hasOwn(o, 'incrucisari')) {
        return { ok: false, motiv: `operația v34 ${String(o['id'])} din piesa ${String(p['id'])} are deja \`incrucisari\`, pe care v35 îl aduce: nu e un document v34 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 35 } };
}

/**
 * v35 → v36 (ADR 0306 §3, „Documentul (v36)”): teșirea cu profil, schimbă doar numărul. Un v35 cu o operație `tesire` sau cu
 * câmpul `tesire` (necunoscut la v35) nu e un v35 valid: migrarea îl refuză, ca să nu-l facă v36 pe tăcute.
 */
function v35v36(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o)) continue;
      const unde = `operația v35 ${String(o['id'])} din piesa ${String(p['id'])}`;
      if (o['tip'] === 'tesire') return { ok: false, motiv: `${unde} e o teșire, pe care v36 o aduce: nu e un document v35 valid` };
      if (Object.hasOwn(o, 'tesire')) return { ok: false, motiv: `${unde} are deja \`tesire\`, pe care v36 îl aduce: nu e un document v35 valid` };
    }
  }
  return { ok: true, doc: { ...doc, schema: 36 } };
}

/**
 * v36 → v37 (ADR 0325 §1, „Implementarea 19.1↑c”): rețeta stratului din formă, schimbă doar numărul. Un v36 cu un strat de
 * relief care are deja `reteta` (un câmp necunoscut la v36) nu e un v36 valid: migrarea îl refuză, ca să nu-l facă v37 pe
 * tăcute (schema curentă l-ar primi și i-ar reface stratul din rețetă).
 */
function v36v37(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p)) continue;
    const stiva: unknown[] = [p['radacina']];
    while (stiva.length > 0) {
      const n = stiva.pop();
      if (!ob(n)) continue;
      const f = n['forma'];
      if (n['tip'] === 'element' && ob(f) && f['tip'] === 'relief' && Array.isArray(f['straturi'])) {
        for (const st of f['straturi'] as unknown[]) {
          if (ob(st) && Object.hasOwn(st, 'reteta')) {
            return { ok: false, motiv: `stratul v36 ${String(st['id'])} al reliefului ${String(n['id'])} din piesa ${String(p['id'])} are deja \`reteta\`, pe care v37 o aduce: nu e un document v36 valid` };
          }
        }
      }
      if (Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));
    }
  }
  return { ok: true, doc: { ...doc, schema: 37 } };
}

/**
 * v37 → v38 (ADR 0350 §1, felia 20.1↑c): modelul 3D, o formă nouă a elementului; schimbă doar numărul. Un v37 cu un element de
 * forma `model` (necunoscută la v37) nu e un v37 valid: migrarea îl refuză, ca să nu-l facă v38 pe tăcute.
 */
function v37v38(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p)) continue;
    const stiva: unknown[] = [p['radacina']];
    while (stiva.length > 0) {
      const n = stiva.pop();
      if (!ob(n)) continue;
      const f = n['forma'];
      if (n['tip'] === 'element' && ob(f) && f['tip'] === 'model') {
        return { ok: false, motiv: `elementul v37 ${String(n['id'])} din piesa ${String(p['id'])} are forma \`model\`, pe care v38 o aduce: nu e un document v37 valid` };
      }
      if (Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));
    }
  }
  return { ok: true, doc: { ...doc, schema: 38 } };
}

/**
 * v38 → v39 (ADR 0306 §4, felia 16.B↑e-4): perna (Raised Round), câmpul `perna` al operației; schimbă doar numărul. Un v38 care
 * are deja `perna` pe o operație (un câmp necunoscut atunci) nu e un v38 valid: migrarea îl refuză, ca să nu-l facă v39 pe tăcute.
 */
function v38v39(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (ob(o) && Object.hasOwn(o, 'perna')) {
        return { ok: false, motiv: `operația v38 ${String(o['id'])} din piesa ${String(p['id'])} are deja \`perna\`, pe care v39 îl aduce: nu e un document v38 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 39 } };
}

/**
 * v39 → v40 (ADR 0350 §4, felia 20.1↑d): finisarea și degroșarea pe un model 3D; schimbă doar numărul. Un v39 cu o operație care
 * referă un model (la v39, nicio operație nu taie un model) nu e un v39 valid: migrarea îl refuză, ca să nu-l facă v40 pe tăcute.
 */
function v39v40(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    const modele = new Set<unknown>(), stiva: unknown[] = [p['radacina']];
    while (stiva.length > 0) {
      const n = stiva.pop();
      if (!ob(n)) continue;
      if (n['tip'] === 'element' && ob(n['forma']) && n['forma']['tip'] === 'model') modele.add(n['id']);
      if (n['tip'] === 'grup' && Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));
    }
    if (modele.size === 0) continue;
    for (const o of p['operatii'] as unknown[]) {
      const m = ob(o) && Array.isArray(o['noduri']) ? (o['noduri'] as unknown[]).find((x) => modele.has(x)) : undefined;
      if (m !== undefined && ob(o)) {
        return { ok: false, motiv: `operația v39 ${String(o['id'])} din piesa ${String(p['id'])} referă modelul 3D ${String(m)}, pe care doar v40 îl taie: nu e un document v39 valid` };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 40 } };
}

/**
 * v40 → v41 (ADR 0307, felia 17.A↑b): textura din freză, schimbă doar numărul. Un v40 cu o operație `textura` sau cu câmpul
 * `textura` (necunoscut la v40) nu e un v40 valid: migrarea îl refuză, ca să nu-l facă v41 pe tăcute.
 */
function v40v41(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o)) continue;
      const unde = `operația v40 ${String(o['id'])} din piesa ${String(p['id'])}`;
      if (o['tip'] === 'textura') return { ok: false, motiv: `${unde} e o textură, pe care v41 o aduce: nu e un document v40 valid` };
      if (Object.hasOwn(o, 'textura')) return { ok: false, motiv: `${unde} are deja \`textura\`, pe care v41 îl aduce: nu e un document v40 valid` };
    }
  }
  return { ok: true, doc: { ...doc, schema: 41 } };
}

/**
 * v41 → v42 (ADR 0392 §1, felia 21.A↑b): lungimea liberă și coada frezei schimbă doar numărul. Un v41 poate avea, ca
 * necunoscute, câmpurile `lungimeLibera` sau `coada` pe una din frezele unei operații, pe care v42 le folosește: un astfel de
 * document nu e un v41 valid, iar migrarea îl refuză, ca să nu-l facă v42 pe tăcute.
 */
function v41v42(doc: Brut): ReturnType<Migrare> {
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (typeof p !== 'object' || p === null) continue;
    const piesa = p as Brut;
    for (const o of Array.isArray(piesa['operatii']) ? piesa['operatii'] as unknown[] : []) {
      if (typeof o !== 'object' || o === null) continue;
      for (const [cale, s] of frezeOperatie(o as Brut)) {
        for (const camp of ['lungimeLibera', 'coada']) {
          if (Object.hasOwn(s, camp)) {
            return { ok: false, motiv: `operația v41 ${String((o as Brut)['id'])} din piesa ${String(piesa['id'])} are în ${cale} câmpul „${camp}”, pe care v42 îl folosește: nu e un document v41 valid` };
          }
        }
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: 42 } };
}

/**
 * v42 → v43 (ADR 0394 §2, felia 21.C↑b): felia unui relief sau a unui model 3D, câmpul `felie` al formei lui; schimbă doar
 * numărul. Un v42 care are deja `felie` pe forma unui relief sau a unui model (un câmp necunoscut atunci) nu e un v42 valid:
 * migrarea îl refuză, ca să nu-l facă v43 pe tăcute. Pe altă formă, `felie` rămâne un câmp necunoscut.
 */
function v42v43(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p)) continue;
    const stiva: unknown[] = [p['radacina']];
    while (stiva.length > 0) {
      const n = stiva.pop();
      if (!ob(n)) continue;
      const f = n['forma'];
      if (n['tip'] === 'element' && ob(f) && (f['tip'] === 'relief' || f['tip'] === 'model') && Object.hasOwn(f, 'felie')) {
        return { ok: false, motiv: `elementul v42 ${String(n['id'])} din piesa ${String(p['id'])} are pe forma lui câmpul „felie”, pe care v43 îl folosește: nu e un document v42 valid` };
      }
      if (Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));
    }
  }
  return { ok: true, doc: { ...doc, schema: 43 } };
}

/**
 * v43 → v44 (ADR 0350, „Forma în document (20.1↑f-3)”; numărul v44, dat de sesiunea principală după v43 al frezelor): zona
 * finisării și degroșării schimbă doar numărul. Un v43 cu câmpul `zona` (necunoscut la v43) pe o operație nu e un v43 valid:
 * migrarea îl refuză, ca să nu-l facă v44 pe tăcute.
 */
const DE_LA_ZONA = 43;
function v43v44(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o) || !Object.hasOwn(o, 'zona')) continue;
      return {
        ok: false,
        motiv: `operația v${DE_LA_ZONA} ${String(o['id'])} din piesa ${String(p['id'])} are deja \`zona\`, pe care v${DE_LA_ZONA + 1} o aduce: nu e un document v${DE_LA_ZONA} valid`,
      };
    }
  }
  return { ok: true, doc: { ...doc, schema: DE_LA_ZONA + 1 } };
}

/**
 * v44 → v45 (felia 19.1↑l, ADR 0327; numărul v45, dat de sesiunea principală după v44 al zonelor): podeaua la planul zero
 * schimbă doar numărul. Un v44 poate avea, ca necunoscut, câmpul `podea` în `finisare` sau în `degrosare`, pe care v45 îl
 * folosește: un astfel de document nu e un v44 valid, iar migrarea îl refuză, ca să nu-l facă v45 pe tăcute.
 */
const DE_LA_PODEA = 44;
function v44v45(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o)) continue;
      for (const camp of ['finisare', 'degrosare']) {
        const v = o[camp];
        if (ob(v) && Object.hasOwn(v, 'podea')) {
          return {
            ok: false,
            motiv: `operația v${DE_LA_PODEA} ${String(o['id'])} din piesa ${String(p['id'])} are în ${camp} câmpul „podea”, pe care v${DE_LA_PODEA + 1} îl folosește: nu e un document v${DE_LA_PODEA} valid`,
          };
        }
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: DE_LA_PODEA + 1 } };
}

/**
 * v45 → v46 (felia 10.4↑y, ADR 0331 §4; numărul v46, dat de sesiunea principală după v45 al podelei): cotele de poziție
 * schimbă doar numărul. Un v45 poate avea, pe o foaie, o cotă cu felul necunoscut atunci `pozitie`, pe care v46 îl folosește:
 * un astfel de document nu e un v45 valid, iar migrarea îl refuză, ca să nu-l facă v46 pe tăcute.
 */
const DE_LA_POZITIE = 45;
function v45v46(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const foi = doc['foi'];
  for (const f of Array.isArray(foi) ? foi : []) {
    if (!ob(f) || !Array.isArray(f['cote'])) continue;
    for (const c of f['cote'] as unknown[]) {
      if (ob(c) && c['fel'] === 'pozitie') {
        return {
          ok: false,
          motiv: `cota v${DE_LA_POZITIE} ${String(c['id'])} de pe foaia ${String(f['id'])} are felul „pozitie”, pe care v${DE_LA_POZITIE + 1} îl folosește: nu e un document v${DE_LA_POZITIE} valid`,
        };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: DE_LA_POZITIE + 1 } };
}

/**
 * v46 → v47 (ADR 0350, felia 20.1↑k; numărul v47, dat de sesiunea principală la alegerea owner-ului din 15.12): stratul
 * reliefului primește `conservativ`; migrarea schimbă doar numărul. Un v46 care are deja `conservativ` pe un strat nu e un v46
 * valid (câmpul ar fi fost ignorat, deci tăiat altfel): migrarea îl refuză, ca să nu-l facă v47 pe tăcute.
 */
const DE_LA_CONSERVATIV = 46;
function v46v47(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p)) continue;
    const stiva: unknown[] = [p['radacina']];
    while (stiva.length > 0) {
      const n = stiva.pop();
      if (!ob(n)) continue;
      const f = n['forma'];
      if (n['tip'] === 'element' && ob(f) && f['tip'] === 'relief' && Array.isArray(f['straturi'])) {
        for (const st of f['straturi'] as unknown[]) {
          if (ob(st) && Object.hasOwn(st, 'conservativ')) {
            return {
              ok: false,
              motiv: `stratul v${DE_LA_CONSERVATIV} ${String(st['id'])} al reliefului ${String(n['id'])} din piesa ${String(p['id'])} are deja \`conservativ\`, pe care v${DE_LA_CONSERVATIV + 1} îl aduce: nu e un document v${DE_LA_CONSERVATIV} valid`,
            };
          }
        }
      }
      if (Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));
    }
  }
  return { ok: true, doc: { ...doc, schema: DE_LA_CONSERVATIV + 1 } };
}

/**
 * v47 → v48 (ADR 0352, felia 20.2↑a; numărul v48, dat de sesiunea principală): decuparea 3D, un profil pe dinafară pe un model
 * 3D sau pe un relief; schimbă doar numărul. La v47 doar finisarea și degroșarea referă un model sau un relief: un v47 cu altă
 * operație pe unul din ele nu e un v47 valid, iar migrarea îl refuză, ca să nu-l facă v48 pe tăcute (ușa v48 l-ar primi).
 */
const DE_LA_DECUPARE = 47;
function v47v48(doc: Brut): ReturnType<Migrare> {
  const ob = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
  const piese = doc['piese'];
  for (const p of Array.isArray(piese) ? piese : []) {
    if (!ob(p) || !Array.isArray(p['operatii'])) continue;
    const pe3d = new Map<unknown, string>(), stiva: unknown[] = [p['radacina']];
    while (stiva.length > 0) {
      const n = stiva.pop();
      if (!ob(n)) continue;
      const f = n['forma'];
      if (n['tip'] === 'element' && ob(f) && (f['tip'] === 'model' || f['tip'] === 'relief')) pe3d.set(n['id'], f['tip'] === 'model' ? 'modelul 3D' : 'relieful');
      if (n['tip'] === 'grup' && Array.isArray(n['copii'])) stiva.push(...(n['copii'] as unknown[]));
    }
    if (pe3d.size === 0) continue;
    for (const o of p['operatii'] as unknown[]) {
      if (!ob(o) || o['tip'] === 'finisare' || o['tip'] === 'degrosare' || !Array.isArray(o['noduri'])) continue;
      const n = (o['noduri'] as unknown[]).find((x) => pe3d.has(x));
      if (n !== undefined) {
        return {
          ok: false,
          motiv: `operația v${DE_LA_DECUPARE} ${String(o['id'])} din piesa ${String(p['id'])} referă ${pe3d.get(n)} ${String(n)}, pe care doar decuparea 3D din v${DE_LA_DECUPARE + 1} îl taie: nu e un document v${DE_LA_DECUPARE} valid`,
        };
      }
    }
  }
  return { ok: true, doc: { ...doc, schema: DE_LA_DECUPARE + 1 } };
}

/**
 * Migrările pure, vN → vN+1. Cheia e versiunea de PLECARE. Lista crește; o migrare scrisă nu se mai schimbă. Fiecare
 * lucrează doar pe forma pe care o promite: v1 → v2 își validează intrarea cu schema v1 înghețată; v2 → v3 … v19 → v20
 * lucrează defensiv, iar schema curentă (care conține toate regulile de dinainte) judecă rezultatul.
 */
export const MIGRARI: Readonly<Record<number, Migrare>> = {
  1: (brut) => {
    const r = v.safeParse(SchemaDocumentV1, brut);
    if (!r.success) return { ok: false, motiv: `documentul v1 nu respectă schema${motivSchema(r.issues)}` };
    // Un câmp necunoscut cu numele unui câmp din v2 s-ar pierde în migrare: refuzat, cu motiv, nu acoperit (ADR 0024).
    for (const k of ['piese', 'foi'] as const) {
      if (Object.hasOwn(brut, k)) return { ok: false, motiv: `documentul v1 are câmpul „${k}”, pe care v2 îl folosește: nu se poate migra fără să-l piardă` };
    }
    const elemente = (brut as unknown as DocumentV1).elemente;
    const ciocnire = elemente.find((e) => Object.hasOwn(e, 'tip'));
    if (ciocnire) return { ok: false, motiv: `elementul v1 ${ciocnire.id} are câmpul „tip”, pe care v2 îl folosește: nu se poate migra fără să-l piardă` };
    return { ok: true, doc: v1v2(brut as unknown as DocumentV1) };
  },
  2: v2v3,
  3: v3v4,
  4: v4v5,
  5: v5v6,
  6: v6v7,
  7: v7v8,
  8: v8v9,
  9: v9v10,
  10: v10v11,
  11: v11v12,
  12: v12v13,
  13: v13v14,
  14: v14v15,
  15: v15v16,
  16: v16v17,
  17: v17v18,
  18: v18v19,
  19: v19v20,
  20: v20v21,
  21: v21v22,
  22: v22v23,
  23: v23v24,
  24: v24v25,
  25: v25v26,
  26: v26v27,
  27: v27v28,
  28: v28v29,
  29: v29v30,
  30: v30v31,
  31: v31v32,
  32: v32v33,
  33: v33v34,
  34: v34v35,
  35: v35v36,
  36: v36v37,
  37: v37v38,
  38: v38v39,
  39: v39v40,
  40: v40v41,
  41: v41v42,
  42: v42v43,
  43: v43v44,
  44: v44v45,
  45: v45v46,
  46: v46v47,
  47: v47v48,
};

