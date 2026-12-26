<!-- audit-summary: {"name":"archetype-ghoul","kind":"archetype","total":18,"A":2,"B":13,"C":2,"D":1,"P":0,"V":17} -->
# Audit archetipo: archetype-ghoul

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 18 · A 2 · B 13 · C 2 · D 1 · P 0. **Verificate a mano: 17/18**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (18)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Ghoul Dedication | 2 | P | D | V | regole: ActorTraits+Strike+RollOption+GrantItem; Strike/ActorTraits/GrantItem non letti; nessun riferimento nel codice; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Replenishing Consumption | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Swift Leap | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Feverish Enzymes | 6 | 2a | C | V | regole: DamageDice+RollOption; DamageDice con predicato (opzionale); nessun rif. | L |
| Grave Strength | 6 | P | C | V | regole: FlatModifier+GrantItem; FlatModifier velocita' con predicato non verificato; nessun rif. | L |
| Paralyzing Slash | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sickening Bite | 8 | P | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Flailtongue | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Glutton for Flesh | 10 | P | A | E | regole: RollOption; nessun rif. | - |
| Grave Sight | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Competitive Eater | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Corpse Stench | 12 | P | B | V | regole: Aura; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Secret Eater | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tunneling Claws | 12 | P | A | V | regole: BaseSpeed; BaseSpeed burrow + subfeatures.senses tremorsense 60 ft (recalcMovementSenses); nessun rif. | L |
| Bodysnatcher | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Graveshift | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Breath of Hungry Death | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Wrath of the First Ghoul | 20 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Ghoul Dedication** (Talento, liv 2, D, M): Strike/ActorTraits/GrantItem non letti; nessun riferimento nel codice; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

