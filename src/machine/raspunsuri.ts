/**
 * Ce trimite controlerul, linie cu linie (ADR 0080, `docs/PORTARE.md` §3.5): `ok`, `error:N`, `ALARM:N`, rapoartele `<…>`,
 * bannerul de pornire, mesajele `[MSG:…]` și datele (`[GC:…]`, `[G54:…]`, `$N=…`). Rapoartele se citesc pe N axe (T22, ADR
 * 0022): `MPos`, `WPos` și `WCO` cu oricâte valori; o poziție necunoscută e `null`, nu un număr.
 */

export type StareMasina = 'Idle' | 'Run' | 'Hold' | 'Jog' | 'Alarm' | 'Door' | 'Check' | 'Home' | 'Sleep';
const STARI: ReadonlySet<string> = new Set(['Idle', 'Run', 'Hold', 'Jog', 'Alarm', 'Door', 'Check', 'Home', 'Sleep']);

/** O poziție, cu cadrul ei: a mașinii (`MPos`) sau de lucru (`WPos`, în WCS-ul activ). */
export type Pozitie = { readonly cadru: 'masina' | 'lucru'; readonly valori: readonly number[] };

export type Raport = {
  readonly stare: StareMasina;
  /** Sub-starea: `Hold:0` (oprit de tot) diferă de `Hold:1` (încă frânează); `Door:0`–`3`. */
  readonly sub: number | null;
  readonly pozitie: Pozitie | null;
  /** Decalajul de lucru (`WCO`), când raportul îl poartă (GRBL îl trimite din când în când). */
  readonly wco: readonly number[] | null;
  /** `Bf`: blocurile libere ale planificatorului și octeții liberi ai bufferului. */
  readonly buffer: { readonly planificator: number; readonly rx: number } | null;
  /** `FS` (sau `F`): avansul și turația de acum. */
  readonly avans: number | null;
  readonly turatie: number | null;
  readonly override: { readonly avans: number; readonly rapid: number; readonly ax: number } | null;
  /**
   * Axul, când raportul îl spune: `A:S` (orar) sau `A:C` (antiorar) dau „pornit”, iar `Ov:` fără `A:` cu ax dă „oprit” (GRBL
   * pune `A:` doar lângă `Ov:`, o dată la 10–20 de rapoarte și imediat după o schimbare). Lipsă: raportul nu spune (felia 3.Bu-10).
   */
  readonly ax?: 'pornit' | 'oprit';
};

export type Raspuns =
  | { readonly tip: 'ok' }
  | { readonly tip: 'eroare'; readonly cod: number }
  | { readonly tip: 'alarma'; readonly cod: number }
  | { readonly tip: 'raport'; readonly raport: Raport }
  | { readonly tip: 'banner'; readonly text: string }
  | { readonly tip: 'mesaj'; readonly text: string }
  | { readonly tip: 'date'; readonly text: string }
  | { readonly tip: 'necunoscut'; readonly text: string };

/** Numerele unui câmp (`1.000,-2.500,0`), sau null dacă unul nu e număr. */
function numere(text: string): number[] | null {
  const v = text.split(',').map((x) => (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(x) ? Number(x) : Number.NaN));
  return v.length > 0 && v.every(Number.isFinite) ? v : null;
}

function raport(interior: string): Raport | null {
  const [cap = '', ...campuri] = interior.split('|');
  const [nume = '', subText] = cap.split(':');
  if (!STARI.has(nume)) return null;
  const sub = subText === undefined ? null : /^\d+$/.test(subText) ? Number(subText) : Number.NaN;
  if (Number.isNaN(sub)) return null;
  let pozitie: Pozitie | null = null, wco: number[] | null = null, buffer: Raport['buffer'] = null;
  let avans: number | null = null, turatie: number | null = null, override: Raport['override'] = null, accesorii: string | null = null;
  for (const c of campuri) {
    const i = c.indexOf(':');
    if (i < 0) return null;
    const cheie = c.slice(0, i), valoare = c.slice(i + 1);
    const n = numere(valoare);
    switch (cheie) {
      case 'MPos': case 'WPos':
        if (!n) return null;
        pozitie = { cadru: cheie === 'MPos' ? 'masina' : 'lucru', valori: n };
        break;
      case 'WCO':
        if (!n) return null;
        wco = n;
        break;
      case 'Bf':
        if (!n || n.length !== 2) return null;
        buffer = { planificator: n[0] ?? 0, rx: n[1] ?? 0 };
        break;
      case 'FS':
        if (!n || n.length !== 2) return null;
        avans = n[0] ?? null; turatie = n[1] ?? null;
        break;
      case 'F':
        if (!n || n.length !== 1) return null;
        avans = n[0] ?? null;
        break;
      case 'Ov':
        if (!n || n.length !== 3) return null;
        override = { avans: n[0] ?? 100, rapid: n[1] ?? 100, ax: n[2] ?? 100 };
        break;
      case 'A':
        accesorii = valoare;
        break;
      // Pinii (`Pn`), linia (`Ln`) și câmpurile altor controlere: citite, nefolosite încă.
      default: break;
    }
  }
  const ax = accesorii !== null && /[SC]/.test(accesorii) ? 'pornit' : override !== null ? 'oprit' : null;
  return { stare: nume as StareMasina, sub, pozitie, wco, buffer, avans, turatie, override, ...(ax ? { ax } : {}) };
}

/** O linie de la controler (fără `\r\n`), clasificată. */
export function citesteRaspuns(linie: string): Raspuns {
  const t = linie.trim();
  if (t === 'ok') return { tip: 'ok' };
  let m = /^error:(\d+)$/.exec(t);
  if (m) return { tip: 'eroare', cod: Number(m[1]) };
  m = /^ALARM:(\d+)$/.exec(t);
  if (m) return { tip: 'alarma', cod: Number(m[1]) };
  if (t.startsWith('<') && t.endsWith('>')) {
    const r = raport(t.slice(1, -1));
    return r ? { tip: 'raport', raport: r } : { tip: 'necunoscut', text: t };
  }
  // grblHAL se prezintă „GrblHAL 1.1f […]” (sau „Grbl 1.1f”, cu compatibilitatea pornită), FluidNC „Grbl 3.9 [FluidNC …]”.
  if (/^Grbl(?:HAL)? \S+/.test(t)) return { tip: 'banner', text: t };
  m = /^\[MSG:(.*)\]$/.exec(t);
  if (m) return { tip: 'mesaj', text: m[1] ?? '' };
  // Setările: `$13=1` (GRBL), dar și cele cu nume ale FluidNC (`$Report/Inches=On`, `$/axes/x/steps_per_mm=80`) și `$N0=…`.
  if (/^\[[A-Z0-9.]+:.*\]$/.test(t) || /^\$\/?[A-Za-z0-9_]+(?:\/[A-Za-z0-9_]+)*=/.test(t)) return { tip: 'date', text: t };
  return { tip: 'necunoscut', text: t };
}

/**
 * Poziția de lucru: din `WPos`, sau din `MPos` minus ultimul `WCO` cunoscut; null când nu se știe (nicio poziție, sau `MPos`
 * fără `WCO`, sau un număr diferit de axe).
 */
export function pozitieDeLucru(r: Raport, wco: readonly number[] | null): Pozitie | null {
  if (!r.pozitie) return null;
  if (r.pozitie.cadru === 'lucru') return r.pozitie;
  const w = r.wco ?? wco;
  if (!w || w.length !== r.pozitie.valori.length) return null;
  return { cadru: 'lucru', valori: r.pozitie.valori.map((v, k) => v - (w[k] ?? 0)) };
}

/** Familia controlerului (tabelul codurilor lui, ADR 0085), după cum se prezintă: bannerul, `[VER:…]` sau `[FIRMWARE:…]` (`$I`). */
export type FamilieControler = 'grbl-11' | 'grblhal' | 'fluidnc';

/** Familia spusă de o linie a controlerului; null dacă linia n-o spune (un `[VER:1.1f…]` poate fi și GRBL, și grblHAL). */
export function familieDinLinie(linie: string): FamilieControler | null {
  const t = linie.trim();
  if (/^GrblHAL \S+/.test(t) || t === '[FIRMWARE:grblHAL]') return 'grblhal';
  if (/^Grbl \S+ \[FluidNC /.test(t) || /^\[VER:[^\]]* FluidNC /.test(t)) return 'fluidnc';
  if (/^Grbl \S+/.test(t)) return 'grbl-11';
  return null;
}

/**
 * Unitatea în care controlerul raportează pozițiile, decalajele, atingerea și avansul (felia 3.Bo, ADR 0152): `$13` la GRBL și
 * grblHAL (0 mm, 1 inch), `$Report/Inches` la FluidNC (On / Off, true / false). Setările mașinii (`$100`…) rămân în mm oricum.
 */
export type UnitatiRaport = 'mm' | 'inch';

/** Unitatea raportării, din liniile unui `$$` sau ale unui `$Report/Inches`; null dacă nu o spun (sau o spun neclar). */
export function unitatiDinSetari(date: readonly string[]): UnitatiRaport | null {
  for (const d of date) {
    const m = /^\$(?:13|report\/inches)=(.*)$/i.exec(d.trim());
    if (!m) continue;
    const v = (m[1] ?? '').trim().toLowerCase();
    if (v === '1' || v === 'on' || v === 'true') return 'inch';
    if (v === '0' || v === 'off' || v === 'false') return 'mm';
    return null;
  }
  return null;
}

const MM_PE_INCH = 25.4;
/** Un număr raportat, în mm (raportat în inch: × 25,4; în mm sau necunoscut: neschimbat). */
export const inMm = (v: number, u: UnitatiRaport | null): number => (u === 'inch' ? v * MM_PE_INCH : v);
/** O poziție raportată, în mm; aceeași, dacă raportarea e în mm sau necunoscută. */
export function pozitieInMm(p: Pozitie | null, u: UnitatiRaport | null): Pozitie | null {
  if (!p || u !== 'inch') return p;
  return { cadru: p.cadru, valori: p.valori.map((v) => v * MM_PE_INCH) };
}
