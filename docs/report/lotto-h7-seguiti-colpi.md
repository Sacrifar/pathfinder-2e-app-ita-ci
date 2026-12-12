# Lotto H7: seguiti dei Colpi (spegnimento al Colpo, danno da schizzo, resti di H1)

## Esito

**Parziale, con i punti 1 e 2 chiusi e il punto 3 non fatto con i motivi.** Branch `claude/lotto-h7-seguiti-colpi` (base `origin/lavoro/migliorie-6` a 182e6c10b), PR in bozza verso `lavoro/migliorie-6`.

| Misura (audit `ruleCoverage`) | Dopo H7 |
|---|---:|
| Non coperte nei tipi parziali | base 182e6c10b **36** → H7 **32** |

Base misurata in un worktree temporaneo su 182e6c10b con i dati rigenerati (36, 12.777 regole); il mio branch dopo la rigenerazione dei dati: 32. Escono Tidal Crossbow, Bolt of War (lo schizzo), Potent Nectar (persistente e schizzo, provati) e Steelhoof (provato): netto −4 (il conteggio del rilevatore non è una per una con le regole elencate). Una prima misura a 35 era su un blob vecchio. `stale` è vuoto. Rimane per Jistkan War Crossbow la sola `ItemAlteration` del tratto splash (vedi sotto).

1. **Danno da schizzo** (chiuso): un tiro a parte, mai nel totale, mai moltiplicato sul critico.
   - Regola (Player Core, «Splash Trait», e GM Core): «You don't multiply splash damage on a critical hit»; il danno da schizzo va al bersaglio anche se il Colpo fallisce e si somma al danno iniziale prima di resistenze e debolezze. Per questo il pulsante non ha ×2/×3 e non dipende dall'esito.
   - Tidal Crossbow: «On a critical hit, the bow's additional damage is instead 1d4 bludgeoning splash damage»: il pulsante è «Danno da schizzo (solo su colpo critico)» 1d4 contundente; il 1d4 sul successo resta un'altra regola (il tick esistente).
   - Bolt of War (Jistkan War Crossbow): 10 perforanti da schizzo «for this Strike» con l'interruttore `bolt-of-war` acceso; spento nessun pulsante; con l'interruttore dell'arma stessa non resta nessuna condizione da confermare.
   - Potent Nectar: con la scelta «splash» un pulsante 1d4 acido sul Colpo del nettare, con «persistent» il pulsante persistente (non il contrario); nessun dado nel totale.
   - Elemental Ammunition: il «2 splash fire» della munizione caricata ora è un pulsante di schizzo (prima non c'era): effetto collaterale voluto della stessa regola; due test (`persistentStrikeRolls`, `persistentDamageBonus`) filtravano «tutti i pulsanti» e ora filtrano quelli persistenti, con la nuova attesa sullo schizzo.
2. **Draining Strike e United Assault** (chiuso): voci `singleUse` in `STRIKE_TRAIT_TOGGLES` (`anyStrike`, nessun tratto): il Colpo che apre la finestra dei dadi spegne la spunta, come Follow-Up Assault. Description: Draining Strike «Frequency once per turn ... Make a Strike», United Assault «Make a Strike».
3. **Le regole K16 rimaste di H1**: **una sola chiusa (Steelhoof)**, le altre con il motivo qui sotto. Nessuna regola è stata ignorata con `ignoredOccurrences`.
   - Steelhoof: il Colpo dello zoccolo c'è (viene dal retaggio Ironhoof Centaur: la sonda di H1 aveva guardato un centauro senza quel retaggio); con il talento passa da 1d6 a 1d8 (description: «Your hoof attack deals 1d8 bludgeoning damage instead of 1d6»); test sul risultato finale.

## Non fatto, con il motivo (sonde sul personaggio reale; dove non ho sondato lo dico)

| Regola | Motivo |
|---|---|
| **Breaker Surki** (Digging Wedge) | sondato: il Colpo «claw» c'è; accendendo `digging-wedge-active` il dado resta d4, perché il predicato ha anche `evolution:digging-wedge` (la scelta dell'evoluzione, che la scheda non ha) |
| **Guerrilla Weaponry** | sondato: la cerbottana è «1 piercing» con e senza il talento: l'override tocca solo `diceNumber`, il d4 e il letale d4 della description non sono nei dati: serve un errata dal testo ufficiale, non una forma nota |
| **Iris of the Sky** | delle tre regole sull'interruttore `solar-flame` (1d6 fuoco, tipo fuoco, persistente 1d6 fuoco) K16 lascia non coperta **solo l'`override` del tipo fuoco**: il tipo di un'arma cambia per le scelte salvate sull'oggetto (`applyWeaponOwnDamageType`, `ruleChoices`), non per un interruttore del pannello. I dadi e il persistente sono già letti. Non ho cambiato la riga del Colpo con l'interruttore |
| **Claws of the Dragon** | il Colpo «dragon-claw» dipende da `self:effect:dragon-claws` e dalla stirpe del Dragon Disciple: non l'ho sondato, nessun effetto dell'app che io abbia trovato lo accende |
| **Kishin Rage** | sondato: il Colpo dei corni c'è (retaggio Hungerseed), ma con l'effetto «Kishin Rage» attivo né la riga né i tick del Colpo cambiano: la lettura dell'effetto sul Colpo dei corni non funziona, indagine non fatta |
| **Feeding Frenzy, Bloodletting Fangs** | sondato Feeding Frenzy: con Werecreature Dedication la scheda non ha nessun Colpo `jaws` (nell'elenco dei Colpi c'è il solo Pugno; i Colpi del werecreature stanno nell'effetto di cambio forma). Bloodletting Fangs: non sondato (il Colpo `fangs` del dhampir non l'ho cercato) |
| **Stonebane, Artokus's Fire, Gird Champion, Pummeling Whirlpool, Secrets of Steel** | invariati rispetto a H5 (motivi nel report H5) |
| **Bolt of War: tratto splash e penalità di gittata** | la description: il Colpo «ignor[a] the penalty for making a Strike within your second or third range increment» e «the arbalest gains the splash trait ... for this Strike». Il tratto splash NON è applicato: la sua `ItemAlteration` resta «per azione» (`ITEM_ALTERATION_PER_ACTION_SLUGS`: `jistkan-war-crossbow`), quindi K16 la conta ancora non coperta; la penalità di gittata non è modellata. Il danno da schizzo (il numero) c'è. Seguito: spegnere l'interruttore dell'arma al Colpo e allora applicare il tratto |

## File e comportamento

- [weaponOwnRules.ts](../../src/utils/weaponOwnRules.ts): lo schizzo (dadi `category: 'splash'`, piatto `damageCategory: 'splash'`) diventa un pezzo `splash` del Colpo; `isWeaponOwnDamageRule` lo riconosce; un interruttore `RollOption` dell'arma stessa lo accende o lo spegne senza condizione.
- [weaponOptionalModifiers.ts](../../src/utils/weaponOptionalModifiers.ts): `mergeSplashRolls` unisce i pezzi di una fonte in un `persistentRoll` con `splash: true`, `multiplies: false`; il bonus «Burn It!» non si applica allo schizzo.
- [situationalEffects.ts](../../src/utils/situationalEffects.ts): `readDamageDice` legge lo schizzo dei Colpi dei talenti (solo il selettore `<colpo>-damage`) e lo marca `splash`; le liste generali non lo mostrano.
- [persistentStrikeRolls.ts](../../src/utils/persistentStrikeRolls.ts), [PersistentStrikeButtons.tsx](../../src/components/common/PersistentStrikeButtons.tsx): il pulsante «Danno da schizzo» (`gm.rollSplash`, già nelle due lingue), `data-testid` `strike-splash-button`.
- [strikeTraitToggles.ts](../../src/utils/strikeTraitToggles.ts): Draining Strike e United Assault `singleUse`.
- [ruleCoverage.ts](../../src/audit/ruleCoverage.ts): `Potent Nectar` tra le fonti provate (`STRIKE_SLUG_DICE_PROVEN`).
- Test: [h7SeguitiColpi.test.ts](../../src/utils/h7SeguitiColpi.test.ts) (10 test: risultato finale, pulsanti e spesa della spunta). Aggiornati: `persistentStrikeRolls.test.ts`, `persistentDamageBonus.test.ts` (Elemental Ammunition ora ha anche lo schizzo).
- Docs: [MAPPA-APP.md](../MAPPA-APP.md) §2.1 (due righe nuove).

## Comandi eseguiti

- `npx vitest --run src/utils/h7SeguitiColpi.test.ts --poolOptions.forks.maxForks=2`: 8 verdi.
- Giro mirato (`weapon strike situational persistent loaded h5 h6 featOptionPicks allyExtra effectSuggestions grantedStrike optionalRoll`, 115 file): tutto verde tranne `effectSuggestions.test.ts` (attesa `spell: 157`, trovato 156) e i due test di Elemental Ammunition, corretti. `effectSuggestions` era rosso per il blob dei dati vecchio (prima dell'ingresso di H4); dopo la rigenerazione di `test:guardie` è verde.
- Audit `ruleCoverage` (22 test): verde, 32 (base 36).
- `test:guardie` verde (99 s); poi `allyExtraRules`, `effectSuggestions`, `featOptionPicks`: 41 test verdi. `effectSuggestions` era rosso solo per il blob vecchio: dopo la rigenerazione è verde (157), non c'entra con H7.
- `npx tsc -b`: pulito. `eslint` sui file toccati: vedi sotto.

## Test visti rossi prima del fix

- Draining Strike: «accesa → il Colpo la spegne» rosso (`spendSingleUseStrikeToggles` dava null). United Assault: la spesa non esisteva (stessa voce mancante); la prima versione del test aveva un'attesa sbagliata sul testo e l'ho corretta prima di vedere il rosso per il motivo giusto.
- Tidal Crossbow e Bolt of War: rossi con lo schizzo scartato (ripristinata temporaneamente la riga `return`).
- Potent Nectar «splash»: rosso con la lettura dello schizzo spenta (`splashOfStrike = false`).

## Revisione di #178

- Bolt of War non si accendeva dal pannello: lo schizzo dell'arma dietro il suo interruttore era saltato da `situationalEffects.ts` (era la sola regola che faceva nascere la riga `bolt-of-war`). Ora quella regola (`damageCategory: 'splash'` con predicato) resta una riga del pannello; test sul risultato finale (il pannello contiene `bolt-of-war`, accesa compare il pulsante), visto rosso togliendo la correzione. K16 invariato a 32. Corretto anche l'a capo mancante nel commento di `weaponOwnRules.ts`.

- Seconda revisione di #178: la riga di Bolt of War nel pannello diceva «+10 Perforante»: ora «+10 danni da schizzo di tipo perforante, a parte» (en «+10 piercing splash damage, rolled apart», chiave `situational.splashDamageApart`); test DOM sul testo (`SituationalEffectsPanel.boltOfWar.dom.test.tsx`) e sull'effetto marcato `splash`. In italiano «di tipo perforante» e non «perforanti»: `damageTypeText` dà il nome del tipo al singolare. Aggiornati anche gli attesi di `damageDiceOwnRules.test.ts` (schizzo di Elemental Ammunition: due pezzi, nessuno in `dice`).

## Non verificato

- La guardia di `getAppliedDamageDice` ora esclude anche lo schizzo (`d.splash`): prima Potent Nectar si salvava solo per il suo `critical: false`; i test sulla riga del Colpo (`damageText`) lo coprono per nettare, Tidal Crossbow e Bolt of War acceso (nessun +10).
- Nessuna prova nel browser (vedi sotto). Suite completa, `test:isolated`, audit degli effetti e build: alla CI/coordinatore.
- Tidal Crossbow: il pulsante di schizzo con il tiro di Riflessi (CD 31) della description non è modellato (è un tiro del bersaglio).
- Bolt of War: l'interruttore resta acceso dopo il Colpo, il tratto splash e la penalità di gittata non sono applicati (seguito).
- Il test sullo schizzo di Steelhoof, di Draining Strike e United Assault dopo la spesa è sul risultato finale (riga del Colpo); lo zoccolo con Steelhoof non è stato visto rosso (il comportamento c'era già: il test lo prova).

## Da ricontrollare nel browser

1. Balestra Tidal (livello 13+, equipaggiata): sulla carta dell'arma e nella finestra dei dadi un pulsante «Danno da schizzo (solo su colpo critico): 1d4» contundente, senza i pulsanti ×2/×3.
2. Jistkan War Crossbow: accendere «Bolt of War» nel pannello: compare «Danno da schizzo: 10» perforante; spento sparisce.
3. Munizione elementale (fuoco, moderata) caricata in un arco: accanto al persistente 2d4 un «Danno da schizzo: 2» fuoco.
4. Ancestry Ardande con Caustic Nectar e Potent Nectar (scelta schizzo): il Colpo del nettare ha «Danno da schizzo: 1d4» acido.
5. Necromante con Draining Strike (e Guerriero con United Assault): accendere la spunta, aprire i dadi del Colpo: la spunta si spegne da sola.

## Checklist

1. Test rosso prima del fix: **sì** per schizzo (Tidal, Bolt, Potent Nectar) e Draining Strike; United Assault vedi sopra.
2. Stringhe in entrambe le lingue: **sì**, nessuna stringa nuova (`gm.rollSplash`, `spell.persistentOnCriticalHit`).
3. Nomi inglesi nell'interfaccia italiana: **sì**, «danni da schizzo» dal glossario.
4. Slug e `_id`: **sì**: `draining-strike` / `united-assault` (slug dell'opzione), talenti per `_id` nei test.
5. Livello: **sì**: Potent Nectar a 17, Draining Strike a 10.
6. Righe inerti nel pannello situazionale: **sì**: nessuna riga nuova (lo schizzo è un pulsante, le due spunte sono le righe già esistenti).
7. Dati calcolati non salvati nell'inventario: **sì**.
8. Desktop e mobile: **n.a. per il codice**; schermate in «Da ricontrollare nel browser».
9. Doppia applicazione: **sì**: lo schizzo non è nel totale e non è un tick; Elemental Ammunition: persistente e schizzo restano pulsanti distinti.
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **sì** (Splash Trait, Player Core e GM Core).
12. Advisor: vedi sotto.

## Decisioni richieste

- Nessuna aperta.

## Advisor

- Una consultazione a lavoro committato, prima di chiedere il via ai controlli pesanti. Ha cambiato: (1) la guardia dello schizzo in `getAppliedDamageDice` e i test sulla riga del Colpo; (2) `isWeaponOwnDamageRule` per lo schizzo ora accetta solo quello che il lettore trasforma in pulsante (dadi con un dado o numero piano), più un test che passa tutte le regole di schizzo dei dati (armi e munizioni) e vuole un pulsante per ognuna; (3) Steelhoof provato (la sonda di H1 era sbagliata sul retaggio) e Iris of the Sky, Kishin Rage, Feeding Frenzy, Bloodletting Fangs con motivi sondati o dichiarati non sondati; (4) il Bolt of War: il tratto splash e la penalità di gittata esplicitati come non fatti; (5) `effectSuggestions`: «arriva da H4» non è provato, dichiarato.

## Lezione nuova / Candidato hook / Candidato strumento

- Nessuna.
