<!-- audit-summary: {"name":"archetype-game-hunter","kind":"archetype","total":4,"A":0,"B":2,"C":0,"D":1,"P":1,"V":4} -->
# Audit archetipo: archetype-game-hunter

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 0 · B 2 · C 0 · D 1 · P 1. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Game Hunter Dedication | 2 | P | P | V | regole: GrantItem+RollOption+Note+ActiveEffectLike+FlatModifier; Sopravvivenza (ActiveEffectLike condizionata), RollOption/FlatModifier Furtivita' con predicato; azione Hunt Prey (GrantItem) non risolta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Big Game Trapper | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Keep Pace | 6 | R | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Quick Positioning | 8 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Game Hunter Dedication** (Talento, liv 2, P, M): Sopravvivenza (ActiveEffectLike condizionata), RollOption/FlatModifier Furtivita' con predicato; azione Hunt Prey (GrantItem) non risolta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

