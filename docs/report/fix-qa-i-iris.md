# Fix QA giro I, riga 4: Iris of the Sky, «Sear the Sky»

## Esito

**Corretto.** Branch `claude/fix-qa-i-iris` (base `lavoro/migliorie-6`), PR in bozza verso `lavoro/migliorie-6`. Il report del QA è [qa-giro-i.md](qa-giro-i.md), riga 4.

Prima: «Sear the Sky» (`solar-flame`) non aveva nessuna riga nel pannello situazionale; dall'interfaccia c'era solo la spunta «+1d6 Fuoco Iride del Cielo (solo se: Solar Flame)» nel pannello dei dadi (aggiungeva il dado ma lasciava il danno perforante) e i pulsanti «Danno persistente 1d6 fuoco» (×2, ×3) comparivano sempre, anche a interruttore spento.

Ora: una sola riga nel pannello situazionale, «Iride del Cielo – Ardere il Cielo» (nome da approvare, vedi sotto). Spento: danno perforante, nessun +1d6, nessun pulsante persistente. Acceso: tutto il danno del Colpo è di fuoco, +1d6 fuoco e persistente 1d6 fuoco (base / ×2 / ×3) compaiono, ognuno una volta sola e senza «solo se» da confermare. Il Colpo con l'Iride spegne l'interruttore (come Bolt of War).

## Cosa dice l'oggetto (description completa del JSON)

«Activate—Sear the Sky, 1 azione (concentrate), **Frequency once per minute**. Make a Strike with the iris of the sky. All damage from this Strike is fire damage and the target takes an additional 1d6 fire damage and 1d6 persistent fire damage.» Nessuna durata. La frequenza (una volta al minuto) resta nel testo dell'oggetto: non è tracciata dall'app (come per Bolt of War). «This Strike»: un Colpo solo, quindi l'interruttore è a uso singolo e si spegne col Colpo. Le regole Foundry sono quattro: `RollOption` `solar-flame` (`toggleable`) e tre `DamageDice` col predicato `solar-flame` (+1d6 fuoco, override del tipo in fuoco, 1d6 persistente fuoco).

## Causa

- Il lettore delle regole proprie dell'arma (`getWeaponOwnRuleModifiers`) risolveva con l'interruttore proprio dell'arma solo i pezzi di schizzo (Bolt of War); per ogni altro pezzo l'atomo `solar-flame` restava una condizione «solo se» da confermare nella finestra dei dadi, con l'interruttore ignorato.
- Il pannello situazionale non faceva nascere la riga dell'interruttore: la regola `DamageDice` del tipo `{item|_id}-damage` non ha un selettore del foglio (`readDamageDice` torna `undefined`) e il codice usciva senza creare il gruppo.

## Correzione

- [weaponOwnRules.ts](../../src/utils/weaponOwnRules.ts): ogni atomo di una regola di danno dell'arma che è un `RollOption` `toggleable` della stessa arma si risolve con l'interruttore (spento la regola non è offerta; acceso nessuna condizione da confermare). Prima solo per lo schizzo.
- [situationalEffects.ts](../../src/utils/situationalEffects.ts): per questi pezzi nasce il gruppo (la riga) dell'interruttore, senza effetti di dado: il +1d6 e il persistente restano il pezzo del Colpo, non un secondo dado da applicare. Nessun doppione: la spunta «solo se» del pannello dadi sparisce perché il pezzo, spento, non c'è; acceso, non ha più condizioni.
- [strikeTraitToggles.ts](../../src/utils/strikeTraitToggles.ts): voce `solar-flame` (`itemToggle`, `singleUse`, solo l'Iride) che spegne l'interruttore col Colpo; voce `KNOWN` in [featSlugConstants.known.ts](../../src/audit/featSlugConstants.known.ts) con il motivo.
- [rollOptionToggleName.ts](../../src/utils/rollOptionToggleName.ts): nome della riga (`solar-flame`), in `ROLL_OPTION_NAMES_TO_APPROVE`.
- Il vecchio test `persistentStrikeRolls.test.ts` («Iris, solar-flame: tre pulsanti e la condizione resta nel titolo») descriveva proprio il difetto: ora attende nessun pulsante da spento e tre pulsanti senza condizione da acceso.

## Altri oggetti con lo stesso buco

Stesso meccanismo (un interruttore proprio dell'arma che governa un pezzo di danno proprio, letto come condizione «solo se» e senza riga nel pannello), ora corretto per tutti con la stessa modifica; una prova sul risultato (`fixQaIIris.test.ts`, «Stesso lettore») verifica che ogni arma di questo tipo abbia la riga:

Blood-Drinker Blade (anche Greater: `drink-life`), Carver-cutter (4 gradi: `chop-down`), Duchy Defender (`alkenstar-criminal`), Fire Poi (`lit-fire-poi`), Glacier Hammer (`grow-icicles`), Hunter's Bow (`hunters-bow-extra-dice`), Hydra Head Club (`reactive-snap`), Lumber Lord's Axe, Mageslayer, Piston Gauntlets, Retribution Axe, Smoking Sword (`stoke-flames`), Storm Hammer (`electrify`), Golden Blade of Mzali (`used-elemental-form`), Chimera Flail (`pouncing-whirl`, `stride-half`, `charging-horns` e i due «usato»). Avevano già la riga: Blood Red Bludgeon, Boastful Hunter, Gloom Blade, Oathbow, Jistkan War Crossbow.

Non sono lo stesso meccanismo (la regola di danno non nomina l'interruttore dell'arma da solo, ma altro: tratto o divinità del bersaglio, o una condizione `not:`), quindi non toccati: Alicorn Lance, Ghosthand's Comet, Monarch, Serithtial, Chimera's Claw, `lit-golden-blade` e `bursting-breath-used` / `head` del Chimera Flail.

Rischio: ho cambiato il comportamento di una ventina di armi insieme (prima il pezzo era una spunta «solo se» sempre visibile, ora è dietro l'interruttore). Le armi che hanno già test (`damageDiceOwnRules`, `weaponOwnRules`, Boastful Hunter, Blood Red Bludgeon, munizioni, pannello) restano verdi; nessuna prova nel browser sulle altre.

## Revisione di #210 (2 medie e un punto del coordinatore)

- **Media 1, attivazioni di un solo Colpo che restavano accese**: voci `singleUse` + `itemToggle` in `STRIKE_TRAIT_TOGGLES` per Piston Gauntlets, Hydra Head Club, Blood-Drinker Blade (+Greater), Carver-cutter (4 gradi), Duchy Defender, Retribution Axe (KNOWN in `featSlugConstants.known.ts`). Test su ognuna (10 armi): il Colpo con l'arma spegne l'interruttore, il Pugno no. Duchy Defender: la spesa è al Colpo, non al «primo danno a segno» (la scheda non distingue colpito/mancato, vedi memoria «niente colpito/mancato senza CA»): chi continua sullo stesso bersaglio la riaccende. Restano accese per scelta: Fire Poi, Mageslayer, Lumber Lord's Axe, Hunter's Bow (stato dell'oggetto o del bersaglio, non un'azione).
- **«Fino alla fine del turno»** (Glacier Hammer, Smoking Sword, Storm Hammer): `tickTurnEffects` ([turnEffects.ts](../../src/utils/turnEffects.ts)) spegne `grow-icicles`, `stoke-flames`, `electrify` a fine turno (il meccanismo esistente, che gira in sessione del GM; fuori sessione la spegne il giocatore).
- **Media 2, pezzi `not: X`**: `getWeaponOwnRuleModifiers` risolve `not:X` (e gli atomi del `nor`) con l'interruttore X dell'arma: X acceso → il pezzo non si offre, spento → nessuna conferma. Test: Glacier Hammer, Smoking Sword, Storm Hammer (spento solo +1 senza conferme, acceso solo 1d6 e niente +1) e Golden Blade of Mzali. Chimera Flail usa lo stesso percorso (gli atomi `not:…-used` e il `nor`): non ho un test dedicato (serve la testa scelta).
- **Punto del coordinatore (FlatModifier)**: decisione del coordinatore: la riga accesa è la conferma, quindi un bonus piatto che dipende solo dagli interruttori propri dell'arma entra direttamente nel danno del Colpo (`weaponToggledFlatDamage` in [weaponOwnRules.ts](../../src/utils/weaponOwnRules.ts), letto da `deriveRuleExtraDamage` di [strikeData.ts](../../src/utils/strikeData.ts) e dall'anteprima di `WeaponsPanel`), senza spunta nella finestra dei dadi. Retribution Axe: +2 nel danno da acceso, niente da spento. Glacier Hammer / Smoking Sword / Storm Hammer: «1 extra» nel danno finché l'interruttore è spento, sparisce da acceso (resta il 1d6). Limiti: il bonus entra come danno extra del tipo dell'arma (nessun massimo con altri bonus di circostanza); Fire Poi (1 persistente solo sul critico) resta un pulsante a parte.
- **Righe del Chimera Flail e simili**: i pezzi che aspettano un interruttore proprio spento (`not:` / `nor`: «soffio usato», «Turbine usato») ora hanno la riga (prima non c'era modo di dire «usato»). Aggiornati i test di `itemModes.test.ts` sul Chimera Flail alla nuova regola (decisione del coordinatore: i `not:`/`nor` si risolvono con l'interruttore, non sono più conferme): testa di drago senza conferma, leone col pezzo di precisione dietro «Turbine», capra con un dado per ogni interruttore (Mezza Falcata / Corna all'Assalto, «usate» spegne). Test nuovo su Chimera Flail con la testa di capra (non visto rosso prima: scritto dopo il codice).
- **Nomi italiani approvati dall'utente** (21, in `ROLL_OPTION_NAME`): «Lama Succhiasangue – Bere la Vita» (la lama è rinominata anche in `equipment.it.json` e nel testo della Blood-Drinker nell'altra mano: nessun «Beve-Sangue» rimasto), «Intagliatore – Abbattere», Flagello della Chimera (Turbine Balzante, Mezza Falcata, Corna all'Assalto, … usate), Difensore del Ducato, Poi di Fuoco – Acceso, Martello del Ghiacciaio – Far Crescere Ghiaccioli, Clava a Testa d'Idra – Morso Reattivo, Ammazzamaghi, Arco del Giuramento, Ascia della Retribuzione, Spada Fumante – Attizzare le Fiamme, Martello della Tempesta – Elettrizzare, Arco del Cacciatore – Dadi Extra, Lama Dorata di Mzali – Forma Elementale usata, Lama Cupa – Luce fioca o oscurità, Mazza Rosso Sangue – Strappare i Denti, Cacciatore Vanitoso – Annoiato / Insultato. Ho controllato che nessuno di questi atomi sia di un altro oggetto.

## Seconda revisione di #210 (3 basse)

- **a) Retribution Axe**: il +2 di circostanza ora passa dal percorso dei bonus tipizzati del Colpo (`flat` di `getClassFeatureStrikeDamage`, [classFeatureStrikes.ts](../../src/utils/classFeatureStrikes.ts), con `bonusType: 'circumstance'` e la regola del massimo), con la riga accesa come conferma e senza spunta. Restano danno extra del tipo dell'arma solo i bonus senza tipo («1 extra» di Glacier / Smoking / Storm). Test rosso prima (nessun +2 tipizzato).
- **b) Nomi**: «Flagello della Chimera – Soffio Esplosivo usato» e «– Turbine Balzante usato» aggiunti; tolta la voce morta `lighting:dim-light` (vince «Illuminazione: penombra»).
- **c) Pouncing Whirl**: voce `chimera-flail:pouncing-whirl` (`singleUse`, solo il Flagello): il Colpo la spegne e accende `…-used` (campo nuovo `setsOnSpend` in [strikeTraitToggles.ts](../../src/utils/strikeTraitToggles.ts), letto da `spendSingleUseStrikeToggles`). Charging Horns resta acceso. Test rosso prima.
- 45 file / 469 test pertinenti verdi, audit featSlug verdi, `importCycles` verde.

## Giri successivi di revisione (terza, quarta, quinta)

- **Test h5 Piston Gauntlets riscritto** sul nuovo comportamento (riga spenta: niente +2d4; accesa: +2d4 senza condizioni; dopo il Colpo la riga si spegne). Per renderlo vero: i dadi dietro un'attivazione a uso singolo sono armati dal Colpo (`armOnAttack`, il meccanismo del Backswing; il giocatore li può spegnere nella finestra).
- **Interruttori di stato** (non a uso singolo): il dado non è una spunta armata al primo attacco (il 2°/3° attacco della stessa finestra non lo riarmava). Entra nel danno di OGNI Colpo come danno extra col suo tipo, finché la riga è accesa (`weaponToggledStateDice` in [weaponOwnRules.ts](../../src/utils/weaponOwnRules.ts) → `deriveRuleExtraDamage`, anche nell'anteprima): Fire Poi +1d4 fuoco, Glacier Hammer 1d6 freddo, Smoking Sword 1d6 fuoco, Storm Hammer 1d6 elettricità, Mageslayer 1d6 mentale, Lumber Lord's Axe 1d6 tagliente, Golden Blade of Mzali 1d6 fuoco (senza forma elementale). `armOnAttack` solo per le attivazioni a uso singolo. Mageslayer e Lumber Lord's Axe sono coperti dallo stesso codice (hanno già tipo e dado: test verdi appena scritti, non visti rossi).
- **Hunter's Bow** (predicato `or`: il suo interruttore, oppure nascosto / non individuato / non notato / bersaglio accecato): con l'interruttore acceso il dado del critico è offerto senza condizioni; spento restano le condizioni vere (mai l'interruttore). È una spunta normale (solo sul critico), senza `armOnAttack`, e la riga non la duplica. Test rosso prima (spento: nessuna spunta).
- 44 file / 477 test pertinenti verdi (prima di Hunter's Bow, poi rilanciati i file toccati), audit 26, `importCycles`.

- **Mageslayer, tipo del danno** (quinta revisione): la description (e Battlecry!, p. 8982-8990) dice «1d6 spirit damage», la regola Foundry ha `damageType: "mental"`. Corretto con l'errata in `fixKnownRuleTypos` ([errataSystem.ts](../../src/data/errataSystem.ts)), non nel JSON: il dado è 1d6 spirituale. Test rosso prima («+1d6 mental»), ora «+1d6 spirit».

## Test visti rossi prima del fix

- Iris: «la riga del pannello esiste» rosso (nessuna riga); «spento: nessun pulsante» rosso (3 pulsanti con `solar-flame` nel titolo e un +1d6 «solo se»); «acceso: +1d6 e persistente senza condizioni» rosso (condizione `solar-flame` ancora lì).
- Stesso lettore: la sonda elencava ~25 armi senza riga (rosso), ora verde.
- Spegnimento col Colpo: rosso togliendo la voce di `STRIKE_TRAIT_TOGGLES`, verde con la voce.

## Comandi eseguiti

- `npx vitest --run src/utils/fixQaIIris.test.ts` (maxForks 2): 5 verdi.
- File collegati (maxForks 2): `persistentStrikeRolls`, `i1Colpi`, `h7SeguitiColpi`, `damageDiceOwnRules`, `weaponOwnRules`, `sf2ColpiLacune`, `lottoH6DadiUnSoloLettore`, `loadedAmmo`, `situationalEffects`, `situationalToggles*`, `rollOptionToggleName*`, `supplementToggleNames`, `situationalToggleCoverage.audit`, `SituationalEffectsPanel*`: verdi (dopo l'aggiornamento di `persistentStrikeRolls`).
- Audit con la config audit: `featSlugConstants` + `ruleCoverage`: 26 verdi.
- test:guardie: esito: da lanciare dopo il via del coordinatore (vedi sotto).

## Non verificato

- Suite completa, `test:isolated`, audit completo, build: CI/coordinatore.
- Nessuna prova nel browser.
- La frequenza «una volta al minuto» non è tracciata.
- Il nome italiano «Iride del Cielo – Ardere il Cielo» è una proposta (termine nuovo, «Sear the Sky» non ha resa nei dati).

## Da ricontrollare nel browser

1. Scheda con l'Iris of the Sky impugnata: nel pannello situazionale c'è la riga «Iride del Cielo – Ardere il Cielo», spenta; nella finestra dei dadi non ci sono «+1d6 fuoco (solo se…)» né i pulsanti persistenti; il danno è perforante.
2. Accesa la riga: il danno del Colpo diventa fuoco, compaiono il +1d6 fuoco e i pulsanti «Danno persistente 1d6 fuoco» (×2, ×3), senza «solo se». Dopo il Colpo la riga si spegne.
3. Fire Poi / Glacier Hammer / Smoking Sword / Storm Hammer: la riga del loro interruttore compare e i pezzi di danno compaiono solo ad interruttore acceso.

## Checklist

1. Test rosso prima del fix: **sì**.
2. Stringhe in entrambe le lingue: **sì** (nome della riga it/en in `ROLL_OPTION_NAME`).
3. Nomi inglesi nell'interfaccia italiana: **sì**.
4. Slug e `_id`: **sì** (slug dell'arma `iris-of-the-sky`, atomo `solar-flame`).
5. Livello: **n.a.**
6. Righe inerti nel pannello: **sì**: la riga ha un effetto reale (accende fuoco, +1d6 e persistente) e non c'è un doppione altrove.
7. Dati calcolati non salvati: **sì**.
8. Desktop e mobile: **n.a.** per il codice.
9. Doppia applicazione: **sì** (un solo +1d6, un solo gruppo di pulsanti persistenti, riga senza effetti di dado).
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: description completa del JSON (Iris of the Sky); manuali .txt non consultati.
12. Advisor: non consultato.

## Decisioni richieste

- Nessuna: «Iride del Cielo – Ardere il Cielo» è approvato dall'utente (via coordinatore). Non è nel glossario (le attivazioni degli oggetti non ci sono). Per le altre ~20 armi non ho inventato nomi italiani: le loro righe usano il nome già risolto da `rollOptionToggleName` (etichetta Foundry o nome dell'oggetto), che per alcune resta in inglese («Lit Fire Poi»): seguito da valutare.

## Lezione nuova / Candidato hook / Candidato strumento

- Nessuna.
