/**
 * ADR 0034 §3 și §9 (felia 2.7b, sesiune independentă): „documentele fără căi dau aceleași programe, octet cu octet
 * (corpusul și placa 1)”. Amprentele programelor (și ale refuzurilor, cu motivul lor) pe toate corpusurile de lipire ale
 * oracolelor de dinainte: regiunea (2.3a), urechile (2.4), rampa (2.5a), intrările (2.5b), intrările cu rampă (2.5c),
 * degajările (2.6: corpusul CU degajări și cazurile §8 pe 4 montaje), plus placa 1 pe 8 montaje. Măsurate în sesiunea
 * oracolului pe un instantaneu al aplicației de DINAINTE de felia 2.7b (417570d, rulat, necitit), cu aceleași documente
 * (v4–v8; ușa de acum le aduce la v9, doar numărul): trebuie să fie exact cele de acum. Felia 10.9↑g-12 scoate din
 * corpusul degajărilor cele 5 programe schimbate intenționat (amprenta celorlalte 105, socotită pe g-11, unde corpusul întreg
 * avea încă amprenta de pe 417570d). Felia 28.9↑g-7 (ADR 0133, precizarea din 27.12) scoate din corpusurile intrărilor, ale
 * intrărilor cu rampă, ale rampei și ale urechilor cele 6 programe cu o piesă în gaura prin foaie a alteia (`PIESE_IN_GAURI`),
 * schimbate intenționat (piesa din gaură se taie acum întâi); amprenta celorlalte 332, socotită pe 8b5897f85, unde corpusul
 * întreg avea încă amprenta de pe 417570d; cele 6 au proba lor, mai jos. Al șaptelea document cu o piesă în gaură (#275) e
 * refuzat de regiune (două contururi se ating), cu același motiv ca înainte, deci rămâne în amprentă. Felia 28.9↑g-8 (ADR 0133,
 * precizarea din 02.01) scoate încă 28 (`INSULE_G8`): insula din gaura prin foaie a aceleiași piese se taie acum înaintea găurii;
 * amprenta celorlalte 304, socotită pe 83a007ce0 (g-7), unde cele 332 aveau amprenta de pe 417570d; cele 28 au proba lor, mai jos.
 * Familie → [câte programe, sha256 al șirului de sha256 ale programelor, unul pe rând].
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { programulAplicatiei } from './ajutor-lipire.ts';
import { PROGRAME_SCHIMBATE_G12, SCHEMA, sha } from './ajutor-degajari.ts';
import { corpusDegajari, CAZURI_DEG } from '../oracles/degajari.cazuri.ts';
import { corpusIntrariRampa } from '../oracles/intrari-rampa.cazuri.ts';
import { corpusIntrari } from '../oracles/intrari.cazuri.ts';
import { corpusRampa } from '../oracles/rampa.cazuri.ts';
import { corpus } from '../oracles/regiune.cazuri.ts';
import { corpusUrechi } from '../oracles/urechi.cazuri.ts';
import { docPlaca1 } from '../oracles/sens.cazuri.ts';
import { poarta, type ContextPoarta } from '../oracles/poarta.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';
import { gauriCareCuprindO } from '../oracles/gauri.ts';

/**
 * Felia 28.9↑g-7: documentele corpusurilor de lipire (aceleași 338, la aceleași poziții, în intrări, intrări cu rampă, rampă
 * și urechi) în care o piesă stă în gaura prin foaie a alteia (un cerc de Ø40 cu un cerc de Ø20 în el). Socotite pe 8b5897f85
 * (`taieturiFoaie` față de ordinea nouă): doar ele își schimbă programul, iar celelalte 332 rămân octet cu octet (#275 își
 * schimbă ordinea tăieturilor, dar e refuzat de regiune, ca înainte).
 */
const PIESE_IN_GAURI = [103, 111, 123, 127, 131, 254] as const;
const FAMILII_G7 = new Set(['intrariRampa', 'intrari', 'rampa', 'urechi']);
/**
 * Felia 28.9↑g-8: documentele acelorași familii cu o insulă în gaura prin foaie a aceleiași piese (un inel cu un disc în gaura
 * lui, în aceeași piesă), găsite de oracolul pe tăietură (`gauriCareCuprindO`) față de cel pe instanță: cu 28.9↑g-7, insula se
 * tăia după gaură.
 */
const INSULE_G8 = [101, 104, 105, 108, 112, 113, 116, 117, 120, 124, 125, 128, 132, 133, 136, 229, 230, 231, 232, 234, 235, 236, 238, 239, 240, 242, 244, 245] as const;

const AMPRENTE_417570D: Readonly<Record<string, readonly [number, string]>> = {
  degajari: [105, '4091a32443804df70418c04d73bcd12e8f53a551ba28b53e8ac8741c808b2dbe'],
  cazuriDeg: [104, 'ab9440463e1eeba9b65d4951b2cee9ba163aaadc73081c896015691371743edd'],
  intrariRampa: [304, 'd6f2337db81ab5549cb4cd3661216e527e59582b2012e3cdf6b233844a75a1ab'],
  intrari: [304, '8df49789ce7c740034a7467762032431358a3dde6edad028d8ecc0ee33dfd5fd'],
  rampa: [304, '0dd8fa5b6730f835c1bdec2b66b67a3dcd425a786c840002c76306de5c6c9bc1'],
  regiune: [338, '227429f295ba43b5bd9406103bf2269560405febbfb2e003182ef51ea27e0505'],
  urechi: [304, 'd8d046a9334bfe734611c5f571943cef5dfb8290500476854086688dd1fcb858'],
  placa1: [8, 'f155588b22f87b4941455e2598380415ccc7fc1f5a0c4a9f13d47a84c28c56e8'],
};

const ORIGINI = ['stanga-jos', 'dreapta-jos', 'dreapta-sus', 'stanga-sus'] as const;

test('lipire: programele documentelor fără căi (toate corpusurile de lipire 2.3a–2.6 și placa 1) sunt, octet cu octet, cele ale aplicației de dinainte de felia 2.7b (417570d)', { skip: SCHEMA >= 9 ? false : `aplicația e pe schema ${SCHEMA}` }, async () => {
  const fam: Record<string, string[]> = {};
  let trecute = 0;
  const pune = async (f: string, doc: unknown, origine: (typeof ORIGINI)[number] | 'centru', z0: 'sus' | 'jos', k = -1): Promise<void> => {
    if (FAMILII_G7.has(f) && ([...PIESE_IN_GAURI, ...INSULE_G8] as readonly number[]).includes(k)) return;
    const r = await programulAplicatiei(doc as never, { origine, z0 });
    if (r.ok) trecute++;
    (fam[f] ??= []).push(sha(r.ok ? r.text : `REFUZ: ${r.motiv}`));
  };
  // Felia 10.9↑g-12: programele schimbate intenționat (colțuri omise acum) au proba lor (`cam.degajari.g12.corpus.test.ts`).
  for (const [k, c] of corpusDegajari(0x2600, 110).entries()) if (!PROGRAME_SCHIMBATE_G12.includes(k)) await pune('degajari', c.doc, c.origine, c.z0);
  for (const c of CAZURI_DEG) for (const [k, o] of ORIGINI.entries()) await pune('cazuriDeg', c.doc, o, k % 2 ? 'jos' : 'sus');
  for (const [k, c] of corpusIntrariRampa().entries()) await pune('intrariRampa', c.doc, c.origine, c.z0, k);
  for (const [k, c] of corpusIntrari().entries()) await pune('intrari', c.doc, c.origine, c.z0, k);
  for (const [k, c] of corpusRampa().entries()) await pune('rampa', c.doc, c.origine, c.z0, k);
  for (const c of corpus()) await pune('regiune', c.doc, c.origine, c.z0);
  for (const [k, c] of corpusUrechi().entries()) await pune('urechi', c.doc, c.origine, c.z0, k);
  for (const o of ORIGINI) for (const z0 of ['sus', 'jos'] as const) await pune('placa1', docPlaca1(), o, z0);
  const rele: string[] = [];
  for (const [f, [n, h]] of Object.entries(AMPRENTE_417570D)) {
    const x = fam[f] ?? [];
    const acum = sha(x.join('\n'));
    if (x.length !== n || acum !== h) rele.push(`${f}: ${x.length} programe, amprenta ${acum}; înainte ${n}, ${h}`);
  }
  assert.deepEqual(rele, []);
  assert.ok(trecute > 1000, `${trecute} programe (restul, refuzuri cu același motiv)`);
});

/**
 * Felia 28.9↑g-7: programele celor 6 documente scoase mai sus. Fiecare are o piesă în gaura prin foaie a alteia (judecat de
 * oracol, `gauriCareCuprindO`, pe regiunea documentului), eticheta piesei din gaură vine înaintea găurii care o cuprinde, iar
 * poarta (invarianta 15) nu găsește nicio piesă tăiată după gaura ei. Amprentele lor pe 8b5897f85 (ordinea de dinainte):
 * intrări cu rampă 5c54d7a5…, intrări 6c2430c0…, rampă 8e1d273a…, urechi 677dd2b6…; acum se schimbă toate.
 */
const AMPRENTE_G7: Readonly<Record<string, string>> = {
  intrariRampa: 'dbaa9cfeb537c97e87499f4b4eb7c64c79cc14021381ecdcd56569c387664479',
  intrari: '0058e78407909a2e8019b61bccc2c9930bcd76018ef2e3127305d1925d44e1c9',
  rampa: 'a836b2ea2e32424a5146066e0b00fcbf838bfe3f1aac1ae3405a463fae0086eb',
  urechi: 'c91e9127205d5543e1739717a38cb51cb20bce9c20fdb1b9e51fe011ab16738b',
};

test('felia 28.9↑g-7: în cele 6 documente cu o piesă în gaura prin foaie a alteia, piesa din gaură se taie înaintea găurii (etichetele din program, poarta 15)', { skip: SCHEMA >= 9 ? false : `aplicația e pe schema ${SCHEMA}` }, async () => {
  type Caz = { readonly doc: Parameters<typeof regiuneDinDocument>[0]; readonly origine: (typeof ORIGINI)[number]; readonly z0: 'sus' | 'jos'; readonly diametru?: number };
  const familii: Record<string, () => readonly Caz[]> = {
    intrariRampa: () => corpusIntrariRampa() as unknown as Caz[], intrari: () => corpusIntrari() as unknown as Caz[],
    rampa: () => corpusRampa() as unknown as Caz[], urechi: () => corpusUrechi() as unknown as Caz[],
  };
  const rele: string[] = [];
  for (const [f, gen] of Object.entries(familii)) {
    const toate = gen();
    const hs: string[] = [];
    for (const k of PIESE_IN_GAURI) {
      const c = toate[k]!;
      const r = await programulAplicatiei(c.doc as never, { origine: c.origine, z0: c.z0 });
      hs.push(sha(r.ok ? r.text : `REFUZ: ${r.motiv}`));
      if (!r.ok) { rele.push(`${f} #${k}: refuz ${r.motiv}`); continue; }
      const reg = regiuneDinDocument(c.doc);
      const stoc = c.doc.foi[0]!.stoc;
      const cuprind = gauriCareCuprindO(reg, stoc.grosime);
      if (cuprind.size === 0) rele.push(`${f} #${k}: oracolul nu vede nicio piesă într-o gaură`);
      const linii = r.text.split('\n');
      const linii_ = (id: string): number[] => linii.flatMap((l, i) => (l.startsWith(`(${id}: `) ? [i] : []));
      // Toate etichetele tăieturii din gaură, înaintea primei etichete a găurii (felia 28.9↑g-8: nu doar începutul piesei).
      for (const [id, gauri] of cuprind) for (const g of gauri) {
        const a = linii_(id), b = linii_(g.idLume);
        if (a.length === 0 || b.length === 0 || Math.max(...a) > Math.min(...b)) rele.push(`${f} #${k}: ${id} (liniile ${a.join(', ')}) nu se taie înaintea găurii ${g.idLume} (linia ${b[0] ?? -1})`);
      }
      const pas = Math.max(...c.doc.piese.flatMap((p) => p.operatii.map((o) => o.pas)));
      const ctx: ContextPoarta = {
        foaie: { latime: stoc.latime, inaltime: stoc.inaltime, grosime: stoc.grosime }, origine: c.origine, z0: c.z0,
        diametruScula: c.diametru ?? 3.175, pas, supracursa: 0, asteptareAx: 3, regiune: reg,
      };
      for (const v of poarta(r.text, ctx).filter((i) => i.invarianta === 15)) rele.push(`${f} #${k}: ${v.mesaj}`);
    }
    if (sha(hs.join('\n')) !== AMPRENTE_G7[f]) rele.push(`${f}: amprenta celor 6, ${sha(hs.join('\n'))}`);
  }
  assert.deepEqual(rele, []);
});

/**
 * Felia 28.9↑g-8: programele celor 28 de documente cu o insulă în gaura aceleiași piese (`INSULE_G8`). Amprentele lor pe
 * 83a007ce0 (g-7, insula tăiată după gaură): intrări cu rampă b8a33d71…, intrări 7600d0c7…, rampă 0e27230c…, urechi bc5c558a…;
 * acum se schimbă toate.
 */
const AMPRENTE_G8: Readonly<Record<string, string>> = {
  intrariRampa: '94b2f7353e7877961d9e93a100417d9e2655875c7f1bf5079f9a666dfaa48336',
  intrari: '3c2e56288433c1b0a8e2022d68a7f1998991d99550a6a4712056574763367b91',
  rampa: 'cc9940b039e44e110e83500465f68a7a2cd1beced40eb6224b2b0feb491fc3ce',
  urechi: '2e4bf752d96daf3ae61bf4e907b3dff69515e03294144e0086d7d56da6c8ba80',
};

test('felia 28.9↑g-8: în cele 28 de documente cu o insulă în gaura prin foaie a aceleiași piese, insula se taie înaintea găurii (etichetele din program, poarta 15)', { skip: SCHEMA >= 9 ? false : `aplicația e pe schema ${SCHEMA}` }, async () => {
  type Caz = { readonly doc: Parameters<typeof regiuneDinDocument>[0]; readonly origine: (typeof ORIGINI)[number]; readonly z0: 'sus' | 'jos'; readonly diametru?: number };
  const familii: Record<string, () => readonly Caz[]> = {
    intrariRampa: () => corpusIntrariRampa() as unknown as Caz[], intrari: () => corpusIntrari() as unknown as Caz[],
    rampa: () => corpusRampa() as unknown as Caz[], urechi: () => corpusUrechi() as unknown as Caz[],
  };
  const rele: string[] = [];
  for (const [f, gen] of Object.entries(familii)) {
    const toate = gen();
    const hs: string[] = [];
    let refuzate = 0;
    for (const k of INSULE_G8) {
      const c = toate[k]!;
      const r = await programulAplicatiei(c.doc as never, { origine: c.origine, z0: c.z0 });
      hs.push(sha(r.ok ? r.text : `REFUZ: ${r.motiv}`));
      // Un refuz e doar al geometriei, ca pe 83a007ce0 (insula prea aproape de gaură pentru freză; raza intrării prea mică pentru
      // rampă), nu al ordinii; care pereche se spune întâi urmează ordinea.
      if (!r.ok) {
        if (/^regiunea păstrată: tăietura lui \S+ intră în piesa \S+ cu |: raza intrării de \S+ mm e prea mică pentru rampă/.test(r.motiv)) refuzate++;
        else rele.push(`${f} #${k}: refuz ${r.motiv}`);
        continue;
      }
      const reg = regiuneDinDocument(c.doc);
      const stoc = c.doc.foi[0]!.stoc;
      const cuprind = gauriCareCuprindO(reg, stoc.grosime);
      if (cuprind.size === 0) rele.push(`${f} #${k}: oracolul nu vede nicio piesă într-o gaură`);
      const linii = r.text.split('\n');
      const linii_ = (id: string): number[] => linii.flatMap((l, i) => (l.startsWith(`(${id}: `) ? [i] : []));
      // Toate etichetele tăieturii din gaură, înaintea primei etichete a găurii (felia 28.9↑g-8: nu doar începutul piesei).
      for (const [id, gauri] of cuprind) for (const g of gauri) {
        const a = linii_(id), b = linii_(g.idLume);
        if (a.length === 0 || b.length === 0 || Math.max(...a) > Math.min(...b)) rele.push(`${f} #${k}: ${id} (liniile ${a.join(', ')}) nu se taie înaintea găurii ${g.idLume} (linia ${b[0] ?? -1})`);
      }
      const pas = Math.max(...c.doc.piese.flatMap((p) => p.operatii.map((o) => o.pas)));
      const ctx: ContextPoarta = {
        foaie: { latime: stoc.latime, inaltime: stoc.inaltime, grosime: stoc.grosime }, origine: c.origine, z0: c.z0,
        diametruScula: c.diametru ?? 3.175, pas, supracursa: 0, asteptareAx: 3, regiune: reg,
      };
      for (const v of poarta(r.text, ctx).filter((i) => i.invarianta === 15)) rele.push(`${f} #${k}: ${v.mesaj}`);
    }
    if (sha(hs.join('\n')) !== AMPRENTE_G8[f]) rele.push(`${f}: amprenta celor 28, ${sha(hs.join('\n'))}`);
    // Aceleași refuzuri ca pe 83a007ce0: 15 din 28 (16 la intrările cu rampă, cu raza intrării prea mică la #133).
    if (refuzate !== (f === 'intrariRampa' ? 16 : 15)) rele.push(`${f}: ${refuzate} refuzuri`);
  }
  assert.deepEqual(rele, []);
});
