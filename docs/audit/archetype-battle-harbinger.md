<!-- audit-summary: {"name":"archetype-battle-harbinger","kind":"archetype","total":12,"A":1,"B":9,"C":0,"D":1,"P":1,"V":12} -->
# Audit archetipo: archetype-battle-harbinger

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 12 · A 1 · B 9 · C 0 · D 1 · P 1. **Verificate a mano: 12/12**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (12)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Battle Harbinger Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike+GrantItem; abilita' addestrata via ChoiceSet+ActiveEffectLike (featSkillEffects) e GrantItem; aura/benefici di credo solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Aura Enhancement | 4 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Tandem Onslaught | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Exigent Aura | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Harbinger's Protection | 6 | P | A | V | regole: ActiveEffectLike; armatura pesante addestrata (ActiveEffectLike + subfeatures, featProficiencies); nessun rif. | M |
| Creed Magic | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Harbinger's Armament | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Empowered Onslaught | 12 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tandem Auras | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Aura Expertise | 16 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Greater Armament | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Live the Creed | 20 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Battle Harbinger Dedication** (Talento, liv 2, P, M): abilita' addestrata via ChoiceSet+ActiveEffectLike (featSkillEffects) e GrantItem; aura/benefici di credo solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

