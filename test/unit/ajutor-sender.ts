/**
 * Senderul legat de emulator, pentru probe (ADR 0080): acțiunile `scrie` ajung la emulator, liniile lui se întorc ca evenimente
 * `primit`, ceasul cere rapoarte (`tic`), iar evenimentele programate (comenzile omului, întâmplările emulatorului) vin la timpul
 * lor. Ce scrie senderul și ce primește emulatorul se numără separat (regula 10).
 */
import { EmulatorGrbl } from '../../src/machine/emulator.ts';
import { pas, refuzStart, type Actiune, type Eveniment, type Faza, type StareFlux } from '../../src/machine/flux.ts';
import type { Ceas } from '../../src/machine/sesiune.ts';
import { barieraLinie, costLinie, textLinie, type Bariera, type ProgramIncarcat } from '../../src/machine/program.ts';

export type Programat =
  | { readonly la: number; readonly e: Eveniment }
  | { readonly la: number; readonly emulator: (e: EmulatorGrbl) => void };

export type Rulare = {
  readonly stare: StareFlux;
  readonly actiuni: readonly Actiune[];
  readonly timp: number;
  /** Cea mai mare sumă ținută de sender. */
  readonly sumaMaxima: number;
  /** Fazele prin care a trecut, în ordine (fără repetări alăturate). */
  readonly faze: readonly Faza[];
};

export function ruleaza(emu: EmulatorGrbl, s0: StareFlux, opt: {
  readonly evenimente?: readonly Programat[];
  readonly tic?: number;
  readonly pasMs?: number;
  readonly pana?: (s: StareFlux) => boolean;
  readonly timpMaxim?: number;
} = {}): Rulare {
  const tic = opt.tic ?? 50, pasMs = opt.pasMs ?? 1, timpMaxim = opt.timpMaxim ?? 1e7;
  const pana = opt.pana ?? ((s: StareFlux) => s.faza === 'terminat' || s.faza === 'pierdut');
  const de = [...(opt.evenimente ?? [])].sort((a, b) => a.la - b.la);
  let s = s0, t = 0, sumaMaxima = 0;
  const actiuni: Actiune[] = [];
  const faze: Faza[] = [s.faza];
  const aplica = (r: { readonly stare: StareFlux; readonly actiuni: readonly Actiune[] }): void => {
    s = r.stare;
    sumaMaxima = Math.max(sumaMaxima, s.suma);
    if (faze.at(-1) !== s.faza) faze.push(s.faza);
    for (const a of r.actiuni) {
      if (a.tip === 'scrie') emu.scrie(a.octeti);
      else actiuni.push(a);
    }
  };
  const citeste = (): void => {
    for (let l = emu.citeste(); l.length > 0; l = emu.citeste()) for (const linie of l) aplica(pas(s, { tip: 'primit', linie }));
  };
  for (;;) {
    while (de.length > 0 && (de[0]?.la ?? Infinity) <= t) {
      const x = de.shift();
      if (!x) break;
      if ('e' in x) aplica(pas(s, x.e));
      else x.emulator(emu);
      citeste();
    }
    if (t % tic === 0) aplica(pas(s, { tip: 'tic' }));
    citeste();
    if (de.length === 0 && pana(s)) break;
    if (t >= timpMaxim) break;
    emu.timp(pasMs);
    t += pasMs;
    citeste();
  }
  return { stare: s, actiuni, timp: t, sumaMaxima, faze };
}

/** Octeții primiți de emulator, fără cei de timp real ai sesiunii (`?`, `!`, `~`, Ctrl-X, 0x85). */
export function primitiFaraTimpReal(emu: EmulatorGrbl): string {
  return emu.transcriere().filter((x) => x.dir === 'in').map((x) => x.text).join('').replace(/[?!~\x18\x85]/g, '');
}

export const octeti = (text: string): Uint8Array => Uint8Array.from(text, (c) => c.charCodeAt(0));

/** Liniile unui program încărcat, desfăcute (doar în probe și pe programe mici: în aplicație se citesc pe loc, felia 18.1↑h-16). */
export function liniiIncarcate(p: ProgramIncarcat): { readonly index: number; readonly text: string; readonly cost: number; readonly bariera: readonly Bariera[] | null }[] {
  return Array.from({ length: p.numar }, (_, i) => ({ index: i, text: textLinie(p, i), cost: costLinie(p, i), bariera: barieraLinie(p, i) }));
}

/** Un program de `n` linii „G1 X1”, fără bariere, pentru probele care au nevoie doar de numărul liniilor. */
export function programDeLinii(n: number, sha256 = '0'.repeat(64)): ProgramIncarcat {
  const octeti = new Uint8Array(6 * n);
  const inceputuri = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) { octeti.set([71, 49, 32, 88, 49, 10], 6 * i); inceputuri[i + 1] = 6 * (i + 1); }
  return { octeti, sha256, numar: n, inceputuri, bariere: new Map(), axPornit: new Set(), wcs: 'G54' };
}

/** Un ceas fals: timerele pornesc doar la `avanseaza`, iar între ele se golesc promisiunile (scrierile sesiunii). */
export class CeasFals implements Ceas {
  t = 0;
  private urm = 1;
  private timere: { id: number; la: number; perioada: number | null; f: () => void }[] = [];
  readonly setInterval = (f: () => void, ms: number): number => { const id = this.urm++; this.timere.push({ id, la: this.t + ms, perioada: ms, f }); return id; };
  readonly setTimeout = (f: () => void, ms: number): number => { const id = this.urm++; this.timere.push({ id, la: this.t + ms, perioada: null, f }); return id; };
  readonly clearInterval = (id: unknown): void => { this.timere = this.timere.filter((x) => x.id !== id); };
  async avanseaza(ms: number): Promise<void> {
    const tinta = this.t + ms;
    await golire();
    for (;;) {
      const x = [...this.timere].sort((a, b) => a.la - b.la || a.id - b.id)[0];
      if (!x || x.la > tinta) break;
      this.t = x.la;
      if (x.perioada === null) this.timere = this.timere.filter((y) => y !== x);
      else x.la += x.perioada;
      x.f();
      await golire();
    }
    this.t = tinta;
  }
}
const golire = (): Promise<void> => new Promise((r) => { setImmediate(r); });

/**
 * Pornește programul ca omul, care apasă Pornește abia când butonul e activ: după un Idle venit după ultimul răspuns (regula 12
 * a fluxului; o citire a sesiunii, ca `$G` după legare, îl face vechi). Doar „fara-idle” se așteaptă; alt refuz e o greșeală.
 */
export async function pornesteCandSePoate(
  s: { stare(): { readonly flux: StareFlux }; eveniment(e: Eveniment): void }, ceas: CeasFals, pasMs = 50, maxim = 5000,
): Promise<void> {
  for (let t = 0; ; t += pasMs) {
    const r = refuzStart(s.stare().flux);
    if (r === null) break;
    if (r !== 'fara-idle' || t >= maxim) throw new Error(`pornirea refuzată: ${r} (după ${t} ms)`);
    await ceas.avanseaza(pasMs);
  }
  s.eveniment({ tip: 'start' });
}
