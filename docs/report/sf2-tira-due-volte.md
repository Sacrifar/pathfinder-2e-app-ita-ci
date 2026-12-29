# sf2 tirare due volte: «tira due volte» (RollTwice) come spunta sul tiro

## Esito
Fatto per i TALENTI; **la parte «opzione libera sul tiro» NON è fatta** (decisione richiesta al coordinatore, vedi sotto). Branch `lavoro/sf2-tira-due-volte` (da `lavoro/seguiti-finali-2`), niente push. Il motore 3D (@3d-dice) NON è toccato: il tiro lancia `2d20`, che il motore già sa lanciare (iniziativa di gruppo). Cinque dei sei talenti con RollTwice diventano spunte sul tiro (mai sempre attive), con la regola di annullamento fortuna/sfortuna e «una sola fortuna»; Perfect Finisher resta fuori. `ascended-celestial-will` è fatto con il promemoria «una volta all'ora».

**Da sapere subito**
1. **Nessuna sfortuna reale arriva oggi a un tiro del personaggio.** Verificato: la libreria degli effetti attivabili (379 voci) contiene UNA sola regola RollTwice, Orchard's Endurance (`pd-recovery-check`, selettore non letto). Sure Strike, True Target, Ill Omen, Guide the Timeline, Bottled Omen... NON sono nella libreria, quindi non possono essere attivi sul personaggio; e `effectInstances.EFFECT_RULE_KEYS` scarta comunque ogni chiave non elencata (RollTwice compresa). Quindi la regola di annullamento fortuna/sfortuna è provata su funzioni pure e su spunte sintetiche, non con una sfortuna vera.
2. **Decisione per te**: per coprire le sfortune/fortune che vengono da fuori (Master, maledizioni, Deck of Destiny, Halfling...) servirebbero due spunte MANUALI «Fortuna / Sfortuna (tira due volte)» sempre elencate nel pannello. Non l'ho fatto: ogni personaggio le avrebbe sempre nell'elenco «prossimo tiro» (ingombro) e rompe i test che si aspettano elenchi di spunte esatti; è una scelta di prodotto. Alternativa più leggera: aggiungere RollTwice a `EFFECT_RULE_KEYS` e le voci mancanti alla libreria (Sure Strike, Ill Omen, Bit of Luck...), così l'effetto acceso dà la spunta. Dimmi quale (o nessuna).

## Correttivo dopo la revisione (1 media + 3 basse): sostituisce le parti sotto dove in contrasto
- **Media, promemoria mai visto**: l'elenco «prossimo tiro» del pannello (`SituationalEffectsPanel.tsx`) ora mostra `reminderKey` e `reminderText` mentre la spunta è armata (come `OptionalModifierTicks`): vale per tutte le spunte che li hanno, non solo Ascended Celestial. Test sul componente reale (`SituationalEffectsPanel.rollTwice.dom.test.tsx`): non c'è senza spunta armata, compare «Una volta all'ora…» (it) / «Once per hour…» (en) quando armata, sparisce se disarmata; mutazione provata (promemoria tolto → rosso).
- **Bassa 2, Felicitous Riposte solo in mischia**: la spunta porta `weaponPredicate ['item:melee']` (tabella `ROLL_TWICE_WEAPON_PREDICATES`); test: spada sì, arco corto no (`rollTwiceTicks.test.ts`).
- **Bassa 3, Perfected Form perso dopo il 1° attacco**: il tiro salvato conserva i dati dell'arma interi; l'annullamento è un flag a parte (`DiceRoll.rollTwiceCancelled`, letto da `rollDice` e dal ricalcolo 3D). Test sul componente reale `GlobalDiceDisplay.rollTwice.dom.test.tsx` (3D simulato, `Math.random` fisso): spunta «migliore» sul 1° attacco → 2 d20 e niente minimo, il 2° attacco ha di nuovo il minimo; sfortuna + Perfected Form → tiro normale senza minimo, 2° attacco col minimo; due spunte opposte → normale. Mutazioni provate (dati dell'arma modificati come prima; nota di annullamento tolta → rossi).
- **Bassa 4, etichetta «tira due volte» anche con annullamento**: `applyArmedModifiers` aggiunge «; fortune and misfortune cancel out: normal roll» / «; fortuna e sfortuna si annullano: tiro normale» (`rollTwiceCancelNote`, testo letterale en/it come `rollTwiceNote`, nessuna chiave nuova nei dizionari) quando tra le spunte usate ci sono fortuna e sfortuna; il caso Perfected Form + sfortuna lo aggiunge `handleWeaponAttackRoll` (testo anche nelle `labelParts`, quindi nel log). `src/i18n` lanciato (verde).
- Verifiche del correttivo: `tsc -b` 0 errori; `src/utils`, `src/components`, `src/hooks`, `src/i18n`: 854/855 file verdi, l'unico rosso è `handoffArchivio.test.ts` («docs/HANDOFF.md troppo grande», file del coordinatore, non toccato da me); `audit:effects` 24 file / 153 verdi; `check:delegato` sotto.
- File in più rispetto a prima: `SituationalEffectsPanel.rollTwice.dom.test.tsx`, `GlobalDiceDisplay.rollTwice.dom.test.tsx`, `src/utils/optionalRollStore.ts` (nota di annullamento).

## 1. Analisi: cosa dicono i dati e cosa faceva la scheda
Conteggio con `git grep '"key": "RollTwice"'` su `src/data/pf2e` e `src/data/custom-items`: **82 regole in 68 file**, di cui rilevanti per la scheda:

| Categoria | File / regole | Note |
|---|---|---|
| `feats` | 6 / 6 | Incredible Luck (Spadaccino), Felicitous Riposte, Perfect Finisher, Derring-Do, Ascended Celestial Dedication, Discerning Gaze: tutti `keep: higher`, predicati: `charmed-life`, `opportune-riposte`, `finisher:perfect`, `self:effect:panache`+`item:trait:bravado`, `ascended-celestial-will`, `action:sense-motive`+`target:mark:harsh-judgement`; selettori `saving-throw`, `strike-attack-roll`, `skill-check`, `will`, `perception` |
| `feat-effects` | 17 / 20 | effetti dalla libreria (Guide the Timeline, Guided by the Stars, Wish for Luck, Strike True, Critical Moment...) |
| `spell-effects` | 13 / 15 | Sure Strike, True Target, Bit of Luck, Ill Omen, Cinder Gaze, Sage's / Outcast's Curse... (anche `keep: lower`) |
| `equipment-effects` | 6 / 8 | Bottled Omen, Deck of Destiny (weal/woe, `all`), Instinct Crown, Whispering Staff... |
| `equipment`, `other-effects`, `boons-and-curses` | 1+2+2 | |
| `bestiary-*` | 21 / 28 | mostri / GM (effetti del bestiario, abilità di famiglia): fuori dalla scheda del PG |

Selettori usati dalle regole dei talenti e degli effetti: `saving-throw`, `fortitude`/`reflex`/`will`, `skill-check` (e abilità singole), `perception`, `attack-roll`, `strike-attack-roll`, `spell-attack-roll`, `initiative`, `pd-recovery-check`, `check`, `all`.

**Come la trattava la scheda**: per niente. `ruleCoverage.json`: `RollTwice` = «unhandled»; nessuna riga di codice leggeva la regola (le sole occorrenze di «roll twice» erano commenti di un talento dell'Oracolo e di Rimuovi Sfortuna, che non tirano). I tiri partivano da `rollDice('1d20+X')`; il motore 3D lancia le formule che riceve. Il solo precedente di «fortuna» era Perfected Form (`attackMinD20`, minimo del d20).

## 2. Regole di gioco (Player Core, «Fortune and misfortune», letto sul manuale)
- Fortuna = tira due volte e usa il migliore (o ritira); sfortuna = tira due volte e usa il peggiore.
- «You can never have more than one fortune effect or misfortune effect on a single roll»: con più fortune se ne sceglie una; con due sfortune si applica la peggiore.
- Fortuna e sfortuna sullo stesso tiro **si annullano**: tiro normale.

Tradotto in `resolveRollTwice(keeps)` (`src/utils/rollTwice.ts`): nessuno → normale; solo `higher` → 2d20 migliore (anche con più fortune: 2 dadi, mai 3); solo `lower` → 2d20 peggiore; entrambi (anche «2 contro 1») → normale. Perfected Form è una fortuna anch'essa (`weaponRollTwice`): con una sfortuna si annulla (tiro normale, niente minimo), con una spunta «migliore» se ne usa una sola (il doppio tiro; il minimo non si somma).

## 3. Approccio (deciso dopo aver consultato l'advisor, vedi sezione Advisor)
- **Rappresentazione**: la formula resta `2d20+X` (per il motore 3D); `DiceRoll.rollTwice` ('higher'|'lower') dice come tenere; i due d20 diventano UN d20 tenuto (`rolls[d20] = { count: 1, results: [tenuto], total, discarded: [scartato] }`), così tutto ciò che legge il d20 naturale (flag di critico, esito contro la CD/CA, banner) vede un dado solo. Una sola funzione pura `applyRollTwice` usata da `rollDice` (pre-tiro) e da `recomputeRollFrom3DResults` (dadi 3D atterrati). Niente notazione `kh1`/`kl1` (il parser leggerebbe «1» come +1).
- **Spunta** = `OptionalRollModifier.rollTwice`, con `degreeNote`/`degreeNoteIt` («tira due volte, tieni il risultato migliore»); bonus 0.
- **Nessun cambio nei chiamanti di salvezze, abilità, Percezione, attacchi con arma e impulsi**: `buildSaveRollDegree` / `buildCheckRollDegree` ricevono già `armed.used` e portano `rollTwice` dentro `saveRoll` / `degreeRoll`; `rollDice` lo legge da lì. Un solo punto toccato nei componenti: `handleWeaponAttackRoll` (per Perfected Form).
- **Dal collettore generico** (`collectSituationalEffects`): `RollTwice` aggiunta a `EFFECT_KEYS` (kind `roll-twice`). Solo i selettori che il tiro sa raddoppiare (`degreeRollSelector`: salvezze, abilità, Percezione, attacchi con arma): una regola con altri selettori (iniziativa, `pd-recovery-check`, `all`, attacchi con incantesimo / impulso) non entra nel pannello (niente righe informative). Senza condizioni: nessuna spunta (non sempre attiva).
- **Un solo punto di attivazione**: se l'opzione che il predicato nomina è un `RollOption` toggleable dello STESSO talento (Ascended Celestial), la spunta (armata nell'elenco «prossimo tiro» del pannello) È l'attivazione: nessun interruttore a parte, e l'atomo non resta come condizione da confermare. Con un interruttore d'altro tipo (Derring-Do: Panache) la spunta compare solo con quell'effetto acceso, come per gli altri talenti.
- **Spunte d'attacco**: stanno sulla scheda dell'arma, non nel pannello generale (`isWeaponOnlyModifier`: armata dal pannello passerebbe a ogni arma).
- Tick consumato dal tiro come tutte le spunte → «una volta all'ora» = un solo tiro; il promemoria «Una volta all'ora, su un solo tiro salvezza sulla Volontà» è `reminderKey` (en/it).

## 4. Cosa è fatto, talento per talento
| Talento | Spunta | Condizione da confermare |
|---|---|---|
| Ascended Celestial Dedication (12) | Volontà, migliore, promemoria 1/ora | nessuna (la spunta è l'attivazione) |
| Incredible Luck (Spadaccino 18) | tutte le salvezze, migliore | «Charmed Life» |
| Felicitous Riposte (Spadaccino 16) | tiro per colpire dei Colpi (scheda arma, mischia e distanza), migliore | «opportune-riposte» |
| Derring-Do (Spadaccino 10) | prove di abilità, migliore, solo con Panache acceso, mai sull'iniziativa | `item:trait:bravado` |
| Discerning Gaze (Gray Gardener) | Percezione, migliore, mai sull'iniziativa | `action:sense-motive`, `target:mark:harsh-judgement` |
| Perfect Finisher | **non fatto** | l'opzione `finisher:perfect` (RollOption toggleable con suboption + `disabledIf` Panache) non è letta dal collettore |

## 5. Test (con prova di mutazione; `rollTwice.test.ts` scritto prima del modulo, gli altri due dopo il codice, sulla base di una prova esplorativa)
- `src/utils/rollTwice.test.ts` (27): risoluzione fortuna/sfortuna (nessuno, una, due uguali, opposte, 2 contro 1), formula (`1d20±X` → `2d20±X`, i danni e le formule già a due dadi restano), `applyRollTwice` (migliore, peggiore, pareggio, altri dadi intatti, ingresso non modificato), Perfected Form (da solo / con migliore / con sfortuna), `recomputeRollFrom3DResults` (totale col d20 tenuto, flag di critico dal dado TENUTO: 20+1 con «peggiore» = 1 naturale, tiro a due d20 senza `rollTwice` invariato).
- `src/utils/rollTwiceTicks.test.ts` (21): i 6 talenti letti dai dati; per ciascuno spunta, selettori, condizioni, escluso l'iniziativa, solo con Panache (Derring-Do), sopra il livello nessuna spunta, spunta sulle schede arma in mischia/distanza e non nel pannello generale, Ascended: nessun interruttore nel pannello, 1/ora (spunta consumata, secondo tiro normale), promemoria nei due dizionari, fortuna+sfortuna armate insieme → normale, due fortune → una.
- `src/hooks/useDiceRoller.rollTwice.dom.test.tsx` (8): percorso reale del hook (provider vero): formula `2d20+5`, un d20 tenuto + scartato, totale = tenuto + modificatore, dadi 3D atterrati, critico dal dado tenuto, chiave `rollTwice` esplicita `undefined` che vince sui dati di grado (annullamento con Perfected Form), danni non toccati, minimo di Perfected Form non somma.
- **Mutazioni provate e ripristinate** (`// MUTATION`, nessuna rimasta, `grep MUTATION src` vuoto): (a) `applyRollTwice` tolto da `rollDice` e (b) da `recomputeRollFrom3DResults` → 13 test rossi insieme alla (c) annullamento fortuna/sfortuna invertito; (d) tolto l'interruttore proprio (Ascended) e (e) tolto `rollTwice` da `isWeaponOnlyModifier` → 8 rossi (Ascended, Felicitous, annullamento).

## 6. Verifiche
`tsc -b` 0 errori; eslint 0 errori sui file toccati (5 avvisi `react-refresh` che c'erano già); 148 file / 1348 test pertinenti verdi (spunte, grado dei tiri, pannello, hook, `src/i18n`, `GlobalDiceDisplay`, audit dei toggle); `vitest.audit.config.ts` (audit:effects) 24 file / 153 test verdi. Suite completa NON lanciata (la fa il coordinatore sullo stato integrato). Un comando alla volta, vitest con 3 fork.

## 7. Audit toggle
`ascended-celestial-dedication|ascended-celestial-will`: da «da implementare (media)» a «eccezione: gestito altrove» (spunta sul tiro, nessun interruttore nel pannello). Non è «rimossa» perché il pannello continua a non avere un gruppo per quell'opzione, di proposito: l'attivazione è la spunta.

## 8. File toccati (per `--allow`)
Nuovi: `src/utils/rollTwice.ts`, `src/utils/rollTwice.test.ts`, `src/utils/rollTwiceTicks.test.ts`, `src/hooks/useDiceRoller.rollTwice.dom.test.tsx`, `docs/report/sf2-tira-due-volte.md`.
Modificati: `src/types/dice.ts`, `src/hooks/useDiceRoller.tsx` (≈15 righe: opzione `rollTwice`, formula `2d20`, `applyRollTwice`, campo sul tiro), `src/utils/rollFrom3DResults.ts` (`applyRollTwice` al posto della somma diretta), `src/utils/situationalEffects.ts` (kind `roll-twice`, selettori, interruttore proprio, spunta, promemoria), `src/utils/saveRollDegree.ts`, `src/utils/checkRollDegree.ts` (portano `rollTwice`), `src/utils/weaponOptionalModifiers.ts` (spunta d'attacco solo sulla scheda arma), `src/components/common/GlobalDiceDisplay.tsx` (3 righe: Perfected Form vs fortuna nell'attacco con arma + import), `src/components/desktop/SituationalEffectsPanel.tsx` (riga `roll-twice` nei gruppi + import), `src/i18n/en.ts`, `src/i18n/it.ts` (1 chiave), `src/utils/situationalToggleCoverage.audit.test.ts` (1 riga), `src/utils/gmRollsLog.ts` + `gmRollsLog.test.ts` (il testo del log mostra anche il d20 scartato). Giro di rilettura dei percorsi che riusano una formula salvata: nessuno (la finestra lancia sempre formule nuove: `handleManualRoll` costruisce `1dN`, il lancio 3D usa la formula del tiro corrente, `SurvivalHeader` è montato una sola volta e con `buildSaveRoll`; solo `SituationalEffectsPanel` stampa il `kind` degli effetti).
`GlobalDiceDisplay.tsx` e `useDiceRoller.tsx`: poche righe, come da brief (nessuna modifica al motore 3D né alla logica di lancio dei dadi).

## 9. Advisor (consultato PRIMA di scegliere l'approccio, dopo l'analisi)
Esito: la condizione di stop non scatta (il lancio 3D è guidato dalla formula; `Nd20` già esiste). Consigli seguiti: formula `2d20+X` + flag sul tiro (come `halved`/`doubled`), niente `kh1`; normalizzazione a UN d20 tenuto con il dado scartato a parte, con una funzione pura chiamata sia da `rollDice` sia dal ricalcolo 3D (cerca prima `sides === 20` / `results[0]` fuori da `data/module`: RollOutcome, rollBanner, gmCheatSheet e flatCheck leggono `results[0]`, ora il dato tenuto); regola di annullamento in UNA funzione pura con test, letta sul Player Core e non a memoria; Perfected Form come fortuna sullo stesso tiro con test di entrambe le combinazioni; **seam dei chiamanti**: `rollTwice` nei dati `saveRoll`/`degreeRoll` costruiti da `armed.used`, quindi nessuna modifica a SurvivalHeader / CombatColumn / MobileCharacterSheet; ticks dal collettore generico (provato, blast radius verificato con audit toggle + situational + loader), testo in `degreeNote`/`degreeNoteIt` (altrimenti l'etichetta direbbe «+0 Nome»), `initiative` escluso per abilità/Percezione; una sola attivazione per Ascended Celestial (spunta, non interruttore + spunta) con 1/ora come promemoria; conteggio rifatto per categoria con `git grep`.

## 10. Seguiti e limiti (non fatti)
1. **Perfect Finisher** (`finisher:perfect`): azione da 1 azione «Colpo tirando due volte l'attacco»; l'opzione è un RollOption con suboption e `disabledIf` Panache che il collettore non legge (la riga audit `perfect-finisher|finisher` è già «gestito altrove» per il rilevatore del talento). Candidato: spunta sull'attacco con Panache.
2. **Effetti con RollTwice fuori dalla libreria** (Sure Strike, True Target, Bit of Luck, Ill Omen, Guide the Timeline, Guided by the Stars, Wish for Luck, Strike True... ~25 regole nei dati): non sono nella libreria degli effetti attivabili (vedi «Da sapere subito»), quindi non esiste un modo di accenderli sulla scheda: NIENTE di questo è fatto né provato. Quelli senza predicato (Sure Strike) sarebbero comunque scartati dal filtro del collettore (`predicate === undefined`). Le spunte dei talenti sono l'unico percorso reale.
3. **Selettori non letti**: `initiative` (Combat Premonition, Laurel of the Empath), `pd-recovery-check` (Orchard's Endurance, già riga in `loader.fidelity.audit`) e gli attacchi con incantesimo / impulso (Lesson of the Splintered Aegis). `all` / `check` (Critical Moment, Deck of Destiny) sono mappati da `degreeRollSelector` a una spunta su salvezze, abilità e Percezione (mai sugli attacchi, che hanno selettori propri): per il codice, NON provato con una regola reale (nessun talento ne ha). `lore-skill-check` è mappato.
4. **Dado scartato**: la finestra mostra il totale e l'etichetta «tira due volte, tieni il risultato migliore»; il d20 scartato è nel dato `rolls[].discarded`, si vede nei dadi 3D e ora anche nel log dei tiri (`gmRollsLog.rollDiceText`: «2d20+5 [17, 7]», con test). Non è nel banner.
5. `ruleCoverage.json` dice ancora `RollTwice: unhandled`: ora è «partial» (talenti dalle spunte sul tiro); il file è fuori dall'elenco dei file consentiti, lo aggiorna chi tiene il tracker (`docs/EFFECTS-AUDIT.md`).
6. `StatsHeader.tsx` (desktop) non è montato da nessuna parte: non toccato; se tornasse in uso il suo `handleRoll` dovrebbe passare `rollTwice: rollTwiceOf(armed.used)`.

## Da ricontrollare nel browser
1. Scheda con Celestiale Asceso (Dedica, livello ≥12): tiro della Volontà senza spunta → un d20; con la spunta armata nell'elenco «prossimo tiro» del pannello situazionale (non c'è un interruttore a parte) → due d20 3D, uno scartato, totale col migliore; etichetta «tira due volte»; il promemoria «una volta all'ora»; il tiro successivo è normale (spunta consumata).
2. Spadaccino 10+ con Derring-Do: con Panache spento nessuna spunta; acceso, la spunta sulle abilità (condizione «bravado»), non sull'iniziativa.
3. Spadaccino 16 (Felicitous Riposte): nella finestra dei dadi della spada la spunta «tira due volte» sul tiro per colpire; armata → 2 d20 3D e un solo totale; il pannello generale NON la elenca.
4. Fortuna + sfortuna insieme (due spunte opposte, p. es. con un effetto personalizzato) → tiro normale a un d20; due fortune → due d20, non tre.
5. 20 naturale e 1 naturale con «peggiore»: banner di critico dal dado tenuto.

Lezione nuova: nessuna.
Candidato strumento: un test di coerenza che confronta `ruleCoverage.json` con i rilevatori reali (RollTwice è passato da «unhandled» a gestito senza che il file se ne accorgesse).
