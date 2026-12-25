<!-- audit-summary: {"name":"archetype-werecreature","kind":"archetype","total":29,"A":7,"B":14,"C":3,"D":5,"P":0,"V":29} -->
# Audit archetipo: archetype-werecreature

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 29 · A 7 · B 14 · C 3 · D 5 · P 0. **Verificate a mano: 29/29**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (29)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Werecreature Dedication | 2 | P | A | V | regole: ChoiceSet+GrantItem+Weakness+ActorTraits+RollOption+ItemAlteration+BaseSpeed+Strike+CreatureSize; tipo, forme, tratti e velocita' (werecreatureArchetype, WerecreatureArchetypeModal); rif: ClassModalHost, WerecreatureArchetypeModal, featChoiceMigration, featPlanChoices, werecreatureArchetype | H |
| Animal Fleetness | 4 | P | D | V | regole: BaseSpeed; BaseSpeed con predicato (forma animale) non letta; nessun rif. | L |
| Beastkin Resilience | 4 | P | A | V | senza regole; werecreatureArchetype (hasBeastkinResilience); rif: WerecreatureArchetypeModal, werecreatureArchetype | M |
| Feral Senses | 4 | P | A | V | regole: Sense; werecreatureArchetype (hasFeralSenses); rif: WerecreatureArchetypeModal, werecreatureArchetype | M |
| Antler Rush | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Bear Hug (Werecreature) | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Death Roll | 6 | 1a | C | V | regole: RollOption+FlatModifier; FlatModifier attacco con predicato (opzionale); rif: pets | L |
| Echolocation | 6 | P | B | V | senza regole; solo testo: nessun codice; rif: character | L |
| Fearful Symmetry | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Feeding Frenzy | 6 | P | D | V | regole: DamageDice+RollOption+FlatModifier; DamageDice su attacco di mascelle non letto; nessun rif. | L |
| Pack Attack | 6 | P | C | V | regole: RollOption+DamageDice; DamageDice con predicato (opzionale); nessun rif. | L |
| Plague Rat | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rushing Boar | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cornered Animal | 8 | 2a | C | V | regole: RollOption+FlatModifier; FlatModifier attacco con predicato (opzionale); nessun rif. | L |
| Feral Mending | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Terrifying Transformation | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| You Don't Smell Right | 8 | P | D | V | regole: RollOption+Sense+FlatModifier; Sense con predicato e FlatModifier Percezione non letti; nessun rif. | L |
| Dire Growth | 10 | 2a | A | V | regole: RollOption+CreatureSize+GrantItem+FlatModifier; werecreatureArchetype (hasDireGrowth); rif: WerecreatureArchetypeModal, werecreatureArchetype | M |
| Feral Lunge | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Feral Scramble | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Feral Toss | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Touch of Lunacy | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pouncing Transformation | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Shared Tide | 12 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Undying Beast | 12 | P | A | V | senza regole; werecreatureArchetype (hasUndyingBeast); rif: WerecreatureArchetypeModal, werecreatureArchetype | M |
| Wings of the Moon | 12 | P | A | V | senza regole; werecreatureArchetype (hasWingsOfTheMoon); rif: WerecreatureArchetypeModal, werecreatureArchetype | M |
| Rapid Hybridization | 14 | L | A | V | regole: Note; werecreatureArchetype (hasRapidHybridization); rif: WerecreatureArchetypeModal, werecreatureArchetype | M |
| Scarred Hide | 14 | P | D | V | regole: Resistance; Resistance con predicato (forma ibrida) non letta; nessun rif. | L |
| Force of Nature | 16 | P | D | V | regole: FastHealing; FastHealing con predicato non letta; nessun rif. | L |

## Top lacune

1. **Werecreature Dedication** (Talento, liv 2, A, H): tipo, forme, tratti e velocita' (werecreatureArchetype, WerecreatureArchetypeModal)

