<!-- audit-summary: {"name":"archetype-elementalist","kind":"archetype","total":11,"A":0,"B":2,"C":0,"D":8,"P":1,"V":11} -->
# Audit archetipo: archetype-elementalist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 0 · B 2 · C 0 · D 8 · P 1. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Elementalist Dedication | 2 | P | D | V | senza regole; nessuna regola ne riferimento: sintonia elementale giornaliera e resistenza assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Dousing Spell | 4 | 1a | D | V | regole: ItemAlteration+RollOption; ItemAlteration non letta; nessun rif. | L |
| Elemental Familiar | 4 | P | P | V | regole: ActiveEffectLike; ActiveEffectLike familiarAbilities (abilita' del famiglio) non verificato; nessun rif. | L |
| Burning Spell | 6 | 1a | D | V | regole: ItemAlteration+RollOption; ItemAlteration non letta; nessun rif. | L |
| Expanded Elemental Magic | 6 | P | D | V | regole: ChoiceSet; ChoiceSet senza filosofia elementale tracciata; nessun rif. | L |
| Metabolize Element | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Growth Spell | 10 | 1a | D | V | regole: ItemAlteration+RollOption; ItemAlteration non letta; nessun rif. | L |
| Reverberating Spell | 10 | 1a | D | V | regole: ItemAlteration+RollOption; ItemAlteration non letta; nessun rif. | L |
| Rockslide Spell | 10 | 1a | D | V | regole: ItemAlteration+RollOption; ItemAlteration non letta; nessun rif. | L |
| Redirect Elements | 12 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Wind-Tossed Spell | 14 | 1a | D | V | regole: ItemAlteration+RollOption; ItemAlteration non letta; nessun rif. | L |

## Top lacune

1. **Elementalist Dedication** (Talento, liv 2, D, M): nessuna regola ne riferimento: sintonia elementale giornaliera e resistenza assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

