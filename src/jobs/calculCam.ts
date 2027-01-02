/**
 * Calculul CAM al aplicației (ADR 0109): documentul → profilele → IR → postul ales (ADR 0083) → octeții cu SHA-256, plus
 * rezumatul jobului și mutările simulării. Rulează în workerul CAM (`lucratorCam.ts`), nu pe firul principal; în Node
 * (testele), în proces, prin aceeași graniță (`bazinCam.ts`). E calculul de dinainte, mutat din
 * `src/ui/actiuniExportCalcul.ts` neschimbat: același program, aceiași octeți.
 */
import { iesireDinFoaie, type IesireFoaie } from '../cam/iesire.ts';
import { partiCuUrechi } from '../cam/partiUrechi.ts';
import { programeDopuri } from '../cam/dopV.ts';
import { programeDopuriDrepte } from '../cam/dopDrept.ts';
import type { DopCalculat } from '../cam/incrustatie.ts';
import { planuriRelief, programDinDocument, REGIM_IMPLICIT, type CoteRelief, type DecupareFaraUrechi, type Regim, type RezultatJob } from '../cam/job.ts';
import { cotePuncte, loturiCote, type CerereCote } from '../cam/reliefFinisare.ts';
import { motivMiscariAer } from '../cam/regimExport.ts';
import { PLAFON, type Document } from '../model/document.ts';
import { eDecupare3d, noduri3d } from '../model/formaFrezei.ts';
import type { ResurseRelief } from '../relief/resurse.ts';
import { repara, verificaPentruPanou, type RezultatReparare, type VerificarePanou } from '../model/reparare.ts';
import { converteste, type RezultatConversie } from '../model/conversie.ts';
import { incrucisariPiesei, type RezultatIncrucisariPiesei } from '../cam/incrucisariPiesei.ts';
import { feliiLaserFoaie, type RezultatFeliiLaser } from '../cam/feliiLaser.ts';
import { leagaCaile, type RezultatLegare } from '../model/legareCai.ts';
import { booleanSelectie, type RezultatBoolean } from '../model/boolean.ts';
import { chenarSelectie, type RezultatChenarSelectie } from '../model/chenarSelectie.ts';
import { guillocheSelectie, type RezultatGuillocheSelectie } from '../model/guillocheSelectie.ts';
import { taieInPanouri } from '../model/panouri.ts';
import { taie, type RezultatTaiere } from '../model/taiere.ts';
import { CONTRACTE } from '../post/contracte/index.ts';
import { exporta } from '../post/export.ts';
import { fundFoii, partiDesprinse } from '../sim/desprinse.ts';
import { potrivireaV } from '../sim/potrivire.ts';
import { potrivireaDreapta } from '../sim/potrivireDreapta.ts';
import { potrivireaTrepte } from '../sim/potrivireTrepte.ts';
import { pregatesteProgram, type ProgramSimulat } from '../sim/program.ts';
import { judecaColiziunea } from '../sim/coliziune.ts';
import { ocoleste, type LocOcolit, type OperatieOcolita } from '../sim/ocolire.ts';
import { frezeColiziune, frezeDocument, operatii3D, operatiiTaisExact } from '../model/frezeColiziune.ts';
import { refuzTais, regimFrezei } from '../cam/regimFreza.ts';
import { restMinim } from '../cam/neajuns.ts';
import type { MasinaColiziune } from '../model/mandrina.ts';
import type { Program } from '../ir/ir.ts';
import { despacheteaza, impacheteaza, transferabileProgram } from './impachetare.ts';
import {
  deTransferat, vederiSimulare, type CerereCam, type DopExportat, type ParametriExport, type ParteDesprinsa, type RaspunsCotePlan, type RaspunsExport,
  type Coliziune, type RaspunsPotrivire, type RaspunsSimulare, type RaspunsTraseu,
} from './protocolCam.ts';
import { ASTEPTARE_AX, coduriBanca, rezumatJob, rezumatTraseu, sculeProgram, unesteRezumate, type RezumatJob } from './rezumat.ts';

/** Aceeași ieșire, pe același traseu: confirmarea omului acoperă exact ce a văzut, nu o ieșire calculată după aceea. */
function aceeasiIesire(a: IesireFoaie | undefined, b: IesireFoaie): boolean {
  if (!a || a.amprenta !== b.amprenta) return false;
  const egal = (u: number, v: number): boolean => Math.abs(u - v) <= 1e-9;
  const [x, y] = [a.depasire, b.depasire];
  return egal(x.stanga, y.stanga) && egal(x.dreapta, y.dreapta) && egal(x.jos, y.jos) && egal(x.sus, y.sus);
}

/**
 * Coliziunea cu mandrina și cu motorul (ADR 0392 §2, felia 21.A↑c-1), pe programul foii: frezele cu lungimea liberă din document,
 * mașina din cerere. Fără mașină sau fără nicio freză cu lungimea liberă, nicio judecată (costul zero); un program pe care
 * simularea nu-l primește nu se judecă aici (îl spune simularea). `judecata` spune dacă s-a judecat: altfel, tăișul operațiilor
 * 3D scutite (ADR 0392 §5) se judecă ca azi la apelant (felia 21.A↑c-3). Fiecare atingere știe dacă e pe relief sau pe model.
 */
function coliziuniFoii(
  doc: Document, program: Program, stoc: { readonly latime: number; readonly inaltime: number }, masina: MasinaColiziune | undefined,
): { readonly judecata: boolean; readonly atingeri: readonly Coliziune[] } {
  const nejudecat = { judecata: false, atingeri: [] };
  if (!masina) return nejudecat;
  const freze = frezeColiziune(doc);
  if (freze.size === 0) return nejudecat;
  const r = judecaColiziunea({ foaie: stoc, program, freze, masina });
  if (!r.judecata) return nejudecat;
  const treiD = operatii3D(doc);
  return { judecata: true, atingeri: r.atingeri.map((a) => ({ ...a, treiD: a.operatie !== undefined && treiD.has(a.operatie) })) };
}

/**
 * Operațiile ocolite (ADR 0395 §3): finisarea și degroșarea pe relief și pe model, după cheia lor din etichete, cu pasul pe
 * trecere (regula pasului, §2.3) și avansul de plonjare al frezei lor (coborârile adăugate), ca în lucrare.
 */
function operatiiOcolite(doc: Document, regim: Regim): Map<string, OperatieOcolita> {
  const rez = new Map<string, OperatieOcolita>();
  for (const p of doc.piese) {
    for (const o of p.operatii) {
      if (o.tip === 'finisare' || o.tip === 'degrosare') rez.set(`${p.id}/${o.id}`, { pas: o.pas, avansPlonjare: regimFrezei(o.scula, regim).avansPlonjare });
    }
  }
  return rez;
}

/**
 * Ocolirea cerută (ADR 0395 §1–§4, felia 21.D↑c): operațiile pe relief și pe model ridicate cât lipsește, apoi programul ocolit
 * judecat din nou pe aceeași fereastră. Atingerile rămase sunt doar ale operațiilor 2D (ale celor 3D, cel mult un ulp al
 * câmpului); o atingere 3D rămasă e o greșeală a ocolirii, deci exportul se oprește, nu scrie un program care atinge.
 */
function ocolesteFoaia(
  doc: Document, program: Program, stoc: { readonly latime: number; readonly inaltime: number }, masina: MasinaColiziune, regim: Regim,
): { readonly ok: true; readonly program: Program; readonly locuri: readonly LocOcolit[]; readonly ramase: readonly Coliziune[] } | { readonly ok: false; readonly motiv: string } {
  const freze = frezeColiziune(doc);
  const o = ocoleste({ foaie: stoc, program, freze, masina, operatii: operatiiOcolite(doc, regim) });
  if (!o.ok) return { ok: false, motiv: `ocolirea: ${o.motiv}` };
  const j = judecaColiziunea({ foaie: stoc, program: o.program, freze, masina, ...(o.fereastra ? { fereastra: o.fereastra } : {}) });
  if (!j.judecata) return { ok: false, motiv: `ocolirea: programul ocolit nu se poate judeca (${j.motiv})` };
  const treiD = operatii3D(doc);
  const ramase = j.atingeri.filter((a) => a.maxima.lipsa > 1e-6)
    .map((a) => ({ ...a, treiD: a.operatie !== undefined && treiD.has(a.operatie) }));
  const r3 = ramase.find((c) => c.treiD);
  if (r3) return { ok: false, motiv: `ocolirea n-a ajuns: pe ${r3.operatie ?? '?'}, ${r3.parte} tot atinge, cu ${r3.maxima.lipsa.toFixed(3)} mm` };
  return { ok: true, program: o.program, locuri: o.locuri, ramase };
}

/** Confirmarea „Exportă oricum” trece doar pe exact atingerile calculate acum (aceleași locuri, aceleași lipsuri). */
const aceleasiColiziuni = (a: readonly Coliziune[] | undefined, b: readonly Coliziune[]): boolean => a !== undefined && JSON.stringify(a) === JSON.stringify(b);
/** Buclele decupării fără urechi confirmate de om (felia 20.2↑a-4): exact cele calculate acum. */
const aceleasiFaraUrechi = (a: readonly DecupareFaraUrechi[] | undefined, b: readonly DecupareFaraUrechi[]): boolean => a !== undefined && JSON.stringify(a) === JSON.stringify(b);

/**
 * Numele fișierului unui dop (ADR 0170 §3): al programului foii, cu `-dop-<N>` după origine (`cncvs2-stanga-jos-dop-1.nc`,
 * pe sculă `cncvs2-stanga-jos-dop-1-2-T2.nc`); pe un controler cu nume scurte (FAT, 8 caractere), `DOP<N>` sau `D<N>…`.
 */
export function numeFisierDop(nume: string, k: number, scurt: boolean): string {
  if (scurt) return nume.startsWith('CNCVS2.') ? `DOP${k + 1}${nume.slice('CNCVS2'.length)}` : `D${k + 1}${nume.slice(2)}`;
  // `cncvs2-<origine>` (un colț are și el o liniuță, `stanga-jos`; centrul nu), apoi extensia sau `-<ordinea>-T<n>.<ext>`.
  const m = /^(cncvs2-(?:[a-z]+-[a-z]+|centru))(.*)$/.exec(nume);
  return m ? `${m[1]}-dop-${k + 1}${m[2]}` : `dop-${k + 1}-${nume}`;
}

/**
 * Are documentul urechi „unde ține” (ADR 0211, b)? Atunci programul foii se calculează în două treceri. Și o decupare 3D cu
 * urechi (ADR 0352 §3, felia 20.2↑a-3): urechile ei sunt mereu „unde ține”.
 */
function cuUrechiLemn(doc: Document): boolean {
  return doc.piese.some((p) => {
    if (p.operatii.some((o) => o.urechi?.mod === 'lemn')) return true;
    if (!p.operatii.some((o) => o.urechi && o.tip === 'profil')) return false;
    const trei = noduri3d(p.radacina);
    return trei.size > 0 && p.operatii.some((o) => o.urechi && eDecupare3d(o, trei));
  });
}

/**
 * Programul foii (ADR 0211, b; felia 11.3↑e). Fără urechi „unde ține”, `programDinDocument`, neschimbat. Cu ele, în două treceri:
 * întâi cu operațiile „unde ține” tăiate fără urechi; fundul foii la capătul acestui program (mutările care ajung la fața de jos,
 * apoi umplerea din marginea foii, ca la proba urechilor) spune unde e lemn de care să țină; apoi programul cu urechile puse
 * acolo. Exportul, traseul și vederea 3D trec pe aici, deci arată aceleași urechi; supracursa și bifa „prin foaie” nu mută fundul
 * (o tăietură prin foaie rămâne prin foaie).
 */
export function programFoii(
  doc: Document, regim: Regim = REGIM_IMPLICIT, supracursa = 0, prinFoaie = false, reliefuri?: ResurseRelief, cote?: CoteRelief,
): RezultatJob {
  if (!cuUrechiLemn(doc)) return programDinDocument(doc, regim, supracursa, prinFoaie, undefined, reliefuri, cote);
  const foaie = doc.foi[0];
  if (!foaie) return { ok: false, motiv: 'documentul n-are foaie' };
  const fara = programDinDocument(doc, regim, supracursa, prinFoaie, 'fara', reliefuri, cote);
  if (!fara.ok) return fara;
  const s = pregatesteProgram(fara.program, 0);
  if (!s.ok) return { ok: false, motiv: `urechile „unde ține”: ${s.motiv}` };
  const fund = fundFoii(foaie.stoc, [{ scula: s.scula, mutari: s.mutari }, ...(s.apoi ?? [])]);
  return programDinDocument(doc, regim, supracursa, prinFoaie, fund, reliefuri, cote);
}

/**
 * Proba urechilor (ADR 0210, felia 11.3↑c): părțile foii tăiate prin ea de un profil exterior cu urechi, judecate pe programul
 * exportat (mutările simulării, înainte să plece spre firul principal). Fără astfel de părți, nimic de calculat; un program pe
 * care simularea îl refuză (o spune ea) nu se judecă.
 */
function desprinseFoii(doc: Document, simulare: ProgramSimulat, reliefuri?: ResurseRelief): ParteDesprinsa[] {
  const foaie = doc.foi[0];
  if (!foaie || !simulare.ok) return [];
  const parti = partiCuUrechi(doc, reliefuri);
  if (parti.length === 0) return [];
  const r = partiDesprinse({
    foaie: foaie.stoc, grupuri: [{ scula: simulare.scula, mutari: simulare.mutari }, ...(simulare.apoi ?? [])], parti: parti.map((x) => x.poligon),
  });
  return r.desprinse.flatMap((k) => {
    const x = parti[k];
    return x ? [{ instanta: x.instanta, element: x.element, operatie: x.operatie, x: x.x, y: x.y }] : [];
  });
}

/**
 * Dopurile incrustațiilor foii (ADR 0170, ADR 0171), câte unul pe regiune: întâi cele în V, apoi cele cu pereți drepți; numerele
 * fișierelor exportului și „Dopul N” din vederea 3D (ADR 0178) le urmează. Decupările lor trec de placă cu `supracursa`
 * (ADR 0176). O singură funcție, a exportului și a vederii 3D; sau motivul primului dop care nu se poate tăia.
 */
export function dopurileFoii(
  doc: Document, supracursa: number, regim: Regim = REGIM_IMPLICIT,
): { readonly ok: true; readonly dopuri: readonly DopCalculat[] } | { readonly ok: false; readonly motiv: string } {
  const inV = programeDopuri(doc, regim, supracursa);
  if (!inV.ok) return inV;
  const drepte = programeDopuriDrepte(doc, regim, supracursa);
  if (!drepte.ok) return drepte;
  return { ok: true, dopuri: [...inV.dopuri, ...drepte.dopuri] };
}

/** Exportul propriu-zis: documentul → profilele → IR → postul ales (ADR 0083) → octeții cu SHA-256. */
export async function calculeazaExportul(doc: Document, p: ParametriExport, reliefuri?: ResurseRelief, cote?: CoteRelief): Promise<RaspunsExport> {
  const foaie = doc.foi[0];
  if (!foaie) return { ok: false, motiv: 'documentul n-are foaie' };
  // Z-ul sigur și parcarea (ADR 0291 §3, felia 28.8↑p): setările aplicației; fără ele, regimul și finalul de dinainte.
  const aer = motivMiscariAer(p.zSigur, p.parcare);
  if (aer) return { ok: false, motiv: aer };
  const regim: Regim = {
    ...REGIM_IMPLICIT, ...(p.zSigur !== undefined ? { zSigur: p.zSigur } : {}),
    // Banca de burghie (ADR 0309 §5): doar pe programul foii; dopurile își au fișierele lor, fără ea.
    ...(p.banca?.pornita ? { banca: p.banca } : {}),
  };
  const parcare = p.parcare ? { parcare: { x: p.parcare.x, y: p.parcare.y } } : {};
  const job = programFoii(doc, regim, p.supracursa ?? 0, p.prinFoaie === true, reliefuri, cote);
  if (!job.ok) return job;
  // O decupare 3D fără nicio ureche (ADR 0352 §3, felia 20.2↑a-4): piesa liberă pe un model poate lovi freza, deci exportul
  // cere confirmarea omului, pe exact lista asta (abatere de la ADR 0211 b, unde zero urechi trec doar cu avertismentul).
  if (job.faraUrechi && job.faraUrechi.length > 0 && !aceleasiFaraUrechi(p.confirmareFaraUrechi, job.faraUrechi)) {
    return { ok: false, motiv: 'o decupare 3D a rămas fără nicio ureche: exportul cere confirmarea ta', faraUrechi: job.faraUrechi };
  }
  const iesire = iesireDinFoaie(job.program, foaie.stoc);
  if (iesire) {
    const { stanga, dreapta, jos, sus } = iesire.depasire;
    // Plafonul pe artefact (T23): o ieșire cât încă o foaie maximă e o greșeală de poziție, nu o intenție.
    if (Math.max(stanga, dreapta, jos, sus) > PLAFON.latura) {
      return { ok: false, motiv: `freza iese din foaie cu peste ${PLAFON.latura} mm` };
    }
    if (!aceeasiIesire(p.confirmareIesire, iesire)) {
      return { ok: false, motiv: 'freza iese din foaie: exportul cere confirmarea ta', cereConfirmare: iesire };
    }
  }
  // Coada, mandrina, motorul (ADR 0392 §3): refuz; pe 2D, „Exportă oricum” cu aceeași listă. Programul nu se schimbă.
  const { judecata, atingeri: coliziuni } = coliziuniFoii(doc, job.program, foaie.stoc, p.masina);
  // Fără judecata exactă (fără mașină în cerere, sau un program pe care simularea nu-l primește), tăișul operațiilor 3D scutite
  // de el (ADR 0392 §5) se judecă ca azi: nimic nu trece nejudecat (felia 21.A↑c-3).
  if (!judecata && operatiiTaisExact(doc).size > 0) {
    const peste = refuzTais(job.program, frezeDocument(doc));
    if (peste) return { ok: false, motiv: peste };
  }
  // „Ocolește (lasă lemn)” (ADR 0395 §4): doar pe exact lista văzută și doar cu o atingere pe relief sau pe model; după ea,
  // judecata e a programului ocolit, iar atingerile 2D rămase se confirmă pe lista lor nouă.
  let program = job.program;
  let ramase = coliziuni;
  let ocolite: readonly LocOcolit[] = [];
  if (p.masina && coliziuni.some((c) => c.treiD) && aceleasiColiziuni(p.ocolire, coliziuni)) {
    const o = ocolesteFoaia(doc, job.program, foaie.stoc, p.masina, regim);
    if (!o.ok) return o;
    program = o.program;
    ramase = o.ramase;
    ocolite = o.locuri;
  }
  if (ramase.length > 0) {
    const confirmabil = ramase.every((c) => !c.treiD);
    if (!confirmabil || !aceleasiColiziuni(p.confirmareColiziuni, ramase)) {
      return {
        ok: false, motiv: 'coada, mandrina sau motorul ar atinge lemnul', coliziuni: ramase, confirmabil,
        ...(ocolite.length > 0 ? { ocolita: true } : {}),
      };
    }
  }
  const contract = CONTRACTE[p.post ?? 'grbl-11'];
  const maximOcolit = ocolite.reduce((m, l) => Math.max(m, l.ridicare), 0);
  const e = await exporta(program, { foaie: foaie.stoc, origine: p.origine, z0: p.z0 }, contract, {
    asteptareAx: ASTEPTARE_AX, unitati: p.unitati ?? 'mm', ...(p.strategieScula ? { strategieScula: p.strategieScula } : {}),
    ...(iesire ? { iesireConfirmata: iesire.depasire } : {}), ...parcare,
    ...(ocolite.length > 0 ? { ocolire: { locuri: ocolite.length, maxim: maximOcolit } } : {}),
  });
  if (!e.ok) return e;
  // Dopurile incrustațiilor (ADR 0170 §3): câte un program pe semifabricatul lui, cu originea în colțul ales și Z0 mereu pe fața
  // lui. Fața se coboară până dincolo de marginea semifabricatului (în aer), deci ieșirea e a construcției, scrisă în program.
  // Decupările lor trec de placă cu aceeași supracursă ca foaia (ADR 0176).
  const { banca: _banca, ...regimDopuri } = regim;
  void _banca;
  const calculate = dopurileFoii(doc, p.supracursa ?? 0, regimDopuri);
  if (!calculate.ok) return calculate;
  const dopuri: DopExportat[] = [];
  for (const [k, d] of calculate.dopuri.entries()) {
    const semifabricat = { latime: d.semifabricat.latime, inaltime: d.semifabricat.inaltime, grosime: d.semifabricat.grosimeMinima };
    const iesireDop = iesireDinFoaie(d.program, semifabricat);
    const ed = await exporta(d.program, { foaie: semifabricat, origine: p.origine, z0: 'sus' }, contract, {
      asteptareAx: ASTEPTARE_AX, unitati: p.unitati ?? 'mm', ...(p.strategieScula ? { strategieScula: p.strategieScula } : {}),
      ...(iesireDop ? { iesireConfirmata: iesireDop.depasire } : {}), ...parcare,
    });
    if (!ed.ok) return { ok: false, motiv: `dopul ${k + 1} (${d.element}): ${ed.motiv}` };
    const fisiere = ed.fisiere.map((f) => ({ ...f, nume: numeFisierDop(f.nume, k, contract.numeScurt === true) }));
    // Rezumatul dopului (fișa de lucru, ADR 0293, felia 28.8↑z): ca al foii, pe octeții programului lui; dopurile n-au bancă.
    const rezumat = ed.fisiere.length > 1
      ? unesteRezumate(ed.fisiere.map((f) => rezumatJob(f, f.scula ? [f.scula] : sculeProgram(d.program), p.setariMasina, [], contract)))
      : rezumatJob(ed.exportat, sculeProgram(d.program), p.setariMasina, [], contract);
    dopuri.push({ element: d.element, program: ed.exportat, fisiere, semifabricat: d.semifabricat, rezumat });
  }
  const { latime, inaltime, grosime } = foaie.stoc;
  // Simularea, rezumatul și proba urechilor sunt ale programului scris (cel ocolit, cu lemnul lăsat, ADR 0395 §5).
  const simulare = pregatesteProgram(program, 0);
  return {
    ok: true, program: e.exportat, fisiere: e.fisiere, dopuri, sender: contract.senderAplicatie,
    avertismente: [...job.avertismente, ...calculate.dopuri.flatMap((d) => d.avertismente)],
    // Cu fișiere separate, fiecare are scula lui; altfel, sculele programului, în ordinea în care se montează.
    rezumat: e.fisiere.length > 1
      ? unesteRezumate(e.fisiere.map((f) => rezumatJob(f, f.scula ? [f.scula] : sculeProgram(program), p.setariMasina, coduriBanca(program), contract)))
      : rezumatJob(e.exportat, sculeProgram(program), p.setariMasina, coduriBanca(program), contract),
    // Simularea (ADR 0047 §5) pornește pe firul principal după descărcare; mutările ei, de aici: IR-ul rămâne în worker.
    simulare, foaie: { latime, inaltime, grosime }, desprinse: desprinseFoii(doc, simulare, reliefuri),
    ...(ocolite.length > 0 ? { ocolite } : {}),
  };
}

/**
 * Programul documentului pentru traseu (ADR 0038 §2): CAM-ul cu regimul implicit și fără supracursă, împachetat pentru
 * firul principal. Timpul jobului de lângă traseu (ADR 0046 §8) e o cerere separată (`timp`): traseul nu-l așteaptă.
 */
export function calculeazaTraseul(doc: Document, reliefuri?: ResurseRelief, cote?: CoteRelief): RaspunsTraseu {
  const r = programFoii(doc, REGIM_IMPLICIT, 0, false, reliefuri, cote);
  return r.ok ? { ok: true, program: impacheteaza(r.program), ...(r.urechiLemn ? { urechiLemn: r.urechiLemn } : {}) } : { ok: false, motiv: r.motiv };
}

/**
 * Programul pentru vederea 3D (ADR 0057 §1): același CAM ca traseul și exportul (fără supracursă), apoi mutările nucleului,
 * cu fața la Z 0. Fără `dop`, al foii; cu el, al dopului cu acel număr (de la 0), pe semifabricatul lui, cu fundul la grosimea
 * lui cea mai mică (ADR 0178). Oricum, lista dopurilor foii (elementul și semifabricatul fiecăruia), sau de ce nu se pot tăia:
 * un dop refuzat nu oprește foaia.
 */
export function calculeazaSimularea(doc: Document, dop?: number, reliefuri?: ResurseRelief, cote?: CoteRelief): RaspunsSimulare {
  const foaie = doc.foi[0];
  if (!foaie) return { ok: false, motiv: 'documentul n-are foaie' };
  const d = dopurileFoii(doc, 0);
  const cuDopuri = d.ok
    ? { dopuri: d.dopuri.map((x) => ({ element: x.element, semifabricat: x.semifabricat })) }
    : { dopuri: [], motivDopuri: d.motiv };
  if (dop === undefined) {
    const job = programFoii(doc, REGIM_IMPLICIT, 0, false, reliefuri, cote);
    if (!job.ok) return { ok: false, motiv: job.motiv };
    const p = pregatesteProgram(job.program, 0);
    if (!p.ok) return { ok: false, motiv: p.motiv };
    return { ok: true, foaie: { latime: foaie.stoc.latime, inaltime: foaie.stoc.inaltime, grosime: foaie.stoc.grosime }, simulare: p, ...cuDopuri };
  }
  if (!d.ok) return { ok: false, motiv: d.motiv };
  const x = d.dopuri[dop];
  if (!x) return { ok: false, motiv: `dopul ${dop + 1} nu mai e în document` };
  const p = pregatesteProgram(x.program, 0);
  if (!p.ok) return { ok: false, motiv: `dopul ${dop + 1}: ${p.motiv}` };
  const s = x.semifabricat;
  return { ok: true, foaie: { latime: s.latime, inaltime: s.inaltime, grosime: s.grosimeMinima }, simulare: p, ...cuDopuri };
}

/**
 * „Împreună (secțiunea)” (ADR 0179): dopul cu numărul `dop` (de la 0) întors în locașul lui, pe programele simulării (fără
 * supracursă, ca vederea 3D): locașul din programul foii, dopul din al lui. Dopul în V, cu `potrivireaV`; cel cu pereți drepți
 * (felia 12.1↑e-3), cu `potrivireaDreapta`; cel în trepte (felia 12.1↑e-4), cu `potrivireaTrepte`.
 */
export function calculeazaPotrivirea(doc: Document, dop: number, reliefuri?: ResurseRelief, cote?: CoteRelief): RaspunsPotrivire {
  const d = dopurileFoii(doc, 0);
  if (!d.ok) return { ok: false, motiv: d.motiv };
  const x = d.dopuri[dop];
  if (!x) return { ok: false, motiv: `dopul ${dop + 1} nu mai e în document` };
  // Programul foii, ca vederea 3D: cu urechi „unde ține” pe foaie (ADR 0211, b), în două treceri.
  const job = programFoii(doc, REGIM_IMPLICIT, 0, false, reliefuri, cote);
  if (!job.ok) return { ok: false, motiv: job.motiv };
  const locas = pregatesteProgram(job.program, 0);
  if (!locas.ok) return { ok: false, motiv: locas.motiv };
  const p = pregatesteProgram(x.program, 0);
  if (!p.ok) return { ok: false, motiv: `dopul ${dop + 1}: ${p.motiv}` };
  const grosimeDop = x.semifabricat.grosimeMinima;
  return {
    ok: true,
    potrivire: x.potrivire.fel === 'v' ? potrivireaV(locas, p, { ...x.potrivire, grosimeDop })
      : x.potrivire.fel === 'drept' ? potrivireaDreapta(locas, p, { ...x.potrivire, grosimeDop })
        : potrivireaTrepte(locas, p, { ...x.potrivire, grosimeDop }),
  };
}

/** Răspunsul unei cereri, cu tablourile lui de transferat (ADR 0014). */
export type RaspunsCalcul = {
  readonly raspuns: RaspunsExport | RaspunsTraseu | RaspunsSimulare | RaspunsPotrivire | RezumatJob | VerificarePanou | RezultatReparare | RezultatTaiere | RezultatConversie | RezultatGuillocheSelectie | RezultatLegare | RezultatBoolean | RezultatChenarSelectie | RezultatIncrucisariPiesei
    | RaspunsCotePlan | Float64Array[] | RezultatFeliiLaser | Float32Array<ArrayBuffer>;
  readonly transfer: ArrayBuffer[];
};

/**
 * Planul cotelor (felia 18.1↑h-8): loturile operațiilor reliefului de pe foaie, în cel mult `fire` pe relief, ca cereri de sine
 * stătătoare (`CerereCote`), după cheia operației. Bazinul le trimite la workere (`cote`), apoi dă cotele programului.
 */
export function planulCotelor(doc: Document, fire: number, reliefuri?: ResurseRelief): RaspunsCotePlan {
  return { loturi: planuriRelief(doc, reliefuri).map(({ cheie, plan }) => ({ cheie, cereri: loturiCote(plan, fire) })) };
}

/** Tablourile unei cereri de cote (punctele și rândurile de relief), de transferat. */
export function transferabileCote(c: CerereCote): ArrayBuffer[] {
  return [...c.x, ...c.y, ...c.reliefuri.map((r) => r.z)].filter((v): v is Float64Array => v instanceof Float64Array).map((v) => v.buffer as ArrayBuffer);
}

/** Cotele programului, din răspunsurile loturilor (în ordinea lor), după cheia operației. */
export function coteDinLoturi(loturi: readonly { readonly cheie: string; readonly z: readonly (readonly Float64Array[])[] }[]): CoteRelief {
  return new Map(loturi.map(({ cheie, z }) => [cheie, z.flat()]));
}

export async function raspunde(c: CerereCam): Promise<RaspunsCalcul> {
  switch (c.fel) {
    case 'export': {
      const r = await calculeazaExportul(c.document, c.parametri, c.reliefuri, c.cote);
      return { raspuns: r, transfer: r.ok ? deTransferat([r.program.octeti, ...r.fisiere.map((f) => f.octeti), ...r.dopuri.flatMap((d) => [d.program.octeti, ...d.fisiere.map((f) => f.octeti)]), ...vederiSimulare(r.simulare)]) : [] };
    }
    case 'traseu': {
      const r = calculeazaTraseul(c.document, c.reliefuri, c.cote);
      return { raspuns: r, transfer: r.ok ? transferabileProgram(r.program) : [] };
    }
    case 'simulare': {
      const r = calculeazaSimularea(c.document, c.dop, c.reliefuri, c.cote);
      return { raspuns: r, transfer: r.ok ? deTransferat(vederiSimulare(r.simulare)) : [] };
    }
    case 'potrivire': {
      const r = calculeazaPotrivirea(c.document, c.dop, c.reliefuri, c.cote);
      return { raspuns: r, transfer: r.ok ? deTransferat([r.potrivire.sectiune.placa, r.potrivire.sectiune.dop]) : [] };
    }
    case 'timp':
      return { raspuns: rezumatTraseu(despacheteaza(c.program), c.foaie, c.setari), transfer: [] };
    case 'verificare':
      return { raspuns: verificaPentruPanou(c.document, c.optiuni, c.indexFoaie ?? 0), transfer: [] };
    case 'reparare':
      return { raspuns: repara(c.document, c.cerere, c.optiuni, c.indexFoaie ?? 0), transfer: [] };
    case 'taiere':
      return { raspuns: taie(c.document, c.cerere, c.indexFoaie ?? 0), transfer: [] };
    case 'panouri':
      return { raspuns: taieInPanouri(c.document, c.cerere, c.indexFoaie ?? 0), transfer: [] };
    case 'conversie':
      return { raspuns: converteste(c.document, c.cerere, c.indexFoaie ?? 0), transfer: [] };
    case 'legare':
      return { raspuns: leagaCaile(c.document, c.cerere, c.optiuni, c.indexFoaie ?? 0), transfer: [] };
    case 'boolean':
      return { raspuns: booleanSelectie(c.document, c.indexFoaie ?? 0, c.selectie, c.op), transfer: [] };
    case 'chenar':
      return { raspuns: chenarSelectie(c.document, c.indexFoaie ?? 0, c.selectie, c.optiuni), transfer: [] };
    case 'guilloche':
      return { raspuns: guillocheSelectie(c.document, c.indexFoaie ?? 0, c.selectie, c.optiuni), transfer: [] };
    case 'incrucisari':
      return { raspuns: incrucisariPiesei(c.document, c.cerere, c.indexFoaie ?? 0), transfer: [] };
    case 'felii-laser':
      return { raspuns: feliiLaserFoaie(c.document, c.reliefuri, c.pas), transfer: [] };
    case 'cote-plan': {
      const r = planulCotelor(c.document, c.fire, c.reliefuri);
      return { raspuns: r, transfer: r.loturi.flatMap((l) => l.cereri.flatMap(transferabileCote)) };
    }
    case 'cote': {
      const z = cotePuncte(c.cerere);
      return { raspuns: z, transfer: z.map((v) => v.buffer as ArrayBuffer) };
    }
    case 'neajuns': {
      const v = restMinim(c);
      return { raspuns: v, transfer: [v.buffer] };
    }
  }
}
