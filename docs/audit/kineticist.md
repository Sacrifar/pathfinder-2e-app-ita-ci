<!-- audit-summary: {"name":"kineticist","kind":"class","total":162,"A":15,"B":68,"C":76,"D":0,"P":3,"V":162} -->
# Audit classe: kineticist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 162 · A 15 · B 68 · C 76 · D 0 · P 3. **Verificate a mano: 162/162**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (24)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Impulses | 1 | P | C | V | regole: SpecialStatistic+GrantItem; Elemental Blast e Base Kinesis in ImpulsePanel, impulsi scelti listati per elemento; bonus di attacco con il grado della CD di classe (getImpulseProficiencyRank: 7/15/19); SpecialStatistic impulse non modellata come statistica a se'.; rif: CharacterTabs, KineticistModal | L |
| Kinetic Aura | 1 | P | C | V | regole: GrantItem+ItemAlteration; toggle self:effect:kinetic-aura (pannello situazionale, da regole delle Gate) che attiva resistenze e bonus abilita' delle junction; azione Channel Elements solo scheda; nessuno stato aura/overflow/Dismiss, nessun vincolo 'serve aura attiva e una mano libera' sugli impulsi, GrantItem/ItemAlteration non lette; nessun rif. | H |
| Kinetic Gate | 1 | P | C | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; scelta Gate singola/doppia + elementi + 2 impulsi di livello 1 via piano scelte (kineticistPlanChoices, con test). Junction di impulso, aura e critical blast: promemoria per elemento in KineticistModal (kineticistReminders.ts, con numeri da livello); nessun effetto automatico (dipendono da bersagli/alleati/aura a tavolo).; rif: kineticistPlanChoices | L |
| Extract Element | 3 | P | C | V | regole: GrantItem; scheda azione in ImpulsePanel (testo, danno ceil(liv/2)d4 dal testo) ora mostrata dal livello 3; nessun effetto su bersaglio (penalita' -1, bypass immunita'/resistenze); nessun rif. | M |
| Will Expertise | 3 | P | A | V | senza regole; classProgressions Kineticist: Volonta' esperto liv 3; nessun rif. | - |
| Gate Junction | 5 | P | C | V | regole: ChoiceSet+RollOption; junction di resistenza (ActiveEffectLike/Resistance con aura attiva) e di abilita' (grado + bonus status) calcolati dalle regole delle Gate. Junction di impulso, aura e critical blast: promemoria per elemento in KineticistModal (kineticistReminders.ts, con numeri da livello); nessun effetto automatico (dipendono da bersagli/alleati/aura a tavolo).; rif: kineticistPlanChoices, kineticistReminders | L |
| Gate's Threshold | 5 | P | C | V | regole: ChoiceSet+GrantItem; scelta Espandi il portale/Biforca il sentiero con nuovo elemento, impulso e junction (kineticistPlanChoices + test, elementi via getKineticistElements); junction di resistenza (ActiveEffectLike/Resistance con aura attiva) e di abilita' (grado + bonus status) calcolati dalle regole delle Gate. Junction di impulso, aura e critical blast: promemoria per elemento in KineticistModal (kineticistReminders.ts, con numeri da livello); nessun effetto automatico (dipendono da bersagli/alleati/aura a tavolo).; rif: classSpecializations, kineticistPlanChoices, KineticistJunctionBrowser† | L |
| Kinetic Durability | 7 | P | A | V | regole: AdjustDegreeOfSuccess; Tempra maestro liv 7 da classProgressions; successo -> critico via saveDegreeUpgrades (generico per grado, con nome della feature e test); rif: saveDegreeUpgrades | - |
| Kinetic Expertise | 7 | P | A | V | senza regole; CD di classe esperta liv 7 (classProgressions, calculateClassDC mostrato in KineticistModal); nessun rif. | - |
| Perception Expertise | 9 | P | A | V | senza regole; classProgressions: Percezione esperta liv 9; nessun rif. | - |
| Second Gate's Threshold | 9 | P | C | V | regole: ChoiceSet+GrantItem; stesso flusso di Gate's Threshold (liv 9, KINETICIST_GATES_THRESHOLD_LEVELS). Junction di impulso, aura e critical blast: promemoria per elemento in KineticistModal (kineticistReminders.ts, con numeri da livello); nessun effetto automatico (dipendono da bersagli/alleati/aura a tavolo).; nessun rif. | L |
| Kinetic Quickness | 11 | P | A | V | regole: AdjustDegreeOfSuccess; Riflessi maestro liv 11; successo -> critico via saveDegreeUpgrades (con test); rif: saveDegreeUpgrades | - |
| Reflow Elements | 11 | P | B | V | senza regole; solo testo (riaddestramento giornaliero di un impulso: si fa a mano nel piano scelte); nessun rif. | L |
| Weapon Expertise | 11 | P | A | V | regole: ActiveEffectLike+CriticalSpecialization+ItemAlteration; armi semplici e senz'armi esperte liv 11 (classProgressions); la specializzazione critica della regola Foundry vale solo per lo Spadaccino; nessun rif. | - |
| Light Armor Expertise | 13 | P | A | V | senza regole; armatura leggera/senza armatura esperte liv 13 da classProgressions (rogueSimpleFeats e' solo detector); rif: rogueSimpleFeats | - |
| Third Gate's Threshold | 13 | P | C | V | regole: ChoiceSet+GrantItem; stesso flusso di Gate's Threshold (liv 13). Junction di impulso, aura e critical blast: promemoria per elemento in KineticistModal (kineticistReminders.ts, con numeri da livello); nessun effetto automatico (dipendono da bersagli/alleati/aura a tavolo).; nessun rif. | L |
| Weapon Specialization | 13 | P | A | V | regole: FlatModifier+AdjustModifier; weaponSpecialization.ts: +2/+3/+4 a danno armi/senz'armi da liv 13 per grado (Kineticist in CASTER_LEVELS), usato in damageBreakdown; non si applica al danno di Elemental Blast (corretto: impulso); rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, rogueSimpleFeats +1 | - |
| Greater Kinetic Durability | 15 | P | A | V | regole: AdjustDegreeOfSuccess+Note; Tempra leggendaria liv 15; successo -> critico, critico fallimento -> fallimento e dimezzamento danno su fallimento via saveDegreeUpgrades (con test); nessun rif. | - |
| Kinetic Mastery | 15 | P | A | V | senza regole; CD di classe maestra liv 15 (classProgressions); nessun rif. | - |
| Double Reflow | 17 | P | B | V | senza regole; solo testo (riaddestramento); nessun rif. | L |
| Fourth Gate's Threshold | 17 | P | C | V | regole: ChoiceSet+GrantItem; stesso flusso di Gate's Threshold (liv 17). Junction di impulso, aura e critical blast: promemoria per elemento in KineticistModal (kineticistReminders.ts, con numeri da livello); nessun effetto automatico (dipendono da bersagli/alleati/aura a tavolo).; nessun rif. | L |
| Final Gate | 19 | P | B | V | senza regole; solo testo (Channel Elements gratuito automatico a inizio turno: nessuna automazione); nessun rif. | L |
| Kinetic Legend | 19 | P | A | V | senza regole; CD di classe leggendaria liv 19 (classProgressions); nessun rif. | - |
| Light Armor Mastery | 19 | P | A | V | senza regole; armatura leggera/senza armatura maestre liv 19 da classProgressions (rogueSimpleFeats e' solo detector); rif: rogueSimpleFeats | - |

## Talenti (133)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Aerial Boomerang | 1 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Air Cushion | 1 | R | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Armor in Earth | 1 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Burning Jet | 1 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Deflecting Wave | 1 | R | A | V | regole: RollOption+Resistance; Resistance da scelta giornaliera (situazionale) verificata end-to-end con test: livello per contundente/tagliente, doppio per acido/fuoco; corretto il predicato deflecting-wave:<tipo> che prima restava condizionale; nessun rif. | - |
| Elemental Familiar (Kineticist) | 1 | P | B | V | regole: ActiveEffectLike; promemoria con modificatore di Costituzione per Percezione/Acrobazia/Furtivita' del familiare; nessuna scheda familiare elementale ne' +2 abilita' calcolate. Promemoria in KineticistModal (kineticistReminders.ts, con test); gestito al tavolo.; rif: kineticistReminders | L |
| Eternal Torch | 1 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Extended Kinesis | 1 | P | B | V | regole: ItemAlteration; solo testo aggiunto a Base Kinesis; nessun rif. | L |
| Flashforge | 1 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Flying Flame | 1 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Four Winds | 1 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Fresh Produce | 1 | 1a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Geologic Attunement | 1 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Hail of Splinters | 1 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Hardwood Armor | 1 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Magnetic Pinions | 1 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Metal Carapace | 1 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Ocean's Balm | 1 | 1a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Scorching Column | 1 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Shard Strike | 1 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Stepping Stones | 1 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Tidal Hands | 1 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Timber Sentinel | 1 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Tremor | 1 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Versatile Blasts | 1 | P | C | V | regole: ActiveEffectLike; selettore del tipo di danno per elemento sulla card della Esplosione (tipi base + extra di Versatile Blasts, kineticistBlast.ts con test); il tipo scelto e' nel nome del tiro; il tratto del tipo non e' applicato; nessun rif. | L |
| Weapon Infusion | 1 | L | B | V | regole: RollOption; nessun effetto calcolato (la regola inventata sull'attributo dell'arma in ImpulsePanel e' stata rimossa); solo testo; nessun rif. | L |
| Whisper on the Wind | 1 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Winter's Clutch | 1 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Kinetic Activation | 2 | P | B | V | regole: SpecialStatistic; promemoria: attivare oggetti che Lanciano un Incantesimo di un elemento, usare attacco/CD impulso e cariche dei bastoni; nessuna SpecialStatistic calcolata. Promemoria in KineticistModal (kineticistReminders.ts, con test); gestito al tavolo.; rif: kineticistReminders | L |
| Voice of Elements | 2 | P | P | V | regole: ActiveEffectLike+FlatModifier; lingue degli elementi (una per Gate) calcolate in recalcMovementSenses con test; comunicazione con elementali e bonus Diplomazia solo testo, non limitati all'aura attiva; nessun rif. | L |
| Air Shroud | 4 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Ambush Bladderwort | 4 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Blazing Wave | 4 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Born to the Trees | 4 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Calcifying Sand | 4 | R | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Command Elemental | 4 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Igneogenesis | 4 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Lava Leap | 4 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Lightning Dash | 4 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Living Bonfire | 4 | 2a | P | V | senza regole; toggle in ImpulsePanel: +(floor((liv-4)/5)+1)d6 fuoco solo alla Esplosione di legno a distanza (non in mischia); falo' non tracciato; nessun rif. | L |
| Magnetic Field | 4 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Plate in Treasure | 4 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Rain of Rust | 4 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Ravel of Thorns | 4 | 1a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Return to the Sea | 4 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Safe Elements | 4 | P | C | V | regole: GrantItem; sblocca la scheda Pacifying Infusion in ImpulsePanel; designazione creature solo testo; nessun rif. | L |
| Thermal Nimbus | 4 | 1a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Tumbling Lumber | 4 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Whirling Grindstone | 4 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Winter Sleet | 4 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Ash Strider | 6 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Clear as Air | 6 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Consume Power | 6 | R | A | V | regole: RollOption+Resistance; Resistance pari al livello al tipo scelto (test); toggle in ImpulsePanel con bonus di stato meta' livello al danno dell'Esplosione di metallo; nessun rif. | - |
| Counter Element | 6 | R | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Crawling Fire | 6 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Dash of Herbs | 6 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Desert Wind | 6 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Driving Rain | 6 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Elemental Artillery | 6 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Fearsome Familiar | 6 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Flinging Updraft | 6 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Jagged Berms | 6 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Lightning Rod | 6 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Molten Wire | 6 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Rising Hurricane | 6 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Roiling Mudslide | 6 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Sand Snatcher | 6 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Scrap Barricade | 6 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Steam Knight | 6 | 1a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Torrent in the Blood | 6 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Tree of Duality | 6 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Two-Element Infusion | 6 | L | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Volcanic Escape | 6 | R | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Weight of Stone | 6 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Wooden Palisade | 6 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Call the Hurricane | 8 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Conductive Sphere | 8 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Cyclonic Ascent | 8 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Drifting Pollen | 8 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Elemental Overlap | 8 | P | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Impenetrable Fog | 8 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Kindle Inner Flames | 8 | 1a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Purify Element | 8 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Retch Rust | 8 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Sanguivolent Roots | 8 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Solar Detonation | 8 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Spike Skin | 8 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Storm Spiral | 8 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Swim Through Earth | 8 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Aura Shaping | 10 | P | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Chain Infusion | 10 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Elemental Transformation | 10 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Architect of Flame | 12 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Burning Demand | 12 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Drowning Mist | 12 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Effortless Impulse | 12 | L | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Furnace Form | 12 | 2a | C | V | senza regole; toggle in ImpulsePanel: +1 dado alle Esplosioni di fuoco; Fiery Body, volo e tratti a tavolo (promemoria in KineticistModal).; rif: kineticistReminders | L |
| Ghosts in the Storm | 12 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Glacial Prison | 12 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Hedge Maze | 12 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Rain of Razors | 12 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Rattle the Earth | 12 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Rock Rampart | 12 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Sea Glass Guardians | 12 | 1a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Shattershields | 12 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Wiles on the Wind | 12 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Witchwood Seed | 12 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Alloy Flesh and Steel | 14 | 2a | C | V | senza regole; toggle in ImpulsePanel: +1 dado alle Esplosioni di metallo; Ferrous Form, resistenza (15 dal liv. 16) e sospensione condizioni a tavolo (promemoria in KineticistModal).; rif: kineticistReminders | L |
| Assume Earth's Mantle | 14 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Barrier of Boreal Frost | 14 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Body of Air | 14 | R | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Liberating Dive | 14 | 2a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Nourishing Gate | 14 | P | A | V | regole: FlatModifier; FlatModifier +2 status TS contro veleno/sonno/paralisi come modificatore opzionale sul tiro (situationalEffects); niente respirare/mangiare/dormire (testo); nessun rif. | - |
| Orchard's Endurance | 14 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Rapid Reattunement | 14 | P | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Walk Through the Conflagration | 14 | 2a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Imperious Aura | 16 | L | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| All Shall End in Flames | 18 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Beasts of Slumbering Steel | 18 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Crowned in Tempest's Fury | 18 | 1a | P | V | senza regole; toggle stance in ImpulsePanel: +1d12 elettricita' alle Esplosioni d'aria; +10 ft a tutte le velocita' come effetto situazionale (supplemento regole, test); volo 20 ft e danno aura a tavolo; nessun rif. | L |
| Elemental Apotheosis | 18 | P | C | V | regole: BaseSpeed+ActorTraits; velocita' per elemento (volo/scavo/nuoto/scalata/terra) verificate con test (kineticistApotheosis.test.ts); scurovisione e tratti (ActorTraits) non tracciati, indicati nel promemoria in KineticistModal.; rif: kineticistReminders | L |
| Hell of 1,000,000 Needles | 18 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Ignite the Sun | 18 | 2a | C | V | senza regole; toggle in ImpulsePanel: +1d6 fuoco alle Esplosioni di fuoco; danno ad area e bonus agli alleati a tavolo (promemoria in KineticistModal).; rif: kineticistReminders | L |
| Infinite Expanse of Bluest Heaven | 18 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Rebirth in Living Stone | 18 | 1a | C | V | senza regole; toggle in ImpulsePanel: +1d10 alle Esplosioni di terra; PF temporanei 40/50 (50 dal liv. 20) e immunita' indicati nel promemoria in KineticistModal, da applicare a mano.; rif: kineticistReminders | L |
| Ride the Tsunami | 18 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Rouse the Forest's Fury | 18 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| The Shattered Mountain Weeps | 18 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| The Thousand Lashes of the Weeping Willow | 18 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Turn the Wheel of Seasons | 18 | 3a | C | V | senza regole; impulso: scheda in ImpulsePanel con tiro attacco/danno ricavato dal testo (@Damage) e bonus d'attacco di getBlastAttackBonus (vedi Elemental Blast); CD, bersagli, durata ed effetti secondari non calcolati; nessun rif. | L |
| Usurp the Lunar Reins | 18 | 3a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |
| Kinetic Pinnacle | 20 | P | B | V | regole: GrantItem+ItemAlteration; promemoria: Quickened permanente e uso limitato dell'azione extra; la condizione non e' applicata alla scheda. Promemoria in KineticistModal (kineticistReminders.ts, con test); gestito al tavolo.; rif: kineticistReminders | L |
| Omnikinesis | 20 | 1a | B | V | senza regole; solo testo (scheda in ImpulsePanel se impulso): nessun effetto calcolato; nessun rif. | L |

## Azioni di classe (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Base Kinesis | 0 | 2a | C | V | senza regole; scheda azione in ImpulsePanel (testo); nessun effetto; rif: ImpulsePanel | L |
| Channel Elements | 0 | 1a | C | V | senza regole; scheda azione in ImpulsePanel; non attiva l'aura (il toggle aura e' separato nel pannello situazionale) ne' fa la Esplosione gratuita; rif: ImpulsePanel | M |
| Elemental Blast | 0 | 1a | C | V | regole: RollOption+FlatModifier+DamageAlteration; ImpulsePanel: attacco CON+grado CD di classe (7/15/19), dadi 1+floor((liv-1)/4), danno con modificatore negativo di FOR; d6 aria/fuoco, d8 altri; tipo di danno scelto sulla card (kineticistBlast.ts, Versatile Blasts); stance con toggle; critical blast come promemoria in KineticistModal.; rif: ImpulsePanel | L |
| Extract Element | 0 | 1a | C | V | senza regole; scheda azione in ImpulsePanel (testo, danno ceil(liv/2)d4 dal testo) ora mostrata dal livello 3; nessun effetto su bersaglio (penalita' -1, bypass immunita'/resistenze); nessun rif. | M |
| Pacifying Infusion | 0 | 1a | C | V | senza regole; scheda azione mostrata se si ha Safe Elements; nessun effetto (tratto nonlethal); rif: ImpulsePanel | L |

## Top lacune

1. **Kinetic Aura** (Class feature, liv 1, C, H): toggle self:effect:kinetic-aura (pannello situazionale, da regole delle Gate) che attiva resistenze e bonus abilita' delle junction; azione Channel Elements solo scheda; nessuno stato aura/overflow/Dismiss, nessun vincolo 'serve aura attiva e una mano libera' sugli impulsi, GrantItem/ItemAlteration non lette

## File morti citati

`KineticistJunctionBrowser`, `__validation_test`

