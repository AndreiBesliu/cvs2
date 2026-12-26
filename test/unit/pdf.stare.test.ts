/**
 * Starea interpretării unei pagini PDF (felia 3.Bx-3): stiva conținutului marcat e una pe toată pagina (un `Do` n-o copiază),
 * iar o formă o lasă cum a găsit-o.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { citestePdf } from '../../src/io/pdf.ts';
import { flux, pagina } from './ajutor-pdf.ts';

const forma = (continut: string): Buffer => flux('/Type /XObject /Subtype /Form /BBox [0 0 72 72]', continut);
const cuForma = (continut: string, f: string): Buffer => pagina(continut, '/Resources << /XObject << /F 5 0 R >> >>', [forma(f)]);
const LINIE = '0 0 m 10 10 l S';

async function cai(b: Buffer): Promise<number> {
  const r = await citestePdf(b);
  assert.ok(r.ok, r.ok ? '' : `${r.cod} ${r.detaliu}`);
  return r.cai.length;
}

test('o formă nu scoate din conținutul marcat al paginii și nu lasă nimic în el', async () => {
  // Ascuns de pagină: forma cu EMC în plus nu-l poate dezvălui; un BMC neînchis al formei nu rămâne după ea.
  const ocg = '/Resources << /XObject << /F 5 0 R >> /Properties << /o 6 0 R >> >>';
  const b = pagina(`/OC /o BDC /F Do ${LINIE} EMC /F Do ${LINIE}`, ocg,
    [forma(`EMC EMC ${LINIE} BMC`), '<< /Type /OCG /Name (Ascuns) >>']);
  const r = await citestePdf(b);
  assert.ok(r.ok);
  // Fără OCProperties stratul nu e oprit: toate cele patru linii se văd, fiecare cu stratul ei.
  assert.deepEqual(r.cai.map((c) => c.strat ?? ''), ['Ascuns', 'Ascuns', '', '']);
});

test('10 000 de niveluri marcate nu scumpesc fiecare Do', async () => {
  const dofuri = '/F Do '.repeat(200_000);
  const masoara = async (marcaje: number): Promise<number> => {
    const b = cuForma(`${'/T BMC '.repeat(marcaje)}${dofuri}${LINIE}`, '');
    let best = Infinity;
    for (let k = 0; k < 2; k++) {
      const t = performance.now();
      assert.equal(await cai(b), 1);
      best = Math.min(best, performance.now() - t);
    }
    return best;
  };
  // Copiată la fiecare Do, stiva de 10 000 face 2 miliarde de elemente.
  const fara = await masoara(0), cu = await masoara(9_999);
  assert.ok(cu < 4 * fara + 1000, `${cu.toFixed(0)} ms față de ${fara.toFixed(0)} ms`);
});
