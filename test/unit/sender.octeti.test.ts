/**
 * Senderul pe octeți (felia 18.1↑h-16, ADR 0324): încărcarea nu mai face textul întreg și câte un obiect pe linie, ci ține
 * octeții, începutul fiecărei linii și barierele, doar unde sunt. Pe orice program, refuzul (codul și linia), amprenta, WCS-ul,
 * numărul liniilor și fiecare linie (textul, costul, barierele) sunt exact cele ale încărcării de dinainte
 * (`ajutor-sender-vechi.ts`, copiată neschimbată): plăcile, programele postului cu bariere și texte scrise la întâmplare, cu
 * `\r`, octeți peste 0x7F, linii lungi, comentarii cu `M`, mișcări înaintea WCS-ului, fără capăt la sfârșit.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { barieraLinie, costLinie, grupBariere, incarcaProgram, sculaLaOprire, textLinie, type RezultatIncarcare } from '../../src/machine/program.ts';
import { incarcaProgramVechi, type RezultatVechi } from './ajutor-sender-vechi.ts';

const PLACI = readdirSync('test/placi').flatMap((d) => readdirSync(`test/placi/${d}`).filter((f) => f.endsWith('.nc')).map((f) => `test/placi/${d}/${f}`));

function laFel(n: RezultatIncarcare, v: RezultatVechi, ce: string): void {
  if (!v.ok) {
    assert.deepEqual(n, v, ce);
    return;
  }
  assert.ok(n.ok, `${ce}: ${n.ok ? '' : `${n.cod} ${n.linie}`}`);
  const p = n.program, q = v.program;
  assert.equal(p.sha256, q.sha256, ce);
  assert.equal(p.wcs, q.wcs, ce);
  assert.equal(p.octeti, q.octeti, `${ce}: aceiași octeți, fără copie`);
  assert.equal(p.numar, q.linii.length, ce);
  for (let i = 0; i < q.linii.length; i++) {
    const l = q.linii[i]!;
    assert.equal(textLinie(p, i), l.text, `${ce}, linia ${i}`);
    assert.equal(costLinie(p, i), l.cost, `${ce}, linia ${i}`);
    assert.deepEqual(barieraLinie(p, i), l.bariera, `${ce}, linia ${i}`);
  }
}

async function compara(octeti: Uint8Array, ce: string): Promise<void> {
  for (const sursa of ['export', 'fisier'] as const) {
    laFel(await incarcaProgram(octeti, { sursa }), await incarcaProgramVechi(octeti, { sursa }), `${ce} (${sursa})`);
  }
  const bun = await incarcaProgramVechi(octeti, { sursa: 'export' });
  if (bun.ok) {
    laFel(await incarcaProgram(octeti, { sursa: 'export', sha256: bun.program.sha256 }),
      await incarcaProgramVechi(octeti, { sursa: 'export', sha256: bun.program.sha256 }), `${ce} (amprenta bună)`);
    laFel(await incarcaProgram(octeti, { sursa: 'export', sha256: '0'.repeat(64) }),
      await incarcaProgramVechi(octeti, { sursa: 'export', sha256: '0'.repeat(64) }), `${ce} (amprenta greșită)`);
  }
}

const ascii = (t: string): Uint8Array => Uint8Array.from(t, (c) => c.charCodeAt(0));

test('plăcile: încărcarea pe octeți dă exact liniile, costurile, barierele și amprenta de dinainte', async () => {
  assert.ok(PLACI.length >= 20, `${PLACI.length} plăci`);
  for (const f of PLACI) await compara(new Uint8Array(readFileSync(f)), f);
});

test('textele scrise de mână: refuzurile (gol, fără capăt, octet peste 0x7F, chiar 0x80, \\r, linie lungă, M6 străin, fără WCS) și barierele, ca înainte', async () => {
  const T = [
    '', 'G54\n', 'G54', 'G54\nG1 X1', '\n', '\n\n',
    'G90 G21\nG54\nG0 X1\nM0\n(c)\nT2 M6\nM3 S1000\nG1 X2\nM30\n',
    'G0 X1\nG54\n', 'G21\n(G54)\nG1 X1\n', 'G21\n; G55\nG56\nX1\n', 'g55\nx1\n', 'G54.1\nX1\n', 'G59\nG1Z-1\n',
    'G54\nM6\n', 'G54\n(M6)\nm6\nM06\nM600\nM6.1\nM01 M1 m0\n', 'G54\nT1M6\n', 'M6\nG54\n',
    `G54\n${'X'.repeat(70)}\n`, `G54\n${'X'.repeat(71)}\n`, 'G54\nX1\r\n', 'G54\r\nX1\n',
    'G54\nX1\n\xff\n', 'G54\nX1\x80\n', 'G54\nX1\x7f\n', 'G54\n(\xc3\xa2)\n', 'G54\nX1\r\xff\n', `G54\n\xff${'X'.repeat(80)}\n`,
    'G54\nG1 X1\nG1 X2', 'G4 P1\nG54\n', 'S1000\nG54\n', 'F100\nG54\n', 'G17 G20\nG54\n', 'G00\nG54\n', 'G3.5\nG54\n',
    'G54\n?\n!\n~\n',
  ];
  for (const t of T) await compara(ascii(t), JSON.stringify(t));
});

test('programe la întâmplare (din sămânță): aceleași refuzuri și aceleași linii, pe 3 000 de programe', async () => {
  let s = 20261212;
  const r = (n: number): number => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s % n; };
  const BUCATI = ['G54', 'G55', 'G1 X1', 'X.5', 'Y-2', 'Z.1', 'M0', 'm1', 'M6', 'T3 M6', 'M06', '(M0)', '; M6', 'M3 S1000', 'M5',
    '(scula T2 freza plata D3.000)', '(SCHIMBA SCULA: T4 x, apoi zero Z)', '', '(a)', 'G4 P1', 'G0 Z5', 'F600', '%', 'M30', 'G21 G90'];
  for (let k = 0; k < 3000; k++) {
    const n = 1 + r(30);
    const linii: string[] = [];
    if (r(4) > 0) linii.push(r(2) ? 'G54' : 'G21 G90 G54');
    for (let i = 0; i < n; i++) {
      let l = BUCATI[r(BUCATI.length)]!;
      const x = r(100);
      if (x === 0) l += '\r';
      else if (x === 1) l += '\xc4';
      else if (x === 2) l += ' '.repeat(70);
      linii.push(l);
    }
    const t = linii.join('\n') + (r(20) === 0 ? '' : '\n');
    await compara(ascii(t), `programul ${k}: ${JSON.stringify(t)}`);
  }
});

test('grupul barierelor și scula la oprire, pe octeți, ca pe liniile de dinainte', async () => {
  const t = 'G90 G21\nG54\nG0 X1\nM0\n(c)\n\n(scula T2 freza plata D3.000)\nT2 M6\nM3 S1000\nG1 X2\nM1\nX3\nM0\n;\nM6\nX4\nM30\n';
  const r = await incarcaProgram(ascii(t), { sursa: 'export' });
  assert.ok(r.ok);
  const p = r.program;
  assert.deepEqual(grupBariere(p, 3), { ultima: 7, m6: true });
  assert.deepEqual(grupBariere(p, 10), { ultima: 10, m6: false });
  assert.deepEqual(grupBariere(p, 12), { ultima: 14, m6: true });
  assert.equal(sculaLaOprire(p, 3, 7), 'T2 freza plata D3.000');
  assert.equal(sculaLaOprire(p, 10, 10), null);
  assert.equal(barieraLinie(p, 0), null);
  assert.deepEqual(barieraLinie(p, 7), ['M6']);
  assert.equal(textLinie(p, 6), '(scula T2 freza plata D3.000)');
  assert.equal(costLinie(p, 6), 30);
});
