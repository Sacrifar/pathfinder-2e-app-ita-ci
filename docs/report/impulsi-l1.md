# Impulsi del Cinetista nella libreria degli effetti, Lotto 1

## Esito
Fatto (3 punti su 3). Branch `claude/k16-grantitem-ui`, un commit (hash nel messaggio al coordinatore). Nessun codice di logica toccato: bastano voci di libreria + test, perché le regole (BaseSpeed, FlatModifier) erano già supportate.

## File e comportamento
- `src/data/effect-library.json`: 7 voci `category:'feat'` nuove: Cyclonic Ascent, Steam Knight (`stance-steam-knight.json`: il nome diventa «Steam Knight» senza prefisso «Stance: »), Lava Leap, Born to the Trees, Sea Glass Guardians, Shattershields, Ghosts in the Storm. Libreria da 356 a 363 voci.
- Fonte: descrizione del talento. Cyclonic Ascent «You gain a fly Speed equal to your land Speed or 30 feet, whichever is greater»; Sea Glass Guardians «You gain a +1 status bonus to AC and saving throws»; Ghosts in the Storm «You gain a +2 status bonus to Reflex saves and Acrobatics checks».
- **Punto 2 (override di fonte Ghosts in the Storm): nessun codice nuovo.** L'effetto cita il pack `feat-effects` (`Stance: Ghosts in the Storm`), che `SOURCE_KIND_BY_PACK` non mappa, quindi `parseSources` restituisce zero fonti; ma `getEffectSourceRule` ha già il ripiego «effetto di talento senza fonte nominata → talento con lo stesso nome» (quello di Mountain Stronghold), che trova il talento «Ghosts in the Storm». Provato dal test (`sourceType:'feat'`, `sourceNames:['Ghosts in the Storm']`, non suggerito sotto il livello 12 o senza talento). Una mappa di override esplicita sarebbe stato codice morto.
- Born to the Trees: la scalata = Velocità di terra; il +1 di circostanza con predicato `action:balance|long-jump|high-jump` arriva come **modificatore opzionale** sul tiro (non come bonus fisso su Acrobatica/Atletica): i predicati delle azioni funzionano nella pipeline libreria. Punto aperto §5 chiuso positivamente.
- Geologic Attunement (Sense con range da flag): **non toccato**, resta parziale (il raggio dell'aura cinetica non è fornito da nessun codice, §2 punto 8 dell'analisi).
- Test: `src/utils/impulseEffects.test.ts` (nuovo, 13 test); `effectSuggestions.test.ts`: conteggio `feat` 61 → 68 (+7) con commento.
- Nomi IT: già presenti in `feats.it.json` (Ascesa Ciclonica, Spettri nella Tempesta, Guardiani del Vetro Marino, Scudi Frantumati, …): nessun termine nuovo.
- Prove (casi del brief): Cinetista L8 + Cyclonic Ascent, terra 25 → suggerito, attivo → `fly` 30; terra 35 (elfo 30 + Elisir del Ghepardo) → 35; senza talento o a L7 (talento di livello 8) → non suggerito; Sea Glass Guardians → CA e Tempra/Riflessi/Volontà +1; Shattershields CA +1; Lava Leap CA +2; Steam Knight terra +10; Ghosts in the Storm Riflessi e Acrobatica +2.
- Non-regressione: Cinetista con giunzione d'aura dell'Aria o dell'Acqua → la voce «Aura Junction (Air/Water)» non è suggerita dalla libreria e la spunta «Aura cinetica» resta nel pannello situazionale (una sola origine).

## Comandi eseguiti
- `npm run generate:pf2e-data` (effects 356 → 363).
- `vitest run` su impulseEffects, activeEffects, effectSuggestions, allyBuffCatalog (+L7b, L7c), auraJunctionEffects, auraSelfEffects: 8 file, 228 test verdi dopo l'aggiornamento del conteggio.
- `npm run audit:effects`: verde (17 file, 95 test); nessuna baseline allargata, nessun KNOWN_GAPS.
- `npx tsc -b`: 0 errori. `npx eslint` sui 2 test toccati: pulito.
- `npm run check:delegato -- --base lavoro/k16-3b`: vedi messaggio al coordinatore.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
- Foglio di un Cinetista L8 con il talento Cyclonic Ascent: «Effetti» → libreria: la voce «Ascesa Ciclonica» compare tra i suggeriti; attivarla → Velocità di volo 30 (o pari alla terra se maggiore).
- Cinetista L12 con Sea Glass Guardians / Shattershields / Ghosts in the Storm: voci suggerite e attivabili; CA e salvezze cambiano nel riepilogo.
- Born to the Trees attivo: tiro di Acrobatica/Atletica con azione Equilibrio/Salto: il +1 compare come modificatore opzionale, non altrove.

## Non verificato
- Nessun test nel browser (nessun accesso richiesto dal brief).
- Offerta agli alleati (Lotto 3) e `@item.origin.level` (Lotto 2): non toccati, come da brief. Shattershields resta anche voce `rules` del catalogo alleati: non ho verificato che le due voci (libreria + catalogo) non si duplichino nel pannello «Offri agli alleati» (il catalogo ha id propri; la sezione offerte guarda le chiavi del catalogo).
- Durata di Lava Leap (1 round) e di Cyclonic Ascent (10 min, scade a inizio turno): la libreria mostra la durata ma non la fa scadere da sola.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: il test «ogni voce cambia la scheda» ha trovato da solo le voci inerti, ma non c'è un controllo che dica «per i talenti-impulso del Cinetista che hanno un item effetto Foundry, la voce è in libreria o in un elenco di esclusioni motivate» → un test di copertura sulle 34 voci `feat-effects` con tratto `impulse` eviterebbe di riscoprire a mano quali mancano (ripetibile per altre classi: stance/aura).
- Lezione nuova: nessuna.
