<!-- audit-summary: {"name":"archetype-eldritch-researcher","kind":"archetype","total":11,"A":1,"B":7,"C":1,"D":0,"P":2,"V":10} -->
# Audit archetipo: archetype-eldritch-researcher

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 1 · B 7 · C 1 · D 0 · P 2. **Verificate a mano: 10/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Eldritch Researcher Dedication | 2 | P | P | V | regole: ChoiceSet+FlatModifier+ActiveEffectLike; abilita' via ChoiceSet+ActiveEffectLike e FlatModifier; 'eldritch-researcher' NON e' in DEDICATION_SPELLCASTING: nessuna voce di lancio; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Seeker of Truths | 4 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Strange Script | 4 | P | C | V | regole: FlatModifier; FlatModifier prove con predicato (opzionale); nessun rif. | L |
| Scholarly Defense | 6 | P | A | E | regole: Resistance; nessun rif. | - |
| Able Ritualist | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lorefinder | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Know It All (Eldritch Researcher) | 10 | P | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Advanced Seeker of Truths | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Words of Unraveling | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Entities From Afar | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Incredible Recollection | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Eldritch Researcher Dedication** (Talento, liv 2, P, M): abilita' via ChoiceSet+ActiveEffectLike e FlatModifier; 'eldritch-researcher' NON e' in DEDICATION_SPELLCASTING: nessuna voce di lancio; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

