/**
 * Starea interpretării unei pagini PDF (felia 3.Bx-3): stiva conținutului marcat e una pe toată pagina (un `Do` n-o copiază),
 * iar o formă o lasă cum a găsit-o.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { citestePdf } from '../../src/io/pdf.ts';
import { flux, pagina, pdf } from './ajutor-pdf.ts';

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
  // Do cheamă stiva o dată pe formă; `sh` doar întreabă dacă e ascuns, aproape fără cost.
  const dofuri = `${'/F Do '.repeat(200_000)}${'sh '.repeat(500_000)}`;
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

const verdict = async (b: Buffer): Promise<string> => {
  const r = await citestePdf(b);
  return r.ok ? 'ok' : `${r.cod} ${r.detaliu ?? ''}`.trim();
};

test('o formă goală desenată de un milion de ori trece de buget; de o mie de ori, nu', async () => {
  assert.equal(await verdict(cuForma(`${'/F Do '.repeat(1000)}${LINIE}`, '')), 'ok');
  assert.equal(await verdict(cuForma(`${'/F Do '.repeat(1_100_000)}${LINIE}`, '')), 'plafon decodare');
});

test('operatorii executați intră în buget: o formă de un milion de operatori, repetată', async () => {
  // 2 MB de operatori și un comentariu de 30 MB: octeții singuri (12 × 32 MB) încap în buget, cu operatorii (12 × 16 MB) nu.
  const f = deflateSync(`${'n '.repeat(1_000_000)}\n%${'x'.repeat(30_000_000)}`);
  const cu = (dofuri: number): Buffer => pagina(`${'/F Do '.repeat(dofuri)}${LINIE}`, '/Resources << /XObject << /F 5 0 R >> >>',
    [flux('/Type /XObject /Subtype /Form /BBox [0 0 72 72] /Filter /FlateDecode', f)]);
  assert.equal(await verdict(cu(3)), 'ok');
  assert.equal(await verdict(cu(12)), 'plafon decodare');
});

test('starea grafică: cel mult 100 000 de niveluri; conținutul marcat: 10 000', async () => {
  const q = (n: number): Buffer => cuForma(`${'q '.repeat(n)}${LINIE}`, '');
  const bmc = (n: number): Buffer => cuForma(`${'/T BMC '.repeat(n)}${LINIE}`, '');
  assert.equal(await verdict(q(100_000)), 'ok');
  assert.equal(await verdict(q(100_001)), 'plafon adancime');
  assert.equal(await verdict(bmc(10_000)), 'ok');
  assert.equal(await verdict(bmc(10_001)), 'plafon adancime');
  // Închise, nivelurile nu se adună.
  assert.equal(await verdict(cuForma(`${'q Q /T BMC EMC '.repeat(20_000)}${LINIE}`, '')), 'ok');
});

test('un nivel din altul moștenește: ascuns rămâne ascuns, stratul rămâne al celui de deasupra', async () => {
  const cuStraturi = (oprit: boolean): Buffer => pdf([
    `<< /Type /Catalog /Pages 2 0 R /OCProperties << /OCGs [5 0 R] /D << /OFF [${oprit ? '5 0 R' : ''}] >> >> >>`,
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Contents 4 0 R /Resources << /Properties << /o 5 0 R >> >> >>',
    flux('', `/OC /o BDC /T BMC ${LINIE} EMC ${LINIE} EMC ${LINIE}`),
    '<< /Type /OCG /Name (Strat) >>',
  ]);
  const straturi = async (b: Buffer): Promise<string[]> => {
    const r = await citestePdf(b);
    assert.ok(r.ok);
    return r.cai.map((c) => c.strat ?? '');
  };
  assert.deepEqual(await straturi(cuStraturi(false)), ['Strat', 'Strat', '']);
  assert.deepEqual(await straturi(cuStraturi(true)), ['']);
});
