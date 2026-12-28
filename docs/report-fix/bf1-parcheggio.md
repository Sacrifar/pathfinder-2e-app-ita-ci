# BF1: parcheggio degli slot al cambio di livello / dedica (B338, B339, B360)

Sessione delegata (Coord-B). Branch di lavoro: `claude/zealous-merkle-3ecd43`, partito da `lavoro/seguiti-registro`.

## Esito per bug

- **B338** (Animista, rango 10 non parcheggiato): **non riproducibile, già risolto**. Il difetto era chiuso dal fix B378 (2026-11-14, slot base di Animista che seguono il livello nel ricalcolo) e dal parcheggio dell'`apparitionEntry`. Nessuna modifica al codice; aggiunti 3 test di regressione: rango 10 dell'apparizione (Supreme Incarnation) 19 → 18 → 19 (anche 19 → 5 → 19), rango 10 di True Channel Spell nel blocco principale 20 → 19 → 20, e il percorso della scheda (`recalculateCharacter` + `updateSpellSlotsForLevel`) a 20 → 18 → 20. Tutti verdi sul codice di prima del fix BF1, quindi la riga del registro può passare a «corretto (B378)».
- **B339** (dedica A → B → A perde gli slot spesi di A): **corretto**. Cause: (1) quando un'altra dedica prendeva il blocco principale (`switched`), gli slot di A non erano portati in nessun parcheggio utile e al ritorno di A `used` partiva da 0; (2) la voce parcheggiata di A (`dormantArchetypeEntries`) non conservava `dormantSlotsUsed` del blocco. Ora la voce dormiente di A porta anche i suoi slot parcheggiati e, al ritorno di A, il blocco ripristina `used` da quella voce (con tetto al nuovo massimo, eccedenza ancora parcheggiata) via `parkEntrySlotUses`. B parte sempre da 0 la prima volta; i suoi slot tornano a loro volta (A → B → A → B).
- **B360** (dedica senza incantesimi conosciuti non parcheggiata): **corretto**. Il filtro delle voci dormienti teneva solo voci con `knownSpells.length > 0`: una dedica da incantatore senza incantesimi noti (tipico delle preparate, es. Mago + dedica Chierico) perdeva gli slot spesi appena la dedica usciva (livello sotto il talento). Ora una voce si parcheggia se ha incantesimi **o** slot spesi (`used > 0` o `dormantSlotsUsed`). Il test esistente in `dormantSlots.test.ts` simulava gli incantesimi con `knownSpells: ['x']` proprio per aggirare questo limite.

## File toccati

- `src/utils/recalcSpells.ts` (`processDedicationSpellcasting`: voce del blocco principale con `dormantSlotsUsed`, filtro delle voci dormienti, ripristino slot al ritorno di una dedica `switched`)
- `src/utils/bf1Parcheggio.test.ts` (nuovo: 8 test)
- `docs/report-fix/bf1-parcheggio.md` (questo file)

Non toccati: `dormantSlots.ts`, `spellcastingInitializer.ts`, file dell'Animista, `recalcDefenses.ts`, `psychicAmps.ts`, `SpellsPanel.tsx`, `CustomEffectEditor.tsx`.

## Comandi

- `npx vitest run` su `bf1Parcheggio`, `dormantSlots`, `classArchetypeDedication`, `archetypeDomainFeats`, `spellSlotsRecalc`, `stateRoundTrip`, `reviewFixes`, `archetypeSpellFeats`: 8 file, 193 test verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui 2 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: VERDE (area saltata: manca `--allow`).

## Prova che i test mordono

Con `recalcSpells.ts` riportato alla versione originale: 4 test su 8 falliscono (i 3 di B339 e quello di B360 sul Mago + dedica Chierico, tutti con `expected 0 to be 1`); i test dell'Animista passano (B338 già risolto). Con il fix passano tutti.

## NON verificato

- Suite completa non lanciata (spetta al coordinatore); solo i test mirati sopra.
- Nessuna prova nel browser (richiesto di non usarlo).
- Il caso con **due** dediche da incantatore attive insieme su classe non incantatrice (`archetypeEntries` extra) non è stato esteso: lì le voci extra usavano già `toEntry` + `parkEntrySlotUses`.

## Da ricontrollare nel browser

1. Guerriero con Dedica del Mago (+ Basic Wizard Spellcasting) con uno slot di rango 2 speso: sostituire con Dedica dello Stregone, poi rimettere la Dedica del Mago: lo slot di rango 2 deve tornare speso.
2. Mago con Dedica del Chierico e uno slot della dedica speso, senza incantesimi scelti per la dedica: scendere a livello 1 e risalire a 4 nel pannello incantesimi: lo slot resta speso.
3. Animista livello 19-20 con il 10° rango dell'apparizione speso: 18 e ritorno.
