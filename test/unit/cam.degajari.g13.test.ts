/**
 * Felia 10.9↑g-13 (ADR 0032 §5 a; recenziile lui 10.9↑g-12): ρ√2 se adaugă la pragul degajării doar când drumul ei stă de
 * partea deșeului buclei vecine. Intrările unei vecine stau mereu de partea deșeului ei (discul lor iese din regiunea
 * păstrată), deci o degajare de partea cealaltă e despărțită de ele de buclă: distanța e cel puțin pragul fără ρ.
 *
 * Cazul plăcii 2 (Ø6, intrări de rază ρ): o piesă 100 × 60 tăiată pe exterior, cu o gaură 40 × 30 cu dog-bone, la g mm de
 * marginea de jos. Degajările de jos ale găurii stau înăuntrul piesei, de partea păstrată a buclei exterioare: pe g-12 se
 * omiteau (pragul P + ρ√2), deși programul de pe g-11 le tăia cu 2,6–5,1 mm de material. Acum rămân, iar materialul măsurat
 * pe programul exportat (`test/oracles/degajariMasura.ts`), între drumul lor și tot ce taie piesa, cu intrările ei, e ≥ 1 mm.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { incarca } from '../../src/model/incarcare.ts';
import type { Document } from '../../src/model/document.ts';
import { programDinDocument, REGIM_IMPLICIT } from '../../src/cam/job.ts';
import { calculeazaExport } from '../../src/ui/actiuniExportCalcul.ts';
import { textProgram } from '../../src/post/octeti.ts';
import { centreleSubFata, inPlus, materialIntre } from '../oracles/degajariMasura.ts';
import { judecaFoaia } from '../oracles/degajari.ts';
import { regiuneDinDocument } from '../oracles/regiune.ts';

type Liber = Record<string, unknown>;
const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const op = (v: Liber): Liber => ({ sens: 'urcare', urechi: null, rampa: null, intrari: null, colturi: null, ...v });

/** Piesa (exterior, cu intrări) și gaura (interior, dog-bone), amândouă cu Ø6; `piesa` / `gaura`: care operații sunt. */
function document(g: number, rho: number, ce: { piesa: boolean; gaura: boolean; colturi: boolean }): Document {
  const operatii: Liber[] = [];
  if (ce.piesa) operatii.push(op({ id: 'P', tip: 'profil', noduri: ['p'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'exterior', adancime: 12, pas: 6, intrari: { raza: rho } }));
  if (ce.gaura) operatii.push(op({ id: 'G', tip: 'profil', noduri: ['a'], scula: { numar: 1, nume: 'freza plata', diametru: 6 }, latura: 'interior', adancime: 12, pas: 6, intrari: { raza: 3 }, colturi: ce.colturi ? { tip: 'dog-bone' } : null }));
  const d = {
    schema: 47, rev: 0,
    piese: [{
      id: 'x',
      radacina: { tip: 'grup', id: 'r', matrice: { ...I }, copii: [
        { tip: 'element', id: 'p', forma: { tip: 'dreptunghi', latime: 100, inaltime: 60, razaColt: 0 }, matrice: { ...I, e: 20, f: 20 } },
        { tip: 'element', id: 'a', forma: { tip: 'dreptunghi', latime: 40, inaltime: 30, razaColt: 0 }, matrice: { ...I, e: 50, f: 20 + g } },
      ] },
      operatii,
    }],
    foi: [{ id: 'f1', stoc: { latime: 160, inaltime: 120, grosime: 18 }, instante: [{ id: 'i', piesa: 'x', x: 0, y: 0, rotire: 0 }] }],
  };
  const x = incarca(d);
  if (!x.ok) assert.fail(x.motiv);
  return x.doc;
}

/** Verdictele oracolului condițiilor (scris din ADR, nu din aplicație) pe colțurile de jos ale găurii. */
function verdicteOracol(doc: Document, g: number): string[] {
  const reg = regiuneDinDocument(doc as unknown as Parameters<typeof regiuneDinDocument>[0]);
  const j = judecaFoaia(reg, 3, { latime: 160, inaltime: 120 }, new Map());
  const jos = [...j.colturi.values()].flat().filter((x) => Math.abs(x.V.y - (20 + g)) < 0.01);
  assert.equal(jos.length, 2, 'colțurile de jos ale găurii');
  return jos.map((x) => x.verdict);
}

async function centre(d: Document): Promise<readonly (readonly [number, number])[]> {
  const r = await calculeazaExport(d, { origine: 'stanga-jos', z0: 'sus' });
  if (!r.ok) assert.fail(r.motiv);
  return centreleSubFata(textProgram(r.program), 1).get(1) ?? [];
}

test('felia 10.9↑g-13: cazul plăcii 2: degajările găurii, de partea păstrată a buclei piesei, rămân, cu ≥ 1 mm măsurat', { timeout: 120_000 }, async () => {
  const rele: string[] = [];
  for (const [rho, g] of [[3, 3.5], [3, 4], [3, 5], [3, 6], [8, 6], [8, 10], [8, 13]] as const) {
    const d = document(g, rho, { piesa: true, gaura: true, colturi: true });
    const j = programDinDocument(d, REGIM_IMPLICIT, 0, false);
    assert.ok(j.ok, j.ok ? '' : j.motiv);
    if (!j.ok) continue;
    assert.deepEqual(verdicteOracol(d, g), ['da', 'da'], `oracolul, ρ = ${rho}, g = ${g}`);
    const omise = j.avertismente.filter((a) => a.includes('degajarea omisă'));
    if (omise.length) { rele.push(`ρ = ${rho}, g = ${g}: ${omise.join('; ')}`); continue; }
    const deg = inPlus(await centre(d), await centre(document(g, rho, { piesa: true, gaura: true, colturi: false })));
    const piesa = await centre(document(g, rho, { piesa: true, gaura: false, colturi: false }));
    assert.ok(deg.length > 0 && piesa.length > 0, `ρ = ${rho}, g = ${g}: drumurile`);
    const m = materialIntre(deg, 6, piesa, 6).material;
    if (m < 1) rele.push(`ρ = ${rho}, g = ${g}: ${m.toFixed(3)} mm`);
  }
  assert.deepEqual(rele, []);
});
