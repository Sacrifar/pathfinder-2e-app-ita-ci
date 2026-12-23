<!-- audit-summary: {"name":"druid","kind":"class","total":113,"A":60,"B":44,"C":9,"D":0,"P":0,"V":113} -->
# Audit classe: druid

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 113 · A 60 · B 44 · C 9 · D 0 · P 0. **Verificate a mano: 113/113**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (27)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Anathema (Druid) | 1 | P | B | V | senza regole; solo testo; rimossa checkDruidAnathema (inutilizzata, armatura di metallo pre-Remaster); anatema per ordine ora dal testo Foundry (druidOrderSystem.ts); nessun rif. | L |
| Animal Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Atletica (getSpecializationTrainedSkills), classGrantedFeats concede Animal Companion (bloccato) alla scelta, classSpellExtras aggiunge Heal Animal ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Cultivation Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Artigianato (getSpecializationTrainedSkills), classGrantedFeats concede Leshy Familiar (bloccato) alla scelta, classSpellExtras aggiunge Cornucopia ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Druid Spellcasting | 1 | P | A | V | senza regole; slot preparati (spellSlotProgression, prepared, Wis, primale), 5 cantrip (getCantripsKnown), rango FULL_CASTER (classProgressions); letto dal codice, non verificato in esecuzione; nessun rif. | - |
| Druidic Order | 1 | P | A | V | regole: ChoiceSet+GrantItem; tutti e 9 gli ordini (Animal, Leaf, Storm, Untamed, Cultivation, Flame, Spore, Stone, Wave) con abilita', talento e incantesimo focale reali; dati inventati rimossi; test druidOrderSystem.test.ts; non verificato nel browser; Order Explorer non gestito; rif: featChoiceParsing | - |
| Flame Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Acrobazia (getSpecializationTrainedSkills), classGrantedFeats concede Fire Lung (bloccato) alla scelta, classSpellExtras aggiunge Wildfire ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Leaf Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Diplomazia (getSpecializationTrainedSkills), classGrantedFeats concede Leshy Familiar (bloccato) alla scelta, classSpellExtras aggiunge Cornucopia ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Shield Block | 1 | P | A | V | regole: GrantItem; concesso al Druido (ensureDruidGrants, talento generale bonus); la reazione la usa il giocatore con lo scudo; test druidGaps.test.ts; rif: ThaumaturgeModal, classGrantedFeats, clericDomainSystem, commanderSimpleFeats, druidGaps +2 | - |
| Spore Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Intimidire (getSpecializationTrainedSkills), classGrantedFeats concede Leshy Familiar (bloccato) alla scelta, classSpellExtras aggiunge Mushroom Patch ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Stone Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Artigianato (getSpecializationTrainedSkills), classGrantedFeats concede Steadying Stone (bloccato) alla scelta, classSpellExtras aggiunge Crushing Ground ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Storm Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Acrobazia (getSpecializationTrainedSkills), classGrantedFeats concede Storm Born (bloccato) alla scelta, classSpellExtras aggiunge Tempest Surge ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Untamed Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Intimidire (getSpecializationTrainedSkills), classGrantedFeats concede Untamed Form (bloccato) alla scelta, classSpellExtras aggiunge Untamed Shift ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Voice of Nature | 1 | P | A | V | regole: ChoiceSet+GrantItem; scelta Animal/Plant Empathy nel piano (druidVoiceOfNature) e talento concesso da ensureDruidGrants; test druidGaps.test.ts; rif: featurePlanChoices | - |
| Wave Order | 1 | P | A | V | regole: ActiveEffectLike+GrantItem; scelta in classSpecializations (druid_orders); recalcAbilitiesSkills addestra Medicina (getSpecializationTrainedSkills), classGrantedFeats concede Shore Step (bloccato) alla scelta, classSpellExtras aggiunge Rising Surf ai focusSpells (ricostruito da zero); dati in druidOrderSystem.ts; test druidOrderSystem.test.ts; non verificato nel browser; rif: classSpecializations, druidOrderSystem | - |
| Wildsong | 1 | P | B | V | senza regole; promemoria nel modale del Druido (getDruidFeatReminders, druidGaps.ts): l'effetto dipende da terreno/bersagli/liste incantesimi, che al tavolo non esistono; test druidGaps.test.ts; rif: druidGaps | L |
| Fortitude Expertise | 3 | P | A | V | regole: ItemAlteration; classProgressions: Tempra esperto a 3 (coerente col JSON); nessun rif. | - |
| Perception Expertise | 3 | P | A | V | senza regole; classProgressions: perception esperto a 3; nessun rif. | - |
| Reflex Expertise | 5 | P | A | V | senza regole; classProgressions: Riflessi esperto a 5; nessun rif. | - |
| Expert Spellcaster | 7 | P | A | V | regole: ItemAlteration; classProgressions spellcasting FULL_CASTER: esperto a 7 (CD e attacco incantesimi); nessun rif. | - |
| Druid Weapon Expertise | 11 | P | A | V | senza regole; voce Foundry duplicata (non nella lista della classe, che usa 'Weapon Expertise'): effetto (semplici e disarmato esperto a 11) calcolato da classProgressions; nessun rif. | - |
| Weapon Expertise | 11 | P | A | V | regole: ActiveEffectLike+CriticalSpecialization+ItemAlteration; classProgressions: semplici e disarmato esperto a 11; le altre regole (CriticalSpecialization, martial) non riguardano il Druido; nessun rif. | - |
| Wild Willpower | 11 | P | A | V | regole: AdjustDegreeOfSuccess; saveDegreeUpgrades: Volonta' maestro a 11 => successo diventa critico (fonte Wild Willpower); test in saveDegreeUpgrades.test.ts; rif: saveDegreeUpgrades | - |
| Medium Armor Expertise | 13 | P | A | V | regole: ItemAlteration; classProgressions: leggera/media/senza armatura esperto a 13; rif: armorSpecialization | - |
| Weapon Specialization | 13 | P | A | V | regole: FlatModifier+AdjustModifier; weaponSpecialization.ts: Druid CASTER_LEVELS (13), +2/+3/+4 per rango esperto/maestro/leggendario, usato da damageBreakdown e pf2e-math; rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, rogueSimpleFeats +1 | - |
| Master Spellcaster | 15 | P | A | V | regole: ItemAlteration; classProgressions spellcasting: maestro a 15; nessun rif. | - |
| Legendary Spellcaster | 19 | P | A | V | regole: ItemAlteration; classProgressions spellcasting: leggendario a 19; nessun rif. | - |
| Primal Hierophant | 19 | P | A | V | senza regole; slot di 10° rango a 19 in spellSlotProgression (BARD_PROGRESSION livello 19: 1 di 10°); non verificato in esecuzione; nessun rif. | L |

## Talenti (83)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Animal Companion | 1 | P | A | V | senza regole; druidCompanion + animalCompanion.ts/ClassCompanionPanel/PetsPanel: statistiche del compagno calcolate (petStats, test animalCompanion/petStats); il talento non e' concesso dall'Ordine Animale (va preso a mano); rif: ActionsPanel, DruidModal, FeatsPanel, PetsPanel, RangerModal +10 | - |
| Animal Empathy | 1 | P | B | V | senza regole; solo testo (detector hasAnimalEmpathy usato solo da DruidModal); rif: character, druidSimpleFeats, featurePlanChoices | L |
| Fire Lung | 1 | P | B | V | regole: ItemAlteration; CD 10 (5 con aiuto) contro danni persistenti da fuoco e niente occultamento da fumo mostrati nel modale (testo): l'app non traccia le prove di recupero dei danni persistenti [chiusa su decisione dell'utente: il resto si gestisce al tavolo, l'app non lo traccia]; rif: DruidModal, classGrantedFeats, druidOrderSystem, druidSimpleFeats | - |
| Leshy Familiar | 1 | P | A | V | regole: GrantItem; +1 abilita' del famiglio fuori dal limite; fam-plant/fam-fungus (una sola, richiedono il talento) e fam-grasping-tendrils/fam-purify-air/fam-verdant-burst (Leshy Familiar Secrets, una sola) in pets.ts, regole in leshyFamiliar.ts (canToggleAbility) usate da PetsPanel (creazione e modifica, visibili solo col talento; famiglio salvato unito al catalogo per id); test leshyFamiliar.test.ts; non verificato nel browser; rif: classGrantedFeats, druidGaps, druidOrderSystem, leshyFamiliar | - |
| Plant Empathy | 1 | P | B | V | senza regole; solo testo; rif: character, druidSimpleFeats, featurePlanChoices | L |
| Shore Step | 1 | P | B | V | senza regole; promemoria nel modale del Druido (getDruidFeatReminders, druidGaps.ts): l'effetto dipende da terreno/bersagli/liste incantesimi, che al tavolo non esistono; test druidGaps.test.ts; rif: classGrantedFeats, druidGaps, druidOrderSystem, druidSimpleFeats | L |
| Steadying Stone | 1 | P | B | V | senza regole; promemoria nel modale del Druido (getDruidFeatReminders, druidGaps.ts): l'effetto dipende da terreno/bersagli/liste incantesimi, che al tavolo non esistono; test druidGaps.test.ts; rif: classGrantedFeats, druidGaps, druidOrderSystem, druidSimpleFeats | L |
| Storm Born | 1 | P | B | V | senza regole; solo testo (getStormBornBonuses in druidOrderSystem.ts e' testo mostrato nel modale); rif: classGrantedFeats, druidOrderSystem, druidSimpleFeats | L |
| Untamed Form | 1 | P | B | V | regole: ActiveEffectLike; forme reali dagli incantesimi di forma (Pest, Animal, ... per rango = ceil(livello/2), talenti), durata 10 min Pest / 1 min altre, attiva/termina dal modale con tick in round; le statistiche della battle form (CA, attacchi) restano nella descrizione dell'incantesimo, non calcolate; test druidGaps.test.ts [chiusa su decisione dell'utente: il resto si gestisce al tavolo, l'app non lo traccia]; rif: classGrantedFeats, archetypeSpellFeats, druidOrderSystem, druidSimpleFeats, druidWildShape | - |
| Verdant Weapon | 1 | P | A | V | regole: ChoiceSet+GrantItem+ItemAlteration; scelta arma di livello 0 addestrata nel piano (druidVerdantWeapon); l'arma-seme compare nell'equipaggiamento (ensureVerdantWeapon), rune spostate al cambio; i 10 minuti di preparazione e la restrizione metallo/parti meccaniche sono del giocatore; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | - |
| Call of the Wild | 2 | P | B | V | senza regole; solo testo (sostituzione slot con Summon Animal/Plant); rif: druidSimpleFeats | L |
| Order Explorer | 2 | P | A | V | regole: ChoiceSet+GrantItem; talento di 1° livello concesso (druidGaps.ts) e appartenenza all'ordine per i prerequisiti (druidOrderSystem.getDruidOrderMemberships/checkDruidOrderPrereq, usati da prereqValidator.ts: 'leaf order', 'flame stone storm or wave order', '<incantesimo> order spell', 'leaf order or Untamed Form'; Cultivation e Spore contano come Leaf); anatema dell'ordine acquisito resta testo; test druidGaps.test.ts; non verificato nel browser; rif: druidGaps, druidOrderSystem | - |
| Anthropomorphic Shape | 4 | P | A | V | senza regole; Humanoid Form tra le forme (rango 2, 10 minuti); rif: druidSimpleFeats, druidWildShape | - |
| Cryptic Spell | 4 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Elemental Summons | 4 | P | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Fire Resistance | 4 | P | A | V | regole: FlatModifier+Resistance; regola Resistance floor(livello/2) fuoco applicata dalla pipeline feat (recalcDefenses, formula valutata); +1 circostanza ai TS vs fuoco come modificatore opzionale (predicato 'fire' = roll option); non verificato in esecuzione; rif: druidSimpleFeats | - |
| Forest Passage | 4 | P | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Form Control | 4 | 1a | A | V | regole: ItemAlteration+RollOption; checkbox nel modale: lancio 2 ranghi sotto, durata 1 ora o quella indicata se maggiore; rif: druidSimpleFeats, druidWildShape | - |
| Leshy Familiar Secrets | 4 | P | A | V | regole: ActiveEffectLike; +1 abilita' del famiglio (getDruidFamiliarAbilityBonus, petStats); la restrizione alle abilita' leshy e' del giocatore; rif: druidGaps, druidSimpleFeats, leshyFamiliar | - |
| Mature Animal Companion (Druid) | 4 | P | A | V | senza regole; companionStage.ts: compagno maturo da questo talento, statistiche in petStats; rif: animalCompanion, companionStage, druidSimpleFeats | - |
| Natural Swimmer | 4 | P | A | V | regole: BaseSpeed; regola BaseSpeed swim 15 applicata da recalcMovementSenses; nessun rif. | - |
| Order Magic | 4 | P | A | V | senza regole; scelta dell'ordine sul talento (flag orderMagic, featChoiceParsing); classSpellExtras aggiunge l'incantesimo d'ordine iniziale ai focusSpells (nessun Punto Focus extra, il testo non lo dice); l'elenco offre tutti gli ordini, non solo quelli scelti con Order Explorer; test druidOrderSystem.test.ts; rif: druidOrderSystem, druidSimpleFeats, featChoiceParsing | - |
| Sheltering Cave | 4 | P | B | V | senza regole; solo testo (attivita' di 10 minuti); rif: druidSimpleFeats | L |
| Snowdrift Spell | 4 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Advanced Elemental Spell | 6 | P | A | V | senza regole; archetypeSpellFeats (choice advancedOrder): Combustion/Stone Lance/Powerful Inhalation/Pulverizing Cascade in base all'ordine di classe + 1 Punto Focus; test druidOrderSystem.test.ts; rif: archetypeSpellFeats, druidSimpleFeats | - |
| Current Spell | 6 | 1a | A | V | regole: ItemAlteration+RollOption; armato: bonus +1 CA e +1 TS come modificatori opzionali (condizione sul tiro; +2 vs distanza nel testo), promemoria; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | - |
| Fungal Exhalation | 6 | P | A | V | senza regole; archetypeSpellFeats: incantesimo focale + 1 punto Focus (pool add); rif: archetypeSpellFeats, druidSimpleFeats | - |
| Green Empathy | 6 | P | A | V | regole: FlatModifier; FlatModifier +2 circostanza a Diplomazia (Richiesta, bersaglio pianta) come modificatore opzionale; predicato action:request / target:trait:plant; rif: druidSimpleFeats | - |
| Grown of Oak | 6 | P | A | V | senza regole; innateSpellSourcesClass: Oaken Resilience a volonta' al rango ceil(livello/2)-1 (heightenedRankByLevel); il famiglio non e' incluso (bersaglio non modellato); test druidOrderSystem.test.ts; rif: innateSpellSourcesClass, druidSimpleFeats | - |
| Hedge Prison | 6 | P | A | V | senza regole; archetypeSpellFeats: incantesimo focale + 1 punto Focus; rif: archetypeSpellFeats, druidSimpleFeats | - |
| Insect Shape | 6 | P | B | V | regole: ActiveEffectLike; Insect Form (rango 3) tra le forme; le 24 ore per le forme non volanti del Pest non sono tracciate (si termina a mano) [chiusa su decisione dell'utente: il resto si gestisce al tavolo, l'app non lo traccia]; rif: DruidModal, druidOrderSystem, druidSimpleFeats, druidWildShape | - |
| Instinctive Support | 6 | L | B | V | senza regole; solo testo (reazione); rif: druidSimpleFeats | L |
| Misty Transformation | 6 | R | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Storm Retribution | 6 | R | B | V | senza regole; solo testo (lancia Tempest Surge come reazione); rif: druidSimpleFeats | L |
| Toppling Transformation | 6 | R | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Deimatic Display | 8 | 1a | B | V | senza regole; solo testo (Intimidire con +2 circostanza); rif: druidSimpleFeats | L |
| Ferocious Shape | 8 | P | A | V | regole: FlatModifier+ActiveEffectLike; Dinosaur Form tra le forme; +1 stato ad Atletica come modificatore opzionale finche' si e' in forma (activateWildShape); rif: druidSimpleFeats, druidWildShape | - |
| Fey Caller | 8 | P | B | V | senza regole; promemoria nel modale del Druido (getDruidFeatReminders, druidGaps.ts): l'effetto dipende da terreno/bersagli/liste incantesimi, che al tavolo non esistono; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Fiery Retort | 8 | R | B | V | senza regole; solo testo (danno fuoco = livello); rif: druidSimpleFeats | L |
| Floral Restoration | 8 | 1a | B | V | senza regole; solo testo (1 Focus + guarigione una volta al giorno); rif: druidSimpleFeats | L |
| Forgotten Presence | 8 | P | B | V | senza regole; promemoria nel modale del Druido (getDruidFeatReminders, druidGaps.ts): l'effetto dipende da terreno/bersagli/liste incantesimi, che al tavolo non esistono; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Incredible Companion (Druid) | 8 | P | A | V | senza regole; companionStage.ts: compagno incredibile (nimble/savage) dal talento; rif: animalCompanion, companionStage, druidSimpleFeats | - |
| Raise Menhir | 8 | 2a | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Soaring Shape | 8 | P | A | V | regole: FlatModifier+ActiveEffectLike; Aerial Form tra le forme; +1 stato ad Acrobazia come modificatore opzionale in forma; rif: druidSimpleFeats, druidWildShape | - |
| Wind Caller | 8 | P | A | V | senza regole; archetypeSpellFeats: incantesimo focale Stormwind Flight + 1 punto Focus; rif: archetypeSpellFeats, druidSimpleFeats | - |
| Elemental Shape | 10 | P | A | V | regole: Resistance+ActiveEffectLike; forme elementali reali (Elemental Form rango 5) e resistenza 5 al fuoco finche' si e' in forma diversa da Elemental Form (activateWildShape); statistiche nella descrizione dell'incantesimo; rif: DruidModal, druidOrderSystem, druidSimpleFeats, druidWildShape | - |
| Harden Flesh | 10 | 1a | B | V | senza regole; solo testo (resistenza fisica 3→6); rif: druidSimpleFeats | L |
| Healing Transformation | 10 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Plant Shape | 10 | P | A | V | regole: Resistance+ActiveEffectLike; Plant Form 1/giorno innato al massimo slot: rango 5 a liv. 10, poi ceil(livello/2) (6 a 11 ... 10 a 19) via heightenedRankByLevel in innateSpellSourcesClass.ts; test classFeatFocusSpells.test.ts; rif: DruidModal, innateSpellSourcesClass, druidOrderSystem, druidSimpleFeats, druidWildShape | - |
| Primal Howl | 10 | P | B | V | senza regole; solo testo (manovra avanzata del compagno); rif: druidSimpleFeats | L |
| Pristine Weapon | 10 | P | B | V | regole: ItemAlteration+AdjustStrike+Note; promemoria nel modale del Druido (getDruidFeatReminders, druidGaps.ts): l'effetto dipende da terreno/bersagli/liste incantesimi, che al tavolo non esistono; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Side by Side (Druid) | 10 | P | B | V | regole: ActiveEffectLike; ActiveEffectLike flanking.canGangUp: nessun calcolo di fiancheggiamento nell'app; rif: druidSimpleFeats | L |
| Thunderclap Spell | 10 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Defensive Dismissal | 12 | R | B | V | senza regole; solo testo (reazione); rif: druidSimpleFeats | L |
| Dragon Shape | 12 | P | A | V | regole: ActiveEffectLike; Dragon Form tra le forme; resistenza 5 a contundente o veleno scelta nel modale; rif: DruidModal, druidOrderSystem, druidSimpleFeats, druidWildShape | - |
| Explosive Metamorphosis | 12 | 1a | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Garland Spell | 12 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Green Tongue | 12 | P | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Pesh Skin | 12 | 1a | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Primal Focus | 12 | P | A | V | senza regole; Refocus riempie la riserva (RestModal, hasDruidPrimalFocus); test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | - |
| Primal Summons | 12 | P | A | V | senza regole; archetypeSpellFeats: incantesimo focale + 1 punto Focus; rif: archetypeSpellFeats, druidSimpleFeats | - |
| Purifying Spell | 12 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Uplifting Winds | 12 | P | B | V | regole: ItemAlteration; promemoria nel modale del Druido (getDruidFeatReminders, druidGaps.ts): l'effetto dipende da terreno/bersagli/liste incantesimi, che al tavolo non esistono; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Wandering Oasis | 12 | P | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Bizarre Transformation | 14 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Cleansing Transformation | 14 | P | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Reactive Transformation | 14 | R | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |
| Sow Spell | 14 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Specialized Companion (Druid) | 14 | P | A | V | senza regole; companionStage.ts: specializzazione del compagno (fino a 3 volte), statistiche in petStats; rif: animalCompanion, companionStage, druidSimpleFeats | - |
| Timeless Nature | 14 | P | A | V | regole: FlatModifier; FlatModifier +2 stato ai TS vs malattie/magia primale come modificatore opzionale (predicato 'disease'/'primal' = roll option); non invecchiare solo testo; nessun rif. | - |
| Verdant Metamorphosis | 14 | P | B | V | regole: ActorTraits+GrantItem; promemoria nel modale del Druido (getDruidFeatReminders, druidGaps.ts): l'effetto dipende da terreno/bersagli/liste incantesimi, che al tavolo non esistono; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | L |
| Impaling Briars | 16 | P | A | V | senza regole; archetypeSpellFeats: incantesimo focale + 1 punto Focus; rif: archetypeSpellFeats, druidSimpleFeats | - |
| Monstrosity Shape | 16 | P | A | V | regole: ActiveEffectLike; Monstrosity Form (rango 8) tra le forme; rif: DruidModal, druidOrderSystem, druidSimpleFeats, druidWildShape | - |
| Too Much to Swallow | 16 | R | B | V | senza regole; solo testo (reazione); rif: druidSimpleFeats | L |
| Invoke Disaster | 18 | P | A | V | senza regole; archetypeSpellFeats: incantesimo focale Storm Lord + 1 punto Focus; rif: archetypeSpellFeats, druidSimpleFeats | - |
| Perfect Form Control | 18 | P | A | V | senza regole; con Form Control la durata e' illimitata (calculateWildShapeDuration); rif: druidSimpleFeats, druidWildShape | - |
| Primal Aegis | 18 | P | A | V | regole: Aura; toggle nel modale: resistenza = mod. Saggezza ai sei tipi come resistenze manuali; gli alleati entro 9 m li gestisce il tavolo; test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | - |
| Apex Companion | 20 | P | A | V | senza regole; archetypeSpellFeats: incantesimo focale + 1 punto Focus (test classFeatFocusSpells.test.ts); rif: archetypeSpellFeats, druidSimpleFeats | - |
| Heart of the Kaiju | 20 | P | B | V | regole: ChoiceSet+ActiveEffectLike; ChoiceSet tipo di danno non letto, forma kaiju assente; solo testo; rif: druidSimpleFeats | L |
| Hierophant's Power | 20 | P | A | V | senza regole; secondo slot di 10° rango (classSpellExtras); test druidGaps.test.ts; rif: druidGaps, druidSimpleFeats | - |
| Ley Line Conduit | 20 | 1a | C | V | regole: ItemAlteration+RollOption; plasmaggio armabile nella barra del Druido in SpellsPanel (druidGaps.ts): promemoria dell'effetto sul prossimo incantesimo, perche' bersagli/terreno/aree non esistono al tavolo; test druidGaps.test.ts; non consumare lo slot resta al giocatore; rif: druidGaps, druidSimpleFeats | L |
| True Shapeshifter | 20 | 2a | B | V | regole: GrantItem; GrantItem azione True Shapeshift non concesso; Nature Incarnate 1/giorno non modellato; rif: druidSimpleFeats, druidWildShape | L |
| Verdant Presence | 20 | R | B | V | senza regole; solo testo; rif: druidSimpleFeats | L |

## Azioni di classe (3)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Primal Howl | 0 | 2a | B | V | senza regole; solo testo (manovra avanzata del compagno); rif: druidSimpleFeats | L |
| True Shapeshift | 0 | 2a | B | V | senza regole; azione solo testo, nessun riferimento nel codice; nessun rif. | L |
| Verdant Rest | 0 | 1a | B | V | senza regole; azione solo testo, nessun riferimento nel codice; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

## File morti citati

`__validation_test`

