<!-- audit-summary: {"name":"bard","kind":"class","total":97,"A":56,"B":30,"C":11,"D":0,"P":0,"V":97} -->
# Audit classe: bard

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 97 · A 56 · B 30 · C 11 · D 0 · P 0. **Verificate a mano: 97/97**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (22)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Bard Spellcasting | 1 | P | A | V | senza regole; SPELLCASTER_CLASSES: occulta, spontaneo, Car, slot BARD_PROGRESSION (verificata riga per riga con la tabella: 2/3 per rango, 10° rango 1 slot a 19-20); competenza incantesimi da classProgressions e copiata in spellcasting.proficiency (recalcDefenses). Corretto: getSpellsKnown da' 2 incantesimi di 10° rango a liv 19-20 (Magnum Opus); nessun rif. | - |
| Composition Spells | 1 | P | A | V | senza regole; Counter Performance (focus) e Courageous Anthem (cantrip) assegnati; riserva focus 1; Courageous Anthem: +1 status a colpire e ai danni come modificatore opzionale sul tiro (getCourageousAnthemModifiers); toggle composizione attiva. Gli effetti sugli alleati e la durata (aure/bersagli) restano al tavolo, descrizione nell'incantesimo; rif: classGrantedSpells | - |
| Enigma | 1 | P | A | V | regole: GrantItem; muse_enigma in classSpecializations: talento di muse assegnato e bloccato (classGrantedFeats) e Sure Strike iniettato nel repertorio (getBardMuseSpell, limite rango 1 +1 in SpellsPanel). descrizione UI della scelta corretta (talento e incantesimo reali); rif: classGrantedSpells, classSpecializations, bardicLore, deepLore, featChoiceParsing +3 | L |
| Maestro | 1 | P | A | V | regole: GrantItem; muse_maestro in classSpecializations: talento di muse assegnato e bloccato (classGrantedFeats) e Soothe iniettato nel repertorio (getBardMuseSpell, limite rango 1 +1 in SpellsPanel). descrizione UI della scelta corretta (talento e incantesimo reali); rif: CommanderModal, GunslingerArchetypeModal, SkillIncreaseModal, classGrantedSpells, classSpecializations +5 | L |
| Muses | 1 | P | A | V | regole: ChoiceSet+GrantItem; scelta muse via classSpecializationId (bard_muses): GrantItem del talento e incantesimo applicati come sopra; descrizioni BARD_MUSES corrette (Lingering Composition, Martial Performance, Versatile Performance, Phantasmal Minion); nessun rif. | L |
| Polymath | 1 | P | A | V | regole: GrantItem; vedi Muses; talento Versatile Performance concesso; rif: classGrantedSpells, classSpecializations, esotericPolymath, multifariousMuse, pathbuilderImport +2 | L |
| Spell Repertoire | 1 | P | A | V | regole: ItemAlteration; cantrip 5 e incantesimi noti per rango (getCantripsKnown/getSpellsKnown) usati come limiti in SpellsPanel; muse +1 al rango 1; 10° rango 2 a liv 19-20; lo scambio (swap) e' libero nel pannello perche' la scheda e' anche il builder (nessun vincolo di retraining tracciato, deciso al tavolo); nessun rif. | - |
| Warrior | 1 | P | A | V | regole: GrantItem; muse_warrior in classSpecializations: talento di muse assegnato e bloccato (classGrantedFeats) e Fear iniettato nel repertorio (getBardMuseSpell, limite rango 1 +1 in SpellsPanel). descrizione UI della scelta corretta (talento e incantesimo reali); rif: backgrounds, classGrantedSpells, classSpecializations, pathbuilderImport | L |
| Zoophonia | 1 | P | A | V | regole: GrantItem; muse_zoophonia in classSpecializations: talento di muse assegnato e bloccato (classGrantedFeats) e Summon Animal iniettato nel repertorio (getBardMuseSpell, limite rango 1 +1 in SpellsPanel). descrizione UI della scelta corretta (talento e incantesimo reali); rif: classSpecializations, pathbuilderImport | L |
| Reflex Expertise | 3 | P | A | V | senza regole; classProgressions: Riflessi esperto a 3 (verificato); nessun rif. | - |
| Signature Spells | 3 | P | A | V | senza regole; toggle signature + innalzamento libero (SpellsPanel, spellHeightening); limite = 1 per rango disponibile, solo da liv 3 (rimosso l'extra inventato in getExtraSignatureSpellsFromClass); rif: WizardModal, sorcererSimpleFeats | - |
| Expert Spellcaster | 7 | P | A | V | regole: ItemAlteration; FULL_CASTER: spellcasting prog(1,[7,2]) in classProgressions, copiato in spellcasting.proficiency e usato per CD/attacco incantesimi; nessun rif. | - |
| Fortitude Expertise | 9 | P | A | V | regole: ItemAlteration; classProgressions: Tempra esperta a 9 (verificato); nessun rif. | - |
| Performer's Heart | 9 | P | A | V | regole: AdjustDegreeOfSuccess; Volonta' maestra a 9 (progressione) e successo->critico via saveDegreeUpgrades.getSaveDegreeAdjustments (rank>=maestro per qualsiasi classe, fonte etichettata generica 'Class feature'); nessun rif. | - |
| Bard Weapon Expertise | 11 | P | A | V | regole: CriticalSpecialization; competenza esperta a 11 (classProgressions); specializzazione critica con composizione attiva: toggle self:effect:bard-composition (WeaponsPanel + pannello situazionale, bardComposition.ts) che mostra l'effetto del gruppo dell'arma; nessun rif. | - |
| Perception Mastery | 11 | P | A | V | regole: ItemAlteration; classProgressions: Percezione maestra a 11 (verificato); rif: rogueSimpleFeats | - |
| Light Armor Expertise | 13 | P | A | V | senza regole; classProgressions: armature leggere/senza armatura esperto a 13 (verificato); rif: rogueSimpleFeats | - |
| Weapon Specialization | 13 | P | A | V | regole: FlatModifier+AdjustModifier; Bard in CASTER_LEVELS (liv 13) di weaponSpecialization.ts, +2/+3/+4 per competenza esperto/maestro/leggendario usata in damageBreakdown e pf2e-math; rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, rogueSimpleFeats +1 | - |
| Master Spellcaster | 15 | P | A | V | regole: ItemAlteration; FULL_CASTER maestro a 15 (classProgressions); nessun rif. | - |
| Greater Performer's Heart | 17 | P | A | V | regole: AdjustDegreeOfSuccess+Note; Volonta' leggendaria a 17; critico fallimento->fallimento e meta' danno su fallimento da getSaveDegreeAdjustments; nessun rif. | - |
| Legendary Spellcaster | 19 | P | A | V | regole: ItemAlteration; FULL_CASTER leggendario a 19 (classProgressions); nessun rif. | - |
| Magnum Opus | 19 | P | A | V | senza regole; slot di 10° rango (1 a liv 19-20) in BARD_PROGRESSION; repertorio di 10° rango limitato a 2 (getSpellsKnown); slot non utilizzabile con abilita' che danno slot extra: non modellato; nessun rif. | - |

## Talenti (75)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Bardic Lore | 1 | P | A | V | regole: ActiveEffectLike; ActiveEffectLike: abilita' Bardic Lore Int creata in recalcAbilitiesSkills (bardicLore.ts), addestrata, esperta con Occultismo leggendario; uso solo Recall Knowledge non imposto (testo); rif: classGrantedFeats, bardicLore | - |
| Hymn of Healing | 1 | P | A | V | senza regole; devotionSpellSources: focus spell + punto focus; effetto della composizione non calcolato; rif: devotionSpellSources, bardSimpleFeats† | - |
| Lingering Composition | 1 | P | A | V | senza regole; devotionSpellSources: focus spell + punto focus; durata estesa della composizione non tracciata; rif: classGrantedFeats, devotionSpellSources, activeCompositions, lingeringComposition | - |
| Martial Performance | 1 | P | B | V | senza regole; solo testo (estensione durata di 1 round al danno con Strike); concesso dalla muse Guerriero. bardSimpleFeats.ts non e' importato; rif: classGrantedFeats, bardSimpleFeats† | L |
| Versatile Performance | 1 | P | B | V | senza regole; prerequisiti con Performance (prereqValidator) e azioni Impressione/Intimidire/Impersonare elencate in SkillActionsModal con Performance al posto della prova; la scelta dell'abilita' usata e il tiro si gestiscono al tavolo (decisione utente); rif: classGrantedFeats, prereqValidator, versatilePerformance† | L |
| Well-Versed | 1 | P | A | V | regole: FlatModifier; FlatModifier +1 circostanza vs tratti uditivo/illusione/linguistico/sonoro/visivo su saving-throw: modificatore opzionale per tiro (situationalEffects, selettore all-saves). Il badge 'WV' di activeFeatBonuses e' solo indicatore; rif: activeFeatBonuses | - |
| Zoophonic Communication | 1 | P | B | V | senza regole; solo testo (Richiedere/Comandare un animale con Performance); rif: classGrantedFeats, classGrantedSpells, bardSimpleFeats† | L |
| Bestial Snarling | 2 | 1a | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Directed Audience | 2 | P | B | V | senza regole; solo testo (area delle composizioni); nessun rif. | L |
| Emotional Push | 2 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); nessun rif. | L |
| Esoteric Polymath | 2 | P | A | V | senza regole; libro di incantesimi occulti, preparazione giornaliera e EsotericPolymathModal; l'incantesimo del libro e' signature se nel repertorio; se non e' nel repertorio SpellsPanel lo elenca come se lo fosse (getEffectiveRepertoire) con limite del rango +1; rif: EsotericPolymathModal, esotericPolymath | - |
| Loremaster's Etude | 2 | P | A | V | senza regole; archetypeSpellFeats: focus spell + 1 punto focus; rif: archetypeSpellFeats | - |
| Multifarious Muse | 2 | P | A | V | regole: ChoiceSet+GrantItem+RollOption; ChoiceSet muse (escluso il proprio, getChoiceOptions) + ChoiceSet talento di 1° livello + GrantItem gestiti dal flusso generico dei talenti (parseFeatChoices/featPlanChoices, come Bard Dedication); prereqValidator riconosce la muse scelta (choiceMap.muse o choices[0]) per i talenti che la richiedono. Solo i talenti, non le capacita' iniziali della muse (come da testo); rif: multifariousMuse, prereqValidator | - |
| Song of Strength | 2 | P | A | V | senza regole; archetypeSpellFeats: cantrip di composizione (nessun punto focus); rif: archetypeSpellFeats, bardSimpleFeats† | - |
| Uplifting Overture | 2 | P | A | V | senza regole; archetypeSpellFeats: cantrip di composizione (nessun punto focus); rif: archetypeSpellFeats | - |
| Combat Reading | 4 | 1a | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Courageous Advance | 4 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); rif: bardSimpleFeats† | L |
| In Tune | 4 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); rif: bardSimpleFeats† | L |
| Melodious Spell | 4 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); il tratto subtle si applica al tavolo; rif: bardSimpleFeats† | L |
| Rallying Anthem | 4 | P | A | V | senza regole; archetypeSpellFeats: cantrip di composizione (nessun punto focus); rif: archetypeSpellFeats, bardSimpleFeats† | - |
| Ritual Researcher | 4 | P | A | V | regole: FlatModifier; +2 circostanza offerto come modificatore opzionale sui tiri di abilita' (condizione ritual primary/secondary check): il giocatore lo conferma sulla prova del rituale, che si tira come prova di abilita'; nessun rif. | - |
| Triple Time | 4 | P | A | V | senza regole; archetypeSpellFeats: cantrip di composizione (nessun punto focus); rif: archetypeSpellFeats, bardSimpleFeats† | - |
| Versatile Signature | 4 | P | B | V | senza regole; solo testo: le signature si cambiano liberamente nel pannello incantesimi (nessun vincolo giornaliero); versatileSignature.ts raggiungibile solo da bardSimpleFeats.ts (non importato); rif: versatileSignature | L |
| Zoophonic Composition | 4 | L | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Assured Knowledge | 6 | P | A | V | regole: SubstituteRoll+AdjustModifier; SubstituteRoll: nel modale azioni di abilita' (SkillActionsModal) Ricordare Conoscenze mostra il risultato 10 + competenza (getAssuredKnowledgeResult) quando il talento e' presente; Automatic Knowledge via esperto: meetsAutomaticKnowledgePrerequisiteViaAssuredKnowledge; rif: assuredKnowledge, enigmasKnowledge† | - |
| Defensive Coordination | 6 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); rif: bardSimpleFeats† | L |
| Dirge of Doom | 6 | P | A | V | senza regole; archetypeSpellFeats: cantrip di composizione (nessun punto focus); rif: archetypeSpellFeats, bardSimpleFeats† | - |
| Educate Allies | 6 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Harmonize | 6 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); rif: bardSimpleFeats† | L |
| Song of Marching | 6 | P | A | V | senza regole; archetypeSpellFeats: cantrip di composizione (nessun punto focus); rif: archetypeSpellFeats, bardSimpleFeats† | - |
| Accompany | 8 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Call and Response | 8 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); rif: bardSimpleFeats† | L |
| Ears of the Forest | 8 | P | B | V | senza regole; solo testo (sensi degli animali con Cercare); rif: bardSimpleFeats† | L |
| Eclectic Skill | 8 | P | A | V | regole: FlatModifier; competenza per abilita' non addestrate = livello (sheetStats, hasEclecticSkill); SkillActionsModal usa getEclecticSkillEffectiveProficiency: azioni che richiedono addestramento (o esperto con Occultismo leggendario) disponibili anche se non addestrato; rif: bardSkills | - |
| Fortissimo Composition | 8 | P | A | V | senza regole; devotionSpellSources: focus spell spellshape + punto focus; rif: devotionSpellSources, bardSimpleFeats† | - |
| Reflexive Courage | 8 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Songbird's Call | 8 | P | A | V | senza regole; archetypeSpellFeats: focus spell di composizione + 1 punto focus; rif: archetypeSpellFeats, bardSimpleFeats† | - |
| Soulsight (Bard) | 8 | P | A | V | senza regole; recalculateSenses aggiunge spiritsense impreciso 60 ft (bardFeatEffects.hasBardSoulsight); rif: bardFeatEffects | - |
| Annotate Composition | 10 | P | B | V | senza regole; solo testo (azione/reazione senza calcolo); nessun rif. | L |
| Courageous Assault | 10 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); rif: bardSimpleFeats† | L |
| House of Imaginary Walls | 10 | P | A | V | senza regole; archetypeSpellFeats/devotionSpellSources danno il cantrip di composizione; rimosso il punto focus errato (grantsFocusPoint false); rif: devotionSpellSources | - |
| Ode to Ouroboros | 10 | P | A | V | senza regole; archetypeSpellFeats: focus spell di composizione + 1 punto focus; rif: archetypeSpellFeats | - |
| Symphony of the Unfettered Heart | 10 | P | A | V | senza regole; archetypeSpellFeats: focus spell di composizione + 1 punto focus; rif: archetypeSpellFeats | - |
| Unusual Composition | 10 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); nessun rif. | L |
| Chorus Companion | 12 | P | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Eclectic Polymath | 12 | P | B | V | senza regole; solo testo (scambio incantesimo di Esoteric Polymath); nessun rif. | L |
| Enigma's Knowledge | 12 | P | C | V | regole: GrantItem; GrantItem Automatic Knowledge: promemoria nell'azione Ricordare Conoscenze di ogni abilita' (SkillActionsModal, hasEnigmasKnowledge); l'uso 1/round e Assurance sono gestiti al tavolo; rif: bardFeatEffects, enigmasKnowledge† | L |
| Inspirational Focus | 12 | P | A | V | senza regole; RestModal.handleRefocus: con il talento il Rifocalizzare riempie tutta la riserva di Focus (hasInspirationalFocus); rif: bardFeatEffects | - |
| Reverberate | 12 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); nessun rif. | L |
| Shared Assault | 12 | P | B | V | senza regole; solo testo (azione/reazione senza calcolo); nessun rif. | L |
| Silver's Refrain | 12 | P | A | V | senza regole; archetypeSpellFeats: cantrip di composizione (nessun punto focus); rif: archetypeSpellFeats | - |
| Allegro | 14 | P | A | V | senza regole; archetypeSpellFeats: cantrip di composizione (nessun punto focus); rif: archetypeSpellFeats | - |
| Earworm | 14 | P | B | V | senza regole; solo testo (azione/reazione senza calcolo); nessun rif. | L |
| Musical Summons | 14 | 3a | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Soothing Ballad | 14 | P | A | V | senza regole; devotionSpellSources: focus spell + punto focus; rif: devotionSpellSources | - |
| Triumphant Inspiration | 14 | L | B | V | regole: Note; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| True Hypercognition | 14 | 1a | B | V | senza regole; azione (5 Ricordare Conoscenze); trueHypercognition.ts raggiungibile solo da bardSimpleFeats.ts (non importato); rif: trueHypercognition | L |
| Vigorous Anthem | 14 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); i PF temporanei (3 + Car) restano un promemoria nel testo; rif: bardSimpleFeats† | L |
| Courageous Onslaught | 16 | 1a | C | V | regole: ItemAlteration+RollOption; talento-azione che modifica la prossima composizione, giocata al tavolo: elencato come azione con la descrizione completa in ActionsPanel (nessun valore numerico da calcolare sulla scheda, nessun bersaglio/area tracciato); nessun rif. | L |
| Resounding Finale | 16 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Studious Capacity | 16 | P | A | V | senza regole; applyBardStudiousCapacity (classSpellExtras): risorsa giornaliera 1/giorno nel pannello Risorse, ripristinata dal riposo; il rango e lo slot si scelgono al tavolo (non del rango piu' alto); rif: bardFeatEffects, studiousCapacity | - |
| All in My Head | 18 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); nessun rif. | L |
| Deep Lore | 18 | P | A | V | senza regole; deepLore.applyDeepLoreEffects in characterRecalculator aggiunge un incantesimo scelto per ogni rango al repertorio (DeepLoreModal, SpellsPanel); meetsDeepLorePrerequisites confronta 'enigma' con l'id reale 'muse_enigma' ma non e' usata; rif: SpellsPanel, deepLore, featurePlanChoices | - |
| Discordant Voice | 18 | P | B | V | regole: RollOption; +1d6 sonico ai Strike degli ALLEATI sotto Courageous Anthem: non riguarda i tiri del Bardo ne' la sua scheda (alleati e bersagli sono al tavolo); descrizione completa nel talento; nessun rif. | L |
| Eternal Composition | 18 | P | B | V | regole: GrantItem+ItemAlteration; Quickened permanente con azione extra usabile solo per un cantrip di composizione da 1 azione: azione extra giocata al tavolo (la scheda non tiene il contatore delle azioni), descrizione completa nel talento; nessun valore sulla scheda da calcolare; rif: bardSimpleFeats† | L |
| Impossible Polymath | 18 | P | A | V | `polymathTraditionFilter` ammette nel libro le tradizioni abilitate da Arcano, Natura e Religione. `polymathPreparation` concede il prestito come occulto fino al riposo e lo sospende se manca il requisito. | - |
| Pack Performance | 18 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); rif: bardSimpleFeats† | L |
| Fatal Aria | 20 | P | A | V | senza regole; archetypeSpellFeats: focus spell di composizione + 1 punto focus; rif: archetypeSpellFeats | - |
| Head of the Night Parade | 20 | 3a | B | V | senza regole; solo testo (azione/reazione senza calcolo); nessun rif. | L |
| Perfect Encore | 20 | P | A | V | senza regole; bardFeatEffects.applyBardPerfectEncore (via processClassSpellExtras): secondo slot di 10° rango a liv 20 con il talento; rif: bardFeatEffects | - |
| Pied Piping | 20 | P | A | V | senza regole; archetypeSpellFeats: focus spell di composizione + 1 punto focus; rif: archetypeSpellFeats | - |
| Ringmaster's Introduction | 20 | R | B | V | senza regole; solo testo (azione/reazione senza calcolo); nessun rif. | L |
| Song of the Fallen | 20 | P | A | V | senza regole; archetypeSpellFeats: focus spell di composizione + 1 punto focus (testo: +1 alla riserva); rif: archetypeSpellFeats | - |
| Symphony of the Muse | 20 | P | B | V | senza regole; solo testo (nessun limite alle composizioni e' tracciato); nessun rif. | L |
| Ultimate Polymath | 20 | P | A | V | senza regole; ultimatePolymath.applyUltimatePolymathEffects (characterRecalculator) imposta signatureSpells = repertorio; isSignatureSpell lo legge nella UI di innalzamento; rif: ultimatePolymath | - |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

## File morti citati

`bardSimpleFeats`, `versatilePerformance`, `enigmasKnowledge`, `__validation_test`

