<!-- audit-summary: {"name":"archetype-oatia-skysage","kind":"archetype","total":12,"A":1,"B":7,"C":0,"D":3,"P":1,"V":12} -->
# Audit archetipo: archetype-oatia-skysage

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 12 · A 1 · B 7 · C 0 · D 3 · P 1. **Verificate a mano: 12/12**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (12)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Oatia Skysage Dedication | 2 | P | P | V | senza regole; competenza curata (featSkillGrants: Astronomy Lore) e competenza di lancio; nessuna voce di lancio; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Basic Skysage Divination | 4 | P | D | V | senza regole; nessun riferimento: incantesimi di divinazione non gestiti; nessun rif. | M |
| Stargazer's Eyes | 4 | P | A | V | senza regole; subfeatures.senses visione crepuscolare/scurovisione (recalcMovementSenses); nessun rif. | L |
| Night's Glow | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Minor Omen | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Scholar's Hunch | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Skysage Divination | 10 | P | D | V | senza regole; competenza senza voce di lancio; nessun rif. | M |
| Starlit Spells | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Night's Shine | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Night's Warning | 14 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Starlight Armor | 14 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Skysage Divination | 16 | P | D | V | senza regole; competenza senza voce di lancio; nessun rif. | M |

## Top lacune

1. **Oatia Skysage Dedication** (Talento, liv 2, P, M): competenza curata (featSkillGrants: Astronomy Lore) e competenza di lancio; nessuna voce di lancio; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Skysage Divination** (Talento, liv 4, D, M): nessun riferimento: incantesimi di divinazione non gestiti
3. **Expert Skysage Divination** (Talento, liv 10, D, M): competenza senza voce di lancio
4. **Master Skysage Divination** (Talento, liv 16, D, M): competenza senza voce di lancio

