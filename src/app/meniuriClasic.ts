import type { CheieSimpla } from '../i18n/t.ts';
import { FELURI_ALINIERE } from '../geom/aliniere.ts';
import { UNELTE } from './desenCalcul.ts';
import { idAliniere, idUnealta } from './actiuniEditare.ts';
import { MENIURI_CLASIC } from '../ui/aranjamentClasic.ts';

/**
 * Conținutul barei de meniuri a Clasicului (ADR 0254 §2, felia 28.2↑-3): fiecare meniu e o listă de rânduri, iar fiecare
 * rând e id-ul unei acțiuni a registrului (ADR 0250: „nimic nu ocolește ușa unică a acțiunilor”), un separator sau un
 * submeniu. Eticheta, starea, motivul și tasta vin din registru, ca la paletă; aici e doar ordinea.
 *
 * Un rând al unui modul nemontat (Mașina înainte de prima deschidere, „Salvează ca rol…” fără o formă aleasă, „Animează”
 * fără traseu) lipsește din registru: meniul îl arată oprit, cu eticheta și motivul de aici (`LIPSA`).
 *
 * Abatere de la tabla de pe canvas (13.11, opt meniuri, cu Vedere): ADR 0254 §2 are șapte, iar scheletul arată șapte nume
 * de la prima randare; rândurile vederii (Lipire, Grilă, cotele, zoomul, tema) stau în submeniul Vedere din Editare.
 */
export type RandMeniu = string | '-' | { readonly sub: CheieSimpla; readonly randuri: readonly string[] };

/** Litera fiecărui meniu (Alt + litera), în ordinea din `MENIURI_CLASIC`; Extensii ia X (E e al Editării). */
export const LITERE_MENIURI: readonly string[] = ['f', 'e', 'v', 't', 'm', 'x', 'a'];

/** Rândul Ajutorului care deschide manualul (F1): nu e o acțiune a registrului, îl dă modulul editării. */
export const RAND_MANUAL = 'ajutor.manual';

export const CONTINUT_MENIURI: Readonly<Record<(typeof MENIURI_CLASIC)[number], readonly RandMeniu[]>> = {
  'clasic.meniu.fisier': [
    'vedere.proiecte', 'vedere.salveaza-fisier', '-', 'import.svg', 'export.gcode', 'export.vectori', 'export.raport', '-',
    'vedere.freze', 'vedere.setari', 'vedere.aspect',
  ],
  'clasic.meniu.editare': [
    'istoric.anuleaza', 'istoric.reface', '-', 'document.decupeaza', 'document.copiaza', 'document.lipeste', 'document.lipeste-pe-loc',
    'document.duplica-selectia', 'document.sterge-selectia', '-', 'document.grupeaza', 'document.degrupeaza', '-',
    {
      sub: 'clasic.sub.vedere',
      randuri: ['vedere.lipire', 'vedere.grila', 'vedere.cote', 'vedere.toate-foile', '-', 'vedere.potriveste', 'vedere.mareste',
        'vedere.micsoreaza', '-', 'vedere.lista', 'vedere.proprietati', 'vedere.tema'],
    },
  ],
  'clasic.meniu.vectori': [
    { sub: 'clasic.sub.unelte', randuri: UNELTE.map(idUnealta) },
    '-',
    { sub: 'clasic.sub.aliniere', randuri: FELURI_ALINIERE.map(idAliniere) },
    { sub: 'clasic.sub.copiere', randuri: ['document.duplica-selectia', 'piesa.inca', 'piesa.plus-unu', 'piesa.desprinde'] },
    { sub: 'clasic.sub.boolean', randuri: ['vectori.boolean-uneste', 'vectori.boolean-scade', 'vectori.boolean-intersecteaza'] },
    '-',
    'vectori.oglindeste-orizontal', 'vectori.oglindeste-vertical', 'vectori.inclinare', 'vectori.offset', '-',
    'document.leaga-caile', 'vectori.verifica',
  ],
  'clasic.meniu.trasee': [
    'vedere.traseu', 'trasee.animeaza', 'trasee.vedere-3d', '-', 'taiere.salveaza-rol', 'export.ordine', '-', 'export.trimite',
  ],
  'clasic.meniu.masina': [
    'vedere.masina', '-', 'masina.conecteaza-usb', 'masina.conecteaza-wifi', '-', 'masina.deschide-program', 'masina.porneste',
    'masina.pauza', 'masina.opreste', '-', 'vedere.imprimanta',
  ],
  'clasic.meniu.extensii': ['extensii.biblioteca', 'extensii.din-fisier', 'extensii.easy3draw', '-', 'extensii.trimite-selectia'],
  'clasic.meniu.ajutor': [RAND_MANUAL, 'vedere.paleta'],
};

/**
 * Rândurile care pot lipsi din registru (modulul lor nemontat): eticheta și motivul arătate atunci, din mesajele editării
 * (cele ale modulului lipsă nu sunt încă aduse).
 */
export const LIPSA: Readonly<Record<string, { readonly eticheta: CheieSimpla; readonly motiv: CheieSimpla }>> = {
  'masina.conecteaza-usb': { eticheta: 'clasic.rand.conecteaza-usb', motiv: 'clasic.motiv.masina-nedeschisa' },
  'masina.conecteaza-wifi': { eticheta: 'clasic.rand.conecteaza-wifi', motiv: 'clasic.motiv.masina-nedeschisa' },
  'masina.porneste': { eticheta: 'clasic.rand.porneste', motiv: 'clasic.motiv.masina-nedeschisa' },
  'masina.pauza': { eticheta: 'clasic.rand.pauza', motiv: 'clasic.motiv.masina-nedeschisa' },
  'masina.opreste': { eticheta: 'clasic.rand.opreste', motiv: 'clasic.motiv.masina-nedeschisa' },
  'masina.deschide-program': { eticheta: 'clasic.rand.deschide-program', motiv: 'clasic.motiv.masina-nedeschisa' },
  // Rolul se salvează din secțiunea Tăierea, care apare doar pentru o formă cu tăiere (felia 28.2↑-12): „Selectează întâi
  // ceva” ar fi fals cu o formă fără tăiere aleasă.
  'taiere.salveaza-rol': { eticheta: 'clasic.rand.salveaza-rol', motiv: 'clasic.motiv.fara-rol' },
  'trasee.animeaza': { eticheta: 'clasic.rand.animeaza', motiv: 'clasic.motiv.fara-traseu' },
};

/** Toate id-urile de acțiuni ale meniurilor (fără separatori și fără rândul manualului), pentru probe. */
export function idMeniuri(): string[] {
  const r: string[] = [];
  const adauga = (x: RandMeniu): void => {
    if (typeof x === 'string') {
      if (x !== '-' && x !== RAND_MANUAL) r.push(x);
    }
    else x.randuri.forEach(adauga);
  };
  for (const randuri of Object.values(CONTINUT_MENIURI)) randuri.forEach(adauga);
  return r;
}
