/**
 * Regulile de import din `PLAN.md` §3.3. Fiecare regulă are o capcană în `test/capcane/`: un fișier care o încalcă
 * intenționat. `scripts/verifica-importuri.mjs` cere EXACT încălcările capcanelor, nici mai multe, nici mai puține.
 * Dacă o regulă ajunge să nu mai prindă nimic (o cale greșită, o expresie stricată), capcana ei dispare din raport și
 * CI-ul pică: plasa nu poate fi vidă în tăcere.
 *
 * Căile acceptă `test/capcane/<modul>/` alături de `src/<modul>/`, ca fiecare capcană să cadă sub regula ei.
 */
const modul = (nume) => `^(src|test/capcane)/${nume}/`;

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'fara-cicluri',
      severity: 'error',
      comment: 'Fără dependențe circulare în codul nostru. Cavalier, adus în repo, are cicluri interne (registrele care rup '
        + 'ciclul de rulare); ele rămân închise acolo, prin regula fațadei de mai jos.',
      from: { pathNot: '^src/geom/cavalier/' },
      to: { circular: true },
    },
    {
      name: 'cavalier-doar-prin-fatada',
      severity: 'error',
      comment: 'Codul cavalier se folosește doar prin fațada src/geom/offset.ts (T5, ADR 0005).',
      from: { path: '^(src|test/capcane)/', pathNot: '^src/geom/(cavalier/|offset\.ts$)' },
      to: { path: '^src/geom/cavalier/' },
    },
    {
      name: 'oracolele-fara-src',
      severity: 'error',
      comment: 'Oracolele judecă rezultatul fără să împrumute nimic din codul judecat (zero importuri din src/).',
      from: { path: '^test/(oracles|capcane/oracles)/' },
      to: { path: '^src/' },
    },
    {
      name: 'geom-izolat',
      severity: 'error',
      comment: 'Geometria nu importă nimic din restul aplicației.',
      from: { path: modul('geom') },
      to: { path: '^src/', pathNot: '^src/geom/' },
    },
    {
      name: 'i18n-izolat',
      severity: 'error',
      comment: 'Textele nu importă nimic din restul aplicației.',
      from: { path: modul('i18n') },
      to: { path: '^src/', pathNot: '^src/i18n/' },
    },
    {
      name: 'docs-izolat',
      severity: 'error',
      comment: 'Cititorul de markdown (src/docs, ADR 0048) nu importă nimic din restul aplicației: îl folosesc adminul, '
        + 'documentația live și generatorul de la build, fiecare cu linkurile lui.',
      from: { path: modul('docs') },
      to: { path: '^src/', pathNot: '^src/docs/' },
    },
    {
      name: 'shared-izolat',
      severity: 'error',
      comment: 'Catalogul comun (client + server) nu importă nimic din src/.',
      from: { path: '^(shared|test/capcane/shared)/' },
      to: { path: '^src/' },
    },
    {
      name: 'model-doar-geom',
      severity: 'error',
      comment: 'Modelul documentului importă doar geometria.',
      from: { path: modul('model') },
      to: { path: '^src/', pathNot: '^src/(model|geom)/' },
    },
    {
      name: 'io-doar-model-geom',
      severity: 'error',
      comment: 'Ușile de import și de export (src/io) aduc fișierele la document: importă doar modelul și geometria. '
        + 'Textele le traduce interfața, din codurile lor (ADR 0035).',
      from: { path: modul('io') },
      to: { path: '^src/', pathNot: '^src/(io|model|geom)/' },
    },
    {
      name: 'text-doar-io-model-geom',
      severity: 'error',
      comment: 'Textul (src/text, ADR 0105) face din fonturi contururi pentru document, ca o ușă de import: importă doar '
        + 'regulile căii comune ușilor (src/io), modelul și geometria. Interfața îl cheamă, nu invers.',
      from: { path: modul('text') },
      to: { path: '^src/', pathNot: '^src/(text|io|model|geom)/' },
    },
    {
      name: 'relief-doar-model-geom',
      severity: 'error',
      comment: 'Relieful (src/relief, ADR 0310, PLAN.md 3.3) importă doar geometria și modelul documentului (tipurile, JSON-ul '
        + 'canonic): grila, dalele, harta și compunerea sunt pure; le cheamă workerul reliefului (src/jobs) și CAM-ul.',
      from: { path: modul('relief') },
      to: { path: '^src/', pathNot: '^src/(relief|model|geom)/' },
    },
    {
      name: 'model3d-doar-model-geom',
      severity: 'error',
      comment: 'Modelele 3D (src/model3d, ADR 0350, ADR 0351) importă doar geometria, modelul documentului și trigonometria '
        + 'proprie (src/sim/unghi.ts): rețeaua, cititoarele, așezarea și câmpul conservativ sunt pure; le cheamă workerul '
        + 'modelului (src/jobs) și CAM-ul.',
      from: { path: modul('model3d') },
      to: { path: '^src/', pathNot: '^src/((model3d|model|geom)/|sim/unghi\\.ts$)' },
    },
    {
      name: 'cam-fara-post-sim-masina-interfata',
      severity: 'error',
      comment: 'CAM-ul produce IR; nu știe de post, de simulare, de mașină sau de interfață.',
      from: { path: modul('cam') },
      to: { path: '^src/(post|sim|machine|ui|canvas|admin|app|cloud)/' },
    },
    {
      name: 'post-doar-ir',
      severity: 'error',
      comment: 'Postul importă doar IR-ul și contractele lui: nu știe de document și nu face geometrie.',
      from: { path: modul('post') },
      to: { path: '^src/', pathNot: '^src/(post|ir)/' },
    },
    {
      name: 'sim-doar-ir',
      severity: 'error',
      comment: 'Simularea importă doar IR-ul (și tipurile sculelor).',
      from: { path: modul('sim') },
      to: { path: '^src/', pathNot: '^src/(sim|ir)/' },
    },
    {
      name: 'bazinul-fara-interfata',
      severity: 'error',
      comment: 'Bazinul de workere (src/jobs) transportă joburile grele: simularea (ADR 0047), calculul CAM (ADR 0109: CAM-ul, '
        + 'postul, estimarea) și trasarea din imagine (ADR 0220). Importă domeniul de sub el, nu interfața, pânza, adminul, '
        + 'mașina, ușile sau norul.',
      // Calculul importului stă în regula lui: el citește prin ușile 2D.
      from: { path: modul('jobs'), pathNot: '^src/jobs/calculImport\\.ts$' },
      to: { path: '^src/', pathNot: '^src/(jobs|sim|cam|post|ir|model|trasare|relief|model3d)/' },
    },
    {
      name: 'calculul-importului-doar-usile',
      severity: 'error',
      comment: 'Calculul din workerul importului (ADR 0157, felia 3.Bx-6) citește prin ușile 2D (src/io), deci are voie '
        + 'doar la cei trei cititori ai lui (PDF, EPS, DXF), nu la alte uși sau la altceva din aplicație.',
      from: { path: '^(src/jobs/calculImport\\.ts|test/capcane/calcul-import/)' },
      to: { path: '^src/', pathNot: '^src/io/(pdf|eps|dxf)\\.ts$' },
    },
    {
      name: 'calculul-importului-doar-din-lucrator',
      severity: 'error',
      comment: 'Calculul importului aduce cititorii 2D: din jobs îl cer doar workerul lui și bazinul (în Node, în proces). '
        + 'Altfel, cititorii ar ajunge și în alte workere.',
      from: { path: modul('jobs'), pathNot: '^src/jobs/(lucratorImport|bazinImport)\\.ts$' },
      to: { path: '^src/jobs/calculImport\\.ts$' },
    },
    {
      name: 'cam-fara-cote',
      severity: 'error',
      comment: 'Cotele nu se taie (ADR 0330 §8): stau pe foaie, nu în piese, iar CAM-ul, postul, simularea și bazinul nu le '
        + 'citesc. G-code-ul e același, octet cu octet, cu și fără cote (test/unit/cote.neatinse.test.ts).',
      from: { path: '^(src|test/capcane)/(cam|post|sim|jobs)/' },
      to: { path: '^src/model/(cote\\w*|judecataCote|jurnalCote|puncteCote|desenCota|serieCote|cifreSuprapuse)\\.ts$' },
    },
    {
      name: 'trasare-izolat',
      severity: 'error',
      comment: 'Trasarea din imagine (src/trasare, ADR 0220) e pură: pixelii intră, căile ies. Nu importă nimic din aplicație; '
        + 'o cheamă workerul trasării (src/jobs), iar ușa importului îi face căile document.',
      from: { path: modul('trasare') },
      to: { path: '^src/', pathNot: '^src/trasare/' },
    },
    {
      name: 'masina-fara-post-si-document',
      severity: 'error',
      comment: 'Senderul primește programul ca date (octeți + manifest); nu importă postul și nici documentul.',
      from: { path: modul('machine') },
      to: { path: '^src/(post|model|cam|geom)/' },
    },
    {
      name: 'interfata-prin-actiuni',
      severity: 'error',
      comment: 'Interfața, pânza și adminul ajung la domeniu doar prin registrul de acțiuni (src/ui/actiuni*) și prin '
        + 'protocolul workerelor (PLAN.md 3.3).',
      from: { path: '^(src|test/capcane)/(ui|canvas|admin)/', pathNot: '^src/ui/actiuni' },
      to: { path: '^src/(model|geom|cam|ir|post|sim|machine|relief|model3d)/' },
    },
    {
      name: 'functiile-doar-shared',
      severity: 'error',
      comment: 'Funcțiile Firebase importă doar catalogul comun.',
      from: { path: '^(functions/src|test/capcane/functions)/' },
      to: { path: '^src/' },
    },
    {
      name: 'cvs2-fara-extensii',
      severity: 'error',
      comment: 'Codul lui cvs2 nu importă nimic dintr-o extensie, afară de tipurile lui HostApi (ADR 0127 §F).',
      from: { path: '^(src|shared|test/capcane/gazda)/' },
      to: { path: '^extensii/', pathNot: '^extensii/api\.ts$' },
    },
    {
      name: 'extensia-doar-api',
      severity: 'error',
      comment: 'O extensie importă din cvs2 doar tipurile lui HostApi (extensii/api.ts), nu module ale aplicației (ADR 0127 §F).',
      from: { path: '^(extensii/[^/]+|test/capcane/extensie)/' },
      to: { path: '^(src|shared|scripts|functions)/' },
    },
  ],
  options: {
    parser: 'swc',
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)node_modules/|^(dist|docs)/' },
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      extensions: ['.ts', '.tsx', '.js', '.mjs', '.cjs', '.d.ts'],
    },
    moduleSystems: ['es6', 'cjs'],
  },
};
