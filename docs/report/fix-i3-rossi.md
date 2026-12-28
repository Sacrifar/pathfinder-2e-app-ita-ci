# Fix dei due rossi dopo il merge di I3 (#202)

## Esito
Entrambi i test erano rossi per colpa dei test, non del codice di gioco. Branch `claude/fix-i3-rossi` da `origin/lavoro/migliorie-6` (57da4ac93).

1. `spellDamageLocalizeScan.test.ts`: le due chiamate a `localizeSpellDamage` in `WandRollButtons.tsx` localizzano il danno scritto nell'Effect dell'**oggetto** («1d6 persistent fire»), non quello di un incantesimo (nessuna cura da filtrare con `stripHealingUntyped`). Aggiunta l'eccezione `non-incantesimo`, `count: 2`, con il motivo. Il test controlla anche che l'argomento non nomini un incantesimo: passa.
2. `SpellsPanel.spellshapeEffects.dom.test.tsx` («un oggetto ufficiale che dà un incantesimo con danno: due lanci di fila»): il test sceglie il primo oggetto di `getGear()` che dà un incantesimo con danno. Dopo I3 la prima scelta è una bacchetta nominata, che ha UN uso al giorno: la seconda pressione di «Lancia» sulla stessa riga è un pulsante disabilitato (per regola, GM Core «Wands»), quindi il chip non veniva tolto. Non è un difetto del percorso di lancio da oggetto. Il test ora esclude bacchette e pergamene (`!e.wand && !e.scroll`), con il motivo scritto nel commento, e prova il percorso su un oggetto a usi illimitati come prima.

## Controlli
- I due file: verdi (34 test). `test:guardie`: esito **verde** (36 file/3179 test, 8/74, 1/2).

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna.
