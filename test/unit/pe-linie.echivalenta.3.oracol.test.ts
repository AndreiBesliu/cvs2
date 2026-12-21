/**
 * Invarianta 14 (i) pe programele APLICAȚIEI (ADR 0037 §13, „Echivalența”): documentele fără căi deschise primesc exact
 * aceleași verdicte, cu o singură excepție (programele cu arcele de la „Ce am măsurat”, punctul 2, deci martorul).
 * Corpusurile de lipire ale oracolelor de dinainte (regiunea 2.3a, urechile 2.4, rampa 2.5a, intrările 2.5b, intrările
 * cu rampă 2.5c, degajările 2.6: corpusul și cazurile §8), căile 2.7b (`CAZURI_POARTA_CALE`) și placa 1 pe 8 montaje:
 * - pe fiecare program cu o etichetă `pe-linie` (controalele pozitive reale: dreptunghiuri, cercuri, colțuri rotunjite,
 *   urechi, cubicele inimii și valului ca biarce), pe programele căilor și pe placa 1: poarta de acum = poarta de
 *   dinainte (`inainteDe0037`), iar lanțurile chiar sunt judecate; abaterea cea mai mare se măsoară și se raportează;
 * - pe restul nu există nicio etichetă `pe-linie`, deci 14 (i) n-are ce judeca (aceeași poartă, fără să o mai rulez de
 *   două ori: echivalența pe programele scrise de mână ale oracolelor de dinainte o probează deja testele lor de mod,
 *   care compară poarta de acum, deci și 14, cu `inainteDe0032`).
 *
 * Partea 3 din 4: corpusul, programele, judecata și împărțirea sunt în `ajutor-pe-linie-echivalenta.ts`; fișierul doar
 * își numește partea, ca părțile să ruleze în paralel (proba întreagă ținea 3 minute într-un singur test).
 */
import { probaPeLinie } from './ajutor-pe-linie-echivalenta.ts';

probaPeLinie(3);
