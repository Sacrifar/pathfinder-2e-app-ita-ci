<!-- audit-summary: {"name":"archetype-bloodrager","kind":"archetype","total":8,"A":0,"B":4,"C":0,"D":3,"P":1,"V":8} -->
# Audit archetipo: archetype-bloodrager

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 0 · B 4 · C 0 · D 3 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Bloodrager Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike+GrantItem+ItemAlteration; abilita' di sangue via ChoiceSet+ActiveEffectLike; 'bloodrager' NON e' in DEDICATION_SPELLCASTING: nessun repertorio/voce di lancio per l'archetipo; ItemAlteration non letta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Blood Calls Blood | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rising Blood Magic | 4 | P | D | V | regole: AdjustModifier; nessuna voce di lancio per Bloodrager (dedicationSpellcasting non lo copre); AdjustModifier non letta; nessun rif. | M |
| Siphon Magic | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Spelldrinker | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Hematocritical | 10 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Surging Blood Magic | 12 | P | D | V | regole: AdjustModifier; idem: competenza esperta solo in subfeatures, nessuna voce di lancio; nessun rif. | M |
| Exultant Blood Magic | 18 | P | D | V | regole: AdjustModifier; idem: competenza maestra senza voce di lancio; nessun rif. | M |

## Top lacune

1. **Bloodrager Dedication** (Talento, liv 2, P, H): abilita' di sangue via ChoiceSet+ActiveEffectLike; 'bloodrager' NON e' in DEDICATION_SPELLCASTING: nessun repertorio/voce di lancio per l'archetipo; ItemAlteration non letta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Rising Blood Magic** (Talento, liv 4, D, M): nessuna voce di lancio per Bloodrager (dedicationSpellcasting non lo copre); AdjustModifier non letta
3. **Surging Blood Magic** (Talento, liv 12, D, M): idem: competenza esperta solo in subfeatures, nessuna voce di lancio
4. **Exultant Blood Magic** (Talento, liv 18, D, M): idem: competenza maestra senza voce di lancio

