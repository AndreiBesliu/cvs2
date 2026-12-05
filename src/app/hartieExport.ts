/**
 * Fereastra exportului „pe hârtie” (ADR 0291, felia 28.8↑h): ce face lucrarea cu valorile scrise într-un rând, socotit cu
 * funcțiile lucrării, nu cu copii în interfață. Fișa doar arată ce primește de aici:
 * - adâncimea tăiată (`adancimeTaiata`): cu bifa „și tăieturile cât foaia”, o tăietură cât foaia trece cu supracursa, iar gaura
 *   incrustației (ADR 0175) e mereu grosimea foii plus supracursa;
 * - trecerile pe ea (`adancimiTreceri`), pentru desenul adâncimii, notă, rampă și coborâre;
 * - felul găuririi fiecărui cerc (`felGaurire`) și pașii ciocănirii (`pasiCiocanire`), cu cercul care nu se poate găuri spus ca
 *   greșeală înainte de clic;
 * - trecerile canelurii cu capetele în rampă (`noduriTrecere`, ADR 0306 §1, felia 16.B↑b), pe lungimea căii rândului.
 * Locurile urechilor pe schiță rămân ale ferestrei (`exportDeseneCalcul.ts`, cu proba lor): lucrarea lor ar aduce aici parcurgerea
 * buclei, 1,3 kB, pentru un desen care nu e la scară.
 *
 * Doar module mici ale lucrării, fără parcurgere, offset sau degajări: CAM-ul greu rămâne în workerul lui (ADR 0109).
 */
import { noduriTrecere, type ParametriCanelura } from '../cam/caneluraAdancime.ts';
import { felGaurire, pasiCiocanire, RETRAGERE_PARTIALA } from '../cam/gaurireFel.ts';
import { adancimeTaiata } from '../cam/prinFoaie.ts';
import { adancimiTreceri } from '../cam/treceri.ts';
import { creastaBuzunar, peretePeOParte } from '../model/creasta.ts';
import { fundProfil, inaltimeProfil, retragereMuchie } from '../model/profilMargine.ts';
import type { HartieRand, IntrareHartie } from '../ui/exportRand.ts';

export function hartieRand(i: IntrareHartie): HartieRand {
  let adancime: number | null;
  if (i.incrustatie === 'gaura') adancime = i.grosime === undefined ? null : adancimeTaiata({ tip: i.tip, adancime: i.grosime, incrustatie: 'gaura' }, i.grosime, i.supracursa, i.prinFoaie);
  else if (i.adancime === null) adancime = null;
  else adancime = i.grosime === undefined ? i.adancime : adancimeTaiata({ tip: i.tip, adancime: i.adancime, incrustatie: i.incrustatie }, i.grosime, i.supracursa, i.prinFoaie);
  const t = adancime !== null && i.pas !== null ? adancimiTreceri(adancime, i.pas) : null;
  const treceri = t === null || typeof t === 'string' ? null : t;
  if (i.tip === 'buzunar') {
    // Creasta de pe fund (ADR 0303 §4, felia 16.A↑e-5): doar cu bila sau cu toroidala și cu freza și pasul citite.
    const f = i.forma, D = i.diametruScula, s = i.pasLateral ?? null;
    const rotunda = f?.tip === 'bila' || f?.tip === 'toroidala';
    const creasta = rotunda && D !== null && s !== null ? creastaBuzunar({ numar: 0, nume: '', diametru: D, forma: f }, s) : null;
    return { adancime, treceri, gaurire: null, creasta };
  }
  if (i.tip === 'profil') {
    // Peretele pe o parte cu bila sau cu toroidala (ADR 0303 §4, felia 16.A↑e-6): la adâncimea tăiată, cu freza citită.
    const f = i.forma, D = i.diametruScula;
    const rotunda = f?.tip === 'bila' || f?.tip === 'toroidala';
    const perete = rotunda && i.peOParte === true && D !== null && adancime !== null
      ? peretePeOParte({ numar: 0, nume: '', diametru: D, forma: f }, adancime, i.grosime) : null;
    // Marginea profilată (ADR 0304 §4, felia 16.A↑f-4): cât se retrage muchia de sus, cât adâncimea e în profil. Cu decalarea
    // (ADR 0306 §5, felia 16.B↑a), centrul stă la r(0) + decalare: muchia se retrage cu decalarea mai puțin, iar spre piesă
    // fundul plat lasă umărul, lat cât decalarea.
    const dec = i.decalare ?? 0;
    const margine = f?.tip === 'profil' && i.peOParte === true && adancime !== null && adancime > 0
      && fundProfil(f.puncte) > 0 && adancime <= inaltimeProfil(f.puncte) + 1e-9
      ? { retragere: retragereMuchie(f.puncte, adancime) - dec, umar: dec < 0 ? -dec : 0 } : null;
    return { adancime, treceri, gaurire: null, perete, margine, canelura: treceriCanelura(i.canelura, treceri, i.lungimeCale) };
  }
  if (i.tip !== 'gaurire') return { adancime, treceri, gaurire: null };
  const D = i.diametruScula;
  // Cu un burghiu (ADR 0309 §1: freza în V la găurire), doar în centru: un cerc mai mare decât el e refuzat, nu în elice.
  const cercuri = i.diametre.map((d) => ({ diametru: d, fel: D === null ? 'gresit' as const : felGaurire(d, D, i.forma?.tip === 'v') }));
  const r = i.retragere;
  const ciocanire = treceri && r !== null && Number.isInteger(r) && r >= 1 && cercuri.some((c) => c.fel === 'ciocanire') ? pasiCiocanire(treceri, r) : null;
  return { adancime, treceri, gaurire: { cercuri, ciocanire, ridicare: RETRAGERE_PARTIALA } };
}

/**
 * Trecerile canelurii cu capetele în rampă (ADR 0306 §1, felia 16.B↑b), ca lucrarea: pe fiecare trecere, nodurile (s, z) din
 * `noduriTrecere`, pe lungimea căii rândului; fără ea (o probă, un rând fără cale), pe o cale de schiță de cel puțin patru
 * rampe, doar pentru desen. Null fără capete în rampă sau fără treceri.
 */
function treceriCanelura(c: ParametriCanelura | undefined, treceri: readonly number[] | null, lungime: number | undefined): NonNullable<HartieRand['canelura']> | null {
  if (c === undefined || c.capete === 'drept' || treceri === null || treceri.length === 0) return null;
  const P = lungime ?? Math.max(100, 4 * (c.lungimeRampa ?? 0));
  const D = treceri[treceri.length - 1] ?? 0;
  let aDe = 0;
  return { lungime: P, treceri: treceri.map((aLa) => { const n = noduriTrecere(c, D, P, aDe, aLa); aDe = aLa; return n; }) };
}
