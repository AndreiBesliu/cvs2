import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JOBURI, judecaMarcaj, limitaOre, marcajDin, optiuniContBackup, type Marcaj } from '../../shared/joburi.ts';

/** Judecata marcajului de rulare (ADR 0041 §3), pe hârtie: jobul zilnic, timeout 300 s, limita 1,1 × 24 + 2 = 28,4 h. */

const H = 3_600_000;
const ACUM = Date.UTC(2026, 9, 17, 9, 0);
const BACKUP = JOBURI[0];
const m = (x: Partial<Marcaj>): Marcaj => ({ ultimaPornire: null, ultimulFinal: null, ultimulSucces: null, esecuriLaRand: 0, ultimaEroare: null, ...x });
const ok = (ore: number) => m({ ultimaPornire: ACUM - ore * H - 5_000, ultimulFinal: ACUM - ore * H, ultimulSucces: ACUM - ore * H });

test('limita de vechime: 1,1 × intervalul + 2 h', () => {
  assert.equal(limitaOre(BACKUP), 28.4);
  assert.deepEqual(JOBURI.map((j) => j.nume), ['backupZilnic', 'verificaBackup', 'pastrareTichete', 'agregaUtilizarea', 'agregaVenituri', 'curataProiectele']);
});

test('curățarea proiectelor din cont (ADR 0371 §2, felia 15.C↑e-2): zilnic la 04:30, după păstrarea tichetelor, cu cel mult 9 minute', () => {
  assert.deepEqual(JOBURI.find((j) => j.nume === 'curataProiectele'),
    { nume: 'curataProiectele', programare: '30 4 * * *', fus: 'Europe/Bucharest', intervalOre: 24, timeoutSecunde: 540 });
});

test('sumele utilizării (ADR 0262 §5, felia A.9a): zilnic la 02:30, înaintea backup-ului, cu cel mult 9 minute', () => {
  assert.deepEqual(JOBURI.find((j) => j.nume === 'agregaUtilizarea'),
    { nume: 'agregaUtilizarea', programare: '30 2 * * *', fus: 'Europe/Bucharest', intervalOre: 24, timeoutSecunde: 540 });
});

test('sumele veniturilor (ADR 0400 §E 13, felia 29.A↑f-1): zilnic la 02:45, după utilizare, cu cel mult 5 minute', () => {
  assert.deepEqual(JOBURI.find((j) => j.nume === 'agregaVenituri'),
    { nume: 'agregaVenituri', programare: '45 2 * * *', fus: 'Europe/Bucharest', intervalOre: 24, timeoutSecunde: 300 });
});

test('păstrarea tichetelor (ADR 0116 §16, felia 15.B↑b): zilnic la 04:00, după backup și înaintea verificării lui', () => {
  const p = JOBURI.find((j) => j.nume === 'pastrareTichete');
  assert.deepEqual(p, { nume: 'pastrareTichete', programare: '0 4 * * *', fus: 'Europe/Bucharest', intervalOre: 24, timeoutSecunde: 300 });
  // Cron, nu „every 24 hours”: forma App Engine își numără intervalul de la ultima publicare a funcțiilor.
  for (const j of JOBURI) assert.match(j.programare, /^\d{1,2} \d{1,2} \* \* \*$/, j.nume);
  // Pragul de vechime, ca la backup: o zi lungă de vară sau o întârziere a programatorului nu-l fac roșu.
  assert.equal(limitaOre(p ?? BACKUP), 28.4);
});

test('fără marcaj: atenție (n-a rulat niciodată); marcaj nevalid: eșec', () => {
  assert.deepEqual(judecaMarcaj(null, BACKUP, ACUM), { stare: 'atentie', motiv: 'niciodata', oreDeLaSucces: null });
  assert.deepEqual(judecaMarcaj('nevalid', BACKUP, ACUM), { stare: 'esec', motiv: 'nevalid', oreDeLaSucces: null });
});

test('succesul proaspăt e bine; peste 28,4 h e vechi (programarea nu mai pornește)', () => {
  assert.deepEqual(judecaMarcaj(ok(6), BACKUP, ACUM), { stare: 'bine', motiv: 'bine', oreDeLaSucces: 6 });
  assert.equal(judecaMarcaj(ok(28.4), BACKUP, ACUM).motiv, 'bine');
  assert.deepEqual(judecaMarcaj(ok(28.5), BACKUP, ACUM), { stare: 'esec', motiv: 'vechi', oreDeLaSucces: 28.5 });
});

test('pornit fără final: rulează în timeout + 1 min, apoi eșec', () => {
  const pornit = (s: number) => m({ ...ok(30), ultimaPornire: ACUM - s * 1000 });
  assert.equal(judecaMarcaj(pornit(10), BACKUP, ACUM).motiv, 'ruleaza');
  assert.equal(judecaMarcaj(pornit(360), BACKUP, ACUM).motiv, 'ruleaza');
  assert.deepEqual([judecaMarcaj(pornit(361), BACKUP, ACUM).stare, judecaMarcaj(pornit(361), BACKUP, ACUM).motiv], ['esec', 'fara-final']);
  assert.equal(judecaMarcaj(m({ ultimaPornire: ACUM - 3 * H }), BACKUP, ACUM).motiv, 'fara-final', 'pornit, fără niciun final');
});

test('eșecurile: unul e atenție, două la rând sunt eșec; a rulat fără succes vreodată e eșec', () => {
  assert.deepEqual(judecaMarcaj(m({ ...ok(6), esecuriLaRand: 1 }), BACKUP, ACUM), { stare: 'atentie', motiv: 'un-esec', oreDeLaSucces: 6 });
  assert.equal(judecaMarcaj(m({ ...ok(6), esecuriLaRand: 2 }), BACKUP, ACUM).motiv, 'esecuri');
  assert.equal(judecaMarcaj(m({ ultimaPornire: ACUM - H, ultimulFinal: ACUM - H + 1000, esecuriLaRand: 1 }), BACKUP, ACUM).motiv, 'fara-succes');
  // Două eșecuri câștigă în fața vechimii: motivul arătat e cel mai util (eroarea), nu doar „vechi”.
  assert.equal(judecaMarcaj(m({ ...ok(50), esecuriLaRand: 2 }), BACKUP, ACUM).motiv, 'esecuri');
});

test('marcajul din document: momentele cu toMillis; un șir sau un număr în câmpul de timp îl face nevalid', () => {
  const t = (ms: number) => ({ toMillis: () => ms });
  assert.deepEqual(marcajDin({ ultimaPornire: t(1), ultimulFinal: t(2), ultimulSucces: t(2), esecuriLaRand: 0, ultimaEroare: null }),
    { ultimaPornire: 1, ultimulFinal: 2, ultimulSucces: 2, esecuriLaRand: 0, ultimaEroare: null });
  assert.deepEqual(marcajDin({ ultimaPornire: t(1) }), { ultimaPornire: 1, ultimulFinal: null, ultimulSucces: null, esecuriLaRand: 0, ultimaEroare: null });
  assert.equal(marcajDin({ ultimaPornire: '2026-10-17T03:00:00Z' }), 'nevalid');
  assert.equal(marcajDin({ ultimulSucces: 1760670000000 }), 'nevalid');
  assert.equal(marcajDin({ ultimulSucces: t(Number.NaN) }), 'nevalid');
  assert.equal(marcajDin({ esecuriLaRand: -1 }), 'nevalid');
  assert.equal(marcajDin({ esecuriLaRand: '2' }), 'nevalid');
});

test('contul joburilor de backup (ADR 0044): SA_BACKUP când există; lipsă = contul implicit; unul strâmb aruncă la publicare', () => {
  assert.deepEqual(optiuniContBackup(undefined), {});
  assert.deepEqual(optiuniContBackup(''), {});
  assert.deepEqual(optiuniContBackup('backup-cncvs2@cncvectorstudio-test.iam.gserviceaccount.com'), {
    serviceAccount: 'backup-cncvs2@cncvectorstudio-test.iam.gserviceaccount.com',
  });
  for (const x of ['backup-cncvs2', 'backup@gmail.com', 'b@cncvectorstudio-test.iam.gserviceaccount.com', ' backup-cncvs2@cncvectorstudio-test.iam.gserviceaccount.com']) {
    assert.throws(() => optiuniContBackup(x), x);
  }
});

test('fiecare linie SA_BACKUP din functions/.env.* e un cont de serviciu (unul strâmb pică aici, nu la publicare)', () => {
  const fisiere = readdirSync('functions').filter((f) => f.startsWith('.env'));
  let linii = 0;
  for (const f of fisiere) {
    for (const l of readFileSync(join('functions', f), 'utf8').split(/\r?\n/)) {
      const m = /^SA_BACKUP=(.*)$/.exec(l);
      if (!m) continue;
      linii++;
      assert.doesNotThrow(() => optiuniContBackup(m[1]), `${f}: ${l}`);
      // Gol = contul implicit (emulatoarele); altfel contul trebuie să fie al proiectului fișierului.
      if (m[1]) assert.ok(m[1].endsWith(`@${f.slice('.env.'.length)}.iam.gserviceaccount.com`), `${f}: contul e al proiectului fișierului`);
    }
  }
  assert.ok(linii >= 2, 'testul are contul dedicat, iar emulatoarele valoarea goală (altfel emulatorul o cere la tastatură)');
});
