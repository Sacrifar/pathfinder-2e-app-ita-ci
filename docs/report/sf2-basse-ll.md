# SF2 basse L-l: Predictive Purchase del Ladro (livello dei talenti concessi)

## Esito
Fatto. Branch `lavoro/sf2-basse-ll` (parte da `lavoro/sf2-lh-concessi`). Bug trovato da L-h corretto; il `knownBug`/`it.fails` del caso è tolto da `grantedFeatLevels.audit.test.ts`.

## Regola (JSON, nessun dubbio sul manuale)
- Predictive Purchase (Ladro, livello 8): «You gain the Prescient Planner and Prescient Consumable feats», senza prerequisiti sui talenti concessi: arrivano insieme alla voce sorgente.
- Prescient Planner (generale, 3) e Prescient Consumable (generale, 7, prerequisito Planner): livelli minimi dei talenti concessi.

## Cosa è cambiato
`src/utils/rogueGrantedFeats.ts`, `ensureRogueGrantedFeats`:
- concede le due voci solo se la voce sorgente (non concessa) è attiva (`level <= livello del PG`): prima bastava che esistesse, quindi un Predictive Purchase pianificato all'8° dava le voci a livello 7;
- livello salvato = `max(livello della sorgente, livello minimo del talento concesso)` (3 / 7) invece del fisso 3 / 7;
- riconcilia: se il livello salvato non coincide (sorgente spostata da 8 a 10, salvataggi vecchi a 3/7) le voci derivate vengono rifatte, senza doppioni.
- Builder-mode: la voce sorgente non si tocca mai; solo le voci derivate (`grantedBy`) sono ricostruite, come per Exemplar/Comandante (tornando al livello giusto riappaiono).

## Test
- `rogueGrantedFeats.test.ts`: 3 casi nuovi (sorgente al 10° → livello 10; sorgente all'8° con PG a 7: nessuna voce, sorgente intatta, riappaiono a 8; spostamento 8→10 e salvataggio vecchio 3/7 → 10, senza doppioni).
- `grantedFeatLevels.audit.test.ts`: tolto `knownBug` dal caso Predictive Purchase. Prova: con il `knownBug` i controlli (a), (b), (c) erano segnalati `it.fails` perché rossi sul codice vecchio (L-h); senza marcatore sono verdi dopo il fix.
- `npx vitest run rogueGrantedFeats.test.ts grantedFeatLevels.audit.test.ts`: 123 test verdi.

## Correttivo L-h (revisione: 1 media, 3 basse, tutte in `grantedFeatLevels.audit.test.ts`)
Due commit separati dal fix del Ladro (1 = sweep, 2-4 = resto).
1. **MEDIA, sweep sul dataset**: ora conta le voci concesse verificate (94 talenti sorgente → 212 voci; soglia minima 100, stampata nel log), confronta `grantedBy` con slug **e** `rawId`, `applyFeatSelection` null diventa errore (prima `continue` silenzioso), e aggiunge il controllo «sotto il livello della sorgente la voce non è attiva» (`child.level > level − 1`), così la promessa del titolo è vera. **Mutazione provata**: in `featSelection.ts` con `grantedBy: feat.rawId` e `level: 1` lo sweep è rosso (406 voci sbagliate); ripristinato, verde.
2. **BASSA, scansione di copertura**: la ricerca vede ora `export (async)? function|const` con prefisso ensure/sync/**apply**, e affianca `WRITER_FILES`: ogni file di `src/utils` che scrive `grantedBy:` (29) è classificato (meccanismi in tabella oppure motivo); un file nuovo non classificato, o una voce vecchia, rende rosso il test (provato con un file sonda, poi rimosso). `applyClassSpecializationSelection` (Peerless Inventor al 20°, `characterSelections.ts`) è ora **coperto** da un caso nuovo in tabella (livello fisso 20, mai 1; sotto il 20° non attivo). Le altre `apply*` viste dalla scansione sono in `APPLY_OTHER` con il motivo (falsi positivi della finestra di 4000 caratteri, oggetti, retaggio, ecc.). Non coperti e dichiarati in `WRITER_FILES`: Experimental Spellshaping, Warrior of Legend (Diehard), retaggio, junction a scelta immediata, UMT (tutti livello 1 per costruzione o livello fisso del privilegio).
3. **BASSA, casi vuoti**: ogni caso ha un test «dichiara almeno una voce concessa e un livello della sorgente»; test del numero minimo di casi di dedica archetipo (misurati 9).
4. **BASSA, it.fails**: il titolo dei test `knownBug` ha il prefisso «[bug noto: togli knownBug.X in CASES]»; `knownBug.c` separato in `cOld` (salvataggi vecchi) e `cMoved` (sorgente spostata). Mutazione provata con un marcatore temporaneo su un caso corretto: rosso con il prefisso nel titolo, poi tolto. Nessun `knownBug` resta in tabella.
- Test: `grantedFeatLevels.audit.test.ts` 157 test verdi.

## Non verificato
Suite completa, `tsc -b` e lint integrati: li fa il coordinatore sul batch (qui solo `check:delegato`, vedi sotto).
