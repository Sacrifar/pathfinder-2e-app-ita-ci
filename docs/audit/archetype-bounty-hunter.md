<!-- audit-summary: {"name":"archetype-bounty-hunter","kind":"archetype","total":4,"A":0,"B":2,"C":1,"D":0,"P":1,"V":4} -->
# Audit archetipo: archetype-bounty-hunter

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 0 · B 2 · C 1 · D 0 · P 1. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Bounty Hunter Dedication | 2 | P | P | V | regole: GrantItem+RollOption+FlatModifier+ActiveEffectLike; Sopravvivenza (ActiveEffectLike condizionata) e FlatModifier Diplomazia con predicato (opzionale); azione Hunt Prey (GrantItem di azione) non concessa; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Posse | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tools of the Trade | 4 | P | C | V | regole: MartialProficiency+DamageDice; MartialProficiency non letta; DamageDice con predicato (opzionale); nessun rif. | L |
| Opportunistic Grapple | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Bounty Hunter Dedication** (Talento, liv 2, P, M): Sopravvivenza (ActiveEffectLike condizionata) e FlatModifier Diplomazia con predicato (opzionale); azione Hunt Prey (GrantItem di azione) non concessa; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

