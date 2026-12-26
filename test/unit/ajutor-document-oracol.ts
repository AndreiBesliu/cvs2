/**
 * Ajutoarele lipirii oracolului documentului (`document*.oracol.test.ts`): ușa aplicației față de oracol, tăieturile,
 * documentele valide pe versiuni. Mutate neschimbate din `document.oracol.test.ts` (sesiunile oracolului); împărțirea
 * e doar ca fișierele să ruleze în paralel (felia 2.6: fișierul ajunsese la ~180 s). Nu e un test.
 */
import assert from 'node:assert/strict';
import { incarca, jsonCanonic } from '../../src/model/incarcare.ts';
import { VERSIUNE_SCHEMA } from '../../src/model/document.ts';
import { elementeFoaie, taieturiFoaie } from '../../src/model/lume.ts';
import {
  aplicaO, CAMPURI_TAIETURA_O, categoriiO, diferenta, geometrieV1, geometrieV2, migreazaV1V4O, migreazaV1V5O, migreazaV1V6O,
  migreazaV1V7O, migreazaV4V7O, migreazaV5V7O, migreazaV6V7O, ridicaV6O, INTRARI_DIALOG_O, INTRARI_IMPLICITE_O, RAZA_MINIMA_INTRARI_O,
  taieturiV7O, verificaV6V7, verificaV7, verificaPanaLaV6O, type DocV7O, type IntrariO,
  migreazaV2V4O, migreazaV2V5O, migreazaV2V6O, migreazaV3V4O, migreazaV3V5O, migreazaV3V6O, migreazaV4V5O, migreazaV4V6O,
  migreazaV5V6O, PLAFOANE_O, RAMPA_DIALOG_O, RAMPA_IMPLICITA_O, ridicaO, ridicaV4O, ridicaV5O, SCHEMA_CURENTA_O,
  SENS_IMPLICIT_O, SENSURI_O, taieturiV4O, taieturiV5O, taieturiV6O, URECHI_DIALOG_O, URECHI_IMPLICITE_O, verificaO,
  verificaPanaLaV5O, verificaV1, verificaV2V3, verificaV2V4, verificaV3, verificaV3V4, verificaV4, verificaV4V5, verificaV4V6,
  verificaV5, verificaV5V6, verificaV6,
  type DocV2O, type DocV3O, type DocV4O, type DocV5O, type DocV6O, type ElementLumeO, type Liber, type RampaO, type TaieturaO,
  type TaieturaV4O, type UrechiO,
  COLTURI_IMPLICITE_O, migreazaV1V8O, migreazaV4V8O, migreazaV5V8O, migreazaV6V8O, migreazaV7V8O, ridicaV7O, taieturiV8O, TIPURI_COLTURI_O,
  verificaPanaLaV7O, verificaV7V8, verificaV8, type ColturiO, type DocV8O,
  migreazaV1V9O, migreazaV4V9O, migreazaV5V9O, migreazaV6V9O, migreazaV7V9O, migreazaV8V9O, ridicaV8O, verificaPanaLaV8O, verificaV8V9, verificaV9,
  type DocV9O,
  migreazaV4V10O, migreazaV5V10O, migreazaV6V10O, migreazaV7V10O, migreazaV8V10O, migreazaV9V10O, verificaV10, type DocV10O,
  migreazaV4V11O, migreazaV5V11O, migreazaV6V11O, migreazaV7V11O, migreazaV8V11O, migreazaV9V11O, migreazaV10V11O, verificaV11,
  type DocV11O,
  migreazaV4V12O, migreazaV5V12O, migreazaV6V12O, migreazaV7V12O, migreazaV8V12O, migreazaV9V12O, migreazaV10V12O, migreazaV11V12O,
  verificaV12, type DocV12O,
  migreazaV4V13O, migreazaV5V13O, migreazaV6V13O, migreazaV7V13O, migreazaV8V13O, migreazaV9V13O, migreazaV10V13O, migreazaV11V13O,
  migreazaV12V13O, verificaV13, type DocV13O,
  migreazaV4V14O, migreazaV5V14O, migreazaV6V14O, migreazaV7V14O, migreazaV8V14O, migreazaV9V14O, migreazaV10V14O, migreazaV11V14O,
  migreazaV12V14O, migreazaV13V14O, verificaV14, type DocV14O,
  migreazaV4V15O, migreazaV5V15O, migreazaV6V15O, migreazaV7V15O, migreazaV8V15O, migreazaV9V15O, migreazaV10V15O, migreazaV11V15O,
  migreazaV12V15O, migreazaV13V15O, migreazaV14V15O, verificaV15, type DocV15O,
  migreazaV4V16O, migreazaV5V16O, migreazaV6V16O, migreazaV7V16O, migreazaV8V16O, migreazaV9V16O, migreazaV10V16O, migreazaV11V16O,
  migreazaV12V16O, migreazaV13V16O, migreazaV14V16O, migreazaV15V16O, verificaV16, type DocV16O,
  migreazaV4V17O, migreazaV5V17O, migreazaV6V17O, migreazaV7V17O, migreazaV8V17O, migreazaV9V17O, migreazaV10V17O, migreazaV11V17O,
  migreazaV12V17O, migreazaV13V17O, migreazaV14V17O, migreazaV15V17O, migreazaV16V17O, verificaV17, type DocV17O,
  migreazaV4V18O, migreazaV5V18O, migreazaV6V18O, migreazaV7V18O, migreazaV8V18O, migreazaV9V18O, migreazaV10V18O, migreazaV11V18O,
  migreazaV12V18O, migreazaV13V18O, migreazaV14V18O, migreazaV15V18O, migreazaV16V18O, migreazaV17V18O, verificaV18, type DocV18O,
  ridicaPanaLaO, verificaV19, type DocV19O, verificaV20, type DocV20O, verificaV21, type DocV21O, verificaV22, type DocV22O, verificaV23, type DocV23O, verificaV24, type DocV24O, verificaV25, type DocV25O, verificaV26, type DocV26O, verificaV27, type DocV27O, verificaV28, type DocV28O, verificaV29, type DocV29O, verificaV30, type DocV30O, verificaV31, type DocV31O, verificaV32, type DocV32O, verificaV33, type DocV33O, verificaV34, type DocV34O, verificaV35, type DocV35O, verificaV36, type DocV36O, verificaV37, type DocV37O, verificaV38, type DocV38O, verificaV39, type DocV39O, verificaV40, type DocV40O, verificaV41, type DocV41O, verificaV42, verificaV43, verificaV44, verificaV45, verificaV46, verificaV47, verificaV48, type DocV42O, type DocV43O, type DocV44O, type DocV45O, type DocV46O, type DocV47O, type DocV48O,
} from '../oracles/document.ts';
import {
  areRampaPeOperatii, areUrechiPeOperatii, CAZURI_HARTIE, CAZURI_TAIETURI, CORPUS_V1, CORPUS_V2, CORPUS_V3, CORPUS_V4,
  CORPUS_V5, CORPUS_V6, faraUrechiPeOperatii, MIGRARI_HARTIE, MIGRARI_V2_HARTIE, MIGRARI_V3_HARTIE, MIGRARI_V4_HARTIE,
  MIGRARI_V5_HARTIE, OTRAVURI_RAMPA, OTRAVURI_URECHI, OTRAVURI_V2, OTRAVURI_V3, OTRAVURI_V4, OTRAVURI_V5, OTRAVURI_V6,
  REFUZATE_V1, REFUZATE_V2, REFUZATE_V3, REFUZATE_V4, REFUZATE_V5, V1_LA_PLAFON, VALIDE_DIFICILE, VALIDE_DIFICILE_V3,
  VALIDE_DIFICILE_V4, VALIDE_DIFICILE_V5, VALIDE_DIFICILE_V6,
  areIntrariPeOperatii, CORPUS_V7, faraIntrariPeOperatii, MIGRARI_V6_HARTIE, OTRAVURI_INTRARI, OTRAVURI_V7, REFUZATE_V6,
  VALIDE_DIFICILE_V7,
  areColturiPeOperatii, CORPUS_V8, MIGRARI_V7_HARTIE, OTRAVURI_COLTURI, OTRAVURI_V8, REFUZATE_V7, VALIDE_DIFICILE_V8,
} from '../oracles/document.cazuri.ts';


export type DocApp = Parameters<typeof elementeFoaie>[0];

/** Schema aplicației: 4 (înainte de felia 2.4), 5 (înainte de 2.5a) sau 6. */
export const V = VERSIUNE_SCHEMA as number;
export const PE_V5 = V >= 5;
export const PE_V6 = V >= 6;
export const PE_V7 = V >= 7;
export const PE_V8 = V >= 8;
export const PE_V9 = V >= 9;
/** Felia 2.3c-2 (ADR 0037): documentul v10. */
export const PE_V10 = V >= 10;
/** Felia 5.1↑ (ADR 0069): documentul v11 (buzunarul). */
export const PE_V11 = V >= 11;
/** Felia 5.3↑ (ADR 0076): documentul v12 (coborârea în buzunar). */
export const PE_V12 = V >= 12;
/** Felia 5.4↑ (ADR 0087): documentul v13 (găurirea). */
export const PE_V13 = V >= 13;
/** Felia 8.1↑ (ADR 0090): documentul v14 (V-carve-ul și freza în V). */
export const PE_V14 = V >= 14;
/** Felia 8.2↑ (ADR 0091): documentul v15 (fundul plat al V-carve-ului). */
export const PE_V15 = V >= 15;
/** Felia 8.3↑ (ADR 0092): documentul v16 (vârful plat al frezei în V, direcția tăieturii pe linie). */
export const PE_V16 = V >= 16;
/** Felia 5.5↑ (ADR 0093): documentul v17 (frezele de rest). */
export const PE_V17 = V >= 17;
/** Felia 5.6↑ (ADR 0094): documentul v18. */
export const PE_V18 = V >= 18;
/** Felia 5.9↑ (ADR 0133): documentul v19 (ordinea de mână). */
export const PE_V19 = V >= 19;
/** Felia 12.1↑ (ADR 0170): documentul v20 (incrustația). */
export const PE_V20 = V >= 20;
/** Felia 12.1↑b (ADR 0171): documentul v21 (incrustația cu pereți drepți). */
export const PE_V21 = V >= 21;
/** Felia 12.1↑c (ADR 0172): documentul v22 (banda dopului în V). */
export const PE_V22 = V >= 22;
/** Motivul pentru care testele doar-v5 se sar. */
export const DOAR_V5 = PE_V5 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v5 (ADR 0028)`;
export const DOAR_V6 = PE_V6 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v6 (ADR 0029)`;
export const DOAR_V7 = PE_V7 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v7 (ADR 0030)`;
export const DOAR_V8 = PE_V8 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v8 (ADR 0032)`;
export const DOAR_V9 = PE_V9 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v9 (ADR 0034)`;
export const DOAR_V10 = PE_V10 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v10 (ADR 0037)`;
export const DOAR_V11 = PE_V11 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v11 (ADR 0069)`;
export const DOAR_V12 = PE_V12 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v12 (ADR 0076)`;
export const DOAR_V13 = PE_V13 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v13 (ADR 0087)`;
export const DOAR_V14 = PE_V14 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v14 (ADR 0090)`;
export const DOAR_V15 = PE_V15 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v15 (ADR 0091)`;
export const DOAR_V16 = PE_V16 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v16 (ADR 0092)`;
export const DOAR_V17 = PE_V17 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v17 (ADR 0093)`;
export const DOAR_V18 = PE_V18 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v18 (ADR 0094)`;
export const DOAR_V19 = PE_V19 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v19 (ADR 0133)`;
export const DOAR_V20 = PE_V20 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v20 (ADR 0170)`;
export const DOAR_V21 = PE_V21 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v21 (ADR 0171)`;
export const DOAR_V22 = PE_V22 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v22 (ADR 0172)`;
/** Felia 11.4↑ (ADR 0210 §4, §7): documentul v23 (literele plăcuțelor). */
export const PE_V23 = V >= 23;
export const DOAR_V23 = PE_V23 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v23 (ADR 0210)`;
/** Felia 12.1↑b-2 (ADR 0174): documentul v24 (punțile dopului drept decupat). */
export const PE_V24 = V >= 24;
export const DOAR_V24 = PE_V24 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v24 (ADR 0174)`;
/** Felia 12.1↑f (ADR 0175): documentul v25 (gaura și treapta incrustației drepte). */
export const PE_V25 = V >= 25;
export const DOAR_V25 = PE_V25 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v25 (ADR 0175)`;
/** Felia 11.3↑d (ADR 0211): documentul v26 (locurile urechilor). */
export const PE_V26 = V >= 26;
export const DOAR_V26 = PE_V26 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v26 (ADR 0211)`;
/** Felia 16.A↑b (ADR 0300 §5): documentul v27 (originea, valorile de lucru și tăișul frezelor). */
export const PE_V27 = V >= 27;
export const DOAR_V27 = PE_V27 ? false : `aplicația e încă pe schema ${V}; testul cere documentul v27 (ADR 0300)`;
/** Felia 18.1↑a (ADR 0310 §1): documentul v28 (relieful, o formă a elementului). */
export const PE_V28 = V >= 28;
/** Felia 18.1↑c (ADR 0312): documentul v29 (finisarea reliefului, freza bilă). */
export const PE_V29 = V >= 29;
export const PE_V30 = V >= 30;
export const PE_V31 = V >= 31;
/** Felia 16.A↑f-1 (ADR 0304 §1): documentul v32 (profilul desenat al frezei). */
export const PE_V32 = V >= 32;
/** Felia 16.B↑a (ADR 0306 §5): documentul v33 (decalarea marginii profilate). */
export const PE_V33 = V >= 33;
/** Felia 16.B↑b (ADR 0306 §1): documentul v34 (capetele canelurii). */
export const PE_V34 = V >= 34;
/** Felia 16.B↑c (ADR 0306 §2): documentul v35 (încrucișările împletite). */
export const PE_V35 = V >= 35;
/** Felia 16.B↑d (ADR 0306 §3): documentul v36 (teșirea cu profil). */
export const PE_V36 = V >= 36;
/** Felia 19.1↑c (ADR 0325 §1): documentul v37 (rețeta stratului din formă). */
export const PE_V37 = V >= 37;
/** Felia 20.1↑c-5 (ADR 0350 §1): documentul v38 (modelul 3D). */
export const PE_V38 = V >= 38;
/** Felia 16.B↑e-4 (ADR 0306 §4): documentul v39 (perna, `perna` pe operație). */
export const PE_V39 = V >= 39;
/** Felia 20.1↑d (ADR 0350 §4): documentul v40 (finisarea și degroșarea pe un model 3D). */
export const PE_V40 = V >= 40;
/** Felia 17.A↑b (ADR 0307): documentul v41 (textura din freză). */
export const PE_V41 = V >= 41;
/** Felia 21.A↑b (ADR 0392): documentul v42 (lungimea liberă și coada pe freză). */
export const PE_V42 = V >= 42;
/** Felia 21.C↑b (ADR 0394): documentul v43 (felia pe forma unui relief sau a unui model). */
export const PE_V43 = V >= 43;
/** Felia 20.1↑f-3 (ADR 0350): documentul v44 (zona finisării și degroșării). */
export const PE_V44 = V >= 44;
/** Felia 19.1↑l (ADR 0327): documentul v45 (podeaua la planul zero). */
export const PE_V45 = V >= 45;
/** Felia 10.4↑y (ADR 0331 §4): documentul v46 (cotele de poziție). */
export const PE_V46 = V >= 46;
/** Felia 20.1↑k (ADR 0350): documentul v47 (stratul conservativ al reliefului). */
export const PE_V47 = V >= 47;
/** Felia 20.2↑a (ADR 0352): documentul v48 (decuparea 3D, un profil pe dinafară pe un model sau pe un relief). */
export const PE_V48 = V >= 48;
/** Ce verifică ușa aplicației pe documentul schemei ei. */
export const verificaSchemaApp = (d: unknown): string[] => (PE_V48 ? verificaV48(d) : PE_V47 ? verificaV47(d) : PE_V46 ? verificaV46(d) : PE_V45 ? verificaV45(d) : PE_V44 ? verificaV44(d) : PE_V43 ? verificaV43(d) : PE_V42 ? verificaV42(d) : PE_V41 ? verificaV41(d) : PE_V40 ? verificaV40(d) : PE_V39 ? verificaV39(d) : PE_V38 ? verificaV38(d) : PE_V37 ? verificaV37(d) : PE_V36 ? verificaV36(d) : PE_V35 ? verificaV35(d) : PE_V34 ? verificaV34(d) : PE_V33 ? verificaV33(d) : PE_V32 ? verificaV32(d) : PE_V31 ? verificaV31(d) : PE_V30 ? verificaV30(d) : PE_V29 ? verificaV29(d) : PE_V28 ? verificaV28(d) : PE_V27 ? verificaV27(d) : PE_V26 ? verificaV26(d) : PE_V25 ? verificaV25(d) : PE_V24 ? verificaV24(d) : PE_V23 ? verificaV23(d) : PE_V22 ? verificaV22(d) : PE_V21 ? verificaV21(d) : PE_V20 ? verificaV20(d) : PE_V19 ? verificaV19(d) : PE_V18 ? verificaV18(d) : PE_V17 ? verificaV17(d) : PE_V16 ? verificaV16(d) : PE_V15 ? verificaV15(d) : PE_V14 ? verificaV14(d) : PE_V13 ? verificaV13(d) : PE_V12 ? verificaV12(d) : PE_V11 ? verificaV11(d) : PE_V10 ? verificaV10(d) : PE_V9 ? verificaV9(d) : PE_V8 ? verificaV8(d) : PE_V7 ? verificaV7(d) : PE_V6 ? verificaV6(d) : PE_V5 ? verificaV5(d) : verificaV4(d));
/** Un v5 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 5, cu `rampa: null` pe 6, și `intrari: null` pe 7. */
export const v5PentruApp = (d: DocV5O): DocV5O | DocV6O | DocV7O | DocV8O | DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV5V18O(d) : PE_V17 ? migreazaV5V17O(d) : PE_V16 ? migreazaV5V16O(d) : PE_V15 ? migreazaV5V15O(d) : PE_V14 ? migreazaV5V14O(d) : PE_V13 ? migreazaV5V13O(d) : PE_V12 ? migreazaV5V12O(d) : PE_V11 ? migreazaV5V11O(d) : PE_V10 ? migreazaV5V10O(d) : PE_V9 ? migreazaV5V9O(d) : PE_V8 ? migreazaV5V8O(d) : PE_V7 ? migreazaV5V7O(d) : PE_V6 ? migreazaV5V6O(d) : d);
/** Un v6 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 6, cu `intrari: null` pe 7. */
export const v6PentruApp = (d: DocV6O): DocV6O | DocV7O | DocV8O | DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV6V18O(d) : PE_V17 ? migreazaV6V17O(d) : PE_V16 ? migreazaV6V16O(d) : PE_V15 ? migreazaV6V15O(d) : PE_V14 ? migreazaV6V14O(d) : PE_V13 ? migreazaV6V13O(d) : PE_V12 ? migreazaV6V12O(d) : PE_V11 ? migreazaV6V11O(d) : PE_V10 ? migreazaV6V10O(d) : PE_V9 ? migreazaV6V9O(d) : PE_V8 ? migreazaV6V8O(d) : PE_V7 ? migreazaV6V7O(d) : d);
/** Un v7 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 7, cu `colturi: null` pe 8. */
export const v7PentruApp = (d: DocV7O): DocV7O | DocV8O | DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV7V18O(d) : PE_V17 ? migreazaV7V17O(d) : PE_V16 ? migreazaV7V16O(d) : PE_V15 ? migreazaV7V15O(d) : PE_V14 ? migreazaV7V14O(d) : PE_V13 ? migreazaV7V13O(d) : PE_V12 ? migreazaV7V12O(d) : PE_V11 ? migreazaV7V11O(d) : PE_V10 ? migreazaV7V10O(d) : PE_V9 ? migreazaV7V9O(d) : PE_V8 ? migreazaV7V8O(d) : d);
/** Un v8 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 8, cu `schema: 9` pe 9 (ADR 0034 §3), 10 pe 10. */
export const v8PentruApp = (d: DocV8O): DocV8O | DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV8V18O(d) : PE_V17 ? migreazaV8V17O(d) : PE_V16 ? migreazaV8V16O(d) : PE_V15 ? migreazaV8V15O(d) : PE_V14 ? migreazaV8V14O(d) : PE_V13 ? migreazaV8V13O(d) : PE_V12 ? migreazaV8V12O(d) : PE_V11 ? migreazaV8V11O(d) : PE_V10 ? migreazaV8V10O(d) : PE_V9 ? migreazaV8V9O(d) : d);
/** Un v9 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 9, cu `schema: 10` pe 10 (ADR 0037 §2). */
export const v9PentruApp = (d: DocV9O): DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV9V18O(d) : PE_V17 ? migreazaV9V17O(d) : PE_V16 ? migreazaV9V16O(d) : PE_V15 ? migreazaV9V15O(d) : PE_V14 ? migreazaV9V14O(d) : PE_V13 ? migreazaV9V13O(d) : PE_V12 ? migreazaV9V12O(d) : PE_V11 ? migreazaV9V11O(d) : PE_V10 ? migreazaV9V10O(d) : d);
/** Un v10 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 10, cu `schema: 11` pe 11 (ADR 0069 §2). */
export const v10PentruApp = (d: DocV10O): DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV10V18O(d) : PE_V17 ? migreazaV10V17O(d) : PE_V16 ? migreazaV10V16O(d) : PE_V15 ? migreazaV10V15O(d) : PE_V14 ? migreazaV10V14O(d) : PE_V13 ? migreazaV10V13O(d) : PE_V12 ? migreazaV10V12O(d) : PE_V11 ? migreazaV10V11O(d) : d);
/** Un v11 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 11, cu `schema: 12` pe 12 (ADR 0076 §2). */
export const v11PentruApp = (d: DocV11O): DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV11V18O(d) : PE_V17 ? migreazaV11V17O(d) : PE_V16 ? migreazaV11V16O(d) : PE_V15 ? migreazaV11V15O(d) : PE_V14 ? migreazaV11V14O(d) : PE_V13 ? migreazaV11V13O(d) : PE_V12 ? migreazaV11V12O(d) : d);
/** Un v12 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 12, cu `schema: 13` pe 13 (ADR 0087 §2). */
export const v12PentruApp = (d: DocV12O): DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV12V18O(d) : PE_V17 ? migreazaV12V17O(d) : PE_V16 ? migreazaV12V16O(d) : PE_V15 ? migreazaV12V15O(d) : PE_V14 ? migreazaV12V14O(d) : PE_V13 ? migreazaV12V13O(d) : d);
/** Un v13 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 13, cu `schema: 14` pe 14 (ADR 0090 §2). */
export const v13PentruApp = (d: DocV13O): DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV13V18O(d) : PE_V17 ? migreazaV13V17O(d) : PE_V16 ? migreazaV13V16O(d) : PE_V15 ? migreazaV13V15O(d) : PE_V14 ? migreazaV13V14O(d) : d);
/** Un v14 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 14, cu `schema: 15` pe 15 (ADR 0091 §1). */
export const v14PentruApp = (d: DocV14O): DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV14V18O(d) : PE_V17 ? migreazaV14V17O(d) : PE_V16 ? migreazaV14V16O(d) : PE_V15 ? migreazaV14V15O(d) : d);
/** Un v15 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 15, cu `schema: 16` pe 16 (ADR 0092 §1). */
export const v15PentruApp = (d: DocV15O): DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV15V18O(d) : PE_V17 ? migreazaV15V17O(d) : PE_V16 ? migreazaV15V16O(d) : d);
/** Un v16 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 16, cu `schema: 17` pe 17 (ADR 0093 §1). */
export const v16PentruApp = (d: DocV16O): DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV16V18O(d) : PE_V17 ? migreazaV16V17O(d) : d);
/** Un v17 al oracolului, cum trebuie să iasă din ușa aplicației: neschimbat pe 17, cu `schema: 18` pe 18 (ADR 0094 §1). */
export const v17PentruApp = (d: DocV17O): DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O => (PE_V48 ? ridicaPanaLaO(d, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(d, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(d, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(d, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(d, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(d, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(d, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(d, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(d, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(d, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(d, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(d, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(d, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(d, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(d, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(d, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(d, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(d, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(d, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(d, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(d, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(d, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(d, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(d, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(d, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(d, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(d, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(d, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(d, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(d, 19) as DocV19O : PE_V18 ? migreazaV17V18O(d) : d);
/** Pe 7, un document cu un câmp `intrari` pe operații se ciocnește (ADR 0030 §1). */
export const ciocnesteLa7 = (d: unknown): boolean => (PE_V7 && areIntrariPeOperatii(d)) || (PE_V8 && areColturiPeOperatii(d));

/** Documentul primit de `incarca`; un refuz pică testul, cu motivul. */
export function accepta(brut: unknown): DocApp {
  const r = incarca(brut);
  if (!r.ok) return assert.fail(`incarca a refuzat: ${String(r.motiv)}`);
  return r.doc;
}

/** Documentul aplicației, citit de oracol ca date. */
export const ca = (d: DocApp): DocV8O => d as unknown as DocV8O;

/**
 * Ce trebuie să dea ușa aplicației pentru un document vechi, adus de oracol la v4: v4-ul însuși (aplicația pe 4) sau
 * v5-ul migrării (pe 5); `null` = refuz (pe 5: o operație care are deja un câmp `urechi`, ciocnire).
 */
export function asteptatDinV4(v4: DocV4O): DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O | null {
  if (!PE_V5) return v4;
  if (areUrechiPeOperatii(v4)) return null;
  if (!PE_V6) return migreazaV4V5O(v4);
  if (areRampaPeOperatii(v4)) return null;
  if (!PE_V7) return migreazaV4V6O(v4);
  if (areIntrariPeOperatii(v4)) return null;
  if (!PE_V8) return migreazaV4V7O(v4);
  if (areColturiPeOperatii(v4)) return null;
  return PE_V48 ? ridicaPanaLaO(v4, 48) as DocV48O : PE_V47 ? ridicaPanaLaO(v4, 47) as DocV47O | DocV48O : PE_V46 ? ridicaPanaLaO(v4, 46) as DocV46O : PE_V45 ? ridicaPanaLaO(v4, 45) as DocV45O : PE_V44 ? ridicaPanaLaO(v4, 44) as DocV44O : PE_V43 ? ridicaPanaLaO(v4, 43) as DocV43O : PE_V42 ? ridicaPanaLaO(v4, 42) as DocV42O : PE_V41 ? ridicaPanaLaO(v4, 41) as DocV41O : PE_V40 ? ridicaPanaLaO(v4, 40) as DocV40O : PE_V39 ? ridicaPanaLaO(v4, 39) as DocV39O : PE_V38 ? ridicaPanaLaO(v4, 38) as DocV38O : PE_V37 ? ridicaPanaLaO(v4, 37) as DocV37O : PE_V36 ? ridicaPanaLaO(v4, 36) as DocV36O : PE_V35 ? ridicaPanaLaO(v4, 35) as DocV35O : PE_V34 ? ridicaPanaLaO(v4, 34) as DocV34O : PE_V33 ? ridicaPanaLaO(v4, 33) as DocV33O : PE_V32 ? ridicaPanaLaO(v4, 32) as DocV32O : PE_V31 ? ridicaPanaLaO(v4, 31) as DocV31O : PE_V30 ? ridicaPanaLaO(v4, 30) as DocV30O : PE_V29 ? ridicaPanaLaO(v4, 29) as DocV29O : PE_V28 ? ridicaPanaLaO(v4, 28) as DocV28O : PE_V27 ? ridicaPanaLaO(v4, 27) as DocV27O : PE_V26 ? ridicaPanaLaO(v4, 26) as DocV26O : PE_V25 ? ridicaPanaLaO(v4, 25) as DocV25O : PE_V24 ? ridicaPanaLaO(v4, 24) as DocV24O : PE_V23 ? ridicaPanaLaO(v4, 23) as DocV23O : PE_V22 ? ridicaPanaLaO(v4, 22) as DocV22O : PE_V21 ? ridicaPanaLaO(v4, 21) as DocV21O : PE_V20 ? ridicaPanaLaO(v4, 20) as DocV20O : PE_V19 ? ridicaPanaLaO(v4, 19) as DocV19O : PE_V18 ? migreazaV4V18O(v4) : PE_V17 ? migreazaV4V17O(v4) : PE_V16 ? migreazaV4V16O(v4) : PE_V15 ? migreazaV4V15O(v4) : PE_V14 ? migreazaV4V14O(v4) : PE_V13 ? migreazaV4V13O(v4) : PE_V12 ? migreazaV4V12O(v4) : PE_V11 ? migreazaV4V11O(v4) : PE_V10 ? migreazaV4V10O(v4) : PE_V9 ? migreazaV4V9O(v4) : migreazaV4V8O(v4);
}

/** Lista aplicației, în forma oracolului; `idLume` trebuie să fie `<instanță>/<nod>`. */
export function lumeaAplicatiei(doc: DocApp, indexFoaie = 0): ElementLumeO[] {
  return elementeFoaie(doc, indexFoaie).map((e) => {
    assert.equal(e.idLume, `${e.instanta}/${e.nod}`, `idLume ${e.idLume} nu e instanța/nodul`);
    return { idLume: e.idLume, forma: e.forma, matrice: e.matrice };
  });
}

/** Cum își scrie aplicația tăieturile: fără, cu `sens`, cu `sens` și `urechi` (ALEGERE din antet); se raportează o dată. */
export const formeTaietura = new Set<string>();

export type TaieturaApp = TaieturaO & { sens?: unknown; urechi?: unknown; rampa?: unknown; intrari?: unknown; colturi?: unknown };

/**
 * Tăieturile aplicației, citite ca date: fiecare are exact câmpurile contractului (cele 11, eventual și `sens`, eventual
 * și `urechi`), iar `idLume` e instanța/nodul.
 */
export function taieturileAplicatiei(doc: DocApp, indexFoaie = 0): TaieturaApp[] {
  const forme = new Map<string, string>([
    [JSON.stringify([...CAMPURI_TAIETURA_O].sort()), 'fără sens'],
    [JSON.stringify([...CAMPURI_TAIETURA_O, 'sens'].sort()), 'cu sens'],
    [JSON.stringify([...CAMPURI_TAIETURA_O, 'sens', 'urechi'].sort()), 'cu sens și urechi'],
    [JSON.stringify([...CAMPURI_TAIETURA_O, 'sens', 'urechi', 'rampa'].sort()), 'cu sens, urechi și rampă'],
    [JSON.stringify([...CAMPURI_TAIETURA_O, 'sens', 'urechi', 'rampa', 'intrari'].sort()), 'cu sens, urechi, rampă și intrări'],
    [JSON.stringify([...CAMPURI_TAIETURA_O, 'sens', 'urechi', 'rampa', 'intrari', 'colturi'].sort()), 'cu sens, urechi, rampă, intrări și colțuri'],
    // Felia 5.1↑ (ADR 0069): pe v11, și felul operației (`tip`); `pasLateral` doar pe un buzunar (nu în documentele vechi).
    [JSON.stringify([...CAMPURI_TAIETURA_O, 'sens', 'urechi', 'rampa', 'intrari', 'colturi', 'tip'].sort()), 'cu sens, urechi, rampă, intrări, colțuri și tip'],
  ]);
  return (taieturiFoaie(doc, indexFoaie) as readonly object[]).map((x) => {
    const chei = Object.keys(x).sort();
    const potrivite = forme.get(JSON.stringify(chei));
    assert.ok(potrivite, `câmpurile unei tăieturi: ${chei.join(', ')}`);
    formeTaietura.add(potrivite);
    const t = x as unknown as TaieturaApp;
    assert.equal(t.idLume, `${t.instanta}/${t.nod}`, `idLume ${t.idLume} nu e instanța/nodul`);
    return t;
  });
}

/**
 * Două liste de chei egale, element cu element; la prima diferență, poziția și cele două valori. (Pe 100 000 de
 * elemente, `assert.deepEqual` calculează un diff care durează minute: un test roșu ar arăta ca unul blocat.)
 */
export function aceleasiChei(real: readonly string[], asteptat: readonly string[], mesaj: string): void {
  const n = Math.max(real.length, asteptat.length);
  for (let k = 0; k < n; k++) {
    if (real[k] !== asteptat[k]) {
      assert.fail(`${mesaj}: la poziția ${k}, ${JSON.stringify(real[k])} ≠ ${JSON.stringify(asteptat[k])} (lungimi ${real.length} și ${asteptat.length})`);
    }
  }
}

/** Aceleași id-uri în aceeași ordine, aceeași formă, aceeași matrice (fiecare componentă `===`). */
export function aceeasiLume(real: readonly ElementLumeO[], asteptat: readonly ElementLumeO[]): void {
  aceleasiChei(real.map((e) => e.idLume), asteptat.map((e) => e.idLume), 'id-urile în lume și ordinea lor');
  real.forEach((e, k) => {
    const o = asteptat[k] as ElementLumeO;
    const df = diferenta(e.forma, o.forma);
    assert.ok(df === undefined, `${e.idLume}: forma diferă (${df})`);
    for (const c of ['a', 'b', 'c', 'd', 'e', 'f'] as const) {
      const x = e.matrice[c];
      const y = o.matrice[c];
      assert.ok(x === y, `${e.idLume}: matrice.${c} = ${x}, aștept ${y}`);
    }
  });
}

/**
 * Aceleași tăieturi în aceeași ordine: scalarii `===`, scula și forma prin `diferenta`, matricea `===`; sensul și
 * urechile, când lista reală le are (oracolul are mereu sensul; urechile, pe v5).
 */
export type TaieturaAsteptata = TaieturaV4O & { urechi?: UrechiO | null; rampa?: RampaO | null; intrari?: IntrariO | null; colturi?: ColturiO | null };

export function aceleasiTaieturi(real: readonly TaieturaApp[], asteptat: ReadonlyArray<TaieturaAsteptata>, cine = 'aplicația'): void {
  const chei = (l: ReadonlyArray<TaieturaO>): string[] => l.map((x) => `${x.idLume}#${x.operatie}`);
  aceleasiChei(chei(real), chei(asteptat), `${cine}: tăieturile (idLume#operație) și ordinea lor`);
  real.forEach((x, k) => {
    const o = asteptat[k] as TaieturaAsteptata;
    const unde = `${cine}, tăietura ${k} (${x.idLume}#${x.operatie})`;
    for (const c of ['idLume', 'instanta', 'piesa', 'operatie', 'nod', 'latura', 'adancime', 'pas'] as const) {
      assert.ok(x[c] === o[c], `${unde}: ${c} = ${String(x[c])}, aștept ${String(o[c])}`);
    }
    if (Object.hasOwn(x, 'sens')) assert.ok(x.sens === o.sens, `${unde}: sens = ${String(x.sens)}, aștept ${o.sens}`);
    if (Object.hasOwn(x, 'urechi')) {
      assert.ok(Object.hasOwn(o, 'urechi'), `${unde}: urechi pe tăietura unui document v4`);
      const du = diferenta(x.urechi, o.urechi);
      assert.ok(du === undefined, `${unde}: urechile diferă (${du})`);
    }
    if (Object.hasOwn(x, 'rampa')) {
      assert.ok(Object.hasOwn(o, 'rampa'), `${unde}: rampa pe tăietura unui document mai vechi de v6`);
      const dr = diferenta(x.rampa, o.rampa);
      assert.ok(dr === undefined, `${unde}: rampele diferă (${dr})`);
    }
    if (Object.hasOwn(x, 'intrari')) {
      assert.ok(Object.hasOwn(o, 'intrari'), `${unde}: intrari pe tăietura unui document mai vechi de v7`);
      const di = diferenta(x.intrari, o.intrari);
      assert.ok(di === undefined, `${unde}: intrările diferă (${di})`);
    }
    if (Object.hasOwn(x, 'colturi')) {
      assert.ok(Object.hasOwn(o, 'colturi'), `${unde}: colturi pe tăietura unui document mai vechi de v8`);
      const dc = diferenta(x.colturi, o.colturi);
      assert.ok(dc === undefined, `${unde}: colțurile diferă (${dc})`);
    }
    const ds = diferenta(x.scula, o.scula);
    assert.ok(ds === undefined, `${unde}: scula diferă (${ds})`);
    const df = diferenta(x.forma, o.forma);
    assert.ok(df === undefined, `${unde}: forma diferă (${df})`);
    for (const c of ['a', 'b', 'c', 'd', 'e', 'f'] as const) {
      assert.ok(x.matrice[c] === o.matrice[c], `${unde}: matrice.${c} = ${x.matrice[c]}, aștept ${o.matrice[c]}`);
    }
  });
}

/**
 * Tăieturile oracolului pentru un document v4, …, v10. Un v10 de aici e un document vechi migrat (fără căi deschise, fără
 * laturile noi, fără `despartire`), deci ordinea de la §8 (ADR 0037) e chiar cea a lui ADR 0025 (`taieturiV8O`).
 */
export const taieturileOracolului = (d: DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O, k: number): ReadonlyArray<TaieturaAsteptata> =>
  // Felia 5.1↑: un v11 de aici e tot un document vechi migrat (fără buzunare), deci tot ordinea lui ADR 0025.
  (d.schema === 48 || d.schema === 47 || d.schema === 46 || d.schema === 45 || d.schema === 44 || d.schema === 43 || d.schema === 42 || d.schema === 41 || d.schema === 40 || d.schema === 39 || d.schema === 38 || d.schema === 37 || d.schema === 36 || d.schema === 35 || d.schema === 34 || d.schema === 33 || d.schema === 32 || d.schema === 31 || d.schema === 30 || d.schema === 29 || d.schema === 28 || d.schema === 27 || d.schema === 26 || d.schema === 25 || d.schema === 24 || d.schema === 23 || d.schema === 22 || d.schema === 21 || d.schema === 20 || d.schema === 19 || d.schema === 18 || d.schema === 17 || d.schema === 16 || d.schema === 15 || d.schema === 14 || d.schema === 13 || d.schema === 12 || d.schema === 11 || d.schema === 10 ? taieturiV8O(d as unknown as DocV9O, k) : d.schema === 9 || d.schema === 8 ? taieturiV8O(d, k) : d.schema === 7 ? taieturiV7O(d, k) : d.schema === 6 ? taieturiV6O(d, k) : d.schema === 5 ? taieturiV5O(d, k) : taieturiV4O(d, k));

/** Elementele și tăieturile fiecărei foi, aplicația față de oracol. */
export function aceeasiFoaie(doc: DocApp, asteptat: DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O): void {
  assert.equal(ca(doc).foi.length, asteptat.foi.length, 'numărul de foi');
  for (let k = 0; k < asteptat.foi.length; k++) {
    aceeasiLume(lumeaAplicatiei(doc, k), geometrieV2(asteptat, k));
    aceleasiTaieturi(taieturileAplicatiei(doc, k), taieturileOracolului(asteptat, k));
  }
}

/**
 * Un document mare (peste 20 000 de noduri și instanțe): trece o dată prin (a) și prin (e), cu tot cu documentul exact,
 * dar nu și prin încărcările repetate din (b), (c) și (g), care nu depind de mărime și ar costa zeci de secunde.
 */
export function mare(d: { readonly piese: ReadonlyArray<{ readonly radacina: unknown }>; readonly foi: ReadonlyArray<{ readonly instante: readonly unknown[] }> }): boolean {
  let n = d.foi.reduce((s, f) => s + f.instante.length, 0);
  const stiva: unknown[] = d.piese.map((p) => p.radacina);
  for (let x = stiva.pop(); x !== undefined; x = stiva.pop()) {
    n++;
    const copii = (x as Liber)['copii'];
    if (Array.isArray(copii)) stiva.push(...(copii as unknown[]));
  }
  return n > 20_000;
}

/**
 * Felia 2.7b: un document cu peste 20 000 de operații (W06: 100 000 pe un singur element, deci nu e `mare` după noduri)
 * trece prin (a), (c) și (e) ale versiunii lui și printr-o singură probă de puritate (v3 → v4), nu prin fiecare încărcare
 * repetată (g) / (g5) … (g8) și nici prin celelalte probe de puritate: costau ~5 s fiecare, de 15 ori, pe aceeași
 * proprietate, care nu depinde de mărime.
 */
export function mareOperatii(d: { readonly piese: ReadonlyArray<object> }): boolean {
  let n = 0;
  for (const p of d.piese) {
    const o = (p as Liber)['operatii'];
    if (Array.isArray(o)) n += o.length;
  }
  return n > 20_000;
}

/** Octeții canonici, ca text (dacă `jsonCanonic` dă octeți, se decodează). */
export const text = (b: ReturnType<typeof jsonCanonic>): string =>
  typeof b === 'string' ? b : new TextDecoder().decode(b as unknown as Uint8Array);

/** Un document fără câmpurile noi de pe operații: schema dată, `sens` scos și (dacă `urechi`) `urechi` și `rampa` scoase. */
export function faraCampuriNoi(d: unknown, schema: number, urechi = PE_V5): Liber {
  const c = structuredClone(d) as Liber;
  c['schema'] = schema;
  for (const p of c['piese'] as Liber[]) {
    for (const o of p['operatii'] as Liber[]) {
      delete o['sens'];
      if (urechi) delete o['urechi'];
      if (urechi && PE_V6) delete o['rampa'];
      if (urechi && PE_V7) delete o['intrari'];
      if (urechi && PE_V8) delete o['colturi'];
    }
  }
  return c;
}

/**
 * Încărcarea unui document vechi (`brut`) pe care oracolul îl duce în `v4` (lanțul până la 4): ce dă ușa trebuie să fie
 * exact `asteptatDinV4(v4)`, sau un refuz cu motiv când acela e `null`. Întoarce documentul aplicației (sau null).
 */
export function incarcaVechi(brut: unknown, v4: DocV4O): { readonly doc: DocApp; readonly asteptat: DocV4O | DocV5O | DocV6O | DocV7O | DocV8O | DocV9O | DocV10O | DocV11O | DocV12O | DocV13O | DocV14O | DocV15O | DocV16O | DocV17O | DocV18O | DocV19O | DocV20O | DocV21O | DocV22O | DocV23O | DocV24O | DocV25O | DocV26O | DocV27O | DocV28O | DocV29O | DocV30O | DocV31O | DocV32O | DocV33O | DocV34O | DocV35O | DocV36O | DocV37O | DocV38O | DocV39O | DocV40O | DocV41O | DocV42O | DocV43O | DocV44O | DocV45O | DocV46O | DocV47O | DocV48O } | null {
  const asteptat = asteptatDinV4(v4);
  if (asteptat === null) {
    const r = incarca(structuredClone(brut));
    if (r.ok) assert.fail(`aplicația (pe ${V}) a migrat o operație care avea deja un câmp „urechi”, „rampa”, „intrari” sau „colturi” (ADR 0028 / 0029 / 0030 / 0032 §1: ciocnire)`);
    assert.ok(String(r.motiv ?? '').length > 0, 'refuzul n-are motiv');
    return null;
  }
  return { doc: accepta(structuredClone(brut)), asteptat };
}

/** Fiecare document o singură dată (H08 / H08b, H13 / H14, T05 / T05b, T07a–c au același document). */
export function unice<C extends { readonly doc: object }>(lista: readonly C[]): C[] {
  const vazute = new Set<string>();
  return lista.filter((c) => {
    const cheie = JSON.stringify(c.doc);
    if (vazute.has(cheie)) return false;
    vazute.add(cheie);
    return true;
  });
}

type Valide<D> = ReadonlyArray<{ readonly nume: string; readonly doc: D }>;
let v4Valide: Valide<DocV4O> | null = null;
let v5Valide: Valide<DocV5O> | null = null;
let v6Valide: Valide<DocV6O> | null = null;

/**
 * Documente v4 valide: cele scrise ca v4 și v4-urile oracolului din v3-urile, v2-urile de pe hârtie și dificile.
 * Felia 2.7b: listele valide v4–v6 se construiesc la prima cerere (doar fișierele lipirii le cer), nu la import.
 */
export const valideV4 = (): Valide<DocV4O> => (v4Valide ??= [
  ...VALIDE_DIFICILE_V4.filter((c) => !mare(c.doc) && !mareOperatii(c.doc)),
  ...CORPUS_V4,
  ...unice(CAZURI_TAIETURI.filter((c) => c.doc.schema === 4)).map((c) => ({ nume: c.nume, doc: c.doc as DocV4O })),
  ...unice(CAZURI_TAIETURI.filter((c) => c.doc.schema === 3)).map((c) => ({ nume: `${c.nume} (migrat de oracol)`, doc: migreazaV3V4O(c.doc as DocV3O) })),
  ...unice<{ readonly nume: string; readonly doc: DocV2O }>([...CAZURI_HARTIE, ...VALIDE_DIFICILE].filter((c) => !mare(c.doc)))
    .map((c) => ({ nume: `${c.nume} (migrat de oracol)`, doc: migreazaV2V4O(c.doc) })),
]);


/** Documente v5 valide: cele scrise ca v5, corpusul și v5-urile oracolului din v4-urile valide (fără ciocniri). */
export const valideV5 = (): Valide<DocV5O> => (v5Valide ??= [
  ...VALIDE_DIFICILE_V5.filter((c) => !mare(c.doc) && !mareOperatii(c.doc)),
  ...CORPUS_V5.filter((c) => !mare(c.doc) && !mareOperatii(c.doc)),
  ...MIGRARI_V4_HARTIE.map((c) => ({ nume: `${c.nume} (v5 de pe hârtie)`, doc: c.v5 as DocV5O })),
  ...valideV4().filter((c) => !mare(c.doc) && !areUrechiPeOperatii(c.doc)).map((c) => ({ nume: `${c.nume} (v5, migrat de oracol)`, doc: migreazaV4V5O(c.doc) })),
]);


/** Documente v6 valide: cele scrise ca v6, corpusul, cele de pe hârtie și v6-urile oracolului din v5-urile valide. */
export const valideV6 = (): Valide<DocV6O> => (v6Valide ??= [
  ...VALIDE_DIFICILE_V6.filter((c) => !mare(c.doc) && !mareOperatii(c.doc)),
  ...CORPUS_V6.filter((c) => !mare(c.doc) && !mareOperatii(c.doc)),
  ...MIGRARI_V5_HARTIE.map((c) => ({ nume: `${c.nume} (v6 de pe hârtie)`, doc: c.v6 as DocV6O })),
  ...valideV5().filter((c) => !mare(c.doc)).map((c) => ({ nume: `${c.nume} (v6, migrat de oracol)`, doc: migreazaV5V6O(c.doc) })),
]);
