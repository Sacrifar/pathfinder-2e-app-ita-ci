<!-- audit-summary: {"name":"archetype-loremaster","kind":"archetype","total":5,"A":0,"B":4,"C":0,"D":0,"P":1,"V":5} -->
# Audit archetipo: archetype-loremaster

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 5 · A 0 · B 4 · C 0 · D 0 · P 1. **Verificate a mano: 5/5**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Loremaster Dedication | 2 | P | P | V | regole: FlatModifier+ActiveEffectLike; ActiveEffectLike skills.loremaster-lore (Lore) + FlatModifier lore bardico con predicato; lettura del Lore non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Magical Edification | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Orthographic Mastery | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Quick Study | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Greater Magical Edification | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Loremaster Dedication** (Talento, liv 2, P, M): ActiveEffectLike skills.loremaster-lore (Lore) + FlatModifier lore bardico con predicato; lettura del Lore non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

