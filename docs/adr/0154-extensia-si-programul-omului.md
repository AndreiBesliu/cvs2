# ADR 0154: Extensia și programul verificat de om, plafonul stocării într-o tranzacție, WebRTC spus

**Starea:** acceptat pe 24.12.2026. Felia 3.Bu, a cincea din auditul din 21.12 (`docs/linii/audit-21-12.md`, constatările
despre extensii și mașină), la cuvântul owner-ului: „4 și 5 (Recommended)”. **Continuă:** ADR 0127 (gazda extensiilor),
ADR 0128 (stocarea și permisiunile), ADR 0160 (fereastra extensiei și senderul prin `HostApi`). **Documentul:** neschimbat.
**Mișcă mașina:** doar cine pornește un program: senderul trimite aceleași linii, iar fereastra cere în plus o confirmare;
probat pe emulatorul GRBL, prin extensia de probă.

**Problema.** Auditul a găsit patru locuri în care o extensie putea face mai mult decât știa omul:

- **Programul din fereastra Mașina, înlocuit pe tăcute.** `host.masina.incarca` punea programul extensiei peste cel adus de om
  cu „Fișier…” sau cu „Deschide în Mașina”, fără nicio întrebare. Omul, care verificase programul lui pe ecran, putea apăsa
  Pornește pe altul.
- **Primul Pornește din fereastră, după un program adus de extensie.** Pornirea cerută de extensie are confirmarea ei (ADR
  0160), dar butonul Pornește din fereastră pornea fără să spună că programul de pe ecran vine de la o extensie și care e
  amprenta lui.
- **Plafonul stocării, ocolit de scrieri trimise deodată.** `host.stocare.scrie` citea mărimile într-o tranzacție și scria în
  alta. Douăzeci de scrieri de 1 MB, trimise fără să aștepte una după alta, treceau toate de verificarea făcută pe aceleași
  mărimi vechi: 20 MB într-un plafon de 16 (la fel, peste 1 000 de chei).
- **WebRTC din cadrul extensiei.** Cadrul izolat n-are rețea (`connect-src 'none'`), dar CSP-ul n-oprește `RTCPeerConnection`
  în Chromium (directiva `webrtc` nu e implementată). O extensie poate deschide o legătură directă între browsere, iar textul
  ferestrei de instalare spunea că extensia nu poate trimite nimic în afară.

## Decizia

**1. Un program al omului nu se înlocuiește fără confirmare.** Când fereastra are un program care nu vine de la aceeași
extensie (`incarcatDe`), `incarca` arată fereastra de confirmare a lui cvs2 (`ConfirmareMasina`, `fel: 'incarca'`), cu
programul de acum (numele, liniile, începutul amprentei SHA-256) și cel nou; butonul „Înlocuiește” e activ după o secundă,
Escape înseamnă „Nu”. La „Nu”, extensia primește `renuntat`; dacă între timp programul s-a schimbat, `schimbat`; dacă lucrarea
a pornit, `in-lucru`. Un program adus tot de ea se înlocuiește fără întrebare, ca înainte.

**2. Primul Pornește după un program de la o extensie arată de unde vine.** Butonul Pornește din fereastra Mașina trece întâi
prin `verificaPornire`: dacă programul de pe ecran l-a adus o extensie și omul nu l-a confirmat încă (nici prin pornirea cerută
de extensie, nici aici), apare aceeași fereastră (`fel: 'verifica'`), cu numele extensiei și amprenta; la „Da”, pornirea merge
pe drumul de azi (avertismentul WiFi, apoi startul). O dată confirmat, același program pornește direct, iar un program adus de
om nu cere nimic.

**3. Plafonul stocării se judecă în tranzacția scrierii.** `DepozitDate.scrie` primește o judecată (`incape`) și citește
mărimile extensiei în aceeași tranzacție readwrite în care scrie; scrie doar dacă încape și spune dacă a scris. Regula e una
singură (`incape` din `src/extensii/stocare.ts`): 16 MB pe extensie (valoarea înlocuită nu se numără) și 1 000 de chei (o cheie
înlocuită nu se numără). Douăzeci de scrieri de 1 MB trimise deodată dau acum 15 scrise și 5 refuzate cu `plin`.

**4. WebRTC se spune, nu se ascunde.** Fereastra de instalare spune că browserul nu poate opri legăturile directe ale
extensiei între browsere și că se instalează doar extensii de încredere. Constructorii (`RTCPeerConnection`) nu se șterg din
cadru: o extensie i-ar lua înapoi dintr-un `iframe` `about:blank` creat de ea, deci ștergerea ar da doar o impresie de pază.
Extensia de probă (`extensii/salut`) are sonda `webrtc`, iar proba din browser cere „PERMIS”: dacă un browser o va opri vreodată,
proba cade și textul se schimbă.

## Ce nu s-a făcut

- Nicio permisiune nouă pentru WebRTC: nu se poate face respectată în cadru.
- Ștergerea programului adus de o extensie la închiderea ei: programul rămâne pe ecran, cu numele extensiei, ca până acum.

## Se redeschide dacă

- Chromium implementează directiva CSP `webrtc` (atunci cadrul o primește, cu `'block'`, iar textul se întoarce).
- Owner-ul vrea ca o extensie să poată înlocui fără întrebare programul omului (o permisiune separată).
