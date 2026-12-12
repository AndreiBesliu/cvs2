/**
 * Senderul pe milioane de linii (felia 18.1↑h-16, ADR 0324, pasul al doilea, punctul 5): programul încărcat pe octeți trece prin
 * flux la emulatorul GRBL, exact (octet cu octet, prin amprenta celor primite), fără pierderi, cu suma ținută de sender
 * niciodată peste 128 și bufferul plin, terminat în origine. Încărcarea ține doar octeții, începutul fiecărei linii (4 octeți) și
 * barierele. 1 M de linii rulează în rapid; 10 M și 20 M doar în complet (`CNCVS2_COMPLET=1`, pus de `complet.yml` pe pasul
 * „Nivelul rapid”): ~4 minute. În CI, în afara unei felii a rapidului, fără variabilă, proba cade (`probeleMari`).
 * Plafonul programului (2 000 000 de linii) nu se schimbă aici: proba e a senderului, înaintea unui ADR care l-ar urca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { EmulatorGrbl } from '../../src/machine/emulator.ts';
import { fluxNou, pas } from '../../src/machine/flux.ts';
import { incarcaProgram } from '../../src/machine/program.ts';
import { ruleaza } from './ajutor-sender.ts';

const ANTET = 'G90 G17 G21 G94\nG54\nG91\nG1F500\n';
/** Zece linii care se întorc în origine (incrementale), cu o linie goală și un comentariu. */
const MODEL = ['X.1', 'X-.1', 'G1X0.1', 'G1 X-0.100', '', '(a)', 'Y.05', 'Y-.05', 'G1Z.01', 'G1Z-.01'];
const TIMP_REAL = new Set([0x3f, 0x21, 0x7e, 0x18, 0x85]);

/** Octeții programului, făcuți direct (fără un șir de milioane de linii): antetul și blocul de zece linii, de `n / 10` ori. */
function programDe(n: number): Uint8Array {
  const antet = new TextEncoder().encode(ANTET), bloc = new TextEncoder().encode(`${MODEL.join('\n')}\n`);
  const o = new Uint8Array(antet.length + bloc.length * (n / 10));
  o.set(antet, 0);
  for (let k = 0, la = antet.length; k < n / 10; k++, la += bloc.length) o.set(bloc, la);
  return o;
}

async function proba(n: number): Promise<void> {
  const octeti = programDe(n);
  const r = await incarcaProgram(octeti, { sursa: 'export' });
  assert.ok(r.ok, r.ok ? '' : `${r.cod} la linia ${r.linie}`);
  const p = r.program;
  assert.equal(p.numar, n + 4);
  assert.equal(p.octeti, octeti, 'aceiași octeți, fără copie');
  assert.equal(p.inceputuri.byteLength, 4 * (n + 5), 'patru octeți pe linie, plus capătul');
  assert.equal(p.bariere.size, 0);
  assert.equal(p.sha256, createHash('sha256').update(octeti).digest('hex'));

  const emu = new EmulatorGrbl(undefined, { jurnal: false });
  const primit = createHash('sha256');
  const scrie = emu.scrie.bind(emu);
  emu.scrie = (d) => {
    const b = typeof d === 'string' ? Uint8Array.from(d, (c) => c.charCodeAt(0)) : d;
    primit.update(b.filter((x) => !TIMP_REAL.has(x)));
    scrie(d);
  };
  const s = ruleaza(emu, pas(fluxNou(), { tip: 'incarca', program: p }).stare, { evenimente: [{ la: 0, e: { tip: 'start' } }], pasMs: 50, timpMaxim: 10 * n + 60_000 });
  assert.equal(s.stare.faza, 'terminat');
  assert.deepEqual(s.stare.erori, []);
  assert.equal(emu.contoare.pierduti, 0);
  assert.equal(emu.contoare.linii, n + 4);
  assert.ok(s.sumaMaxima <= 128, `suma ${s.sumaMaxima}`);
  assert.ok(emu.contoare.varfRx >= 120 && emu.contoare.varfRx <= 128, `vârful bufferului ${emu.contoare.varfRx}`);
  assert.equal(primit.digest('hex'), p.sha256, 'emulatorul a primit exact octeții programului');
  assert.equal(emu.transcriere().length, 0, 'fără jurnal');
  for (const a of ['x', 'y', 'z'] as const) assert.ok(Math.abs(emu.pozitie[a]) < 1e-6, `${a}: ${emu.pozitie[a]}`);
  assert.equal(s.stare.suma, 0);
}

/**
 * Unde rulează probele mari: `da` (completul, cu `CNCVS2_COMPLET=1`), `sari` (local, sau o felie a rapidului, cu `FELIA`) sau
 * `lipseste`: în CI, în afara unei felii a rapidului (deci în complet, singurul job care rulează toate probele), fără variabilă.
 * Atunci proba cade, nu trece în gol (cererea sesiunii principale). Variabila o pune `complet.yml`, pe pasul „Nivelul rapid”.
 */
export function probeleMari(env: Readonly<Record<string, string | undefined>>): 'da' | 'sari' | 'lipseste' {
  if (env['CNCVS2_COMPLET'] === '1') return 'da';
  if (env['CI'] === 'true' && !env['FELIA']) return 'lipseste';
  return 'sari';
}

const MARI = probeleMari(process.env);
const SARI = MARI === 'sari' ? 'doar în complet (CNCVS2_COMPLET=1)' : false;

test('1 M de linii prin sender, pe octeți: exact, fără pierderi, suma niciodată peste 128, bufferul plin, în origine', async () => {
  await proba(1_000_000);
});

test('unde rulează probele mari: în complet cu variabila, sărite local și în feliile rapidului, căzute în CI fără ea', () => {
  assert.equal(probeleMari({ CNCVS2_COMPLET: '1', CI: 'true' }), 'da');
  assert.equal(probeleMari({ CNCVS2_COMPLET: '1' }), 'da');
  assert.equal(probeleMari({}), 'sari');
  assert.equal(probeleMari({ CI: 'true', FELIA: '3/6' }), 'sari');
  assert.equal(probeleMari({ CI: 'true' }), 'lipseste');
  assert.equal(probeleMari({ CI: 'true', CNCVS2_COMPLET: '0' }), 'lipseste');
  assert.notEqual(MARI, 'lipseste', 'în CI, în afara unei felii a rapidului (completul), lipsește CNCVS2_COMPLET=1: complet.yml, pasul „Nivelul rapid”');
});

test('10 M de linii prin sender (doar în complet)', { skip: SARI, timeout: 600_000 }, async () => {
  await proba(10_000_000);
});

test('20 M de linii prin sender (doar în complet)', { skip: SARI, timeout: 900_000 }, async () => {
  await proba(20_000_000);
});
