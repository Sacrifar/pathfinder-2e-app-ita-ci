# Revisione PR #795 (cert-l1), punta afe92e5b9, diff contro 215829230

Revisore del coordinatore, sola lettura. Metodo: prima il diff e il codice chiamante (pagina alla punta), confronto riga per riga vecchio/nuovo, poi il report del delegato.

## Esito

**Approvabile.** È un puro spostamento: le quattro azioni e la sequenza di salvataggio sono copiate riga per riga, con gli stessi valori in ingresso e lo stesso ordine di aggiornamenti. Nessun rilievo alto o medio.

| Gravità | Numero |
|---|---|
| Alte | 0 |
| Medie | 0 |
| Basse | 2 |
| Cosmetiche | 2 |

## Confronto riga per riga

- **`handleCharacterUpdate` → `commitCharacterUpdate`**: stesso ordine (`reconcileDedicationTracking` → `recalculateCharacter` → `updateSpellSlotsForLevel` → controllo «nuovo e vuoto» → `upsertCharacter` → allineamento di `updatedAt`). Il ramo vuoto prima faceva `setCharacter(recalculated); return`, ora restituisce `recalculated` e la pagina fa `setCharacter`: identico. `useCallback(..., [])` resta senza dipendenze, corretto perché `commitCharacterUpdate` non legge stato React.
- **`handleSelectHeritage` → `selectHeritage`**: corpo identico; `setSelectionType(null)` resta nella pagina, chiamato in ogni caso come prima.
- **`handleApplyHeritageFeat` → `pickHeritageFeat`**: le condizioni `character && heritageId && pick` diventano il controllo nella pagina più `!heritageId || !pick` → null. Prima, con lo stesso talento, si faceva `setSelectionType(null); return`; ora null, poi `setSelectionType(null)`: identico. Nessun `handleCharacterUpdate` quando `applyFeatSelection` torna null, come prima.
- **`handleSelectFeat` → `pickFeat`**: prima `openedEntry` era calcolato nella pagina da `character?.feats[preSelectedEntryIndex]`; ora `pickFeat` lo ricalcola da `place.entryIndex` (= `preSelectedEntryIndex`) sulla stessa `character` della stessa resa. `targetLevel`, `slotType`, `customSlot`, `replaceIndex` identici. Il blocco `openedLocked`, l'`alert` sul null e `handleCloseSelection` restano nella pagina nello stesso ordine.
- **`handleRemoveFeat` → `removeFeat`**: i tre `return` anticipati (nessun personaggio, talento sconosciuto, solo copie concesse) diventano null e la pagina non chiama `handleCharacterUpdate`: identico. Indici del posto, `clicked`, `named`, `removeIdx`, i due rami (dedica/ingresso archetipo, talento normale) e i `recalculateCharacter` sono copiati.
- **Chiusure**: `pickerPlace` è un oggetto nuovo a ogni resa, letto solo dagli handler non memorizzati della stessa resa: vede gli stessi `selectionType/selectionLevel/selectionSlotIndex/preSelectedEntryIndex` che il codice vecchio leggeva direttamente. Nessuna chiusura su stato vecchio introdotta.
- **Immutabilità**: nessuna funzione scrive su `character` (spread, `withoutRemovedFeat`, `applyFeatSelection` come prima); i test `untouched` lo controllano.
- **Caricamento dati**: `getFeats()` è letto dentro `removeFeat`, non a livello di modulo; `featActions.ts` è importato solo dalla pagina lazy (e dai test).

## Schede provate sul codice (tutte reggono)

pickFeat
1. Investigatore L9 (Q19b), riga del talento generale di 3° aperta da riga (`entryIndex` impostato): `slotType` dalla voce, `replaceIndex` = indice, `customSlot` dalla voce — come prima. Regge.
2. Stessa scheda con `extraFeatSlots` skill 2°, browser aperto sul 2° posto (indice ≥ posti standard): `customSlot: true` calcolato su `targetLevel` = `selectionLevel`. Regge.
3. Voce concessa dalla specializzazione (grantedBy) aperta da riga: `applyFeatSelection` → null → stesso alert; il blocco `isLockedFeatEntry` resta prima nella pagina. Regge.
4. Livello sceso sotto il posto (`selectionLevel` null): `targetLevel = character.level`, come prima. Regge.

removeFeat
1. Ladro Eldritch Trickster L10 (QFA-06), Dedizione da Mago a mano + concessa: `isArchetypeDedication` → `removeSingleDedicationEntry` con `removeIdx` della riga cliccata. Regge.
2. Multitalented (talento normale che concede una dedica): `withoutRemovedFeat` + `updateDedicationTrackingOnRemove` + `reconcileDedicationTracking` + ricalcolo, stesso ordine. Regge.
3. Talento presente solo come copia concessa (cooperative-nature): `hasOnlyGrantedCopies` → null, nessun aggiornamento, come il vecchio `return`. Regge.
4. Talento ripetibile in due posti, guerriero-mago L5, browser aperto dal posto del Mago di 2°: `candidate` dagli indici del posto aperto, `selectionLevel ?? character.level` invariato. Regge.

selectHeritage
1. Stesso retaggio riscelto: scelte conservate. Regge.
2. Retaggio diverso: le quattro scelte azzerate; il talento del retaggio (grantedBy = retaggio) cade nel ricalcolo come prima. Regge.
3. Retaggio cambiato e poi rimesso: le scelte non tornano (come prima). Regge.

pickHeritageFeat
1. Umano versatile, nuovo talento diverso: `removeHeritagePickFeats` poi `applyFeatSelection` con `grantedBy: heritageId`, livello 1, slot ancestry. Regge.
2. Stesso talento (per slug o `rawId`): null, finestra chiusa. Regge.
3. Nessun retaggio o nessun `pick`: null; prima nessun aggiornamento e finestra chiusa, ora identico. Regge.

## Guardie

- **`grantedFeatLevels.audit`**: la voce `pages/CharacterSheetPage.tsx` è tolta da `WRITER_FILES` e sostituita da `featActions.ts` con lo stesso motivo. Spostamento obbligato, non allargamento: il test «voci vecchie» (`gone`) diventerebbe rosso con la pagina ancora in elenco (la pagina non contiene più `grantedBy`, verificato con grep), e quello «file nuovo» con `featActions.ts` mancante. L'autocontrollo che cerca la pagina fra i file scanditi è invariato (cambia solo il commento).
- **`rawFeatsReads.audit`**: `utils/featActions.ts` aggiunto ad `ALLOWED` con lo stesso motivo della pagina; la pagina resta (ha ancora letture grezze, altrimenti il test delle righe vecchie la segnerebbe). Le letture di `featActions.ts` (`character.feats[entryIndex]`, `.map` degli indici del posto, `character.feats[named]`) sono esattamente quelle uscite dalla pagina.

## Rilievi

### Basse

1. **`ALLOWED` di `featActions.ts` vale per tutto il file.** Il file è pensato per crescere (banco di certificazione, L6): una futura funzione che legge `character.feats` grezzo non sarà segnalata. È la stessa ampiezza che aveva la pagina, quindi non è un allargamento rispetto a oggi, ma lo diventa man mano che il file cresce. Proposta: alla prossima aggiunta in `featActions.ts`, passare alle righe marcate `// feats-grezzo:` e togliere il file da `ALLOWED`.
2. **`HeritagePick` duplica `HeritageFeatPick`** del componente. Oggi `tsc` controlla la compatibilità strutturale (la pagina passa l'uno all'altro), quindi un campo nuovo obbligatorio verrebbe visto; un campo nuovo opzionale aggiunto solo al componente verrebbe invece perso in silenzio. Scelta dichiarata dal delegato (evitare l'import dal componente); accettabile, da tenere presente.

### Cosmetiche

1. `grantedFeatLevels.audit.test.ts:460`: manca lo spazio in «(pickHeritageFeat):passa».
2. `pickHeritageFeat`: `heritageId === character.heritageId` è sempre vero (copiato tale e quale; il delegato lo segnala). Da pulire in un lotto che non sia «puro spostamento».

## Confronto con il report del delegato

- Quello che dichiara coincide col codice: funzioni, pagina, motivi delle guardie, `prepareCharacterUpdate` puro e `commitCharacterUpdate` con memoria, `pickFeat` che non applica il blocco della voce.
- Nulla nel codice che il report non dica. In più rispetto al report: il commento dell'autocontrollo è cambiato (il report lo dice) e il refuso dello spazio (non detto).
- Non verificati da me: i conteggi «9 → 5 letture» della pagina (li fa rispettare il test delle righe vecchie), l'esito dei test (non eseguiti: sola lettura, controlli pesanti in CI), il test DOM di equivalenza (non letto riga per riga).
- Attenzione per l'unione: il report dice che la #794 va fusa prima; tocca le funzioni chiamate, non i punti di chiamata. Dopo la fusione vanno rilanciati `tsc -b`, i test di `featActions`/`characterUpdate`/`CharacterSheetPage*` e `test:guardie`.
