<!-- audit-summary: {"name":"archetype-eagle-knight","kind":"archetype","total":11,"A":1,"B":7,"C":1,"D":1,"P":1,"V":10} -->
# Audit archetipo: archetype-eagle-knight

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 1 · B 7 · C 1 · D 1 · P 1. **Verificate a mano: 10/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Eagle Knight Dedication | 2 | P | P | V | regole: EphemeralEffect+GrantItem; competenze curate (featSkillGrants) e GrantItem; EphemeralEffect non letta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Commitment to Equality | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Interpose | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Commitment to Justice | 6 | 1a | C | V | regole: RollOption+FlatModifier; FlatModifier danno con predicato (opzionale); nessun rif. | L |
| Commitment to Liberty | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Bolster Ally | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Stir Allies | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Aura of Confidence | 12 | P | A | E | regole: Resistance+Aura; nessun rif. | - |
| Talmandor's Shout | 12 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Even the Odds (Eagle Knight) | 14 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Immediate Rebuke | 14 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |

## Top lacune

1. **Eagle Knight Dedication** (Talento, liv 2, P, M): competenze curate (featSkillGrants) e GrantItem; EphemeralEffect non letta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

