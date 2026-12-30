# Lotto H5: spunte d'azione e dadi extra sul Colpo (L3 e L4 del triage 251)

## Esito

**Parziale: 6 regole K16 (115 → 109): 4 di L4 (Draining Strike, Artery Map, Piston Gauntlets e Exude Demonic Corruption, quest'ultima con un errata), 2 di L3 (Death from Above e Skysunder, entrambi con un errata dal testo ufficiale: decisione del coordinatore). Magnetic Shot (L5) l'ha già fatto per intero il lotto H6 (`ammoExtraDice`): tolto da H5 per non contare i dadi due volte. Bolt of War e il pulsante dello schizzo sono seguiti del lotto S.** Branch `claude/lotto-h5-spunte-colpo` (base `origin/lavoro/migliorie-6` a eb0719b87), PR in bozza verso `lavoro/migliorie-6`, senza CI.

| Misura (audit `ruleCoverage`) | Prima | Dopo |
|---|---:|---:|
| Non coperte nei tipi parziali | 115 | **109** |
| ItemAlteration | 83 | 81 (Death from Above, Skysunder) |
| DamageDice | 28 | 24 |
| GrantItem / CriticalSpecialization | 3 / 1 | 3 / 1 |

Le 7 regole coperte:

| Regola | Come | Visto rosso? |
|---|---|---|
| Draining Strike | spunta con la scelta degli schiavi distrutti (1, 2 dal 10°, 3 dal 18°): +Nd6 spirituale | sì (sonda: nessun dado con la spunta accesa) |
| Artery Map | pulsante persistente 1d6 sanguinamento (1d10 da leggendario in Medicina) col pugnale, condizione «bersaglio fuori guardia» | sì (senza la lettura del dado `match`, 2 test rossi) |
| Piston Gauntlets | spunta +2d4 (il d4 dell'arma) con la condizione dell'attivazione | sì (sonda: nessuna spunta) |
| Magnetic Shot (Lesser, Moderate, Greater) ×3 | **tolto da H5**: lo fa per intero H6 (`ammoExtraDice`, letale, spunta contro il metallo); qui nessun codice né test | — |
| **Death from Above** (L3) | decisione del coordinatore: vince il testo. Description: «Critical Success ... The Strike gains the deadly d8 weapon property and deals an additional 1d6 bludgeoning damage ... 2d6 if you are a master in Athletics, and to 3d6 if you are legendary»; «Success ... adding the deadly d8 weapon property to the attack». Errata (`errataSystem.ts`, `fixKnownFeatRules`, fonte nel commento): dado d6 (i dati hanno d8) e predicato `['death-from-above', 'death-from-above:critical-success']`: i dadi extra non sono più accesi su ogni Colpo in mischia (prima, con «successo critico» scelto nel talento, +1d8 sempre), ma solo con l'interruttore `death-from-above` (come Draining Strike: `TOGGLE_WITH_PICK_OPTIONS`, scelta dell'esito, predefinita «successo»). Il letale d8 è una spunta singola come Follow-Up Assault (`STRIKE_TRAIT_TOGGLES`, `singleUse`), solo in mischia | sì: prima il +1d8 era sempre acceso (sonda con `setFeatDailyPick`); i test «spenta anche con successo critico» e «accesa» sono quelli del nuovo comportamento |
| **Skysunder** (L3) | decisione del coordinatore: vince GM Core, «Divine Retribution» (dono minore): «Activate [two-actions] ... Make a Strike against that foe, dealing an additional damage die on a hit». Errata (`fixKnownRuleTypos`, fonte nel commento): la regola `ItemAlteration` `deadly-d4` dei dati diventa un `DamageDice` di 1 dado del dado dell'arma (d4 del pugnale del clan) con la condizione `divine-retribution`: spunta sul Colpo (come Piston Gauntlets). Il testo sull'enfeebled di un bersaglio impuro (unholy) resta nella description | sì: prima nessuna spunta (la regola non era letta) e il tratto d4 sbagliato nei dati |
| Exude Demonic Corruption | già letta con la spunta `abyssal-corruption` (+1d6 veleno, 2d6 dal 14°, 3d6 dal 20°), ma **anche sui Colpi a distanza**: la description dice «your melee Strikes» e il dato usa il selettore generico `damage`. Errata (`errataSystem.ts`, `fixKnownFeatRules`): selettore `melee-strike-damage`. Il rilevatore la contava non coperta perché valutava la formula a livello 1 | sì per l'arco lungo (rosso: «1d8+2 piercing +1d6 poison»); i livelli 8/14/20 erano già verdi |

## Non fatto, con il motivo (verificato nei dati e nei manuali)

| Regola | Motivo |
|---|---|
| **Bolt of War** (L3, Jistkan War Crossbow): **seguito, lotto S** (deciso dal coordinatore) | l'interruttore c'è (`bolt-of-war`), ma l'attivazione dà anche **10 danni da schizzo perforanti** (`damageCategory: splash`): senza il pulsante dello schizzo la spunta darebbe il tratto `splash` ma non il numero, cioè un effetto a metà. Con il pulsante dello schizzo (sotto) si chiude insieme |
| **Pulsante del danno da schizzo** (seguito, lotto S) | per Bolt of War (10 perforanti), Potent Nectar (1d4 acido) e Tidal Crossbow (1d4 contundente sul critico): un secondo tipo di pulsante accanto a «Danno persistente» (`PersistentStrikeButtons`), con `splashRoll` su `OptionalRollModifier` e un ramo in `mergePersistentReminders`; termine «danni da schizzo» (glossario), `gm.rollSplash` per il GM, non si moltiplica sul critico (`gm.splashNotDoubled`) |
| **Magnetic Shot** ×3 (L5) | lo fa H6 (`ammoExtraDice`, letale, spunta contro il metallo); il rilevatore K16 le conta non coperte (`ammo-dice-without-die`) finché H6 non dà un lettore alla munizione |
| **Spegnimento al Colpo di Draining Strike e United Assault** (seguito, lotto a parte) | la spunta di Draining Strike (come quella di United Assault) resta accesa dopo il Colpo, mentre l'azione si fa una volta per turno: lo spegnimento al Colpo per entrambe va in un lotto a parte |
| **Stonebane** (L4) | il lettore `<strike>-damage` la legge (spunta del solo Colpo `stonestrike`, condizione di bersaglio costrutto/terra), ma non l'ho provata su un Colpo reale (serve la Stone Brawler Dedication) |
| **Artokus's Fire** (L4) | il selettore è `alchemical-bomb-damage` (la bomba): i dadi persistenti sulle bombe alchemiche non sono una spunta dell'arma ma dell'oggetto creato con Advanced Alchemy (azione libera): serve un pulsante sulla bomba |
| **Gird Champion**, **Pummeling Whirlpool**, **Secrets of Steel** (L4) | scelta dell'arma favorita nel flag dell'attore (`{actor|flags.system.godlingWeapon}-damage`); danno in linea di un'azione (11d6 dal 17°: altro percorso, l'azione non è un Colpo); `Bespell Strikes` non è un effetto della scheda |
| **Splash (schizzo)** e resti di H1 (Steelhoof, Claws of the Dragon, Guerrilla Weaponry, Iris of the Sky, Breaker Surki, Feeding Frenzy, Bloodletting Fangs, Potent Nectar, Tidal Crossbow, Kishin Rage) | non cadono nelle stesse forme: o manca il Colpo nell'app o serve il pulsante dello schizzo (lotto S: `splashRoll` su `OptionalRollModifier`, ramo in `mergePersistentReminders`, pulsante accanto a «Danno persistente»; termine «danni da schizzo», `gm.splashNotDoubled`). Restano seguiti |

## File e comportamento

- [activeRules.ts](../../src/utils/activeRules.ts) `TOGGLE_WITH_PICK_OPTIONS` e [featDailyPicks.ts](../../src/utils/featDailyPicks.ts) (`DEFAULT_OPTION_PICKS`, `MOMENT_PICK_OPTIONS`): `draining-strike` come United Assault: interruttore + scelta del momento (numero di schiavi); le opzioni oltre il livello (2 al 10°, 3 al 18°) sono già filtrate dai predicati dei suboptions. Chiave `situational.situation.draining-strike` in `en.ts` / `it.ts` («Colpisci con Colpo Prosciugante (schiavi distrutti: …)»; «schiavi» come da glossario).
- [situationalEffects.ts](../../src/utils/situationalEffects.ts) `readDamageDice`: `dieSize` può essere una formula `match(when(...,"d6"), when(...,"d10"))` (Artery Map); le facce si valutano come numeri.
- [weaponOwnRules.ts](../../src/utils/weaponOwnRules.ts): una regola di danno proprio senza dado (`diceNumber: 2`) aggiunge dadi del dado del Colpo nella presa (`weaponDie`, ricavato da `gripWeapon.damage` in [weaponOptionalModifiers.ts](../../src/utils/weaponOptionalModifiers.ts)). Magnetic Shot (munizione caricata) non è in H5: è del lotto H6 (`ammoExtraDice`), così i dadi non si contano due volte. Il rilevatore K16 dava Magnetic Shot per coperto perché `isWeaponOwnDamageRule` ora accetta una DamageDice senza dado, ma il lettore della munizione non riceve il dado: corretto (`ammo-dice-without-die`, con un test visto rosso), il conteggio vero è 109.
- [ruleCoverage.ts](../../src/audit/ruleCoverage.ts): le formule del rilevatore DamageDice si valutano con un personaggio di 20° livello (non uno vuoto), e con la scelta `drainingStrike: 1` per Draining Strike.
- [situationalToggleCoverage.audit.test.ts](../../src/utils/situationalToggleCoverage.audit.test.ts): tolta la riga `draining-strike|draining-strike` da `KNOWN_MISSING` («gestito altrove»): ora la spunta ha il suo gruppo nel pannello, come chiede il test.
- [MAPPA-APP.md](../MAPPA-APP.md) §2.1 (una riga nuova) e [copertura-regole.md](copertura-regole.md) (115 → 109).

## Regole dal manuale e dalle description

- Draining Strike (description): «you can destroy a thrall ... to have your Strike deal an additional 1d6 spirit damage ... At 10th and 18th level you can destroy up to one additional thrall ... to deal 1d6 damage for each additional thrall destroyed»: dadi = schiavi distrutti (1-3). Il recupero di PF è testo (non un numero della scheda).
- Artery Map: «When you Strike an Off-Guard creature with a weapon from the knife group, you deal 1d6 persistent bleed damage. The damage increases to 1d10 when you are legendary in Medicine»: persistente a pulsante (non nel totale), come gli altri persistenti dei Colpi (H1/F1).
- Piston Gauntlets: «Make a melee Strike ... If this Strike hits, you deal an extra two dice of weapon damage» (attivazione una volta al giorno): +2 dadi del dado dell'arma (d4), spunta con la condizione dell'attivazione (la scheda non traccia gli usi giornalieri).
- Casi limite con test: spunta spenta (nessun dado), scelta predefinita (1), scelta 2 al 10°, scelta 3 al 18°, livello sotto quello del talento (nessuna spunta), una sola scelta possibile (nessuna scelta da offrire), dado dalla Medicina (1d6 e 1d10).

## Comandi eseguiti

- Audit `ruleCoverage` (22 test): 115 → 114 (livello 20 del rilevatore) → 109 (Magnetic Shot ×3 non coperte, test nuovo rosso prima della correzione); verde. Dopo l'unione con H6 (#177, 3ed27bf49): l'eccezione `isAmmoExtraDiceRule && isStrikeBoostAmmo` è prima di `ammo-dice-without-die`, Magnetic Shot non è tra le non coperte (0 occorrenze nel dettaglio), totale del rilevatore **49** (include H3, H6 e gli altri lotti già in base); il test ha ora due casi: Magnetic Shot coperta (rosso con l'ordine sbagliato), Rhino Shot con regola senza dado non coperta.
- Test mirati: `h5SpunteColpo.test.ts` (12), giri su `weapon strike situational loaded feat active h1 h5 necromancer alchemist sf2 optionalRoll classFeature barbarian i18n` + pannelli (177 file, 2017 test: l'unico rosso era `situationalToggleCoverage.audit` per la riga di `KNOWN_MISSING` di Draining Strike, corretta e verde).
- `npx tsc -b` pulito; eslint sui file toccati pulito.
- `test:guardie` e `check:delegato`: dopo il via del coordinatore, esito in fondo (sezione «Controlli pesanti»).

## Controlli pesanti

Dopo il via del coordinatore, uno dopo l'altro: `npm run test:guardie` **tutto verde in 97 s**; `npm run check:delegato -- --base origin/lavoro/migliorie-6 --allow "<18 file>"` **VERDE** (area, residui, CSS nessuno, sezioni di consegna, i18n, `pf2e/` intatto, `tsc -b` 0 errori, eslint 0 problemi su 15 file, fixture QA, 8 file di test). Senza `--audit`.

## Checklist

1. Test rosso prima del fix: **sì** per Draining Strike, Artery Map, Piston Gauntlets (vedi tabella); Exude Demonic Corruption **mai rossa** (già giusta).
2. Stringhe in entrambe le lingue: **sì** (una chiave EN/IT).
3. Nomi inglesi nell'interfaccia italiana: **sì**: «schiavi» (glossario); il resto sono tipi di danno già localizzati.
4. Slug e `_id`: **sì**: feat per `_id` nei test; `draining-strike` è lo slug dell'opzione.
5. Livello: **sì**: sotto il livello del talento nessuna spunta; le scelte 2 e 3 arrivano al 10° e al 18°.
6. Righe inerti nel pannello situazionale: **sì**: Draining Strike ha ora il suo interruttore con la scelta, e il test di copertura lo vuole; nessuna riga informativa.
7. Dati calcolati non salvati nell'inventario: **sì**: nessuno scritto in `equipment`.
8. Desktop e mobile: **n.a. per il codice**; schermate in «Da ricontrollare nel browser».
9. Doppia applicazione: **sì**: Exude Demonic Corruption e Draining Strike restano una sola riga (il dado è nel totale mostrato solo quando la spunta è accesa).
10. Il report dice quello che fa il codice: **sì**; i «non fatti» hanno il motivo verificato.
11. Regola dal manuale: **sì**, sopra (Skysunder da GM Core, Death from Above dalla description).
12. Advisor: **sì**, una consultazione prima di chiedere il via per i controlli pesanti (vedi sotto).

## Test visti rossi prima del fix

- `h5SpunteColpo.test.ts` › Draining Strike (livelli e scelta): rosso prima di `TOGGLE_WITH_PICK_OPTIONS` (sonda sulla spunta accesa: nessun dado).
- `h5SpunteColpo.test.ts` › Artery Map (1d6 e 1d10): rossi togliendo la lettura del `dieSize` come formula (2 test).
- `h5SpunteColpo.test.ts` › Piston Gauntlets: rosso prima del `weaponDie` (sonda: nessuna spunta; `isWeaponOwnDamageRule` non riconosceva la regola senza dado).
- Exude Demonic Corruption, il dado a livello 14 e 20: **mai rossi** (la riga era già giusta; l'errore era nel rilevatore).

## Non verificato

- Nessuna prova nel browser: la spunta di Draining Strike (con la scelta 1-3) nel pannello situazionale e la riga del Colpo con «+Nd6 spirituale»; la spunta +2d4 di Piston Gauntlets.
- Artery Map: provati solo il pugnale (gruppo coltelli) e Medicina leggendaria; **non provati** il caso negativo (un'arma di un altro gruppo, la spada, non offre il pulsante: la condizione `item:group:knife` è filtrata da `filterConditionsForWeapon`) e il livello sotto quello del talento (il talento ha livello 6, il personaggio di prova era 8).
- Il dado extra spirituale di Draining Strike è un dado di tipo diverso da quello del Colpo e **resta dentro la formula** (`extraTypedDice`, come prima): non l'ho messo a parte come i danni piatti di H1 (il punto 3 riguardava il danno piatto).
- `check:delegato --audit`, suite completa e CI: a carico del coordinatore.

## Da ricontrollare nel browser

1. Necromante con Colpo Prosciugante: pannello situazionale → riga «Colpisci con Colpo Prosciugante (schiavi distrutti: scegli il numero sotto)» con il menu 1-2-3 (2 dal 10°, 3 dal 18°); accesa, la carta del Colpo mostra «+1d6 spirituale» (2d6, 3d6). 1440 e 375 px.
2. Guanti a pistone (livello 13): la carta dell'arma offre la spunta «+2d4» con la condizione dell'attivazione.
4. Pugnale con Artery Map: pulsante «Danno persistente 1d6» con la condizione «bersaglio fuori guardia».

## Decisioni richieste

1. ~~**Death from Above**~~ **Chiusa dal coordinatore:** vince la description (d6; dadi solo quando si attiva), correzione via errata con interruttore e scelta dell'esito (fatta, test visto rosso).
2. ~~**Skysunder**~~ **Chiusa dal coordinatore:** vince GM Core (+1 dado dell'arma a segno), correzione via errata (fatta).
3. ~~**Pulsante dello schizzo**~~ **Chiusa dal coordinatore:** lotto S a parte, con Bolt of War (seguito scritto sopra).
Aperta nessuna.

## Advisor

Una consultazione, a lavoro finito e prima dei controlli pesanti. Ha cambiato: (1) Exude Demonic Corruption non era «già giusta»: la prova con l'arco lungo ha mostrato il veleno anche sui Colpi a distanza, corretto con un errata; (2) la description intera di Magnetic Shot (poi tolto da H5: lo fa H6); (3) il report: «7 regole» ora distingue L4, L3 e L5; la riga di Death from Above è una constatazione verificata; (4) l'interruttore di Piston Gauntlets (sotto). Le tre decisioni aperte restano aperte e non le ho prese da sola.
- **Interruttore `piston-gauntlet`:** il pannello situazionale non ha un gruppo per questo `RollOption` (la regola di danno proprio è esclusa dal pannello perché è una spunta del Colpo): la spunta +2d4 porta la condizione `piston-gauntlet` come conferma sulla carta dell'arma e non c'è una riga inerte nel pannello. Come la condizione si legga in italiano sulla carta **non è verificato** (il nome dell'interruttore viene dall'oggetto proprietario, `rollOptionToggleName.ts`): in «Da ricontrollare nel browser».

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: il rilevatore K16 valutava le formule di livello con un personaggio vuoto e contava «non coperta» una regola già letta (Exude Demonic Corruption): un controllo che confronti il numero di righe non coperte con le spunte che il pannello offre davvero toglierebbe i falsi negativi.
