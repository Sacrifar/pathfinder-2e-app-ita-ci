<!-- audit-summary: {"name":"archetype-blackjacket","kind":"archetype","total":8,"A":0,"B":5,"C":2,"D":0,"P":1,"V":8} -->
# Audit archetipo: archetype-blackjacket

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 0 · B 5 · C 2 · D 0 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Blackjacket Dedication | 2 | P | P | V | regole: GrantItem+FlatModifier; competenze curate in featSkillGrants + GrantItem; FlatModifier Intimidire con predicato (opzionale); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Belay That! | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mercenary Motivation | 4 | P | C | V | regole: FlatModifier; FlatModifier Percezione/prove con predicato (opzionale per tiro); nessun rif. | L |
| Battlefield Agility | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lead by Example | 8 | 1a | C | V | regole: RollOption+FlatModifier; FlatModifier tiro per colpire con predicato (opzionale); nessun rif. | L |
| Nothing Personal | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Close Contract | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Opportune Opening | 10 | R | B | V | regole: RollOption+EphemeralEffect; solo RollOption/EphemeralEffect (non lette); nessun rif. | L |

## Top lacune

1. **Blackjacket Dedication** (Talento, liv 2, P, M): competenze curate in featSkillGrants + GrantItem; FlatModifier Intimidire con predicato (opzionale); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

