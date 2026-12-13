<!-- audit-summary: {"name":"archetype-dragon-disciple","kind":"archetype","total":14,"A":3,"B":2,"C":1,"D":0,"P":8,"V":14} -->
# Audit archetipo: archetype-dragon-disciple

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 14 · A 3 · B 2 · C 1 · D 0 · P 8. **Verificate a mano: 14/14**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (14)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Dragon Disciple Dedication | 2 | P | P | V | regole: FlatModifier+ChoiceSet+ActiveEffectLike+Resistance; scelta draghi e resistenza (dragonDisciple.ts, DragonDiscipleModal), FlatModifier TS con predicato, competenza di lancio; applicazione automatica della resistenza non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: ClassModalHost, DragonDiscipleModal, dragonDisciple, featChoiceMigration, featPlanChoices +1 | H |
| Claws of the Dragon | 4 | P | P | V | regole: Strike+DamageDice+Resistance; artigli in dragonDisciple.ts/DragonDiscipleModal; non verificato il calcolo; rif: DragonDiscipleModal, dragonDisciple | M |
| Draconic Scent (Dragon Disciple) | 4 | P | A | V | regole: Sense; Sense scent impreciso (regola letta da recalculateSenses); rif: dragonDisciple | L |
| Dragon Arcana | 4 | P | P | V | senza regole; riferimento in dragonDisciple.ts; effetto sulla tradizione non verificato; rif: dragonDisciple | M |
| Scales of the Dragon | 4 | P | P | V | regole: DexterityModifierCap+AdjustModifier+Resistance+FlatModifier; AdjustModifier/Resistance: scaglie in dragonDisciple.ts; CA calcolata non verificata; rif: dragonDisciple | M |
| Breath of the Dragon (Dragon Disciple) | 8 | P | A | V | senza regole; Dragon Breath come incantesimo focus (devotionSpellSources); rif: devotionSpellSources, dragonDisciple | M |
| Cloud Walk | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Wings of the Dragon | 12 | P | P | V | senza regole; dragonDisciple.ts; velocita' di volo non verificata; rif: dragonDisciple | L |
| Shape of the Cloud Dragon | 14 | P | P | V | senza regole; dragonDisciple.ts; forma solo come azione/testo; rif: dragonDisciple | L |
| Shape of the Dragon | 14 | P | P | V | senza regole; DragonDiscipleModal/dragonDisciple.ts; forma non calcolata sulla scheda; rif: DragonDiscipleModal, dragonDisciple | L |
| Deflecting Cloud | 16 | R | C | V | regole: RollOption+FlatModifier; FlatModifier CA con predicato (reazione, opzionale); nessun rif. | L |
| Disciple's Breath | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mighty Dragon Shape | 18 | P | P | V | senza regole; dragonDisciple.ts; non verificato; rif: dragonDisciple | L |
| Mighty Wings | 18 | P | A | V | regole: BaseSpeed; BaseSpeed fly letta da recalcMovementSenses; nessun rif. | L |

## Top lacune

1. **Dragon Disciple Dedication** (Talento, liv 2, P, H): scelta draghi e resistenza (dragonDisciple.ts, DragonDiscipleModal), FlatModifier TS con predicato, competenza di lancio; applicazione automatica della resistenza non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Claws of the Dragon** (Talento, liv 4, P, M): artigli in dragonDisciple.ts/DragonDiscipleModal; non verificato il calcolo
3. **Dragon Arcana** (Talento, liv 4, P, M): riferimento in dragonDisciple.ts; effetto sulla tradizione non verificato
4. **Scales of the Dragon** (Talento, liv 4, P, M): AdjustModifier/Resistance: scaglie in dragonDisciple.ts; CA calcolata non verificata

