/**
 * Bucata de dinaintea primei randări a Clasicului (ADR 0254 §1): datele lui și CSS-ul scheletului, aduse împreună de
 * `incarcaAranjament.ts` (când e ales, sau din fereastra Aspectul). Ce se apasă (meniurile, docurile cu file, grila) vine
 * după prima randare, în altă bucată. În precache, deci merge și fără rețea.
 */
import './clasic.css';

export { ARANJAMENT_CLASIC } from './aranjamentClasic.ts';
