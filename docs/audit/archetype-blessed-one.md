<!-- audit-summary: {"name":"archetype-blessed-one","kind":"archetype","total":4,"A":2,"B":2,"C":0,"D":0,"P":0,"V":4} -->
# Audit archetipo: archetype-blessed-one

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 2 · B 2 · C 0 · D 0 · P 0. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Blessed One Dedication | 2 | P | A | V | senza regole; Lay on Hands come incantesimo devozionale + punto focus (devotionSpellSources, recalcSpells); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: devotionSpellSources | H |
| Blessed Sacrifice | 4 | P | A | V | senza regole; Protector's Sacrifice devozionale (archetypeSpellFeats); rif: archetypeSpellFeats | M |
| Blessed Spell | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Blessed Denial | 12 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Blessed One Dedication** (Talento, liv 2, A, H): Lay on Hands come incantesimo devozionale + punto focus (devotionSpellSources, recalcSpells); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

