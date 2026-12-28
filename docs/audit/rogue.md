<!-- audit-summary: {"name":"rogue","kind":"class","total":122,"A":44,"B":73,"C":0,"D":0,"P":5,"V":122} -->
# Audit classe: rogue

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 122 · A 44 · B 73 · C 0 · D 0 · P 5. **Verificate a mano: 122/122**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (27)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Avenger | 1 | P | A | V | regole: ActiveEffectLike+GrantItem+ChoiceSet+Strike+CriticalSpecialization+ItemAlteration; calcolato: racket_avenger in classSpecializations/rogueRacket; Intimidazione e Religione addestrate + abilita' divina della divinita' (specializationSkills); armatura media come il Ruffian (classProgressions); Dedizione del Vendicatore come talento bonus (rogueAvenger.ts, grantedBy racket:avenger:dedication); arma preferita addestrata con grado delle armi semplici (weaponFamiliarity); Attacco furtivo e specializzazione critica (bersaglio impreparato) come tick sull'arma preferita; niente Surprise Attack nelle iniziative. Abilita' divina gia' concessa da un'altra fonte: slot extra automatico (overlap); abilita' iniziali 3+Int (skillTrainingSlots); Hunt Prey: gestione prede nel RogueModal, +2 Cercare/Seguire tracce (classFeatureChoices 'avenger') e promemoria gittata (weaponRange). Non calcolato: Forza come attributo chiave (a mano), 'preda' dello sneak attack lasciata al giocatore; rif: classSpecializations, classFeatureChoices, rogueRacket, rogueSneakAttack | - |
| Eldritch Trickster | 1 | P | B | V | regole: ChoiceSet+GrantItem; calcolato: scelta dell'archetipo da incantatore nel RogueModal (character.eldritchTricksterArchetype); la Dedizione e' concessa come talento bonus (grantedBy eldritch-trickster, rigenerata a ogni ricalcolo, rimossa se cambia racket). Magical Trickster di livello 2 per questo racket (getEffectiveFeatLevel nel FeatBrowser). Non calcolato: attributo chiave a scelta (impostabile a mano); eventuali scelte interne della dedizione si fanno dal talento; rif: classSpecializations, rogueEldritchTrickster, rogueRacket | M |
| Mastermind | 1 | P | A | V | regole: ActiveEffectLike+ChoiceSet; regole: ActiveEffectLike+ChoiceSet; calcolato: Societa' addestrata e seconda abilita' a scelta (Arcana/Natura/Occultismo/Religione) scelta nel RogueModal (character.mastermindSkill -> specializationSkills). Non calcolato: Ricordare Conoscenze -> impreparato (usare il tick Sneak Attack), Int come attributo chiave; rif: classSpecializations, rogueRacket | - |
| Rogue's Racket | 1 | P | A | V | regole: ChoiceSet+GrantItem; regole: ChoiceSet+GrantItem; scelta racket tramite classSpecializationId (racket_*) letta da getCharacterRacket; abilita' addestrate applicate; descrizioni in classSpecializations.ts corrette sul testo Foundry (fix-rogue). Racket Avenger modellato (rogueAvenger.ts); rif: rogueSimpleFeats | L |
| Ruffian | 1 | P | A | V | regole: ItemAlteration+ActiveEffectLike+CriticalSpecialization; regole: ItemAlteration+ActiveEffectLike+CriticalSpecialization; calcolato: Intimidazione addestrata, armatura media addestrata/esperta 13/maestra 19 (classSpecializationOverrides racket_ruffian), sneak attack con qualunque arma con limite dado (fix-rogue). Non calcolato: critical specialization vs impreparato come tick manuale sull'arma (promemoria sul danno critico), Forza come attributo chiave; rif: classSpecializations, rogueRacket, rogueSneakAttack | - |
| Scoundrel | 1 | P | A | V | regole: ActiveEffectLike+Note; Inganno e Diplomazia addestrate; impreparato dopo la finta e Passo gratuito; gestito al tavolo (decisione utente): solo testo/nota, nessuna implementazione necessaria; rif: classSpecializations, rogueRacket | - |
| Sneak Attack | 1 | P | A | V | regole: ActiveEffectLike+RollOption+ItemAlteration+DamageDice; tick opzionale Nd6 per arma; impreparato confermato dal giocatore; gestito al tavolo (decisione utente): solo testo/nota, nessuna implementazione necessaria; rif: classAbilityProgressions, errataSystem, gameRuleValidator, rogueManualTicks, rogueRacket +3 | - |
| Surprise Attack | 1 | P | A | V | regole: EphemeralEffect; Inganno/Furtivita' come abilita' d'iniziativa; bersagli impreparati al round 1 a cura del giocatore; gestito al tavolo (decisione utente): solo testo/nota, nessuna implementazione necessaria; rif: initiativeSkill, rogueSimpleFeats | - |
| Thief | 1 | P | A | V | regole: FlatModifier+ActiveEffectLike; regole: FlatModifier+ActiveEffectLike; Furto addestrato; Destrezza al posto di Forza al danno con Colpi in mischia con arma finesse (damageBreakdown, usa la Des se maggiore della For). Fix fix-rogue; rif: classSpecializations, rogueRacket | - |
| Deny Advantage | 3 | P | B | V | regole: ActiveEffectLike; regola di fiancheggiamento/posizione gestita al tavolo (scheda cartacea): solo testo, nessuna implementazione necessaria (decisione utente); rif: rogueSimpleFeats | - |
| Weapon Tricks | 5 | P | A | V | regole: CriticalSpecialization; regole: CriticalSpecialization; esperta in semplici/marziali/disarmato a 5 (classProgressions); tick manuale 'Specializzazione critica (bersaglio impreparato)' sull'arma agile/finesse dal liv. 5, solo sul danno critico, promemoria sul tiro (getRogueCriticalSpecializationModifiers). L'effetto dell'arma resta applicato a mano; rif: rogueSimpleFeats, rogueSneakAttack | - |
| Evasive Reflexes | 7 | P | A | V | regole: AdjustDegreeOfSuccess; Riflessi maestro a 7; successo->critico come nota sul tiro; gestito al tavolo (decisione utente): solo testo/nota, nessuna implementazione necessaria; rif: rogueSimpleFeats | - |
| Perception Mastery | 7 | P | A | V | regole: ItemAlteration; Percezione maestro a livello 7 da classProgressions (prog(2,[7,3],[13,4])); rif: rogueSimpleFeats | - |
| Weapon Specialization | 7 | P | A | V | regole: FlatModifier+AdjustModifier; +2/+3/+4 danni per competenza esperta/maestra/leggendaria dal livello 7 (weaponSpecialization.ts, DEFAULT_LEVELS 7/15), mostrato in damageBreakdown; rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, rogueSimpleFeats +1 | - |
| Debilitating Strike | 9 | P | A | V | regole: GrantItem+RollOption+Note; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; rif: rogueDebilitations, rogueSimpleFeats | - |
| Debilitating Strikes (file mancante) | 9 | ? | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; nessun rif. | - |
| Rogue Resilience | 9 | P | A | V | regole: AdjustDegreeOfSuccess; Tempra esperta a 9; successo->critico come nota sul tiro; gestito al tavolo (decisione utente): solo testo/nota, nessuna implementazione necessaria; rif: rogueSimpleFeats, saveDegreeUpgrades | - |
| Rogue Expertise | 11 | P | A | V | senza regole; CD di classe esperta a livello 11 (classProgressions classDC prog(1,[11,2],[19,3])); rif: rogueSimpleFeats | - |
| Greater Rogue Reflexes | 13 | P | A | V | regole: AdjustDegreeOfSuccess+Note; Riflessi leggendario a 13; gradi di successo come nota sul tiro; gestito al tavolo (decisione utente): solo testo/nota, nessuna implementazione necessaria; rif: rogueSimpleFeats | - |
| Light Armor Expertise | 13 | P | A | V | senza regole; senza regole; armatura leggera e senza armatura esperte a 13 (classProgressions); Ruffian: anche media; rif: rogueSimpleFeats | - |
| Master Tricks | 13 | P | A | V | senza regole; competenza maestra in semplici/marziali/disarmato a 13 (classProgressions); rif: rogueSimpleFeats | - |
| Perception Legend | 13 | P | A | V | senza regole; Percezione leggendaria a 13 (classProgressions); rif: rogueSimpleFeats | - |
| Double Debilitation | 15 | P | A | V | regole: RollOption+Note; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; rif: rogueSimpleFeats | - |
| Greater Weapon Specialization | 15 | P | A | V | regole: AdjustModifier; +4/+6/+8 a livello 15 (weaponSpecialization.ts); rif: rogueSimpleFeats | - |
| Agile Mind | 17 | P | A | V | regole: AdjustDegreeOfSuccess; Volonta' maestro a 17; successo->critico come nota sul tiro; gestito al tavolo (decisione utente): solo testo/nota, nessuna implementazione necessaria; rif: rogueSimpleFeats | - |
| Light Armor Mastery | 19 | P | A | V | senza regole; senza regole; armatura leggera e senza armatura maestre a 19 (classProgressions); Ruffian: anche media; rif: rogueSimpleFeats | - |
| Master Strike | 19 | P | A | V | regole: GrantItem; CD di classe maestra a 19; promemoria della CD per il TS Tempra del bersaglio mostrato nel RogueModal (getMasterStrikeDC); esito paralizzato/ucciso gestito al tavolo; rif: RogueModal, rogueSimpleFeats | - |

## Talenti (92)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Nimble Dodge | 1 | R | A | V | regole: RollOption+FlatModifier; toggle roll option nimble-dodge (reazione, attivazione manuale) + FlatModifier ac +2 circostanza dalla pipeline generica delle regole di talento (recalcModifiers/activeRules); nessun rif. | - |
| Overextending Feint | 1 | P | B | V | regole: Note; Note skill-check non applicata; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Plant Evidence | 1 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Tumble Behind (Rogue) | 1 | P | B | V | regole: RollOption+EphemeralEffect+Note; EphemeralEffect non letto; pathbuilderImport lo cita solo per risolvere il nome; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); rif: pathbuilderImport | L |
| Twin Feint | 1 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Brutal Beating | 2 | P | B | V | regole: Note; Note strike-damage (spaventato 1 sul critico) non applicata; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Clever Gambit | 2 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Distracting Feint | 2 | P | B | V | regole: Note; penalita' -2 al bersaglio, effetto sul nemico non tracciato; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Minor Magic | 2 | P | A | V | senza regole; calcolato: innateSpellSourcesClass (FrlhErsjR6fEn6kX): tradizione a scelta e due trucchetti comuni a volonta' nel piano talenti; attacco/CD incantesimi addestrati con Carisma dalle statistiche innate. Cast a Spell: azione generale; rif: innateSpellSourcesClass, rogueSimpleFeats | - |
| Mobility | 2 | P | B | V | senza regole; nessuna regola; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); rif: CommanderModal, TacticBrowser, TacticsPanel, pf2e-loader, tactics +1 | L |
| Strong Arm | 2 | P | A | V | regole: AdjustStrike; +10 piedi all'incremento di gittata delle armi lanciate (weaponRange.ts, hasStrongArmFeat); rif: weaponRange | - |
| Unbalancing Blow | 2 | P | B | V | regole: Note; Note strike-damage (impreparato sul critico) non applicata; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Underhanded Assault | 2 | 2a | P | V | regole: FlatModifier; regole: FlatModifier; FlatModifier -2 Furtivita' dalla pipeline generica; lo Strike finale e' testo. Rimossa la regola inventata getUnderhandedAssaultBonus (fix-rogue); nessun rif. | L |
| Battle Assessment | 4 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Dread Striker | 4 | P | B | V | regole: EphemeralEffect; spunta manuale sul danno dell'arma con promemoria (bersaglio spaventato = impreparato); condizione non tracciata (rogueManualTicks.ts); rif: rogueManualTicks | - |
| Head Stomp | 4 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Magical Trickster | 4 | P | A | V | regole: DamageDice; calcolato: tick Sneak Attack (dadi di precisione) sul danno degli incantesimi con tiro per colpire (getMagicalTricksterSpellModifiers, selettore spell-damage), applicato nel tiro di danno prima del raddoppio critico; bersaglio impreparato e una volta per bersaglio a cura del giocatore. Livello 2 per l'Eldritch Trickster applicato nel FeatBrowser; rif: rogueEldritchTrickster, rogueSimpleFeats, rogueSneakAttack | - |
| Mug | 4 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Poison Weapon | 4 | 1a | P | V | regole: ItemAlteration; contatore giornaliero (livello) nel RogueModal, 'Applica veleno' consuma un veleno e offre la spunta 1d4 veleno sul danno dell'arma (rogueDailyResources.ts, azzerato dal riposo lungo). Nessun inventario veleni: il veleno applicato lo gestisce il giocatore (segna 'esaurito'); rif: rogueDailyResources | - |
| Predictable! | 4 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Reactive Pursuit | 4 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Sabotage | 4 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Scoundrel's Surprise | 4 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| The Harder They Fall | 4 | P | B | V | regole: RollOption+Note; Note skill-check (1d6 + sneak attack su Sgambetto) non applicata; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Twin Distraction | 4 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Analyze Weakness | 6 | 1a | A | V | regole: RollOption+DamageDice; regole: RollOption+DamageDice; toggle analyze-weakness + precisione 2d6/3d6/4d6: aggiunto btwn() a formulaEvaluator (fix-rogue), test formulaEvaluator; nessun rif. | - |
| Anticipate Ambush | 6 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Far Throw | 6 | P | A | V | regole: AdjustModifier; promemoria -1 (invece di -2) per incremento di gittata sulle armi lanciate (weaponRange.ts, mostrato nella riga gittata dell'arma); le penalita' non sono applicate ai tiri; rif: weaponRange | - |
| Fog Cloak | 6 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Gang Up | 6 | P | B | V | regole: ActiveEffectLike; regola di fiancheggiamento/posizione gestita al tavolo (scheda cartacea): solo testo, nessuna implementazione necessaria (decisione utente); nessun rif. | - |
| Light Step | 6 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Shove Down | 6 | L | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Slice and Swipe | 6 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Sly Disarm | 6 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Twist the Knife | 6 | 1a | B | V | senza regole; sanguinamento persistente pari ai dadi sneak attack, valore non calcolato; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Watch Your Back | 6 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Ambushing Knockdown | 8 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Bullseye | 8 | 1a | P | V | regole: RollOption+FlatModifier; calcolato: toggle bullseye + FlatModifier attack +1 circostanza (pipeline generica). Non calcolato: ignorare occultamento/copertura del bersaglio; nessun rif. | L |
| Delay Trap | 8 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Improved Poison Weapon | 8 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Inspired Stratagem | 8 | P | P | V | regole: GrantItem; promemoria: contatori alleati (0-5) e alleati che hanno usato la reazione nel RogueModal (rogueDailyResources.ts), azzerati dal riposo lungo; nessun modello alleati e nessun tiro doppio automatico; rif: rogueDailyResources | - |
| Loaner Spell | 8 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Nimble Roll | 8 | P | A | V | regole: FlatModifier; FlatModifier reflex +2 circostanza con predicato nimble-dodge (stesso toggle di Nimble Dodge, pipeline generica); Passo di 3 m solo testo; nessun rif. | - |
| Opportune Backstab | 8 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Predictive Purchase (Rogue) | 8 | P | A | V | regole: GrantItem; Prescient Planner e Prescient Consumable concessi come talenti bonus (rogueGrantedFeats.ts, grantedBy rogue:predictive-purchase). Non calcolato: pescare l'oggetto in 2 azioni (testo); rif: rogueGrantedFeats | - |
| Ricochet Stance (Rogue) | 8 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Sawtooth Grapple | 8 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Sidestep | 8 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Sly Striker | 8 | P | A | V | regole: DamageDice; DamageDice precisione 1d6 (2d6 con 3+ dadi sneak dal liv. 14) con diceNumber da flags.system.sneakAttackDamage.number (impostato dalle ActiveEffectLike di Sneak Attack via buildRuleFlags): tick opzionale sul danno; predicati item:tag:sneak-attack/non impreparato lasciati al giocatore (non verificato a runtime); nessun rif. | M |
| Subtle Shank | 8 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Swipe Souvenir | 8 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Tactical Entry | 8 | L | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Deny Support | 10 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Eldritch Debilitations | 10 | P | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; rif: rogueDebilitations | - |
| Heartless Debilitations | 10 | P | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; rif: rogueDebilitations | - |
| Methodical Debilitations | 10 | P | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; rif: rogueDebilitations | - |
| Nimble Strike | 10 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Precise Debilitations | 10 | P | A | V | regole: DamageDice+ItemAlteration; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; 2d6 precisione come dado opzionale; rif: rogueDebilitations | - |
| Sneak Adept | 10 | P | B | V | regole: AdjustDegreeOfSuccess; spunta manuale sulle prove di Furtivita' (azione Furtivita': fallimento -> successo), solo nota sul tiro (rogueManualTicks.ts); rif: rogueManualTicks | - |
| Tactical Debilitations | 10 | P | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; rif: rogueDebilitations | - |
| Vicious Debilitations | 10 | P | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; rif: rogueDebilitations | - |
| Bloody Debilitation | 12 | P | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; 3d6 sanguinamento come dado opzionale non raddoppiato; rif: rogueDebilitations | - |
| Coordinated Distraction | 12 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Critical Debilitation | 12 | P | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; tick solo su critico con CD di classe nel nome; rif: rogueDebilitations | - |
| Deadly Poison Weapon | 12 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Fantastic Leap | 12 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Felling Shot | 12 | 2a | B | V | senza regole; TS Riflessi del bersaglio vs CD di classe non calcolato; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Preparation | 12 | 1a | B | V | senza regole; reazione extra: nessun contatore reazioni; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Ricochet Feint | 12 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Spring from the Shadows | 12 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Defensive Roll | 14 | L | B | V | senza regole; una volta ogni 10 minuti: nessun tracker; rogueSimpleFeats lo cita solo come detector; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Instant Opening | 14 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Leave an Opening | 14 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Stay Down! | 14 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Blank Slate | 16 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Cloud Step | 16 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Cognitive Loophole | 16 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Cutthroat Grapple | 16 | R | B | V | regole: RollOption+DamageDice; DamageDice persistente (1d6 sanguinamento) non letta da readDamageDice (esclude category persistent): toggle cutthroat-grapple senza effetto calcolato; nessun rif. | L |
| Dispelling Slice | 16 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Perfect Distraction | 16 | 1a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Steal Spell | 16 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Swift Elusion | 16 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Implausible Infiltration | 18 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Implausible Purchase (Rogue) | 18 | P | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Powerful Sneak | 18 | P | B | V | senza regole; spunta manuale sul danno dell'arma con promemoria (ignora immunita'/resistenza alla precisione, dadi < 3 valgono 3 dopo Furtivita'); il tick Sneak Attack resta Nd6 fisso (rogueManualTicks.ts); rif: rogueManualTicks | - |
| Sanguine Evasion | 18 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Enduring Debilitation | 20 | L | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Extradimensional Stash | 20 | P | B | V | senza regole; spazio da 5 Bulk: l'inventario non lo gestisce; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Hidden Paragon | 20 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Impossible Striker | 20 | P | B | V | senza regole; il tick Sneak Attack e' manuale e disponibile anche senza impreparato; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Reactive Distraction | 20 | R | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |
| Steal Essence | 20 | 2a | B | V | senza regole; solo testo/azione manuale: nessun codice che la calcoli (testo Foundry letto); nessun rif. | L |

## Azioni di classe (3)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Debilitating Strike | 0 | L | A | V | senza regole; calcolato: selettore a spunte nel RogueModal (character.rogueDebilitations, max 1, 2 da liv. 15) e tick opzionale sul danno dell'arma (rogueDebilitations.ts, getDebilitatingStrikeModifiers); impreparato/durata promemoria al tavolo; rif: rogueDebilitations, rogueSimpleFeats | - |
| Inspired Stratagem | 0 | R | P | V | senza regole; promemoria: contatori alleati (0-5) e alleati che hanno usato la reazione nel RogueModal (rogueDailyResources.ts), azzerati dal riposo lungo; nessun modello alleati e nessun tiro doppio automatico; rif: rogueDailyResources | - |
| Master Strike | 0 | L | A | V | senza regole; CD di classe maestra a 19; promemoria della CD per il TS Tempra del bersaglio mostrato nel RogueModal (getMasterStrikeDC); esito paralizzato/ucciso gestito al tavolo; rif: RogueModal, rogueSimpleFeats | - |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

## File morti citati

`__validation_test`

