/**
 * Legătura dintre ușa acțiunilor de document (`App`) și modul Sculptează (ADR 0381 §5, felia 22.A↑-5), în pornire (câțiva octeți):
 * - `dialog`: ușa refuză acum orice schimbare a documentului pentru un dialog (`dialogDeschis`, scris de `App` la fiecare randare,
 *   deci și cât bucata unui dialog leneș încă se încarcă): tușele își așteaptă atunci pasul de anulare, iar tastele nu sunt ale modului;
 * - `nepuse`: câte tușe are nepuse fiecare mod montat (tragerea în curs și cele trimise); `nesalvat()` le socotește muncă
 *   nesalvată, deci browserul (reîncărcarea, închiderea filei) și fereastra „Proiectele” întreabă înainte de plecare.
 */
export const usaSculptura = { dialog: false, nepuse: new Set<() => number>() };
