# Lotto B incantatori (B4, B5, B6)

## Esito
- **B4 fatto** (commit 047b62262). **B5 fatto** (commit successivo, solo spunta). **B6 solo inventario** (nessun codice).

## B4 «Ripeti ultima preparazione»
- Premessa dell'analisi da correggere: dopo il riposo lungo gli slot **restano** preparati (`resetPreparedSlots` toglie solo `expended`). Il pulsante serve quindi come ripristino dopo modifiche, non come riempimento da zero.
- Campo nuovo `spellcasting.lastPreparedSlots` (forma di `preparedSlots`, senza `expended`), sanificato in `migrateCharacter`.
- Istantanea presa al **primo slot speso del giorno** (`snapshotPreparationOnFirstUse` in `castPreparedSlot`, `castMiraculousSlot`, `expendPreparedSpell` del Magus): in quel momento la preparazione è ancora completa (uno Split Slot perde l'altro incantesimo al lancio). Non si sovrascrive finché c'è uno slot speso.
- `repeatLastPreparation(character, isAvailable)` riapplica solo gli slot esistenti, mantiene `expended`, salta incantesimi non più nel libro/inesistenti e slot oltre il massimo, restituendo l'elenco `skipped`; alt non valido: resta il principale. Miracolosa solo con il talento e rango ≥ 3.
- UI: pulsante «Ripeti ultima preparazione» nel pannello Incantesimi (solo se la preparazione corrente differisce), con avviso dei non ripristinati. Chiavi `spells.repeatPreparation*` in en.ts/it.ts.
- Test: `src/utils/repeatPreparation.test.ts` (5, verdi), `preparedSlots.test.ts` ancora verde.
- **Non fatto**: offerta nel RestModal, set con nome, test DOM del pulsante.

## B5 bonus alla guarigione
- `src/utils/spellHealingBonus.ts`: i FlatModifier `healing`/`inline-healing` attivi diventano spunte opzionali sul tiro di cura (`spell-healing`; per le cure pure `spell-damage`, che è il loro tiro). Il predicato `item:slug:` deve combaciare con l'incantesimo (Staff of Healing → solo Heal), `feat:`/`not` letti dalla scheda. Agganciato in `SpellsPanel.tsx` (optionalModifiers).
- Test: `spellHealingBonus.test.ts` (2, verdi).
- Limiti: `healing-received` non letto (cura ricevuta, non un tiro); Ceremony of Sun's Gift riguarda l'azione Sunlight Healing, non uno slug di incantesimo, quindi non compare sui tiri di incantesimo; spunta e non automatico (regola del pannello situazionale).

## B6 danno persistente (B250) — inventario
- 33 JSON di incantesimi hanno già un danno persistente strutturato; 149 citano «persistent» nel testo. I ~30 di B250 sono quelli con persistente solo nella descrizione.
- Proposta: elenco generato con script (descrizione contiene `persistent` ma `system.damage` senza voce persistente), patch tramite errata (`errataSystem.ts`, mai i JSON in `src/data/pf2e/`) con una voce `damage` persistente per incantesimo e verifica sul testo completo; poi mostrare la riga persistente nel tiro. Costo medio, serve la lista a mano (non fatta per budget).

## Verifiche
tsc -b pulito; eslint sui file toccati pulito; test mirati verdi. **Non eseguiti**: `check:delegato`, audit, suite completa. Da ricontrollare nel browser: pulsante «Ripeti ultima preparazione» (Mago/Magus: preparare, lanciare, cambiare uno slot, riposare, ripetere); spunta guarigione su Heal con Staff of Healing impugnato.

Lezione nuova: nessuna.
