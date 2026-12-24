<!-- audit-summary: {"name":"archetype-ostilli-host","kind":"archetype","total":12,"A":0,"B":6,"C":0,"D":6,"P":0,"V":8} -->
# Audit archetipo: archetype-ostilli-host

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 12 · A 0 · B 6 · C 0 · D 6 · P 0. **Verificate a mano: 8/12**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (12)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Ostilli Host Dedication | 2 | P | D | V | regole: GrantItem; GrantItem non letti; compagno ostilli assente; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Soothing Pulse | 4 | P | D | E | regole: GrantItem; chiavi non lette: GrantItem; nessun rif. | M |
| Tactile Magic Feedback | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Versatile Mutation | 4 | P | D | V | regole: RollOption+ChoiceSet+DamageAlteration; ChoiceSet/DamageAlteration non lette; rif: featPlanChoices | L |
| Cloaking Pulse | 6 | P | D | E | regole: GrantItem; chiavi non lette: GrantItem; nessun rif. | M |
| Deflecting Pulse | 6 | P | D | E | regole: GrantItem; chiavi non lette: GrantItem; nessun rif. | M |
| Propulsive Mutation | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Chaining Mutation | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Deadly Mutation | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Spell Swallow | 10 | P | D | E | regole: GrantItem; chiavi non lette: GrantItem; nessun rif. | M |
| Spraying Mutation | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cellular Reconstruction | 12 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Ostilli Host Dedication** (Talento, liv 2, D, M): GrantItem non letti; compagno ostilli assente; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Soothing Pulse** (Talento, liv 4, D, M): chiavi non lette: GrantItem
3. **Cloaking Pulse** (Talento, liv 6, D, M): chiavi non lette: GrantItem
4. **Deflecting Pulse** (Talento, liv 6, D, M): chiavi non lette: GrantItem
5. **Spell Swallow** (Talento, liv 10, D, M): chiavi non lette: GrantItem

