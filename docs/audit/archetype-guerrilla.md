<!-- audit-summary: {"name":"archetype-guerrilla","kind":"archetype","total":12,"A":0,"B":8,"C":0,"D":2,"P":2,"V":12} -->
# Audit archetipo: archetype-guerrilla

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 12 · A 0 · B 8 · C 0 · D 2 · P 2. **Verificate a mano: 12/12**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (12)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Guerrilla Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike; Inganno/Furtivita' (ChoiceSet+ActiveEffectLike condizionate, featSkillEffects); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Guerrilla Weaponry | 4 | P | D | V | regole: GrantItem+ItemAlteration+DamageDice; ItemAlteration/GrantItem non letti; nessun rif. | L |
| Snare Expert | 4 | P | P | V | regole: GrantItem+AdjustModifier; GrantItem; AdjustModifier non letta; nessun rif. | L |
| Hit and Run | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Poisoned Sticks and Stones | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rally Support | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Venomous Weapons | 8 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Battlefront Sabotage | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Frightful Attrition | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lonely Army | 14 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Deathblow | 16 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Terrain Ghost | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Guerrilla Dedication** (Talento, liv 2, P, M): Inganno/Furtivita' (ChoiceSet+ActiveEffectLike condizionate, featSkillEffects); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

