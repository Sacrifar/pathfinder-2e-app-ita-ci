<!-- audit-summary: {"name":"ranger","kind":"class","total":109,"A":44,"B":44,"C":0,"D":3,"P":18,"V":109} -->
# Audit classe: ranger

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 109 · A 44 · B 44 · C 0 · D 3 · P 18. **Verificate a mano: 109/109**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (30)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Flurry | 1 | P | A | V | regole: MultipleAttackPenalty+ItemAlteration; regola Foundry applicata (APPLIED_CLASS_FEATURES): MAP -3/-2 agile come modificatore opzionale con Hunt Prey attivo (test classFeatureStrikes); da liv 17 con arma maestra vale Masterful Hunter (Flurry), che sostituisce questa penalita'; rif: classSpecializations, character, classFeatureChoices, classFeatureStrikes, rangerFeatEffects +1 | - |
| Hunt Prey | 1 | P | P | V | regole: GrantItem+RollOption; toggle self:effect:hunt-prey (situationalToggles) pilota Precision/Flurry/Outwit; +2 circostanza Percezione (Seek) e Sopravvivenza (Track) come modificatori opzionali con Hunt Prey attivo (+4 con rango maestro da liv 17), test rangerMasterfulHunter; elenco prede nel RangerModal (1, 2 con Double Prey, 3 con Triple Threat); promemoria sulla riga arma: ignora la penalita' di gittata del 2° incremento contro la preda (weaponRange.ts); progressione hunt-prey-precision 1d8/2d8 (11)/3d8 (19) confermata sul testo Precision; rif: RangerModal, classFeatureChoices, weaponRange | M |
| Hunter's Edge | 1 | P | A | V | regole: ChoiceSet+GrantItem; scelta Flurry/Outwit/Precision via classSpecializationId (classFeatureChoices); descrizioni in classSpecializations e RangerModal ora fedeli al testo; manca la Vindication (vedi Vindicator); rif: classSpecializations | - |
| Outwit | 1 | P | A | V | regole: FlatModifier+ItemAlteration; regola applicata: +2 Inganno/Intimidire/Furtivita'/Ricordare Conoscenze e +1 CA come modificatori opzionali con Hunt Prey attivo (test); versione Masterful a parte; rif: classSpecializations, character, classFeatureChoices, rangerFeatEffects, rangerHuntersEdge | - |
| Precision | 1 | P | A | V | regole: RollOption+DamageDice+ItemAlteration; DamageDice precisione 1d8/2d8 (11)/3d8 (19) opzionale con Hunt Prey attivo, verificato per livello (dadi in classAbilityProgressions corretti); 'solo primo colpo del round' non tracciato (scelta manuale); rif: CustomItemModal, GMMonsterEditor, InvestigatorModal, SituationalEffectsPanel, SwashbucklerModal +12 | - |
| Vindicator | 1 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem+ActorTraits+Strike+FlatModifier+ItemAlteration+MartialProficiency; edge Vindication (edge_vindication, nome Vendicatore) selezionabile come Hunter's Edge: Religione addestrata (specializationSkills; i dati di classe addestrano solo Sopravvivenza, nessuna Natura da togliere), incantesimi del custode divini (recalcSpells/archetypeSpellFeats), Vindicator's Mark come incantesimo focus con punto focus, +1 status (+2 da liv 17) ai tiri per colpire con incantesimo contro la preda come modificatore opzionale con Hunt Prey attivo (classFeatureChoices, test rangerVindicator); penalita' -1/-2 ai TS della preda solo promemoria nel RangerModal. Vindicator Dedication concessa come talento bonus (rangerVindicator.ts, rimossa se cambia l'edge). Arma preferita della divinita' (deityId): addestramento (avanzata = rango marziale) in weaponFamiliarity, Deadly Simplicity concesso se dado < d6 (ensureWarpriestFeats, test). Non gestiti: scelta/santificazione della divinita' (usa deityId generico), Trackless Journey urbano, Domain Initiate come incantesimi del custode; rif: classSpecializations, classFeatureChoices, rangerHuntersEdge | M |
| Warden Spells | 1 | P | A | V | senza regole; Initiate/Advanced/Masterful/Peerless Warden: scelta dello spell sul talento (flag wardenSpell, ripetibile con spell diverso), focus spell primale + 1 punto focus per talento (archetypeSpellFeats, test); i talenti con spell fisso gia' gestiti; nessun rif. | - |
| Will Expertise | 3 | P | A | V | senza regole; classProgressions (Will esperto liv 3); nessun rif. | - |
| Ranger Weapon Expertise | 5 | P | P | V | regole: CriticalSpecialization; rango armi esperto liv 5 da classProgressions; specializzazione critica contro la preda come toggle manuale (self:effect:ranger-prey-crit-spec, casella nella scheda armi); l'effetto per gruppo di arma non e' calcolato; nessun rif. | L |
| Trackless Journey | 5 | P | B | V | senza regole; solo testo (esplorazione); nessun rif. | L |
| Natural Reflexes | 7 | P | A | V | regole: Note+AdjustDegreeOfSuccess; Riflessi maestro liv 7 da classProgressions; successo->critico solo come suggerimento (saveDegreeUpgrades, adjustSaveDegree usata solo nei tooltip); nessun rif. | M |
| Perception Mastery | 7 | P | A | V | regole: ItemAlteration; classProgressions (Percezione maestra liv 7); rif: rogueSimpleFeats | - |
| Weapon Specialization | 7 | P | A | V | regole: FlatModifier+AdjustModifier; weaponSpecialization.ts condiviso (7/15 predefinito), usato da pf2e-math/damageBreakdown; rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, rogueSimpleFeats +1 | - |
| Nature's Edge | 9 | P | B | V | senza regole; senza regole; sguarnito in terreno difficile non tracciato (nessun modello del terreno del bersaglio); descrizioni inventate rimosse dal RangerModal; nessun rif. | L |
| Ranger Expertise | 9 | P | A | V | regole: ActiveEffectLike; classProgressions (CD di classe ed incantesimi esperti liv 9); nessun rif. | - |
| Medium Armor Expertise | 11 | P | A | V | regole: ItemAlteration; classProgressions (leggera/media/senza armatura esperte liv 11); rif: armorSpecialization | - |
| Unimpeded Journey | 11 | P | D | V | regole: ActiveEffectLike; ActiveEffectLike movement.terrain.difficult.ignored non letto: nessun modello del terreno (scheda cartacea senza mappa), l'app non puo' applicarlo; resta testo; gestita al tavolo; nessun rif. | M |
| Warden's Endurance | 11 | P | A | V | regole: AdjustDegreeOfSuccess; Tempra maestra liv 11 da classProgressions; successo->critico solo come suggerimento (saveDegreeUpgrades, tooltip); nessun rif. | M |
| Martial Weapon Mastery | 13 | P | A | V | senza regole; classProgressions (armi maestre liv 13); nessun rif. | - |
| Weapon Mastery | 13 | P | A | V | senza regole; classProgressions (armi maestre liv 13); nessun rif. | - |
| Greater Natural Reflexes | 15 | P | A | V | regole: AdjustDegreeOfSuccess+Note; Riflessi leggendari liv 15; critico fallito->fallimento e danno dimezzato solo come suggerimento (saveDegreeUpgrades, tooltip); nessun rif. | M |
| Greater Weapon Specialization | 15 | P | A | V | regole: AdjustModifier; weaponSpecialization.ts condiviso (15); rif: rogueSimpleFeats | - |
| Perception Legend | 15 | P | A | V | senza regole; classProgressions (Percezione leggendaria liv 15); rif: rogueSimpleFeats | - |
| Masterful Hunter | 17 | P | P | V | regole: AdjustModifier+RollOption+ActiveEffectLike+GrantItem; CD di classe e incantesimi maestri liv 17 da classProgressions; benefici per edge applicati dalle tre varianti (Flurry/Outwit/Precision, test rangerMasterfulHunter) e +4 Seek/Track con Percezione/Sopravvivenza maestra (Hunt Prey); promemoria sulla riga arma: con arma maestra ignora la penalita' di gittata del 2° e 3° incremento contro la preda (weaponRange.ts); rif: weaponRange | L |
| Masterful Hunter (Flurry) | 17 | P | A | V | regole: MultipleAttackPenalty; MAP -2 (-1 agile) / -4 (-2 agile) contro la preda con arma di rango maestro, modificatore opzionale che sostituisce quello di Flurry (item:proficiency:rank letto, test); rif: classFeatureChoices, classFeatureStrikes | - |
| Masterful Hunter (Outwit) | 17 | P | A | V | regole: AdjustModifier; +4 (invece di +2) alle abilita' Inganno/Intimidire/Furtivita'/conoscenza usata per Ricordare Conoscenze se maestro in quella abilita'; +2 CA (invece di +1) con armatura indossata maestra; opzionali con Hunt Prey attivo; Lore sempre +2 (rango del singolo Lore non noto al tiro); rif: classFeatureChoices | - |
| Masterful Hunter (Precision) | 17 | P | A | V | regole: RollOption+DamageAlteration; danno di precisione del 2° colpo del round (1d8, 2d8 a liv 19) e del 3° (1d8, liv 19) come modificatori opzionali con Hunt Prey attivo; quale colpo del round e' scelta manuale; rif: classFeatureChoices | - |
| Medium Armor Mastery | 19 | P | A | V | senza regole; classProgressions (leggera/media/senza armatura maestre liv 19); nessun rif. | - |
| Second Skin | 19 | P | A | V | senza regole; rango armatura maestro da classProgressions; riposare senza fatica solo testo; nessun rif. | L |
| Swift Prey | 19 | P | B | V | senza regole; Hunt Prey come azione gratuita: solo testo, nessuna automazione; nessun rif. | L |

## Talenti (78)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Animal Companion (Ranger) | 1 | P | A | V | regole: ItemAlteration; animalCompanion.ts/pets.ts calcolano statistiche, tipo e stadio; condivisione di Hunt Prey e edge col compagno non calcolata; rif: animalCompanion, rangerSimpleFeats | - |
| Crossbow Ace | 1 | 1a | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| Heal Companion | 1 | P | A | V | senza regole; incantesimo di custode + punto focus (archetypeSpellFeats), verificato con ricalcolo; rif: archetypeSpellFeats, featChoiceParsing, rangerSimpleFeats | - |
| Hunted Shot | 1 | 1a | B | V | senza regole; senza regole; azione (due Strike), nessun calcolo; l'edge Flurry non la concede (descrizioni UI corrette); rif: rangerSimpleFeats | L |
| Initiate Warden | 1 | P | A | V | senza regole; scelta tra Gravity Weapon, Heal Companion, Magic Hide: focus spell primale e punto focus (archetypeSpellFeats, test); rif: archetypeSpellFeats, featChoiceParsing, rangerSimpleFeats | - |
| Monster Hunter | 1 | P | P | V | senza regole; modificatore opzionale +1 circostanza all'attacco (spunta per tiro, condizione: bonus una volta al giorno su quella preda), +2 con Legendary Monster Hunter (rangerWeaponEffects.ts, test weaponRange); l'effetto del Ricordare Conoscenze resta manuale; rif: rangerSimpleFeats, rangerWeaponEffects, weaponRange | L |
| Twin Takedown | 1 | 1a | B | V | senza regole; azione (due Strike), nessun calcolo; rif: rangerSimpleFeats | L |
| Animal Empathy (Ranger) | 2 | P | B | V | senza regole; solo testo; rif: pf2e-loader, rangerSimpleFeats | L |
| Favored Terrain | 2 | P | P | V | senza regole; scelta del terreno nel planner (featChoiceParsing, flag terrain), mostrato nel RangerModal con promemoria del secondo beneficio (Unimpeded Journey); pianura liv 11: toggle +10 ft Velocita' a terra (test); ignorare terreno difficile e velocita' di scalata/nuoto solo testo; rif: featSupplementRules, featChoiceParsing, rangerSimpleFeats | L |
| Hunter's Aim | 2 | 2a | A | V | regole: RollOption+FlatModifier+Note+EphemeralEffect; toggle hunters-aim: +2 circostanza all'attacco a distanza nel pannello situazionale (verificato); ignorare occultamento/copertura solo testo; rif: rangerSimpleFeats | - |
| Magic Hide | 2 | P | A | V | senza regole; incantesimo di custode + punto focus (archetypeSpellFeats), verificato; rif: archetypeSpellFeats, featChoiceParsing, rangerSimpleFeats | - |
| Monster Warden | 2 | P | P | V | regole: ItemAlteration; +2 circostanza alla propria CA (contro il prossimo attacco della creatura) o al prossimo TS contro un suo effetto: due toggle nel pannello situazionale (featSupplementRules, test rangerVindicator); il +2 agli alleati non e' modellato (nessun modello di alleati); rif: featSupplementRules, rangerSimpleFeats | L |
| Relentless Stalker | 2 | R | B | V | senza regole; reazione, solo testo; rif: rangerSimpleFeats | L |
| Snare Hopping | 2 | P | A | V | senza regole; incantesimo di custode + punto focus (archetypeSpellFeats); rif: archetypeSpellFeats, rangerSimpleFeats | - |
| Advanced Warden | 4 | P | A | V | senza regole; scelta tra Animal Feature, Enlarge Companion, Hunter's Luck, Soothing Mist: focus spell primale e punto focus (archetypeSpellFeats, test); rif: archetypeSpellFeats, featChoiceParsing, rangerSimpleFeats | - |
| Companion's Cry | 4 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Disrupt Prey | 4 | R | B | V | senza regole; reazione, solo testo; rif: rangerSimpleFeats | L |
| Far Shot | 4 | P | A | V | regole: AdjustStrike; incremento di gittata x2 sulla scheda armi (weaponRange.ts, test weaponRange); combinato con la runa Impossibile (x2) e max 6 incrementi; rif: rangerSimpleFeats, weaponRange | - |
| Favored Prey | 4 | P | B | V | senza regole; Hunt Prey gratuito a iniziativa: solo testo; rif: rangerSimpleFeats | L |
| Giant Hunter | 4 | P | B | V | senza regole; Hunt Prey gratuito a iniziativa: solo testo; rif: rangerSimpleFeats | L |
| Natural Conduit | 4 | 1a | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Snare Specialist | 4 | P | P | V | regole: CraftingAbility; slot di trappole giornalieri (4/6/8) calcolati e mostrati (craftingSlots, CraftingPanel); formule gratuite non assegnate, preparazione non tracciata; rif: craftingSlots, rangerSimpleFeats | L |
| Wolf in Sheep's Clothing | 4 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Additional Recollection | 6 | L | B | V | senza regole; reazione, solo testo; rif: rangerSimpleFeats | L |
| Animal Strength | 6 | P | A | V | regole: DamageDice; Animal Feature modellato come due toggle (artigli 1d6 taglienti agile/accurato, mascelle 1d8 perforanti) nel RangerModal (tab Talenti): diventano Colpi senz'armi nell'elenco armi (grantedUnarmedStrikes); il critico aggiunge 1d6 sanguinamento persistente come modificatore opzionale solo critico sul tiro dei danni (rangerFeatEffects, test); selettore dell'arma trasportata nel RangerModal: le sue rune (potenza, striking, proprieta') si applicano ad artigli/mascelle al posto di quelle di altre fonti come gli handwraps (resolveUnarmedRunes, test); non filtrate le rune di proprieta' non adatte a un attacco senz'armi; rif: rangerFeatEffects, rangerSimpleFeats | - |
| Masterful Warden | 6 | P | A | V | senza regole; scelta tra Ephemeral Tracking, Ranger's Bramble: focus spell primale e punto focus (archetypeSpellFeats, test); rif: archetypeSpellFeats, featChoiceParsing, rangerSimpleFeats | - |
| Mature Animal Companion (Ranger) | 6 | P | A | V | senza regole; companionStage/animalCompanion: stadio maturo calcolato; rif: animalCompanion, companionStage, rangerSimpleFeats | - |
| Nature Prowler | 6 | P | B | V | senza regole; sguarnito per preda non individuata: solo testo; rif: rangerSimpleFeats | L |
| Quick Snares | 6 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Ranger's Bramble | 6 | P | A | V | senza regole; incantesimo di custode + punto focus (archetypeSpellFeats), verificato; rif: archetypeSpellFeats, featChoiceParsing, rangerSimpleFeats | - |
| Snap Shot | 6 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Swift Tracker | 6 | P | A | V | senza regole; iniziativa con Sopravvivenza (initiativeSkill); resto solo testo; rif: initiativeSkill, rangerSimpleFeats | L |
| Deadly Aim | 8 | 1a | A | V | regole: RollOption+FlatModifier; toggle deadly-aim: -2 attacco e +4/+6/+8 danni (btwn() ora valutato da formulaEvaluator, test rangerDeadlyAim); nessun rif. | - |
| Enlarge Companion | 8 | P | A | V | senza regole; incantesimo di custode + punto focus (archetypeSpellFeats); rif: archetypeSpellFeats, featChoiceParsing, rangerSimpleFeats | - |
| Hamstringing Strike | 8 | 1a | A | V | regole: RollOption+FlatModifier+Note; toggle: -2 attacco applicato (verificato); penalita' di Velocita' al bersaglio solo nota; promemoria sulla riga arma con l'opzione attiva: penalita' di Velocita' -5/-10 piedi alla preda (rangerWeaponEffects, test rangerVindicator); rif: rangerSimpleFeats, rangerWeaponEffects | L |
| Hazard Finder | 8 | P | A | V | regole: FlatModifier; +1 Percezione/CA/TS contro trappole e pericoli come modificatori opzionali (verificato); trovare senza cercare solo testo; nessun rif. | - |
| Powerful Snares | 8 | P | P | V | regole: AdjustModifier; CD di classe del Ranger (For/Des, rangerFeatEffects.getSnareDC) mostrata nel RangerModal tra le trappole preparate: le trappole usano il maggiore tra la loro CD e la CD di classe (test); la CD base di ogni trappola resta quella dell'oggetto; rif: rangerFeatEffects, rangerSimpleFeats | L |
| Terrain Master | 8 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| The Harder They Fall (Kingmaker) | 8 | P | B | V | regole: Note; solo note nelle regole, nessun calcolo; rif: rangerSimpleFeats | L |
| Warden's Boon | 8 | 1a | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| Camouflage | 10 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Incredible Companion (Ranger) | 10 | P | A | V | senza regole; companionStage: stadio agile/selvaggio calcolato con scelta; rif: animalCompanion, companionStage, rangerSimpleFeats | - |
| Master Monster Hunter | 10 | P | P | V | regole: ItemAlteration; Monster Hunter gia' modellato come modificatore opzionale (spunta per tiro); con Master Monster Hunter la spunta indica il beneficio anche con un successo; Natura per Ricordare Conoscenze su qualsiasi creatura come promemoria opzionale sulla prova di Natura (rangerFeatEffects, test); quale creatura e' la preda resta al tavolo; rif: rangerFeatEffects, rangerSimpleFeats | L |
| Peerless Warden | 10 | P | A | V | senza regole; scelta tra Hunter's Vision, Terrain Transposition: focus spell primale e punto focus (archetypeSpellFeats, test); rif: archetypeSpellFeats, featChoiceParsing, rangerSimpleFeats | - |
| Penetrating Shot | 10 | 2a | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| Warden's Step | 10 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Distracting Shot | 12 | P | B | V | senza regole; sguarnito sul bersaglio: nessuna gestione dei bersagli; rif: rangerSimpleFeats | L |
| Double Prey | 12 | P | P | V | regole: ItemAlteration; due prede nel RangerModal (getMaxPrey con slug/_id reali); gli effetti dell'edge valgono per qualunque preda (nessun modello di bersaglio); rif: rangerHuntPrey, rangerSimpleFeats | M |
| Obscured Emergence | 12 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Roll with it (Kingmaker) | 12 | R | B | V | senza regole; reazione, solo testo; rif: rangerSimpleFeats | L |
| Second Sting | 12 | 1a | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| Side by Side (Ranger) | 12 | P | D | V | regole: ActiveEffectLike; canGangUp non letto, nessun calcolo di fiancheggiamento; nessun rif. | L |
| Warden's Focus | 12 | P | B | V | senza regole; Rifocalizzare rigenera tutti i PF: nessun codice dedicato (solo testo); rif: rangerSimpleFeats | L |
| Shared Prey | 14 | P | D | V | regole: ItemAlteration; condivisione di Hunt Prey con un alleato: nessun modello di alleati, resta testo; gestita al tavolo; rif: rangerSimpleFeats | M |
| Stealthy Companion | 14 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Targeting Shot | 14 | 1a | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| Warden's Guidance | 14 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Giant Slayer | 16 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Greater Distracting Shot | 16 | P | B | V | senza regole; sguarnito sul bersaglio: solo testo; rif: rangerSimpleFeats | L |
| Improved Twin Riposte (Ranger) | 16 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Legendary Monster Hunter | 16 | P | A | V | regole: ItemAlteration; porta il bonus di Monster Hunter da +1 a +2 (rangerWeaponEffects.ts); rif: rangerSimpleFeats, weaponRange | - |
| Specialized Companion (Ranger) | 16 | P | A | V | senza regole; companionStage: specializzazioni del compagno calcolate (fino a 3); rif: animalCompanion, companionStage, rangerSimpleFeats | - |
| Ubiquitous Snares | 16 | P | A | V | regole: ActiveEffectLike; slot di trappole raddoppiati (ActiveEffectLike multiply in craftingSlots), mostrati in CraftingPanel; rif: rangerSimpleFeats | L |
| Warden's Reload | 16 | L | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Impossible Flurry | 18 | 3a | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| Manifold Edge | 18 | P | P | V | senza regole; selettore nel RangerModal (tab Hunter's Edge) per l'edge alternativo (Flurry/Outwit/Precision; Vindication non incluso) a ogni Hunt Prey: sostituisce l'edge di livello 1 nelle regole delle classFeature e toglie il beneficio extra di Masterful Hunter (rangerManifoldEdge, classFeatureChoices, test); rif: rangerFeatEffects, rangerSimpleFeats | L |
| Masterful Companion | 18 | P | P | V | regole: ItemAlteration; beneficio Masterful Hunter dell'edge calcolato sulle statistiche del compagno (rank di attacchi, difesa e abilita' da animalCompanion/pets): Precision 1d8 (2d8 al 19, terzo colpo 1d8), Outwit +2/+4 per abilita' e CA +1/+2, Flurry solo con attacchi maestri (il compagno arriva a esperto: nessun beneficio); mostrato nel RangerModal; i dadi e le penalita' non sono applicati ai tiri del compagno (nessun tiro del compagno nell'app); rif: rangerFeatEffects, rangerSimpleFeats | L |
| Perfect Shot | 18 | 3a | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| Shadow Hunter | 18 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Accurate Flurry | 20 | P | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| Impossible Snares | 20 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Legendary Shot | 20 | P | P | V | regole: RollOption; promemoria sulla riga arma: ignora la penalita' di gittata fino al 5° incremento contro la preda, con arma di rango maestro (weaponRange.ts); promemoria manuale, l'app non modella bersaglio/distanza; rif: weaponRange | L |
| Mimic Protections | 20 | P | P | V | senza regole; resistenza 10 ai tipi a cui la preda resiste: toggle manuale (featSupplementRules, test); quali tipi resiste la preda e la distanza di 100 piedi restano al tavolo; rif: featSupplementRules, rangerSimpleFeats | L |
| Superior Sight | 20 | P | P | V | regole: FlatModifier; +2 circostanza Percezione applicato; visione crepuscolare, o scurovisione se la si ha gia' da un'altra fonte (recalcMovementSenses, test); successo automatico al test piatto contro bersagli nascosti/occultati solo testo; promemoria sulla riga arma: successo automatico al test piatto contro bersagli occultati/nascosti/non individuati (rangerWeaponEffects); rif: rangerSimpleFeats, rangerWeaponEffects | M |
| Time Dilation Cascade | 20 | 3a | B | V | senza regole; azione, solo testo; rif: rangerSimpleFeats | L |
| To the Ends of the Earth | 20 | P | B | V | senza regole; solo testo; rif: rangerSimpleFeats | L |
| Triple Threat | 20 | P | P | V | regole: ItemAlteration; tre prede nel RangerModal; condivisione con alleati non modellata (nessun modello di alleati); rif: rangerHuntPrey, rangerSimpleFeats | L |
| Ultimate Skirmisher | 20 | P | B | V | senza regole; terreno e trappole: solo testo; rif: rangerSimpleFeats | L |

## Azioni di classe (1)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Hunt Prey | 0 | 1a | P | V | regole: FlatModifier+RollOption; toggle self:effect:hunt-prey (situationalToggles) pilota Precision/Flurry/Outwit; +2 circostanza Percezione (Seek) e Sopravvivenza (Track) come modificatori opzionali con Hunt Prey attivo (+4 con rango maestro da liv 17), test rangerMasterfulHunter; elenco prede nel RangerModal (1, 2 con Double Prey, 3 con Triple Threat); promemoria sulla riga arma: ignora la penalita' di gittata del 2° incremento contro la preda (weaponRange.ts); progressione hunt-prey-precision 1d8/2d8 (11)/3d8 (19) confermata sul testo Precision; rif: RangerModal, classFeatureChoices, weaponRange | M |

## Top lacune

1. **Hunt Prey** (Azione, liv 0, P, M): toggle self:effect:hunt-prey (situationalToggles) pilota Precision/Flurry/Outwit; +2 circostanza Percezione (Seek) e Sopravvivenza (Track) come modificatori opzionali con Hunt Prey attivo (+4 con rango maestro da liv 17), test rangerMasterfulHunter; elenco prede nel RangerModal (1, 2 con Double Prey, 3 con Triple Threat); promemoria sulla riga arma: ignora la penalita' di gittata del 2° incremento contro la preda (weaponRange.ts); progressione hunt-prey-precision 1d8/2d8 (11)/3d8 (19) confermata sul testo Precision
2. **Hunt Prey** (Class feature, liv 1, P, M): toggle self:effect:hunt-prey (situationalToggles) pilota Precision/Flurry/Outwit; +2 circostanza Percezione (Seek) e Sopravvivenza (Track) come modificatori opzionali con Hunt Prey attivo (+4 con rango maestro da liv 17), test rangerMasterfulHunter; elenco prede nel RangerModal (1, 2 con Double Prey, 3 con Triple Threat); promemoria sulla riga arma: ignora la penalita' di gittata del 2° incremento contro la preda (weaponRange.ts); progressione hunt-prey-precision 1d8/2d8 (11)/3d8 (19) confermata sul testo Precision
3. **Vindicator** (Class feature, liv 1, P, M): edge Vindication (edge_vindication, nome Vendicatore) selezionabile come Hunter's Edge: Religione addestrata (specializationSkills; i dati di classe addestrano solo Sopravvivenza, nessuna Natura da togliere), incantesimi del custode divini (recalcSpells/archetypeSpellFeats), Vindicator's Mark come incantesimo focus con punto focus, +1 status (+2 da liv 17) ai tiri per colpire con incantesimo contro la preda come modificatore opzionale con Hunt Prey attivo (classFeatureChoices, test rangerVindicator); penalita' -1/-2 ai TS della preda solo promemoria nel RangerModal. Vindicator Dedication concessa come talento bonus (rangerVindicator.ts, rimossa se cambia l'edge). Arma preferita della divinita' (deityId): addestramento (avanzata = rango marziale) in weaponFamiliarity, Deadly Simplicity concesso se dado < d6 (ensureWarpriestFeats, test). Non gestiti: scelta/santificazione della divinita' (usa deityId generico), Trackless Journey urbano, Domain Initiate come incantesimi del custode
4. **Unimpeded Journey** (Class feature, liv 11, D, M): ActiveEffectLike movement.terrain.difficult.ignored non letto: nessun modello del terreno (scheda cartacea senza mappa), l'app non puo' applicarlo; resta testo; gestita al tavolo
5. **Double Prey** (Talento, liv 12, P, M): due prede nel RangerModal (getMaxPrey con slug/_id reali); gli effetti dell'edge valgono per qualunque preda (nessun modello di bersaglio)
6. **Shared Prey** (Talento, liv 14, D, M): condivisione di Hunt Prey con un alleato: nessun modello di alleati, resta testo; gestita al tavolo
7. **Superior Sight** (Talento, liv 20, P, M): +2 circostanza Percezione applicato; visione crepuscolare, o scurovisione se la si ha gia' da un'altra fonte (recalcMovementSenses, test); successo automatico al test piatto contro bersagli nascosti/occultati solo testo; promemoria sulla riga arma: successo automatico al test piatto contro bersagli occultati/nascosti/non individuati (rangerWeaponEffects)

## File morti citati

`__validation_test`

