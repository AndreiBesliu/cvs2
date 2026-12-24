/**
 * Senderul pentru extensii (ADR 0160 §B), partea pură din fereastra Mașina, pe stări de sesiune scrise de mână:
 * - starea pe care o vede o extensie: legătura, faza, indicatorul (fără culoare și buton), programul cu numele lui; nimic din
 *   poziție, jurnal sau setări;
 * - pornirea: contul, legătura, programul, faza (aceeași judecată ca evenimentul `start` din flux);
 * - reluarea: din Hold, eliberarea; după o eroare, reluarea; o barieră (M0, M1, M6) și alarma rămân în fereastra Mașina;
 * - pauza: doar cât rulează (nu în Hold, nici la ușă);
 * - învelișul, peste o sesiune falsă cu fluxul adevărat: încărcarea ca „Fișier…”, pornirea și reluarea cu întrebarea omului,
 *   legată de programul și de starea arătate, o singură întrebare odată, anularea, pauza, oprirea.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fluxNou, pas, refuzStart, type Eveniment, type Faza, type StareFlux } from '../../src/machine/flux.ts';
import type { ProgramIncarcat } from '../../src/machine/program.ts';
import { programDeLinii } from './ajutor-sender.ts';
import type { Raport, StareMasina } from '../../src/machine/raspunsuri.ts';
import type { CodControler, StareSesiune } from '../../src/machine/sesiune.ts';
import type { CerereConfirmare } from '../../src/app/ConfirmareMasina.tsx';
import { lucrareInceputa } from '../../src/machine/indicator.ts';
import { invelisMasina, pauzaPosibila, refuzPornire, reluarea, stareMasina, type FereastraInvelis, type SesiuneInvelis } from '../../src/app/masinaExtensii.ts';

const program = (n: number): ProgramIncarcat => programDeLinii(n, 'ab'.repeat(32));
const raport = (stare: StareMasina): Raport => ({ stare, sub: null, pozitie: { cadru: 'masina', valori: [1, 2, 3] }, wco: null, buffer: null, avans: null, turatie: null, override: null });

function sesiune(flux: Partial<StareFlux>, alte: Partial<StareSesiune> = {}): StareSesiune {
  return {
    conexiune: 'conectat', transport: 'simulat', flux: { ...fluxNou(), ...flux }, jurnal: [{ fel: 'trimis', text: 'G0 X1' }], eroare: null,
    wcsActiv: 'G54', procedura: null, familie: null, cod: null, alarma: null, repornire: false, unitatiRaport: null, ...alte,
  };
}
const alarma = (cod: number): CodControler => ({ nr: 1, fel: 'alarma', cod, la: { tip: 'controler' } });
/** O lucrare în faza dată, cu un raport proaspăt (venit după ultimul răspuns, regula 12 a fluxului). */
const lucrare = (faza: Faza, stare: StareMasina = 'Run', urm = 30): Partial<StareFlux> => ({ faza, program: program(100), urm, raport: raport(stare), proaspat: true });

test('starea pentru extensie: legătura, faza, indicatorul fără culoare și buton, programul cu numele; fără poziție și jurnal', () => {
  assert.deepEqual(stareMasina(sesiune({}, { conexiune: 'deconectat', transport: null }), null),
    { conectata: false, faza: 'liber', indicator: null, program: null });
  assert.deepEqual(stareMasina(sesiune(lucrare('trimite')), 'placa_1_T1.nc'), {
    conectata: true, faza: 'trimite', indicator: { fel: 'ruleaza', procent: 30, linie: null, cod: null },
    program: { nume: 'placa_1_T1.nc', sha256: 'ab'.repeat(32), linii: 100 },
  });
  assert.deepEqual(stareMasina(sesiune({ ...lucrare('bariera'), bariera: { linie: 41, m6: false, ultima: 41, ax: 'oprit' } }), null).indicator,
    { fel: 'oprita', procent: 30, linie: 42, cod: null });
  const cuAlarma = stareMasina(sesiune(lucrare('pregatit', 'Alarm'), { alarma: alarma(2) }), 'a.nc');
  assert.deepEqual(cuAlarma.indicator, { fel: 'alarma', procent: 30, linie: null, cod: 2 });
  // Doar câmpurile astea: poziția, jurnalul, WCS-ul, transportul nu ajung la extensie.
  assert.deepEqual(Object.keys(cuAlarma).sort(), ['conectata', 'faza', 'indicator', 'program']);
  assert.doesNotMatch(JSON.stringify(cuAlarma), /G0 X1|G54|simulat|valori/);
});

test('pornirea: contul, legătura, programul și faza, ca evenimentul start din flux', () => {
  const gata = sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true });
  assert.equal(refuzPornire(gata, true), null);
  // Fără un Idle venit după ultimul răspuns (mașina poate încă merge), ca evenimentul start (regula 12): „fara-idle”.
  assert.equal(refuzPornire({ ...gata, flux: { ...gata.flux, proaspat: false } }, true), 'fara-idle');
  assert.equal(refuzPornire(sesiune({ ...gata.flux, raport: raport('Alarm') }), true), 'fara-idle');
  assert.equal(refuzPornire(gata, false), 'fara-capabilitate');
  assert.equal(refuzPornire({ ...gata, conexiune: 'deconectat' }, true), 'neconectat');
  assert.equal(refuzPornire(sesiune({ faza: 'liber' }), true), 'fara-program');
  for (const faza of ['terminat', 'pierdut'] as const) assert.equal(refuzPornire(sesiune({ faza, program: program(10), raport: raport('Idle'), proaspat: true }), true), null, faza);
  for (const faza of ['trimite', 'golire', 'terminare', 'suspendat', 'bariera'] as const) {
    assert.equal(refuzPornire(sesiune({ faza, program: program(10) }), true), 'faza', faza);
  }
  // O comandă în coadă (ca pasul unei proceduri) e o așteptare, nu o fază: „fara-idle”, ca la Continuă (3.Bo-5); și cu un Idle
  // proaspăt alături (o stare la care fluxul nu ajunge singur, dar garda pe coadă se judecă direct: otrava P09 din 3.Xc).
  assert.equal(refuzPornire(sesiune({ faza: 'pregatit', program: program(10), coada: [{ id: 'om-1', text: '$G' }] }), true), 'fara-idle');
  assert.equal(refuzPornire(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true, coada: [{ id: 'om-1', text: '$G' }] }), true), 'fara-idle');
  // Aceeași judecată ca fluxul: unde refuzStart spune null, evenimentul start nu e refuzat (și trimiterea pleacă).
  for (const s of [gata.flux, { ...gata.flux, proaspat: false }, sesiune({ faza: 'terminat', program: program(3), raport: raport('Idle'), proaspat: true }).flux, sesiune({ faza: 'bariera', program: program(3) }).flux]) {
    const r = pas(s, { tip: 'start' });
    assert.equal(!r.actiuni.some((a) => a.tip === 'refuz'), refuzStart(s) === null, s.faza);
    assert.equal(r.stare.faza !== s.faza, refuzStart(s) === null, s.faza);
  }
});

test('reluarea: din Hold, eliberarea; după o eroare, reluarea; bariera și alarma rămân în fereastra Mașina', () => {
  assert.deepEqual(reluarea(sesiune(lucrare('trimite', 'Hold'))), { ok: true, eveniment: 'eliberare' });
  assert.deepEqual(reluarea(sesiune({ ...lucrare('suspendat', 'Idle') })), { ok: true, eveniment: 'reia' });
  // Fără un raport venit după ultimul răspuns, mașina poate încă frâna: reluarea așteaptă (regula 12 a fluxului).
  assert.deepEqual(reluarea(sesiune({ ...lucrare('suspendat', 'Idle'), proaspat: false })), { ok: false, cod: 'fara-idle' });
  assert.deepEqual(reluarea(sesiune({ ...lucrare('bariera', 'Idle'), bariera: { linie: 5, m6: true, ultima: 5, ax: 'oprit' } })), { ok: false, cod: 'bariera' });
  assert.deepEqual(reluarea(sesiune(lucrare('suspendat', 'Alarm'), { alarma: alarma(1) })), { ok: false, cod: 'alarma' });
  assert.deepEqual(reluarea(sesiune(lucrare('trimite'))), { ok: false, cod: 'nimic' });
  assert.deepEqual(reluarea(sesiune(lucrare('trimite', 'Door'))), { ok: false, cod: 'nimic' });
  assert.deepEqual(reluarea(sesiune(lucrare('trimite', 'Hold'), { conexiune: 'deconectat' })), { ok: false, cod: 'neconectat' });
});

test('pauza: doar cât rulează; în Hold, la ușă sau fără lucrare, nimic de pus pe pauză', () => {
  for (const faza of ['trimite', 'golire', 'terminare'] as const) assert.equal(pauzaPosibila(sesiune(lucrare(faza))), null, faza);
  assert.equal(pauzaPosibila(sesiune(lucrare('trimite', 'Hold'))), 'nimic');
  assert.equal(pauzaPosibila(sesiune(lucrare('trimite', 'Door'))), 'nimic');
  assert.equal(pauzaPosibila(sesiune({ faza: 'pregatit', program: program(3), raport: raport('Idle') })), 'nimic');
  assert.equal(pauzaPosibila(sesiune(lucrare('trimite'), { conexiune: 'deconectat' })), 'neconectat');
});

/** O sesiune falsă: fluxul adevărat (`pas`), fără port; felurile evenimentelor, ținute. */
function sesiuneFalsa(st0: StareSesiune) {
  let st = st0;
  const evenimente: string[] = [];
  const s: SesiuneInvelis = {
    stare: () => st,
    aboneaza: () => () => {},
    eveniment: (e: Eveniment) => { evenimente.push(e.tip); st = { ...st, flux: pas(st.flux, e).stare }; },
    citesteSetari: () => { evenimente.push('citesteSetari'); return Promise.resolve({ rezultat: 'pierdut', date: [] }); },
  };
  return { s, evenimente, pune: (x: Partial<StareSesiune>) => { st = { ...st, ...x }; } };
}
/**
 * O fereastră falsă: numele, contul, confirmările arătate, programele încărcate, pornirile cerute de extensie care au plecat
 * (`pornite`, cu avertismentul WiFi; `avertizat` le numără pe cele cu el), refuzurile contului.
 */
function fereastraFalsa() {
  const f = {
    nume: 'a.nc' as string | null, permis: true, confirmari: [] as (CerereConfirmare | null)[], incarcate: [] as string[][], pornite: [] as boolean[],
    avertizat: 0, faraPlan: 0,
  };
  const fi: FereastraInvelis = {
    nume: () => f.nume,
    permis: () => f.permis,
    confirmare: (c) => { f.confirmari.push(c); },
    incarcat: (n, e) => { f.incarcate.push([n, e]); f.nume = n; },
    pornita: (a) => { f.pornite.push(a); if (a) f.avertizat += 1; },
    faraPlan: () => { f.faraPlan += 1; },
  };
  return { f, fi };
}
const octeti = (t: string): Uint8Array => new TextEncoder().encode(t);
/** Un răspuns care trebuie să vină pe loc: o întrebare arătată greșit (fără răspuns încă) pică proba într-o secundă. */
const peLoc = <T>(p: Promise<T>): Promise<T> => Promise.race([p, new Promise<never>((_, nu) => { setTimeout(() => { nu(new Error('fără răspuns: o întrebare așteaptă omul')); }, 1000); })]);
const ultima = (f: { readonly confirmari: readonly (CerereConfirmare | null)[] }): CerereConfirmare => {
  const c = f.confirmari.at(-1);
  assert.ok(c, 'o confirmare arătată');
  return c;
};

test('învelișul: încărcarea ca „Fișier…”; refuzată cât o lucrare e pornită sau o confirmare așteaptă', async () => {
  const { s, evenimente, pune } = sesiuneFalsa(sesiune({ faza: 'liber', raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  assert.deepEqual(await m.incarca('rau.nc', octeti('G0 X1\n'), 'Proba'), { ok: false, cod: 'program:fara-wcs:1' });
  assert.deepEqual(await m.incarca('m6.nc', octeti('G54\nT2 M6\nG0 X1\n'), 'Proba'), { ok: false, cod: 'program:m6-strain:2' });
  assert.deepEqual(evenimente, []);
  const r = await m.incarca('bun.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  assert.ok(r.ok);
  assert.equal((r.rezultat as { readonly linii: number }).linii, 4);
  assert.deepEqual([evenimente, f.incarcate, s.stare().flux.faza], [['incarca'], [['bun.nc', 'Proba']], 'pregatit']);
  assert.equal(m.stare().program?.nume, 'bun.nc');
  pune({ flux: { ...s.stare().flux, faza: 'trimite' } });
  assert.deepEqual(await m.incarca('alt.nc', octeti('G54\nG0 X1\n'), 'Proba'), { ok: false, cod: 'in-lucru' });
  pune({ flux: { ...s.stare().flux, faza: 'pregatit' } });
  const p = m.porneste('Proba');
  assert.deepEqual(await m.incarca('alt.nc', octeti('G54\nG0 X1\n'), 'Proba'), { ok: false, cod: 'ocupat' });
  ultima(f).raspunde(false);
  assert.deepEqual(await p, { ok: false, cod: 'renuntat' });
  assert.equal(f.incarcate.length, 1);
});

test('învelișul: pornirea întreabă omul; „Nu”, „Da”, alt program între timp, contul, WiFi, o singură întrebare', async () => {
  const { s, evenimente, pune } = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  // Judecățile butonului vin întâi: fără legătură, nicio întrebare.
  pune({ conexiune: 'deconectat' });
  assert.deepEqual(await peLoc(m.porneste('Proba')), { ok: false, cod: 'neconectat' });
  assert.deepEqual(f.confirmari, []);
  pune({ conexiune: 'conectat' });

  const nu = m.porneste('Proba');
  const c = ultima(f);
  assert.deepEqual([c.fel, c.extensie, c.nume, c.eveniment, c.program === s.stare().flux.program, c.wifi], ['porneste', 'Proba', 'a.nc', 'start', true, false]);
  assert.deepEqual(await peLoc(m.porneste('Proba')), { ok: false, cod: 'ocupat' });
  c.raspunde(false);
  // Un al doilea răspuns la aceeași întrebare nu mai face nimic.
  c.raspunde(true);
  assert.deepEqual(await nu, { ok: false, cod: 'renuntat' });
  assert.equal(f.confirmari.at(-1), null);
  assert.deepEqual(evenimente, []);

  // Alt program încărcat cât așteaptă: confirmarea nu-l pornește.
  const schimbat = m.porneste('Proba');
  pune({ flux: { ...s.stare().flux, program: program(10) } });
  ultima(f).raspunde(true);
  assert.deepEqual(await schimbat, { ok: false, cod: 'schimbat' });
  // Contul care nu mai permite pornirea, între întrebare și răspuns.
  const cont = m.porneste('Proba');
  f.permis = false;
  ultima(f).raspunde(true);
  assert.deepEqual(await cont, { ok: false, cod: 'fara-capabilitate' });
  f.permis = true;
  assert.deepEqual(evenimente, []);

  pune({ transport: 'retea' });
  const da = m.porneste('Proba');
  assert.equal(ultima(f).wifi, true);
  ultima(f).raspunde(true);
  assert.deepEqual(await da, { ok: true, rezultat: null });
  assert.deepEqual([evenimente, f.pornite, f.avertizat], [['start'], [true], 1]);
  assert.ok(['trimite', 'golire', 'terminare'].includes(s.stare().flux.faza));
});

test('învelișul: reluarea întreabă și ea; o stare schimbată între timp, refuzată; bariera fără întrebare; anularea', async () => {
  const { s, evenimente, pune } = sesiuneFalsa(sesiune(lucrare('trimite', 'Hold')));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  const hold = m.reia('Proba');
  assert.deepEqual([ultima(f).fel, ultima(f).eveniment], ['reia', 'eliberare']);
  ultima(f).raspunde(true);
  assert.deepEqual([await hold, evenimente], [{ ok: true, rezultat: null }, ['eliberare']]);

  // Din pauză în eroare, cât aștepta: reluarea arătată nu mai e cea de acum.
  const schimbata = m.reia('Proba');
  pune({ flux: { ...s.stare().flux, faza: 'suspendat', raport: raport('Idle'), proaspat: true } });
  ultima(f).raspunde(true);
  assert.deepEqual(await schimbata, { ok: false, cod: 'schimbat' });
  // Fără un raport proaspăt, nicio întrebare: mașina poate încă frâna.
  pune({ flux: { ...s.stare().flux, proaspat: false } });
  const n0 = f.confirmari.length;
  assert.deepEqual(await peLoc(m.reia('Proba')), { ok: false, cod: 'fara-idle' });
  assert.equal(f.confirmari.length, n0);
  pune({ flux: { ...s.stare().flux, proaspat: true } });
  const eroare = m.reia('Proba');
  // Linia de la care continuă: prima netrimisă (eliberarea de mai sus a mai trimis linii, cât a încăput în buffer).
  assert.deepEqual([ultima(f).eveniment, ultima(f).linie], ['reia', s.stare().flux.urm + 1]);
  assert.ok(s.stare().flux.urm > 30);
  ultima(f).raspunde(true);
  assert.deepEqual([await eroare, evenimente.at(-1)], [{ ok: true, rezultat: null }, 'reia']);

  pune({ flux: { ...s.stare().flux, faza: 'bariera', bariera: { linie: 5, m6: false, ultima: 5, ax: 'oprit' }, raport: raport('Idle') } });
  const n = f.confirmari.length;
  assert.deepEqual(await peLoc(m.reia('Proba')), { ok: false, cod: 'bariera' });
  assert.equal(f.confirmari.length, n);

  // Anularea: doar a extensiei care a cerut; fără nume, oricare (fereastra Mașina se demontează).
  pune({ flux: { ...s.stare().flux, faza: 'trimite', bariera: null, raport: raport('Hold') } });
  const a = m.reia('Proba');
  m.anuleaza('Alta');
  assert.notEqual(f.confirmari.at(-1), null);
  m.anuleaza('Proba');
  assert.deepEqual(await a, { ok: false, cod: 'renuntat' });
  const b = m.reia('Proba');
  m.anuleaza();
  assert.deepEqual(await b, { ok: false, cod: 'renuntat' });
});

test('învelișul: pauza doar cât rulează, oprirea cât e conectată, direct', () => {
  const { s, evenimente, pune } = sesiuneFalsa(sesiune(lucrare('trimite')));
  const { fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  assert.deepEqual(m.pauza(), { ok: true, rezultat: null });
  pune({ flux: { ...s.stare().flux, raport: raport('Hold') } });
  assert.deepEqual(m.pauza(), { ok: false, cod: 'nimic' });
  assert.deepEqual(m.opreste(), { ok: true, rezultat: null });
  pune({ conexiune: 'deconectat' });
  assert.deepEqual(m.opreste(), { ok: false, cod: 'neconectat' });
  assert.deepEqual(evenimente, ['hold', 'opreste']);
});

/** Așteaptă o întrebare nouă (încărcarea citește întâi programul, deci întrebarea vine după câteva ture ale buclei). */
async function intrebare(f: { readonly confirmari: readonly (CerereConfirmare | null)[] }): Promise<void> {
  const n = f.confirmari.length;
  for (let i = 0; i < 200 && !(f.confirmari.length > n && f.confirmari.at(-1)); i++) await new Promise((r) => { setTimeout(r, 1); });
}

test('învelișul: peste programul omului, extensia cere confirmarea („Nu”, „Da”, altul între timp); peste al ei, nu; peste al alteia, da (auditul din 21.12, constatarea 10; felia 3.Bu)', async () => {
  // Programul de acum e al omului: încărcat din fereastră, nu prin înveliș.
  const { s, evenimente, pune } = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  const al_omului = s.stare().flux.program;
  const nu = m.incarca('alt.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  await intrebare(f);
  const c = ultima(f);
  assert.deepEqual([c.fel, c.extensie, c.nume, c.program.numar, c.inlocuit?.program === al_omului, c.inlocuit?.nume, c.inlocuit?.deLa],
    ['incarca', 'Proba', 'alt.nc', 4, true, 'a.nc', null]);
  // Cât așteaptă omul, extensia nu mai poate cere altceva.
  assert.deepEqual(await peLoc(m.porneste('Proba')), { ok: false, cod: 'ocupat' });
  c.raspunde(false);
  assert.deepEqual(await nu, { ok: false, cod: 'renuntat' });
  assert.deepEqual([evenimente, f.incarcate, s.stare().flux.program === al_omului, f.confirmari.at(-1)], [[], [], true, null]);

  const da = m.incarca('alt.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  await intrebare(f);
  ultima(f).raspunde(true);
  const r = await da;
  assert.ok(r.ok);
  assert.deepEqual([evenimente, f.incarcate, s.stare().flux.program?.numar], [['incarca'], [['alt.nc', 'Proba']], 4]);

  // Peste propriul program, fără întrebare.
  const n = f.confirmari.length;
  assert.ok((await peLoc(m.incarca('al3lea.nc', octeti('G21\nG54\nG0 X2\nM2\n'), 'Proba'))).ok);
  assert.equal(f.confirmari.length, n);
  // Peste programul altei extensii, cu întrebare, care spune de la cine vine cel de acum.
  const alta = m.incarca('alta.nc', octeti('G21\nG54\nG0 X3\nM2\n'), 'Alta');
  await intrebare(f);
  assert.deepEqual([ultima(f).extensie, ultima(f).inlocuit?.deLa, ultima(f).inlocuit?.nume], ['Alta', 'Proba', 'al3lea.nc']);
  // Omul încarcă alt program cât așteaptă întrebarea: confirmarea nu-l mai înlocuiește pe acela.
  pune({ flux: { ...s.stare().flux, program: program(7) } });
  ultima(f).raspunde(true);
  assert.deepEqual(await alta, { ok: false, cod: 'schimbat' });
  assert.equal(s.stare().flux.program?.numar, 7);
});

test('învelișul: Pornește din fereastră pe un program de la o extensie întreabă prima dată, cu numele ei și amprenta; după, nu (felia 3.Bu)', async () => {
  const { s, pune } = sesiuneFalsa(sesiune({ faza: 'liber', raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  let pornit = 0;
  // Fereastra pornește programul din flux (fluxul primește pornirea: faza `trimite`); proba îl duce apoi la capăt (`termina`), ca
  // să se poată cere altele. Programul e confirmat doar de o pornire primită de flux (felia 3.Bu-6).
  const apoi = (): void => {
    pornit += 1;
    if (s.stare().flux.program) pune({ flux: { ...s.stare().flux, faza: 'trimite' } });
  };
  const termina = (): void => { pune({ flux: { ...s.stare().flux, faza: 'terminat' } }); };
  // Fără program, sau cu al omului: nimic de întrebat.
  m.verificaPornire(apoi);
  pune({ flux: { ...s.stare().flux, faza: 'pregatit', program: program(10) } });
  m.verificaPornire(apoi);
  termina();
  assert.deepEqual([pornit, f.confirmari], [2, []]);

  // Programul de la extensie (peste al omului: întâi confirmarea înlocuirii).
  const inc = m.incarca('ext.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  await intrebare(f);
  ultima(f).raspunde(true);
  assert.ok((await inc).ok);
  const p = s.stare().flux.program;
  m.verificaPornire(apoi);
  const c = ultima(f);
  assert.deepEqual([c.fel, c.extensie, c.nume, c.program === p, c.eveniment, pornit], ['verifica', 'Proba', 'ext.nc', true, 'start', 2]);
  // O a doua apăsare cât e deschisă nu deschide altă întrebare.
  const n = f.confirmari.length;
  m.verificaPornire(apoi);
  assert.equal(f.confirmari.length, n);
  // Întrebarea e a omului: extensia care se oprește n-o închide (doar demontarea ferestrei, fără nume).
  m.anuleaza('Proba');
  assert.equal(f.confirmari.at(-1), c);
  c.raspunde(false);
  assert.equal(pornit, 2);
  // Din nou: iar întrebarea (n-a fost confirmat); „Da” pornește.
  m.verificaPornire(apoi);
  ultima(f).raspunde(true);
  termina();
  assert.equal(pornit, 3);
  // Confirmat o dată: Pornește din nou, fără întrebare.
  const n2 = f.confirmari.length;
  m.verificaPornire(apoi);
  termina();
  assert.deepEqual([pornit, f.confirmari.length], [4, n2]);

  // Un program nou de la extensie: iar o întrebare; un alt program între întrebare și răspuns nu pornește.
  assert.ok((await peLoc(m.incarca('ext2.nc', octeti('G21\nG54\nG0 X2\nM2\n'), 'Proba'))).ok);
  m.verificaPornire(apoi);
  pune({ flux: { ...s.stare().flux, program: program(7) } });
  ultima(f).raspunde(true);
  assert.equal(pornit, 4);

  // Pornirea confirmată la cererea extensiei ține loc de verificare: același om a văzut numele și amprenta.
  const inc3 = m.incarca('ext3.nc', octeti('G21\nG54\nG0 X3\nM2\n'), 'Proba');
  await intrebare(f);
  assert.equal(ultima(f).fel, 'incarca');
  ultima(f).raspunde(true);
  assert.ok((await inc3).ok);
  const pe = m.porneste('Proba');
  assert.equal(ultima(f).fel, 'porneste');
  ultima(f).raspunde(true);
  assert.deepEqual(await pe, { ok: true, rezultat: null });
  termina();
  const n3 = f.confirmari.length;
  m.verificaPornire(apoi);
  assert.deepEqual([pornit, f.confirmari.length], [5, n3]);
});

test('recenzia lui 3.Bu: prin WiFi, „Da” la verificarea pornirii ține loc de avertismentul căderii legăturii (fereastra îl arată), deci pornirea vine pe loc', async () => {
  const { s, pune } = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  const inc = m.incarca('ext.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  await intrebare(f);
  ultima(f).raspunde(true);
  assert.ok((await inc).ok);
  pune({ transport: 'retea' });
  const arataLaPornire: boolean[] = [];
  m.verificaPornire((a) => { arataLaPornire.push(a); });
  assert.equal(ultima(f).wifi, true);
  ultima(f).raspunde(true);
  // Fereastra află că avertismentul a fost arătat în confirmare: nu-l mai arată a doua oară, deci între „Da” și pornire nu
  // rămâne nicio fereastră deschisă în care extensia să schimbe programul. Văzut îl socotește ea, abia după o pornire primită de
  // flux (felia 3.Bu-6): învelișul nu-l socotește înainte.
  assert.deepEqual([arataLaPornire, f.avertizat], [[true], 0]);
  // Pe cablu, nu.
  pune({ transport: 'serial' });
  assert.ok((await peLoc(m.incarca('ext2.nc', octeti('G21\nG54\nG0 X2\nM2\n'), 'Proba'))).ok);
  m.verificaPornire((a) => { arataLaPornire.push(a); });
  ultima(f).raspunde(true);
  assert.deepEqual(arataLaPornire, [true, false]);
});

test('recenzia lui 3.Bu: „aceeași extensie” se judecă după id, nu după nume: alta cu același nume cere confirmarea înlocuirii', async () => {
  const { s } = sesiuneFalsa(sesiune({ faza: 'liber', raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  assert.ok((await peLoc(m.incarca('a.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Easy 3Draw', 'trenulet'))).ok);
  // Aceeași extensie (același id): fără întrebare.
  assert.ok((await peLoc(m.incarca('b.nc', octeti('G21\nG54\nG0 X2\nM2\n'), 'Easy 3Draw', 'trenulet'))).ok);
  assert.deepEqual(f.confirmari, []);
  const b = s.stare().flux.program;
  // Alt id, același nume: întrebarea, cu programul de acum „de la” numele lui.
  const alta = m.incarca('c.nc', octeti('G21\nG54\nG0 X3\nM2\n'), 'Easy 3Draw', 'falsa');
  await intrebare(f);
  assert.deepEqual([ultima(f).fel, ultima(f).inlocuit?.deLa], ['incarca', 'Easy 3Draw']);
  ultima(f).raspunde(false);
  assert.deepEqual(await alta, { ok: false, cod: 'renuntat' });
  assert.equal(s.stare().flux.program, b);
});


test('a doua recenzie a lui 3.Bu: anularea unei cereri se judecă după id-ul extensiei, nu după nume; alta cu același nume care se oprește n-o închide (felia 3.Bu-3)', async () => {
  const { s, pune } = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  // Pornirea cerută de „trenulet” (Easy 3Draw); se oprește „falsa”, cu același nume: cererea rămâne. Numele singur nu e o
  // identitate: nu închide nimic.
  const p = m.porneste('Easy 3Draw', 'trenulet');
  const c = ultima(f);
  m.anuleaza('falsa');
  m.anuleaza('Easy 3Draw');
  assert.equal(f.confirmari.at(-1), c);
  m.anuleaza('trenulet');
  assert.deepEqual(await peLoc(p), { ok: false, cod: 'renuntat' });
  // La fel reluarea…
  pune({ flux: { ...s.stare().flux, faza: 'trimite', raport: raport('Hold') } });
  const r = m.reia('Easy 3Draw', 'trenulet');
  m.anuleaza('falsa');
  assert.notEqual(f.confirmari.at(-1), null);
  m.anuleaza('trenulet');
  assert.deepEqual(await peLoc(r), { ok: false, cod: 'renuntat' });
  // … și înlocuirea programului omului.
  pune({ flux: { ...s.stare().flux, faza: 'pregatit', raport: raport('Idle') } });
  const inc = m.incarca('alt.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Easy 3Draw', 'falsa');
  await intrebare(f);
  assert.equal(ultima(f).fel, 'incarca');
  m.anuleaza('trenulet');
  assert.notEqual(f.confirmari.at(-1), null);
  m.anuleaza('falsa');
  assert.deepEqual(await peLoc(inc), { ok: false, cod: 'renuntat' });
});

test('a doua recenzie a lui 3.Bu: „Da” la verificarea pornirii judecă din nou contul; un plan expirat între timp nu pornește, ci spune motivul (felia 3.Bu-3)', async () => {
  const { s, evenimente, pune } = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  const inc = m.incarca('ext.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  await intrebare(f);
  ultima(f).raspunde(true);
  assert.ok((await inc).ok);
  pune({ transport: 'retea' });
  const pornite: boolean[] = [];
  const apoi = (a: boolean): void => { pornite.push(a); };
  m.verificaPornire(apoi);
  assert.equal(ultima(f).fel, 'verifica');
  f.permis = false;
  ultima(f).raspunde(true);
  // Nimic pornit, nimic socotit văzut (nici programul, nici avertismentul WiFi), iar fereastra spune de ce.
  assert.deepEqual([pornite, f.faraPlan, f.avertizat, evenimente], [[], 1, 0, ['incarca']]);
  f.permis = true;
  const n = f.confirmari.length;
  m.verificaPornire(apoi);
  assert.equal(f.confirmari.length, n + 1);
  ultima(f).raspunde(true);
  assert.deepEqual([pornite, f.faraPlan], [[true], 1]);
});

/**
 * Fazele în care o lucrare e pornită și neterminată, scrise pe hârtie, toate: o fază nouă a fluxului cade la compilare
 * (`satisfies Record<Faza, boolean>`), până primește valoarea ei aici.
 */
const LUCRARE_PORNITA = {
  liber: false, pregatit: false, trimite: true, suspendat: true, golire: true, bariera: true, terminare: true, terminat: false, pierdut: false,
} as const satisfies Record<Faza, boolean>;

test('felia 3.Bu-3: în fiecare fază (toate, pe hârtie), fluxul primește evenimentul `incarca` exact când lucrarea nu e pornită și neterminată, iar `lucrareInceputa`, după care fereastra oprește butoanele încărcării, spune la fel', async () => {
  for (const [faza, pornita] of Object.entries(LUCRARE_PORNITA) as [Faza, boolean][]) {
    const s0: StareFlux = { ...fluxNou(), faza, program: faza === 'liber' ? null : program(10) };
    const nou = program(5);
    const r = pas(s0, { tip: 'incarca', program: nou });
    const refuzat = r.actiuni.some((a) => a.tip === 'refuz' && a.eveniment === 'incarca');
    assert.equal(refuzat, pornita, faza);
    assert.equal(r.stare.program === nou, !pornita, faza);
    assert.equal(lucrareInceputa(faza), pornita, faza);
  }
});

test('a treia recenzie a lui 3.Bu: orice Pornește din fereastră judecă întâi contul, și pe programul omului sau pe unul confirmat; un plan expirat nu pornește nimic și fereastra spune de ce (felia 3.Bu-4)', async () => {
  const { s, evenimente, pune } = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }, { transport: 'retea' }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  let pornit = 0;
  // Fereastra pornește programul (faza `trimite`, ca o pornire primită de flux); proba îl duce la capăt (`termina`).
  const apoi = (): void => { pornit += 1; pune({ flux: { ...s.stare().flux, faza: 'trimite' } }); };
  const termina = (): void => { pune({ flux: { ...s.stare().flux, faza: 'terminat' } }); };
  // Programul omului, prin WiFi (ca „Pornește oricum” din avertisment): planul expirat, nimic pornit, nicio întrebare.
  f.permis = false;
  m.verificaPornire(apoi);
  assert.deepEqual([pornit, f.faraPlan, f.confirmari, f.avertizat], [0, 1, [], 0]);
  f.permis = true;
  m.verificaPornire(apoi);
  termina();
  assert.deepEqual([pornit, f.faraPlan], [1, 1]);
  // Un program de la o extensie, confirmat o dată: după expirarea planului, Pornește nu-l mai pornește.
  pune({ transport: 'serial' });
  const inc = m.incarca('ext.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  await intrebare(f);
  ultima(f).raspunde(true);
  assert.ok((await inc).ok);
  m.verificaPornire(apoi);
  ultima(f).raspunde(true);
  termina();
  assert.equal(pornit, 2);
  f.permis = false;
  const n = f.confirmari.length;
  m.verificaPornire(apoi);
  assert.deepEqual([pornit, f.faraPlan, f.confirmari.length], [2, 2, n]);
  // Pornirea cerută de extensie, cu planul expirat între întrebare și „Da”: extensia primește motivul, iar fereastra îl spune.
  f.permis = true;
  const p = m.porneste('Proba');
  f.permis = false;
  ultima(f).raspunde(true);
  assert.deepEqual(await peLoc(p), { ok: false, cod: 'fara-capabilitate' });
  assert.equal(f.faraPlan, 3);
  assert.deepEqual(evenimente, ['incarca']);
});

test('a patra recenzie a lui 3.Bu: un refuz la „Da” al pornirii cerute de extensie pentru alt motiv (legătura, faza) nu spune „fără plan” (felia 3.Bu-5)', async () => {
  const { s, evenimente, pune } = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  // Legătura căzută între întrebare și „Da”: extensia primește „neconectat”, iar fereastra nu pomenește planul.
  const legatura = m.porneste('Proba');
  pune({ conexiune: 'deconectat' });
  ultima(f).raspunde(true);
  assert.deepEqual(await peLoc(legatura), { ok: false, cod: 'neconectat' });
  pune({ conexiune: 'conectat' });
  // Lucrarea pornită din fereastră între întrebare și „Da”: refuzul fazei, tot fără „fără plan”.
  const faza = m.porneste('Proba');
  pune({ flux: { ...s.stare().flux, faza: 'trimite' } });
  ultima(f).raspunde(true);
  const r = await peLoc(faza);
  assert.equal(r.ok, false);
  assert.notEqual(r.ok ? null : r.cod, 'fara-capabilitate');
  assert.deepEqual([f.faraPlan, evenimente], [0, []]);
});

test('a treia recenzie a lui 3.Bu: o încărcare încă în drum (citirea programului) când extensia ei e anulată se termină refuzată, fără fereastră și fără program pus (felia 3.Bu-4)', async () => {
  // Fără program pe ecran: altfel programul extensiei oprite s-ar pune pe tăcute.
  const { s, evenimente, pune } = sesiuneFalsa(sesiune({ faza: 'liber', raport: raport('Idle'), proaspat: true }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  const gol = m.incarca('a.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Easy 3Draw', 'trenulet');
  m.anuleaza('trenulet');
  assert.deepEqual(await peLoc(gol), { ok: false, cod: 'renuntat' });
  assert.deepEqual([evenimente, f.incarcate, f.confirmari, s.stare().flux.program], [[], [], [], null]);
  // Cu programul omului pe ecran: nicio fereastră „vrea să înlocuiască”, după anulare.
  pune({ flux: { ...s.stare().flux, faza: 'pregatit', program: program(10) } });
  const al = s.stare().flux.program;
  const peste = m.incarca('b.nc', octeti('G21\nG54\nG0 X2\nM2\n'), 'Easy 3Draw', 'trenulet');
  m.anuleaza('trenulet');
  assert.deepEqual(await peLoc(peste), { ok: false, cod: 'renuntat' });
  // Câteva ture ale buclei: o întrebare care ar veni după citire s-ar vedea aici.
  await new Promise((r) => { setTimeout(r, 20); });
  assert.deepEqual([f.confirmari, s.stare().flux.program === al], [[], true]);
  // Anularea altei extensii (același nume) nu atinge încărcarea; după anulare, o încărcare nouă a aceleiași extensii merge.
  pune({ flux: { ...s.stare().flux, faza: 'liber', program: null } });
  const alta = m.incarca('c.nc', octeti('G21\nG54\nG0 X3\nM2\n'), 'Easy 3Draw', 'trenulet');
  m.anuleaza('falsa');
  assert.ok((await peLoc(alta)).ok);
  assert.deepEqual(f.incarcate, [['c.nc', 'Easy 3Draw']]);
});

test('a cincea recenzie a lui 3.Bu: un „Da” la verificarea pornirii pe care fluxul îl refuză (mașina în Hold) nu socotește văzut nici programul, nici avertismentul WiFi; Pornește-ul următor întreabă din nou (felia 3.Bu-6)', async () => {
  const { s, evenimente, pune } = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }, { transport: 'retea' }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  const inc = m.incarca('ext.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  await intrebare(f);
  ultima(f).raspunde(true);
  assert.ok((await inc).ok);
  // Fereastra, ca la butonul Pornește: trimite pornirea fluxului (cel adevărat), cu ce i-a spus învelișul despre avertisment.
  const arataLaPornire: boolean[] = [];
  const apoi = (a: boolean): void => { arataLaPornire.push(a); s.eveniment({ tip: 'start' }); };
  m.verificaPornire(apoi);
  assert.deepEqual([ultima(f).fel, ultima(f).wifi], ['verifica', true]);
  // Cât stă deschisă confirmarea, cineva apasă pauza de pe mașină: Hold. „Da”, iar fluxul refuză pornirea.
  pune({ flux: { ...s.stare().flux, raport: raport('Hold') } });
  ultima(f).raspunde(true);
  assert.equal(s.stare().flux.faza, 'pregatit');
  // Confirmarea a arătat avertismentul (`true`), dar nimic nu se socotește văzut: nici avertismentul (învelișul nu-l socotește),
  // nici programul.
  assert.deepEqual([arataLaPornire, f.avertizat, f.pornite, evenimente], [[true], 0, [], ['incarca', 'start']]);
  // Mașina iar Idle („~”): Pornește întreabă din nou; după „Da” cu pornirea primită de flux, programul e confirmat.
  pune({ flux: { ...s.stare().flux, raport: raport('Idle'), proaspat: true } });
  const n = f.confirmari.length;
  m.verificaPornire(apoi);
  assert.equal(f.confirmari.length, n + 1);
  ultima(f).raspunde(true);
  assert.ok(lucrareInceputa(s.stare().flux.faza));
  const n2 = f.confirmari.length;
  m.verificaPornire(apoi);
  assert.equal(f.confirmari.length, n2);
  assert.deepEqual(arataLaPornire, [true, true, false]);
});

test('a cincea recenzie a lui 3.Bu: o pornire cerută de extensie, cu „Da”, pe care sesiunea o refuză (o procedură în curs) nu socotește văzut nici programul, nici avertismentul WiFi (felia 3.Bu-6)', async () => {
  const st = sesiuneFalsa(sesiune({ faza: 'pregatit', program: program(10), raport: raport('Idle'), proaspat: true }, { transport: 'retea' }));
  // Ca sesiunea cât ține o procedură (zero-ul, palparea): pornirea se refuză, deși fluxul ar primi-o (`refuzPornire` trece).
  let procedura = false;
  const s: SesiuneInvelis = { ...st.s, eveniment: (e) => { if (e.tip !== 'start' || !procedura) st.s.eveniment(e); } };
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  const inc = m.incarca('ext.nc', octeti('G21\nG54\nG0 X1\nM2\n'), 'Proba');
  await intrebare(f);
  ultima(f).raspunde(true);
  assert.ok((await inc).ok);
  const refuzata = m.porneste('Proba');
  assert.equal(ultima(f).wifi, true);
  procedura = true;
  ultima(f).raspunde(true);
  assert.deepEqual(await peLoc(refuzata), { ok: false, cod: 'faza' });
  // Fereastra n-a aflat nicio pornire: avertismentul nu e socotit văzut, iar programul n-a fost confirmat (Pornește întreabă).
  assert.deepEqual([f.pornite, f.avertizat], [[], 0]);
  m.verificaPornire(() => {});
  assert.equal(ultima(f).fel, 'verifica');
  ultima(f).raspunde(false);
  // Fără procedură, „Da” pornește: fereastra află pornirea, cu avertismentul arătat în confirmare.
  procedura = false;
  const pornita = m.porneste('Proba');
  ultima(f).raspunde(true);
  assert.deepEqual(await peLoc(pornita), { ok: true, rezultat: null });
  assert.deepEqual([f.pornite, f.avertizat], [[true], 1]);
});

test('a șasea recenzie a lui 3.Bu: o pornire cerută de extensie pe un program care începe cu o oprire (M0, M1) e primită de flux, deși trece direct în barieră: extensia primește `ok`, avertismentul e socotit văzut, programul confirmat (felia 3.Bu-7)', async () => {
  for (const oprire of ['M0', 'M1']) {
    const { s, evenimente } = sesiuneFalsa(sesiune({ faza: 'liber', raport: raport('Idle'), proaspat: true }, { transport: 'retea' }));
    const { f, fi } = fereastraFalsa();
    const m = invelisMasina(s, fi);
    assert.ok((await peLoc(m.incarca('oprire.nc', octeti(`${oprire}\nG21\nG54\nG0 X1\nM2\n`), 'Proba'))).ok, oprire);
    const p = m.porneste('Proba');
    assert.equal(ultima(f).wifi, true, oprire);
    ultima(f).raspunde(true);
    assert.deepEqual(await peLoc(p), { ok: true, rezultat: null }, oprire);
    // Pornirea a plecat: fluxul a trecut, în același pas, la oprirea de pe prima linie.
    assert.deepEqual([evenimente, s.stare().flux.faza], [['incarca', 'start'], 'bariera'], oprire);
    assert.deepEqual([f.pornite, f.avertizat], [[true], 1], oprire);
    // Programul e confirmat: Pornește din fereastră nu mai întreabă (fluxul l-ar refuza oricum, lucrarea e pornită).
    const n = f.confirmari.length;
    let apoi = 0;
    m.verificaPornire(() => { apoi += 1; });
    assert.deepEqual([f.confirmari.length, apoi], [n, 1], oprire);
  }
});

test('felia 3.Bu-8: și la verificarea din fereastră, un program de la o extensie care începe cu o pauză (M0) e confirmat de „Da” urmat de pornire, deși fluxul trece direct în barieră', async () => {
  // Presupunerea pe care se sprijină regula comună (`pornireaPrimita`): înaintea unui start, faza nu e o lucrare pornită
  // (pornirea se cere doar din `pregatit`, `terminat` sau `pierdut`: `refuzPornire`, `refuzStart`), deci o fază de lucrare
  // pornită citită imediat după evenimentul `start` e chiar pornirea primită, nu o lucrare de dinainte.
  for (const faza of ['pregatit', 'terminat', 'pierdut'] as const) assert.equal(lucrareInceputa(faza), false, faza);
  const { s } = sesiuneFalsa(sesiune({ faza: 'liber', raport: raport('Idle'), proaspat: true }, { transport: 'retea' }));
  const { f, fi } = fereastraFalsa();
  const m = invelisMasina(s, fi);
  assert.ok((await peLoc(m.incarca('oprire.nc', octeti('M0\nG21\nG54\nG0 X1\nM2\n'), 'Proba'))).ok);
  // Fereastra, ca la butonul Pornește: trimite pornirea fluxului (cel adevărat), după verificare.
  const arataLaPornire: boolean[] = [];
  const apoi = (a: boolean): void => { arataLaPornire.push(a); s.eveniment({ tip: 'start' }); };
  m.verificaPornire(apoi);
  assert.deepEqual([ultima(f).fel, ultima(f).wifi], ['verifica', true]);
  ultima(f).raspunde(true);
  assert.equal(s.stare().flux.faza, 'bariera');
  // Pornirea a fost primită: programul e confirmat, deci Pornește-ul următor nu mai întreabă.
  const n = f.confirmari.length;
  m.verificaPornire(apoi);
  assert.deepEqual([f.confirmari.length, arataLaPornire], [n, [true, false]]);
});
