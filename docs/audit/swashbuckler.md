<!-- audit-summary: {"name":"swashbuckler","kind":"class","total":98,"A":30,"B":52,"C":0,"D":0,"P":16,"V":98} -->
# Audit classe: swashbuckler

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 98 · A 30 · B 52 · C 0 · D 0 · P 16. **Verificate a mano: 98/98**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (33)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Battledancer | 1 | P | A | V | regole: ActiveEffectLike+GrantItem+Note+ItemAlteration+RollOption; Recitazione addestrata (specializationSkills); Fascinating Performance concesso da CLASS_GRANTED_FEATS; trait bravado non tracciato; rif: classGrantedFeats, character, swashbucklerPanache | - |
| Braggart | 1 | P | P | V | regole: ActiveEffectLike+Note+ItemAlteration+RollOption; Intimidire addestrata (specializationSkills); trait bravado su Demoralize non tracciato (ItemAlteration non letto); panache solo manuale; rif: character, swashbucklerPanache | L |
| Confident Finisher | 1 | P | P | V | regole: GrantItem; dadi precisione del finisher come modificatore opzionale (Precise Strike); costo azione da classFeatureAction; effetto sul fallimento (meta' danno), perdita panache e divieto di altre azioni d'attacco non gestiti (testo). Vale anche per l'azione omonima; nessun rif. | M |
| Fencer | 1 | P | P | V | regole: ActiveEffectLike+Note+ItemAlteration+RollOption; Inganno addestrato (specializationSkills); bravado su Create a Diversion/Feint non tracciato; panache solo manuale; rif: character, swashbucklerPanache | L |
| Gymnast | 1 | P | P | V | regole: ActiveEffectLike+FlatModifier+ItemAlteration+RollOption; Atletica addestrata (specializationSkills); bonus Exemplary Finisher (2 x dadi arma vs Grabbed/Restrained/Prone) non applicato (gymnast non e' in APPLIED_CLASS_FEATURES); bravado non tracciato; rif: character, swashbucklerPanache, swashbucklerStrike | M |
| Panache | 1 | P | P | V | regole: Note+ItemAlteration+RollOption; toggle self:effect:panache (CLASS_STATE_TOGGLES in situationalToggles + modale Swashbuckler) pilota Precise Strike, Stylish Combatant, Vivacious Speed e Flamboyant Athlete; panache 'fino a fine prossimo turno' decrementato in turnEffects; guadagno automatico da azioni bravado, perdita dopo un finisher, perdita a fine incontro e Note di esito non implementati (tutto manuale); rif: SwashbucklerArchetypeModal, SwashbucklerModal, prereqValidator | M |
| Precise Strike | 1 | P | A | V | regole: ActiveEffectLike+FlatModifier+DamageDice; regola Foundry applicata (APPLIED_CLASS_FEATURES): precisione piatta con arma agile/finesse melee e panache attivo; dadi d6 del finisher come modificatore opzionale 'finisher' al posto del piatto (test classFeatureStrikes). Corretti getPreciseStrikeDamage/FinisherDice della modale (ceil(lvl/4)+1) e rimossa la progressione inventata 'precise-strike-damage'; rif: SwashbucklerModal, classFeatureChoices, classFeatureStrikes, situationalEffects | - |
| Rascal | 1 | P | A | V | regole: ActiveEffectLike+GrantItem+Note+ItemAlteration+RollOption; selezionabile (rascal.json in SWASHBUCKLER_STYLES); Ladrocinio addestrato (specializationSkills); Dirty Trick concesso da CLASS_GRANTED_FEATS (talento generale); trait bravado su Dirty Trick non tracciato; rif: classGrantedFeats, character, swashbucklerPanache | - |
| Stylish Combatant | 1 | P | A | V | regole: FlatModifier; +5 ft status alla velocita' con panache (FlatModifier); +1 circostanza (+2 dal liv 9 con Swashbuckler Expertise) alle abilita' bravado come modificatore opzionale manuale sul tiro (test swashbucklerFixes); rif: classFeatureChoices | - |
| Swashbuckler's Style | 1 | P | A | V | regole: ChoiceSet+GrantItem; scelta stile via classSpecializationId, ora tutti e 6 gli stili (con Rascal); abilita' addestrata e talento concesso (Fascinating Performance, Dirty Trick, Bon Mot) da CLASS_GRANTED_FEATS; trait bravado non tracciato; nessun rif. | - |
| Wit | 1 | P | A | V | regole: ActiveEffectLike+GrantItem+Note+ItemAlteration+RollOption; Diplomazia addestrata (specializationSkills); Bon Mot concesso da CLASS_GRANTED_FEATS; trait bravado su Bon Mot non tracciato; rif: classGrantedFeats, character, swashbucklerPanache | - |
| Fortitude Expertise | 3 | P | A | V | regole: ItemAlteration; classProgressions: Tempra esperto al liv 3; nessun rif. | - |
| Opportune Riposte | 3 | P | B | V | regole: GrantItem; reazione: solo testo (il costo reazione viene mostrato da classFeatureAction); nessun calcolo di Strike/Disarm. Vale anche per l'azione omonima; nessun rif. | M |
| Stylish Tricks | 3 | P | P | V | senza regole; talenti abilita' extra ai liv 3/7/15 gia' presenti in classProgressions (skillFeats 3,7,15); aumento abilita' extra (solo Acrobatica/abilita' di stile) non modellato (servono due aumenti allo stesso livello); restrizione ad Acrobatica/abilita' di stile non imposta; nessun rif. | M |
| Vivacious Speed | 3 | P | A | V | regole: AdjustModifier; AdjustModifier letto da recalcMovementSenses (class feature): bonus status 5*floor((lvl+5)/4) con panache, meta' senza (predicato feature:vivacious-speed); dipende dal toggle panache; nessun rif. | - |
| Weapon Expertise | 5 | P | P | V | regole: ActiveEffectLike+CriticalSpecialization+ItemAlteration; proficienza armi esperto al liv 5 (classProgressions); specializzazioni critiche non derivate dalla classe (solo flag manuale customization.criticalSpecialization sull'arma); nessun rif. | L |
| Weapon Expertise (Swashbuckler) | 5 | P | P | V | regole: CriticalSpecialization; vedi Weapon Expertise: proficienza calcolata, specializzazione critica solo flag manuale; nessun rif. | L |
| Confident Evasion | 7 | P | A | V | regole: AdjustDegreeOfSuccess; Riflessi maestro al liv 7; successo->critico mostrato come tooltip sui tiri salvezza (saveDegreeUpgrades, desktop e mobile): scelta di design, test swashbucklerFixes; nessun rif. | - |
| Perception Mastery | 7 | P | B | V | regole: ItemAlteration; voce generica Foundry di altre classi: lo Spadaccino non la ottiene al liv 7; Percezione maestro e' Vigilant Senses al liv 11 (classProgressions, corretto); rif: rogueSimpleFeats | - |
| Weapon Specialization | 7 | P | A | V | regole: FlatModifier+AdjustModifier; utils/weaponSpecialization (default liv 7) in damageBreakdown: +2/+3/+4 per proficienza; rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, __validation_test† | - |
| Exemplary Finisher | 9 | P | P | V | senza regole; Ginnasta: bonus circostanza = 2 x dadi arma (rune incluse) come modificatore opzionale al danno da spuntare con bersaglio afferrato/trattenuto/prono; effetti degli altri stili solo testo (getExemplaryFinisherEffect nella modale); rif: SwashbucklerModal, swashbucklerStrike | L |
| Swashbuckler Expertise | 9 | P | A | V | regole: AdjustModifier; CD di classe esperto al liv 9 (classProgressions); bonus Stylish Combatant +2 come modificatore opzionale sulle abilita' bravado (test swashbucklerFixes); nessun rif. | - |
| Continuous Flair | 11 | P | B | V | senza regole; solo testo: estende il bonus Stylish Combatant all'esplorazione, che per le abilita' non e' comunque calcolato. Rimosso il rilevatore con descrizione inventata; nessun rif. | L |
| Vigilant Senses (file mancante) | 11 | ? | A | V | senza regole; Percezione maestro al liv 11 (classProgressions); nel JSON la class feature e' il file generico Perception Mastery; nessun rif. | - |
| Assured Evasion | 13 | P | A | V | regole: AdjustDegreeOfSuccess+Note; Riflessi leggendario al liv 13; fallimento critico->fallimento e meta' danno al fallimento come tooltip sui tiri salvezza (saveDegreeUpgrades, desktop e mobile): scelta di design, test swashbucklerFixes; nessun rif. | - |
| Light Armor Expertise | 13 | P | A | V | senza regole; classProgressions: armatura leggera e senza armatura esperto liv 13; rif: rogueSimpleFeats | - |
| Martial Weapon Mastery | 13 | P | A | V | senza regole; classProgressions: armi semplici/marziali/disarmato maestro liv 13; nessun rif. | - |
| Weapon Mastery | 13 | P | A | V | senza regole; classProgressions: armi maestro liv 13 (stessa feature di Martial Weapon Mastery); nessun rif. | - |
| Greater Weapon Specialization | 15 | P | A | V | regole: AdjustModifier; utils/weaponSpecialization (default liv 15): bonus raddoppiato; rif: rogueSimpleFeats | - |
| Keen Flair | 15 | P | A | V | regole: AdjustDegreeOfSuccess; dal liv 15 con maestria nell'arma il 19 naturale sul d20 dell'attacco segna successo critico (critOnNatural su WeaponRollData/DiceRoll, getKeenFlairCritThreshold; come per il 20 manca la CA bersaglio, il giocatore verifica che colpisca); nessun rif. | - |
| Reinforced Ego | 17 | P | A | V | regole: AdjustDegreeOfSuccess; Volonta' maestro al liv 17; successo->critico come tooltip sul tiro salvezza (saveDegreeUpgrades, desktop e mobile): scelta di design, test swashbucklerFixes; nessun rif. | - |
| Eternal Confidence | 19 | P | P | V | regole: RollOption; CD di classe maestro al liv 19 (classProgressions); effetto di fallimento sui finisher/Opportune Riposte (RollOption eternal-confidence) non gestito. Rimosso il rilevatore con descrizione inventata; nessun rif. | M |
| Light Armor Mastery | 19 | P | A | V | senza regole; classProgressions: armatura leggera e senza armatura maestro liv 19; rif: rogueSimpleFeats | - |

## Talenti (63)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Disarming Flair | 1 | P | B | V | regole: ItemAlteration+RollOption; solo testo (trait bravado su Disarm); rif: swashbucklerSimpleFeats | L |
| Elegant Buckler | 1 | P | A | V | regole: RollOption+AdjustModifier+EphemeralEffect; toggle elegant-buckler (RollOption toggleable): con talento e toggle attivo il Buckler alzato da' +2 invece di +1 alla CA (sheetStats.getAC; test swashbucklerFixes); panache su critico mancato manuale; rif: sheetStats, swashbucklerSimpleFeats | L |
| Extravagant Parry | 1 | 1a | B | V | senza regole; solo testo: +1/+2 CA non calcolato (hasExtravagantParry e' solo detector); rif: swashbucklerPanache, swashbucklerSimpleFeats | L |
| Flashy Dodge | 1 | R | A | V | regole: RollOption+FlatModifier+EphemeralEffect; toggle 'flashy-dodge' (RollOption toggleable) applica +2 circostanza alla CA (FlatModifier ac); guadagno panache manuale; rif: swashbucklerPanache, swashbucklerSimpleFeats | L |
| Flying Blade | 1 | P | A | V | regole: RollOption; verificato: la regola Precise Strike (FlatModifier/DamageDice con feat:flying-blade, item:thrown, target:range-increment:1) e' applicata da classFeatureStrikes: con il talento un'arma lanciata agile/finesse a distanza (es. Dart) riceve la precisione piatta e i dadi del finisher, senza il talento nulla (test swashbucklerFixes). Il toggle 'primo incremento di gittata' non esiste: si assume il primo incremento; nessun rif. | - |
| Focused Fascination | 1 | P | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Goading Feint | 1 | P | B | V | regole: Note; solo testo (Note); rif: swashbucklerSimpleFeats | L |
| One for All | 1 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Plummeting Roll | 1 | P | P | V | regole: GrantItem; GrantItem del talento Cat Fall risolto da applyGrantedFeats (letto nel codice, non eseguito); la reazione Plummeting Roll resta testo; nessun rif. | L |
| After You | 2 | L | B | V | senza regole; solo testo (reazione, iniziativa); rif: swashbucklerSimpleFeats | L |
| Antagonize | 2 | P | B | V | regole: Note; solo testo; rif: swashbucklerSimpleFeats | L |
| Brandishing Draw | 2 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Charmed Life | 2 | R | A | V | regole: RollOption+FlatModifier+Note; toggle 'charmed-life': +2 circostanza a tutti i tiri salvezza (FlatModifier saving-throw); panache su successo manuale; rif: swashbucklerSimpleFeats | L |
| Enjoy the Show | 2 | P | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Finishing Follow-Through | 2 | P | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Retreating Finisher | 2 | 1a | B | V | regole: RollOption+Note; solo testo: RollOption finisher con suboptions non letto, Step gratuito non gestito; rif: swashbucklerSimpleFeats | L |
| Swan Dive | 2 | 1a | B | V | regole: AdjustDegreeOfSuccess; solo testo (AdjustDegreeOfSuccess non letto); nessun rif. | L |
| Tumble Behind (Swashbuckler) | 2 | P | B | V | regole: Note+RollOption+EphemeralEffect; solo testo (EphemeralEffect non letto); rif: swashbucklerSimpleFeats | L |
| Unbalancing Finisher | 2 | 1a | B | V | regole: RollOption+Note; solo testo (Off-Guard non applicato); rif: swashbucklerSimpleFeats | L |
| Dastardly Dash | 4 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Even the Odds | 4 | L | B | V | senza regole; solo testo (panache manuale); rif: swashbucklerSimpleFeats | L |
| Flamboyant Athlete | 4 | P | P | V | regole: BaseSpeed; velocita' di scalata e nuoto = meta' terrestre con panache (BaseSpeed, predicato self:effect:panache) calcolate; riduzione DC salti e distanza Salto non gestiti; nessun rif. | L |
| Guardian's Deflection (Swashbuckler) | 4 | R | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Impaling Finisher | 4 | 1a | B | V | regole: RollOption; solo testo; rif: swashbucklerSimpleFeats | L |
| Leading Dance | 4 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Swaggering Initiative | 4 | L | A | V | regole: RollOption+FlatModifier; toggle 'swaggering-initiative': +2 circostanza all'iniziativa (FlatModifier initiative); disegno arma e panache manuali; nessun rif. | L |
| Twirling Throw | 4 | 1a | B | V | regole: RollOption+Note; solo testo; rif: swashbucklerSimpleFeats | L |
| Agile Maneuvers | 6 | P | B | V | senza regole; solo testo: penalita' MAP ridotta per Trip/Grapple/Shove/Reposition/Disarm non calcolata; rif: swashbucklerSimpleFeats | M |
| Combination Finisher | 6 | P | A | V | regole: MultipleAttackPenalty; MAP ridotta (-4, agile -3; terzo attacco doppio) come modificatore opzionale con condizione finisher: getStrikeMapModifiers ora legge anche le regole MultipleAttackPenalty dei talenti e risolve l'atomo agile (test); rif: swashbucklerSimpleFeats | - |
| Precise Finisher | 6 | P | B | V | regole: Note; solo testo (Note): danno pieno del Confident Finisher al fallimento non gestito; rif: swashbucklerPanache, swashbucklerSimpleFeats | L |
| Vexing Tumble | 6 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Bleeding Finisher | 8 | 1a | P | V | regole: RollOption+DamageDice; promemoria nel label del tiro di danno (modificatore a valore 0): sanguinamento persistente pari ai d6 del finisher (Precise Strike), solo arma agile/finesse perforante o tagliente; il danno persistente non entra nella formula; rif: swashbucklerPanache, swashbucklerSimpleFeats, swashbucklerStrike | L |
| Distracting Toss | 8 | 2a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Dual Finisher | 8 | 1a | P | V | regole: RollOption+FlatModifier; modificatore opzionale -2 al tiro per colpire (secondo Colpo con arma non agile); due Strike su bersagli diversi e MAP solo dopo il secondo restano manuali; rif: swashbucklerPanache, swashbucklerSimpleFeats, swashbucklerStrike | L |
| Flamboyant Cruelty | 8 | P | A | V | senza regole; modificatori opzionali manuali +2/+3/+4/+5 circostanza al danno delle Strike in mischia: il giocatore spunta quello pari al numero di condizioni del bersaglio (swashbucklerStrike, test swashbucklerFixes); rif: swashbucklerSimpleFeats, swashbucklerStrike | - |
| Flashy Roll | 8 | P | P | V | regole: FlatModifier; +2 Riflessi con il toggle 'flashy-dodge' (FlatModifier reflex); passo di 10 piedi non gestito; usa lo stesso toggle di Flashy Dodge; nessun rif. | L |
| Stunning Finisher | 8 | 1a | B | V | regole: RollOption+Note; solo testo; rif: swashbucklerPanache, swashbucklerSimpleFeats | L |
| Vivacious Bravado | 8 | 1a | A | V | senza regole; pulsante nella modale Swashbuckler (tab Panache): PF temporanei = livello + Car, non si sommano ai PF temporanei esistenti (tieni il maggiore); durata fino al prossimo turno gestita a mano; rif: SwashbucklerModal, swashbucklerPanache, swashbucklerSimpleFeats | - |
| Buckler Dance | 10 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Derring-Do | 10 | P | B | V | regole: RollTwice; solo testo (RollTwice non letto); rif: swashbucklerSimpleFeats | M |
| Dueling Dance (Swashbuckler) | 10 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Reflexive Riposte | 10 | P | B | V | senza regole; solo testo (reazione extra non tracciata); rif: swashbucklerSimpleFeats | L |
| Stumbling Finisher | 10 | 1a | B | V | regole: RollOption+Note; solo testo; rif: swashbucklerSimpleFeats | L |
| Switcheroo | 10 | R | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Targeting Finisher | 10 | 1a | B | V | regole: RollOption+Note; solo testo; rif: swashbucklerSimpleFeats | L |
| Cheat Death | 12 | R | B | V | senza regole; solo testo (reazione); swashbucklerPanache.hasCheatDeath e' solo detector; rif: swashbucklerPanache, swashbucklerSimpleFeats | L |
| Get Used to Disappointment | 12 | L | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Mobile Finisher | 12 | 1a | B | V | regole: RollOption; solo testo; rif: swashbucklerSimpleFeats | L |
| The Bigger They Are | 12 | 1a | B | V | regole: RollOption+Note; solo testo (Note); rif: commanderTactics, swashbucklerSimpleFeats | L |
| Flamboyant Leap | 14 | 2a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Impossible Riposte | 14 | P | B | V | regole: RollOption+ItemAlteration+DamageAlteration; solo testo (DamageAlteration/ItemAlteration non letti); rif: swashbucklerSimpleFeats | L |
| Perfect Finisher | 14 | 1a | B | V | regole: RollOption+RollTwice; solo testo (RollTwice non letto); rif: swashbucklerSimpleFeats | M |
| Twinned Defense (Swashbuckler) | 14 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Deadly Grace | 16 | P | A | V | regole: ItemAlteration+DamageAlteration; modificatore opzionale solo-critico: dadi extra deadly (d8 se l'arma agile/finesse in mischia non ha deadly, altrimenti i dadi deadly raddoppiati, numero = dadi arma); la proprieta' deadly d8 non compare tra i tratti dell'arma (swashbucklerStrike, test); rif: swashbucklerSimpleFeats, swashbucklerStrike | - |
| Felicitous Riposte | 16 | P | B | V | regole: RollTwice; solo testo (RollTwice non letto); rif: swashbucklerSimpleFeats | L |
| Revitalizing Finisher | 16 | 1a | A | V | regole: RollOption+Note; pulsante nella modale Swashbuckler (tab Panache): PF temporanei = meta' livello per te (gli alleati sono fuori dalla scheda), non si sommano ai PF temporanei esistenti; rif: SwashbucklerModal, swashbucklerSimpleFeats | - |
| Incredible Luck (Swashbuckler) | 18 | P | B | V | regole: RollTwice; solo testo (RollTwice non letto); rif: swashbucklerSimpleFeats | L |
| Lethal Finisher | 18 | 1a | B | V | regole: RollOption+Note; solo testo: danno di precisione extra in base al TS non calcolato; rif: swashbucklerSimpleFeats | L |
| Parry and Riposte | 18 | P | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Illimitable Finisher | 20 | 1a | B | V | regole: RollOption+AdjustStrike; solo testo: AdjustStrike non letto; il panache non viene mantenuto; rif: swashbucklerPanache, swashbucklerSimpleFeats | M |
| Inexhaustible Countermoves | 20 | P | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |
| Panache Paragon | 20 | P | B | V | regole: GrantItem+ItemAlteration; solo testo per scelta di design: Quickened per le azioni bravado si gestisce al tavolo (nessun registro delle azioni del turno); hasPanacheParagon resta solo detector; rif: swashbucklerPanache, swashbucklerSimpleFeats | - |
| Vivacious Afterimage | 20 | 1a | B | V | senza regole; solo testo; rif: swashbucklerSimpleFeats | L |

## Azioni di classe (2)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Confident Finisher | 0 | 1a | P | V | regole: RollOption+Note; dadi precisione del finisher come modificatore opzionale (Precise Strike); costo azione da classFeatureAction; effetto sul fallimento (meta' danno), perdita panache e divieto di altre azioni d'attacco non gestiti (testo). Vale anche per l'azione omonima; nessun rif. | M |
| Opportune Riposte | 0 | R | B | V | regole: RollOption+AdjustStrike; reazione: solo testo (il costo reazione viene mostrato da classFeatureAction); nessun calcolo di Strike/Disarm. Vale anche per l'azione omonima; nessun rif. | M |

## Top lacune

1. **Confident Finisher** (Azione, liv 0, P, M): dadi precisione del finisher come modificatore opzionale (Precise Strike); costo azione da classFeatureAction; effetto sul fallimento (meta' danno), perdita panache e divieto di altre azioni d'attacco non gestiti (testo). Vale anche per l'azione omonima
2. **Confident Finisher** (Class feature, liv 1, P, M): dadi precisione del finisher come modificatore opzionale (Precise Strike); costo azione da classFeatureAction; effetto sul fallimento (meta' danno), perdita panache e divieto di altre azioni d'attacco non gestiti (testo). Vale anche per l'azione omonima
3. **Gymnast** (Class feature, liv 1, P, M): Atletica addestrata (specializationSkills); bonus Exemplary Finisher (2 x dadi arma vs Grabbed/Restrained/Prone) non applicato (gymnast non e' in APPLIED_CLASS_FEATURES); bravado non tracciato
4. **Panache** (Class feature, liv 1, P, M): toggle self:effect:panache (CLASS_STATE_TOGGLES in situationalToggles + modale Swashbuckler) pilota Precise Strike, Stylish Combatant, Vivacious Speed e Flamboyant Athlete; panache 'fino a fine prossimo turno' decrementato in turnEffects; guadagno automatico da azioni bravado, perdita dopo un finisher, perdita a fine incontro e Note di esito non implementati (tutto manuale)
5. **Stylish Tricks** (Class feature, liv 3, P, M): talenti abilita' extra ai liv 3/7/15 gia' presenti in classProgressions (skillFeats 3,7,15); aumento abilita' extra (solo Acrobatica/abilita' di stile) non modellato (servono due aumenti allo stesso livello); restrizione ad Acrobatica/abilita' di stile non imposta
6. **Eternal Confidence** (Class feature, liv 19, P, M): CD di classe maestro al liv 19 (classProgressions); effetto di fallimento sui finisher/Opportune Riposte (RollOption eternal-confidence) non gestito. Rimosso il rilevatore con descrizione inventata

## File morti citati

`__validation_test`

