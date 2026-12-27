/**
 * Caracterele pe care numele unei extensii (felia 3.Bu-11) sau al aplicației care a deschis fila (`de_la.aplicatie`, felia
 * 3.Bu-12) nu le are voie: de control, de direcție (care întorc textul de după ele), cele fără lățime (și cratima moale, U+00AD,
 * caracterele-etichetă, U+E0000–E007F, și umplutura Hangul, U+115F, U+1160, U+3164, U+FFA0, invizibile; felia 3.Bu-13) și ghilimelele care ar închide citatul în care aplicația pune numele
 * („…”), deci numele n-ar mai putea spune, într-o confirmare sau în bandă, ceva în numele lui cvs2. Apostroful rămâne. Modul
 * stă singur (fără alte importuri), ca primirea lucrărilor să-l ia fără restul extensiilor. Aceeași listă (`CARACTERE_OPRITE`)
 * curăță și numele fișierelor (`numeCurat`, felia 3.Bu-13): ce nu poate sta într-un nume nu poate sta nici într-un fișier.
 */
export const CARACTERE_OPRITE = '\\u0000-\\u001f\\u007f-\\u009f\\u00ad\\u061c\\u115f\\u1160\\u200b-\\u200f\\u2028-\\u202e\\u2060-\\u2069\\u3164\\ufeff\\uffa0"\\u00ab\\u00bb\\u2039\\u203a\\u201c-\\u201f\\u2033\\u2036\\u{e0000}-\\u{e007f}';
export const NUME_OPRIT = new RegExp(`[${CARACTERE_OPRITE}]`, 'u');
