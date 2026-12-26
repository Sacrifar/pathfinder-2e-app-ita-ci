# S2 — layout mobile (B414, B348, B289)

Esito: B414 e B348 corretti (solo CSS), B289 già corretto in precedenza (nessuna modifica). Niente commit.

## B414 — tab del modale Alchimista a 375
- Prima (misurato a 375): strip alta 255 px, 5 righe (6 tab, "Panoramica" e altre a tutta larghezza).
- Fix: [src/styles/alchemist-modal.css](../../src/styles/alchemist-modal.css), nuovo blocco `@media (max-width: 767px)` con selettore `html body:has(.mobile-sheet-host) .modal-overlay .detail-modal .alchemist-tabs` (specificità 0,4,2 contro 0,4,1 della regola generale delle strip) → `flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden`; figli `flex: 0 0 auto`.
- Dopo: una sola riga, alta 55 px, scorrevole in orizzontale (scrollWidth 1041 su 319/304). Scelta: scroll orizzontale come le tab principali della scheda; 2 righe non bastavano (etichette con icona e badge tipo «Oggetti giornalieri (0/5)» a ~200 px l'una).
- Gli altri modali di classe restano a capo su più righe (regola generale invariata): non toccati.

## B348 — `.blast-option-checkbox` (Cineticista) sotto 768
- Causa: la regola dei 24 px in `desktop.css` vale solo sotto `.desktop-layout`; su mobile l'etichetta restava alta 18 px.
- Fix: [src/styles/impulse-panel.css](../../src/styles/impulse-panel.css), `@media (max-width: 767px)` con `html body:has(.mobile-sheet-host) .mobile-sheet-host .blast-option-checkbox { min-height: 44px }` e checkbox 24×24.
- Dopo (fixture `E-cineta-weapon-infusion-L5`, tab Attacco): «Corpo a corpo» label 112×44, input 24×24 a 375 e a 360; le etichette con select (colonna) restano 306×64. Nessuno scroll orizzontale (docW 375/375, 360/360).
- Scelto 44 px (non il minimo 24) perché il layout regge: la riga resta flessibile e le card non si rompono.

## B289 — buff di resistenza su mobile: già corretto
- Commit `26842c608` (2026-11-10, «buff di resistenza con tipo di danno e fonte anche nella scheda mobile»), presente nel branch. `MobileCharacterSheet.tsx:279` mostra «Nome +N» più `formatBuffDetail` («Resistenza: Acido · Fonte»), la stessa funzione del desktop (`ActiveConditions.tsx`).
- Prova: `MobileCharacterSheet.test.tsx` («says which damage type a resistance buff resists, in both languages») + `customBuff.test.ts`: 32/32 verdi. Nessuna stringa i18n nuova.
- Il registro va aggiornato a «corretto» (lo fa il coordinatore).

## Comandi e verifiche
- `npx vitest run src/components/mobile/MobileCharacterSheet.test.tsx src/utils/customBuff.test.ts`: 2 file, 32 test verdi.
- `npx tsc -b`: nessun errore. `npx eslint src/components/mobile/MobileCharacterSheet.tsx`: pulito (solo CSS toccato, nessun TS modificato).
- Browser: dev server su porta 5233 (fermato a fine lavoro), un solo Chromium, 375 e 360. PG creati/seminati nel profilo Playwright nello scratchpad, non nel repo.
- Screenshot (scratchpad): `…/scratchpad/w/shots/alc-after-375.png`, `alc-after-360.png`, `kin-after-375.png`, `kin-after-360.png`. Lo «prima» di B414 è la misura testuale (255 px, 5 righe); screenshot «prima» in `alc-before-375.png` (mostra la scheda, non il modale: lo script di allora non apriva ancora il modale).

## Non verificato
- Dopo il fix, scroll orizzontale delle tab Alchimista provato solo come misura (overflow-x: auto, scrollWidth 1041), non con un trascinamento touch reale.
- Con un Alchimista che ha un Campo di Ricerca scelto le etichette dei badge possono essere più larghe: la strip scorre comunque.
- B289 non rivisto a schermo (coperto dal test di markup).
- Suite completa non lanciata (competenza del coordinatore).

## Da ricontrollare nel browser
- Modale Alchimista a 375 e 360: tab su una riga e scorrevoli; tab attiva visibile dopo lo scroll.
- Card Esplosione Elementale a 375: riga «Corpo a corpo» alta 44 px, spaziatura tra le opzioni.
