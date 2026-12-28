# Controlli L4: Condizioni (K2)

Coordinatore: "Coordinamento progetto illimitato" (`local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`). Branch: `claude/controlli-l4-2d3c9b` (base `test/controlli-audit`). Nessun codice di produzione toccato.

## Esito

Due test nuovi, entrambi verdi sul codice attuale. **Nessun bug nuovo trovato**: nessuna riga è stata marcata `it.fails`. Due lacune del loader/effetti registrate nella baseline (non sono regressioni, vedi "Note").

## File

| File | Cosa |
|---|---|
| `src/utils/conditionRules.spec.test.ts` | 32 `it` a tabella: regole di Morente / Ferito / Condannato / Privo di sensi / Prono dal Player Core, ciascuna con riferimento e id del bug storico tra `[ ]` |
| `src/audit/loader.fidelity.audit.test.ts` | audit di fedeltà di `getConditions()` ed `getEffectLibrary()`: conteggio delle regole Foundry ignorate, JSON in `audit-out/loader-fidelity.json`, ratchet |
| `src/audit/loader.fidelity.baseline.json` | baseline del ratchet (per condizione / per effetto) |
| `docs/LEZIONI-AGENTI.md` | una riga di lezioni |

## 1. `conditionRules.spec.test.ts`

Riferimenti: Player Core 1, "Hit Points, Healing, and Dying" (Dying, Taking Damage, Losing the Dying Condition: p. 410-411) e "Conditions Related to Dying" (Unconscious, Wounded, Doomed: p. 412), più `dying.json` / `wounded.json` / `doomed.json` / `unconscious.json` in `src/data/pf2e/conditions/`. Le pagine sono quelle del PDF a stampa del `.txt` (il numero di pagina compare a fondo pagina).

| Bug | Regola (manuale) | Dove nel file |
|---|---|---|
| B010 | perdere Morente: Ferito 1 o +1; a 0 PF si resta Privo di sensi (con Prono); a ≥ 1 PF no | 4 `it` in "perdere Morente" |
| B021 | cura da 0 PF: perdi Morente e OGNI Privo di sensi (anche non da Morente, anche duplicati slug/_id) | 4 `it` in "guarigione da 0 PF" |
| B023 | ottenere Morente con Ferito: Morente + valore di Ferito, tetto a dyingMax; Ferito max dyingMax − 1 | 4 `it` in "ottenere Morente" |
| B030 | Condannato: il massimo di Morente scende (4 → 3, Robusto 5 → 3), non quello di Ferito | 3 `it` in "Condannato" |
| B031 | il "+" su Morente non somma Ferito (si somma solo all'ingresso) | 2 `it` in "Morente durante lo stato di Morente" |
| B038 | fine di Privo di sensi non toglie Prono (CA −2, non −6); vale anche per Morente → cura | 3 `it` in "fine di Privo di sensi e Prono" |

In più: 0 PF → Morente concede Privo di sensi → Accecato / Impreparato / Prono (transitivo); CA −6 con Privo di sensi (−4 stato, −2 circostanza); Condannato −1 al riposo lungo; Condannato non porta il massimo sotto 1 (scelta di modellazione già documentata nel codice, il testo dice "muori subito"); nessun passaggio da 0 PF → niente cambia (stessa lista); un test di copertura legge il file e fallisce se un bug K2 perde tutte le sue righe.

Duplicazione con `conditionModifiers.test.ts`: voluta, è una specifica scritta dal manuale con id del bug; i casi sono in parte gli stessi (le funzioni sono le stesse), ma qui ogni riga dichiara la regola che la motiva.

## 2. `loader.fidelity.audit.test.ts`

**Cosa conta.** Per ogni condizione, confronta il JSON Foundry (letto con `fs`) con la `LoadedCondition`. Motivi: `selector-lost`, `predicate-dropped` (B067/B069/B070), `grant-lost` (inclusa la concessione `detach`, B038), `value-unparsed`, `missing-value`, `unmapped-selector`, `unmapped-key`. I quattro primi sono "difetti del loader" e il test li pretende a 0. Per gli effetti: `mapFlatModifierSelector` sui FlatModifier e chiavi fuori da `EFFECT_RULE_KEYS` (ChoiceSet escluso; selettori dinamici `{item|...}` e di velocità, letti da `recalcMovementSenses`, esclusi).

**Selettori "volutamente ignorati"** (`INTENTIONALLY_IGNORED`, ognuna con il punto del codice verificato; una voce non usata fa fallire il test):
- `Drained · hp`: il massimo PF di Sfinito è `getDrainedMaxHpReduction`.
- `Enfeebled · str-damage`: stessa `strBased` letta da `getDamagePenalty`.
- `* · Note`: promemoria a video.

**Baseline** (`unexpected`): condizioni 19 (Blinded 1, Confused 3, Deafened 5, Drained 1, Grabbed 3, Paralyzed 1, Restrained 4, Sickened 1, Stupefied 1: tutte `unmapped-key`: Immunity, ActiveEffectLike, RollOption, ItemAlteration, AdjustDegreeOfSuccess, LoseHitPoints); effetti 2 (Courageous Anthem: DamageDice e RollOption). Difetti del loader reali: 0.

**Ratchet.** Il test fallisce se una voce o il totale salgono rispetto alla baseline; se scendono stampa un invito ad abbassarla. Aggiornare: `AUDIT_UPDATE_BASELINE=1 npx vitest run src/audit/loader.fidelity.audit.test.ts --config vitest.audit.config.ts`.

**Prove (casi unitari, senza toccare `pf2e-loader.ts`).** Un analizzatore applicato a una `LoadedCondition` modificata a mano: Assordato senza `conditional` → 2 `predicate-dropped` (il conteggio sale di 2); Spaventato / Maldestro / Affaticato senza regole → il conteggio sale; Privo di sensi senza `grantsDetached` → +1, senza `grants` → ≥ 3; valore azzerato su Off-Guard → `value-unparsed`. Ho anche provato a mano il ratchet abbassando la baseline (Deafened 4, Courageous Anthem tolto): fallisce con "Deafened: 4 → 5 … totale 19 → 20", poi ripristinata.

## Comandi

- `npx vitest run src/utils/conditionRules.spec.test.ts`: 32/32 verdi.
- `npx vitest run src/audit/loader.fidelity.audit.test.ts --config vitest.audit.config.ts`: 11/11 verdi (con baseline), e il caso rosso del ratchet provato.
- `npx tsc -b`: pulito. `npx eslint` sui due test: pulito.
- Worktree nuovo: `npm install` e `npm run generate:pf2e-data` (poi `git checkout public/assets/themes`, nulla da ripristinare).

## Note e cosa NON è verificato

- Non ho fatto la "mutazione" sul codice di produzione (è in sola lettura): che ciascuna `it` dei bug storici diventi rossa col vecchio comportamento non è provato sul codice vecchio; le asserzioni coincidono però con quelle dei test scritti all'epoca delle correzioni (`conditionModifiers.test.ts`), che le prendevano.
- Il test a tabella copre le funzioni pure di `conditionModifiers.ts`; il collegamento con l'interfaccia (`handleHPChange`, `MobileCharacterSheet`, RestModal ...) non è nel test: nessuno controlla che ogni punto in cui i PF salgono chiami `restoreHitPoints` (lezione del 2026-11-13). Un controllo statico sui chiamanti sarebbe un lotto a parte.
- **Possibili lacune (da valutare, non bug certi):** (1) `Courageous Anthem`: l'effetto di libreria ha un `DamageDice` sonico (Discordant Voice) e un `RollOption` che nessuno legge; (2) le `ItemAlteration` di Assordato/Sickened/Stupefied/Grabbed/Restrained e gli `Immunity` (Accecato/Assordato) non sono modellati dal loader: se sono gestiti altrove (es. Assordato sugli incantesimi uditivi), va aggiunta una voce motivata in `INTENTIONALLY_IGNORED` così il ratchet scende.
- Pagine del manuale: il `.txt` porta i numeri di pagina a fondo pagina; il riferimento "p. 410-412" segue questi, non l'indice.

## Da ricontrollare nel browser

Niente: nessun cambiamento di interfaccia.

## Giro 2 (revisione opus, solo `conditionRules.spec.test.ts`)

Test: 35 (32 + 3 `it.fails`), tutti nello stato atteso; `tsc -b` ed eslint puliti. Produzione non toccata.

1. **Privo di sensi a PF > 0 (bloccante, corretto il test).** Il vecchio test fissava il contrario del manuale. Regola (Player Core p. 412): "If you're unconscious and have more than 1 Hit Point… you wake up… You take damage, provided the damage doesn't reduce you to 0 Hit Points… You receive healing other than the natural healing you get from resting." Ora ci sono due `it.fails`, **bug nuovi**:
   - `restoreHitPoints([Privo di sensi], 12, 20)` lascia Privo di sensi (dovrebbe svegliarsi per la guarigione);
   - `restoreHitPoints([Privo di sensi], 12, 5)` lo lascia (dovrebbe svegliarsi per il danno che non porta a 0).
   Causa: `restoreHitPoints` esce subito se `previousHP >= 1`; è l'unico punto in cui `handleHPChange` (desktop) e il mobile toccano le condizioni al variare dei PF, e non ha il ramo "PF > 0". Resta verde (e corretto) il caso 12 → 0 (resta Privo di sensi) e 12 → 12 (lista invariata). Nota di prudenza: un fix dovrà distinguere la guarigione naturale del riposo (non sveglia) dalle altre, e il sonno senza variazione di PF resta com'è. Quando il bug sarà corretto, togliere `.fails` dalle due righe.
2. **Penalità di stato.** `toBeLessThanOrEqual(-4)` → `toBe(-4)` per Percezione e Riflessi (Privo di sensi e Accecato sono entrambi di stato: −4, non −8).
3. **Tetto di Ferito.** Le righe su `dyingMax − 1` (ottenere Ferito, "+", Condannato, perdere Morente) sono ora titolate "SCELTA DI MODELLAZIONE" e non citano più il manuale; nel titolo di quella sul perdere Morente è scritto che per il manuale Ferito 3 diventerebbe 4. Il comportamento resta quello del codice (bug storici B023/B030/B031 invariati).
4. **Condannato ≥ massimo di Morente.** Il modello non ha alcun segnale di morte (nessun flag nelle condizioni; l'unico punto è `effectiveDyingMax`, che ha il minimo a 1). La riga che documentava il minimo 1 è ora titolata "LIMITE DEL MODELLO" e c'è un `it.fails` **(bug nuovo / lacuna)**: Condannato 4 su base 4 (e 5 su base 5) dovrebbe dare massimo 0, cioè morte istantanea "anche senza Morente" (p. 412); oggi dà 1. Per correggerlo servirebbe un segnale di morte (decisione di design: chiedere all'utente).
5. **Percorso del file.** La lettura del proprio sorgente usa `fileURLToPath(import.meta.url)` al posto di `process.cwd()`.
