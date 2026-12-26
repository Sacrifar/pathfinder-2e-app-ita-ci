<!-- audit-summary: {"name":"runesmith","kind":"class","total":72,"A":30,"B":30,"C":5,"D":0,"P":7,"V":72} -->
# Audit classe: runesmith

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 72 · A 30 · B 30 · C 5 · D 0 · P 7. **Verificate a mano: 72/72**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (17)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Runes | 1 | P | P | V | regole: GrantItem; RunesmithModal gestisce repertorio, rune incise, diacritici, blocco dei diacritici invocati, numeri dei talenti di invocazione; nuovo elenco manuale delle rune tracciate (runesmithData.traced, runesmithTrace.ts: Traccia dalle incise o dal tatuaggio, Invoca = rimuove e mostra l'effetto con dadi/CD calcolati per le 6 rune da danno di livello 1, Svanisce, Svanisce tutte a fine turno); non calcolati: i numeri di invocazione delle altre rune (solo riassunto testuale in data/runesmithRunes.ts), effetti passivi, rimozione automatica a fine turno (nessun tracciamento dei turni); nessun bersaglio tracciato; rif: RunesmithModal, DamageBreakdown† | M |
| Runic Repertoire | 1 | P | A | V | senza regole; getRepertoireSize (runesmith-repertoire-size 4/6/8/10/12 e max incise 2..6, uguali alla tabella Foundry) applicato in addRepertoireRune/etchRune; bonus da talenti inclusi; rif: classAbilityProgressions | - |
| Shield Block | 1 | P | A | V | regole: GrantItem; ensureRunesmithGrantedFeats (runesmithGrantedFeats.ts, chiamata in recalculateCharacter) aggiunge il talento generale Shield Block come voce 'bonus' (grantedBy class-feature:runesmith:shield-block); la riduzione danni della reazione e' al tavolo; rif: ThaumaturgeModal, classGrantedFeats, clericDomainSystem, runesmithGrantedFeats, thaumaturgeSimpleFeats | - |
| Runic Crafter | 2 | P | A | V | regole: GrantItem; ensureRunesmithGrantedFeats concede Magical Crafting; runesmithFormulas.ts: formule fondamentali automatiche per livello (non mitiche) e slot di proprieta' floor(liv/2)-1 dal liv 4 con scelta arma/armatura salvata in runesmithData.formulaPicks (sezione Panoramica del modal; scelte sopra il livello conservate); il libro formule (character.formulas) non e' usato; nessun rif. | L |
| Weapon Expertise | 5 | P | A | V | regole: ActiveEffectLike+CriticalSpecialization+ItemAlteration; classProgressions: semplici/marziali/senza armi esperto al 5 (come regola Foundry); critical specialization non spetta al Runesmith; nessun rif. | - |
| Expert Runes | 7 | P | A | V | senza regole; classDC esperto al 7 in classProgressions, usato da getRuneDC/calculateClassDC (modal CD rune); nessun rif. | - |
| Reflex Expertise | 7 | P | A | V | senza regole; Riflessi esperto al 7 in classProgressions; nessun rif. | - |
| Runic Optimization | 7 | P | A | V | regole: FlatModifier; getClassFeatureStrikeDamage legge la regola FlatModifier (slug runic-optimization, APPLIED_CLASS_FEATURES) con strikingBonus dell'arma: +2/+3/+4 per striking/greater/major, 0 senza runa (come il testo; la formula Foundry darebbe +1); entra in calculateWeaponDamage, damageBreakdown e nel tiro; test runesmithCombat/classFeatureStrikes; rif: classFeatureChoices | - |
| Assured Runic Crafter | 9 | P | P | V | regole: RollOption+AdjustDegreeOfSuccess; nessun sistema di downtime/Creazione: l'AdjustDegreeOfSuccess (un grado meglio sulle prove di Creare rune permanenti) resta a carico del giocatore al tavolo; nessun modello di dati per il downtime; nessun rif. | L |
| Forged Endurance | 11 | P | A | V | regole: AdjustDegreeOfSuccess; Tempra maestro all'11 (classProgressions); saveDegreeUpgrades.getSaveDegreeAdjustments rende successo -> critico per Tempra (rank >= maestro), ora con fonte Forged Endurance; test saveDegreeUpgrades; rif: saveDegreeUpgrades | - |
| Medium Armor Expertise | 13 | P | A | V | regole: ItemAlteration; armature leggere/medie/senza armatura esperto al 13 in classProgressions; ItemAlteration solo descrizione; rif: armorSpecialization | - |
| Perception Expertise | 13 | P | A | V | senza regole; Percezione esperto al 13 in classProgressions; nessun rif. | - |
| Weapon Mastery | 13 | P | A | V | senza regole; semplici/marziali/senza armi maestro al 13 in classProgressions; nessun rif. | - |
| Greater Runic Optimization | 15 | P | A | V | regole: AdjustModifier; AdjustModifier multiply x2 sullo slug runic-optimization letto in classFeatureStrikes: +4/+6/+8; test classFeatureStrikes; rif: classFeatureChoices | - |
| Masterful Runes | 15 | P | A | V | senza regole; classDC maestro al 15 in classProgressions (getRuneDC); nessun rif. | - |
| Legendary Runes | 19 | P | A | V | senza regole; classDC leggendario al 19 in classProgressions; nessun rif. | - |
| Medium Armor Mastery | 19 | P | A | V | senza regole; armature leggere/medie/senza armatura maestro al 19 in classProgressions; nessun rif. | - |

## Talenti (53)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Backup Runic Enhancement | 1 | P | A | V | senza regole; innateSpellSourcesClass: Sigil a volonta' + Runic Body o Runic Weapon 1/giorno (scelta nel selettore del talento), tradizione a scelta (arcana/divina/occulta/primale), rango = meta' livello arrotondata per eccesso (nuovo heightenedRankByLevel nelle selezioni); il requisito di addestramento nell'abilita' della tradizione non e' verificato; test innateSpellSourcesRunesmith; rif: innateSpellSourcesClass | - |
| Engraving Strike | 1 | 1a | B | V | senza regole; azione (Strike + Trace Rune): nessun codice, il Trace non e' modellato; nessun rif. | L |
| Glyph Familiar | 1 | P | A | V | regole: ActiveEffectLike; runesmithFamiliar.ts: limite di abilita' del famiglio a 1 al giorno (getFamiliarAbilityLimit, usato in PetsPanel), abilita' fisse Costrutto/Volatore (volo 25 piedi)/Robusto mostrate sul famiglio, PF massimi del famiglio +2 per livello (calculateFamiliarStats); la Velocita' di volo e' solo descrittiva; test runesmithFamiliar; rif: runesmithFamiliar | - |
| Remote Detonation | 1 | 1a | B | V | senza regole; azione (Strike a distanza + Invoke fino a 2 rune, -1 TS su critico): nessun codice; nessun rif. | L |
| Rune Ward | 1 | R | A | V | regole: RollOption+FlatModifier; toggle rune-ward con +1 circostanza a CA e tiri salvezza (FlatModifier/RollOption); la condizione 'bersaglio di un incantesimo di tradizione addestrata' dipende dal bersaglio: gestita dal giocatore spuntando il toggle; nessun rif. | - |
| Rune-Singer | 1 | P | C | V | regole: ItemAlteration; getTraceWithSongFrequency (1/10min) mostrato nel modal; Performance al posto di Crafting per prove di rune e Trace cantato non calcolati; rif: runesmithSimpleFeats | M |
| Seek the Hidden Glyphs | 1 | P | P | V | regole: RollOption+FlatModifier; toggle seek-the-hidden-glyphs con +1 circostanza a Percezione (selettore perception mappato); resto (trappole magiche, Crafting al posto di Thievery) solo testo; nessun rif. | L |
| Smithing Weapons | 1 | P | P | V | regole: RollOption+FlatModifier; toggle target-bears-rune + modificatore opzionale +1 al danno (selettore strike-damage ora letto in situationalEffects quando ha condizioni item:*), da spuntare per l'arma hammer/knife/pick; il tipo fuoco e' un campo damageType del modificatore opzionale, mostrato nelle spunte (+1 fire); incidere senza kit solo testo; nessun rif. | L |
| Enhanced Glyph Familiar | 2 | P | A | V | regole: ActiveEffectLike; limite di abilita' al giorno risale a 2 (getFamiliarAbilityLimit); il Trace Rune adiacente al famiglio entro 30 piedi e' al tavolo; rif: runesmithFamiliar | - |
| Fortifying Knock | 2 | 1a | B | V | senza regole; azione (Raise a Shield + Trace Rune): nessun codice; nessun rif. | L |
| Invisible Ink | 2 | P | B | V | senza regole; solo testo (nascondere runa, CD Crafting); nessun rif. | L |
| Pattern Flight | 2 | 2a | B | V | senza regole; azione: Strike ignora circostanza della copertura + Trace; nessun codice; nessun rif. | L |
| Runic Tattoo | 2 | P | A | V | senza regole; scelta runa tatuaggio in featurePlanChoices (non conta nel max incise); stato invocato/priva di potere fino alle preparazioni (runesmithData.tattooInvoked, setTattooInvoked, bottone nel RunesmithModal); il cambio con 1 giorno di downtime e' al tavolo; test runesmithRunes; rif: featurePlanChoices, runesmithSimpleFeats | - |
| Artist's Attendance | 4 | 2a | B | V | senza regole; azione (2 Stride + Trace): nessun codice; nessun rif. | L |
| Ghostly Resonance | 4 | P | B | V | senza regole; solo testo (Ghost Touch su rune divine/occulte); nessun rif. | L |
| Song of Glorious Invocation | 4 | 1a | A | V | senza regole; featSupplementRules: toggle self:effect:song-of-glorious-invocation con +1 status a tiri salvezza e prove di abilita' contro la paura (modificatore opzionale sul tiro, item:trait:fear); l'Invoke su 3 portatori e' al tavolo; test runesmithCombat; rif: featSupplementRules | - |
| Terrifying Invocation | 4 | 1a | B | V | senza regole; azione (Demoralize + Invoke): nessun codice; nessun rif. | L |
| Transpose Etching | 4 | 1a | B | V | senza regole; azione: nessun codice; nessun rif. | L |
| Writing On the Wall | 4 | P | A | V | senza regole; innateSpellSourcesClass: Embed Message 1/giorno innato, rango meta' livello arrotondata per eccesso, tradizione scelta nel selettore (requisito: esperto nell'abilita' collegata, non verificato); il codice runico e' testo; rif: innateSpellSourcesClass | - |
| Diacritic Fluency | 6 | L | B | V | senza regole; solo testo (reazione libera 1/10min); nessun rif. | L |
| Engraving Maneuver | 6 | 1a | B | V | senza regole; azione (Disarm/Shove/Trip + Trace): nessun codice; nessun rif. | L |
| Runic Reprisal | 6 | P | B | V | senza regole; solo testo (Fortifying Knock + Shield Block con Invoke); nessun rif. | L |
| Tracing Trance | 6 | L | B | V | senza regole; azione libera: Quickened solo per Trace; nessun codice ne' toggle; nessun rif. | L |
| Vital Compound Invocation | 6 | 1a | A | V | senza regole; runesmithInvocations.ts: cura 5 + 2 x livello mostrata nel RunesmithModal (Panoramica); la scelta delle rune e' al tavolo; test runesmithInvocations; rif: runesmithInvocations | - |
| Words, Fly Free | 6 | 1a | B | V | senza regole; azione (cono 15 piedi, Trace dal tatuaggio): nessun codice; nessun rif. | L |
| Drawn In Vital Ink | 8 | L | B | V | senza regole; solo testo (Trace a 60 piedi sul sangue raccolto); nessun rif. | L |
| Edifying Trace | 8 | 1a | B | V | senza regole; azione (Trace + Recall Knowledge, -1 status ai TS): nessun codice; nessun rif. | L |
| Elemental Revision | 8 | 1a | B | V | senza regole; azione: cambia rune elementali, nessun codice; nessun rif. | L |
| Swiping Trace | 8 | 3a | B | V | senza regole; azione 3: Strike su 2 nemici + Trace; nessun codice; nessun rif. | L |
| Chain of Words | 10 | 2a | A | V | senza regole; runesmithInvocations.ts: danni da forza max(5, livello/2)d6 con Riflessi base contro la CD di classe, mostrati nel RunesmithModal; la linea tra le rune e' al tavolo; test runesmithInvocations; rif: runesmithInvocations | - |
| Clashing Compound Invocation | 10 | 1a | A | V | senza regole; runesmithInvocations.ts: Tempra contro la CD di classe e condizione nauseato 1/2 mostrati nel RunesmithModal; target e rune al tavolo; rif: runesmithInvocations | - |
| Overloaded Ammunition | 10 | P | B | V | senza regole; solo testo (munizioni esplosive, CD classe); nessun rif. | L |
| Prodigal Rune-Singer | 10 | P | C | V | regole: ItemAlteration; getTraceWithSongFrequency (1/round) mostrato nel modal; Trace cantato non calcolato; rif: runesmithSimpleFeats | M |
| Runic Correspondence | 10 | P | B | V | senza regole; solo testo (messaggio 1/giorno); nessun rif. | L |
| Astral Compound Invocation | 12 | 1a | A | V | senza regole; runesmithInvocations.ts: Volonta' contro la CD di classe e stupefatto 1-3 mostrati nel RunesmithModal; rif: runesmithInvocations | - |
| Distant Invocation | 12 | P | C | V | senza regole; getInvokeRange (+30 piedi) mostrato nel modal come portata di Invoke Rune; nessuna azione Invoke applica la portata; rif: runesmithSimpleFeats | L |
| Expanded Glossary | 12 | P | P | V | senza regole; +2 rune nel repertorio (getFeatRepertoireBonus, applicato in addRepertoireRune); limite 'rune di livello 9 o inferiore' non imposto dal talento; rif: runesmithSimpleFeats | L |
| Orbiting Runestone | 12 | 1a | A | V | senza regole; runesmithInvocations.ts: pietra runica 10 PF e prova secca CD 11 mostrati nel RunesmithModal; la rune tracciata e' al tavolo; rif: runesmithInvocations | - |
| Dance of Bloody Ink | 14 | 3a | B | V | senza regole; azione 3: Invoke + Strike + Step + Strike + Trace; nessun codice; nessun rif. | L |
| Define the Canvas | 14 | 2a | B | V | senza regole; azione 1/10min: nessun codice; nessun rif. | L |
| Henge Gate | 14 | 2a | B | V | senza regole; azione 1/10min: nessun codice; nessun rif. | L |
| Unerring Runic Attraction | 14 | 1a | B | V | senza regole; azione: Strike ignora copertura/occultamento; nessun codice; nessun rif. | L |
| By Your Name | 16 | 1a | B | V | senza regole; azione 1/ora, prova Crafting, diacritico per nome: nessun codice; nessun rif. | L |
| Maze of Runes | 16 | P | A | V | senza regole; innateSpellSourcesClass: Quandary 1/giorno innato, rango meta' livello arrotondata per eccesso, tradizione a scelta (requisito: leggendario nell'abilita' collegata, non verificato); Trace/Invoke durante Sustain al tavolo; rif: innateSpellSourcesClass | - |
| Return Unto Runes | 16 | R | A | V | senza regole; supplemento featSupplementRules: toggle manuale self:effect:return-unto-runes con +4 circostanza alla CA (come scheda cartacea: il giocatore lo attiva quando la reazione scatta); il resto (runa sigillata) e' testo; rif: featSupplementRules | - |
| Runesight | 16 | P | B | V | senza regole; solo testo (senso preciso 60 piedi verso portatori di rune): senso non aggiunto; nessun rif. | L |
| Annihilating Compound Invocation | 18 | 1a | A | V | senza regole; runesmithInvocations.ts: 10d4 forza con Tempra base contro la CD di classe, mostrati nel RunesmithModal; rif: runesmithInvocations | - |
| Living Lexicon | 18 | P | P | V | senza regole; addRepertoireRune: una runa di qualsiasi livello (la prima sopra il livello del personaggio usa lo slot extra); scambio giornaliero di una runa dello stesso livello nel modal (swapLexiconRune, una volta al giorno, reset manuale alle preparazioni giornaliere); rif: runesmithSimpleFeats | L |
| Unbounded Invocations | 18 | P | C | V | senza regole; getInvokeRuneCount infinito mostrato nel modal; nessuna azione Invoke lo applica; rif: runesmithSimpleFeats | L |
| Forge New Word | 20 | P | P | V | senza regole; +1 runa nel repertorio (getFeatRepertoireBonus); creazione della runa personalizzata dall'incantesimo non implementata (le rune sono solo dal catalogo); rif: runesmithSimpleFeats | L |
| Generational Rune-Singer | 20 | P | C | V | regole: ItemAlteration; getTraceWithSongFrequency 'a volonta'' mostrato nel modal; Trace a 60 piedi cantato non calcolato; rif: runesmithSimpleFeats | L |
| Shades of Meaning | 20 | P | B | V | senza regole; solo testo (diacritico applicato gratis); nel modal i diacritici si applicano gia' senza slot, ma non e' legato al talento; nessun rif. | L |
| Stone Forge of the First | 20 | 2a | B | V | senza regole; azione 1/giorno: nessun codice; nessun rif. | L |

## Azioni di classe (2)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Invoke Rune | 0 | 1a | B | V | senza regole; azione base: nessun codice di esecuzione; la portata (30 piedi +Distant) e il numero (2, illimitato con Unbounded) sono solo visualizzati nel modal; invocazione e rimozione runa tracciate non modellate; nessun rif. | M |
| Trace Rune | 0 | 1a | B | V | senza regole; azione base: nessun codice di esecuzione (nessun tracciamento di rune applicate a bersagli ne' durata fino a fine turno); nessun rif. | M |

## Top lacune

1. **Runes** (Class feature, liv 1, P, M): RunesmithModal gestisce repertorio, rune incise, diacritici, blocco dei diacritici invocati, numeri dei talenti di invocazione; nuovo elenco manuale delle rune tracciate (runesmithData.traced, runesmithTrace.ts: Traccia dalle incise o dal tatuaggio, Invoca = rimuove e mostra l'effetto con dadi/CD calcolati per le 6 rune da danno di livello 1, Svanisce, Svanisce tutte a fine turno); non calcolati: i numeri di invocazione delle altre rune (solo riassunto testuale in data/runesmithRunes.ts), effetti passivi, rimozione automatica a fine turno (nessun tracciamento dei turni); nessun bersaglio tracciato

## File morti citati

`DamageBreakdown`

