import type { Document, Instanta, Piesa } from './document.ts';
import { indexFoaie, inregistreazaDegruparea, type Comanda } from './jurnal.ts';

/**
 * Aplicarea degrupării și a regrupării în jurnal (ADR 0103, 0130). Stă aici, nu în `jurnal.ts`, ca să nu intre în pachetul de
 * pornire (ADR 0254 §1, felia 28.2↑-0: locul făcut pentru Clasic): o astfel de comandă se naște doar în calculul acțiunilor,
 * în tăiere sau în panouri, care aduc modulul ăsta și îl înregistrează în jurnal la încărcare.
 */

/** Lista cu fiecare element din `inlocuite` pus în locul lui (degrupat: părțile; regrupat: grupul la prima parte, nimic la rest). */
function inlocuieste<T extends { readonly id: string }>(lista: readonly T[], inlocuite: ReadonlyMap<string, readonly T[]>, lipsa: (n: number) => string): T[] {
  let gasite = 0;
  const rez = lista.flatMap((x) => {
    const noi = inlocuite.get(x.id);
    if (!noi) return [x];
    gasite++;
    return noi;
  });
  if (gasite !== inlocuite.size) throw new Error(lipsa(inlocuite.size - gasite));
  return rez;
}

/**
 * Degruparea cu locuri, inversa unei grupări (ADR 0130): grupurile (`scoase`) pleacă, iar fiecare parte ajunge exact la
 * indicele ei din lista de după (`locuri`), într-o trecere; celelalte își păstrează ordinea.
 */
function laLocuri<T extends { readonly id: string }>(lista: readonly T[], scoase: ReadonlyMap<string, unknown>, locuri: ReadonlyMap<number, T>, ce: string, lipsa: (n: number) => string): T[] {
  const rest = lista.filter((x) => !scoase.has(x.id));
  if (lista.length - rest.length !== scoase.size) throw new Error(lipsa(scoase.size - (lista.length - rest.length)));
  const n = rest.length + locuri.size;
  for (const k of locuri.keys()) if (!(Number.isInteger(k) && k >= 0 && k < n)) throw new Error(`degrupeaza: locul ${k} e în afara listei de ${ce} (${n})`);
  const rez: T[] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const x = locuri.get(k) ?? rest[j++];
    if (!x) throw new Error(`degrupeaza: locul ${k} din lista de ${ce} n-are ce primi`);
    rez.push(x);
  }
  return rez;
}

/**
 * Degruparea și inversa ei (ADR 0103), într-o trecere: fiecare instanță veche își lasă locul părților (regrupat: prima parte,
 * instanței vechi; celelalte pleacă), la fel piesele. Cu locurile părților (gruparea, ADR 0130), regruparea cere fiecare
 * parte la locul scris, iar degruparea le pune înapoi acolo. Totul trebuie să fie unde spune comanda, iar după ea fiecare
 * instanță, de pe orice foaie, trimite la o piesă care există și niciun id nu se repetă.
 */
function aplicaDegrupare(doc: Document, c: Extract<Comanda, { readonly tip: 'degrupeaza' | 'regrupeaza' }>): Document {
  const fi = indexFoaie(doc, c.foaie);
  const foaie = doc.foi[fi];
  if (!foaie) throw new Error(`foaia ${c.foaie} nu există`);
  const cuLocuri = c.degrupate.filter((d) => d.locuri).length;
  if (cuLocuri > 0 && cuLocuri < c.degrupate.length) throw new Error(`${c.tip}: locurile părților sunt doar la unele instanțe ale comenzii`);
  const instante = new Map<string, readonly Instanta[]>();
  const piese = new Map<string, readonly Piesa[]>();
  const locInstante = new Map<number, Instanta>();
  const locPiese = new Map<number, Piesa>();
  for (const d of c.degrupate) {
    if (d.parti.length === 0) throw new Error(`instanța ${d.instanta.id} n-are părți`);
    const { locuri } = d;
    if (locuri) {
      if (locuri.instante.length !== d.parti.length || locuri.piese.length !== d.parti.length) {
        throw new Error(`${c.tip}: fiecare parte a instanței ${d.instanta.id} cere câte un loc`);
      }
      d.parti.forEach((x, k) => {
        const li = locuri.instante[k] ?? -1, lp = locuri.piese[k] ?? -1;
        if (locInstante.has(li)) throw new Error(`${c.tip}: locul ${li} din lista instanțelor se repetă`);
        if (locPiese.has(lp)) throw new Error(`${c.tip}: locul ${lp} din lista pieselor se repetă`);
        locInstante.set(li, x.instanta);
        locPiese.set(lp, x.piesa);
      });
    }
    if (c.tip === 'degrupeaza') {
      instante.set(d.instanta.id, d.parti.map((x) => x.instanta));
      piese.set(d.piesa.id, d.parti.map((x) => x.piesa));
    } else {
      d.parti.forEach((x, k) => {
        instante.set(x.instanta.id, k === 0 ? [d.instanta] : []);
        piese.set(x.piesa.id, k === 0 ? [d.piesa] : []);
      });
    }
  }
  const lipsaInstante = (n: number): string => `${c.tip}: ${n} instanțe lipsesc de pe foaia ${c.foaie}`;
  const lipsaPiese = (n: number): string => `${c.tip}: ${n} piese lipsesc din document`;
  let lista: Instanta[];
  let pieseNoi: Piesa[];
  if (cuLocuri > 0 && c.tip === 'degrupeaza') {
    lista = laLocuri(foaie.instante, instante, locInstante, 'instanțe', lipsaInstante);
    pieseNoi = laLocuri(doc.piese, piese, locPiese, 'piese', lipsaPiese);
  } else {
    // Regrupat cu locuri: fiecare parte trebuie să fie unde a scris-o gruparea, altfel anularea n-ar pune-o înapoi acolo.
    for (const [k, x] of locInstante) if (foaie.instante[k]?.id !== x.id) throw new Error(`regrupeaza: instanța ${x.id} nu stă la locul ${k}`);
    for (const [k, x] of locPiese) if (doc.piese[k]?.id !== x.id) throw new Error(`regrupeaza: piesa ${x.id} nu stă la locul ${k}`);
    lista = inlocuieste(foaie.instante, instante, lipsaInstante);
    pieseNoi = inlocuieste(doc.piese, piese, lipsaPiese);
  }
  const foi = [...doc.foi];
  foi[fi] = { ...foaie, instante: lista };
  const idPiese = new Set(pieseNoi.map((p) => p.id));
  if (idPiese.size !== pieseNoi.length) throw new Error(`${c.tip}: un id de piesă s-ar repeta`);
  const idInstante = new Set<string>();
  for (const f of foi) {
    for (const i of f.instante) {
      if (idInstante.has(i.id)) throw new Error(`${c.tip}: instanța ${i.id} s-ar repeta`);
      idInstante.add(i.id);
      if (!idPiese.has(i.piesa)) throw new Error(`${c.tip}: instanța ${i.id} ar trimite la piesa lipsă ${i.piesa}`);
    }
  }
  return { ...doc, piese: pieseNoi, foi };
}

inregistreazaDegruparea(aplicaDegrupare);
