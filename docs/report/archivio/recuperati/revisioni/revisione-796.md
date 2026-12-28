# Revisione PR #796 (lotto L3, banco di certificazione: estrazione delle offerte)

Punta `8c6506ff3` (ramo `claude/cert-l3`), diff contro `2158292303a5eb5bc26e5e9d069067c6ecd8cda2`. Sola lettura, nessun comando pesante: letti il diff, i tre componenti alla punta e alla base, `rogueRacket.getCharacterRacket`, `EMPTY_SPELLCASTING` di SpellsPanel. Test non eseguiti (sono su un altro ramo; il report del delegato dichiara verdi i file pertinenti e `test:guardie`).

## Esito

**Nessun rilievo alto né medio.** Lo spostamento è fedele: i corpi di `getSlotFeats`, `getOfferedSpells`, `getSpellBrowserState`, `checkSlotFeatPrerequisites`, `getPrerequisiteCharacter`, `getPickedFeatSource` sono il codice di prima riga per riga, con soli cambi di nome delle variabili (`categoryFilter`→`category`, `filterCategory`→`slotCategory`, `characterLevel`→`level`, `browserMaxRank`→`maxRank`, `spellHasAttackRoll`→`spellRequiresAttackRoll` che era solo un alias d'importazione). I due difetti noti (ogni rango a ogni livello, Bacchanalia) restano identici a prima: lo spostamento non li cambia.

## Alte
Nessuna.

## Medie
Nessuna.

## Basse

1. **`getEmptySpellCount` senza `spellcasting` diverge dal codice di prima, ma solo in un caso irraggiungibile.** Prima `spellcasting` era `character.spellcasting ?? EMPTY_SPELLCASTING`, che ha `spellcastingType: 'prepared'` (SpellsPanel.tsx:94-101): senza incantesimi di classe tutte le `extraSpells` contavano nel repertorio. Ora con `character.spellcasting` assente `spellcasting?.spellcastingType === 'prepared'` è falso e non conta nulla. Nel pannello non succede: senza `spellcasting` `slotLevels` è vuoto (riga 654) e il gruppo dei trucchetti si chiama senza `extraSpells` (riga 966). Conta solo per un chiamante futuro (il banco L6) che passi `extraSpells` su un personaggio senza incantesimi: lì il numero di caselle vuote sarebbe diverso da quello che il pannello avrebbe calcolato col vecchio codice. Nessuna correzione necessaria; al più una riga nel commento della funzione.
2. **I test di parità nuovi, alla punta, sono tautologici.** `FeatBrowser.offerte`, `SpellsPanel.offerte` e `RogueModal.scelte` confrontano il componente con la funzione che il componente ora chiama: dopo il ricollegamento non possono più vedere una divergenza dal codice di prima. Il report dice che sono stati scritti e visti verdi col componente ancora intatto e poi rossi rompendo la funzione: questo è l'ordine giusto e vale come prova della parità al momento dell'estrazione, ma da qui in poi questi test proteggono solo il cablaggio (componente → funzione), non il comportamento. Utile saperlo per L6; nessuna azione sulla PR.

## Cosmetiche

1. Il report (checklist 16) dice «memo con le stesse dipendenze di prima»: non è letterale. `slotFeats` perde `activeDedicationConstraint` (ora calcolato dentro `getSlotFeats` da `character` e `archetypeOnly`, entrambi nelle dipendenze); `filteredSpells` sostituisce `altMode`, `browserMaxRank`, `slotMode`, `deitySpellNames`, `bloodragerCantripMustAttack`, `browserSlotIndex` con gli ingressi da cui derivano (`browserSlotAlt`, `browserMiraculous`, `character`, …). Le dipendenze sono equivalenti (tutte coperte), non le stesse.
2. RogueModal: la sezione della Mente prima compariva con `racket.additionalSkills` vero, ora con `getMastermindSkillOptions(...).length > 0`. Differenza solo con un elenco vuoto, che nei dati non c'è (solo `racket_mastermind` ha `additionalSkills`, 4 voci, rogueRacket.ts:104). Il report non lo dice.
3. `getSpellBrowserState` è chiamata a ogni render e di nuovo dentro `getOfferedSpells` quando il memo si ricalcola (prima `slotMode`/`altMode` erano calcolati una volta nel render). Costo trascurabile.

## Schede provate sul codice

| Scheda | Esito |
|---|---|
| Posto d'archetipo (Free Archetype) con dedizione aperta | regge: `activeDedicationConstraint` era `character && archetypeOnly ? getActiveDedicationConstraint(character) : null` nel componente (FeatBrowser alla base r.229, alla punta r.211) e `getSlotFeats` lo calcola allo stesso modo; il componente tiene il suo per i filtri di vista successivi |
| Additional Feat in posto d'archetipo (Palatine Detective, 6°) | regge: `additionalOfferFor`/`featLevelFor` spostati identici; `checkSlotFeatPrerequisites` riceve `archetypeOnly` e `ignoreFeatLevelPrerequisite` come prima |
| Doppia Classe, posto di classe della seconda classe | regge: `classId` resta un parametro (stessa sorgente in CharacterSheetPage); Cineta come seconda classe passa ancora da `viewForClass(character, 'Kineticist')` |
| Cineta a un elemento / due elementi | regge: blocco degli impulsi identico, `getKineticistElements(kineticist, level)` col livello del posto come prima |
| Stirpe adottata / retaggio versatile | regge: blocco identico, `heritageId` e `getCountedAncestrySlugs` invariati |
| Posto di abilità con talento d'archetipo (Medical Researcher) | regge: `isSkillSlot = category === 'skill' \|\| slotCategory === 'skill'` come prima |
| «Seleziona» senza personaggio | regge: prima `(character && !met)` → abilitato; ora `prerequisitesMet: !character \|\| met` → abilitato; `isRepeatable` era già alias di `isRepeatableFeat` |
| Provenienza del talento scelto (posto generale con talento di abilità) | regge: `getPickedFeatSource` ha lo stesso ordine di `if` (general del posto vince) |
| Mago preparato, slot di rango 3, ultimo slot libero (curricolo) | regge: `mustPrepareCurriculumSpell` con `!altMode`, ordine dei filtri invariato |
| Slot Sdoppiato / Combinazione di Incantesimi | regge: `altMode` da `getSecondSpellMode` solo con `browserSlotAlt`; `maxRank = rango - 2` per combination, come prima |
| Possibilità Miracolosa | regge: `miraculousSpellRank(browserSlotRank)` solo senza `altMode === 'combination'`, ordine del ternario invariato |
| Lanciatore da libro con «lista completa» | regge: `getPreparationSource === 'book' && !showFullList` invariato |
| Chierico di classe e Dedizione del Chierico (voce d'archetipo) | regge: `deitySpellNamesFor` è il vecchio memo, chiamato solo quando serve il filtro di tradizione (prima calcolato sempre, risultato uguale) |
| Stregone con Sangue Benedetto | regge: ramo `casting === 'Sorcerer'` identico |
| Furia di Sangue, ultimo trucchetto | regge: condizione su `activeSubTab === 'class' && !slotMode` identica |
| Ladro in Doppia Classe (RogueModal sulla vista della seconda classe) | regge: `getMastermindSkillOptions`/`getEldritchArchetypeOptions` usano `getCharacterRacket(character)`, la stessa funzione da cui il modale ricava `racket` (r.76) sullo stesso oggetto |
| Ladro Rissoso (altro racket) | regge: entrambi gli elenchi vuoti, nessuna sezione, come prima |
| Repertorio spontaneo, limite di rango senza `spellsKnownLimits` | regge: `getRankSpellLimit` usa `character.spellcasting?.spellSlots`, lo stesso oggetto di `spellcasting` quando esiste |

## Confronto col report del delegato

- Quello che il report dichiara corrisponde al codice: funzioni elencate, file toccati, componenti che le chiamano, «Restano nei componenti».
- Dichiarato e non del tutto esatto: «memo con le stesse dipendenze di prima» (cosmetica 1).
- Fatto dal codice e non detto: condizione della sezione Mente (cosmetica 2); la divergenza teorica di `getEmptySpellCount` senza `spellcasting` (bassa 1).
- «Non verificato» del report è onesto: Possibilità Miracolosa, Slot Sdoppiato e Combinazione solo sulla funzione, nessuna fixture con stirpe adottata, pacchetto personalizzato o Cineta. Sul codice li ho confrontati riga per riga (tabella sopra) e reggono.
- «Visto di passaggio» (incantesimi della divinità solo per classe Chierico o voce d'archetipo): comportamento di prima, invariato.
- La sezione «Per L6» non è codice della PR; non revisionata nel merito.

## Non verificato da me

- Nessun test eseguito (né i quattro file nuovi né `tsc`/lint): mi baso sul report e sulla CI.
- Nessuna prova nel browser.
