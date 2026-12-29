<!-- audit-summary: {"name":"archetype-magic-warrior","kind":"archetype","total":4,"A":2,"B":1,"C":0,"D":0,"P":1,"V":4} -->
# Audit archetipo: archetype-magic-warrior

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 2 · B 1 · C 0 · D 0 · P 1. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Magic Warrior Dedication | 2 | P | P | V | regole: FlatModifier+ChoiceSet+ActiveEffectLike; abilita' via ChoiceSet+ActiveEffectLike e FlatModifier TS con predicato; maschera/forma solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Magic Warrior Aspect | 4 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Magic Warrior Transformation | 4 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Nameless Anonymity | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Magic Warrior Dedication** (Talento, liv 2, P, M): abilita' via ChoiceSet+ActiveEffectLike e FlatModifier TS con predicato; maschera/forma solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

