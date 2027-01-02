# sf2-qa2-r6: B723 corretto, B724 coperto (proposta A approvata dal coordinatore)

Branch: `claude/sf2-qa2-r6-de9cd7`. B724 chiuso come «coperto» nel registro; `versatileSignature.ts` NON rimosso (importato da `bardSimpleFeats.ts`, `bardMuse.test.ts`, `generalActiveFeats.test.ts`), solo annotato in testa al file.

## Esito
- **B723 corretto.** `syncTemporaryFeats` ([fighterCombatFlexibility.ts](../../src/utils/fighterCombatFlexibility.ts)) rigenera lo specchio con `slotType: 'bonus'`, come `migrateCharacter`. È l'unico meccanismo di talenti temporanei in quella funzione (slot L9/L15/L20 passano dallo stesso `map`). Test nuovo [fighterCombatFlexibility.settle.test.ts](../../src/utils/fighterCombatFlexibility.settle.test.ts): migrate → recalc → migrate → recalc, voci identiche e `slotType === 'bonus'`. Verificato rosso senza la riga, verde con. Registro aggiornato (B723 corretto).
- **B724 NON implementato: serve una decisione.** Testo del talento (Player Core, livello 4, prerequisito musa Polimata): alla preparazione giornaliera puoi cambiare un incantesimo distintivo con un altro **dello stesso rango** del repertorio. Nell'app la stella di `SpellsPanel` (`handleToggleSignatureSpell`) permette già di togliere e rimettere un distintivo in qualsiasi momento; `canAddSignatureSpellOfRank` controlla solo il totale (e il limite dei rango >3), non «uno per rango» né la permanenza. Una modifica dedicata sarebbe un doppione della stella, senza gancio di riposo né analoghi giornalieri da imitare.
  - Proposta A (consigliata): non fare nulla alla UI; chiudere B724 come «effetto già coperto dalla stella libera» e rimuovere/annotare `versatileSignature.ts` (codice non usato, difetti: nessun controllo di rango, stub `hasUsedVersatileSignatureToday`).
  - Proposta B: se si vuole che i distintivi siano bloccati senza il talento, serve prima introdurre quel vincolo (decisione di design), poi la Firma Versatile come sblocco giornaliero.

## File
`src/utils/fighterCombatFlexibility.ts`, `src/utils/fighterCombatFlexibility.settle.test.ts`, `docs/BUG-REGISTRO.md`, questo report.

## Comandi
- `npx vitest run src/utils/fighterCombatFlexibility src/utils/gunslingerFighter.activeFeats.test.ts` → 5 file, 46 test verdi.
- Test nuovo rosso senza la correzione (stash del file), verde con.

## Non verificato
`npm run check:delegato -- --audit` non eseguito (B724 aperto, lo lancio dopo la decisione). Nessuna prova nel browser. Eseguiti con esito pulito: `tsc -b`, eslint sui 2 file, `grantedFeatLevels.audit.test.ts` (164 verdi).

## Da ricontrollare nel browser
QFA-26 (Guerriero L9): scegliere un talento temporaneo, ricaricare la scheda, verificare che il talento resti e non compaiano doppioni.
