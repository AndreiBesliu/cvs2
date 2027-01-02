import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TASTE_UNELTE, UNELTE } from '../../src/app/desenCalcul.ts';
import { numeScurt } from '../../src/app/editareCalcul.ts';
import { FELURI_ALINIERE } from '../../src/geom/aliniere.ts';
import { CAMPURI_AVANSATE } from '../../src/cam/feliere/campuri.ts';
import { enCarcasa } from '../../src/i18n/carcasa.en.ts';
import { roCarcasa } from '../../src/i18n/carcasa.ro.ts';
import { enEditare } from '../../src/i18n/editare.en.ts';
import { roEditare } from '../../src/i18n/editare.ro.ts';
import { enImprimanta } from '../../src/i18n/imprimanta.en.ts';
import { roImprimanta } from '../../src/i18n/imprimanta.ro.ts';
import { enMasina } from '../../src/i18n/masina.en.ts';
import { roMasina } from '../../src/i18n/masina.ro.ts';
import { en } from '../../src/i18n/mesaje.en.ts';
import { ro } from '../../src/i18n/mesaje.ro.ts';
import { ACTIUNI_DOCUMENT } from '../../src/ui/actiuniDocument.ts';
import { ACTIUNI_EDITARE, ACTIUNI_FISIERE } from '../../src/app/actiuniEditare.ts';
import { ACTIUNI_MODULE } from '../../src/app/actiuniModule.ts';
import { enTraseu } from '../../src/i18n/traseu.en.ts';
import { roTraseu } from '../../src/i18n/traseu.ro.ts';
import { ACTIUNI_EXPORT } from '../../src/ui/actiuniExport.ts';
import { ACTIUNI_IMPORT } from '../../src/ui/actiuniImport.ts';
import { ACTIUNI_VEDERE } from '../../src/ui/actiuniVedere.ts';
import { ACTIUNI_EXTENSII } from '../../src/ui/actiuniExtensii.ts';
import { TASTE } from '../../src/ui/scurtaturi.ts';
import { normalizeazaCautare } from '../../src/docs/cautare.ts';
import { citesteManual, EroareManual, genereazaManualul, sursaManual, verificaLegaturi, verificaLimbile } from '../../scripts/manual.ts';
import { capitolPentru, esteManual, LIMBI_MANUAL, type LimbaManual, type Manual } from '../../shared/manual.ts';
import { randuriMeniuCont, type IdMeniuCont } from '../../src/app/meniuCont.ts';

/**
 * Poarta de acoperire a manualului (documentația live, ADR 0058): fiecare ușă a interfeței (acțiunile registrului,
 * uneltele și controalele editării) e acoperită de un capitol, în ambele limbi, iar capitolul o numește cu eticheta ei din
 * interfață (partea dinaintea parantezei sau a celor două puncte). O etichetă schimbată, o acțiune nouă sau un control nou
 * în bara editării fără capitol fac proba să cadă: manualul nu rămâne în urma interfeței. Plus: scurtăturile din
 * `src/ui/scurtaturi.ts` și tastele uneltelor stau în capitolul „scurtaturi”; generatorul refuză sursele greșite.
 */

type Usa = { readonly id: string; readonly eticheta: Readonly<Record<LimbaManual, string>> };

const dictionar = {
  ro: { ...ro, ...roEditare, ...roMasina, ...roImprimanta, ...roCarcasa, ...roTraseu } as Record<string, unknown>,
  en: { ...en, ...enEditare, ...enMasina, ...enImprimanta, ...enCarcasa, ...enTraseu } as Record<string, unknown>,
};
const eticheta = (cheie: string): Record<LimbaManual, string> => {
  const r = dictionar.ro[cheie], e = dictionar.en[cheie];
  if (typeof r !== 'string' || typeof e !== 'string') throw new Error(`cheia „${cheie}” nu e un text simplu în ambele dicționare`);
  return { ro: r, en: e };
};

/** Ușile interfeței: registrul de acțiuni, apoi bara și extensia editării (ce nu trece prin registru). */
const USI: readonly Usa[] = [
  ...[...ACTIUNI_DOCUMENT, ...ACTIUNI_VEDERE, ...ACTIUNI_IMPORT, ...ACTIUNI_EXPORT, ...ACTIUNI_EXTENSII].map((a) => ({ id: a.id, eticheta: eticheta(a.eticheta) })),
  // Acțiunile editării (ADR 0254 §2, felia 28.2↑-2): uneltele, alinierea, oglindirea, înclinarea, offsetul, booleanul,
  // verificarea, Lipire, Grilă și vederea 3D, care erau ușile butoanelor lor.
  ...ACTIUNI_EDITARE.map((a) => ({ id: a.id, eticheta: eticheta(a.eticheta) })),
  // Rândurile modulelor aduse la cerere (felia 28.2↑-7): Mașina, „Salvează ca rol…”, „Animează”.
  ...ACTIUNI_MODULE.map((a) => ({ id: a.id, eticheta: eticheta(a.eticheta) })),
  ...ACTIUNI_FISIERE.map((a) => ({ id: a.id, eticheta: eticheta(a.eticheta) })),
  // Butonul Extensii (ADR 0127): F1 în fereastra unei extensii deschide capitolul lor (ADR 0160 §A).
  { id: 'extensii.buton', eticheta: eticheta('extensii.buton') },
  { id: 'editare.ghidaje', eticheta: eticheta('editare.ghidaje') },
  { id: 'editare.aliniere', eticheta: eticheta('editare.aliniere') },
  { id: 'editare.aliniere-bloc', eticheta: eticheta('editare.aliniere-bloc') },
  // Tăierea vectorilor (ADR 0180): butonul Taie din extensia barei.
  { id: 'editare.taiere', eticheta: eticheta('editare.taiere') },
  // Conversia vectorilor (ADR 0180, felia 10.3↑d): butonul Convertește, lângă Taie.
  { id: 'editare.conversie', eticheta: eticheta('editare.conversie') },
  { id: 'editare.traseu', eticheta: eticheta('editare.traseu.bara') },
  { id: 'editare.text.fonturi', eticheta: eticheta('editare.text.fonturi') },
  { id: 'editare.text.aldin', eticheta: eticheta('editare.text.aldin') },
  { id: 'editare.text.cursiv', eticheta: eticheta('editare.text.cursiv') },
  { id: 'editare.text.vertical', eticheta: eticheta('editare.text.vertical') },
  { id: 'editare.text.caseta', eticheta: eticheta('editare.text.caseta') },
  // Restul pragului textului (ADR 0138): unitatea mărimii, lățimea și înălțimea literelor, crenarea fontului.
  { id: 'editare.text.unitate', eticheta: eticheta('editare.text.unitate') },
  { id: 'editare.text.proportii.latime', eticheta: eticheta('editare.text.proportii.latime') },
  { id: 'editare.text.proportii.inaltime', eticheta: eticheta('editare.text.proportii.inaltime') },
  { id: 'editare.text.crenare', eticheta: eticheta('editare.text.crenare') },
  // Spațierea literelor alese (ADR 0138 §5), rândul de sub textul panoului.
  { id: 'editare.text.spatieri', eticheta: eticheta('editare.text.spatieri') },
  // Textul în anvelopă (ADR 0184, felia 10.6↑b): bifa care îl scoate.
  { id: 'editare.text.anvelopa.scoate', eticheta: eticheta('editare.text.anvelopa.scoate') },
  // Relieful din text (ADR 0325 §3, felia 19.1↑e): butonul din panoul textului.
  { id: 'editare.text.relief', eticheta: eticheta('editare.text.relief') },
  // Legarea căilor (ADR 0182, felia 10.3↑o): săgeata opțiunilor, de lângă butonul „Leagă căile” (acțiunea e în registru).
  { id: 'editare.legare.optiuni', eticheta: eticheta('editare.legare.optiuni') },
  { id: 'editare.manual', eticheta: eticheta('editare.manual') },
  { id: 'editare.meniu', eticheta: eticheta('editare.meniu') },
  { id: 'editare.sugestie', eticheta: eticheta('editare.sugestie') },
  { id: 'editare.cont', eticheta: eticheta('editare.cont') },
  // Butonul Admin din meniul global, doar pentru personal (cererea owner-ului din 24.11).
  { id: 'editare.admin', eticheta: eticheta('editare.admin') },
];

/**
 * Controalele cu `data-editare` din `src/app/Editare.tsx` și ușa care le acoperă (câmpurile stau cu unealta sau cu butonul
 * lor). Unul nou, lipsă de aici, face proba să cadă.
 */
const CONTROALE_EDITARE: Readonly<Record<string, string>> = {
  lipire: 'vedere.lipire', grila: 'vedere.grila', ghidaje: 'editare.ghidaje', 'pas-grila': 'vedere.grila', laturi: 'unealta.poligon', raza: 'unealta.cerc',
  ancora: 'unealta.transformare', colturi: 'unealta.transformare', 'alt-fix': 'unealta.transformare', 'cerc-mod': 'unealta.cerc', 'arc-fel': 'unealta.arc',
  aliniere: 'editare.aliniere', 'aliniere-bloc': 'editare.aliniere-bloc', 'vedere-3d': 'trasee.vedere-3d', manual: 'editare.manual', sugestie: 'editare.sugestie', cont: 'editare.cont', admin: 'editare.admin',
  retea: 'document.copiaza-in-retea',
  // Butonul benzii violet (ADR 0210 §2): «Desprinde-o doar pe aceasta».
  desprinde: 'piesa.desprinde',
  offset: 'vectori.offset', inclinare: 'vectori.inclinare', verificare: 'vectori.verifica', taiere: 'editare.taiere',
  conversie: 'editare.conversie',
  'boolean-uneste': 'vectori.boolean-uneste', 'boolean-scade': 'vectori.boolean-scade', 'boolean-intersecteaza': 'vectori.boolean-intersecteaza', 'leaga-caile': 'document.leaga-caile', 'optiuni-legare': 'editare.legare.optiuni', grupeaza: 'document.grupeaza', degrupeaza: 'document.degrupeaza', 'nod-colt': 'unealta.noduri', 'nod-ambele': 'unealta.noduri', 'nod-o-parte': 'unealta.noduri', 'nod-desparte': 'unealta.noduri', 'nod-leaga': 'unealta.noduri',
};

// Numele scurt al unei etichete (înaintea parantezei sau a celor două puncte, fără „…”) e cel din `editareCalcul.ts`: același
// nume scrie și rândurile meniului de clic dreapta (ADR 0103).

const citeste = (cale: string): string => readFileSync(new URL(`../../${cale}`, import.meta.url), 'utf8');
const manuale = (): Manual[] => LIMBI_MANUAL.map((l) => citesteManual(citeste(sursaManual(l)), l, sursaManual(l)));

/** Problemele de acoperire ale unui manual, față de uși (lista goală: totul acoperit). */
function lipsuri(m: Manual, usi: readonly Usa[]): string[] {
  const out: string[] = [];
  const cunoscute = new Map(usi.map((u) => [u.id, u]));
  for (const u of usi) if (!m.capitole.some((c) => c.acopera.includes(u.id))) out.push(`${m.limba}: „${u.id}” nu e acoperită de niciun capitol`);
  for (const c of m.capitole) {
    const text = `${c.titlu}\n${c.text}`.toLocaleLowerCase(m.limba);
    for (const id of c.acopera) {
      const u = cunoscute.get(id);
      if (!u) {
        out.push(`${m.limba}: capitolul „${c.id}” acoperă „${id}”, care nu e o ușă a interfeței`);
        continue;
      }
      const nume = numeScurt(u.eticheta[m.limba]);
      if (!text.includes(nume.toLocaleLowerCase(m.limba))) out.push(`${m.limba}: capitolul „${c.id}” acoperă „${id}” fără s-o numească („${nume}”)`);
    }
  }
  return out;
}

test('ușile: fiecare are o etichetă cu nume scurt, fără id-uri repetate (sunt 150)', () => {
  assert.equal(new Set(USI.map((u) => u.id)).size, USI.length);
  for (const u of USI) for (const l of LIMBI_MANUAL) assert.ok(numeScurt(u.eticheta[l]).length >= 2, `${u.id} (${l})`);
  assert.equal(numeScurt('Transformare (S): mânerele'), 'Transformare');
  assert.equal(numeScurt('Importă SVG…'), 'Importă SVG');
  assert.equal(numeScurt('Oglindește orizontal: stânga ↔ dreapta (Shift+H)'), 'Oglindește orizontal');
  // Gruparea (ADR 0130) a adus a 69-a ușă, fila Proiectare (ADR 0132) a 70-a, comutatorul Ca bloc (ADR 0150) a 71-a,
  // textul încă patru: aldinul și cursivul (ADR 0123), verticalul (ADR 0141) și caseta (ADR 0142); verificarea
  // vectorilor (ADR 0124), a 76-a, iar reparațiile ei (acțiunea `document.repara`, ADR 0124 §10), a 77-a. Din linia
  // extensiilor: butonul Extensii, pentru F1 în fereastra unei extensii (ADR 0160 §A), și „Trimite la extensie” (ADR 0166).
  // Restul textului (ADR 0138), încă cinci: unitatea mărimii, lățimea și înălțimea literelor, crenarea fontului și spațierea
  // literelor alese (§5). Tăierea vectorilor (ADR 0180), încă patru: butonul Taie și acțiunea `document.taie`, butonul
  // Convertește și acțiunea `document.converteste`. Fila Imprimanta (ADR 0190, felia 3.6g), încă una: `vedere.imprimanta`.
  // Unealta Cuțit (ADR 0181, felia 10.3↑f), încă una: `unealta.cutit`. Foile (ADR 0210 §1), încă nouă: foaia nouă,
  // duplicată, ștearsă, mutată sus și jos, numele și materialul ei, mutarea selecției pe altă foaie, foaia de dinainte și
  // următoarea; apoi comutatorul „Toate foile pe pânză” (felia 11.1↑b) și celelalte uși ale planșelor. Raportul foilor și
  // lista de tăiere (ADR 0210 §6, felia 11.6↑), încă una: `export.raport`. Fereastra Aspectul (ADR 0250 §3, felia 28.1↑b),
  // încă una: `vedere.aspect`. „Trimite la mașină” (ADR 0250, felia 28.1↑d), încă una: `export.trimite`. Imaginile foii
  // (ADR 0272, felia 25.8↑a), încă una: `foaie.imagini`. Legarea căilor (ADR 0182, felia 10.3↑o), încă două: acțiunea
  // `document.leaga-caile` și opțiunile legării. Biblioteca extensiilor (ADR 0231, felia 3.Xh-3), încă una:
  // `extensii.biblioteca`. Fereastra „Frezele mele” (ADR 0300 §3, felia 16.A↑a), încă una: `vedere.freze`. Butonul Admin
  // (ADR 0132 §11, felia 14.C↑d), încă una: `editare.admin`. Cotele (ADR 0330, felia 10.4↑a-2), încă două: unealta Cote și
  // acțiunea `foaie.cote`. Fereastra Setări (ADR 0330 §6, felia 10.4↑a-3), încă una: `vedere.setari`. „Arată cotele” (ADR
  // 0330 §5, felia 10.4↑a-4), încă una: `vedere.cote`. „Fă desen din cotă” (ADR 0330 §8, felia 10.4↑d-2), încă una:
  // `foaie.desen-din-cota`. Fereastra „Proiectele” (ADR 0370 §6, felia 15.C↑a-2), încă una: `vedere.proiecte`. „Importă” și
  // „Exportă” (ADR 0294, felia 28.8↑v): `export.program` (Exportă G-code, din paletă) în locul butonului vectorilor, plecat.
  // „Salvează în fișier” (ADR 0370 §4, felia 15.C↑d), încă una: `vedere.salveaza-fisier`. Relieful din text (ADR 0325 §3,
  // felia 19.1↑e), încă una: `editare.text.relief`. Unealta Arc (felia 6.X↑), încă una: `unealta.arc`. Zoomul cu un pas
  // (ADR 0250, felia 28.1↑e), încă două: `vedere.mareste` și `vedere.micsoreaza`. Ghilotina (ADR 0308 §2, felia 17.B↑b), încă
  // una: `document.ghilotina`. Textul în anvelopă (ADR 0184, felia 10.6↑b), încă una: `editare.text.anvelopa.scoate`.
  // „Taie în felii…” (ADR 0394 §3, felia 21.C↑c-2), încă una: `document.taie-felii`. Comutatorul Ghidaje (ADR 0250, felia
  // 28.1↑t), încă una: `editare.ghidaje`. Clipboardul (ADR 0254 §3, felia 28.2↑-1), încă patru: `document.decupeaza`,
  // `document.copiaza`, `document.lipeste`, `document.lipeste-pe-loc`. Conturul reliefului (ADR 0328, felia 19.1↑m-2), încă
  // una: `foaie.contur-relief`. Chenarul vectorial (ADR 0187, felia 10.8↑b), încă una: `foaie.chenar`. Guilloche-ul (ADR 0188, felia 10.9↑c), încă una: `foaie.guilloche`.
  assert.equal(USI.length, 150);
});

test('fiecare ușă e acoperită, în ambele limbi, de un capitol care o numește cu eticheta din interfață', () => {
  for (const m of manuale()) assert.deepEqual(lipsuri(m, USI), [], m.limba);
});

test('poarta are dinți: o ușă scoasă din capitol, o etichetă schimbată, o ușă necunoscută sunt prinse', () => {
  const [m] = manuale();
  assert.ok(m);
  const fara = { ...m, capitole: m.capitole.map((c) => ({ ...c, acopera: c.acopera.filter((u) => u !== 'export.gcode') })) };
  assert.ok(lipsuri(fara, USI).some((x) => x.includes('„export.gcode” nu e acoperită')));
  const alta = USI.map((u) => (u.id === 'document.duplica-selectia' ? { ...u, eticheta: { ro: 'Clonează', en: 'Clone' } } : u));
  assert.ok(lipsuri(m, alta).some((x) => x.includes('„document.duplica-selectia” fără s-o numească („Clonează”)')));
  const straina = { ...m, capitole: m.capitole.map((c, k) => (k === 0 ? { ...c, acopera: [...c.acopera, 'document.inexistent'] } : c)) };
  assert.ok(lipsuri(straina, USI).some((x) => x.includes('„document.inexistent”, care nu e o ușă')));
});

/**
 * Controalele panoului mașinii (`data-masina` în `src/app/PanouMasina.tsx`) și eticheta fiecăruia, care trebuie numită în
 * capitolul „masina” (null: un control fără etichetă proprie, numit prin altul). Unul nou, lipsă de aici, face proba să cadă.
 */
const CONTROALE_MASINA: Readonly<Record<string, string | null>> = {
  conecteaza: 'masina.conecteaza', simulata: 'masina.simulata', viteza: 'masina.viteza', deconecteaza: 'masina.deconecteaza',
  export: 'masina.program.export', fisier: 'masina.program.fisier', 'fisier-ales': null, start: 'masina.start', reia: 'masina.reia',
  continua: 'masina.continua', pauza: 'masina.pauza', eliberare: 'masina.eliberare', opreste: 'masina.opreste',
  deblocheaza: 'masina.deblocheaza', comanda: 'masina.comanda', trimite: null, 'export-fisier': 'masina.program.export.fisier',
  wcs: 'masina.wcs', 'wcs-program': 'masina.wcs.treci', jog: 'masina.jog', 'pas-jog': 'masina.jog.pas', 'avans-jog': 'masina.jog.avans',
  'anuleaza-jog': 'masina.jog.opreste', 'zero-xy': 'masina.zero.xy', 'zero-z': 'masina.zero.z', 'palpare-grosime': 'masina.palpare.grosime',
  'palpare-distanta': 'masina.palpare.distanta', 'palpare-avans': 'masina.palpare.avans', palpeaza: 'masina.palpare.porneste',
  // Cardul codului controlerului (ADR 0085, `PanouCod.tsx`).
  'cod-repornire': 'masina.opreste', 'cod-deblocare': 'masina.deblocheaza', 'cod-eliberare': 'masina.eliberare', 'cod-jog': 'masina.cod.la-jog',
  'cod-palpare': 'masina.cod.la-palpare', 'cod-ascunde': 'masina.cod.ascunde', 'deblocheaza-oricum': 'masina.deblocare.oricum',
  'deblocare-renunta': 'masina.deblocare.renunta',
  // Legătura prin WiFi (ADR 0119): formularul și avertismentul de dinaintea primei porniri.
  'conecteaza-wifi': 'masina.conecteaza-wifi', 'wifi-profil': 'masina.wifi.profil', 'wifi-adresa': 'masina.wifi.adresa',
  'wifi-port': 'masina.wifi.port', 'wifi-conecteaza': 'masina.wifi.conecteaza', 'wifi-renunta': 'masina.wifi.renunta',
  'start-wifi': 'masina.wifi.porneste-oricum', 'start-wifi-renunta': 'masina.wifi.renunta',
  // Alegerea, căutarea și asistentul podului (ADR 0136, `ConectareWifi.tsx`); rândurile rețelelor văzute de pod și numele unei
  // rețele ascunse se numesc prin „Rețelele văzute de pod” și „Altă rețea”.
  'wifi-tinuta': 'masina.wifi.conecteaza', 'wifi-uita': 'masina.wifi.uita', 'wifi-cauta': 'masina.wifi.cauta', 'wifi-alta': 'masina.wifi.alta',
  'wifi-pod': 'masina.wifi.pod', 'wifi-inapoi': 'masina.wifi.inapoi', 'wifi-gasita': 'masina.wifi.conecteaza',
  'wifi-scaneaza': 'masina.wifi.scaneaza', 'wifi-scaneaza-opreste': 'masina.wifi.scaneaza.opreste',
  'pod-adresa': 'masina.pod.adresa', 'pod-verifica': 'masina.pod.verifica', 'pod-continua': 'masina.pod.continua', 'pod-retea': 'masina.pod.retele',
  'pod-retea-ascunsa': 'masina.pod.ascunsa', 'pod-retea-nume': null, 'pod-retele': 'masina.pod.retele.din-nou', 'pod-parola': 'masina.pod.parola',
  'pod-parola-pod': 'masina.pod.parola-pod', 'pod-trimite': 'masina.pod.trimite', 'pod-reia': 'masina.pod.reia', 'pod-conecteaza': 'masina.wifi.conecteaza',
  'pod-gata': 'masina.pod.gata', 'pod-cauta-iar': 'masina.pod.3.din-nou',
  // Primirea unei lucrări (ADR 0126): dialogul (`DialogLucrare.tsx`) și rândul lucrării primite.
  'lucrare-primeste': 'masina.lucrare.primeste', 'lucrare-renunta': 'masina.lucrare.renunta', 'primit-fisier': 'masina.primit.fisier',
  primit: 'masina.primit.incarca',
  // Indicatorul lucrării din meniul global (ADR 0132, `IndicatorLucrare.tsx`): pastila și butonul de lângă ea.
  indicator: 'masina.indicator.titlu', 'indicator-pauza': 'masina.pauza', 'indicator-reia': 'masina.eliberare',
  // Oprește, în indicator și în ferestrele deschise prin poarta extensiilor (felia 3.Bu-16, „Oprește peste tot”).
  'indicator-opreste': 'masina.opreste', 'opreste-dialog': 'masina.opreste',
  // Confirmarea unei porniri sau reluări cerute de o extensie (ADR 0160 §B, `ConfirmareMasina.tsx`).
  confirma: 'masina.start', 'confirma-renunta': 'masina.confirmare.nu', 'confirma-oprirea': 'masina.confirma-oprirea', 'fara-plan': null, abonament: 'masina.abonament',
};

test('fiecare control al panoului mașinii (data-masina) e numit în capitolul „masina”, în ambele limbi', () => {
  const sursa = `${citeste('src/app/PanouMasina.tsx')}
${citeste('src/app/PanouCod.tsx')}
${citeste('src/app/DialogLucrare.tsx')}
${citeste('src/app/IndicatorLucrare.tsx')}
${citeste('src/app/ConfirmareMasina.tsx')}
${citeste('src/app/ConectareWifi.tsx')}`;
  // Un `data-masina` calculat (`={…}`) ar ocoli proba: fiecare control își scrie numele.
  assert.doesNotMatch(sursa, /data-masina=\{/);
  // Oprește din ferestrele porții (`OpresteMasina`, scris cu `createElement`).
  const oprire = [...citeste('src/ui/escapeFereastra.ts').matchAll(/'data-masina': '([a-z0-9-]+)'/g)].map((x) => x[1]!);
  assert.deepEqual(oprire, ['opreste-dialog']);
  const controale = [...new Set([...[...sursa.matchAll(/data-masina="([a-z0-9-]+)"/g)].map((x) => x[1]!), ...oprire])].sort();
  assert.ok(controale.length >= 33, `${controale.length} controale`);
  for (const m of manuale()) {
    const cap = m.capitole.find((c) => c.id === 'masina');
    assert.ok(cap, `${m.limba}: capitolul „masina”`);
    const text = `${cap.titlu}\n${cap.text}`.toLocaleLowerCase(m.limba).replace(/\s+/g, ' ');
    for (const c of controale) {
      assert.ok(c in CONTROALE_MASINA, `controlul data-masina="${c}" lipsește din CONTROALE_MASINA (și din manual)`);
      const cheie = CONTROALE_MASINA[c];
      if (!cheie) continue;
      // Numele fără parametri („Zero XY ({wcs})” → „Zero XY”, „Treci pe {wcs}” → „Treci pe”).
      const nume = numeScurt(eticheta(cheie)[m.limba].replace(/\s*\{[a-z]+\}/g, '')).toLocaleLowerCase(m.limba);
      assert.ok(text.includes(nume), `${m.limba}: „${nume}” (data-masina="${c}") nu e în capitolul „masina”`);
    }
  }
});

/**
 * Controalele ferestrei Imprimanta (`data-imprimanta` în `src/app/PanouImprimanta.tsx`, ADR 0190) și eticheta fiecăruia, care
 * trebuie numită în capitolul „imprimanta”. Unul nou, lipsă de aici, face proba să cadă.
 */
const CONTROALE_IMPRIMANTA: Readonly<Record<string, string>> = {
  tinuta: 'imprimanta.tinuta.conecteaza', uita: 'imprimanta.tinuta.uita', adresa: 'imprimanta.adresa', conecteaza: 'imprimanta.conecteaza',
  cauta: 'imprimanta.cauta', 'cauta-opreste': 'imprimanta.cauta.opreste', pauza: 'imprimanta.pauza', reia: 'imprimanta.reia',
  opreste: 'imprimanta.opreste', 'oprire-confirma': 'imprimanta.oprire.confirma', 'oprire-renunta': 'imprimanta.oprire.renunta',
  deconecteaza: 'imprimanta.deconecteaza', 'fisiere-reimprospateaza': 'imprimanta.fisiere.reimprospateaza', porneste: 'imprimanta.porneste',
  'pat-gol': 'imprimanta.pornire.pat-gol', 'pornire-confirma': 'imprimanta.pornire.confirma', 'pornire-renunta': 'imprimanta.pornire.renunta',
  'jurnal-copiaza': 'imprimanta.jurnal.copiaza',
  // Trimiterea unui `.gcode` (felia 3.6h).
  trimite: 'imprimanta.trimite', 'trimite-alt': 'imprimanta.trimite.alt', 'trimite-confirma': 'imprimanta.trimite.confirma',
  'trimite-oricum': 'imprimanta.trimite.oricum', 'trimite-renunta': 'imprimanta.trimite.renunta', 'trimite-reia': 'imprimanta.trimite.reia',
  'trimite-porneste': 'imprimanta.trimite.porneste', 'trimite-inchide': 'imprimanta.trimite.inchide',
  // Piesele plate din desen (felia 3.6j, ADR 0191): butonul și dialogul lui (`src/app/DialogDinDesen.tsx`).
  'din-desen': 'imprimanta.felie.din-desen', 'din-e3d': 'imprimanta.e3d.deschide', 'e3d-stl': 'imprimanta.e3d.stl', 'felie-ce-foaie': 'imprimanta.felie.ce.foaie', 'felie-ce-selectie': 'imprimanta.felie.ce.selectie',
  'felie-ce-piesa': 'imprimanta.felie.ce.piesa', 'felie-piesa': 'imprimanta.felie.ce.piesa', 'felie-inaltime': 'imprimanta.felie.inaltime.camp',
  'felie-material': 'imprimanta.felie.material', 'felie-calitate': 'imprimanta.felie.calitate', 'felie-duza': 'imprimanta.felie.duza',
  'felie-pat': 'imprimanta.felie.pat-temp', 'felie-pereti': 'imprimanta.felie.pereti', 'felie-umplere': 'imprimanta.felie.umplere',
  'felie-brim': 'imprimanta.felie.brim', 'felie-avansat': 'imprimanta.felie.avansat', 'felie-implicite': 'imprimanta.felie.implicite',
  'felie-strat': 'imprimanta.felie.strat', 'felie-trimite': 'imprimanta.felie.trimite', 'felie-salveaza': 'imprimanta.felie.salveaza',
  'felie-renunta': 'imprimanta.felie.renunta', 'felie-deplasari': 'imprimanta.felie.deplasari',
  // Felia 3.6l: piesa „după CNC” și înălțimea (una pentru toate, a fiecărei piese; rândul unei piese poartă numele ei).
  'felie-dupa-cnc': 'imprimanta.felie.dupa-cnc', 'felie-inaltime-toate': 'imprimanta.felie.inaltime.toate',
  'felie-inaltime-piese': 'imprimanta.felie.inaltime.piese', 'felie-inaltime-piesa': 'imprimanta.felie.inaltime.piese',
  // Felia 3.6p (ADR 0193): pauza la un strat (rândul unei pauze din listă poartă stratul ei).
  'felie-pauza': 'imprimanta.felie.pauza', 'felie-pauza-du': 'imprimanta.felie.pauze', 'felie-pauza-nota': 'imprimanta.felie.pauza.nota',
  'felie-pauza-scoate': 'imprimanta.felie.pauza.scoate',
  // Felia 3.6o (ADR 0192): comenzile din timpul imprimării (un ventilator, oricare: `data-ventilator` spune care).
  lumina: 'imprimanta.lumina', ventilator: 'imprimanta.ventilatoare', 'ventilator-camp': 'imprimanta.ventilatoare',
  viteza: 'imprimanta.viteza', 'viteza-camp': 'imprimanta.viteza', 'viteza-suta': 'imprimanta.reglaj.suta', debit: 'imprimanta.debit',
  'debit-camp': 'imprimanta.debit', 'debit-suta': 'imprimanta.reglaj.suta', 'tinta-duza': 'imprimanta.tinta.duza',
  'tinta-pat': 'imprimanta.tinta.pat', preincalzeste: 'imprimanta.preincalzeste', 'preincalzeste-material': 'imprimanta.preincalzeste',
  raceste: 'imprimanta.raceste', 'incalzeste-raceste': 'imprimanta.raceste', racire: 'imprimanta.racire.bifa',
  'racire-minute': 'imprimanta.racire.bifa', homing: 'imprimanta.homing', 'homing-pat-gol': 'imprimanta.pornire.pat-gol',
  'homing-confirma': 'imprimanta.homing.confirma', 'homing-renunta': 'imprimanta.homing.renunta',
  // Felia 3.6r (ADR 0193 §C): anularea unei piese, din placă (`src/app/PlacaImprimanta.tsx`) și confirmarea ei.
  'anuleaza-piesa': 'imprimanta.anulare.buton', 'anulare-confirma': 'imprimanta.anulare.confirma',
  'anulare-renunta': 'imprimanta.anulare.renunta', 'anulare-retrage': 'imprimanta.anulare.retrage',
  // Felia 3.6s (ADR 0194 §A): cardul Notificările și banda vestirilor (`src/app/VestiriImprimanta.tsx`); bifele evenimentelor
  // sunt un singur control (`data-eveniment` spune care).
  'notificari-porneste': 'imprimanta.notificari.porneste', 'notificare-eveniment': 'imprimanta.notificari.cand',
  'notificari-sunet': 'imprimanta.notificari.sunet', 'notificari-sistem': 'imprimanta.notificari.sistem',
  'notificari-titlu': 'imprimanta.notificari.titlu', 'notificari-legare': 'imprimanta.notificari.legare',
  'anunt-deschide': 'imprimanta.anunt.deschide', 'anunt-inchide': 'imprimanta.anunt.inchide',
  // Felia 3.6t (ADR 0194 §B): cardul Istoricul (`src/app/IstoricImprimanta.tsx`; câmpul de preț e unul pentru toate materialele,
  // `data-material` spune care) și bifa estimării care învață, din „Din desen…”.
  'istoric-csv': 'imprimanta.istoric.csv', 'istoric-goleste': 'imprimanta.istoric.goleste',
  'istoric-goleste-confirma': 'imprimanta.istoric.goleste.confirma', 'istoric-goleste-renunta': 'imprimanta.istoric.goleste.renunta',
  'istoric-pret': 'imprimanta.istoric.pret', 'istoric-putere': 'imprimanta.istoric.putere', 'istoric-kwh': 'imprimanta.istoric.kwh',
  'felie-corecteaza': 'imprimanta.felie.corecteaza',
  // Felia 3.6u (ADR 0194 §C): filmul unei imprimări, în cardul Istoricul.
  'istoric-film': 'imprimanta.istoric.film',
  // Din 3.6v, eroarea explicată: pagina codului și lista codurilor.
  'eroare-wiki': 'imprimanta.eroare.wiki', 'eroare-lista': 'imprimanta.eroare.lista',
};

test('fiecare control al ferestrei Imprimanta (data-imprimanta) e numit în capitolul „imprimanta”, în ambele limbi', () => {
  // Din 3.6r, și placa are controale (anularea unei piese).
  const fereastra = citeste('src/app/PanouImprimanta.tsx') + citeste('src/app/PlacaImprimanta.tsx') + citeste('src/app/VestiriImprimanta.tsx')
    + citeste('src/app/IstoricImprimanta.tsx') + citeste('src/app/EroareImprimanta.tsx');
  // Din 3.Cu-2, și lista pieselor trimise din Easy 3Draw („Descarcă STL”), în dialog.
  const dialog = citeste('src/app/DialogDinDesen.tsx') + citeste('src/app/PieseEasy3Draw.tsx');
  assert.doesNotMatch(fereastra, /data-imprimanta=\{/);
  assert.doesNotMatch(dialog, /data-imprimanta=\{/);
  // În dialog, câmpurile numerice primesc controlul prin `data="felie-…"` (al lui `CampNumar`).
  const controale = [...new Set([
    ...[...fereastra.matchAll(/data-imprimanta="([a-z0-9-]+)"/g)].map((x) => x[1]!),
    ...[...dialog.matchAll(/data-imprimanta="([a-z0-9-]+)"|\bdata="(felie-[a-z0-9-]+)"/g)].map((x) => (x[1] ?? x[2])!),
  ])].sort();
  assert.deepEqual(controale, Object.keys(CONTROALE_IMPRIMANTA).sort(), 'fiecare control din fereastră, și doar ele, în CONTROALE_IMPRIMANTA');
  for (const m of manuale()) {
    const cap = m.capitole.find((c) => c.id === 'imprimanta');
    assert.ok(cap, `${m.limba}: capitolul „imprimanta”`);
    const text = `${cap.titlu}\n${cap.text}`.toLocaleLowerCase(m.limba).replace(/\s+/g, ' ');
    for (const c of controale) {
      const nume = numeScurt(eticheta(CONTROALE_IMPRIMANTA[c] ?? '')[m.limba]).toLocaleLowerCase(m.limba);
      assert.ok(text.includes(nume), `${m.limba}: „${nume}” (data-imprimanta="${c}") nu e în capitolul „imprimanta”`);
    }
  }
});

test('fiecare setare din „Avansat” (piesele plate, ADR 0191) și grupul ei sunt numite în capitolul „imprimanta”, în ambele limbi', () => {
  for (const m of manuale()) {
    const cap = m.capitole.find((c) => c.id === 'imprimanta');
    assert.ok(cap, `${m.limba}: capitolul „imprimanta”`);
    const text = `${cap.titlu}\n${cap.text}`.toLocaleLowerCase(m.limba).replace(/\s+/g, ' ');
    for (const g of CAMPURI_AVANSATE) {
      const chei = [`imprimanta.felie.g.${g.grup}`, ...g.campuri.map((c) => `imprimanta.felie.c.${c.k}`)];
      for (const k of chei) {
        const nume = numeScurt(eticheta(k)[m.limba]).toLocaleLowerCase(m.limba);
        assert.ok(text.includes(nume), `${m.limba}: „${nume}” (${k}) nu e în capitolul „imprimanta”`);
      }
    }
  }
});

/**
 * Controalele extensiilor (`data-extensii` în `src/extensii/`, ADR 0127) și eticheta fiecăruia, numită în capitolul
 * „extensii” (null: un control fără etichetă proprie: fișierul ales, rândul unei extensii și fila ei, cu numele ei, ×).
 */
const CONTROALE_EXTENSII: Readonly<Record<string, string | null>> = {
  buton: 'extensii.buton', 'fisier-ales': null, deschide: null, fila: null, 'inchide-fereastra': null,
  // meniul: drumul spre bibliotecă și „Actualizează” în rândul unei extensii instalate (ADR 0231)
  biblioteca: 'extensii.biblioteca.rand', 'biblioteca-actualizeaza': 'extensii.actualizare.actualizeaza',
  // fereastra bibliotecii: filele, rândurile listei, pagina cu gesturile ei, pachetele din afara bibliotecii
  'fila-toate': 'extensii.biblioteca.fila-toate', 'fila-instalate': 'extensii.biblioteca.fila-instalate', 'rand-biblioteca': null,
  'inchide-biblioteca': null, 'inapoi-lista': 'extensii.biblioteca.inapoi', 'biblioteca-reincearca': 'extensii.biblioteca.reincearca',
  'pagina-instaleaza': 'extensii.biblioteca.instaleaza', 'pagina-actualizeaza': 'extensii.biblioteca.actualizeaza',
  'pagina-deschide': 'extensii.instalare.deschide', 'pagina-scoate': 'extensii.gestionare.scoate',
  'din-fisier': 'extensii.din-fisier', 'din-adresa': 'extensii.din-adresa',
  // pagina fără nicio extensie de arătat: aceleași două drumuri (ADR 0232 §B.8)
  'pagina-din-fisier': 'extensii.din-fisier', 'pagina-din-adresa': 'extensii.din-adresa',
  // căutarea și categoriile (ADR 0233): câmpul, pastilele rafturilor (și cele de pe pagină), drumurile unei căutări goale;
  // „Caută în toate categoriile (N)” poartă numărul în paranteză, deci nu se poate căuta ca nume: manualul o spune oricum
  'cauta-extensie': 'extensii.biblioteca.cauta', categorie: 'extensii.biblioteca.categorii', 'categorie-pagina': null,
  'arata-toate': 'extensii.biblioteca.arata-toate', 'in-toate-categoriile': null,
  // captura mărită (ADR 0232 §C.12): imaginea din pagină și cele trei butoane-semn ale ei
  captura: null, 'captura-inapoi': null, 'captura-inainte': null, 'captura-inchide': null,
  // ferestrele de confirmare: un pachet din fișier sau de la o adresă, o versiune care cere ceva în plus
  adresa: 'extensii.adresa.camp', descarca: 'extensii.adresa.descarca', renunta: 'extensii.instalare.renunta', instaleaza: 'extensii.instalare.instaleaza',
  actualizeaza: 'extensii.actualizare.actualizeaza', 'deschide-instalata': 'extensii.instalare.deschide', 'inchide-instalata': 'extensii.instalare.inchide',
  // întrebarea de la „Scoate” (ADR 0231 §B.4)
  'scoate-confirma': 'extensii.gestionare.scoate', 'scoate-pastreaza': 'extensii.scoatere.pastreaza',
  // întrebarea de la închidere, cu lucru nesalvat (ADR 0164 §C)
  'inchidere-ramai': 'extensii.inchidere.ramai', 'inchidere-inchide': 'extensii.inchidere.inchide',
  // o extensie care n-a pornit sau pornește greu: cele trei ieșiri și detaliile (ADR 0232 §A.1)
  'porneste-din-nou': 'extensii.stare.din-nou', 'vezi-in-biblioteca': 'extensii.stare.biblioteca', 'inchide-extensia': 'extensii.stare.inchide',
  'copiaza-detalii': 'extensii.stare.copiaza',
  // fereastra refuzului unui pachet (ADR 0232 §A.4)
  'alt-fisier': 'extensii.refuz.alt-fisier', 'alta-adresa': 'extensii.refuz.alta-adresa', 'inchide-refuz': 'extensii.refuz.inchide', 'inchide-dupa-lucrare': 'extensii.refuz.inchide',
  'instaleaza-din-nou': 'extensii.refuz.din-nou',
  // banda extensiilor: cererile venite cât mașina se mișcă (poarta, ADR 0154, felia 3.Bu-9); eticheta se schimbă cu felul
  'banda-deschide': 'extensii.banda.deschide.imprimanta', 'banda-renunta': 'extensii.banda.renunta.imprimanta',
  // banda strânsă (de la două cereri, sau pe telefon; felia 3.Bu-10): un singur buton, cu numărul cererilor
  'banda-arata': null,
};

test('fiecare control al extensiilor (data-extensii) e numit în capitolul „extensii”, în ambele limbi', () => {
  const sursa = ['Extensii.tsx', 'Instalare.tsx', 'Biblioteca.tsx', 'parti.tsx', 'StarePornire.tsx', 'CapturaMarita.tsx'].map((f) => citeste(`src/extensii/${f}`)).join('\n');
  assert.doesNotMatch(sursa, /data-extensii=\{/);
  const controale = [...new Set([...sursa.matchAll(/data-extensii="([a-z0-9-]+)"/g)].map((x) => x[1]!))].sort();
  assert.deepEqual(controale, Object.keys(CONTROALE_EXTENSII).sort());
  for (const m of manuale()) {
    const cap = m.capitole.find((c) => c.id === 'extensii');
    assert.ok(cap, `${m.limba}: capitolul „extensii”`);
    const text = `${cap.titlu}\n${cap.text}`.toLocaleLowerCase(m.limba).replace(/\s+/g, ' ');
    for (const c of controale) {
      const cheie = CONTROALE_EXTENSII[c];
      if (!cheie) continue;
      // Numele fără parametri („Actualizează la {versiune}” → „Actualizează la”).
      const nume = numeScurt(eticheta(cheie)[m.limba].replace(/\s*\{[a-z]+\}/g, '')).toLocaleLowerCase(m.limba);
      assert.ok(text.includes(nume), `${m.limba}: „${nume}” (data-extensii="${c}") nu e în capitolul „extensii”`);
    }
  }
});

test('fiecare control cu data-editare din bara editării are ușa lui (un control nou cere capitolul lui)', () => {
  const sursa = readFileSync(new URL('../../src/app/Editare.tsx', import.meta.url), 'utf8');
  const controale = [...new Set([...sursa.matchAll(/data-editare="([a-z0-9-]+)"/g)].map((x) => x[1]!))].sort();
  assert.ok(controale.length >= 8, controale.join(', '));
  for (const c of controale) {
    const usa = CONTROALE_EDITARE[c];
    assert.ok(usa, `controlul data-editare="${c}" n-are ușă în manual (CONTROALE_EDITARE)`);
    assert.ok(USI.some((u) => u.id === usa), `${c} → ${usa}`);
  }
  // Și ușile ajutorului după context (F1, `usaDeAcum` din Editare) sunt acoperite.
  for (const id of ['export.gcode', 'import.svg', 'vedere.paleta', 'vedere.aspect', 'vedere.freze', 'vedere.setari', 'vedere.proiecte', 'vedere.masina', 'trasee.vedere-3d', ...UNELTE.map((u) => `unealta.${u}`)]) {
    assert.match(sursa, id.startsWith('unealta.') ? /`unealta\.\$\{unealta\}`/ : new RegExp(`'${id.replace('.', '\\.')}'`));
    for (const m of manuale()) assert.ok(capitolPentru(m, id), `${m.limba}: F1 pe „${id}” n-are capitol`);
  }
});

/**
 * Rândurile meniului contului (ADR 0120), cu ușa care le acoperă și cheia textului de pe rând: manualul și sugestia au
 * ușile lor de dinainte, aspectul (ADR 0250 §3), frezele (ADR 0300 §3) și setările (ADR 0330 §6) pe a acțiunii lor din paletă, iar logarea, panoul, raportările (ADR 0116 §C)
 * și ieșirea stau în capitolul contului. Un rând nou, lipsă de aici, face proba să cadă.
 */
const RANDURI_MENIU_CONT: Readonly<Record<IdMeniuCont, { readonly usa: string; readonly cheie: string }>> = {
  cont: { usa: 'editare.cont', cheie: 'editare.cont.al-meu' },
  intra: { usa: 'editare.cont', cheie: 'editare.cont.intra' },
  abonament: { usa: 'editare.cont', cheie: 'editare.cont.abonament' },
  raportari: { usa: 'editare.cont', cheie: 'editare.cont.raportari' },
  manual: { usa: 'editare.manual', cheie: 'editare.manual' },
  aspect: { usa: 'vedere.aspect', cheie: 'editare.cont.aspect' },
  setari: { usa: 'vedere.setari', cheie: 'editare.cont.setari' },
  freze: { usa: 'vedere.freze', cheie: 'editare.cont.freze' },
  proiecte: { usa: 'vedere.proiecte', cheie: 'editare.cont.proiecte' },
  raporteaza: { usa: 'editare.cont', cheie: 'editare.cont.raporteaza' },
  sugestie: { usa: 'editare.sugestie', cheie: 'editare.sugestie' },
  iesi: { usa: 'editare.cont', cheie: 'editare.cont.iesi' },
};

test('fiecare rând al meniului contului are ușa lui, iar capitolul ușii îi spune numele', () => {
  // Fără cont, cu adresa neconfirmată și cu contul deschis (raportările cer un drept primit).
  const neconfirmat = { uid: 'u1', email: 'ana@exemplu.ro', nume: 'Ana', drept: null };
  const deschis = { ...neconfirmat, drept: { plan: 'gratuit', capabilitati: [], pana: null, calculatLa: 0, zileOffline: 7 } as const };
  const randuri = new Set([null, neconfirmat, deschis].flatMap((c) => randuriMeniuCont(c, true)).filter((r) => r !== null));
  assert.deepEqual([...randuri].sort(), Object.keys(RANDURI_MENIU_CONT).sort());
  for (const id of randuri) {
    const r = RANDURI_MENIU_CONT[id];
    assert.ok(USI.some((u) => u.id === r.usa), `${id} → ${r.usa}`);
    for (const m of manuale()) {
      const c = capitolPentru(m, r.usa);
      assert.ok(c, `${m.limba}: ușa „${r.usa}” n-are capitol`);
      const nume = numeScurt(eticheta(r.cheie)[m.limba]).toLocaleLowerCase(m.limba);
      assert.ok(`${c.titlu}\n${c.text}`.toLocaleLowerCase(m.limba).includes(nume), `${m.limba}: „${nume}” (rândul ${id}) nu e în capitolul „${c.id}”`);
    }
  }
});

test('capitolul scurtăturilor are fiecare tastă a aplicației și a uneltelor, cu numele acțiunii ei', () => {
  for (const m of manuale()) {
    const c = m.capitole.find((x) => x.id === 'scurtaturi');
    assert.ok(c, m.limba);
    const text = c.text.toLocaleLowerCase(m.limba);
    for (const [tasta, actiune] of TASTE) {
      assert.ok(c.text.includes(`\`${tasta}\``), `${m.limba}: tasta ${tasta}`);
      const u = USI.find((x) => x.id === actiune);
      assert.ok(u && text.includes(numeScurt(u.eticheta[m.limba]).toLocaleLowerCase(m.limba)), `${m.limba}: ${tasta} → ${actiune}`);
    }
    for (const [tasta, unealta] of Object.entries(TASTE_UNELTE)) {
      assert.ok(c.text.includes(`\`${tasta.toUpperCase()}\``), `${m.limba}: tasta uneltei ${tasta}`);
      const u = USI.find((x) => x.id === `unealta.${unealta}`)!;
      assert.ok(text.includes(numeScurt(u.eticheta[m.limba]).toLocaleLowerCase(m.limba)), `${m.limba}: ${tasta} → ${unealta}`);
    }
    // F6, Shift + F6 și Shift + F10 (felia 28.1↑g): zonele aranjamentului și meniul de clic dreapta din tastatură.
    for (const t of ['Shift+H', 'Shift+V', 'F1', 'Esc', 'F6', 'Shift+F6', 'Shift+F10']) assert.ok(c.text.includes(`\`${t}\``), `${m.limba}: ${t}`);
  }
});

test('generatorul: ambele limbi cu aceleași capitole, fișiere valide pentru aplicație, metadatele scoase din text', () => {
  const fisiere = genereazaManualul(citeste);
  assert.deepEqual([...fisiere.keys()], ['manual/ro.json', 'manual/en.json']);
  const [ro2, en2] = [...fisiere.values()].map((s) => JSON.parse(s) as unknown);
  assert.ok(esteManual(ro2) && esteManual(en2));
  assert.deepEqual(ro2.capitole.map((c) => c.id), en2.capitole.map((c) => c.id));
  assert.ok(ro2.capitole.length >= 12);
  for (const c of [...ro2.capitole, ...en2.capitole]) assert.ok(!c.text.includes('%%') && c.text.length > 200, c.id);
  assert.equal(ro2.titlu, 'Manualul CNC Vector Studio');
});

test('generatorul refuză: fără titlu, capitol fără id, id repetat sau greșit, metadate în alt loc, cheie necunoscută', () => {
  const ok = '# M\n\n## A\n%% capitol: a\n%% acopera: export.gcode\n\nText.\n\n## B\n%% capitol: b\n\nAlt text.\n';
  const m = citesteManual(ok, 'ro', 'x.md');
  assert.deepEqual(m.capitole.map((c) => [c.id, c.titlu, c.text, c.acopera]), [['a', 'A', 'Text.', ['export.gcode']], ['b', 'B', 'Alt text.', []]]);
  const cade = (text: string, motiv: RegExp): void => { assert.throws(() => citesteManual(text, 'ro', 'x.md'), (e: unknown) => e instanceof EroareManual && motiv.test(e.message)); };
  cade('## A\n%% capitol: a\n', /începe cu „# Titlu”/);
  cade('# M\n## A\nText.\n', /n-are „%% capitol: id”/);
  cade('# M\n## A\n\n%% capitol: a\n', /doar imediat sub titlul/);
  cade('# M\n## A\n%% capitol: a\n## B\n%% capitol: a\n', /deja al altui capitol/);
  cade('# M\n## A\n%% capitol: A_1\n', /litere mici/);
  cade('# M\n## A\n%% capitol: a\n%% culoare: rosu\n', /cheie necunoscută/);
  cade('# M\n## A\n%% capitol: a\n%% acopera: exportgcode\n', /grup\.nume/);
  cade('# M\nText liber.\n## A\n%% capitol: a\n', /nu stă text/);
  cade('# M\n## A\n%% capitol: a\n# Alt titlu\n', /un singur „# ”/);
  // Într-un bloc de cod, `%%` și `##` sunt text.
  const cod = citesteManual('# M\n## A\n%% capitol: a\n\n```\n%% nu e metadată\n## nici titlu\n```\n', 'ro', 'x.md');
  assert.equal(cod.capitole.length, 1);
  assert.match(cod.capitole[0]!.text, /%% nu e metadată\n## nici titlu/);
});

test('generatorul refuză limbile cu alte capitole și linkurile spre capitole care nu există', () => {
  const a = citesteManual('# M\n## A\n%% capitol: a\n\nVezi [B](#b).\n## B\n%% capitol: b\n\nT.\n', 'ro', 'ro.md');
  const b = citesteManual('# M\n## B\n%% capitol: b\n\nT.\n## A\n%% capitol: a\n\nT.\n', 'en', 'en.md');
  assert.throws(() => { verificaLimbile([a, b]); }, /nu sunt cele din/);
  verificaLegaturi(a);
  const rupt = citesteManual('# M\n## A\n%% capitol: a\n\nVezi [X](#x), nu `[Y](#y)`.\n', 'ro', 'ro.md');
  assert.throws(() => { verificaLegaturi(rupt); }, /link spre „#x”/);
});

test('căutarea din manual ignoră diacriticele și literele mari', () => {
  assert.equal(normalizeazaCautare('Rotește ȘI Ăsta'), 'roteste si asta');
});
