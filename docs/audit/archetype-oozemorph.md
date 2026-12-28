<!-- audit-summary: {"name":"archetype-oozemorph","kind":"archetype","total":8,"A":1,"B":3,"C":0,"D":0,"P":4,"V":8} -->
# Audit archetipo: archetype-oozemorph

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 1 · B 3 · C 0 · D 0 · P 4. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Oozemorph Dedication | 2 | P | P | V | regole: FlatModifier+ActiveEffectLike; Occultismo (ActiveEffectLike); FlatModifier Riflessi/Diplomazia con predicato (opzionale); contatore flag; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Disturbing Defense | 4 | P | P | V | regole: ActiveEffectLike+Resistance+ItemAlteration; Resistance con contatore flag; ItemAlteration non letta; nessun rif. | L |
| Hideous Ululation | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Vacate Vision | 6 | R | B | V | regole: ActiveEffectLike; solo testo (reazione); nessun rif. | L |
| Ooze Empathy | 8 | P | B | V | regole: ActiveEffectLike; solo testo; nessun rif. | L |
| Rubbery Skin | 10 | P | P | V | regole: ActiveEffectLike+Resistance; Resistance con contatore flag: applicazione non verificata; nessun rif. | L |
| Uncanny Suction | 12 | P | A | V | regole: ActiveEffectLike+FlatModifier+BaseSpeed; BaseSpeed climb letto da recalcMovementSenses + FlatModifier CD Riflessi con predicato; nessun rif. | L |
| Peculiar Anatomy | 14 | P | P | V | regole: ActiveEffectLike+FlatModifier+ItemAlteration+Resistance; Resistance/FlatModifier con predicato; ItemAlteration non letta; nessun rif. | L |

## Top lacune

1. **Oozemorph Dedication** (Talento, liv 2, P, M): Occultismo (ActiveEffectLike); FlatModifier Riflessi/Diplomazia con predicato (opzionale); contatore flag; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

