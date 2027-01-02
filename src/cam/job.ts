import { esteCaleDeschisa, faraContur, type Document, type FormaModel, type FormaRelief, type FrezaRest, type Operatie } from '../model/document.ts';
import { oglindeste } from '../model/parte.ts';
import { conturDeTaiat } from './contur.ts';
import { conturDecupare } from './decupare3d.ts';
import { judecaDeschisa, NEATINS_PESTE_D, refuzDeschise } from './deschise.ts';
import { conturElement } from '../model/forme.ts';
import { eDecupare3d, felFrezei, frezeleOperatiei, motivFormaPeOperatie, noduri3d, UNGHI_BURGHIU_MINIM } from '../model/formaFrezei.ts';
import { fundProfil, inaltimeProfil, retragereMuchie } from '../model/profilMargine.ts';
import { siluetaDinLinii } from '../model/siluetaTinuta.ts';
import { razaColtului } from '../model/creasta.ts';
import { ordineTaieturi, valoriVcarve, type Taietura } from '../model/lume.ts';
import { degrosariFoaie, finisariFoaie, finisariInainteaDegrosarii, nepotrivireDegrosare, ordinePasi, type FinisareFoaie } from '../model/finisare.ts';
import type { ResurseRelief } from '../relief/resurse.ts';
import { MOTIV_PODEA_LA_FATA, podeaOperatiei, reliefElement } from './reliefElement.ts';
import { cuNivelulDinJur, zonaOperatiei, type GrilaZona } from './zonaOperatie.ts';
import {
  degrosareRelief, finisareRelief, frezaFinisareDin, planDegrosare, planFinisare,
  type FrezaFinisare, type ObstacolRelief, type ParametriDegrosare, type ParametriFinisare, type PlanTreceri, type PuncteMasura,
  type ReliefCam,
} from './reliefFinisare.ts';
import { AXE_XYZ, type BancaIR, type Miscare, type Program, type Scula } from '../ir/ir.ts';
import { problemeBanca, type BancaBurghie } from '../model/bancaBurghie.ts';
import { EPS_LOC, planBanca, type GauraBanca } from './bancaPlan.ts';
import { traseuBanca } from './bancaTraseu.ts';
import { lungimeCuloar } from './culoarFelie.ts';
import { urecheTaiata } from './urecheTaiata.ts';
import { faraDubluri, insuleDinAfaraInelului } from './insuleUrechi.ts';
import { ineleBuzunar, ordineInele, traseuBuzunar } from './buzunar.ts';
import { avertismenteCanale, canaleNetaiate, type NivelCanal, type TaieturaFrezei } from './canale.ts';
import { traseuParalel } from './paralel.ts';
import { bucatiRestInLant, taieBucati } from './rest.ts';
import { traseuGaurire } from './gaurire.ts';
import { diametruCerc, felGaurire, TOLERANTA_GAURA } from './gaurireFel.ts';
import { refuzIncrustatie } from './incrustatie.ts';
import { cuGauriPrinFoaie, valoriIncrustatie, valoriIncrustatieDreapta } from '../model/incrustatie.ts';
import { contururiRegiuni, figuraDreapta, valoriBuzunarDrept } from './incrustatieDreapta.ts';
import { traseuVcarve } from './vcarve.ts';
import { punctInauntru, traseuPerna } from './perna.ts';
import { traseuTesire } from './tesire.ts';
import { razaTaieturii, traseuTextura } from './textura.ts';
import { adancimiTreceri, profil, type ParametriProfil, type RezultatProfil } from './profil.ts';
import { memorieProfile, type ContorRefolosire } from './refolosire.ts';
import { cuCoarde, motivCanelura, traseuCanelura } from './canelura.ts';
import { latimeLaFata, planIncrucisari, traseuIncrucisari, type IntervalOprit } from './incrucisari.ts';
import { perete, regiunePastrata, verificaBanda, verificaTaietura, type Perete } from './regiune.ts';
import { apropiereContururi, departeCutii, distantaCutii, segmenteCuCutii } from '../geom/apropiere.ts';
import { arieCuSemn, inverseaza, LINIE, type Contur, type Punct } from '../geom/contur.ts';
import { aplica, transformaContur } from '../geom/matrice.ts';
import { conturDreptunghi } from '../geom/conturBaza.ts';
import { grilaModel } from '../model3d/camp.ts';
import { cutieContur, depasire, largita, type Cutie, type Depasire } from '../geom/cutie.ts';
import { curataIntrare } from '../geom/offset.ts';
import { distantaLaContur, inRegiune } from '../geom/distanta.ts';
import {
  arceSubRaza, colturiCurbe, colturiDeDegajat, cubiceSubRaza, departeDePereti, EPS_COLT, materialIntre, type Degajare,
} from './degajari.ts';
import { bucataBuclei, incepeLa, lungimeBucla, punctLa } from './parcurgere.ts';
import { PRAG_REZOLUTIE } from './iesire.ts';
import {
  alegeIntrarea, lungimeSfert, MARJA_SCHELET, RAZA_INTRARE_MINIMA, RAZA_INTRARE_MINIMA_RAMPA, razeIncercate, type IntrareAleasa,
} from './intrari.ts';
import { RAMPA_MINIMA } from './rampaMinima.ts';
import { cuTaieturiPrinFoaie } from './prinFoaie.ts';
import { SUPRACURSA_MAXIMA } from './supracursaMaxima.ts';
import { traseuProfil } from './traseu.ts';
import { refuzTais, regimFrezei } from './regimFreza.ts';
import { operatiiTaisExact } from '../model/frezeColiziune.ts';
import { AVANS_IMPLICIT, PLONJARE_IMPLICITA, TURATIE_IMPLICITA, Z_SIGUR_IMPLICIT } from './regimExport.ts';
import {
  centreDeLa, coloaneUrechi, EPS_VARF, geometrieUrechi, inZonaUrechii, pornireInGol, proiectiePeBucla, urecheCareNuIncape, urechiPeBucla, type GeometrieUrechi,
  type ParametriUrechi,
} from './urechi.ts';
import { centrePeLaturi } from './urechiLaturi.ts';
import { urechiLemnBucla, type FundLemn, type LaturaLemn, type UrechiLemnBucla } from './urechiLemn.ts';
import { fundDecupare, urechiDecupareBucla } from './urechiDecupare.ts';

/**
 * Raza drumului unei tăieturi: raza frezei; pe o parte, cu profilul desenat, fundul plat al siluetei r(0) (marginea profilată,
 * ADR 0304 §4): centrul stă la r(0) de desen, iar deasupra fundului freza dă muchiei forma siluetei. Cu decalarea (ADR 0306 §5,
 * v33), centrul stă la r(0) + decalare: spre piesă, fundul plat lasă umărul; spre deșeu, rotunjirea iese mai mică.
 */
const razaTraseu = (t: Pick<Taietura, 'scula' | 'latura' | 'decalare'>): number =>
  (t.scula.forma?.tip === 'profil' && t.latura !== 'pe-linie' ? fundProfil(t.scula.forma.puncte) + (t.decalare ?? 0) : t.scula.diametru / 2);

/** Scula din operație, în IR: numărul, numele și diametrul (câmpurile necunoscute ale documentului rămân acolo). */
// Forma frezei (ADR 0090) trece în IR: simularea și postul o citesc de acolo.
// Bila (ADR 0312 §1) trece și ea, ca simularea s-o taie cu capătul ei; toroidala (ADR 0303 §4), cu raza colțului; profilul
// desenat (ADR 0304), cu punctele lui.
const sculaIR = (s: Taietura['scula']): Scula => ({
  numar: s.numar, nume: s.nume, diametru: s.diametru,
  ...(s.forma?.tip === 'v' ? { forma: { tip: 'v' as const, unghi: s.forma.unghi, ...(s.forma.varf !== undefined ? { varf: s.forma.varf } : {}) } } : {}),
  ...(s.forma?.tip === 'bila' ? { forma: { tip: 'bila' as const } } : {}),
  ...(s.forma?.tip === 'toroidala' ? { forma: { tip: 'toroidala' as const, raza: s.forma.raza } } : {}),
  // Profilul desenat (ADR 0304 §1), cu punctele siluetei copiate: simularea o taie din ele.
  ...(s.forma?.tip === 'profil' ? { forma: { tip: 'profil' as const, puncte: s.forma.puncte.map(([r, h]) => [r, h] as const) } } : {}),
});

/**
 * ADR 0312, ADR 0313, ADR 0303: ce refuză lucrarea din documentele v29–v31, pe piesele foii: bila și toroidala în afara
 * canelurii (profilul pe linie, 16.A↑e-3) și a buzunarului fără freze de rest și fără incrustație cu pereți drepți (16.A↑e-5),
 * bila și la finisarea reliefului (`motivFormaPeOperatie`; pe frezele de rest, ale fundului plat și ale dopului, oricum), o freză care nu e plată pe o
 * degroșare, câmpul `finisare` pe alt fel de operație decât finisarea și `degrosare` pe alt fel decât degroșarea, iar pe o
 * operație a reliefului ce e al altor operații (urechi, rampă, intrări, degajări, despărțire, câmpurile altor feluri) și o
 * podea sub placă.
 */
function refuzFinisareSiBila(doc: Document): string | null {
  const pePlaca = new Set((doc.foi[0]?.instante ?? []).map((i) => i.piesa));
  for (const p of doc.piese) {
    if (!pePlaca.has(p.id)) continue;
    const trei = noduri3d(p.radacina);
    for (const o of p.operatii) {
      const unde = `${p.id}/${o.id}`;
      // Bila și toroidala (ADR 0303 §4): ca freză a operației, pe linie (canelura, 16.A↑e-3), în buzunar (16.A↑e-5), pe o parte,
      // cu adâncimea cel puțin raza colțului (16.A↑e-6), și la finisarea reliefului (bila, ADR 0312; toroidala, 18.1↑e, ADR 0319).
      // Pe orice freză în plus și pe celelalte operații, refuzate.
      const dec3d = eDecupare3d(o, trei);
      const motivRotunda = motivFormaPeOperatie(o.tip, o.latura, o.scula.forma, { ...o, decupare3d: dec3d }, o.scula.diametru);
      // Decuparea 3D (ADR 0352, recenzia lui 20.2↑a): freza profilată stă cu centrul la fundul plat al siluetei, iar partea ei de
      // sus ar intra în piesă. Bila și toroidala stau în cilindrul lor (drumul frezei plate de același Ø), deci rămân.
      if (motivRotunda === 'profil-decupare') {
        return `${unde}: decuparea 3D se taie cu o freză plată, bilă sau toroidală (T${o.scula.numar} e profilată): partea ei de sus, `
          + 'mai lată decât fundul, ar intra în piesă';
      }
      // Marginea profilată (ADR 0304 §4, 16.A↑f-4): pe o parte, cu fund plat, cel mult cât înălțimea profilului și, deocamdată,
      // fără urechi, degajări, intrări și despărțire (le calculează lucrarea cu raza frezei, nu cu fundul siluetei).
      const pf = o.scula.forma;
      if (pf?.tip === 'profil' && o.tip === 'profil' && o.latura !== 'pe-linie') {
        if (motivRotunda === 'profil-fund') {
          return `${unde}: freza profilată (T${o.scula.numar}) fără fund plat nu se taie încă pe o parte: centrul ei stă la fundul plat al siluetei de desen`;
        }
        if (motivRotunda === 'profil-adancime') {
          return `${unde}: pe o parte, freza profilată (T${o.scula.numar}) taie cel mult cât înălțimea profilului, ${inaltimeProfil(pf.puncte)} mm `
            + `(e ${o.adancime} mm): mai adânc, cilindrul frezei ar tăia o treaptă în piesă`;
        }
        if (o.urechi || o.colturi || o.intrari || o.despartire === true) {
          return `${unde}: pe o parte, freza profilată (T${o.scula.numar}) se taie deocamdată fără urechi, degajări, intrări și despărțirea foii`;
        }
        // Decalarea (ADR 0306 §5, precizarea din 29.11): spre piesă sub r(0) (centrul frezei rămâne de partea deșeului), spre
        // deșeu sub retragerea muchiei la adâncimea operației, r(d) − r(0) (altfel freza rămâne toată în deșeu; la înălțimea plină
        // a profilului, R − r(0)).
        const r0 = fundProfil(pf.puncte), dec = o.decalare ?? 0;
        if (dec <= -r0) {
          return `${unde}: pe o parte, freza profilată (T${o.scula.numar}): decalarea spre piesă rămâne sub fundul plat al siluetei, ${r0} mm `
            + `(e ${-dec} mm): altfel centrul frezei ar ajunge pe desen sau dincolo de el`;
        }
        const peste = retragereMuchie(pf.puncte, o.adancime);
        if (dec >= peste) {
          return `${unde}: pe o parte, freza profilată (T${o.scula.numar}): spre deșeu, la adâncimea ${o.adancime} mm, decalarea rămâne `
            + `sub ${Math.round(peste * 1000) / 1000} mm (e ${dec} mm): altfel freza nu mai atinge piesa`;
        }
      }
      // Decalarea e doar a marginii profilate (ADR 0306 §5): pe linie, cu altă freză sau pe alt fel de operație, refuzată (pe
      // bilă și toroidală ar fi un adaos, al liniei exportului).
      if (o.decalare !== undefined && !(pf?.tip === 'profil' && o.tip === 'profil' && o.latura !== 'pe-linie')) {
        return `${unde}: decalarea e doar a marginii profilate (o freză profilată, pe o parte), nu a acestei operații (T${o.scula.numar})`;
      }
      // Capetele în rampă ale canelurii (ADR 0306 §1, felia 16.B↑b): doar pe un profil pe linie, fără rampa intrării (un drum de
      // coborâre pe buclă) și fără despărțirea foii (o tăietură care trece prin foaie la adâncime). Calea și lungimea rampei le
      // judecă traseul, pe calea din lume.
      const can = o.canelura;
      if (can !== undefined && can.capete !== 'drept') {
        if (!(o.tip === 'profil' && o.latura === 'pe-linie')) return `${unde}: canelura cu capetele în rampă e doar a profilului pe linie`;
        if (o.rampa) return `${unde}: canelura cu capetele în rampă nu merge cu rampa intrării: capetele coboară singure`;
        if (o.despartire === true) return `${unde}: canelura cu capetele în rampă nu merge cu despărțirea foii`;
      }
      // Încrucișările împletite (ADR 0306 §2): ale profilului pe linie; trecerile coboară singure, pe bucăți.
      if (o.incrucisari !== undefined) {
        if (!(o.tip === 'profil' && o.latura === 'pe-linie')) return `${unde}: încrucișările împletite sunt doar ale profilului pe linie`;
        if (o.rampa) return `${unde}: încrucișările împletite nu merg cu rampa intrării: trecerile coboară singure`;
        if (o.despartire === true) return `${unde}: încrucișările împletite nu merg cu despărțirea foii`;
        // Auditul din 21.12, constatarea 8 (felia 3.Bt, ADR 0153): drumul încrucișărilor (`traseuIncrucisari`) nu pune urechile, deci
        // fără refuz ele dispăreau pe tăcute din program, iar o piesă tăiată prin foaie se putea desprinde.
        if (o.urechi) return `${unde}: încrucișările împletite nu merg cu urechile: trecerile se taie pe bucăți, iar urechile nu se pun pe ele`;
      }
      // Profilul desenat (ADR 0304 §3): ca freză a operației, pe linie (canelura, 16.A↑f-2) și pe o parte (16.A↑f-4); pe orice
      // freză în plus și pe celelalte operații, refuzat.
      for (const { cale, scula } of frezeleOperatiei(o)) {
        if (scula.forma?.tip === 'profil' && !(cale === 'scula' && motivRotunda === null)) {
          return `${unde}: freza profilată (T${scula.numar}, ${cale}) taie doar ca profil (pe linie sau pe o parte) și la teșire, ca freză a operației`;
        }
      }
      const rotunda = (s: { readonly forma?: { readonly tip: string } | undefined }): boolean => s.forma?.tip === 'bila' || s.forma?.tip === 'toroidala';
      if (rotunda(o.scula) && motivRotunda === 'rotunda-adancime') {
        return `${unde}: pe o parte, freza ${felFrezei(o.scula.forma)} (T${o.scula.numar}) cere o adâncime de cel puțin raza colțului, `
          + `${razaColtului(o.scula.forma, o.scula.diametru)} mm (e ${o.adancime} mm): mai puțin adânc, peretele n-ar ajunge la desen`;
      }
      if (rotunda(o.scula) && motivRotunda === 'rotunda-rest') {
        return `${unde}: buzunarul cu freza ${felFrezei(o.scula.forma)} (T${o.scula.numar}) se taie fără freze de rest: geometria lor e a frezei plate`;
      }
      if (rotunda(o.scula) && motivRotunda === 'rotunda-incrustatie') {
        return `${unde}: incrustația cu pereți drepți se taie cu o freză plată (T${o.scula.numar} e ${felFrezei(o.scula.forma)}): pereții și fundul dopului cer fundul plat`;
      }
      for (const { cale, scula } of frezeleOperatiei(o)) {
        if (scula.forma?.tip === 'toroidala' && !(cale === 'scula' && motivRotunda === null)) {
          return `${unde}: freza toroidală (T${scula.numar}, ${cale}) nu se taie aici: taie doar pe linie (canelura), în buzunar, pe o parte, la teșire și la finisarea reliefului, ca freză a operației`;
        }
      }
      // Teșirea cu profil (ADR 0306 §3): secțiunea e doar a ei; ea sapă înăuntrul contururilor, ca V-carve-ul, fără ce e al altor
      // operații (fundul plat cu freza dreaptă e al ei, ca la V-carve).
      if (o.tesire !== undefined && o.tip !== 'tesire') return `${unde}: secțiunea teșirii e doar a unei teșiri`;
      // Perna (ADR 0306 §4, v39): o teșire întinsă pe toată forma; pe alt fel, refuzată.
      if (o.perna !== undefined && o.tip !== 'tesire') return `${unde}: perna e doar a unei teșiri`;
      if (o.tip === 'tesire') {
        const straine = (['coborare', 'retragereCompleta', 'directie', 'rest', 'strategie', 'incrustatie'] as const).filter((k) => o[k] !== undefined);
        if (straine.length > 0) return `${unde}: ${straine.join(', ')} ${straine.length === 1 ? 'e al' : 'sunt ale'} altor operații, nu ale teșirii`;
      }
      // Textura din freză (ADR 0307): rândurile și scobiturile sunt doar ale ei; ea sapă o singură trecere de la față, fără ce e al
      // altor operații.
      if (o.textura !== undefined && o.tip !== 'textura') return `${unde}: valorile texturii sunt doar ale unei texturi`;
      if (o.tip === 'textura') {
        const straine = (['coborare', 'retragereCompleta', 'fundPlat', 'directie', 'rest', 'strategie', 'incrustatie'] as const).filter((k) => o[k] !== undefined);
        if (straine.length > 0) return `${unde}: ${straine.join(', ')} ${straine.length === 1 ? 'e al' : 'sunt ale'} altor operații, nu ale texturii`;
      }
      if (o.finisare !== undefined && o.tip !== 'finisare') return `${unde}: valorile finisării sunt doar ale unei finisări a reliefului`;
      if (o.degrosare !== undefined && o.tip !== 'degrosare') return `${unde}: valorile degroșării sunt doar ale unei degroșări a reliefului`;
      // Zona (ADR 0350, „Forma în document (20.1↑f-3)”): doar a finisării și a degroșării reliefului sau modelului.
      if (o.zona !== undefined && o.tip !== 'finisare' && o.tip !== 'degrosare') return `${unde}: zona e doar a unei finisări sau degroșări a reliefului`;
      if (o.tip === 'degrosare' && motivFormaPeOperatie(o.tip, o.latura, o.scula.forma) === 'degrosare') {
        return `${unde}: degroșarea reliefului se face cu o freză plată (T${o.scula.numar} e ${felFrezei(o.scula.forma)})`;
      }
      if (o.tip !== 'finisare' && o.tip !== 'degrosare') {
        for (const { cale, scula } of frezeleOperatiei(o)) {
          if (scula.forma?.tip === 'bila' && !(cale === 'scula' && motivRotunda === null)) {
            return `${unde}: freza bilă (T${scula.numar}, ${cale}) taie doar pe linie (canelura), în buzunar, pe o parte, la teșire și la finisarea reliefului, ca freză a operației`;
          }
        }
        continue;
      }
      const felul = o.tip === 'finisare' ? 'finisare' : 'degroșare', alFelului = o.tip === 'finisare' ? 'finisării' : 'degroșării';
      if (o.urechi || o.rampa || o.intrari || o.colturi || o.despartire) {
        return `${unde}: o ${felul} a reliefului nu are urechi, rampă, intrări, degajări sau despărțire`;
      }
      const straine = (['coborare', 'retragereCompleta', 'fundPlat', 'directie', 'rest', 'strategie', 'incrustatie'] as const).filter((k) => o[k] !== undefined);
      if (straine.length > 0) return `${unde}: ${straine.join(', ')} ${straine.length === 1 ? 'e al' : 'sunt ale'} altor operații, nu ale ${alFelului} reliefului`;
      if (o.adancime > (doc.foi[0]?.stoc.grosime ?? Infinity)) {
        return `${unde}: podeaua ${alFelului}, la ${o.adancime} mm, trece de grosimea plăcii (${doc.foi[0]?.stoc.grosime} mm)`;
      }
    }
  }
  return null;
}

/**
 * Parametrii unei operații a reliefului de pe foaie (ADR 0310 §4–§6; finisarea, ADR 0312; degroșarea, ADR 0313; felia
 * 18.1↑h-8), ca pentru `finisareRelief` / `degrosareRelief`, sau refuzul.
 */
type ParametriRelief =
  | { readonly ok: false; readonly motiv: string }
  | { readonly ok: true; readonly fel: 'degrosare'; readonly p: ParametriDegrosare }
  | { readonly ok: true; readonly fel: 'finisare'; readonly p: ParametriFinisare };

function parametriRelief(
  f: FinisareFoaie, resurse: ResurseRelief | undefined, regim: Regim, obstacole: readonly ObstacolRelief[] = [], masura: readonly PuncteMasura[] = [],
): ParametriRelief {
  const o = f.operatie, fin = o.tip === 'degrosare' ? o.degrosare : o.finisare;
  const felul = o.tip === 'degrosare' ? 'degroșarea' : 'finisarea';
  if (!fin) return { ok: false, motiv: `${f.piesa}/${o.id}: ${felul} n-are valorile ei` };
  if (o.pasLateral === undefined) return { ok: false, motiv: `${f.piesa}/${o.id}: ${felul} n-are pasul lateral` };
  const reliefuri: ReliefCam[] = [], grile: GrilaZona[] = [], planuri: { z: ArrayLike<number>; dz: number }[] = [];
  for (const r of f.reliefuri) {
    // Grila elementului (relieful sau modelul 3D), aceeași cu a feliilor laserului (`reliefElement.ts`).
    const g = reliefElement(r, fin.planZero, resurse);
    if (!g.ok) return g;
    // Nivelul din jur (ADR 0350, v43): celulele goale primesc nivelul ales în câmpul lucrării.
    cuNivelulDinJur(g, o.zona?.inJur, o.zona?.nivel);
    reliefuri.push(g.r);
    grile.push(g);
    planuri.push({ z: g.r.z, dz: g.dz });
  }
  const zo = zonaOperatiei(f, grile);
  if (!zo.ok) return zo;
  // Podeaua (felia 19.1↑l): la planul zero, din grile (după nivelul din jur al zonei), dacă operația o cere; altfel adâncimea ei.
  const adancime = podeaOperatiei(o, planuri);
  if (adancime === null) return { ok: false, motiv: `${f.piesa}/${o.id}: ${MOTIV_PODEA_LA_FATA}` };
  const D = o.scula.diametru;
  const rv = regimFrezei(o.scula, regim);
  const comune = {
    reliefuri, unghi: fin.unghi, margine: fin.margine === 'trece' ? 'trece' as const : 'perete' as const,
    pasLateral: o.pasLateral, pas: o.pas, adancime, zSigur: regim.zSigur, avans: rv.avans, avansPlonjare: rv.avansPlonjare,
    ...(zo.zona ? { zona: zo.zona } : {}),
    ...(obstacole.length > 0 ? { obstacole } : {}),
    ...(masura.length > 0 ? { masuraUrechi: masura } : {}),
  };
  if (o.tip === 'degrosare') {
    // Freza plată (judecată de `refuzFinisareSiBila`, prin `motivFormaPeOperatie`); adaosul, din document.
    return { ok: true, fel: 'degrosare', p: { ...comune, raza: D / 2, adaos: o.degrosare?.adaos ?? 0 } };
  }
  return { ok: true, fel: 'finisare', p: { ...comune, freza: frezaFinisareDin(o.scula), nealiniat: o.finisare?.nealiniat === true } };
}

/** Cheia operației `f` a reliefului: cotele ei, făcute dinainte de bazin, vin sub cheia aceasta. */
export function cheieRelief(f: FinisareFoaie): string {
  return `${f.instanta}/${f.piesa}/${f.operatie.id}`;
}

/** Cotele liniilor operațiilor reliefului, făcute dinainte (de bazinul cotelor, felia 18.1↑h-8), după cheia operației. */
export type CoteRelief = ReadonlyMap<string, readonly Float64Array[]>;

/**
 * Programul operației `f` a reliefului: compusul fiecărui relief din resurse (dalele lui, aduse de firul principal), mutat pe
 * Z (planul zero sub față, sau vârful compusului la față), în lume, cu celula scalată; apoi `finisareRelief` sau
 * `degrosareRelief`, cu cotele date, dacă sunt.
 */
function programRelief(
  f: FinisareFoaie, resurse: ResurseRelief | undefined, regim: Regim, cote?: readonly Float64Array[], obstacole: readonly ObstacolRelief[] = [],
  masura: readonly PuncteMasura[] = [],
): (ReturnType<typeof finisareRelief> & { readonly ok: false }) | (ReturnType<typeof finisareRelief> & { readonly ok: true; readonly adancime: number }) {
  const pr = parametriRelief(f, resurse, regim, obstacole, masura);
  if (!pr.ok) return pr;
  const cu = cote ? { cote } : {};
  const r = pr.fel === 'degrosare' ? degrosareRelief({ ...pr.p, ...cu }) : finisareRelief({ ...pr.p, ...cu });
  // Adâncimea folosită (podeaua, felia 19.1↑l), pentru eticheta programului.
  return r.ok ? { ...r, adancime: pr.p.adancime } : { ok: false, motiv: `${f.reliefuri[0]?.idLume ?? `${f.piesa}/${f.operatie.id}`}: ${r.motiv}` };
}

/**
 * Planurile operațiilor reliefului de pe foaie (felia 18.1↑h-8), după cheie: din ele, bazinul cotelor face loturile. O
 * operație refuzată nu are plan (programul o refuză la fel, fără cote).
 */
export function planuriRelief(doc: Document, resurse: ResurseRelief | undefined): { readonly cheie: string; readonly plan: PlanTreceri }[] {
  const out: { cheie: string; plan: PlanTreceri }[] = [];
  for (const f of [...degrosariFoaie(doc, 0), ...finisariFoaie(doc, 0)]) {
    const pr = parametriRelief(f, resurse, REGIM_IMPLICIT);
    if (!pr.ok) continue;
    const pl = pr.fel === 'degrosare' ? planDegrosare(pr.p) : planFinisare(pr.p);
    if (pl.ok) out.push({ cheie: cheieRelief(f), plan: pl.plan });
  }
  return out;
}



/** Marginea cilindrului unei urechi a feliei peste puntea ei (mm; felia 21.C↑e). */
const MARJA_URECHE_FELIE = 0.5;

/** Lemnul lăsat de urechi pe altă insulă a feliei de la care se spune (mm; felia 21.C↑i): cât creasta măsurată a bilei. */
const PRAG_LEMN_URECHI = 0.01;
/** Pasul grilei punctelor de măsură a lemnului urechilor pe altă insulă (mm; felia 21.C↑i). */
const PAS_MASURA_URECHI = 0.25;

/** Distanța de la punctul (px, py) la segmentul (ax, ay)–(bx, by). */
function distLaSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(px - (ax + u * dx), py - (ay + u * dy));
}

/** Ultima poziție în plan a frezei, din mișcările de până acum; null înainte de prima. */
function ultimaPozitie(miscari: readonly Miscare[]): { readonly x: number; readonly y: number } | null {
  let x: number | undefined, y: number | undefined;
  for (let i = miscari.length - 1; i >= 0 && (x === undefined || y === undefined); i--) {
    const m = miscari[i]!;
    if (m.tip === 'taieri') {
      // Un bloc de tăieri (ADR 0324): ultima lui tăiere are X, Y și Z.
      const n = m.puncte.length;
      if (n >= 3) { x ??= m.puncte[n - 3]!; y ??= m.puncte[n - 2]!; }
      continue;
    }
    if (!('la' in m)) continue;
    if (x === undefined && m.la.X !== undefined) x = m.la.X;
    if (y === undefined && m.la.Y !== undefined) y = m.la.Y;
  }
  return x === undefined || y === undefined ? null : { x, y };
}

/**
 * Traseul x stă la cel puțin D de coloana fiecărei urechi a buclei c, cu urechile numărate de la poziția s pe c (ADR 0031,
 * precizarea din 10.10): coloana urechii k e [c_k − h + R; c_k + h − R], unde puntea ține grosimea (ADR 0028 §2). Cu
 * W = D, coloana e un punct. Urechile alese (ADR 0211, `fixe`) stau pe loc pe buclă, oriunde ar porni ea.
 */
function departeDeUrechi(x: Contur, c: Contur, s: number, gu: GeometrieUrechi | string | null, R: number, D: number, fixe = false): boolean {
  if (!gu || typeof gu === 'string') return true;
  const { inceputuri, lungime } = coloaneUrechi(gu, s, R, D, fixe);
  return inceputuri.every((inceput) => {
    const coloana = bucataBuclei(c, inceput, lungime);
    const p = coloana.varfuri[0]?.p;
    const d = coloana.varfuri.length > 1 ? apropiereContururi(x, coloana, D).distanta : p ? distantaLaContur(p, x) : Infinity;
    return d >= D;
  });
}

/**
 * Punctele alese ale urechilor tăieturii t, în lume (ADR 0211): locurile elementului ei (în coordonatele formei), trecute prin
 * matricea lui în lume. Null dacă urechile nu sunt la locuri alese; o listă goală dacă elementul n-are niciun loc ales (atunci
 * nu are urechi).
 */
function puncteAlese(t: Taietura): readonly Punct[] | null {
  const u = t.urechi;
  if (!u || u.mod !== 'alese') return null;
  const l = u.locuri;
  const lista = l && Object.hasOwn(l, t.nod) ? (l[t.nod] ?? []) : [];
  return lista.map((q) => aplica(t.matrice, { x: q.x, y: q.y }));
}

/**
 * Urechile alese pe buclele unei tăieturi (ADR 0211, „CAM-ul”): fiecare punct trece pe cel mai apropiat punct al celei mai
 * apropiate bucle; pe fiecare buclă, centrele crescătoare, ca lungime de la vârful ei 0. Refuzul spune locul: două urechi
 * mai apropiate de W / 0,9 între centre, sau una singură pe o buclă mai scurtă de W / 0,9.
 */
function centrePeBucle(bucle: readonly Contur[], puncte: readonly Punct[], W: number): number[][] | string {
  const centre = bucle.map((): number[] => []);
  for (const q of puncte) {
    let j0 = -1, s0 = 0, d0 = Infinity;
    for (const [j, c] of bucle.entries()) {
      const x = proiectiePeBucla(c, q);
      if (x && x.d < d0) { j0 = j; s0 = x.s; d0 = x.d; }
    }
    if (j0 < 0) continue;
    const P = lungimeBucla(bucle[j0] as Contur);
    centre[j0]?.push(s0 >= P ? s0 - P : s0);
  }
  for (const [j, c] of bucle.entries()) {
    const cs = (centre[j] ?? []).sort((a, b) => a - b);
    if (cs.length === 0) continue;
    const P = lungimeBucla(c);
    const k = urecheCareNuIncape(P, W, cs);
    if (k < 0) continue;
    const p = punctLa(c, cs[k] as number)?.p;
    const unde = p ? ` de lângă X ${p.x.toFixed(3)}, Y ${p.y.toFixed(3)}` : '';
    return cs.length === 1
      ? `urechea aleasă${unde} nu încape pe bucla de ${P.toFixed(2)} mm a frezei: o ureche de ${W} mm cere cel puțin ${(W / 0.9).toFixed(2)} mm de buclă`
      : `urechile alese${unde} sunt prea apropiate: între centrele a două urechi, pe drumul frezei, trebuie cel puțin ${(W / 0.9).toFixed(2)} mm`;
  }
  return centre;
}

/**
 * Cercul unei găuriri, în lume (ADR 0087 §1): centrul și diametrul, din forma `cerc` și matricea elementului, care pe un cerc
 * e o asemănare (rotire, oglindire, scară uniformă): ușa refuză arcele sub o matrice neuniformă, iar conturul tăieturii,
 * calculat înainte, n-ar trece de `transformaContur`. Altă formă, refuzată.
 */
function cercInLume(t: Taietura): { readonly centru: { readonly x: number; readonly y: number }; readonly diametru: number } | string {
  if (t.forma.tip !== 'cerc') return `${t.idLume}: găurirea cere un cerc (forma e ${t.forma.tip})`;
  const m = t.matrice;
  return { centru: { x: m.e, y: m.f }, diametru: diametruCerc(t.forma.raza, m) };
}

/**
 * Buzunarele lucrării (ADR 0069 §1, §6; ADR 0073 §1): pentru fiecare buzunar care se taie (indexul tăieturii), insulele lui
 * (indecșii); o insulă nu e în listă. Buzunarele de pe foaie cu aceeași adâncime sunt unul singur, citit par-impar: un
 * contur strict în altul e o insulă, unul strict într-o insulă e iar buzunar (cu insulele lui), oricare ar fi instanța sau
 * operația lor. Cu altă adâncime, fiecare se taie întreg (o treaptă). Refuzate, cu motiv: unul care poartă ce e al
 * profilului (latura alta decât interior, urechi, rampă, intrări, degajări, despărțire: ușa nu le judecă, ca latura unei
 * căi deschise, ADR 0037 §2); pe o cale deschisă (n-are interior); două contururi de aceeași adâncime care se ating sau se
 * intersectează (par-impar n-ar mai spune ce e buzunar). Pasul lateral îl judecă inelele (`ineleBuzunar`).
 */
function buzunareSiInsule(
  taieturi: readonly Taietura[], conturDe: (t: Taietura) => Contur, aparte: (t: Taietura) => boolean = () => false,
): Map<number, number[]> | string {
  const grupuri = new Map<number, number[]>();
  for (const [i, t] of taieturi.entries()) {
    if (t.tip !== 'buzunar') continue;
    // Și pe buzunarul unei incrustații cu pereți drepți (auditul din 21.12; felia 3.Bt, ADR 0153 §3): drumul lui le ignora pe tăcute.
    if (t.latura !== 'interior' || t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) {
      return `${t.idLume}: un buzunar stă înăuntrul conturului, fără urechi, rampă, intrări, degajări sau despărțire`;
    }
    // Un buzunar cu incrustație cu pereți drepți (ADR 0171) e regiunea lui, cu figura lui: nu intră în buzunarele foii.
    if (aparte(t)) continue;
    if (esteCaleDeschisa(t.forma)) return `${t.idLume}: un buzunar cere un contur închis, iar calea e deschisă`;
    grupuri.set(t.adancime, [...(grupuri.get(t.adancime) ?? []), i]);
  }
  const rez = new Map<number, number[]>();
  for (const [adancime, g] of grupuri) {
    const x = g.map((i) => {
      const c = conturDe(taieturi[i] as Taietura);
      return { i, id: (taieturi[i] as Taietura).idLume, c, cutie: cutieContur(c), arie: Math.abs(arieCuSemn(c)) };
    });
    // Părintele fiecărui contur: cel mai mic care îl cuprinde strict. Contururile nu se ating, deci includerea e un arbore.
    const parinte: number[] = x.map(() => -1);
    const ia = (mic: number, mare: number): void => {
      const p = parinte[mic] ?? -1;
      if (p < 0 || (x[mare]?.arie ?? 0) < (x[p]?.arie ?? 0)) parinte[mic] = mare;
    };
    for (let a = 0; a < x.length; a++) {
      for (let b = a + 1; b < x.length; b++) {
        const A = x[a] as (typeof x)[number], B = x[b] as (typeof x)[number];
        if (distantaCutii(A.cutie, B.cutie) > 0) continue;
        if (A.id === B.id) return `${A.id}: același contur e de două ori în buzunarele de ${adancime} mm`;
        if (apropiereContururi(A.c, B.c, 1e-6).distanta < 1e-6) {
          return `${A.id} și ${B.id}: contururile buzunarelor de ${adancime} mm se ating sau se intersectează; unește-le întâi (booleanul) sau dă-le adâncimi diferite`;
        }
        const pa = A.c.varfuri[0]?.p, pb = B.c.varfuri[0]?.p;
        if (pa && inRegiune(pa, [B.c])) ia(a, b);
        else if (pb && inRegiune(pb, [A.c])) ia(b, a);
      }
    }
    // Adâncimea de includere pară = buzunar; insulele lui sunt copiii (adâncimea impară), în ordinea tăieturilor.
    const adancimeIn = (k: number): number => {
      let n = 0;
      for (let p = parinte[k] ?? -1; p >= 0; p = parinte[p] ?? -1) n++;
      return n;
    };
    for (const [k, y] of x.entries()) {
      if (adancimeIn(k) % 2 === 0) rez.set(y.i, x.filter((_, j) => parinte[j] === k).map((z) => z.i));
    }
  }
  return rez;
}

/**
 * Lucrarea: tăieturile primei foi (`taieturiFoaie`, ADR 0025), adică operațiile pieselor pe elementele lor, în fiecare
 * instanță, în ordinea de tăiere a contractului (întâi interioarele, apoi exterioarele, la urmă despărțirile foii marcate de
 * om, ADR 0037 §8), într-un singur program în IR.
 * Parametrii și scula vin din operații, nu din dialog. Fiecare tăietură se socotește cu diametrul sculei ei; între două
 * tăieturi cu scule diferite, programul are o schimbare (`schimba-scula`, ADR 0084), cu turația regimului. Din v27 (ADR 0300
 * §5), o freză cu valorile ei (`scula.regim`) taie cu turația, avansul și plonjarea ei (`regimFrezei`); fără ele, cu regimul
 * lucrării, octet cu octet ca până atunci.
 */
export type Regim = {
  readonly turatie: number;
  readonly avans: number;
  readonly avansPlonjare: number;
  readonly zSigur: number;
  /**
   * Banca de burghie a mașinii (ADR 0309 §2, o setare a aplicației, ca Z-ul sigur): pornită, găurile în centru cât un burghiu
   * al ei se fac cu ea, întâi (§3–§5). Lipsă sau oprită: programul de dinainte, octet cu octet.
   */
  readonly banca?: BancaBurghie;
};

export const REGIM_IMPLICIT: Regim = { turatie: TURATIE_IMPLICITA, avans: AVANS_IMPLICIT, avansPlonjare: PLONJARE_IMPLICITA, zSigur: Z_SIGUR_IMPLICIT };

/**
 * `avertismente`: ce n-a putut face lucrarea fără să fie o greșeală, spus omului la export (ADR 0030 §3: intrarea omisă pe
 * o buclă unde nu încape). Programul rămâne corect fără ele.
 */
export type RezultatJob =
  | {
    readonly ok: true; readonly program: Program; readonly avertismente: readonly string[];
    /**
     * Centrele urechilor puse de lucrare („unde ține”, ADR 0211, b, și regulile pe laturi, c), pe drumul frezei, în lume:
     * semnele de lângă traseu.
     */
    readonly urechiLemn?: readonly Punct[];
    /**
     * Buclele decupărilor 3D care cer urechi, dar n-au primit niciuna (ADR 0352 §3, felia 20.2↑a-4): exportul le cere
     * confirmarea omului. Lipsă: niciuna.
     */
    readonly faraUrechi?: readonly DecupareFaraUrechi[];
  }
  | { readonly ok: false; readonly motiv: string };

/** O buclă a unei decupări 3D fără nicio ureche: tăietura (id-ul în lume) și bucla (din câte are). */
export type DecupareFaraUrechi = { readonly id: string; readonly j: number; readonly bucle: number };

/**
 * Cât trebuie să aibă, cel puțin, puntea unei urechi a decupării 3D la grosimea plină, de-a lungul drumului (mm): W − D
 * (ADR 0028). Sub ea, puntea ar exista doar din aliasul grilei (recenzia lui 20.2↑a-3), deci urechile mai scurte de D + 0,5
 * se refuză pe decupare (ADR 0352 §3, felia 20.2↑a-4). Aceeași margine în fișa exportului (`PUNTE_MIN_DECUPARE_RAND`).
 */
export const PUNTE_MIN_DECUPARE = 0.5;

/** Câte bucle numește avertismentul urechilor „unde ține” prea puține; celelalte se numără. */
const BUCLE_NUMITE = 5;

/** O buclă cu urechi „unde ține” mai puține decât numărul: tăietura, bucla (din câte are tăietura), câte au încăput, câte se cer. */
type BuclaPutine = { readonly id: string; readonly j: number; readonly bucle: number; readonly k: number; readonly n: number };

/**
 * Avertismentul urechilor „unde ține” (ADR 0211, b: „dacă nu găsește destule, le pune pe cele găsite”): nimic nu se micșorează
 * pe tăcute (ADR 0028). O piesă fără nicio ureche apare aici și, desprinsă, în proba urechilor.
 */
function avertismentLemn(putine: readonly BuclaPutine[]): string {
  const numite = putine.slice(0, BUCLE_NUMITE).map((x) => `${x.id}${x.bucle > 1 ? ` (bucla ${x.j + 1})` : ''}: ${x.k} din ${x.n}`);
  const rest = putine.length - numite.length;
  const cate = putine.length === 1 ? 'o buclă are' : `${putine.length} bucle au`;
  return `urechile „unde ține”: ${cate} mai puține urechi decât cere numărul, fiindcă în jurul lor nu e destul lemn de care să țină: ${numite.join('; ')}${rest > 0 ? `; și încă ${rest}` : ''}`;
}

/**
 * O buclă a unei decupări 3D cu mai puține urechi: dacă vreun loc cu lemn legat a căzut la judecata punții și dacă are câte
 * încap pe ea, cu golul dintre urechi (atunci motivul e locul, nu lemnul).
 */
type BuclaPutinaDecupare = BuclaPutine & { readonly punte: boolean; readonly loc: boolean };

/**
 * Avertismentul urechilor decupării 3D (ADR 0352 §3, felia 20.2↑a-4), cu motivul adevărat: pe buclă nu încap mai multe (golul
 * dintre urechi), ori lipsește lemnul gros legat de placă, ori, unde el este, puntea s-ar tăia sau s-ar uni cu a altei urechi.
 * Buclele pline (câte încap) au „(nu încap mai multe)” după număr.
 */
function avertismentDecupare(putine: readonly BuclaPutinaDecupare[]): string {
  const numite = putine.slice(0, BUCLE_NUMITE).map((x) => `${x.id}${x.bucle > 1 ? ` (bucla ${x.j + 1})` : ''}: ${x.k} din ${x.n}${x.loc ? ' (nu încap mai multe)' : ''}`);
  const rest = putine.length - numite.length;
  const cate = putine.length === 1 ? 'o buclă are' : `${putine.length} bucle au`;
  const lemn = putine.filter((x) => !x.loc);
  const motive: string[] = [];
  if (putine.some((x) => x.loc)) motive.push('pe bucla lor nu încap mai multe (între două urechi rămâne cel puțin lățimea lor împărțită la 0,9)');
  if (lemn.length > 0) {
    motive.push(lemn.some((x) => x.punte)
      ? 'în jurul lor nu e destul lemn gros cât freza, legat de placă, iar unde este, puntea urechii s-ar tăia sau s-ar uni cu a altei urechi'
      : 'în jurul lor nu e destul lemn gros cât freza, legat de placă');
  }
  return `urechile decupării 3D: ${cate} mai puține urechi decât cere numărul, fiindcă ${motive.join(' sau ')}: ${numite.join('; ')}${rest > 0 ? `; și încă ${rest}` : ''}`;
}

/**
 * Avertismentul urechilor pe laturile lungi sau scurte (ADR 0211, c): pe laturile regulii încap mai puține decât cere numărul.
 * Ca la „unde ține”, cu primele bucle numite: nimic nu se micșorează pe tăcute (ADR 0028).
 */
function avertismentLaturi(regula: 'lungi' | 'scurte', putine: readonly BuclaPutine[]): string {
  const numite = putine.slice(0, BUCLE_NUMITE).map((x) => `${x.id}${x.bucle > 1 ? ` (bucla ${x.j + 1})` : ''}: ${x.k} din ${x.n}`);
  const rest = putine.length - numite.length;
  const cate = putine.length === 1 ? 'o buclă are' : `${putine.length} bucle au`;
  return `urechile pe laturile ${regula}: ${cate} mai puține urechi decât cere numărul, fiindcă pe laturile ei nu încap mai multe: ${numite.join('; ')}${rest > 0 ? `; și încă ${rest}` : ''}`;
}

/**
 * Ce nu merge pe o decupare 3D (ADR 0352 §3), cu motivul, sau null: doar profilul pe dinafară (ușa v48 o cere oricum); fără
 * despărțirea foii, degajări (conturul nu e desenat de om: colțurile siluetei sunt trepte), decalare, capetele canelurii,
 * încrucișări și direcție (ale altor profile), urechi alese pe desen. Urechile, rampa și intrările rămân ale ei, ca la orice
 * profil pe dinafară.
 */
function refuzDecupare(t: Taietura): string | null {
  const ce = t.forma.tip === 'model' ? 'un model 3D' : 'un relief';
  if (t.tip !== 'profil' || t.latura !== 'exterior') return `${t.idLume}: pe ${ce} se taie doar decuparea 3D, un profil pe dinafară`;
  if (t.despartire) return `${t.idLume}: decuparea 3D nu e o despărțire a foii`;
  if (t.colturi) return `${t.idLume}: decuparea 3D se taie fără degajări: colțurile siluetei sunt treptele grilei, nu colțuri desenate`;
  // Urechile decupării se pun mereu unde țin (felia 20.2↑a-3): alese (ADR 0211) și pe laturi cer un contur desenat, cu laturi
  // drepte; pe siluetă, din treptele grilei, n-ar spune unde e lemnul legat de placă.
  if (t.urechi?.mod === 'alese') {
    return `${t.idLume}: pe decuparea 3D, urechile nu se aleg pe desen (silueta nu e un contur desenat): se pun singure unde țin, pe lemnul legat de placă`;
  }
  if (t.urechi?.mod === 'lungi' || t.urechi?.mod === 'scurte' || t.urechi?.mod === 'mijloc') {
    return `${t.idLume}: pe decuparea 3D, urechile nu se pun pe laturi (silueta e din treptele grilei, n-are laturi desenate): se pun singure unde țin, pe lemnul legat de placă`;
  }
  if (t.decalare !== undefined || t.canelura !== undefined || t.incrucisari !== undefined) {
    return `${t.idLume}: decalarea, capetele canelurii și încrucișările nu sunt ale decupării 3D`;
  }
  return null;
}

/**
 * `supracursa`: cât are voie o operație sub fața de jos a foii (mm, 0 … `SUPRACURSA_MAXIMA`), din fereastra exportului
 * (ADR 0176); traseul și vederea 3D calculează fără ea (0). `prinFoaie` (bifa de lângă ea, ADR 0177): și tăieturile scrise cât
 * foaia trec cu supracursa, ca scrise grosime plus supracursă. `lemn` (ADR 0211, b): pentru urechile „unde ține”, `'fara'` în
 * prima trecere (tăiate fără urechi), apoi fundul foii de la capătul ei (`jobs/calculCam.ts`, `programFoii`); lipsă, ele se
 * refuză, ca nicio tăietură să nu treacă pe tăcute fără urechi.
 */
export function programDinDocument(
  doc: Document, regim: Regim = REGIM_IMPLICIT, supracursa = 0, prinFoaie = false, lemn?: FundLemn | 'fara', reliefuri?: ResurseRelief,
  cote?: CoteRelief,
  /**
   * Refolosirea profilului între copiile rigide (ADR 0183 §2): oprită implicit. La 1e−9 mm de recalcul, dar o coordonată pe
   * jumătatea ultimei zecimale a postului se rotunjește uneori în partea cealaltă, deci programele cu copii n-ar mai fi octet
   * cu octet (amprentele 417570d, aurul plăcii 11). Pornirea ei e decizia owner-ului; proba o compară cu recalculul și, cu un
   * contor în locul lui `true`, numără profilele refolosite.
   */
  refolosire: boolean | ContorRefolosire = false,
): RezultatJob {
  const foaie = doc.foi[0];
  if (!foaie) return { ok: false, motiv: 'documentul n-are foaie' };
  if (!(supracursa >= 0 && supracursa <= SUPRACURSA_MAXIMA)) {
    return { ok: false, motiv: `supracursa trebuie să fie între 0 și ${SUPRACURSA_MAXIMA} mm (${supracursa})` };
  }
  const grosime = foaie.stoc.grosime;
  // Finisarea reliefului și freza bilă (ADR 0312, documentul v29): judecate înaintea tăieturilor, care sunt doar ale contururilor.
  const v29 = refuzFinisareSiBila(doc);
  if (v29) return { ok: false, motiv: v29 };
  // Degroșarea și finisarea aceluiași relief (ADR 0313 §5): același plan zero; degroșarea nu scoate peretele finisării.
  const nepotrivire = nepotrivireDegrosare(doc, 0);
  if (nepotrivire) return { ok: false, motiv: nepotrivire };
  // Găurile (ADR 0175): locașul prin foaie, cu adâncimea ei plus supracursa, nu cea scrisă în operație.
  doc = cuGauriPrinFoaie(doc, supracursa);
  // Cu bifa (ADR 0177): tăieturile scrise cât foaia, ca scrise grosime plus supracursă.
  if (prinFoaie) doc = cuTaieturiPrinFoaie(doc, supracursa);
  // Ordinea contractului, grupată pe sculă în fiecare clasă (ADR 0084), sau ordinea de mână a omului (ADR 0133).
  const taieturi = ordineTaieturi(doc, 0);
  // Operațiile reliefului (degroșarea, ADR 0313; finisarea, ADR 0312) și locul lor în ordinea foii (`ordinePasi`, §7):
  // automat întâi, cât placa e întreagă, degroșarea înaintea finisării; cu ranguri, unde le-a pus omul. `finisariLa[k]` se fac
  // înaintea tăieturii k (la capăt, k = numărul tăieturilor).
  const finisari = [...degrosariFoaie(doc, 0), ...finisariFoaie(doc, 0)];
  const pasi = ordinePasi(doc, 0);
  const finisariLa = new Map<number, FinisareFoaie[]>();
  let inainte = 0;
  for (const p of pasi) {
    if (p.fel === 'taietura') inainte++;
    else finisariLa.set(inainte, [...(finisariLa.get(inainte) ?? []), p.f]);
  }
  const pas0 = pasi[0];
  const primaScula = pas0 === undefined ? undefined : pas0.fel === 'taietura' ? pas0.t.scula : pas0.f.operatie.scula;
  if (!primaScula) return { ok: false, motiv: 'nicio formă n-are o operație de tăiere' };
  const operatieDe = (t: Taietura) => doc.piese.find((p) => p.id === t.piesa)?.operatii.find((o) => o.id === t.operatie);
  // Fundul plat (ADR 0091): doar pe un V-carve (și pe o teșire, ADR 0306 §3), cu o freză dreaptă (plată).
  for (const t of taieturi) {
    const fp = operatieDe(t)?.fundPlat;
    if (!fp) continue;
    if (t.tip !== 'vcarve' && t.tip !== 'tesire') return { ok: false, motiv: `${t.idLume}: fundul plat cu freza dreaptă e doar al unui V-carve sau al unei teșiri` };
    if (t.tip === 'tesire' && fp.rest) return { ok: false, motiv: `${t.idLume}: fundul plat al teșirii se face cu o singură freză dreaptă, fără freze de rest` };
    if (fp.scula.forma) return { ok: false, motiv: `${t.idLume}: freza fundului plat (T${fp.scula.numar}) trebuie să fie dreaptă, nu ${felFrezei(fp.scula.forma)}` };
  }
  // Incrustația (ADR 0170 §4): locașul de aici și dopul (`incrustatie.ts`) cer aceleași lucruri, judecate înaintea traseului.
  for (const t of taieturi) {
    const op = operatieDe(t);
    const r = op ? refuzIncrustatie(op, t.idLume, grosime) : null;
    if (r) return { ok: false, motiv: r };
  }
  // Frezele de rest (ADR 0093): doar pe un buzunar (și pe fundul plat al unui V-carve, ADR 0091); fiecare plată, mai mică
  // decât freza dinainte, cu pasul lateral cel mult raza ei.
  for (const t of taieturi) {
    const op = operatieDe(t);
    if (op?.rest && t.tip !== 'buzunar') return { ok: false, motiv: `${t.idLume}: frezele de rest sunt doar ale unui buzunar (pe un V-carve, ale fundului plat)` };
    // Strategia (ADR 0094): doar a unui buzunar.
    if (op?.strategie && t.tip !== 'buzunar') return { ok: false, motiv: `${t.idLume}: strategia paralelă e doar a unui buzunar` };
    const liste: ReadonlyArray<readonly [Taietura['scula'], readonly FrezaRest[]]> = [
      ...(op?.rest ? [[t.scula, op.rest] as const] : []), ...(op?.fundPlat?.rest ? [[op.fundPlat.scula, op.fundPlat.rest] as const] : []),
    ];
    for (const [prima, lista] of liste) {
      let dinainte = prima.diametru;
      for (const r of lista) {
        if (r.scula.forma) return { ok: false, motiv: `${t.idLume}: freza de rest T${r.scula.numar} trebuie să fie plată, nu ${felFrezei(r.scula.forma)}` };
        if (!(r.scula.diametru < dinainte)) {
          return { ok: false, motiv: `${t.idLume}: freza de rest T${r.scula.numar} (Ø${r.scula.diametru}) trebuie să fie mai mică decât cea dinainte (Ø${dinainte})` };
        }
        if (!(r.pasLateral <= r.scula.diametru / 2)) {
          return { ok: false, motiv: `${t.idLume}: pasul lateral al frezei de rest T${r.scula.numar}, de ${r.pasLateral} mm, trebuie să fie cel mult raza ei (${r.scula.diametru / 2} mm): altfel rămâne material între inele` };
        }
        dinainte = r.scula.diametru;
      }
    }
  }
  // Freza în V (ADR 0092 §3): pe linie (centrul pe vector) sau într-un V-carve. Pe o parte, într-un buzunar sau la găurire,
  // lucrarea ar decala-o cu Ø/2, ca pe una plată, iar peretele n-ar ieși unde e desenat. Vârful plat e sub diametru.
  // Direcția (§4) e doar a tăieturii pe linie.
  for (const t of taieturi) {
    const f = t.scula.forma, peLinie = t.tip === 'profil' && t.latura === 'pe-linie';
    const motivForma = motivFormaPeOperatie(t.tip, t.latura, f);
    if (f?.tip === 'v') {
      if (f.varf !== undefined && !(f.varf < t.scula.diametru)) {
        return { ok: false, motiv: `${t.idLume}: vârful frezei în V (T${t.scula.numar}), de ${f.varf} mm, trebuie să fie sub diametrul ei (Ø${t.scula.diametru})` };
      }
      if (motivForma === 'v-pe-linie' && t.tip === 'gaurire') {
        return { ok: false, motiv: `${t.idLume}: la o găurire, freza în V (T${t.scula.numar}) merge doar ca burghiu, cu vârful de cel puțin ${UNGHI_BURGHIU_MINIM}° (are ${f.unghi}°)` };
      }
      if (motivForma === 'v-pe-linie') {
        const unde = t.tip === 'buzunar' ? 'într-un buzunar' : t.tip === 'gaurire' ? 'la o găurire' : 'pe o parte';
        return { ok: false, motiv: `${t.idLume}: freza în V (T${t.scula.numar}) taie pe linie sau într-un V-carve; ${unde}, peretele n-ar ieși unde e desenat` };
      }
    }
    if (operatieDe(t)?.directie !== undefined && !peLinie) {
      return { ok: false, motiv: `${t.idLume}: direcția (invers, cel mai scurt drum) e doar a tăieturii pe linie` };
    }
  }
  // Aceeași sculă = același număr, același diametru și aceeași formă (ADR 0025, precizarea 1; ADR 0090). Un număr cu două
  // diametre sau două forme ar fi două freze sub același T, iar omul de la mașină ar monta una singură (ADR 0084). Și freza
  // fundului plat (ADR 0091).
  const forma = (s: Taietura['scula']): string => (s.forma?.tip === 'v'
    ? `în V de ${s.forma.unghi}°${s.forma.varf ? ` cu vârful de ${s.forma.varf} mm` : ''}`
    : s.forma?.tip === 'toroidala' ? `toroidală cu raza colțului ${s.forma.raza} mm` : felFrezei(s.forma));
  // Profilul desenat (ADR 0304): două siluete sunt două freze; în motiv, „cu altă siluetă”. Aceeași siluetă e cea ținută la
  // `PAS_PUNCT` (0,0001 mm, felia 16.A↑f-6), ca în „Frezele mele”: copia unui profil și freza „Desenată” pusă înapoi din ea
  // diferă doar prin rotunjire, deci sunt aceeași freză; programul duce silueta primei operații a T-ului.
  const cheieForma = (s: Taietura['scula']): string => (s.forma?.tip === 'profil'
    ? `profil ${(siluetaDinLinii(s.forma.puncte, s.diametru / 2) ?? s.forma.puncte).map(([r, h]) => `${r} ${h}`).join(';')}`
    : forma(s));
  const freze = new Map<number, Taietura['scula']>();
  // Frezele finisărilor (ADR 0312) intră și ele: același T, aceeași freză, ca la tăieturi.
  const deJudecat: ReadonlyArray<{ readonly idLume: string; readonly scule: readonly Taietura['scula'][] }> = [
    ...finisari.map((f) => ({ idLume: f.reliefuri[0]?.idLume ?? `${f.instanta}/${f.operatie.id}`, scule: [f.operatie.scula] })),
    ...taieturi.map((t) => {
      const op = operatieDe(t);
      const fp = t.tip === 'vcarve' || t.tip === 'tesire' ? op?.fundPlat : undefined;
      // Și frezele de rest (ADR 0093), ale buzunarului și ale fundului plat.
      const rest = [...(t.tip === 'buzunar' ? op?.rest ?? [] : []), ...(fp?.rest ?? [])].map((r) => r.scula);
      return { idLume: t.idLume, scule: [t.scula, ...(fp ? [fp.scula] : []), ...rest] };
    }),
  ];
  for (const t of deJudecat) {
    for (const u of t.scule) {
      const s = freze.get(u.numar);
      if (s === undefined) { freze.set(u.numar, u); continue; }
      if (s.diametru !== u.diametru) {
        return { ok: false, motiv: `${t.idLume}: T${u.numar} are două diametre (${s.diametru} și ${u.diametru} mm): fiecare freză cere numărul ei` };
      }
      if (cheieForma(s) !== cheieForma(u)) {
        const fu = forma(u) === forma(s) ? `${forma(u)} cu altă siluetă` : forma(u);
        return { ok: false, motiv: `${t.idLume}: T${u.numar} are două freze de Ø${s.diametru} (${forma(s)} și ${fu}): fiecare freză cere numărul ei` };
      }
      // Turația e a frezei montate (ADR 0300 §5): același T cu două turații e un conflict, ca două diametre. Avansul și
      // plonjarea pot diferi de la o operație la alta.
      const ts = regimFrezei(s, regim).turatie, tu = regimFrezei(u, regim).turatie;
      if (ts !== tu) {
        return { ok: false, motiv: `${t.idLume}: T${u.numar} are două turații (${ts} și ${tu} rot/min): o freză se montează cu o singură turație; fiecare turație cere numărul ei` };
      }
    }
  }
  const scula: Scula = sculaIR(primaScula);
  // Conturul de tăiat al fiecărui element (ADR 0034 §6): o singură dată, în lume, cu cubicele ca biarce (ADR 0033 §7).
  // Același contur îl folosesc regiunea păstrată, profilul, degajările și avertismentele.
  // Decuparea 3D (ADR 0352, v48): un profil pe dinafară pe un model sau pe un relief; conturul e silueta lui văzută de sus, din
  // grila lui (resursele aduse de firul principal), refăcută la fiecare calcul. Restul ce ține de contur (despărțirea foii,
  // degajările, decalarea, capetele canelurii, încrucișările) nu e al ei.
  const contururi = new Map<string, Contur>();
  for (const t of taieturi) {
    if (contururi.has(t.idLume)) continue;
    if (faraContur(t.forma)) {
      const refuz = refuzDecupare(t);
      if (refuz) return { ok: false, motiv: refuz };
      const r = conturDecupare({ nod: t.nod, idLume: t.idLume, forma: t.forma as FormaRelief | FormaModel, matrice: t.matrice }, reliefuri);
      if (!r.ok) return { ok: false, motiv: r.motiv };
      contururi.set(t.idLume, r.contur);
      continue;
    }
    const r = conturDeTaiat(t);
    if (!r.ok) return { ok: false, motiv: `${t.idLume}: ${r.motiv}` };
    contururi.set(t.idLume, r.contur);
  }
  const conturDe = (t: Taietura): Contur => contururi.get(t.idLume) as Contur;
  const buzunare = buzunareSiInsule(taieturi, conturDe, (u) => operatieDe(u)?.incrustatie?.fel === 'drept');
  if (typeof buzunare === 'string') return { ok: false, motiv: buzunare };
  // V-carve-ul (ADR 0090), ca buzunarul: înăuntrul contururilor închise, fără nimic din profil; înaintea căilor deschise,
  // ca motivul să fie al lui, nu al profilului.
  for (const t of taieturi) {
    if (t.tip !== 'vcarve') continue;
    if (t.latura !== 'interior' || t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) {
      return { ok: false, motiv: `${t.idLume}: un V-carve sapă înăuntrul contururilor, fără urechi, rampă, intrări, degajări sau despărțire` };
    }
    if (esteCaleDeschisa(t.forma)) return { ok: false, motiv: `${t.idLume}: V-carve-ul cere contururi închise, iar calea e deschisă` };
  }
  // Teșirea (ADR 0306 §3), ca V-carve-ul: înăuntrul contururilor închise, fără nimic din profil.
  for (const t of taieturi) {
    if (t.tip !== 'tesire') continue;
    if (t.latura !== 'interior' || t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) {
      return { ok: false, motiv: `${t.idLume}: o teșire sapă înăuntrul contururilor, fără urechi, rampă, intrări, degajări sau despărțire` };
    }
    if (esteCaleDeschisa(t.forma)) return { ok: false, motiv: `${t.idLume}: teșirea cere contururi închise, iar calea e deschisă` };
  }
  // Textura (ADR 0307), ca teșirea: înăuntrul contururilor închise, fără nimic din profil.
  for (const t of taieturi) {
    if (t.tip !== 'textura') continue;
    if (t.latura !== 'interior' || t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) {
      return { ok: false, motiv: `${t.idLume}: o textură sapă înăuntrul contururilor, fără urechi, rampă, intrări, degajări sau despărțire` };
    }
    if (esteCaleDeschisa(t.forma)) return { ok: false, motiv: `${t.idLume}: textura cere contururi închise, iar calea e deschisă` };
  }
  // Căile deschise (ADR 0037 §9): laturile care nu se potrivesc cu `inchis`, ce vine mai târziu pe ele și calea degenerată,
  // refuzate cu motiv înaintea regiunii (o cale deschisă n-are arie, deci nu poate fi inel) și a oricărui traseu.
  const refuz = refuzDeschise(taieturi, contururi);
  if (refuz) return { ok: false, motiv: refuz };
  // Regiunea păstrată (ADR 0026): inelele și includerea lor, înaintea oricărui traseu.
  const regiune = regiunePastrata(taieturi, contururi);
  if (!regiune.ok) return { ok: false, motiv: regiune.motiv };
  const miscari: Miscare[] = [];
  const avertismente: string[] = [];
  // Banca de burghie (ADR 0309 §3–§5): găurile în centru cu un burghiu de diametrul lor (și cu capul deasupra feței la fund)
  // se fac cu banca, întâi, cât piesele sunt prinse de foaie; restul, cu freza rândului, ca până acum.
  const laBanca = new Set<number>();
  let bancaIR: BancaIR | undefined;
  const banca = regim.banca;
  if (banca?.pornita) {
    if (problemeBanca(banca).length > 0) return { ok: false, motiv: 'banca de burghie are o greșeală (Setări › Banca de burghie)' };
    const gauri: GauraBanca[] = [];
    for (const [it, t] of taieturi.entries()) {
      if (t.tip !== 'gaurire' || t.latura !== 'interior' || t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) continue;
      const cerc = cercInLume(t);
      if (typeof cerc === 'string') continue;
      if (felGaurire(cerc.diametru, t.scula.diametru, t.scula.forma?.tip === 'v') !== 'ciocanire') continue;
      gauri.push({
        id: String(it), x: cerc.centru.x, y: cerc.centru.y, diametru: cerc.diametru, adancime: t.adancime, pas: t.pas,
        retragere: operatieDe(t)?.retragereCompleta ?? 1,
      });
    }
    const plan = planBanca(gauri, banca.burghie);
    if (plan.coborari.length > 0) {
      const tr = traseuBanca(plan.coborari, { zSigur: regim.zSigur, avansPlonjare: regim.avansPlonjare, pauza: banca.pauza });
      if (typeof tr === 'string') return { ok: false, motiv: `banca de burghie: ${tr}` };
      for (const m of tr) miscari.push(m);
      for (const c of plan.coborari) for (const x of c.perechi) laBanca.add(Number(x.gaura));
      bancaIR = {
        burghie: banca.burghie.map((u) => ({
          numar: u.numar, dx: u.dx, dy: u.dy, dz: u.dz, diametru: u.diametru, unghi: u.unghi, coboara: u.coboara, ridica: u.ridica,
        })),
        pornire: banca.pornire, oprire: banca.oprire,
      };
    }
  }
  // Finisarea pusă de mână înaintea degroșării aceluiași relief (ADR 0313 §4): programul rămâne bun, dar degroșarea taie aproape
  // doar aer.
  for (const { finisare: fi, degrosare: de } of finisariInainteaDegrosarii(pasi)) {
    avertismente.push(`${fi.piesa}/${fi.operatie.id}: finisarea vine înaintea degroșării ${de.piesa}/${de.operatie.id} a aceluiași relief (ordinea de mână): finisarea scoate cu freza ei tot lemnul, iar degroșarea taie aproape doar aer`);
  }
  // Urechile „unde ține” (ADR 0211, b): buclele cu mai puține decât numărul și centrele lor, în lume.
  const putine: BuclaPutine[] = [];
  // Pe decuparea 3D (felia 20.2↑a-4): avertismentul cu motivul ei și buclele rămase fără nicio ureche (de confirmat la export).
  const putineDecupare: BuclaPutinaDecupare[] = [];
  const faraUrechi: DecupareFaraUrechi[] = [];
  const puncteLemn: Punct[] = [];
  // Regulile pe laturi (ADR 0211, c): buclele cu mai puține urechi decât numărul, pe fiecare regulă.
  const putineLaturi: Record<'lungi' | 'scurte', BuclaPutine[]> = { lungi: [], scurte: [] };
  // Profilele tuturor tăieturilor, o dată. Un profil care nu iese se raportează mai jos, la tăietura lui. Pe o parte
  // (ADR 0037 §3), partea pe foaie se inversează sub o matrice care oglindește.
  // Între copiile rigide ale unei piese (fără oglindire), profilul se calculează o dată și se transformă (ADR 0183 §2): doar
  // decalarea conturului, care nu citește vecinii; restul de mai jos rulează pe fiecare copie.
  const profilTinut = refolosire === false ? null : memorieProfile(refolosire === true ? undefined : refolosire);
  const profile = taieturi.map((u) => {
    const p: ParametriProfil = {
      latura: u.latura, sens: u.sens, diametruScula: 2 * razaTraseu(u), adancime: u.adancime, pas: u.pas,
      oglindit: oglindeste(u.matrice),
    };
    const calcul = (): RezultatProfil => profil(conturDe(u), p);
    return profilTinut ? profilTinut(`${u.piesa}\u0000${u.nod}\u0000${u.operatie}\u0000${JSON.stringify(p)}`, u.matrice, conturDe(u), calcul) : calcul();
  });
  // Încrucișările împletite (ADR 0306 §2): un plan pe fiecare operație a fiecărei instanțe, pe căile tăiate, în ordinea
  // operației (cu freza în V sau profilată, cu arcele în coarde, ca drumul de mai jos), înaintea oricărui traseu. Fiecare
  // tăietură își ia intervalele oprite; una fără ele se taie ca până acum.
  const opriri = new Map<number, readonly IntervalOprit[]>();
  {
    const grupuri = new Map<string, number[]>();
    taieturi.forEach((u, iu) => {
      if (u.incrucisari === undefined || u.tip !== 'profil' || u.latura !== 'pe-linie') return;
      const k = `${u.instanta}\u0000${u.piesa}\u0000${u.operatie}`;
      grupuri.set(k, [...(grupuri.get(k) ?? []), iu]);
    });
    for (const idx of grupuri.values()) {
      const t0 = taieturi[idx[0] as number] as Taietura, inc = t0.incrucisari as NonNullable<Taietura['incrucisari']>;
      const f = t0.scula.forma?.tip, coarde = f === 'v' || f === 'profil';
      const cai: Contur[] = [];
      for (const iu of idx) {
        const pr = profile[iu], c = pr?.ok && pr.treceri[0]?.contururi.length === 1 ? pr.treceri[0].contururi[0] : undefined;
        if (c) cai.push(coarde ? cuCoarde(c) : c);
      }
      // Un profil care n-a ieșit se raportează la tăietura lui, mai jos.
      if (cai.length !== idx.length) continue;
      const w = latimeLaFata(t0.scula, t0.adancime);
      const plan = planIncrucisari(cai, inc, w, w / 2);
      if (!plan.ok) return { ok: false, motiv: `${t0.idLume}: ${plan.motiv}` };
      for (const a of plan.avertismente) avertismente.push(`${t0.idLume}: ${a}`);
      idx.forEach((iu, j) => { const l = plan.intervale[j] ?? []; if (l.length > 0) opriri.set(iu, l); });
    }
  }
  // Pereții (ADR 0037 §10): calea fiecărei tăieturi pe o parte; muchia ei se promite, deci niciun disc nu vine mai aproape
  // de R − ε de ea, nici al profilelor, nici al altor tăieturi pe o parte.
  const pereti: Perete[] = [];
  for (const u of taieturi) {
    if ((u.latura === 'stanga' || u.latura === 'dreapta') && !pereti.some((p) => p.idLume === u.idLume)) pereti.push(perete(u.idLume, conturDe(u)));
  }
  // Buclele fiecărei tăieturi: ca o degajare să nu se apropie de ele (ADR 0032 §5 a); cele cu urechi, ca o intrare să nu le
  // taie legătura (ADR 0030 §3, condiția c).
  const bucleToate: readonly (readonly Contur[])[] = profile.map((p) => (p.ok ? (p.treceri[0]?.contururi ?? []) : []));
  const bucleCuUrechi: readonly (readonly Contur[])[] = taieturi.map((u, i) => (u.urechi ? (bucleToate[i] ?? []) : []));
  const cutiiBucle: readonly (readonly Cutie[])[] = bucleToate.map((bs) => bs.map(cutieContur));
  /** Diametrul frezei tăieturii i; indicii vin din `taieturi`, deci o tăietură lipsă e o greșeală a codului, nu D = 0. */
  const diametruDe = (i: number): number => {
    const u = taieturi[i];
    if (!u) throw new Error(`job: tăietura ${i} nu există (pragul degajărilor și al intrărilor)`);
    return u.scula.diametru;
  };
  /** Pragul dintre două degajări ale aceleiași tăieturi (ADR 0134 §3, condiția e): diametrul frezei ei plus 1 mm. */
  const pragDe = (iu: number): number => diametruDe(iu) + MARJA_SCHELET;
  /**
   * Pragul dintre o fantă a tăieturii iu (o degajare sau semicercul unei intrări) și o buclă (sau degajare candidată) a
   * tăieturii ib: între ele rămâne 1 mm de material, deci (D_iu + D_ib) / 2 + 1 (ADR 0030 §3 c, ADR 0032 §5 a, feliile
   * 10.9↑g-6 și g-7). Ține doar când fanta vecinei e bucla ei ± D_ib / 2, deci doar față de profile (felia 10.9↑g-8: o
   * vecină neprofil se judecă cu `departeDeNeprofil`). Cu freze egale, exact D + 1: (D + D) / 2 e chiar D în virgulă
   * mobilă. Pragul scade când vecina are freza mai subțire (o intrare de pe Ø12 se apropie de o buclă Ø3 până la 8,5, nu 13).
   */
  const pragIntre = (iu: number, ib: number): number => (diametruDe(iu) + diametruDe(ib)) / 2 + MARJA_SCHELET;
  /**
   * Cât ies intrările și ieșirile unui profil peste bucla lui (ADR 0030 §2, feliile 10.9↑g-10…g-13): sferturi de cerc de rază
   * ρ pornite de pe buclă, spre deșeu, deci capătul lor e la ρ√2 de punctul de pornire și la cel mult ρ√2 de buclă (la un
   * colț convex al buclei, aproape atât: √((R_v + ρ)² + ρ²) − R_v); ρ e raza cerută (cea mai mare încercată). Locul lor se
   * alege abia la program, deci o degajare a altei tăieturi ține și de ele: pragul față de bucla jb a unei vecine cu intrări e
   * prag + ρ√2, oricare ar fi frezele (felia g-12). Felia g-13: doar când drumul degajării (Q sau E) stă de partea deșeului
   * buclei. Intrările stau mereu acolo (discul lor iese din regiunea păstrată), deci de partea cealaltă orice segment de la
   * drum la o intrare taie bucla, iar distanța e cel puțin pragul fără ρ. Partea deșeului e cea fără elementul vecinei:
   * par-impar pe buclă, comparat cu un vârf al conturului ei (înăuntru la o gaură, afară la o piesă, înăuntru la buzunarul
   * închis al unei piese în C). Pe o buclă deschisă sau pe o tăietură fără parte (pe linie), ρ√2 rămâne mereu. Proba e
   * măsura programului exportat (`cam.degajari.masura*.test.ts`, `cam.degajari.g13.test.ts`, `cam.degajari.g14.*.test.ts`, `cam.degajari.g15.afara.test.ts`), nu
   * formula. Limita (felia g-14): intrarea vecinei e verificată la R − `EPS_REGIUNE`, deci poate trece peste propria buclă cu
   * cel mult ε = 0,005 mm; de partea păstrată garanția e 1 mm − ε (măsurat: 0,995), sub orice toleranță de prelucrare.
   * `pragCuIntrariMaxim`: pragul cel mai mare (cu ρ√2), pentru filtrul pe cutii.
   */
  const pragCuIntrariMaxim = (iu: number, ib: number): number => {
    const u = taieturi[ib];
    return ib !== iu && u?.tip === 'profil' && u.intrari ? pragIntre(iu, ib) + u.intrari.raza * Math.SQRT2 : pragIntre(iu, ib);
  };
  // De ce parte a buclei jb a tăieturii ib stă elementul ei (`inRegiune` al unui vârf al conturului): o dată pe buclă (felia
  // 10.9↑g-14), nu pe fiecare candidat; null pe o buclă fără parte (deschisă, sau o tăietură pe linie): acolo, ρ√2 mereu.
  const parteaBuclei: Array<Array<boolean | null | undefined>> = taieturi.map(() => []);
  const parteaDe = (ib: number, jb: number): boolean | null => {
    const tinut = parteaBuclei[ib]![jb];
    if (tinut !== undefined) return tinut;
    const u = taieturi[ib]!, bucla = bucleToate[ib]?.[jb];
    const vecin = conturDe(u).varfuri[0]?.p;
    const rez = !bucla?.inchis || !vecin || (u.latura !== 'interior' && u.latura !== 'exterior') ? null : inRegiune(vecin, [bucla]);
    parteaBuclei[ib]![jb] = rez;
    return rez;
  };
  const pragCuIntrari = (iu: number, ib: number, jb: number, q: Punct, e: Punct): number => {
    const p = pragIntre(iu, ib), u = taieturi[ib];
    if (ib === iu || u?.tip !== 'profil' || !u.intrari) return p;
    const bucla = bucleToate[ib]![jb]!;
    const partea = parteaDe(ib, jb);
    if (partea === null) return p + u.intrari.raza * Math.SQRT2;
    const deseu = (x: Punct): boolean => inRegiune(x, [bucla]) !== partea;
    return deseu(q) || deseu(e) ? p + u.intrari.raza * Math.SQRT2 : p;
  };
  /**
   * `departeDeBucla` cu pragul cu intrări (felia 10.9↑g-14): cutiile se judecă întâi cu pragul cel mai mare (cu ρ√2), deci o
   * buclă departe se sare fără `inRegiune`; răspunsul e același ca cu pragul exact (cutia departe de cel mai mare e departe și
   * de cel exact, iar altfel `departeDeBucla` îl primește întreg).
   */
  const departeDeBuclaCuIntrari = (x: Contur, cx: Cutie, iu: number, ib: number, jb: number, q: Punct, e: Punct): boolean => {
    const cb = cutiiBucle[ib]?.[jb];
    if (!cb || !bucleToate[ib]?.[jb] || distantaCutii(cx, cb) >= pragCuIntrariMaxim(iu, ib)) return true;
    return departeDeBucla(x, cx, ib, jb, pragCuIntrari(iu, ib, jb, q, e));
  };
  // Incrustațiile cu pereți drepți (ADR 0171): o regiune pe piesă, instanță și valori, tăiată odată (mai jos, la program).
  const cheieDreapta = (u: Taietura): string => {
    const o = operatieDe(u);
    return `${u.instanta}/${u.piesa}/${o ? valoriBuzunarDrept(o) : u.operatie}`;
  };
  /**
   * Ce taie o tăietură care nu e profil (ADR 0032 §5 a, feliile 10.9↑g-8 și g-9): contururile până la care scoate și cât iese
   * freza peste ele. Bucla ei (`bucleToate`) e doar traseul primei treceri: frezele de rest ale unui buzunar intră în colțuri
   * dincolo de ea, un V-carve sau o teșire taie la față până în colțul desenului, găurirea n-are buclă deloc. Perna ridicată iese
   * cu banda (marginea, ADR 0306 §4), textura „Centrul pe desen” cu raza tăieturii ei la adâncimea plină (ADR 0307 §3), găurirea
   * cu toleranța frezei față de cerc și căderea burghiului băncii (`TOLERANTA_GAURA` / 2 + `EPS_LOC`). Incrustația cu pereți
   * drepți (felia g-9) scoate locașul, nu desenul: închis cu ρ și, cu umărul spre exterior, lărgit cu el (`figuraDreapta`, nivelul
   * de sus); o figură refuzată refuză oricum programul, mai jos, deci până atunci rămâne desenul cu marginea pe hârtie, ρ + umărul.
   */
  type Neprofil = { readonly contururi: readonly Contur[]; readonly cutie: Cutie; readonly peste: number };
  const cutieLista = (cs: readonly Contur[]): Cutie => cs.map(cutieContur).reduce((a, b) => ({
    minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY),
  }));
  // Figura fiecărei incrustații cu pereți drepți, o dată pe grup (`cheieDreapta`): degajările o măsoară, programul o taie
  // (felia 10.9↑g-10: înainte se socotea de două ori).
  const figuriDreapte = new Map<string, ReturnType<typeof figuraDreapta>>();
  const figuraGrupului = (u: Taietura, o: Operatie): ReturnType<typeof figuraDreapta> => {
    const cheie = cheieDreapta(u);
    let f = figuriDreapte.get(cheie);
    if (!f) {
      f = figuraDreapta(taieturi.filter((x) => x.tip === 'buzunar' && cheieDreapta(x) === cheie).map(conturDe), o);
      figuriDreapte.set(cheie, f);
    }
    return f;
  };
  // Doar când are pe cine judeca: o foaie fără degajări pe profile nu-și socotește vecinele (felia 10.9↑g-10).
  const cuDegajari = taieturi.some((u) => u.tip === 'profil' && u.colturi !== null && u.colturi !== undefined);
  const locasuri = new Map<string, Neprofil>();
  const neprofil: ReadonlyArray<Neprofil | null> = !cuDegajari ? [] : taieturi.map((u) => {
    if (u.tip === 'profil') return null;
    const o = operatieDe(u), c = conturDe(u);
    if (u.tip === 'buzunar' && o?.incrustatie?.fel === 'drept') {
      const cheie = cheieDreapta(u);
      let n = locasuri.get(cheie);
      if (!n) {
        const f = figuraGrupului(u, o);
        const v = valoriIncrustatieDreapta(o);
        const cs = f.ok ? contururiRegiuni(f.figura.locas) : [c];
        const peste = f.ok ? 0 : (v?.rho ?? 0) + (o.incrustatie.treapta?.spre === 'exterior' ? o.incrustatie.treapta.latime : 0);
        n = { contururi: cs, cutie: cutieLista(cs), peste };
        locasuri.set(cheie, n);
      }
      return n;
    }
    const peste = u.tip === 'tesire' && o?.perna?.sens === 'ridicat' ? (o.perna.margine ?? 0)
      : u.tip === 'textura' && o?.textura?.margine === 'centru'
        ? razaTaieturii({ diametru: u.scula.diametru, ...(u.scula.forma ? { forma: u.scula.forma } : {}) }, u.adancime)
        : u.tip === 'gaurire' ? TOLERANTA_GAURA / 2 + EPS_LOC : 0;
    return { contururi: [c], cutie: cutieContur(c), peste };
  });
  /**
   * Finisările și degroșările reliefului (sau ale modelului) de pe foaie (feliile 10.9↑g-9, g-10): nu sunt tăieturi pe contur
   * (`lume.ts` le sare), dar taie în grila CAM-ului fiecărui relief al lor: nx · celulă × ny · celulă, prin matricea elementului
   * (la model, grila ⌈mărime / celulă⌉, `grilaModel`, nu mărimea din document). Cu marginea „trece”, centrele liniilor stau în
   * cutia grilei lărgită cu R pe fiecare axă (`reliefFinisare.ts`, `linii`): la un colț, pe diagonală, centrul ajunge la R√2 de
   * el. Deci vecina e grila lărgită cu R, cu colțuri drepte, iar `peste` = R. `zona` doar strânge ce taie.
   */
  const vecineRelief: readonly Neprofil[] = !cuDegajari ? [] : finisari.flatMap((f) => {
    const fin = f.operatie.tip === 'degrosare' ? f.operatie.degrosare : f.operatie.finisare;
    const R = f.operatie.scula.diametru / 2;
    const trece = fin?.margine === 'trece';
    return f.reliefuri.map((r) => {
      const fo = r.forma;
      const g = fo.tip === 'model' ? grilaModel(fo.marime, fo.celula) : { nx: fo.nx, ny: fo.ny };
      const W = g.nx * fo.celula, H = g.ny * fo.celula, m = r.matrice;
      const e = trece ? R / Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 0;
      const c = transformaContur(conturDreptunghi(-e, -e, W + 2 * e, H + 2 * e, 0), m);
      return { contururi: [c], cutie: cutieContur(c), peste: trece ? R : 0 };
    });
  });
  /** O degajare a tăieturii iu (drumul x) stă la cel puțin R_iu + peste + 1 de ce taie vecina neprofil n (feliile 10.9↑g-8, g-9). */
  const departeDe = (x: Contur, cx: Cutie, iu: number, n: Neprofil | null | undefined): boolean => {
    if (!n) return true;
    const prag = diametruDe(iu) / 2 + n.peste + MARJA_SCHELET;
    return distantaCutii(cx, n.cutie) >= prag || n.contururi.every((c) => apropiereContururi(x, c, prag).distanta >= prag);
  };
  const departeDeNeprofil = (x: Contur, cx: Cutie, iu: number, ib: number): boolean => departeDe(x, cx, iu, neprofil[ib]);
  /**
   * Distanța de la x la bucla jb a tăieturii iu e cel puțin `prag`; cutiile sunt o margine de jos, deci o sar pe cele
   * departe. `strict`: cu marja din `departeCutii`, ca o pereche sărită să primească exact răspunsul măsurat (intrările,
   * felia 10.9↑g-2); degajările păstrează filtrul de dinainte, cu aproximarea lui de câțiva ulp (ADR 0030 §3 c).
   */
  const departeDeBucla = (x: Contur, cx: Cutie, iu: number, jb: number, prag: number, strict = false): boolean => {
    const cb = cutiiBucle[iu]?.[jb];
    const b = bucleToate[iu]?.[jb];
    return !cb || !b || (strict ? departeCutii(cx, cb, prag) : distantaCutii(cx, cb) >= prag)
      || apropiereContururi(x, b, prag).distanta >= prag;
  };
  // Degajările candidate (ADR 0032 §5 a, precizarea din 11.10): colțurile fiecărei tăieturi cu degajări, pe conturul curățat
  // ca la offset, cu Q pe o buclă și cu drumul departe de traseele celorlalte bucle. Ele se judecă apoi și între ele: două
  // candidate a două bucle diferite, mai apropiate de (D + D_buclei) / 2 + 1 mm, se omit amândouă (ordinea tăieturilor nu
  // contează). Față de o tăietură care nu e profil, pragul e R + peste + 1, la ce taie ea de fapt (felia 10.9↑g-8).
  // `pereti`: condiția d (ADR 0134 §2), pe pereții elementului care nu se întâlnesc în V.
  type Candidat = {
    readonly d: Degajare; readonly j: number; readonly drum: Contur; readonly cutie: Cutie; readonly departe: boolean; readonly pereti: boolean;
  };
  /** Conturul curățat al fiecărei tăieturi cu degajări: pereții și K ai condițiilor d și e (ADR 0134). */
  const conturCurat: Array<Contur | null> = taieturi.map(() => null);
  const candidati: readonly (readonly Candidat[])[] = taieturi.map((u, iu) => {
    const bs = bucleToate[iu] ?? [];
    if (!u.colturi || (u.latura !== 'exterior' && u.latura !== 'interior') || bs.length === 0) return [];
    const R = u.scula.diametru / 2;
    const curat = curataIntrare(conturDe(u));
    const element = curat.ok ? curat.contur : conturDe(u);
    conturCurat[iu] = element;
    const rez: Candidat[] = [];
    let segmente: ReturnType<typeof segmenteCuCutii> | null = null;
    for (const d of colturiDeDegajat(element, u.latura, u.sens, R, u.colturi.tip)) {
      // Decalarea a mâncat colțul (laturi prea scurte): nu există Q, deci nici degajare (§2).
      const j = bs.findIndex((c) => c.varfuri.some((x) => Math.hypot(x.p.x - d.q.x, x.p.y - d.q.y) <= EPS_COLT));
      if (j < 0) continue;
      const drum: Contur = { inchis: false, varfuri: [{ p: d.q, s: LINIE }, { p: d.e, s: LINIE }] };
      const cutie = cutieContur(drum);
      // Față de un profil, fanta lui e bucla ± D_ib / 2 (pragul `pragIntre`); față de o tăietură neprofil sau un relief, ce taie
      // ea de fapt.
      const departe = bucleToate.every((bb, ib) => (neprofil[ib]
        ? departeDeNeprofil(drum, cutie, iu, ib)
        : bb.every((_, jb) => (ib === iu && jb === j) || departeDeBuclaCuIntrari(drum, cutie, iu, ib, jb, d.q, d.e))))
        && vecineRelief.every((n) => departeDe(drum, cutie, iu, n));
      segmente ??= segmenteCuCutii(element);
      rez.push({ d, j, drum, cutie, departe, pereti: departeDePereti(element, u.latura, R, d, MARJA_SCHELET, segmente) });
    }
    return rez;
  });
  /**
   * Condiția e (ADR 0134 §3): între drumul candidatului x și al fiecărui alt candidat al aceleiași bucle nu rămâne sub 1 mm de
   * material păstrat. Ca la candidații altor bucle, un candidat omis pentru alt motiv tot îl oprește pe cel de lângă el.
   */
  const departeDeColturi = (x: Candidat, iu: number): boolean => {
    const u = taieturi[iu], element = conturCurat[iu];
    if (!u || !element || (u.latura !== 'exterior' && u.latura !== 'interior')) return true;
    const prag = pragDe(iu), latura = u.latura, R = u.scula.diametru / 2;
    return (candidati[iu] ?? []).every((y) => y === x || y.j !== x.j || !y.departe || !materialIntre(x.d, y.d, element, latura, prag, R));
  };
  /** Drumul candidatului (iu, j) stă la cel puțin (D + D_ib) / 2 + 1 mm de drumurile candidate ale celorlalte bucle. */
  const departeDeDegajari = (x: Candidat, iu: number): boolean => {
    return candidati.every((cs, ib) => {
      const prag = pragIntre(iu, ib);
      return cs.every((y) => !y.departe
        || (ib === iu && y.j === x.j) || distantaCutii(x.cutie, y.cutie) >= prag || apropiereContururi(x.drum, y.drum, prag).distanta >= prag);
    });
  };
  /** Cât trece discul frezei (raza R) de fiecare latură a foii, pe un traseu (măsura ieșirii din foaie). */
  const iese = (x: Contur, R: number): Depasire => depasire(largita(cutieContur(x), R), foaie.stoc.latime, foaie.stoc.inaltime, PRAG_REZOLUTIE);
  /**
   * Scula montată; o tăietură cu alta cere întâi schimbarea (ADR 0084). Numărul o spune: un T are o singură freză (mai sus).
   * Prima montată e scula programului (ADR 0091 §3: un V-carve cu fund plat începe cu freza dreaptă).
   */
  let initiala: Scula | null = null, curenta: Scula | null = null;
  /** Freza montată prima, din document: turația ei pornește programul (ADR 0300 §5). */
  let initialaDoc: Taietura['scula'] | null = null;
  const monteaza = (s: Taietura['scula']): void => {
    if (curenta === null) { curenta = initiala = sculaIR(s); initialaDoc = s; return; }
    if (s.numar === curenta.numar) return;
    curenta = sculaIR(s);
    miscari.push({ tip: 'schimba-scula', scula: curenta, turatie: regimFrezei(s, regim).turatie });
  };
  const montata = (t: Taietura): void => { monteaza(t.scula); };
  // V-carve-urile făcute (ADR 0090): contururile unei regiuni se taie odată, la prima lor tăietură. O regiune = contururile
  // V-carve ale unei piese dintr-o instanță cu aceleași valori (freza, adâncimea, pasul, sensul, fundul plat), oricâte
  // operații ar fi (ADR 0112, precizarea): un text cu operațiile importului (exteriorul, golurile), trecute pe V-carve rând cu
  // rând în fereastra exportului, se sapă cu golurile lui, ca dintr-o singură operație.
  const cheieVcarve = (u: Taietura): string => `${u.instanta}/${u.piesa}/${valoriVcarve({ ...u, fundPlat: operatieDe(u)?.fundPlat, incrustatie: operatieDe(u)?.incrustatie })}`;
  const vcarveFacute = new Set<string>();
  // Teșirile făcute (ADR 0306 §3): contururile unei operații dintr-o instanță sunt o singură regiune, citită par-impar.
  const cheieTesire = (u: Taietura): string => `${u.instanta}\u0000${u.piesa}\u0000${u.operatie}`;
  const tesiriFacute = new Set<string>();
  // Texturile făcute (ADR 0307): ca teșirea, contururile unei operații dintr-o instanță sunt o singură regiune.
  const texturiFacute = new Set<string>();
  // Incrustațiile cu pereți drepți făcute (ADR 0171): ca la V-carve, o regiune pe piesă, instanță și valori (`cheieDreapta`).
  const drepteFacute = new Set<string>();
  /**
   * Locurile urechilor unei felii (ADR 0394, întrebarea 7, a; felia 21.C↑e): pe o degroșare sau o finisare a unei felii (un relief
   * sau un model cu `felie`), fiecare ureche aleasă (ADR 0211) a unui profil din aceeași piesă și instanță e un cilindru pe care
   * traseul nu-l taie. Locul ales se duce pe drumul frezei conturului (ca la `centrePeBucle`), iar de acolo urechea e un culoar
   * spre afară (de la contur spre drum), lung cât diagonala foii: lemnul ei ajunge la foaia întreagă, nu stă pe o insulă înconjurată
   * de piele. Culoarul se oprește înainte să intre în altă insulă a feliei sau înapoi în a lui (`lungimeCuloar`, felia 21.C↑h). Raza cuprinde lemnul pe care conturul îl lasă pentru ureche: jumătatea palierului, plus raza frezei, plus o margine;
   * vârful e vârful urechii. Așa urechea rămâne cât o cere conturul, nu doar pielea, iar în piesă rămâne cel mult raza minus raza
   * frezei. Fără felie sau fără urechi alese pe un profil exterior, nimic: traseul de azi.
   */
  const urechiNeocrotite = new Set<number>(), culoareOprite = new Set<number>();
  /**
   * Lemnul urechilor pe alte insule (felia 21.C↑i): pe tăietură și insulă, cel mai mare lemn lăsat de fiecare ureche, pe
   * operațiile care dau suprafața (finisările piesei; fără ele, degroșările), adunat la urmă într-un avertisment.
   */
  const lemnUrechi = new Map<string, { readonly t: string; readonly insula: string; readonly peUreche: Map<number, number> }>();
  /** Întrebările unei operații: pe fiecare ureche și insulă atinsă, cheia, urechea și punctele insulei de măsurat. */
  type IntrebareUrechi = { readonly cheie: string; readonly t: string; readonly insula: string; readonly ureche: number; readonly puncte: PuncteMasura };
  const urechiFeliei = (f: FinisareFoaie): { obstacole: ObstacolRelief[]; intrebari: IntrebareUrechi[] } => {
    const intrebari: IntrebareUrechi[] = [];
    if (!f.reliefuri.some((r) => r.forma.felie !== undefined)) return { obstacole: [], intrebari };
    const out: ObstacolRelief[] = [];
    // Doar urechile la locuri alese se ocrotesc (ADR 0394, întrebarea 7, a): cu „egale” sau „unde ține”, degroșarea și finisarea
    // coboară lemnul din jurul conturului la piele, deci urechile rămân cât ea. Spus o dată pe tăietură (recenzia lotului, 6).
    for (const [i, t] of taieturi.entries()) {
      if (t.instanta !== f.instanta || t.piesa !== f.piesa || t.tip !== 'profil' || (t.latura !== 'exterior' && t.latura !== 'interior') || !t.urechi || puncteAlese(t)) continue;
      if (urechiNeocrotite.has(i)) continue;
      urechiNeocrotite.add(i);
      avertismente.push(`${t.idLume}: pe o felie, degroșarea și finisarea ocolesc doar urechile „alese pe desen”; cu alte locuri, urechile rămân cât pielea de la fund`);
    }
    // Insulele feliei (felia 21.C↑h): contururile profilelor ale piesei din aceeași instanță, exterioarele și golurile, citite
    // par-impar. Culoarul unei urechi nu intră în celelalte insule; ale ei sunt conturul ei exterior și golurile dinăuntrul lui.
    // Câte un contur pe element și geometrie (recenzia lui 21.C↑l-2, constatarea 1): două profile pe același contur, citite
    // par-impar, i-ar întoarce regiunea.
    const contururiPiesei = faraDubluri(taieturi.flatMap((t, i) => (
      t.instanta === f.instanta && t.piesa === f.piesa && t.tip === 'profil' && (t.latura === 'exterior' || t.latura === 'interior') && !esteCaleDeschisa(t.forma)
        ? [{ i, id: t.idLume, c: conturDe(t) }] : [])));
    // Cât ține freza sus în jurul unui culoar (recenzia reparațiilor lotului, 15.12, constatarea 5): raza celei mai mari freze a
    // finisărilor de pe aceeași piesă (felia 21.C↑h-4), sau a degroșărilor, dacă piesa n-are finisare; aceeași bandă pentru
    // toate, ca degroșarea și finisarea să aibă același culoar. Finisarea vine după degroșare și pornește de la fața plăcii, deci
    // taie ce lasă degroșarea ridicată în afara benzii ei. Fără adaosul degroșării: o poziție ridicată a frezei plate e acoperită
    // de vecinele ei neridicate (măsurat, nimic în plus).
    let banda = 0;
    const aleP = finisari.filter((g) => g.instanta === f.instanta && g.piesa === f.piesa), fin = aleP.filter((g) => g.operatie.tip === 'finisare');
    for (const g of fin.length > 0 ? fin : aleP) banda = Math.max(banda, g.operatie.scula.diametru / 2);
    // Lemnul pe alte insule se măsoară pe operațiile care dau suprafața: finisările (care pornesc de la fața plăcii și taie tot
    // ce lasă degroșarea deasupra lor) sau, fără ele, degroșările (felia 21.C↑i).
    const masoara = fin.length === 0 || f.operatie.tip === 'finisare';
    // Celula reliefurilor operației, în lume (cea mai mare): marginea punctelor de măsură față de conturul insulei.
    const celula = Math.max(0, ...f.reliefuri.map((r) => r.forma.celula * Math.sqrt(Math.abs(r.matrice.a * r.matrice.d - r.matrice.b * r.matrice.c))));
    let ureche = 0;
    for (const [i, t] of taieturi.entries()) {
      // Și urechile golurilor (ADR 0394, întrebarea 8, b; felia 21.C↑l): culoarul lor merge prin gol, spre interiorul lui.
      if (t.instanta !== f.instanta || t.piesa !== f.piesa || t.tip !== 'profil' || (t.latura !== 'exterior' && t.latura !== 'interior') || !t.urechi) continue;
      const pts = puncteAlese(t), bucle = bucleToate[i] ?? [];
      if (!pts || bucle.length === 0) continue;
      const raza = t.urechi.latime / 2 + t.scula.diametru / 2 + MARJA_URECHE_FELIE, z = -(grosime - t.urechi.grosime);
      const L = Math.hypot(foaie.stoc.latime, foaie.stoc.inaltime);
      const proprie = conturDe(t), golurile = (x: Contur): boolean => { const p0 = x.varfuri[0]?.p; return p0 !== undefined && inRegiune(p0, [proprie]); };
      // Contururile aceluiași element nu sunt altă insulă, oricâte profile ar avea (recenzia reparațiilor, constatarea 3). La un gol,
      // celelalte insule sunt doar cele din el: insula urechii e tot ce e în afara lui (`lungimeCuloar`, `dinauntru`).
      const golul = t.latura === 'interior';
      const altele = golul
        ? contururiPiesei.filter((x) => taieturi[x.i]!.idLume !== t.idLume && golurile(x.c)).map((x) => x.c)
        : contururiPiesei.filter((x) => taieturi[x.i]!.idLume !== t.idLume && !(taieturi[x.i]!.latura === 'interior' && golurile(x.c))).map((x) => x.c);
      // Discul urechii unui gol trece de peretele golului cu raza lui: pe un perete subțire ajunge dincolo de insula urechii, pe o
      // insulă vecină (recenzia lui 21.C↑l, constatarea 1). Pentru cilindru (21.C↑j) și pentru măsură (21.C↑i), insula urechii e
      // conturul de afară care ține golul, cu golurile lui directe, ca la urechile de afară; celelalte insule sunt tot restul (cele
      // din goluri și cele de dincolo). Culoarul rămâne în gol (`altele`, `dinauntru`).
      const alteleDisc = golul
        ? insuleDinAfaraInelului(contururiPiesei.map((x) => ({ id: taieturi[x.i]!.idLume, latura: taieturi[x.i]!.latura as 'exterior' | 'interior', c: x.c })), t.idLume, proprie)
        : altele;
      // Urechile tăieturii acesteia, în lista obstacolelor: lemnul lor se măsoară față de suprafața fără ele (felia 21.C↑i).
      const primul = out.length, aleT: IntrebareUrechi[] = [];
      for (const q of pts) {
        let c: Punct | undefined, d0 = Infinity;
        for (const b of bucle) {
          const x = proiectiePeBucla(b, q);
          if (x && x.d < d0) { d0 = x.d; c = punctLa(b, x.s)?.p; }
        }
        if (!c) continue;
        const dx = c.x - q.x, dy = c.y - q.y, d = Math.hypot(dx, dy);
        const l = d > 1e-9 ? lungimeCuloar(c, { x: dx / d, y: dy / d }, raza, proprie, altele, L, { banda, dinauntru: golul }) : 0;
        // Culoarul unui gol se oprește mereu (la peretele opus sau la o insulă din gol): nimic de spus.
        if (d > 1e-9 && l < L && !golul && !culoareOprite.has(i)) {
          // Culoarul oprit lângă altă insulă sau într-o fantă a piesei (constatarea 4): lemnul urechii nu ajunge la foaia întreagă.
          culoareOprite.add(i);
          avertismente.push(`${t.idLume}: pe o felie, culoarul unei urechi se oprește înainte de foaia întreagă (lângă altă insulă sau într-o fantă a piesei), deci urechea ține piesa de o fâșie înconjurată de pielea de la fund`);
        }
        const ob: ObstacolRelief = l > 0 ? { x: c.x, y: c.y, x2: c.x + (dx / d) * l, y2: c.y + (dy / d) * l, raza, z } : { x: c.x, y: c.y, raza, z };
        // Cilindrul care intră pe altă insulă e tăiat la golul dintre ele (felia 21.C↑j, varianta b a lui 21.C↑i): pe insulă,
        // degroșarea și finisarea lucrează ca fără urechi, afară de fâșia de lângă partea din gol.
        const taiat = alteleDisc.length > 0 ? urecheTaiata(ob, alteleDisc) : null;
        out.push(taiat ? { ...ob, taiat } : ob);
        // Discul urechii (cu culoarul) poate ajunge pe altă insulă (felia 21.C↑i): freza lucrează sub vârful lui până la raza ei,
        // iar urma ei încă o rază, deci punctele insulei la cel mult raza + 2 · banda de segment se măsoară.
        // Celelalte insule sunt regiunea par-impar a lui `altele` (ca la culoar): un inel e conturul lui de afară și golul lui,
        // chiar dacă sunt două tăieturi. Insula numită e cea a conturului celui mai apropiat de ureche (marginea atinsă). Se
        // judecă doar punctele la cel puțin o celulă a reliefului înăuntrul insulei: pe margine, conturul (din celule) și
        // relieful nu cad exact unul peste altul, iar acolo lemnul e la piciorul peretelui, nu peste model.
        if (masoara && alteleDisc.length > 0) {
          const ax = c.x, ay = c.y, bx = l > 0 ? c.x + (dx / d) * l : c.x, by = l > 0 ? c.y + (dy / d) * l : c.y, ajunge = raza + 2 * banda;
          const x0 = Math.min(ax, bx) - ajunge, x1 = Math.max(ax, bx) + ajunge, y0 = Math.min(ay, by) - ajunge, y1 = Math.max(ay, by) + ajunge;
          // Contururile departe de toată zona (cutiile nu se ating) nu schimbă nimic: fără ele, nimic de măsurat.
          if (alteleDisc.some((k) => { const b = cutieContur(k); return b.maxX >= x0 && b.minX <= x1 && b.maxY >= y0 && b.minY <= y1; })) {
            const xs: number[] = [], ys: number[] = [];
            for (let y = Math.ceil(y0 / PAS_MASURA_URECHI) * PAS_MASURA_URECHI; y <= y1; y += PAS_MASURA_URECHI) {
              for (let x = Math.ceil(x0 / PAS_MASURA_URECHI) * PAS_MASURA_URECHI; x <= x1; x += PAS_MASURA_URECHI) {
                if (distLaSegment(x, y, ax, ay, bx, by) > ajunge || !inRegiune({ x, y }, alteleDisc)) continue;
                if (alteleDisc.some((k) => distantaLaContur({ x, y }, k) < celula)) continue;
                xs.push(x); ys.push(y);
              }
            }
            if (xs.length > 0) {
              let insula = '', dMin = Infinity;
              for (const x of contururiPiesei) {
                if (!alteleDisc.includes(x.c)) continue;
                const dx2 = distantaLaContur(c, x.c);
                if (dx2 < dMin) { dMin = dx2; insula = taieturi[x.i]!.idLume; }
              }
              aleT.push({ cheie: `${i}|${insula}`, t: t.idLume, insula, ureche, puncte: { x: Float64Array.from(xs), y: Float64Array.from(ys), urechi: [] } });
            }
          }
        }
        ureche++;
      }
      const urechiT = Array.from({ length: out.length - primul }, (_, k) => primul + k);
      for (const q of aleT) intrebari.push({ ...q, puncte: { ...q.puncte, urechi: urechiT } });
    }
    return { obstacole: out, intrebari };
  };
  /** Operațiile reliefului de dinaintea tăieturii k (ADR 0312 §7, ADR 0313); refuzul primei care nu iese. */
  const faFinisari = (k: number): string | null => {
    for (const f of finisariLa.get(k) ?? []) {
      const u = urechiFeliei(f);
      const r = programRelief(f, reliefuri, regim, cote?.get(cheieRelief(f)), u.obstacole, u.intrebari.map((q) => q.puncte));
      if (!r.ok) return r.motiv;
      for (const [k, q] of u.intrebari.entries()) {
        const v = r.lemnUrechi?.[k] ?? 0, e = lemnUrechi.get(q.cheie) ?? lemnUrechi.set(q.cheie, { t: q.t, insula: q.insula, peUreche: new Map() }).get(q.cheie)!;
        e.peUreche.set(q.ureche, Math.max(e.peUreche.get(q.ureche) ?? 0, v));
      }
      monteaza(f.operatie.scula);
      const id = f.reliefuri[0]?.idLume ?? `${f.instanta}/${f.operatie.id}`;
      const pasL = Math.round(r.pasLateral * 1e4) / 1e4;
      // Cu podeaua la planul zero (felia 19.1↑l), podeaua e socotită din dale, cu multe zecimale: eticheta o scrie rotunjită la
      // 1e-4, ca pasul lateral, deci cât una scrisă de om. Fără câmp, adâncimea scrisă, neatinsă (felia 19.1↑l-3): programul de
      // până acum, octet cu octet. Doar comentariul; mișcările rămân aceleași.
      const laPlanZero = (f.operatie.tip === 'degrosare' ? f.operatie.degrosare : f.operatie.finisare)?.podea === 'plan-zero';
      const ad = laPlanZero ? Math.round(r.adancime * 1e4) / 1e4 : f.operatie.adancime;
      miscari.push({
        tip: 'eticheta',
        text: f.operatie.tip === 'degrosare'
          ? `${id}: degroșarea reliefului, ${ad} mm, adaosul ${f.operatie.degrosare?.adaos ?? 0} mm, pasul lateral ${pasL} mm`
          : `${id}: finisarea reliefului, ${ad} mm, pasul lateral ${pasL} mm`,
        element: id, operatie: `${f.piesa}/${f.operatie.id}`,
      });
      for (const m of r.miscari) miscari.push(m);
      for (const a of r.avertismente) avertismente.push(`${id}: ${a}`);
    }
    return null;
  };
  for (const [it, t] of taieturi.entries()) {
    // Întâi finisările puse înaintea acestei tăieturi (înaintea oricărui `continue` de mai jos).
    const refuzFinisare = faFinisari(it);
    if (refuzFinisare !== null) return { ok: false, motiv: refuzFinisare };
    const latura = t.latura;
    // Diametrul și raza sculei acestei tăieturi.
    const D = t.scula.diametru, R = D / 2;
    // Mai adânc decât foaia înseamnă în masa de sacrificiu (sau în masa mașinii): cel mult supracursa.
    if (t.adancime > grosime + supracursa + 1e-9) {
      return {
        ok: false,
        motiv: supracursa > 0
          ? `${t.idLume}: adâncimea ${t.adancime} mm trece de grosimea foii (${grosime} mm) plus supracursa (${supracursa} mm)`
          : `${t.idLume}: adâncimea ${t.adancime} mm trece de grosimea foii (${grosime} mm)`,
      };
    }
    // Găurită de bancă, mai sus (ADR 0309 §5).
    if (laBanca.has(it)) continue;
    // V-carve-ul (ADR 0090): contururile operației din instanța ei sunt o singură regiune par-impar (literele, cu golurile
    // lor), săpată cu freza în V pe axa ei medială. Ca buzunarul, nu e inel al regiunii păstrate și stă în regiune prin
    // construcție (raza exactă în fiecare punct).
    if (t.tip === 'vcarve') {
      const cheie = cheieVcarve(t);
      if (vcarveFacute.has(cheie)) continue;
      vcarveFacute.add(cheie);
      const forma = t.scula.forma;
      if (forma?.tip !== 'v') return { ok: false, motiv: `${t.idLume}: V-carve-ul cere o freză în V (T${t.scula.numar} e ${felFrezei(forma)})` };
      const ale = taieturi.filter((u) => u.tip === 'vcarve' && cheieVcarve(u) === cheie);
      const op = operatieDe(t);
      const fp = op?.fundPlat;
      // Incrustația fără freză dreaptă (ADR 0173): fundul locașului îl fac inelele frezei V, cu creasta cel mult g/2.
      const inc = !fp && op ? valoriIncrustatie(op) : null;
      // Fiecare freză cu avansurile ei (ADR 0300 §5): V-ul, freza fundului plat și frezele ei de rest.
      const rv = regimFrezei(t.scula, regim);
      const avansuri = (s: Taietura['scula']): { readonly avans: number; readonly avansPlonjare: number } => {
        const r = regimFrezei(s, regim);
        return { avans: r.avans, avansPlonjare: r.avansPlonjare };
      };
      const v = traseuVcarve({
        contururi: ale.map(conturDe), unghi: forma.unghi, varf: forma.varf ?? 0, diametruScula: D, adancime: t.adancime, pas: t.pas,
        avans: rv.avans, avansPlonjare: rv.avansPlonjare, zSigur: regim.zSigur,
        ...(fp ? {
          fundPlat: {
            diametru: fp.scula.diametru, pasLateral: fp.pasLateral, sens: t.sens, ...avansuri(fp.scula),
            ...(fp.rest ? { rest: fp.rest.map((r) => ({ diametru: r.scula.diametru, pasLateral: r.pasLateral, ...avansuri(r.scula) })) } : {}),
          },
        } : inc ? { fundV: { creasta: inc.creastaLocas } } : {}),
      });
      if (!v.ok) return { ok: false, motiv: `${t.idLume}: ${v.motiv}` };
      const nume = `${t.idLume}${ale.length > 1 ? ` (+${ale.length - 1})` : ''}`;
      // Fundul plat (ADR 0091 §3): întâi freza dreaptă, dacă taie ceva; apoi freza în V.
      if (fp && v.fund.length > 0) {
        monteaza(fp.scula);
        miscari.push({ tip: 'eticheta', text: `${nume}: V-carve, fundul plat cu T${fp.scula.numar} Ø${fp.scula.diametru}`, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
        for (const m of v.fund) miscari.push(m);
      }
      // Frezele de rest ale fundului (ADR 0093), fiecare doar dacă taie ceva.
      for (const [k, r] of (fp?.rest ?? []).entries()) {
        const mr = v.fundRest[k] ?? [];
        if (mr.length === 0) {
          avertismente.push(`${t.idLume}: freza de rest a fundului T${r.scula.numar} (Ø${r.scula.diametru}) n-are ce scoate: frezele dinainte au ajuns peste tot unde ajunge și ea`);
          continue;
        }
        monteaza(r.scula);
        miscari.push({ tip: 'eticheta', text: `${nume}: V-carve, restul fundului cu T${r.scula.numar} Ø${r.scula.diametru}`, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
        for (const m of mr) miscari.push(m);
      }
      montata(t);
      miscari.push({ tip: 'eticheta', text: `${nume}: V-carve, până la ${t.adancime} mm`, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
      for (const m of v.miscari) miscari.push(m);
      for (const a of v.avertismente) avertismente.push(`${t.idLume}: ${a}`);
      continue;
    }
    // Teșirea cu profil (ADR 0306 §3): regiunea operației coboară cu pereții secțiunii; întâi fundul plat cu freza dreaptă,
    // dacă taie ceva, apoi freza teșirii, pe inelele regiunii.
    if (t.tip === 'tesire') {
      const cheie = cheieTesire(t);
      if (tesiriFacute.has(cheie)) continue;
      tesiriFacute.add(cheie);
      const op = operatieDe(t);
      const sec = op?.tesire?.sectiune, pasLateral = op?.pasLateral;
      if (!sec || pasLateral === undefined) return { ok: false, motiv: `${t.idLume}: teșirea n-are secțiunea sau pasul lateral` };
      const ale = taieturi.filter((u) => u.tip === 'tesire' && cheieTesire(u) === cheie);
      const fp = op.fundPlat;
      const rt = regimFrezei(t.scula, regim);
      const rf = fp ? regimFrezei(fp.scula, regim) : null;
      const contururiT = ale.map(conturDe);
      const parametri = {
        contururi: contururiT, sectiune: sec, adancime: t.adancime, pas: t.pas, pasLateral,
        scula: { diametru: D, ...(t.scula.forma ? { forma: t.scula.forma } : {}) }, sens: t.sens,
        avans: rt.avans, avansPlonjare: rt.avansPlonjare, zSigur: regim.zSigur,
        ...(fp && rf ? { fundPlat: { diametru: fp.scula.diametru, pasLateral: fp.pasLateral, sens: t.sens, avans: rf.avans, avansPlonjare: rf.avansPlonjare } } : {}),
      };
      // Perna (ADR 0306 §4, v39): secțiunea teșirii întinsă pe toată forma, ridicată (cu banda de jur împrejur) sau adâncită.
      const pr = op.perna;
      const r = pr
        ? traseuPerna({ ...parametri, perna: { sens: pr.sens, inaltime: pr.inaltime, ...(pr.margine !== undefined ? { margine: pr.margine } : {}) } })
        : traseuTesire(parametri);
      if (!r.ok) return { ok: false, motiv: `${t.idLume}: ${r.motiv}` };
      // Banda pernei ridicate scoate material în afara desenului: discul frezei nu intră în altă piesă (invarianta 2).
      if (r.banda && r.banda.length > 0) {
        const incalcare = verificaBanda(regiune.regiune, t.idLume, punctInauntru(contururiT), r.banda, D / 2, pereti);
        if (incalcare) return { ok: false, motiv: incalcare };
      }
      const nume = `${t.idLume}${ale.length > 1 ? ` (+${ale.length - 1})` : ''}`;
      const fel = pr ? (pr.sens === 'ridicat' ? 'pernă ridicată' : 'pernă adâncită') : 'teșire';
      if (fp && r.fund.length > 0) {
        monteaza(fp.scula);
        miscari.push({ tip: 'eticheta', text: `${nume}: ${pr ? 'pernă' : 'teșire'}, fundul plat cu T${fp.scula.numar} Ø${fp.scula.diametru}`, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
        for (const m of r.fund) miscari.push(m);
      }
      montata(t);
      miscari.push({ tip: 'eticheta', text: `${nume}: ${fel}, până la ${t.adancime} mm`, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
      for (const m of r.miscari) miscari.push(m);
      for (const a of r.avertismente) avertismente.push(`${t.idLume}: ${a}`);
      continue;
    }
    // Textura din freză (ADR 0307): rândurile peste regiunea operației, cu scobiturile din sămânță, o singură trecere de la față.
    if (t.tip === 'textura') {
      const cheie = cheieTesire(t);
      if (texturiFacute.has(cheie)) continue;
      texturiFacute.add(cheie);
      const op = operatieDe(t);
      const tx = op?.textura, pasLateral = op?.pasLateral;
      if (!tx || pasLateral === undefined) return { ok: false, motiv: `${t.idLume}: textura n-are valorile ei sau pasul lateral` };
      const ale = taieturi.filter((u) => u.tip === 'textura' && cheieTesire(u) === cheie);
      const rt = regimFrezei(t.scula, regim);
      const r = traseuTextura({
        contururi: ale.map(conturDe), scula: { diametru: D, ...(t.scula.forma ? { forma: t.scula.forma } : {}) },
        adancime: t.adancime, adancimeMin: tx.adancimeMin, pas: t.pas, pasLateral, unghi: tx.unghi,
        lungimeMin: tx.lungimeMin, lungimeMax: tx.lungimeMax, suprapunere: tx.suprapunere, samanta: tx.samanta,
        forma: tx.forma, margine: tx.margine, avans: rt.avans, avansPlonjare: rt.avansPlonjare, zSigur: regim.zSigur,
      });
      if (!r.ok) return { ok: false, motiv: `${t.idLume}: ${r.motiv}` };
      // „Centrul pe desen” (ADR 0307 §3): textura iese peste margine cu raza tăieturii la d_max; discul ei nu intră în altă piesă.
      if (tx.margine === 'centru') {
        const contururiT = ale.map(conturDe);
        const incalcare = verificaBanda(regiune.regiune, t.idLume, punctInauntru(contururiT), contururiT, razaTaieturii({ diametru: D, ...(t.scula.forma ? { forma: t.scula.forma } : {}) }, t.adancime), pereti, 'textura');
        if (incalcare) return { ok: false, motiv: incalcare };
      }
      montata(t);
      const nume = `${t.idLume}${ale.length > 1 ? ` (+${ale.length - 1})` : ''}`;
      miscari.push({ tip: 'eticheta', text: `${nume}: textură, ${r.statistici.taieturi} scobituri, până la ${t.adancime} mm`, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
      for (const m of r.miscari) miscari.push(m);
      for (const a of r.avertismente) avertismente.push(`${t.idLume}: ${a}`);
      continue;
    }
    // Găurirea (ADR 0087): în centru, în pași, pe un cerc cât freza; în elice, pe perete, pe unul mai mare. Ca buzunarul, nu
    // e inel al regiunii păstrate (scoate material doar din cercul ei) și stă în cerc prin construcție.
    if (t.tip === 'gaurire') {
      if (t.latura !== 'interior' || t.urechi || t.rampa || t.intrari || t.colturi || t.despartire) {
        return { ok: false, motiv: `${t.idLume}: o găurire stă înăuntrul cercului, fără urechi, rampă, intrări, degajări sau despărțire` };
      }
      const cerc = cercInLume(t);
      if (typeof cerc === 'string') return { ok: false, motiv: cerc };
      const op = doc.piese.find((p) => p.id === t.piesa)?.operatii.find((o) => o.id === t.operatie);
      const g = traseuGaurire({
        centru: cerc.centru, diametru: cerc.diametru, diametruScula: D, adancime: t.adancime, pas: t.pas,
        retragereCompleta: op?.retragereCompleta ?? 1, trigonometric: t.sens === 'urcare', ...regimFrezei(t.scula, regim),
        burghiu: t.scula.forma?.tip === 'v',
      });
      if (!g.ok) return { ok: false, motiv: `${t.idLume}: ${g.motiv}` };
      montata(t);
      miscari.push({ tip: 'eticheta', text: `${t.idLume}: cerc, găurire${g.fel === 'elice' ? ' în elice' : t.scula.forma?.tip === 'v' ? ' cu burghiul' : ''}, ${t.adancime} mm`, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
      for (const m of g.miscari) miscari.push(m);
      continue;
    }
    // Buzunarul (ADR 0069): inelele dinăuntru în afară, pe fiecare trecere. Nu e inel al regiunii păstrate: scoate material
    // doar dinăuntrul conturului lui, până la adâncimea lui (§4), iar traseul lui stă înăuntru prin construcție (§5). O
    // insulă (ADR 0073) rămâne în picioare: n-are traseu, o ocolește buzunarul care o cuprinde.
    if (t.tip === 'buzunar') {
      const op = doc.piese.find((p) => p.id === t.piesa)?.operatii.find((o) => o.id === t.operatie);
      /**
       * Buzunarul unei regiuni (exteriorul și insulele ei), cu inelele sau liniile, coborârea și frezele de rest ale operației;
       * motivul unui refuz (fără element), sau null.
       */
      const taieBuzunar = (contur: Contur, ci: readonly Contur[], eticheta: string, treceri?: readonly number[] | string, start?: number, nivel?: NivelCanal): string | null => {
        const pasLateral = op?.pasLateral;
        if (pasLateral === undefined) return 'buzunarul n-are pasul lateral';
        // `treceri`: adâncimile trecerilor, dacă nu sunt cele ale tăieturii (nivelurile incrustației în trepte, ADR 0175);
        // `start`: de unde începe materialul (deschiderea de sub umăr, de la d; felia 3.Bt-9); `nivel`: cât e mutat nivelul față de
        // desen, pentru lățimea din avertismentul canalelor (felia 3.Bt-11).
        const adancimi = treceri ?? adancimiTreceri(t.adancime, t.pas);
        if (typeof adancimi === 'string') return adancimi;
        // Strategia paralelă (ADR 0094): liniile, apoi trecerea de profil; coborârea, doar prin plonjare.
        const paralel = op?.strategie?.fel === 'paralel' ? op.strategie : null;
        if (paralel && op?.coborare && op.coborare.fel !== 'plonjare') return 'strategia paralelă coboară prin plonjare; rampa, zigzagul și elicea sunt ale inelelor';
        let tb: { readonly ok: true; readonly miscari: readonly Miscare[]; readonly avertismente: readonly string[] } | { readonly ok: false; readonly motiv: string };
        if (paralel) {
          const tp = traseuParalel(contur, { ...regimFrezei(t.scula, regim), sens: t.sens, raza: R, pasLateral, unghi: paralel.unghi, adancimi }, ci);
          tb = tp.ok ? { ok: true, miscari: tp.miscari, avertismente: [] } : tp;
        } else {
          const inele = ineleBuzunar(contur, R, pasLateral, ci);
          if (!inele.ok) return inele.motiv;
          // Coborârea (ADR 0076): a operației; lipsă, plonjarea dreaptă.
          tb = traseuBuzunar(contur, ordineInele(inele.radacini), { ...regimFrezei(t.scula, regim), sens: t.sens, raza: R, adancimi, ...(op?.coborare ? { coborare: op.coborare } : {}),
            ...(start === undefined ? {} : { adancimeStart: start }) }, ci);
        }
        if (!tb.ok) return tb.motiv;
        for (const a of tb.avertismente) avertismente.push(`${t.idLume}: ${a}`);
        montata(t);
        miscari.push({ tip: 'eticheta', text: eticheta, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
        for (const m of tb.miscari) miscari.push(m);
        // Frezele de rest (ADR 0093): fiecare doar unde cea dinainte n-a ajuns, pe aceleași treceri; una care n-are ce scoate
        // nu se montează (avertisment).
        const rest = op?.rest ?? [];
        const lant = bucatiRestInLant(contur, ci, R, rest.map((r) => ({ diametru: r.scula.diametru, pasLateral: r.pasLateral })), t.sens);
        if (!lant.ok) return `freza de rest T${rest[lant.freza]?.scula.numar}: ${lant.motiv}`;
        const taieturiFrezelor: TaieturaFrezei[] = [{ miscari: tb.miscari, raza: R }];
        for (const [k, r] of rest.entries()) {
          const b = { bucati: lant.bucati[k] ?? [] };
          if (b.bucati.length === 0) {
            avertismente.push(`${t.idLume}: freza de rest T${r.scula.numar} (Ø${r.scula.diametru}) n-are ce scoate: frezele dinainte au ajuns peste tot unde ajunge și ea`);
            continue;
          }
          const tr = taieBucati(adancimi.map((adancime) => ({ adancime, bucati: b.bucati })), regimFrezei(r.scula, regim));
          monteaza(r.scula);
          miscari.push({ tip: 'eticheta', text: `${t.idLume}: buzunar, restul cu T${r.scula.numar} Ø${r.scula.diametru}`, element: t.idLume, operatie: `${t.piesa}/${t.operatie}` });
          for (const m of tr.miscari) miscari.push(m);
          taieturiFrezelor.push({ miscari: tr.miscari, raza: r.scula.diametru / 2 });
        }
        // Un canal cât una dintre freze, pe care nu-l scoate nicio freză a operației (ADR 0153 §5, varianta (a), aleasă de owner pe
        // 26.12; regula generală, felia 3.Bt-11): programul rămâne același, iar exportul spune unde e.
        for (const a of avertismenteCanale(canaleNetaiate(contur, ci, taieturiFrezelor), nivel)) avertismente.push(`${t.idLume}: ${a}`);
        return null;
      };
      // Incrustația cu pereți drepți (ADR 0171): contururile regiunii (operațiile piesei din instanță cu aceleași valori), închise
      // cu raza celei mai mici freze a dopului minus jocul, se taie odată, la prima lor tăietură, regiune cu regiune.
      if (op?.incrustatie?.fel === 'drept') {
        const cheie = cheieDreapta(t);
        if (drepteFacute.has(cheie)) continue;
        drepteFacute.add(cheie);
        const f = figuraGrupului(t, op);
        if (!f.ok) return { ok: false, motiv: `${t.idLume}: ${f.motiv}` };
        for (const a of f.figura.avertismente) avertismente.push(`${t.idLume}: ${a}`);
        // În trepte (ADR 0175 §3): întâi nivelul de sus, până la umăr (d), apoi deschiderea, de la d la D (trecerile ei pornesc
        // de sub umăr: deasupra, nivelul de sus e deja scos, deci și coborârea ei pornește de la d, ca fiecare trecere să aibă
        // aceeași coborâre; felia 3.Bt-9, ADR 0153 §4).
        const d = op.incrustatie.treapta?.adancime;
        // Lățimea treptei și partea ei: nivelul care nu urmează desenul e mutat cu ea (avertismentul canalelor, felia 3.Bt-11).
        const lat = op.incrustatie.treapta?.latime, spreExterior = op.incrustatie.treapta?.spre === 'exterior';
        const jos = f.figura.jos;
        const sus = jos && d !== undefined ? adancimiTreceri(d, t.pas) : undefined;
        for (const r of f.figura.locas) {
          const cuInsule = r.gauri.length > 0 ? `, insule: ${r.gauri.length}` : '';
          const cat = sus ? `umărul, ${d} mm` : `${t.adancime} mm`;
          const e = taieBuzunar(r.exterior, r.gauri, `${t.idLume}: incrustație cu pereți drepți, buzunar, ${cat}${cuInsule}`, sus, undefined, sus && lat !== undefined && spreExterior
            ? { delta: lat, unde: `pe nivelul de sus al umărului (desenul lărgit cu ${lat} mm)` } : undefined);
          if (e) return { ok: false, motiv: `${t.idLume}: ${e}` };
        }
        if (jos && d !== undefined) {
          const sub = adancimiTreceri(t.adancime - d, t.pas);
          const treceri = typeof sub === 'string' ? sub : sub.map((x) => d + x);
          for (const r of jos.locas) {
            const cuInsule = r.gauri.length > 0 ? `, insule: ${r.gauri.length}` : '';
            const e = taieBuzunar(r.exterior, r.gauri, `${t.idLume}: deschiderea de sub umăr, incrustație cu pereți drepți, de la ${d} la ${t.adancime} mm${cuInsule}`, treceri, d,
              lat !== undefined && !spreExterior ? { delta: -lat, unde: `în deschiderea de sub umăr (desenul micșorat cu ${lat} mm)` } : undefined);
            if (e) return { ok: false, motiv: `${t.idLume}: ${e}` };
          }
        }
        continue;
      }
      const insule = buzunare.get(it);
      if (!insule) continue;
      const ci = insule.map((j) => conturDe(taieturi[j] as Taietura));
      const cuInsule = insule.length > 0 ? `, insule: ${insule.length}` : '';
      const e = taieBuzunar(conturDe(t), ci, `${t.idLume}: ${t.forma.tip}, buzunar, ${t.adancime} mm${cuInsule}`);
      if (e) return { ok: false, motiv: `${t.idLume}: ${e}` };
      continue;
    }
    // Gravarea pe linie cu freza în V (ADR 0092 §3): conul ajunge la adâncime doar dacă ((Ø − t) / 2)·cot(θ/2) ≥ adâncimea;
    // mai adânc, ar tăia coada frezei.
    const fv = t.scula.forma;
    if (fv?.tip === 'v') {
      const con = (D - (fv.varf ?? 0)) / 2 / Math.tan((fv.unghi * Math.PI) / 360);
      if (t.adancime > con + 1e-9) {
        return { ok: false, motiv: `${t.idLume}: tăietura cere ${t.adancime} mm, iar conul frezei în V (Ø${D}, ${fv.unghi}°) are ${con.toFixed(3)} mm: ar tăia coada frezei` };
      }
    }
    // Urechile (ADR 0028 §2): vârful lor se măsoară de la fața de jos a foii, deci puntea are grosimea cerută oricât de
    // adânc merge tăietura.
    let urechi: ParametriUrechi | undefined;
    // Modurile urechilor (ADR 0211): „egale” (implicit), „alese”, „unde ține” și regulile pe laturi.
    const mod = t.urechi?.mod;
    const regula = t.urechi !== null && (mod === 'lungi' || mod === 'scurte' || mod === 'mijloc') ? mod : undefined;
    // „Unde ține” (ADR 0211, b): urechea ține de o parte a tăieturii (pe dinafară, de foaie; pe dinăuntru, miezul de piesă), deci
    // cere un profil închis cu o parte de deșeu; locurile vin din fundul foii, iar în prima trecere tăietura n-are urechi.
    // Pe decuparea 3D (ADR 0352 §3, felia 20.2↑a-3), urechile sunt mereu „unde ține”: silueta nu e un contur desenat, deci
    // fantele, cavitățile și insulele ei se văd doar pe fundul foii tăiate fără urechi (pe laturi și alese, refuzate înainte).
    const lemnAici = t.urechi !== null && (mod === 'lemn' || faraContur(t.forma));
    if (lemnAici) {
      if (latura !== 'exterior' && latura !== 'interior') {
        const dece = latura === 'pe-linie' ? 'pe linie, freza taie ambii pereți' : 'pe o cale deschisă, urechea n-are de ce să țină';
        return { ok: false, motiv: `${t.idLume}: urechile „unde ține” cer un profil pe dinafară sau pe dinăuntru: ${dece}` };
      }
      if (lemn === undefined) {
        return { ok: false, motiv: `${t.idLume}: urechile „unde ține” se socotesc pe fundul foii, la export, la traseu și în vederea 3D` };
      }
    }
    // La locuri alese, un element fără niciun loc n-are urechi (numărul e câte ai pus).
    const alese = puncteAlese(t);
    if (t.urechi && !(alese && alese.length === 0) && !(lemnAici && lemn === 'fara')) {
      const g = t.urechi.grosime;
      if (g >= grosime - EPS_VARF) {
        return { ok: false, motiv: `${t.idLume}: urechile de ${g} mm nu încap în foaia de ${grosime} mm` };
      }
      const varf = grosime - g;
      if (t.adancime <= varf + EPS_VARF) {
        return { ok: false, motiv: `${t.idLume}: tăietura de ${t.adancime} mm nu ajunge la vârful urechilor (la ${varf} mm de fața de sus), deci urechile n-ar exista` };
      }
      // Pe axa tăieturii, puntea ține grosimea doar pe W − D (ADR 0028, precizarea din 09.10): mai îngustă decât freza,
      // ar fi mai subțire sau n-ar exista.
      if (faraContur(t.forma) && t.urechi.latime < D + PUNTE_MIN_DECUPARE - EPS_VARF) {
        return { ok: false, motiv: `${t.idLume}: pe decuparea 3D, urechile de ${t.urechi.latime} mm sunt prea scurte pentru freza Ø${D}: puntea urechii ar avea sub ${PUNTE_MIN_DECUPARE} mm la grosimea plină; fă-le de cel puțin ${D + PUNTE_MIN_DECUPARE} mm` };
      }
      if (t.urechi.latime < D - EPS_VARF) {
        return { ok: false, motiv: `${t.idLume}: urechile de ${t.urechi.latime} mm sunt mai scurte decât diametrul frezei (Ø${D}), deci puntea de peste tăietură ar fi mai subțire de ${g} mm sau n-ar exista` };
      }
      urechi = { numar: t.urechi.numar, latime: t.urechi.latime, varf };
    }
    const pr = profile[it];
    if (!pr) return { ok: false, motiv: `${t.idLume}: profilul lipsește` };
    if (!pr.ok) return { ok: false, motiv: `${t.idLume}: ${pr.motiv}` };
    // Calea deschisă (ADR 0037 §8, §10): despărțirea marcată, tăietura prin foaie care ajunge la marginea foii, apoi
    // avertismentele. Capetele sunt ale căii; discul merge pe trasee (pe linie, chiar calea; pe o parte, bucățile).
    if (esteCaleDeschisa(t.forma)) {
      const j = judecaDeschisa(t, conturDe(t), pr.treceri[0]?.contururi ?? [], regiune.regiune, foaie.stoc, D);
      if (!j.ok) return { ok: false, motiv: j.motiv };
      for (const a of j.avertismente) avertismente.push(a);
    }
    // Urechile alese (ADR 0211): centrele lor pe buclele tăieturii, judecate o dată (buclele sunt aceleași pe toate trecerile).
    let centreAlese: number[][] | undefined;
    if (urechi && alese) {
      const r = centrePeBucle(pr.treceri[0]?.contururi ?? [], alese, urechi.latime);
      if (typeof r === 'string') return { ok: false, motiv: `${t.idLume}: ${r}` };
      centreAlese = r;
    }
    // „Unde ține” (ADR 0211, b): pe fiecare buclă, din fundul foii. Cu toate buclele la distanțe egale (și fără intrări, care ar
    // număra urechile de la pornirea lor), urechile rămân ale modului „egale”, octet cu octet; altfel, ca alese.
    if (urechi && lemnAici && lemn !== undefined && lemn !== 'fara' && (latura === 'exterior' || latura === 'interior')) {
      const u = urechi, fund = lemn, bucle = pr.treceri[0]?.contururi ?? [];
      const parte: LaturaLemn = latura;
      // Pe decuparea 3D (ADR 0352 §3), fiecare ureche își judecă și puntea pe drumul frezei (`urechiDecupare.ts`): silueta are
      // fante și colțuri concave, deci un loc cu lemn legat poate avea puntea mâncată de alt perete sau unită cu a vecinei.
      // Pe decupare, lemnul legat de placă doar prin lemn gros cât freza (`fundDecupare`, felia 20.2↑a-4): o fâșie mai îngustă
      // (gura unui inel, o margine lângă marginea foii) nu ține o ureche. Pe 2D, fundul de azi (ADR 0211, limita știută).
      const decupare = faraContur(t.forma);
      const rez: ReadonlyArray<UrechiLemnBucla & { readonly respinse?: number; readonly incap?: number }> = bucle.map((c) => (decupare
        ? urechiDecupareBucla(c, t.sens, fundDecupare(fund, D), D, R, u.latime, u.numar, fund.celula, !t.intrari)
        : urechiLemnBucla(c, t.sens, parte, fund, D, u.latime, u.numar, fund.celula, !t.intrari)));
      rez.forEach((r, j) => {
        if (decupare && r.cate < u.numar) {
          putineDecupare.push({ id: t.idLume, j, bucle: bucle.length, k: r.cate, n: u.numar, punte: (r.respinse ?? 0) > 0, loc: r.cate > 0 && r.cate >= (r.incap ?? Infinity) });
          if (r.cate === 0) faraUrechi.push({ id: t.idLume, j, bucle: bucle.length });
        } else if (r.cate < u.numar) putine.push({ id: t.idLume, j, bucle: bucle.length, k: r.cate, n: u.numar });
        for (const s of r.centre) {
          const q = punctLa(bucle[j] as Contur, s)?.p;
          if (q) puncteLemn.push(q);
        }
      });
      if (!rez.every((r) => r.egale)) centreAlese = rez.map((r) => [...r.centre]);
    }
    // Regulile pe laturi (ADR 0211, c): centrele pe laturile fiecărei bucle, apoi drumul locurilor alese. Fără nicio latură
    // dreaptă, tăietura rămâne a modului „egale”, octet cu octet.
    if (urechi && regula) {
      const bucle = pr.treceri[0]?.contururi ?? [];
      const r = centrePeLaturi(bucle, regula, urechi.latime, urechi.numar);
      if (typeof r === 'string') return { ok: false, motiv: `${t.idLume}: ${r}` };
      if (r) {
        if (regula !== 'mijloc') for (const x of r.putine) putineLaturi[regula].push({ id: t.idLume, j: x.j, bucle: bucle.length, k: x.k, n: x.n });
        for (const x of r.semne) {
          const q = punctLa(bucle[x.j] as Contur, x.s)?.p;
          if (q) puncteLemn.push(q);
        }
        centreAlese = r.centre;
      }
    }
    /** Urechile buclei j înainte de pornire: la locuri alese, centrele ei pe bucla din profil; altfel, ale tăieturii. */
    const urechiInitiale = (j: number): ParametriUrechi | undefined => (urechi && centreAlese ? urechiPeBucla({ ...urechi, bucle: centreAlese }, j) : urechi);
    // Invarianta 2: trecerile au același traseu în plan, deci se judecă o dată, pe prima. Cu pereții (ADR 0037 §10).
    // Cu raza drumului (marginea profilată: fundul plat al siluetei, ADR 0304 §4); deasupra lui, freza taie profilul în piesă.
    const incalcare = verificaTaietura(regiune.regiune, t.idLume, latura, pr.treceri[0]?.contururi ?? [], razaTraseu(t), pereti);
    if (incalcare) return { ok: false, motiv: incalcare };
    // Peretele neatins (ADR 0037 §10, precizarea 2.3c-5): un singur avertisment pe tăietură, doar cu porțiunile mai lungi
    // decât D. Rotunjirea unui colț concav de cel puțin 90° (R · cot(θ / 2) pe fiecare latură, cel mult D în total) e ca
    // la un profil închis fără degajări și nu se spune.
    const lungi = pr.neatins.filter((n) => n.lungime > D + NEATINS_PESTE_D);
    if (lungi.length > 0) {
      const total = lungi.reduce((s, n) => s + n.lungime, 0);
      const cea = lungi.reduce((a, b) => (b.lungime > a.lungime ? b : a));
      const cate = lungi.length === 1 ? `o porțiune a peretelui, de ${total.toFixed(3)} mm` : `${lungi.length} porțiuni ale peretelui, în total ${total.toFixed(3)} mm (cea mai lungă: ${cea.lungime.toFixed(3)} mm)`;
      avertismente.push(`${t.idLume}: freza nu ajunge la ${cate}, lângă X ${cea.la.x.toFixed(3)}, Y ${cea.la.y.toFixed(3)}: acolo rămâne material lipit de perete`);
    }
    // Intrările (ADR 0030): alese pe fiecare buclă, verificate exact pe regiunea păstrată; bucla pornește din p₀.
    let treceri = pr.treceri;
    let intrari: (IntrareAleasa | null)[] | undefined;
    /** Unde pornește fiecare buclă care și-a primit intrarea (poziția lui p₀ pe bucla din profil). */
    const porniri: number[] = [];
    if (t.intrari) {
      if (latura === 'pe-linie') return { ok: false, motiv: `${t.idLume}: intrările cer o parte de deșeu, iar pe linie freza taie ambii pereți` };
      if (!(t.intrari.raza >= RAZA_INTRARE_MINIMA)) {
        return { ok: false, motiv: `${t.idLume}: raza intrării de ${t.intrari.raza} mm e sub ${RAZA_INTRARE_MINIMA} mm` };
      }
      // ADR 0031 §2: sub rampă, freza coboară pe sfertul intrării, deci el are cel puțin rampa minimă.
      const cuRampa = t.rampa !== null;
      if (cuRampa && !(t.intrari.raza >= RAZA_INTRARE_MINIMA_RAMPA)) {
        return {
          ok: false,
          motiv: `${t.idLume}: raza intrării de ${t.intrari.raza} mm e prea mică pentru rampă: sfertul ei de cerc are ${lungimeSfert(t.intrari.raza).toFixed(3)} mm, sub ${RAMPA_MINIMA} mm`,
        };
      }
      const bucle = pr.treceri[0]?.contururi ?? [];
      const raza = t.intrari.raza;
      intrari = bucle.map((c, j) => {
        const dBucla = iese(c, R);
        // Urechile buclei înseși (ADR 0031, precizarea din 10.10, la ADR 0030 §3 c): coloana punții fiecărei urechi, pe
        // traseu, e [c_k − h + R; c_k + h − R] numărat de la p₀ (ADR 0028 §2: puntea ține grosimea pe W − D).
        const uj = urechiInitiale(j);
        const gu = uj ? geometrieUrechi(lungimeBucla(c), uj) : null;
        // ADR 0030 §3: încape dacă (a) ține discul în afara regiunii păstrate, (b) nu iese din foaie mai mult decât bucla,
        // pe nicio latură, și (c) lasă cel puțin 1 mm de material lângă orice altă buclă cu urechi, iar puntea fiecărei
        // urechi a buclei înseși rămâne întreagă (traseul la cel puțin D de coloana ei). Urechile alese (ADR 0211) stau pe
        // loc, iar bucla nu pornește în zona uneia: acolo, Z-ul n-ar fi adâncimea plină.
        const fixe = centreAlese !== undefined;
        const incape = (semicerc: Contur, s: number): boolean => {
          if (fixe && gu && typeof gu !== 'string' && inZonaUrechii(gu, s, lungimeBucla(c))) return false;
          if (verificaTaietura(regiune.regiune, t.idLume, latura, [semicerc], R, pereti) !== null) return false;
          const d = iese(semicerc, R);
          if (d.stanga > dBucla.stanga || d.dreapta > dBucla.dreapta || d.jos > dBucla.jos || d.sus > dBucla.sus) return false;
          if (!departeDeUrechi(semicerc, c, s, gu, R, D, fixe)) return false;
          // Pragul (ADR 0030 §3 c, felia 10.9↑g-6): între fanta intrării, lată cât D, și fanta buclei, lată cât freza ei,
          // rămâne cel puțin 1 mm, deci (D + D_buclei) / 2 + 1; cu freze egale, D + 1, exact ca înainte.
          // Cutiile sunt o margine de jos a distanței: o buclă cu cutia departe nu se mai măsoară (felia 10.9↑g; înainte,
          // perechile creșteau cu pătratul pieselor). `bucleCuUrechi[iu]` e chiar `bucleToate[iu]`, iar filtrul e strict
          // (marja din `departeCutii`, felia 10.9↑g-2), deci exact răspunsul măsurării.
          const cs = cutieContur(semicerc);
          return bucleCuUrechi.every((bs, iu) => bs.every((_, jb) => (iu === it && jb === j)
            || departeDeBucla(semicerc, cs, iu, jb, pragIntre(it, iu), true)));
        };
        let sAles = 0;
        const ales = alegeIntrarea(c, t.sens, raza, (semicerc, s) => {
          const da = incape(semicerc, s);
          if (da) sAles = s;
          return da;
        }, cuRampa);
        porniri[j] = sAles;
        if (!ales) {
          const raze = razeIncercate(raza, cuRampa).map((r) => `${r} mm`).join(', ');
          avertismente.push(`${t.idLume}: intrarea omisă pe bucla ${j + 1} (nu încape nicăieri cu raza de ${raze})`);
        }
        return ales;
      });
      const pornite = bucle.map((c, j) => intrari?.[j]?.bucla ?? c);
      treceri = pr.treceri.map((x) => ({ adancime: x.adancime, contururi: pornite }));
    }
    // Urechile alese (ADR 0211, 5a): o buclă cu intrare pornește din p₀ (ales în afara zonelor urechilor), una fără, din
    // mijlocul celui mai lung gol dintre urechile ei; centrele, de acum, față de pornirea ei.
    if (urechi && centreAlese) {
      const din = pr.treceri[0]?.contururi ?? [];
      const acum = treceri[0]?.contururi ?? [];
      const relative: number[][] = [];
      const pornite = din.map((c, j) => {
        const cs = centreAlese?.[j] ?? [];
        const P = lungimeBucla(c);
        if (intrari?.[j]) {
          relative.push(centreDeLa(P, cs, porniri[j] ?? 0));
          return acum[j] ?? c;
        }
        if (cs.length === 0) {
          relative.push([]);
          return acum[j] ?? c;
        }
        const s = pornireInGol(P, cs);
        relative.push(centreDeLa(P, cs, s));
        return incepeLa(c, s);
      });
      treceri = treceri.map((x) => ({ adancime: x.adancime, contururi: pornite }));
      urechi = { ...urechi, bucle: relative };
    }
    // Degajările (ADR 0032): colțurile concave pentru K, socotite pe desen; fiecare pe bucla care are vârful Q, dacă trece
    // de condițiile de la §5, în ordine (a: traseele, apoi drumurile candidate ale celorlalte bucle; b: urechile buclei
    // tăiate, numărate de la pornirea ei; c: marginea foii). Altfel, avertisment cu primul motiv.
    let degajari: Degajare[][] | undefined;
    if (t.colturi) {
      if (latura === 'pe-linie') return { ok: false, motiv: `${t.idLume}: degajările cer o parte de deșeu, iar pe linie freza taie ambii pereți` };
      // Pe o parte nu se ajunge aici: degajările pe o cale deschisă se refuză înainte (ADR 0037 §9).
      if (latura !== 'exterior' && latura !== 'interior') return { ok: false, motiv: `${t.idLume}: degajările colțurilor pe o cale deschisă vin mai târziu` };
      // Arcele sub raza frezei se socotesc pe DESEN (recenzia 2.7b): arcele biarcelor unei cubice nu sunt colțuri, iar o
      // curbă strânsă se spune o dată, nu pe fiecare arc al ei.
      if (t.forma.tip === 'relief') return { ok: false, motiv: `${t.idLume}: un relief nu se taie cu o operație 2D` };
      if (t.forma.tip === 'model') return { ok: false, motiv: `${t.idLume}: un model 3D nu se taie cu o operație 2D` };
      const desen = conturElement({ forma: t.forma, matrice: t.matrice });
      const curat = curataIntrare(desen);
      for (const r of arceSubRaza(curat.ok ? curat.contur : desen, latura, t.sens, R)) {
        avertismente.push(`${t.idLume}: colțul rotunjit cu raza ${r.toFixed(3)} mm (sub raza frezei, ${R.toFixed(3)} mm) rămâne cu raza frezei; o degajare cere un colț ascuțit în desen`);
      }
      for (const c of cubiceSubRaza(desen, latura, t.sens, R)) {
        avertismente.push(`${t.idLume}: curba de lângă (${c.p.x.toFixed(3)}, ${c.p.y.toFixed(3)}) se strânge până la raza ${c.raza.toFixed(3)} mm (sub raza frezei, ${R.toFixed(3)} mm): freza o rotunjește`);
      }
      const bucle = treceri[0]?.contururi ?? [];
      const lista: Degajare[][] = bucle.map(() => []);
      for (const x of candidati[it] ?? []) {
        const c = bucle[x.j];
        if (!c) continue;
        const uj = urechiPeBucla(urechi, x.j);
        const gu = uj ? geometrieUrechi(lungimeBucla(c), uj) : null;
        // c: pe fiecare latură a foii, discul de pe drum stă la cel puțin 1 mm de ea, sau cel puțin cât bucla, dacă ea e mai
        // aproape (sau iese).
        const dc = largita(x.cutie, R), bc = largita(cutieContur(c), R);
        const W = foaie.stoc.latime, H = foaie.stoc.inaltime;
        const margine = [[dc.minX, bc.minX], [W - dc.maxX, W - bc.maxX], [dc.minY, bc.minY], [H - dc.maxY, H - bc.maxY]]
          .every(([gd, gb]) => (gd ?? 0) >= Math.min(MARJA_SCHELET, gb ?? 0) - 1e-9);
        // Ordinea motivelor (ADR 0134 §1): a (traseele, candidații), b, c, apoi d (pereții piesei) și e (colțurile buclei).
        const motiv = !x.departe ? 'prea aproape de altă buclă'
          : !departeDeDegajari(x, it) ? 'prea aproape de degajarea altei bucle'
            : !departeDeUrechi(x.drum, c, 0, gu, R, D) ? 'ar tăia puntea unei urechi'
              : !margine ? 'prea aproape de marginea foii'
                : !x.pereti ? 'prea aproape de alt perete al piesei'
                  : !departeDeColturi(x, it) ? 'prea aproape de degajarea altui colț al buclei' : null;
        if (motiv) {
          avertismente.push(`${t.idLume}: degajarea omisă la colțul (${x.d.v.x.toFixed(3)}, ${x.d.v.y.toFixed(3)}): ${motiv}`);
          continue;
        }
        lista[x.j]?.push(x.d);
      }
      degajari = lista;
      // Plasa (ADR 0135 §5): un colț al desenului cu o latură curbă, la care freza ajunge (o buclă trece la cel mult
      // 2·R/cos(θ/2) de el), dar care nu e candidat (Q nu e vârf al traseului: decalarea a mâncat colțul), se spune, nu se
      // omite pe tăcute (recenzia 2.7b). Candidații omiși la §5 își spun singuri motivul.
      const aici = (p: { x: number; y: number }, q: { x: number; y: number }): boolean => Math.hypot(p.x - q.x, p.y - q.y) <= EPS_COLT;
      for (const c of colturiCurbe(desen, latura, t.sens, R)) {
        if ((candidati[it] ?? []).some((x) => aici(x.d.v, c.v))) continue;
        if (!bucle.some((b) => distantaLaContur(c.v, b) <= (2 * R) / c.cosJumatate)) continue;
        avertismente.push(`${t.idLume}: degajarea omisă la colțul (${c.v.x.toFixed(3)}, ${c.v.y.toFixed(3)}): freza nu ajunge în colț`);
      }
    }
    // Direcția pe linie (ADR 0092 §4): `invers` = fiecare buclă în sens opus desenului; `scurt` = o cale deschisă pornește
    // din capătul mai apropiat de unde a rămas freza (o buclă închisă rămâne cum e desenată).
    const directie = operatieDe(t)?.directie;
    let inversat = false;
    if (directie !== undefined) {
      const c0 = treceri[0]?.contururi[0], aici = ultimaPozitie(miscari);
      const a = c0?.varfuri[0]?.p, b = c0?.varfuri[c0.varfuri.length - 1]?.p;
      const scurt = directie === 'scurt' && c0 !== undefined && !c0.inchis && aici !== null && a !== undefined && b !== undefined
        && Math.hypot(b.x - aici.x, b.y - aici.y) < Math.hypot(a.x - aici.x, a.y - aici.y);
      if (directie === 'invers' || scurt) {
        inversat = true;
        treceri = treceri.map((x) => ({ ...x, contururi: x.contururi.map(inverseaza) }));
        // Bucla inversată pornește din același vârf, deci poziția s devine P − s: urechile alese se oglindesc (cele egale sunt
        // simetrice).
        const bucle = treceri[0]?.contururi ?? [];
        if (urechi?.bucle) urechi = { ...urechi, bucle: urechi.bucle.map((cs, j) => { const P = lungimeBucla(bucle[j] as Contur); return cs.map((x) => P - x).sort((a, b) => a - b); }) };
      }
    }
    const can = t.canelura;
    const opr = opriri.get(it);
    let tr: ReturnType<typeof traseuProfil>;
    if (opr !== undefined && t.incrucisari !== undefined && latura === 'pe-linie') {
      // Încrucișările împletite (ADR 0306 §2): calea cu trecerile de dedesubt, pe bucăți, cu adâncimea cea mai mică dintre a
      // capetelor (§1) și a încrucișărilor. Pe calea inversată de Direcție, pozițiile s devin P − s.
      const cale = treceri[0]?.contururi[0];
      if (!cale || (treceri[0]?.contururi.length ?? 0) !== 1) return { ok: false, motiv: `${t.idLume}: încrucișările cer o singură cale` };
      if (can !== undefined && can.capete !== 'drept') {
        const refuz = motivCanelura(can, lungimeBucla(cale), cale.inchis);
        if (refuz) return { ok: false, motiv: `${t.idLume}: ${refuz}` };
      }
      const f = t.scula.forma?.tip;
      const c = f === 'v' || f === 'profil' ? cuCoarde(cale) : cale;
      const iv = inversat ? intervaleInversate(opr, lungimeBucla(c), c.inchis) : opr;
      tr = traseuIncrucisari(c, treceri.map((x) => x.adancime), iv, t.incrucisari, can, regimFrezei(t.scula, regim));
    } else if (can !== undefined && can.capete !== 'drept' && latura === 'pe-linie') {
      // Canelura cu capetele în rampă (ADR 0306 §1): pe calea (o singură buclă, deschisă), trecerile cu Z(s). Cu freza în V sau
      // profilată, arcele devin coarde: simularea nu le taie pe elice.
      const cale = treceri[0]?.contururi[0];
      if (!cale || (treceri[0]?.contururi.length ?? 0) !== 1) return { ok: false, motiv: `${t.idLume}: canelura cere o singură cale` };
      const refuz = motivCanelura(can, lungimeBucla(cale), cale.inchis);
      if (refuz) return { ok: false, motiv: `${t.idLume}: ${refuz}` };
      const f = t.scula.forma?.tip;
      tr = traseuCanelura(f === 'v' || f === 'profil' ? cuCoarde(cale) : cale, treceri.map((x) => x.adancime), can, regimFrezei(t.scula, regim));
    } else {
      tr = traseuProfil(treceri, regimFrezei(t.scula, regim), urechi, t.rampa ? { lungime: t.rampa.lungime } : undefined, intrari, degajari);
    }
    if (!tr.ok) return { ok: false, motiv: `${t.idLume}: ${tr.motiv}` };
    montata(t);
    miscari.push({
      tip: 'eticheta', text: faraContur(t.forma) ? `${t.idLume}: decupare 3D, ${t.adancime} mm` : `${t.idLume}: ${t.forma.tip}, ${latura}, ${t.adancime} mm`,
      element: t.idLume, operatie: `${t.piesa}/${t.operatie}`,
    });
    // Fără `push(...listă)`: o listă foarte lungă depășește stiva de argumente.
    for (const m of tr.miscari) miscari.push(m);
  }
  // Finisările de după ultima tăietură (o ordine de mână care le pune la capăt; fără tăieturi, toate).
  const refuzFinisare = faFinisari(taieturi.length);
  if (refuzFinisare !== null) return { ok: false, motiv: refuzFinisare };
  if (putine.length > 0) avertismente.push(avertismentLemn(putine));
  if (putineDecupare.length > 0) avertismente.push(avertismentDecupare(putineDecupare));
  for (const regula of ['lungi', 'scurte'] as const) {
    if (putineLaturi[regula].length > 0) avertismente.push(avertismentLaturi(regula, putineLaturi[regula]));
  }
  // Lemnul urechilor feliei pe alte insule (felia 21.C↑i): o dată pe tăietură și insulă, cu urechile care lasă lemn și cel mai
  // mult lemn, rotunjit în sus. Programul nu se schimbă: omul mută urechile.
  for (const e of lemnUrechi.values()) {
    const cu = [...e.peUreche.values()].filter((v) => v > PRAG_LEMN_URECHI);
    if (cu.length === 0) continue;
    const n = (Math.ceil(Math.max(...cu) * 100) / 100).toFixed(2);
    avertismente.push(cu.length === 1
      ? `${e.t}: pe o felie, o ureche aleasă ajunge peste insula ${e.insula}: acolo rămân cel mult ${n} mm de lemn peste model; mut-o pe desen mai departe de ea`
      : `${e.t}: pe o felie, ${cu.length} urechi alese ajung peste insula ${e.insula}: acolo rămân cel mult ${n} mm de lemn peste model; mută-le pe desen mai departe de ea`);
  }
  const program: Program = {
    axe: AXE_XYZ, scula: initiala ?? scula, turatie: regimFrezei(initialaDoc ?? primaScula, regim).turatie, zSigur: regim.zSigur, miscari,
    ...(bancaIR ? { banca: bancaIR } : {}),
  };
  // Tăișul (ADR 0300 §5): nicio freză nu coboară mai adânc decât el, pe tot ce taie (treceri, rampe, elice, supracursă). Pe
  // relief și pe model, cu lungimea liberă și tăișul știute, coada se judecă exact la export (ADR 0392 §5), nu aici.
  const peste = refuzTais(program, freze, operatiiTaisExact(doc));
  if (peste) return { ok: false, motiv: peste };
  return {
    ok: true, program, avertismente, ...(puncteLemn.length > 0 ? { urechiLemn: puncteLemn } : {}),
    ...(faraUrechi.length > 0 ? { faraUrechi } : {}),
  };
}

/** Intervalele oprite ale căii inversate (Direcție): s devine P − s; pe o cale închisă, a rămâne în [0, P). */
function intervaleInversate(l: readonly IntervalOprit[], P: number, inchis: boolean): IntervalOprit[] {
  return l.map((iv) => {
    const a = P - iv.b;
    if (!inchis) return { a, b: P - iv.a };
    const a0 = a - Math.floor(a / P) * P;
    return { a: a0, b: a0 + (iv.b - iv.a) };
  }).sort((x, y) => x.a - y.a);
}
