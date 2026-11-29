import type { enProiecte } from './proiecte.en.ts';
import type { DictionarRoPentru } from './tipuri.ts';

/** Mesajele ferestrei „Proiectele” (ADR 0370, felia 15.C↑a-2), în română: exact cheile din engleză (`proiecte.en.ts`). */
export const roProiecte = {
  'proiecte.intro': 'Proiectele tale, ținute în acest browser. Fiecare se salvează singur, la fiecare schimbare.',
  'proiecte.lista': 'Proiectele mele',
  'proiecte.se-citeste': 'Se citește lista…',
  'proiecte.necitita': 'Lista proiectelor nu s-a putut citi: {motiv}',
  'proiecte.deschis': 'deschis aici',
  'proiecte.lucrare': 'O lucrare e pornită pe mașină din fila aceasta. Proiectul filei nu se schimbă cât merge lucrarea: deschide-l pe celălalt în filă nouă.',
  'proiecte.deschide': 'Deschide',
  'proiecte.inapoi': 'Înapoi la el',
  'proiecte.fila-noua': 'În filă nouă',
  'proiecte.redenumeste': 'Redenumește',
  'proiecte.nume': 'Numele proiectului',
  'proiecte.salveaza': 'Salvează',
  'proiecte.renunta': 'Renunță',
  'proiecte.nume-gresit': 'Scrie un nume, de cel mult 80 de caractere.',
  'proiecte.schimbat': 'Schimbat: {cand}',
  'proiecte.facut': 'Făcut: {cand}',
  'proiecte.nou': 'Proiect nou',
  'proiecte.nou.nume': 'Numele',
  'proiecte.nou.creeaza': 'Creează și deschide',
  'proiecte.nou.nota': 'Se deschide în fila aceasta. Proiectul de acum rămâne în listă, cu tot ce e în el.',
  'proiecte.nereusit': 'Nu a mers: {motiv}',
  'proiecte.inchide': 'Închide',
} as const satisfies DictionarRoPentru<typeof enProiecte>;
