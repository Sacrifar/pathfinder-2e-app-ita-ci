<!-- audit-summary: {"name":"summoner","kind":"class","total":130,"A":66,"B":45,"C":19,"D":0,"P":0,"V":129} -->
# Audit classe: summoner

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 130 · A 66 · B 45 · C 19 · D 0 · P 0. **Verificate a mano: 129/130**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (40)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Aberrant Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Angel Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Anger Phantom Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Beast Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Construct Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Demon Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Devotion Phantom Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Dragon Eidolon | 1 | P | A | V | regole: ChoiceSet+ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Eidolon | 1 | P | A | V | regole: ChoiceSet+GrantItem; tipo via classSpecializationId, PE condivisi, statistiche calcolate da template (petStats) con scelte in PetsPanel/EidolonOptions (attributo chiave, attacchi, aumenti 5/10/15/20, Trascendenza 17); rif: ActionsPanel, PetsPanel, SummonerModal, classSpecializations, pets +5 | - |
| Elemental Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Evolution Feat | 1 | P | A | V | regole: ChoiceSet+GrantItem; i talenti di evoluzione sono talenti normali (scelta di livello); gli effetti sull'eidolon sono calcolati da getEidolonFeatEffects; scelte (tipo energia, tratto, tipo di danno) in EidolonOptions; nessun rif. | - |
| Fey Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Link Spells | 1 | P | A | V | senza regole; Evolution Surge e Boost Eidolon sempre concessi (focus) da processClassSpellExtras/summonerSpells; +2 danni per dado (toggle spellEffect) e Surge +20 ft (surgeSpeed) applicati all'eidolon; rif: SummonerModal | - |
| Ooze Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Plant Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Psychopomp Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Spell Repertoire | 1 | P | A | V | regole: ItemAlteration; repertorio: un incantesimo per slot dello stesso rango, 5 trucchetti (Summoner Spells per Day, Impossible Magic); getSpellsKnown ramo Summoner, test summonerSpells; nessun rif. | - |
| Summoner Spellcasting | 1 | P | A | V | senza regole; slot secondo la tabella Summoner Spells per Day (2 per rango fino al 9°, 1 al 17° per il 9°; nessun 10° rango), tradizione dall'eidolon, Car, competenza esperto 9 / maestro 17; test magusSummoner; nessun rif. | - |
| Swarm Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Undead Eidolon | 1 | P | A | V | regole: ActiveEffectLike; template Remaster in eidolonTemplates (attributi Str/Dex chiave, CA, attacchi primario/secondario con tratto e tipo di danno a scelta, abilita' di livello 1/7/17, sensi, abilita' addestrate); preselezionato in PetsPanel dalla scelta di classe; tradizione/abilita' in summonerSpells (dragone: selettore in SummonerModal); test eidolonTypes e summonerSpells; rif: summonerEidolon | - |
| Shared Vigilance | 3 | P | A | V | senza regole; Percezione esperto al 3 per evocatore (classProgressions perception) e per eidolon (eidolon-perception -> computeEidolonCombat); l'eidolon esiste solo se creato a mano in PetsPanel; nessun rif. | - |
| Signature Spells | 3 | P | A | V | senza regole; senza regole; generico: 1 per rango accessibile (getAvailableSpellRanks), risollevabile liberamente; FIX: rimosso il bonus inventato di getExtraSignatureSpellsFromClass per il Summoner; rif: WizardModal, sorcererSimpleFeats | - |
| Unlimited Signature Spells | 3 | P | B | E | senza regole; nessun rif. | L |
| Eidolon Unarmed Expertise | 5 | P | A | V | senza regole; rango attacchi senz'armi eidolon esperto al 5 (eidolon-unarmed-attacks -> attackBonus in computeEidolonCombat); nessun rif. | - |
| Eidolon Symbiosis | 7 | P | A | V | senza regole; abilita' di Simbiosi (7) per tutti i 15 template, mostrate con dadi/CD (getEidolonAbilityStats); promemoria in eidolon.note.*; nessun rif. | - |
| Eidolon Weapon Specialization | 7 | P | A | V | senza regole; danni extra 2/3/4 per rango (eidolon-weapon-specialization, applicati al danno in buildPetAttack) dal 7; rif: classAbilityProgressions, pets | - |
| Expert Spellcaster | 9 | P | A | V | regole: ItemAlteration; competenza incantesimi esperto al 9 (classProgressions SUMMONER_CASTER, recalculateSpellcastingProficiency, test magusSummoner.test); nessun rif. | - |
| Shared Reflexes | 9 | P | A | V | senza regole; Riflessi esperto al 9 per evocatore (classProgressions) ed eidolon (eidolon-reflex), test magusSummoner.test; nessun rif. | - |
| Eidolon Defensive Expertise | 11 | P | A | V | senza regole; CA eidolon: rango difesa senza armatura esperto all'11 (eidolon-unarmored-defense -> armorClass); nessun rif. | - |
| Simple Weapon Expertise | 11 | P | A | V | regole: ItemAlteration; armi semplici e senz'armi esperto all'11 (classProgressions SUMMONER weaponProficiencies); nessun rif. | - |
| Twin Juggernauts | 11 | P | C | V | regole: AdjustDegreeOfSuccess; gestito al tavolo: rango maestro Tempra dell'evocatore e dell'eidolon calcolati, successo->critico dell'evocatore (saveDegreeUpgrades); per l'eidolon promemoria sulla scheda (eidolon.note.twinJuggernauts), i suoi tiri sono eseguiti al tavolo; rif: saveDegreeUpgrades | - |
| Defensive Robes | 13 | P | A | V | senza regole; difesa senza armatura esperto al 13 per l'evocatore (classProgressions unarmored); nessun rif. | - |
| Eidolon Unarmed Mastery | 13 | P | A | V | senza regole; rango maestro al 13 (eidolon-unarmed-attacks -> attackBonus); nessun rif. | - |
| Weapon Specialization | 13 | P | A | V | regole: FlatModifier+AdjustModifier; specializzazione armi dell'evocatore al 13 (weaponSpecialization CASTER_LEVELS), ranghi competenza da classProgressions; rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, rogueSimpleFeats +1 | - |
| Greater Eidolon Specialization | 15 | P | A | V | senza regole; danni extra 4/6/8 al 15 (stessa progressione eidolon-weapon-specialization); nessun rif. | - |
| Shared Resolve | 15 | P | C | V | regole: AdjustDegreeOfSuccess; gestito al tavolo: rango maestro Volonta' dell'evocatore e dell'eidolon calcolati, successo->critico dell'evocatore (saveDegreeUpgrades); per l'eidolon promemoria sulla scheda (eidolon.note.sharedResolve); rif: saveDegreeUpgrades | - |
| Eidolon Transcendence | 17 | P | A | V | senza regole; abilita' di Trascendenza (17) per tutti i template; +1 a un attributo scelto in EidolonOptions (transcendenceBoost); nessun rif. | - |
| Master Spellcaster | 17 | P | A | V | regole: ItemAlteration; competenza incantesimi maestro al 17 (classProgressions SUMMONER_CASTER, recalculateSpellcastingProficiency, test magusSummoner.test); nessun rif. | - |
| Eidolon Defensive Mastery | 19 | P | A | V | senza regole; CA eidolon: maestro al 19 (eidolon-unarmored-defense); nessun rif. | - |
| Instant Manifestation | 19 | P | A | V | regole: ItemAlteration; Manifest Eidolon in ActionsPanel costa 1 azione dal 19° livello (3 altrimenti); nessun rif. | - |

## Talenti (65)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Advanced Weaponry | 1 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: EidolonOptions, eidolonFeats, summonerSimpleFeats | - |
| Dual Studies | 1 | P | A | V | senza regole; evocatore: abilita' addestrata/esperta al 7 (featSkillGrants); abilita' dell'eidolon mostrata sulla scheda dell'eidolon con modificatore (getEidolonDualStudiesSkill); rif: featSkillGrants, summonerSimpleFeats | - |
| Energy Heart | 1 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: EidolonOptions, eidolonFeats, summonerSimpleFeats | - |
| Expanded Senses | 1 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Extend Boost | 1 | P | A | V | senza regole; incantesimo link concesso come focus dal talento (summonerSpells, ricostruito da zero); Reinforce Eidolon applicato all'eidolon con toggle spellEffect; rif: summonerSimpleFeats, summonerSpells | - |
| Glider Form | 1 | 1a | B | V | senza regole; effetto sull'eidolon non calcolato (petStats/computeEidolonCombat non leggono i talenti dell'evocatore); summonerSimpleFeats e' solo un detector senza consumatori (solo SummonerModal); rif: summonerSimpleFeats | L |
| Meld into Eidolon | 1 | 3a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Unfetter Eidolon | 1 | P | A | V | senza regole; incantesimo link concesso come focus dal talento (summonerSpells, ricostruito da zero); Reinforce Eidolon applicato all'eidolon con toggle spellEffect; rif: summonerSimpleFeats, summonerSpells | - |
| Alacritous Action | 2 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Amphibious Form | 2 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Magical Understudy | 2 | P | A | V | senza regole; scelta degli incantesimi innati della tradizione dell'eidolon per slot (trucchetti / ranghi 1-2 / ranghi 3-7) in EidolonOptions; condivisi con l'evocatore da Share Eidolon Magic; promemoria sulla scheda; rif: eidolonFeats, summonerSimpleFeats, summonerSpells | - |
| Ranged Combatant | 2 | P | A | V | regole: ChoiceSet; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: EidolonOptions, eidolonFeats | - |
| Reinforce Eidolon | 2 | P | A | V | senza regole; incantesimo link concesso come focus dal talento (summonerSpells, ricostruito da zero); Reinforce Eidolon applicato all'eidolon con toggle spellEffect; rif: summonerSimpleFeats, summonerSpells | - |
| Steed Form | 2 | P | B | V | senza regole; effetto sull'eidolon non calcolato (petStats/computeEidolonCombat non leggono i talenti dell'evocatore); summonerSimpleFeats e' solo un detector senza consumatori (solo SummonerModal); rif: summonerSimpleFeats | L |
| Bloodletting Claws | 4 | P | C | V | senza regole; promemoria mostrato sulla scheda dell'eidolon (chiavi eidolon.note.*): dipende da bersagli/tiri, non calcolabile staticamente; rif: eidolonFeats, summonerSimpleFeats | - |
| Defend Summoner | 4 | 1a | B | V | senza regole; azione, solo testo (+2 CA circostanza condizionale non applicato); rif: summonerSimpleFeats | L |
| Dual Energy Heart | 4 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: EidolonOptions, eidolonFeats, summonerSimpleFeats | - |
| Lifelink Surge | 4 | P | A | V | senza regole; incantesimo link concesso come focus dal talento (summonerSpells, ricostruito da zero); Reinforce Eidolon applicato all'eidolon con toggle spellEffect; rif: summonerSimpleFeats, summonerSpells | - |
| Reactive Dismissal | 4 | R | B | V | senza regole; reazione, solo testo; rif: summonerSimpleFeats | L |
| Shrink Down | 4 | 1a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Skilled Partner | 4 | P | C | V | senza regole; promemoria mostrato sulla scheda dell'eidolon (chiavi eidolon.note.*): dipende da bersagli/tiri, non calcolabile staticamente; rif: eidolonFeats, summonerSimpleFeats | - |
| Tandem Movement | 4 | 1a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Vibration Sense | 4 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Blood Frenzy | 6 | P | B | V | senza regole; solo testo/azione: il riferimento in pets.ts e' il supporto Blood Frenzy del compagno squalo, non questo talento (stima A errata); rif: pets, summonerSimpleFeats | L |
| Eidolon's Retort | 6 | R | B | V | senza regole; reazione, solo testo; rif: summonerSimpleFeats | L |
| Eidolon's Wrath | 6 | P | A | V | senza regole; incantesimo link concesso come focus; tipo di danno scelto in EidolonOptions (promemoria: lanciato dall'eidolon); rif: EidolonOptions, summonerSpells | - |
| Master Summoner | 6 | P | A | V | senza regole; uno slot del rango scelto (SummonerModal, masterSummonerRank) diventa 2 slot ristretti summon/incarnate (RestrictedSlot 'master-summoner', summonerSpells.applyMasterSummoner); rif: SummonerModal, character, summonerSimpleFeats, summonerSpells | - |
| Ostentatious Arrival | 6 | L | B | V | regole: ItemAlteration+RollOption+ActiveEffectLike; ItemAlteration/RollOption Foundry ignorati; danni da esplosione non calcolati; rif: summonerSimpleFeats | L |
| Phase Out | 6 | 3a | B | V | senza regole; azione, solo testo (resistenza meta' livello non calcolata); rif: summonerSimpleFeats | L |
| Tandem Strike | 6 | 2a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Boost Summons | 8 | P | B | V | senza regole; nessun effetto (Boost Eidolon non e' modellato); rif: summonerSimpleFeats | L |
| Constricting Hold | 8 | 1a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Energy Resistance | 8 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Hulking Size | 8 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Magical Adept | 8 | P | A | V | senza regole; scelta degli incantesimi innati della tradizione dell'eidolon per slot (trucchetti / ranghi 1-2 / ranghi 3-7) in EidolonOptions; condivisi con l'evocatore da Share Eidolon Magic; promemoria sulla scheda; rif: eidolonFeats, summonerSimpleFeats, summonerSpells | - |
| Miniaturize | 8 | P | B | V | senza regole; effetto sull'eidolon non calcolato (petStats/computeEidolonCombat non leggono i talenti dell'evocatore); summonerSimpleFeats e' solo un detector senza consumatori (solo SummonerModal); rif: summonerSimpleFeats | L |
| Protective Pose | 8 | 2a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Surprising Leap | 8 | 2a | B | V | senza regole; azione, solo testo; nessun rif. | L |
| Burrowing Form | 10 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Magical Onslaught | 10 | 2a | B | V | senza regole; azione, solo testo; nessun rif. | L |
| Merciless Rend | 10 | 1a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Nimble Form | 10 | P | C | V | senza regole; promemoria mostrato sulla scheda dell'eidolon (chiavi eidolon.note.*): dipende da bersagli/tiri, non calcolabile staticamente; rif: eidolonFeats, summonerSimpleFeats | - |
| Protective Bond | 10 | R | B | V | senza regole; reazione, solo testo; rif: summonerSimpleFeats | L |
| Pushing Attack | 10 | P | B | V | senza regole; effetto sull'eidolon non calcolato (petStats/computeEidolonCombat non leggono i talenti dell'evocatore); summonerSimpleFeats e' solo un detector senza consumatori (solo SummonerModal); rif: summonerSimpleFeats | L |
| Transpose | 10 | 1a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Weighty Impact | 10 | P | B | V | senza regole; effetto sull'eidolon non calcolato (petStats/computeEidolonCombat non leggono i talenti dell'evocatore); summonerSimpleFeats e' solo un detector senza consumatori (solo SummonerModal); rif: summonerSimpleFeats | L |
| Airborne Form | 12 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Flexible Transmogrification | 12 | P | B | V | senza regole; nessuna scelta giornaliera di evolution feat; rif: summonerSimpleFeats | L |
| Grasping Limbs | 12 | P | B | V | senza regole; effetto sull'eidolon non calcolato (petStats/computeEidolonCombat non leggono i talenti dell'evocatore); summonerSimpleFeats e' solo un detector senza consumatori (solo SummonerModal); rif: summonerSimpleFeats | L |
| Link Focus | 12 | P | A | V | senza regole; Rifocalizzare riempie tutta la riserva di Focus (RestModal handleRefocus, hasLinkFocus); rif: summonerSimpleFeats, summonerSpells | - |
| Summoner's Call | 12 | R | B | V | senza regole; reazione, solo testo; nessun rif. | L |
| Towering Size | 12 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Guiding Retort | 14 | P | B | V | senza regole; solo testo; nessun rif. | L |
| Piercing Jab | 14 | 2a | B | V | senza regole; azione, solo testo; nessun rif. | L |
| Resilient Shell | 14 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Share Eidolon Magic | 14 | P | A | V | senza regole; scelta degli incantesimi innati dell'eidolon (Magical Understudy/Adept/Master, EidolonOptions) e loro aggiunta agli incantesimi innati dell'evocatore con usi condivisi (processInnateSpells); rif: summonerSimpleFeats, summonerSpells | - |
| Spell-Repelling Form | 14 | P | A | V | regole: FlatModifier; +1 di status ai TS dell'eidolon contro la magia con toggle saveVsMagic (EidolonOptions); rif: EidolonOptions, eidolonFeats | - |
| Eidolon's Trample | 16 | 3a | B | V | senza regole; azione, solo testo; rif: summonerSimpleFeats | L |
| Ever-Vigilant Senses | 16 | P | A | V | senza regole; effetto calcolato sull'eidolon da getEidolonFeatEffects (petStats); scelte in EidolonOptions; test eidolonTypes; rif: eidolonFeats, summonerSimpleFeats | - |
| Hobbling Criticals | 18 | P | C | V | senza regole; promemoria mostrato sulla scheda dell'eidolon (chiavi eidolon.note.*): dipende da bersagli/tiri, non calcolabile staticamente; rif: eidolonFeats | - |
| Magical Master | 18 | P | A | V | senza regole; scelta degli incantesimi innati della tradizione dell'eidolon per slot (trucchetti / ranghi 1-2 / ranghi 3-7) in EidolonOptions; condivisi con l'evocatore da Share Eidolon Magic; promemoria sulla scheda; rif: eidolonFeats, summonerSimpleFeats, summonerSpells | - |
| True Transmogrification | 18 | P | B | V | senza regole; nessuna scelta giornaliera di evolution feat; rif: summonerSimpleFeats | L |
| Eternal Boost | 20 | P | B | V | regole: GrantItem+ItemAlteration; GrantItem (Quickened) e ItemAlteration non applicati; Boost Eidolon non modellato; rif: summonerSimpleFeats | L |
| Legendary Summoner | 20 | P | A | V | senza regole; sacrificando uno slot di 9° rango, gli slot Master Summoner sono di 10° rango per gli incantesimi summon/incarnate; rif: summonerSimpleFeats, summonerSpells | - |
| Twin Eidolon | 20 | P | B | V | senza regole; solo testo; rif: summonerSimpleFeats | L |

## Azioni di classe (25)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Act Together | 0 | 1a | C | V | senza regole; ActionsPanel pet-act-together: testo corretto (1-3 azioni, una volta per round, uno prende il costo pieno e l'altro 1 azione); actTogetherUsed non usato; SummonerModal mostra solo 'Act Together: ✓'; rif: ActionsPanel; rif: ActionsPanel | M |
| Beast's Charge | 0 | 2a | B | V | regole: RollOption+FlatModifier; presente come abilita' dell'eidolon Bestia (template, testo con costo azioni); bonus circostanza condizionale non calcolato (dipende dal bersaglio/movimento); nessun rif. | L |
| Draconic Frenzy | 0 | 2a | C | V | senza regole; testo come abilita' nella scheda dell'eidolon (PetsPanel, solo per i 5 template), danni/CD non calcolati; rif: eidolonTemplates | L |
| Dragon Breath (Eidolon) | 0 | 2a | C | V | regole: ChoiceSet+ItemAlteration+DamageAlteration; testo come abilita' nella scheda dell'eidolon (PetsPanel, solo per i 5 template), danni/CD non calcolati; ChoiceSet area/tradizione/tipo non gestiti; rif: eidolonTemplates | M |
| Drain Life | 0 | 2a | B | V | senza regole; nessun riferimento; rif: eidolonTemplates | L |
| Dutiful Retaliation | 0 | R | B | V | senza regole; nessun riferimento; rif: eidolonTemplates | L |
| Elemental Burst | 0 | 2a | C | V | senza regole; testo come abilita' nella scheda dell'eidolon (PetsPanel, solo per i 5 template), danni/CD non calcolati; rif: eidolonTemplates | L |
| Elemental Maelstrom | 0 | 3a | C | V | senza regole; testo come abilita' nella scheda dell'eidolon (PetsPanel, solo per i 5 template), danni/CD non calcolati; rif: eidolonTemplates | L |
| Empower Breath | 0 | L | C | V | regole: RollOption+ItemAlteration+DamageAlteration; testo come abilita' nella scheda dell'eidolon (PetsPanel, solo per i 5 template), danni/CD non calcolati (come Wyrm's Breath nel template dragon); rif: eidolonTemplates | L |
| Field of Roots | 0 | 2a | B | V | senza regole; nessun riferimento; rif: eidolonTemplates | L |
| Flowing Engulf | 0 | 3a | B | V | senza regole; nessun riferimento; rif: eidolonTemplates | L |
| Furious Strike | 0 | 2a | C | V | regole: RollOption+FlatModifier+DamageDice; testo come abilita' nella scheda dell'eidolon (PetsPanel, solo per i 5 template), danni/CD non calcolati; DamageDice/FlatModifier Foundry (dadi extra a 10/18) non calcolati; MAP doppio non applicato; rif: eidolonTemplates | L |
| Haunting Visage | 0 | 1a | B | V | senza regole; nessun riferimento; nessun rif. | L |
| Manifest Eidolon | 0 | 3a | C | V | regole: ItemAlteration; azione in ActionsPanel (3 azioni, tratto della tradizione) e toggle 'manifestato' in EidolonOptions (tracciato dal giocatore); rif: ActionsPanel | - |
| Primal Roar | 0 | 2a | B | V | senza regole; nessun riferimento; rif: eidolonTemplates | L |
| Redistribute | 0 | R | B | V | senza regole; nessun riferimento; nessun rif. | L |
| Seething Frenzy | 0 | 1a | C | V | senza regole; testo in pets.ts corretto (-1 CA, nessun affaticamento); danni/CD non calcolati; testo come abilita' nella scheda dell'eidolon (PetsPanel, solo per i 5 template); rif: eidolonTemplates | L |
| Sever Conduit | 0 | R | B | V | senza regole; nessun riferimento; nessun rif. | L |
| Share Senses | 0 | 1a | C | V | regole: ItemAlteration; azione in ActionsPanel (1 azione, tratto della tradizione); effetto narrativo, nessun calcolo; rif: ActionsPanel | - |
| Sickening Assault | 0 | L | C | V | regole: RollOption+ItemAlteration+DamageAlteration; gestito al tavolo: dipende dal bersaglio e dai tiri (nauseato) e non ha numeri propri da calcolare; descrizione nei dati dell'azione; nessun rif. | - |
| Surprising Anatomy | 0 | R | B | V | senza regole; nessun riferimento; rif: eidolonTemplates | L |
| Swarming Assault | 0 | 2a | C | V | regole: RollOption+DamageAlteration; gestito al tavolo: dipende da bersagli adiacenti/posizioni e dai tiri; nessun numero statico da calcolare; descrizione nei dati dell'azione; nessun rif. | - |
| Tendril Strike | 0 | 1a | B | V | regole: RollOption+ActiveEffectLike; presente come abilita' dell'eidolon Pianta (template, testo); +5 ft di portata non calcolata (applicata solo durante l'azione); rif: eidolonTemplates | L |
| Visions of Sin | 0 | 2a | C | V | senza regole; testo come abilita' nella scheda dell'eidolon (PetsPanel, solo per i 5 template), danni/CD non calcolati; rif: eidolonTemplates | L |
| Whirlwind Maul | 0 | 2a | B | V | senza regole; nessun riferimento; rif: eidolonTemplates | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

## File morti citati

`__validation_test`

