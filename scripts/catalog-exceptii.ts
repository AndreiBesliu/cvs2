/**
 * Excepțiile catalogului controalelor (ADR 0262; felia 10.9↑d): atributele de nume scrise ca expresie (`data-camp={…}`) pe
 * controalele editorului, pe care `scripts/catalog-controale.ts` nu le poate citi, deci nu intră în catalog și clicul pe
 * ele nu pleacă cu nume. Fiecare stă aici cu motivul ei; o expresie nouă, care nu e aici, oprește scriptul (și proba
 * `test/unit/utilizare.catalog.test.ts`), cu fișierul și rândul: ori se scrie literal (`data-camp="aseaza-x"`), ori intră
 * aici, cu motivul. O excepție fără expresia ei în sursă oprește și ea scriptul, deci lista rămâne exactă.
 *
 * Din felia 10.9↑e (pe arborele sintactic din 10.9↑e-3, `catalog-valori.ts`, cu regulile din e-4 … e-9), scriptul citește
 * singur valorile unei condiții între șiruri scrise (`c ? 'a' : 'b'`), ale unui nume legat de parametrul întâi al lui `.map(`
 * pe o listă scrisă sau pe un `const` de modul neexportat cu o listă scrisă (cu o săgeată scrisă pe loc, cu cel mult 2
 * parametri, fără rest), ori de un parametru obligatoriu `v: 'a' | 'b'` al unei funcții numite, și ale unui șablon făcut din
 * ele: acelea intră în catalog fără excepție, iar o excepție rămasă pentru ele oprește scriptul. Regula e prudentă, pe nume
 * (felia 10.9↑e-9): o altă legare sau o scriere a numelui oriunde în funcția care îl leagă îl face necunoscut, deci o
 * excepție.
 *
 * Cheia: fișierul, atributul și expresia, cu spațiile strânse (nu rândul, care se mută). Doar editorul (fără `src/admin/`).
 */

/** De ce un atribut de nume e o expresie. */
export type MotivExceptie = 'cod' | 'generat' | 'date' | 'referinta';

/** Ce înseamnă fiecare motiv (în raportul scriptului). */
export const MOTIVE: Readonly<Record<MotivExceptie, string>> = {
  cod: 'făcut din valorile codului (o listă, o cheie, o proprietate primită): nu din textul omului, dar nici scris de mână',
  generat: 'un id făcut de React (`useId`): se schimbă de la o randare la alta, deci n-ar numi nimic',
  date: 'din datele omului sau ale documentului (un font, o piesă, o ancoră din text): nu pleacă niciodată (ADR 0262)',
  referinta: '`aria-labelledby` arată spre alt id: nu e numele controlului',
};

/** [fișierul, atributul, expresia, motivul]. */
export const EXCEPTII: readonly (readonly [string, string, string, MotivExceptie])[] = [
  ["src/app/App.tsx", "data-icona", "id", 'cod'],
  ["src/app/Aspectul.tsx", "aria-labelledby", "e ? `aspect-nume-${id} aspect-eticheta-${id}` : `aspect-nume-${id}`", 'referinta'],
  ["src/app/CampuriFinisare.tsx", "data-camp", "numeCamp", 'cod'],
  ["src/app/CampuriTesire.tsx", "data-camp", "numeCamp", 'cod'],
  ["src/app/CampuriTextura.tsx", "data-camp", "numeCamp", 'cod'],
  ["src/app/DialogCsv.tsx", "data-camp", "`csv-${cheie}`", 'cod'],
  ["src/app/DialogCsv.tsx", "data-camp", "`csv-sursa-${c}`", 'cod'],
  ["src/app/DialogCsv.tsx", "data-camp", "`csv-valoare-${c}`", 'cod'],
  ["src/app/DialogDinDesen.tsx", "id", "id", 'cod'],
  ["src/app/DialogDinDesen.tsx", "id", "`felie-h-${p.id}`", 'date'],
  ["src/app/DialogDinDesen.tsx", "id", "`felie-${c.k}`", 'cod'],
  ["src/app/DialogFonturi.tsx", "id", "f.id", 'date'],
  ["src/app/Editare.tsx", "data-editare", "id === 'manual' || id === 'sugestie' ? id : undefined", 'cod'],
  ["src/app/Editare.tsx", "data-meniu-cont", "id", 'cod'],
  ["src/app/OperatiiRelief.tsx", "data-camp", "`relief-op-p${i + 1}-${a}`", 'cod'],
  ["src/app/PanouImprimanta.tsx", "id", "inc", 'cod'],
  ["src/app/PanouImprimanta.tsx", "id", "id", 'cod'],
  ["src/app/PanouLegare.tsx", "data-legare", "`${nume}-${k}`", 'cod'],
  ["src/app/PanouText.tsx", "id", "idSpatiu", 'generat'],
  ["src/app/Raportari.tsx", "data-testid", "testid", 'cod'],
  ["src/app/Raportari.tsx", "aria-labelledby", "id", 'referinta'],
  ["src/app/Setari.tsx", "id", "id", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-${k}`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-unitate`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-fractie`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-zecimale`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-zerouri`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-rotunjire`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-separator`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-cu-unitate`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-loc`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-capete`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-extensii`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-prefix-r`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-prefix-d`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-unghiuri`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-zecimale-unghi`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-linia-razei`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-legate`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-pornire`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-dupa`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-alege`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-pe-panza`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-note`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-gauri`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-vecine`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-culoare`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-culoarea`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-lipire-${f}`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-contur`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-m-${k}`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-m-vii`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-cu-cote`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-cu-note`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-strat`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-culoare-strat`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-dxf`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-cifre-export`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-note-export`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-raport-cote`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-raport-note`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-post`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-unitati`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-origine`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-z0`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-z-sigur`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-parcare`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-parcare-x`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-parcare-y`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-supracursa`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-prin-foaie`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-drum-scurt`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-setari`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-${camp}`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-fel`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-${k}-${camp}`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-pornita`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-oprire`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-pauza`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-${k}-coboara`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-${k}-ridica`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-previzualizare`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-culori`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-tarie`", 'generat'],
  ["src/app/Setari.tsx", "id", "`${id}-${c}`", 'generat'],
  ["src/app/campuriProfil.tsx", "data-camp", "`${prefix}-${nume}`", 'cod'],
  ["src/app/campuriProfil.tsx", "data-camp", "`${prefix}-profil`", 'cod'],
  ["src/app/campuriProfil.tsx", "data-camp", "`${prefix}-raza-grosime`", 'cod'],
  ["src/docs/Markdown.tsx", "id", "`${prefixAncora}${b.ancora}`", 'date'],
  ["src/extensii/parti.tsx", "data-testid", "test", 'cod'],
  ["src/extensii/parti.tsx", "aria-labelledby", "`${test}-titlu`", 'referinta'],
  ["src/ui/CampNumeric.tsx", "data-camp", "camp", 'cod'],
  ["src/ui/CampText.tsx", "data-camp", "camp", 'cod'],
  ["src/ui/DialogExport.tsx", "data-camp", "`${pre}rest-biblioteca`", 'cod'],
  ["src/ui/DialogExport.tsx", "data-camp", "`${pre}rest-scula`", 'cod'],
  ["src/ui/DialogExport.tsx", "data-camp", "`${pre}rest-diametru`", 'cod'],
  ["src/ui/DialogExport.tsx", "data-camp", "`${pre}rest-pas`", 'cod'],
  ["src/ui/DialogExport.tsx", "data-camp", "`${pre}rest-scoate`", 'cod'],
  ["src/ui/DialogExport.tsx", "data-camp", "`${pre}rest-adauga`", 'cod'],
  ["src/ui/FereastraTrasare.tsx", "data-buton", "`trasare-grup-${id}`", 'cod'],
  ["src/ui/FisaFinisare.tsx", "data-camp", "dc", 'cod'],
  ["src/ui/FisaOperatie.tsx", "data-camp", "props['data-camp']", 'cod'],
  ["src/ui/MeniuFoaie.tsx", "data-meniu-foaie-articol", "id", 'cod'],
  ["src/ui/MeniuFoaie.tsx", "data-icona", "id", 'cod'],
  ["src/ui/Paleta.tsx", "data-icona", "e.id", 'cod'],
  ["src/ui/Paleta.tsx", "id", "`paleta-${e.id}`", 'cod'],
  ["src/ui/exportPoze.tsx", "data-camp", "camp", 'cod'],
];
