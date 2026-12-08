/**
 * Ce ține workerul PWA în cache (ADR 0045 §2): predicatul pur din `shared/precache.ts`, pe lista REALĂ de fișiere a
 * build-ului (`dist/` la felia „PWA offline”, 18.10), plus cazurile de margine. Poarta (`scripts/build-determinist.ts`)
 * aplică același predicat pe build-ul de fiecare dată și verifică manifestul workerului față de conținutul bucăților.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOAR_ONLINE, inPrecache, motivPrecache } from '../../shared/precache.ts';

/** `find dist -type f`, după `npm run build` pe arborele feliei (fără `npm run banc`, care adaugă `banc/`). */
const BUILD_REAL = [
  'assets/ExportConectat-rR2tOARF.js',
  'assets/ImportConectat-DYEWkEUO.js',
  'assets/NivelPiesa-D6qdvvci.js',
  'assets/PaginaAdmin-BgpvZvPc.js',
  'assets/PaginaAdmin-DHbMpMzy.css',
  'assets/Paleta-Cc00IWV_.js',
  'assets/PanouProprietati-B1f3aC6T.js',
  'assets/StratTraseu-BSpttvVm.js',
  'assets/actiuniAlegere-M8-q1zoq.js',
  'assets/actiuniDocumentCalcul-paL_EIGm.js',
  'assets/actiuniExportCalcul-D5gZsIhI.js',
  'assets/actiuniImportCalcul-CixfiXhb.js',
  'assets/carcasa-FK0TiwXO.js',
  'assets/conexiuneBaza-DYdQp5k3.js',
  'assets/distanta-D8RXJGbw.js',
  'assets/incarcare-h_xQ4vH4.js',
  'assets/index-By72-50K.css',
  'assets/index-xo36z9N6.js',
  'assets/inregistrare-C3ReffNb.js',
  'assets/intrariMinima-BlrQ0DaA.js',
  'assets/ir-BqxCollu.js',
  'assets/job-Civrc1Pb.js',
  'assets/lucrator-zecPKZ0t.js',
  'assets/mesaje.en-CJbzhZWY.js',
  'assets/mesaje.ro-DiAdfLkf.js',
  'assets/numar-Ba7odLDi.js',
  'assets/offset-A4evuOAL.js',
  'assets/raportor-CGLYFYQB.js',
  'assets/schemaDocument-BwcvXeKb.js',
  'assets/svgCoduri-B5dBVGAW.js',
  'assets/traseu-eeyBDnrk.js',
  'assets/traseuDesen-Ddk6spvN.js',
  'config.json',
  'favicon.svg',
  'index.html',
  'sw.js',
];

/**
 * Ce trebuie să lipsească din precache: pagina `/admin` (doar online), configurația, workerul însuși. Raportorul și baza
 * conexiunii INTRĂ (recenzia din 18.10): fila rămâne pe versiunea ei până la clic, deci și raportorul ei trebuie să rămână
 * disponibil după o publicare (altfel, prima eroare îl stinge pe toată sesiunea: 404).
 */
const ASTEPTAT_IN_AFARA: Readonly<Record<string, ReturnType<typeof motivPrecache>>> = {
  'assets/PaginaAdmin-BgpvZvPc.js': 'doar-online',
  'assets/PaginaAdmin-DHbMpMzy.css': 'doar-online',
  'config.json': 'configuratie',
  'sw.js': 'worker',
};

test('pe build-ul real: totul în precache, în afară de pagina /admin, config.json și sw.js', () => {
  for (const f of BUILD_REAL) {
    const asteptat = ASTEPTAT_IN_AFARA[f] ?? 'precache';
    assert.equal(motivPrecache(f), asteptat, f);
    assert.equal(inPrecache(f), asteptat === 'precache', f);
  }
});

test('ambele dicționare, bucățile la cerere, workerul pânzei, index.html și favicon intră', () => {
  for (const f of [
    // Dicționarele de bază sunt date din 28.10 (ADR 0095), ca mesajele modulelor (ADR 0086).
    'mesaje/ro.json', 'mesaje/en.json', 'mesaje/editare.json', 'assets/ExportConectat-rR2tOARF.js',
    'assets/ImportConectat-DYEWkEUO.js', 'assets/actiuniAlegere-M8-q1zoq.js', 'assets/lucrator-zecPKZ0t.js',
    'assets/index-By72-50K.css', 'index.html', 'favicon.svg',
  ]) assert.ok(inPrecache(f), f);
});

test('raportorul de erori și baza conexiunii intră: raportorul versiunii din filă rămâne disponibil după o publicare', () => {
  for (const f of ['assets/raportor-CGLYFYQB.js', 'assets/conexiuneBaza-DYdQp5k3.js']) {
    assert.equal(motivPrecache(f), 'precache', f);
    assert.ok(inPrecache(f), f);
  }
});

test('fonturile textului și licența lor intră (ADR 0105): textul se scrie și fără rețea; alt fel de font, sau mai adânc, nu', () => {
  for (const f of ['fonturi/roboto.ttf', 'fonturi/droid-serif.ttf', 'fonturi/LICENTA-Apache-2.0.txt', 'fonturi/CITESTE.txt']) assert.ok(inPrecache(f), f);
  for (const f of ['fonturi/roboto.woff2', 'fonturi/sub/roboto.ttf']) assert.equal(motivPrecache(f), 'necunoscut', f);
});

test('bancul vizual (`/banc/`) nu intră, oricât de adânc', () => {
  for (const f of ['banc/index.html', 'banc/poza.png', 'banc/a/b/martor.json']) assert.equal(motivPrecache(f), 'banc', f);
});

test('numele se potrivesc întregi: un prefix comun cu o bucată doar online nu o scoate din precache', () => {
  assert.ok(inPrecache('assets/PaginaAdminLista-abcdEF12.js'));
  assert.ok(inPrecache('assets/xPaginaAdmin-abcdEF12.js'));
  // Amprenta are exact 8 caractere, cu `-` și `_` printre ele (rolldown).
  assert.equal(motivPrecache('assets/PaginaAdmin-a-b_c-d1.js'), 'doar-online');
  assert.equal(motivPrecache('assets/PaginaAdmin-12345678.css'), 'doar-online');
});

test('un fișier de alt fel e „necunoscut”: poarta cere o decizie, nu-l lasă tăcut în afara precache-ului', () => {
  for (const f of ['assets/litere-abcdEF12.woff2', 'assets/poza-abcdEF12.png', 'robots.txt', 'firebase.json', 'assets/index.js', 'sub/index.html']) {
    assert.equal(motivPrecache(f), 'necunoscut', f);
    assert.equal(inPrecache(f), false, f);
  }
});

test('documentația generată (`documentatie/`, ADR 0048) nu intră: e doar online, ca pagina /admin care o cere', () => {
  for (const f of ['documentatie/roadmap.json', 'documentatie/catalog.json', 'documentatie/doc/PLAN.md', 'documentatie/doc/docs/adr/0047-nucleul-de-simulare.md']) {
    assert.equal(motivPrecache(f), 'documentatie', f);
    assert.equal(inPrecache(f), false, f);
  }
  // Doar dosarul de la rădăcină: o bucată JS cu același nume rămâne o bucată a aplicației.
  assert.equal(motivPrecache('assets/documentatie-abcdEF12.js'), 'precache');
  assert.equal(motivPrecache('sub/documentatie/roadmap.json'), 'necunoscut');
});

test('lista bucăților doar online: pagina /admin, testul pas cu pas, mașina simulată, sugestia din editor, contul, fila Utilizare, panoul abonamentului (raportorul și baza conexiunii sunt în precache)', () => {
  assert.deepEqual([...DOAR_ONLINE], [
    'PaginaAdmin', 'TestPasCuPas', 'MasinaSimulata', 'SugestieDinEditor', 'pozaPlansei', 'pozaSugestiei', 'PanouCont', 'contEditor', 'FilaUtilizare',
    'PanouAbonament',
  ]);
  // Panoul „Abonamentul” (ADR 0400 §F 15): bucata lui și stilul lui, doar online.
  assert.equal(motivPrecache('assets/PanouAbonament-B-TW5iH5.js'), 'doar-online');
  assert.equal(motivPrecache('assets/PanouAbonament-C3xYz0aB.css'), 'doar-online');
  // Fila Utilizare a adminului (ADR 0262 §7): bucata ei și stilul ei, doar online.
  assert.equal(motivPrecache('assets/FilaUtilizare-B-TW5iH5.js'), 'doar-online');
  assert.equal(motivPrecache('assets/FilaUtilizare-C3xYz0aB.css'), 'doar-online');
});

test('sugestia din editor (ADR 0111) nu intră: bucata ei și cele două împărțite, cu testul și cu /admin', () => {
  for (const f of ['assets/SugestieDinEditor-i0-EznsX.js', 'assets/pozaPlansei-ZYgoz0c-.js', 'assets/pozaSugestiei-BHR-UcY-.js']) {
    assert.equal(motivPrecache(f), 'doar-online', f);
  }
  // Un nume care doar începe la fel e altă bucată.
  assert.equal(motivPrecache('assets/pozaPlanseiNoi-ZYgoz0c-.js'), 'precache');
});

test('mașina simulată (ADR 0081) nu intră; panoul mașinii și senderul intră (merg și fără rețea)', () => {
  assert.equal(motivPrecache('assets/MasinaSimulata-D-MmqwFO.js'), 'doar-online');
  for (const f of ['assets/PanouMasina-Ab12Cd34.js', 'assets/PanouMasina-Ab12Cd34.css']) assert.equal(motivPrecache(f), 'precache', f);
});

test('testul pas cu pas (ADR 0072) nu intră: bucata lui, stilul ei și pașii din `tutorial/` sunt doar online', () => {
  for (const f of ['assets/TestPasCuPas-CjS2gzYM.js', 'assets/TestPasCuPas-WP2j6XqN.css', 'tutorial/unelte-desen.json']) {
    assert.equal(motivPrecache(f), 'doar-online', f);
    assert.equal(inPrecache(f), false, f);
  }
  assert.equal(motivPrecache('tutorial/Alt.json'), 'necunoscut');
  assert.equal(motivPrecache('tutorial/sub/unelte-desen.json'), 'necunoscut');
});

test('biblioteca extensiilor (ADR 0230) nu intră: catalogul și pachetele vin doar la instalare, de la cine instalează', () => {
  for (const f of ['extensii/catalog.json', 'extensii/trenulet-18.7.1-7542bdac.zip', 'extensii/salut-1.0.0-0123abcd.zip',
    // semnul și capturile din bibliotecă (ADR 0231 §B.1): tot doar la cine deschide biblioteca
    'extensii/trenulet-pictograma-0123abcd.svg', 'extensii/trenulet-captura-1-circuit-ro-0123abcd.webp']) {
    assert.equal(motivPrecache(f), 'biblioteca', f);
    assert.equal(inPrecache(f), false, f);
  }
  // Doar ce scrie construcția bibliotecii: alt fișier sub `extensii/` cere o decizie, ca orice fel nou.
  for (const f of ['extensii/trenulet.zip', 'extensii/trenulet-18.7.1.zip', 'extensii/api.ts', 'extensii/sub/catalog.json', 'sub/extensii/catalog.json',
    'extensii/trenulet.svg', 'extensii/trenulet-pictograma-0123abcd.png', 'extensii/captura.webp']) {
    assert.equal(motivPrecache(f), 'necunoscut', f);
  }
});
