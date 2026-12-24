<!-- audit-summary: {"name":"archetype-captain","kind":"archetype","total":11,"A":0,"B":8,"C":1,"D":1,"P":1,"V":11} -->
# Audit archetipo: archetype-captain

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 0 · B 8 · C 1 · D 1 · P 1. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Captain Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike+GrantItem; Diplomazia/Intimidire a scelta (ChoiceSet+ActiveEffectLike); seguace/GrantItem non verificati; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Additional Follower | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Experienced Follower | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Leader of All | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cadre | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tactical Guidance | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Veteran Follower | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Coordinated Tactics | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Exceptional Follower | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Legendary Leader | 15 | P | C | V | regole: FlatModifier; FlatModifier con predicato (opzionale); nessun rif. | L |
| Peerless Captain | 20 | P | D | V | regole: GrantItem+ItemAlteration; ItemAlteration/GrantItem non letti; nessun rif. | L |

## Top lacune

1. **Captain Dedication** (Talento, liv 2, P, M): Diplomazia/Intimidire a scelta (ChoiceSet+ActiveEffectLike); seguace/GrantItem non verificati; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

