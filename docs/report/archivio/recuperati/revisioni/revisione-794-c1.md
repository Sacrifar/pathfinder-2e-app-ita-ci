# Verifica di C1 sulla #794 (claude/fix-bug-banco-1)

Punta nuova `cb4776d2a`, punta revisionata `7fedc1a88` (report `revisione-794-correttivo.md`). Diff `git diff 7fedc1a88 cb4776d2a`: `archetypeDedication.ts` (una condizione), `rimozioneConcessi.test.ts` (5 casi), report del delegato, una riga di `MAPPA-APP.md`. Sola lettura: le prove sono girate in un worktree staccato nello scratchpad, poi rimosso.

## Esito: 0 rilievi. C1 e C2 sono chiusi, il residuo non si raggiunge e il diff non porta altro

**C1 chiuso.** La condizione è quella proposta: `!((f.level ?? 1) <= 1 && isBackgroundOwnEntry(...))`. Con `?? 1` una voce vecchia senza livello resta nel lato prudente (resta sulla scheda, come prima della correzione).

| Prova (alla punta) | Risultato |
|---|---|
| `rimozioneConcessi.test.ts` | 46 verdi |
| lo stesso con `archetypeDedication.ts` di `7fedc1a88` | 5 rossi: R2b, R2c, R5, R5b, R6, come dichiarato |

**I casi nuovi hanno senso:**
- **R5** usa Additional Lore, ripetibile, dal background e da Aldori Duelist. Controlla anche il grado (Dueling Lore non più addestrata), che nella revisione precedente avevo solo dedotto.
- **R2c e R5b** sono gli stessi casi dopo una riapertura.
- **R6:** la voce vecchia al 2° è anche l'unica copia del talento del background. Va via con la Dedizione e il ricalcolo (`ensureBackgroundItemFeats`) la rimette al 1°. Il comportamento è giusto: il talento del background resta, al suo livello.

**C2 chiuso.**
- Report del delegato: il paragrafo sbagliato («si toglie a mano») è sostituito da una nota che dice esplicitamente che era falso; tabella e conteggi sono aggiornati (39 casi, 29 rossi, 56 test).
- `MAPPA-APP.md`: «non la copia del background, che è al 1° livello».

## Il residuo è irraggiungibile?

Il residuo dichiarato: una Dedizione al 1° livello, con un concesso vecchio senza `grantedBy` e un background che dà lo stesso talento. Ho cercato nei JSON (`src/data/pf2e/`) ogni strada per avere una Dedizione al 1°:

| Strada | Verifica | Esito |
|---|---|---|
| Dedizioni di livello ≤ 1 | scansione di tutti i talenti con tratto `dedication` | **nessuna** |
| Dedizioni date da privilegi di classe (archetipi di classe e sottoclassi) | 14 `GrantItem` in `class-features` (Avenger, Battle Harbinger, Bloodrager, Elementalist, Flexible Spellcaster, Munitions Master, Palatine Detective, Runelord, Seneschal Witch, Vindicator, War Mage, Warrior of Legend, Spellshot, Wellspring Mage) | tutte con predicato `self:level ≥ 2` |
| Background, eredità, ascendenze che danno una Dedizione | grep dei `GrantItem` in `backgrounds`, `heritages`, `ancestries` | **nessuna** |
| Truffatore Mistico (Dedizione bonus al 1°) | le 11 Dedizioni da incantatore non concedono talenti con `GrantItem` | nessun concesso, quindi nessuna voce da confondere |
| Doppia Classe, Natural Ambition | la seconda classe non dà Dedizioni; Natural Ambition dà un talento **di classe** di 1° (le Dedizioni sono talenti d'archetipo dal 2°) | nessuna |

Inoltre, come già scritto in `revisione-794-correttivo.md`: da `abd5ca3b0` (2026-01-19) l'app scrive sempre i concessi con `grantedBy`, e prima non ne scriveva affatto. Il residuo richiede quindi tre condizioni che i dati e il codice non producono. **Irraggiungibile**, salvo schede modificate a mano.

## Comandi
- Alla punta: `rimozioneConcessi.test.ts` 46 verdi; con la condizione di prima 5 rossi.
- Scansioni `node` sui JSON di `src/data/pf2e/` (talenti, `class-features`, `backgrounds`, `heritages`, `ancestries`).

**Non eseguiti:** suite completa, `tsc -b`, lint, browser.
