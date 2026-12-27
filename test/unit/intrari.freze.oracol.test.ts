/**
 * Felia 10.9↑g-7 (ADR 0030 §3 c): corpusul intrărilor pe foi cu două freze. Pe fiecare tăietură cu intrări, alegerea
 * aplicației (p₀, ρ) e una dintre cele acceptate de oracol, cu lumea în care fiecare buclă vecină are traseul și
 * diametrul frezei ei (`lumea()` din `TaieturaDoc.diametre`), iar tăietura judecată raza ei. Așa, regula nouă
 * (pragul (D + D_buclei) / 2 + 1) e judecată pe programe reale, în ambele sensuri (freza subțire lângă cea groasă și
 * invers), nu doar în lumea scrisă de mână din `cam.intrari.freze.test.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citeste, type Punct3 } from '../oracles/gcode.ts';
import { laDocument } from '../oracles/poarta.ts';
import { citesteEticheta, regiuneDinDocument, verificaEticheta, type Regiune } from '../oracles/regiune.ts';
import type { EtichetaActiva, P2 } from '../oracles/sens.ts';
import { lanturile } from '../oracles/rampa.ts';
import {
  alegerileAcceptate, buclaAnalitica, candidatii, desparte, dinVarful0, incapeTot, lumea, parteDeseu, TOL_CANDIDAT, type Alegere,
} from '../oracles/intrari.ts';
import { textProgram } from '../../src/post/octeti.ts';
import type { Document } from '../../src/model/document.ts';
import { docDin, ID } from './ajutor-document.ts';

const STOC = { latime: 140, inaltime: 100, grosime: 12 } as const;
const MONTAJ = { foaie: STOC, origine: 'stanga-jos' as const, z0: 'sus' as const };
const dist = (p: P2, q: P2): number => Math.hypot(p.x - q.x, p.y - q.y);

/** A (30 × 60 la (2; 20)) cu `dA`, B (30 × 60 la (xB; 20)) cu `dB`; amândouă pe exterior, cu urechi și intrări (raza 3). */
function documentul(dA: number, dB: number, xB: number, cuIntrari: boolean): Document {
  const d = docDin(STOC,
    { id: 'A', forma: { tip: 'dreptunghi', latime: 30, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: 2, f: 20 } },
    { id: 'B', forma: { tip: 'dreptunghi', latime: 30, inaltime: 60, razaColt: 0 }, matrice: { ...ID, e: xB, f: 20 } });
  const op = (D: number, numar: number) => ({
    latura: 'exterior' as const, adancime: 12, pas: 6, urechi: { numar: 2, latime: Math.max(8, D + 4), grosime: 2 },
    intrari: cuIntrari ? { raza: 3 } : null, scula: { numar, diametru: D },
  });
  return {
    ...d,
    piese: d.piese.map((p) => ({
      ...p,
      operatii: p.operatii.map((o) => {
        const x = p.id === 'A' ? op(dA, 1) : op(dB, dA === dB ? 1 : 2);
        return { ...o, ...x, scula: { ...o.scula, ...x.scula } };
      }),
    })),
  };
}

async function program(doc: Document): Promise<string | null> {
  const { calculeazaExport } = await import('../../src/ui/actiuniExportCalcul.ts');
  type Optiuni = Parameters<typeof calculeazaExport>[1];
  let r = await calculeazaExport(doc as Parameters<typeof calculeazaExport>[0], { origine: MONTAJ.origine, z0: MONTAJ.z0 } as Optiuni);
  if (!r.ok && 'cereConfirmare' in r && r.cereConfirmare) {
    r = await calculeazaExport(doc as Parameters<typeof calculeazaExport>[0], { origine: MONTAJ.origine, z0: MONTAJ.z0, confirmareIesire: r.cereConfirmare } as Optiuni);
  }
  return r.ok ? textProgram(r.program) : null;
}

function etichetele(text: string, reg: Regiune): EtichetaActiva[] {
  return citeste(text).comentarii.flatMap((c) => {
    const et = citesteEticheta(c.text);
    if (et === null) return [];
    return [{ linia: c.linia, eticheta: et !== 'stricata' && c.singur && !verificaEticheta(reg, et) ? et : null }];
  });
}

function trecerile(text: string, reg: Regiune): Array<{ readonly id: string; readonly latura: string; readonly t: ReturnType<typeof desparte> }> {
  const laDoc = (q: Punct3): Punct3 => laDocument(q, MONTAJ);
  const et = etichetele(text, reg);
  return lanturile(citeste(text).evenimente, et.map((e) => e.linia), laDoc).flatMap((l) => {
    const e = l.eticheta >= 0 ? et[l.eticheta]?.eticheta : null;
    return e ? [{ id: e.idLume, latura: e.latura, t: desparte(l.pasi) }] : [];
  });
}

test('felia 10.9↑g-7: pe foi cu Ø3, Ø6 și Ø12 amestecate, alegerea intrării e una acceptată de oracolul cu D pe buclă (ambele sensuri)', async () => {
  const DIAMETRE = [3, 6, 12] as const;
  const rele: string[] = [];
  let judecate = 0, amestecate = 0, mutate = 0;
  for (const dA of DIAMETRE) for (const dB of DIAMETRE) {
    // Golul dintre urme: de la (dA + dB) / 2 + 0,5 (sub el fantele se ating, iar exportul refuză foaia), cu pasul 0,7,
    // până la 14 mm peste, deci și sub, și peste pragul (D + D_buclei) / 2 + 1 + 3 al semicercului (raza 3).
    const start = (dA + dB) / 2 + 0.5;
    for (let gol = start; gol <= start + 14; gol += 0.7) {
      const xB = 32 + dA / 2 + gol + dB / 2;
      const text = await program(documentul(dA, dB, xB, true));
      const fara = await program(documentul(dA, dB, xB, false));
      if (text === null || fara === null) { rele.push(`Ø${dA} / Ø${dB}, golul ${gol.toFixed(1)}: refuzat`); continue; }
      const doc = documentul(dA, dB, xB, true);
      const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
      const v0 = new Map<string, P2>();
      for (const { id, t } of trecerile(fara, reg)) if (!v0.has(id) && t.p0) v0.set(id, t.p0);
      const vazute = new Set<string>();
      for (const { id, latura, t } of trecerile(text, reg)) {
        if (latura !== 'exterior' || vazute.has(id)) continue;
        vazute.add(id);
        const i = reg.inele.findIndex((q) => q.idLume === id);
        const tai = reg.taieturi.get(id)!;
        const D = tai.diametre?.get('exterior')?.[0];
        const sens = tai.sensuri.get('exterior')?.[0];
        const varf = v0.get(id);
        if (i < 0 || D === undefined || !sens || !varf) { rele.push(`${id}: fără inel, diametru, sens sau vârf 0`); continue; }
        const b = buclaAnalitica(reg, i, 'exterior', D / 2, sens);
        if (!b) { rele.push(`${id}: fără buclă analitică`); continue; }
        const lume = lumea(reg, STOC, D);
        const vecina = lume.urechite.find((u) => u.id !== id);
        if (vecina?.D !== (id === 'A/A' ? dB : dA)) rele.push(`${id}: lumea nu pune D-ul vecinei (${vecina?.D})`);
        const proprii = tai.urechi?.get('exterior')?.[0] ?? null;
        const judeca = (a: Parameters<typeof incapeTot>[2]) => incapeTot(reg, i, a, D / 2, lume, b, id, 'exterior', proprii !== null, proprii).verdict;
        const acc: Alegere[] = alegerileAcceptate(judeca, 3, parteDeseu(sens), candidatii(dinVarful0(b, varf).bucla, 'mers'));
        const aplicatia = t.intrare.length ? { p0: t.p0!, rho: Math.hypot(t.intrare[0]!.c!.x - t.p0!.x, t.intrare[0]!.c!.y - t.p0!.y) } : null;
        const potriveste = (a: Alegere): boolean => (a === null ? aplicatia === null
          : aplicatia !== null && dist(a.p0, aplicatia.p0) <= TOL_CANDIDAT && Math.abs(a.rho - aplicatia.rho) <= 0.003);
        judecate++;
        if (dA !== dB) amestecate++;
        if (aplicatia && dist(aplicatia.p0, varf) > TOL_CANDIDAT) mutate++;
        if (!acc.some(potriveste)) {
          rele.push(`Ø${dA} / Ø${dB}, golul ${gol.toFixed(1)}, ${id}: aplicația alege ${aplicatia ? `(${aplicatia.p0.x.toFixed(3)}, ${aplicatia.p0.y.toFixed(3)}), ρ ${aplicatia.rho.toFixed(3)}` : 'fără intrări'}; oracolul acceptă ${JSON.stringify(acc.map((a) => (a ? [a.p0, a.rho] : null)))}`);
        }
      }
    }
  }
  console.log(`intrări pe două freze: ${judecate} tăieturi judecate, ${amestecate} cu freze diferite, ${mutate} cu intrarea mutată de pe vârful 0`);
  assert.deepEqual(rele, []);
  assert.ok(judecate >= 300 && amestecate >= 200 && mutate >= 20, `${judecate} judecate, ${amestecate} amestecate, ${mutate} mutate`);
});
