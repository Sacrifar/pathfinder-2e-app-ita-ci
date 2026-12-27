<!-- audit-summary: {"name":"barbarian","kind":"class","total":114,"A":48,"B":55,"C":2,"D":2,"P":7,"V":114} -->
# Audit classe: barbarian

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 114 · A 48 · B 55 · C 2 · D 2 · P 7. **Verificate a mano: 114/114**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Class feature (31)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Animal Instinct | 1 | P | A | V | regole: ChoiceSet+AdjustModifier+Resistance+DamageDice+ItemAlteration+Strike+Note; Bestial Rage: attacchi disarmati dell'animale scelto (22 animali, gruppo rissa) solo in furia al posto di armi e Pugno, dado +1 passo dal 7o, Furia 5/12 su quegli attacchi (barbarianAnimalInstinct.ts, scelta nel modale); non generata la ragnatela del ragno (nessun danno); divieto di armi applicato via lista attacchi; rif: classSpecializations, barbarianTotems | - |
| Bloodrager | 1 | P | P | V | regole: AdjustModifier+Resistance+FlatModifier+Note+GrantItem; selezionabile; danno Rage 2/4/8 e Raging Resistance ok; sanguinamento persistente 1/2/4 come modificatore opzionale sul Colpo (getBloodragerBleed); danno Furia agli incantesimi con attacco e Bloodrager Dedication non modellati; rif: classSpecializations, barbarianFeatEffects, barbarianRage, barbarianRagingResistance, barbarianTotems | L |
| Decay Instinct | 1 | P | A | V | regole: RollOption+Resistance+AdjustModifier+ItemAlteration; Furia Marcescente (veleno, toggle istinto) e Raging Resistance ok; danno a fine turno 1/5/10 applicato da tickRage (PF temporanei prima) con opzione istinto attiva; rif: classSpecializations, barbarianTotems | - |
| Dragon Instinct | 1 | P | A | V | regole: ChoiceSet+ActiveEffectLike+RollOption+AdjustModifier+Resistance+ItemAlteration; danno 4/8/16 e tipo ok; Dragon's Rage Breath ora gestito nel modale Barbaro; Dragon's Rage Wings gestita; rif: classSpecializations, barbarianTotems | - |
| Elemental Instinct | 1 | P | A | V | regole: ChoiceSet+AdjustModifier+Resistance; tipo danno e Raging Resistance ok; Elemental Evolution gestita (secondo tipo scelto nel modale, usato con l'opzione istinto sul pulsante Furia); rif: classSpecializations, barbarianTotems | - |
| Fury Instinct | 1 | P | A | V | regole: ChoiceSet+GrantItem+AdjustModifier+Resistance; danno 3/7/13 ok; Raging Resistance ok; il talento bonus di 1o livello si sceglie nel modale Barbaro (barbarianInstinctChoice.furyFeat) ed e' concesso come voce 'bonus' di classe (grantedBy instinct:fury), ricostruita a ogni ricalcolo, senza duplicati; rif: barbarianFuryFeat, BarbarianModal; rif: classSpecializations, barbarianTotems | - |
| Giant Instinct | 1 | P | P | V | regole: ChoiceSet+Resistance+AdjustModifier; danno con toggle arma piu' grande ok (6/10/18); con il toggle in furia si applica Goffo 1 non rimovibile (condizione derivata in getEffectiveConditions); Raging Resistance ok; Titan Mauler (testo del manuale: accesso a un'arma di una taglia superiore, di qualunque tipo disponibile alla creazione, con Prezzo e Ingombro normali per quella taglia): l'arma si aggiunge a mano in inventario e si segna con l'opzione 'Arma Large' di WeaponOptionsModal; nessuna concessione automatica; rif: classSpecializations, barbarianTotems | L |
| Instinct | 1 | P | P | V | regole: ChoiceSet+GrantItem+ActiveEffectLike; tutti i 10 istinti selezionabili (aggiunti Superstition, Decay, Ligneous, Bloodrager); scelte per Raging Resistance (energia Gigante, tradizioni Superstizione) nel modale Barbaro; descrizioni inventate sostituite; rif: BarbarianModal, classFeatures, classSpecializations, dedicationAnalyzer, prereqValidator | M |
| Ligneous Instinct | 1 | P | A | V | regole: RollOption+Resistance+Weakness+AdjustModifier+FlatModifier; Furia Lignea (6/10/18, toggle istinto) con -10 Velocita' terrestre applicato; Raging Resistance (perforante/tagliente, debolezza fuoco 3+Con) ok; rif: classSpecializations, barbarianTotems | - |
| Quick-Tempered | 1 | P | B | V | regole: GrantItem; solo azione libera nel pannello; nessun rif. | L |
| Rage | 1 | P | A | V | regole: GrantItem; toggle activeRage, +2/+1 danno mischia, PF temp (immunita' PF temp non tracciata); rif: ActiveConditions, BarbarianModal, RageToggle, barbarianRage, damageBreakdown +1 | - |
| Spirit Instinct | 1 | P | A | V | regole: RollOption+Resistance+AdjustModifier+AdjustStrike; danno 3/7/13 spirito con toggle; Ghost Touch non ha un valore numerico: resta l'etichetta sull'arma, da gestire al tavolo; Raging Resistance (vuoto + non morti) ok; rif: classSpecializations, barbarianTotems | - |
| Superstition Instinct | 1 | P | P | V | regole: FlatModifier+RollOption+AdjustModifier+ChoiceSet+Resistance; selezionabile; danno Rage 3/7/13 (toggle bersaglio visto lanciare 4/8/16) e Raging Resistance ok; +2 stato TS contro magia dalla regola Foundry (modificatore opzionale); recupero PF 1/10 min e Frightened al tavolo; rif: classSpecializations, barbarianTotems | L |
| Furious Footfalls | 3 | P | A | V | regole: FlatModifier+AdjustModifier; recalcMovementSenses (FlatModifier + AdjustModifier); nessun rif. | - |
| Brutality | 5 | P | A | V | regole: CriticalSpecialization; rank armi ok; specializzazione critica per attacchi in mischia e disarmati mentre si e' in furia (hasBrutalityCritSpec, mostrata nel pannello armi); nessun rif. | - |
| Juggernaut | 7 | P | A | V | regole: AdjustDegreeOfSuccess; successo -> critico in Tempra dal rango maestro (saveDegreeUpgrades: tooltip del TS), verificato; rif: saveDegreeUpgrades | - |
| Weapon Specialization | 7 | P | A | V | regole: FlatModifier+AdjustModifier; weaponSpecialization.ts condiviso; rif: FighterModal, classAbilityProgressions, gameRuleValidator, damageBreakdown, rogueSimpleFeats +1 | - |
| Raging Resistance | 9 | P | A | V | senza regole; resistenze 3+Con per istinto (8+Con con Unstoppable Juggernaut) scritte in recalculateResistances come voci situazionali (furia), debolezza al fuoco ligneo; rimosso il rilevatore di un talento inesistente e i valori segnaposto; rif: BarbarianModal, barbarianRagingResistance | - |
| Reflex Expertise | 9 | P | A | V | senza regole; classProgressions; nessun rif. | - |
| Mighty Rage | 11 | P | P | V | regole: RollOption+AdjustModifier; CD classe ok; bonus danno primo Strike senza toggle; nessun rif. | L |
| Greater Juggernaut | 13 | P | A | V | regole: AdjustDegreeOfSuccess+Note; Tempra leggendaria: fallimento critico -> fallimento e meta danno sul fallimento (saveDegreeUpgrades), verificato; nessun rif. | - |
| Medium Armor Expertise | 13 | P | A | V | regole: ItemAlteration; classProgressions; rif: armorSpecialization | - |
| Weapon Mastery | 13 | P | A | V | senza regole; classProgressions; nessun rif. | - |
| Greater Weapon Specialization (Barbarian) | 15 | P | A | V | regole: AdjustModifier+RollOption; weaponSpecialization.ts condiviso; nessun rif. | - |
| Indomitable Will | 15 | P | A | V | regole: AdjustDegreeOfSuccess; successo -> critico in Volonta' dal rango maestro (saveDegreeUpgrades), verificato; rif: saveDegreeUpgrades | - |
| Heightened Senses | 17 | P | A | V | senza regole; classProgressions; nessun rif. | - |
| Perception Mastery | 17 | P | A | V | regole: ItemAlteration; classProgressions; rif: rogueSimpleFeats | - |
| Revitalizing Rage | 17 | P | D | V | senza regole; nessun tracking cooldown PF temp; nessun rif. | L |
| Armor Mastery | 19 | P | A | V | regole: ActiveEffectLike; classProgressions; nessun rif. | - |
| Armor of Fury | 19 | P | A | V | senza regole; competenza leggera/media/senza armatura master al 19 in classProgressions (prog [19,3]); la feature Foundry non ha regole; nessun rif. | - |
| Devastator | 19 | P | P | V | senza regole; CD master ok; resistenze ignorate non modellate; nessun rif. | L |

## Talenti (80)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Acute Vision | 1 | P | A | V | regole: Sense; Sense in rage; nessun rif. | - |
| Adrenaline Rush | 1 | P | A | V | regole: FlatModifier+ActiveEffectLike; bulk con predicato rage; nessun rif. | - |
| Draconic Arrogance | 1 | P | A | V | regole: FlatModifier; modificatore opzionale sul tiro; rif: barbarianFuryFeat | - |
| Moment of Clarity | 1 | 1a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Raging Intimidation | 1 | P | B | V | regole: GrantItem+ItemAlteration; detector solo in file morto; nessun rif. | L |
| Raging Thrower | 1 | P | A | V | senza regole; usato in getRageStrikeDamage; rif: barbarianRage | - |
| Acute Scent | 2 | P | A | V | regole: Sense; Sense in rage; nessun rif. | - |
| Bashing Charge | 2 | 2a | A | V | regole: FlatModifier+RollOption; FlatModifier opzionale; nessun rif. | L |
| Elemental Evolution | 2 | P | A | V | regole: ChoiceSet+RollOption+AdjustModifier; secondo tipo di danno scelto nel modale (opzioni per elemento come ChoiceSet Foundry), usato con l'opzione istinto sul pulsante Furia; rif: barbarianRage | - |
| Furious Finish | 2 | 1a | A | V | senza regole; pulsante nel modale (tab Furia): bonus circostanza al danno = round rimasti (max 10) per un round, termina la Furia e aggiunge Affaticato; rif: BarbarianModal, barbarianFeatEffects | - |
| No Escape | 2 | R | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Second Wind | 2 | P | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Shake it Off | 2 | 1a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Ghost Wrangler | 4 | 1a | B | V | senza regole; effetto Ghost Touch sui pugni e prove di Forza contro incorporei: nessun valore numerico, al tavolo; nessun rif. | L |
| Oversized Throw | 4 | 2a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Raging Athlete | 4 | P | A | V | regole: BaseSpeed; BaseSpeed climb/swim in rage; nessun rif. | - |
| Scars of Steel | 4 | R | C | V | regole: RollOption+Resistance; Resistance su RollOption; reazione senza toggle; nessun rif. | L |
| Spiritual Guides | 4 | R | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Supernatural Senses | 4 | P | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Wounded Rage | 4 | R | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Animal Skin | 6 | P | A | V | regole: DexterityModifierCap+ActiveEffectLike+FlatModifier+AdjustModifier; in furia senza armatura: +2 oggetto alla CA (+3 con Greater Juggernaut), cumulativo con le altre voci oggetto, limite Des +3 (getAnimalSkinAc in sheetStats); rif: barbarianFeatEffects | - |
| Brutal Bully | 6 | P | B | V | regole: Note; verificato a mano (pilota); nessun rif. | L |
| Cleave | 6 | R | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Dragon's Rage Breath | 6 | 2a | A | V | regole: ItemAlteration; cono 30 ft, (livello)d6 del tipo del drago, TS Riflessi base contro CD di classe, 1 uso ogni 10 minuti da ripristinare a mano; nel modale Barbaro (barbarianRageBlasts): danno, CD di classe e uso tracciato; il tiro si fa al tavolo; rif: barbarianRageBlasts | - |
| Elemental Explosion | 6 | 2a | A | V | regole: ItemAlteration; emanazione 15 ft, (livello)d8 del tipo della furia elementale, TS Riflessi base contro CD di classe, richiede Furia e un uso per Furia (segno in activeRage); nel modale Barbaro (barbarianRageBlasts): danno, CD di classe e uso tracciato; il tiro si fa al tavolo; rif: barbarianRageBlasts | - |
| Giant's Stature | 6 | 1a | A | V | senza regole; toggle: taglia Large e Goffo 1 (stato -1 a CA, Riflessi, Acrobazia, Furtivita', Furto); portata +5 ft non modellata (nessuna portata calcolata); nessun rif. | - |
| Inner Strength | 6 | 1a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Mage Hunter | 6 | 2a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Nocturnal Senses | 6 | P | A | V | regole: Sense; Sense in rage; nessun rif. | - |
| Scouring Rage | 6 | L | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Spirits' Interference | 6 | 1a | B | V | regole: RollOption+EphemeralEffect; verificato a mano (pilota); nessun rif. | L |
| Animal Rage | 8 | 1a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Animalistic Brutality | 8 | 1a | D | V | senza regole; dipende dagli attacchi animali inesistenti; nessun rif. | L |
| Disarming Assault | 8 | 1a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Follow-Up Assault | 8 | 1a | B | V | regole: RollOption+ItemAlteration; verificato a mano (pilota); nessun rif. | L |
| Friendly Toss | 8 | 2a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Furious Bully | 8 | P | A | V | regole: FlatModifier; +2 Athletics in rage; nessun rif. | - |
| Instinctive Strike | 8 | P | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Invulnerable Rager | 8 | P | A | V | regole: ActiveEffectLike; competenza armatura pesante addestrata (esperta dal 13, maestra dal 19) dalla regola Foundry; Quick-Tempered con armatura pesante al tavolo; nessun rif. | - |
| Renewed Vigor | 8 | 1a | A | V | senza regole; due pulsanti nel modale (senza/con attacco): PF temporanei meta livello + Cos o livello + Cos, il valore piu' alto resta; rif: BarbarianModal | - |
| Share Rage | 8 | 1a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Thrash | 8 | 1a | B | V | senza regole; verificato a mano (pilota); nessun rif. | L |
| Come and Get Me | 10 | 1a | A | V | senza regole; toggle: Off-Guard (-2 circostanza CA); +2 al danno subito e PF temporanei sui colpi a segno dipendono dall'avversario, al tavolo; rif: featSupplementRules | - |
| Determined Dash | 10 | 2a | B | V | senza regole; azione (2/3 Falcate) solo testo; nessun codice, nessuna regola Foundry; nessun rif. | L |
| Furious Sprint | 10 | 2a | B | V | senza regole; azione (Falcate in linea retta) solo testo; nessun codice; nessun rif. | L |
| Great Cleave | 10 | P | B | V | senza regole; estende Cleave (a sua volta solo testo): solo testo; nessun rif. | L |
| Impressive Landing | 10 | R | B | V | senza regole; reazione su caduta: area 5 ft/5 danni/Off-Guard solo testo; nessun rif. | L |
| Knockback | 10 | 1a | B | V | senza regole; azione Shove 5 ft solo testo (altri riferimenti nel codice sono Monk); nessun rif. | L |
| Resounding Blow | 10 | 2a | B | V | senza regole; Strike con Deafened solo testo; nessun codice; nessun rif. | L |
| Silencing Strike | 10 | 1a | B | V | senza regole; Strike + TS Tempra vs CD di classe (Stunned 1/3) solo testo; nessun rif. | L |
| Tangle of Battle | 10 | R | B | V | senza regole; reazione Grapple su critico solo testo; nessun rif. | L |
| Terrifying Howl | 10 | 1a | B | V | senza regole; Demoralize ad area 30 ft solo testo; nessun rif. | L |
| Dragon's Rage Wings | 12 | 1a | A | V | regole: ItemAlteration; toggle: velocita' di volo pari a quella terrestre mentre si e' in furia; nessun rif. | - |
| Embrace the Pain | 12 | R | B | V | senza regole; reazione Grapple/Disarm solo testo; nessun rif. | L |
| Furious Grab | 12 | 1a | B | V | senza regole; azione Grabbed dopo Strike solo testo; nessun rif. | L |
| Predator's Pounce | 12 | 1a | B | V | senza regole; Stride + Strike (armatura leggera/nessuna) solo testo; nessun rif. | L |
| Spirit's Wrath | 12 | 1a | A | V | senza regole; attacco dello spettro entro 120 ft: bonus competenza marziale + For + 2, 4d8 + Cos spirito senza danno Furia, critico doppio e Spaventato 1; mostrato nel modale Barbaro (nessuno Strike generato: la penalita' ad attacchi multipli si applica a mano); rif: BarbarianModal, barbarianRageBlasts | - |
| Sunder Spell | 12 | 2a | B | V | senza regole; Strike + controincantesimo (rango meta livello) solo testo; nessun rif. | L |
| Titan's Stature | 12 | P | A | V | senza regole; toggle aggiuntivo: taglia Huge (con Giant's Stature acceso); nessun rif. | - |
| Unbalancing Sweep | 12 | 3a | B | V | senza regole; Shove/Trip su 3 nemici solo testo; nessun rif. | L |
| Awesome Blow | 14 | P | B | V | senza regole; estende Knockback (solo testo): solo testo; nessun rif. | L |
| Giant's Lunge | 14 | 1a | B | V | senza regole; portata 10 ft di tutte le armi finche la furia dura: nessun calcolo della portata nell'app; da gestire al tavolo; nessun rif. | - |
| Impaling Thrust | 14 | 2a | B | V | senza regole; Strike con Grabbed e sanguinamento persistente solo testo; nessun rif. | L |
| Meditate on This! | 14 | 1a | B | V | senza regole; accesso Tian Xia; TS Volonta vs CD di classe e paura solo testo; nessun rif. | L |
| Sunder Enchantment | 14 | P | B | V | senza regole; estende Sunder Spell (solo testo): solo testo; nessun rif. | L |
| Vengeful Strike | 14 | R | B | V | senza regole; reazione richiede Come and Get Me (solo detector/C); nessun codice proprio; nessun rif. | L |
| Collateral Thrash | 16 | P | B | V | senza regole; estende Thrash (solo testo): TS Riflessi basic vs CD di classe non calcolato; nessun rif. | L |
| Desperate Wrath | 16 | L | A | V | senza regole; toggle: +2 circostanza ai tiri per colpire, -1 a CA e TS; rif: featSupplementRules | - |
| Dragon Transformation | 16 | 1a | B | V | senza regole; polimorfia Large (Forma di Drago 6o rango): nessun sistema di forme; da gestire al tavolo; nessun rif. | - |
| Furious Vengeance | 16 | R | B | V | senza regole; reazione Strike su critico in mischia solo testo; nessun rif. | L |
| Penetrating Projectile | 16 | 2a | B | V | senza regole; Strike a distanza in linea 30 ft solo testo; nessun rif. | L |
| Shattering Blows | 16 | P | B | V | senza regole; ignora 5/10 Durezza di oggetti in furia: nessuna lettura della Durezza nei danni; solo testo; nessun rif. | L |
| Brutal Critical | 18 | P | A | V | regole: DamageDice; DamageDice critical come modificatore opzionale; nessun rif. | - |
| Perfect Clarity | 18 | R | C | V | regole: RollOption+FlatModifier; FlatModifier opzionale; nessun rif. | L |
| Vicious Evisceration | 18 | 2a | B | V | senza regole; Strike con Drained 1/2 solo testo; nessun rif. | L |
| Whirlwind Toss | 18 | 1a | B | V | senza regole; Thrash + Collateral Thrash ad area (solo testo); nessun rif. | L |
| Annihilating Swing | 20 | 2a | B | V | senza regole; Strike che ignora le resistenze: nessun codice, resistenze ignorate non modellate (come Devastator); nessun rif. | L |
| Contagious Rage | 20 | P | B | V | senza regole; estende Share Rage (solo testo): solo testo; nessun rif. | L |
| Quaking Stomp | 20 | 1a | B | V | senza regole; effetto Earthquake con CD di classe, frequenza 1/10 min: solo testo; nessun rif. | L |
| Unstoppable Juggernaut | 20 | P | A | V | regole: Resistance; resistenza 3+Con a tutti i danni (regola Foundry) e Raging Resistance 8+Con applicata; reazione a 0 PF solo testo; rif: barbarianRagingResistance | - |

## Azioni di classe (3)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Mighty Rage | 0 | L | P | V | senza regole; CD classe ok; bonus danno primo Strike senza toggle; nessun rif. | L |
| Quick-Tempered | 0 | L | B | V | regole: Note; solo azione libera nel pannello; nessun rif. | L |
| Rage | 0 | 1a | A | V | regole: FlatModifier+AdjustModifier; toggle activeRage, +2/+1 danno mischia, PF temp (immunita' PF temp non tracciata); rif: ActiveConditions, BarbarianModal, RageToggle, barbarianRage, damageBreakdown +1 | - |

## Top lacune

1. **Instinct** (Class feature, liv 1, P, M): tutti i 10 istinti selezionabili (aggiunti Superstition, Decay, Ligneous, Bloodrager); scelte per Raging Resistance (energia Gigante, tradizioni Superstizione) nel modale Barbaro; descrizioni inventate sostituite

## File morti citati

`__validation_test`

