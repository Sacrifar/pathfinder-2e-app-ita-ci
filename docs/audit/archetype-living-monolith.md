<!-- audit-summary: {"name":"archetype-living-monolith","kind":"archetype","total":7,"A":3,"B":1,"C":0,"D":2,"P":1,"V":7} -->
# Audit archetipo: archetype-living-monolith

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 3 · B 1 · C 0 · D 2 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Living Monolith Dedication | 2 | P | P | V | regole: ActiveEffectLike; competenze curate (featSkillGrants) e contatore flag; pietra ka solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Ka Stone Ritual | 4 | 2a | D | V | regole: ActiveEffectLike+ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Stone Blood | 6 | P | D | V | regole: ActiveEffectLike+ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Fortified Flesh | 8 | P | A | V | regole: ActiveEffectLike+Resistance; Resistance con contatore flag (recalcDefenses.buildRuleFlags); nessun rif. | M |
| Attunement to Stone | 10 | P | A | V | regole: ActiveEffectLike; subfeatures.senses tremorsense impreciso 5 ft (recalcMovementSenses); nessun rif. | L |
| Judgement of the Monolith | 12 | P | B | V | regole: ActiveEffectLike; solo contatore flag e testo; nessun rif. | L |
| Stone Communion | 14 | P | A | V | regole: ActiveEffectLike; lingua Petran concessa (subfeatures.languages.granted); nessun rif. | L |

## Top lacune

1. **Living Monolith Dedication** (Talento, liv 2, P, M): competenze curate (featSkillGrants) e contatore flag; pietra ka solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

