# QA archetipi v6 — QA-I (punti 6, 7, smoke mobile 375)

Solo report. Nessuna modifica a `src/`, nessun commit. Dev server proprio su porta 5263 (fermato a fine lavoro). Playwright da scratchpad, un solo Chromium, mobile = 375x812 con UA/touch Pixel 7.
Seed: personaggi creati con `make()` (classe/livello/caratteristiche/specializzazione) e poi usati dalla UI; l'import e' fatto dal menu con file chooser reale (`pathbuilder-horatio.json`).

## Sintesi

0 HIGH, 0 MEDIUM, 2 LOW. I punti 6 e 7 sono funzionanti. Lo smoke mobile e' pulito.

| # | Sev. | Titolo |
|---|------|--------|
| I-L1 | LOW | La nota "Concessa dalla tua scelta di X" usa il nome inglese della specializzazione in IT (Battle Creed, Bloodrager, Seneschal, Avenger) |
| I-L2 | LOW | Nomi degli incantesimi non tradotti nell'avviso di import IT (Prestidigitation, Telekinetic Hand) |

Osservazione cosmetica (non classificata): nel dialog mobile della riga 🔒 sopra la nota c'e' un riquadro grigio vuoto (screenshot `out/i1/bloodrager-it-lock.png` nello scratchpad).

## Punto 6 — nota sulla riga 🔒 Dedizione

Mobile 375x812, IT, tap sulla riga 🔒 del livello 2 (slot Talento di classe):

| Caso | Riga | Dialog dopo il tap | Esito |
|------|------|--------------------|-------|
| Battle Creed (Chierico L6) | 🔒 Dedizione del Presagio di Battaglia | titolo "Talento di classe" + "Concessa dalla tua scelta di Battle Creed." | OK (nome EN, vedi I-L1) |
| Palatine (Investigatore L6, Esoterica) | 🔒 Dedizione del Detective Palatino | "Concessa dalla tua scelta di Detective Palatino." | OK, nome IT |
| Bloodrager (Barbaro L6) | 🔒 Dedizione del Furiasangue | "Concessa dalla tua scelta di Bloodrager." | OK (nome EN, vedi I-L1) |
| Seneschal (Strega L6) | 🔒 Dedizione della Strega Siniscalca | "Concessa dalla tua scelta di Seneschal." | OK (nome EN, vedi I-L1) |
| Avenger (Ladro L6) | 🔒 Dedizione del Vendicatore | "Concessa dalla tua scelta di Avenger." | OK (nome EN, vedi I-L1) |

- Il tap ora da' feedback (chiude il known LOW v4 C-L2 / v5 F-L2). La modale si chiude con la X.
- Nessun overflow orizzontale (scrollWidth 375), console 0 errori.
- EN mobile: stesso flusso, "Granted by your choice of Battle Creed / Palatine Detective / Bloodrager / Seneschal / Avenger." Nessun testo italiano.
- Desktop 1366x768 (controllo rapido, IT e EN, Battle Creed / Bloodrager / Palatine): la riga mostra la nota sotto il valore (`.choice-locked-note`) e lo stesso testo nell'attributo `title`. Console 0 errori.

### I-L1 (LOW) Nome della specializzazione non tradotto nella nota
- Passi: IT, personaggio con Battle Creed / Bloodrager / Seneschal / Avenger, tap (mobile) o guarda la riga (desktop) della Dedizione 🔒.
- Atteso: "Concessa dalla tua scelta di <nome IT>" come per Palatine ("Detective Palatino").
- Ottenuto: nome inglese ("Battle Creed", "Bloodrager", "Seneschal", "Avenger"). Il titolo della riga e' invece italiano ("Dedizione del Furiasangue", "Dedizione della Strega Siniscalca", "Dedizione del Vendicatore", "Dedizione del Presagio di Battaglia").
- File sospetto: `src/components/desktop/levelSections.ts:384`: `getClassFeatureNameIt(grantor.featureName) ?? grantor.featureName`. Manca la voce IT per questi quattro nomi in `classFeatureNamesIt.ts`.

## Punto 7 — Import Pathbuilder (pathbuilder-horatio.json)

Import dal menu (file chooser reale), IT e EN, livello 20.
- Dedizione Palatine: una sola voce in `character.feats` (`palatine-detective-dedication`, L2, slot class, `grantedBy: class-archetype:palatine-detective:dedication`). OK.
- Dialog IT: "2 elementi non importati, da aggiungere a mano: - Other Spells (Staves etc) (Lancio di incantesimi vuoto: ...) - Archetype Wizard (Incantesimi preparati: Questa voce non ha un campo di preparazione usato dalla scheda: Trucchetti: Prestidigitation, Telekinetic Hand)". Niente JSON grezzo: OK. Nessun "Rango N" (nella build ci sono solo trucchetti).
- Dialog EN: stesso contenuto, "Cantrips: Prestidigitation, Telekinetic Hand", tutto in inglese. OK.
- Horatio con 2 Shortbow (due `instanceId` distinti): tab Armi mostra 4 carte (Pugno, +1 Colpitore Arco Corto, Kukri, Arco Corto), 0 console.error. Chiave duplicata risolta. OK.
- Console al ricarico dell'import: 0 errori (vedi nota HMR sotto per un'unica eccezione transitoria).

### I-L2 (LOW) Nomi incantesimo in inglese nel dialog IT
- Passi: UI in IT, importa horatio, leggi l'avviso "Incantesimi preparati".
- Atteso: nomi come nell'app ("Prestidigitazione", "Mano Telecinetica", se presenti in `translations`).
- Ottenuto: "Prestidigitation, Telekinetic Hand" (il testo Pathbuilder). Solo estetico.
- File sospetto: `src/utils/pathbuilderImport.ts` / `formatPathbuilderUnmatchedLine`.

## Smoke mobile 375x812 (IT, tutte le tab)

Casi: Bloodrager (Barbaro L6), Palatine (Investigatore L5), Battle Creed (Chierico L6), Seneschal (Strega L6). Tab: Creazione, Difesa, Attacco, Equipaggiamento, Abilita', Incantesimi (dove esiste), Compagni (Strega), Talenti, Azioni, Iniziativa, Profilo.
- scrollWidth = 375 su tutte le tab di tutti i casi (nessun overflow orizzontale).
- Elementi interattivi < 32px: 0, tranne 4 checkbox 22x22 nel Palatine (3 in Difesa, 1 in Attacco), gia' noti e contenuti in etichette larghe.
- Console (pageerror/console.error): 0 errori per tutti e quattro i casi, e nei test dei punti 6/7.

## Nota sul metodo: errori transitori da HMR

Durante la sessione altri agenti hanno modificato file di `src/` mentre il mio dev server era attivo. Due volte ho visto errori che NON ho riprodotto al secondo tentativo, quindi non li conto come bug:
- `[vite] ReferenceError: FOUNDRY_SPEC_DESCRIPTIONS_IT is not defined` in `classSpecializations.ts` (a quel momento il file era in modifica; ora l'import e' presente, riga 8).
- `useLanguage must be used within a LanguageProvider` dopo un HMR di `CharacterSheetPage.tsx` (stesso test rieseguito: 0 errori).
Se l'integrazione finale li mostrasse senza HMR, sarebbe un nuovo bug.

## NON verificato
- Punti 1-5 e 8-9 del brief v6 (assegnati a QA-G e QA-H).
- Punto 6 con Palatine su desktop EN dopo il cambio metodologia; non ho rifatto i flussi di cambio Dottrina/ri-scelta (gia' OK in v5).
- Import Pathbuilder su mobile 375 in questo giro; nessun secondo fixture reale con class archetype oltre a Horatio.
- Nessun tap sulla riga 🔒 in landscape/tablet.
