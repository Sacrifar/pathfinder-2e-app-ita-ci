<!-- audit-summary: {"name":"archetype-lion-blade","kind":"archetype","total":11,"A":1,"B":8,"C":1,"D":0,"P":1,"V":11} -->
# Audit archetipo: archetype-lion-blade

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 1 · B 8 · C 1 · D 0 · P 1. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Lion Blade Dedication | 2 | P | P | V | regole: GrantItem+ChoiceSet+ActiveEffectLike; abilita' via ChoiceSet+ActiveEffectLike + GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Inspiring Recitation | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lost in the Crowd | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Crowd Mastery | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expeditious Advance | 6 | P | C | V | regole: FlatModifier; FlatModifier velocita' con predicato (toggle/opzionale); nessun rif. | L |
| Interposing Crowd | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lion's Magic | 8 | P | A | V | senza regole; incantesimi innati registrati in innateSpellSourcesArchetype; rif: innateSpellSourcesArchetype | L |
| Spy's Countermeasures | 10 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Flickering Twirl | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Slowing Strike | 12 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Stunning Surprise | 14 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Lion Blade Dedication** (Talento, liv 2, P, M): abilita' via ChoiceSet+ActiveEffectLike + GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

