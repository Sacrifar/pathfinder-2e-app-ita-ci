<!-- audit-summary: {"name":"archetype-familiar-sage","kind":"archetype","total":11,"A":0,"B":7,"C":0,"D":2,"P":2,"V":11} -->
# Audit archetipo: archetype-familiar-sage

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 0 · B 7 · C 0 · D 2 · P 2. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Familiar Sage Dedication | 4 | P | P | V | regole: GrantItem; GrantItem concede Enhanced Familiar; conteggio abilita' del famiglio dai talenti non verificato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Familiar's Resolve | 6 | 1a | D | V | regole: ItemAlteration+RollOption; ItemAlteration non letta; nessun rif. | L |
| Fulu Familiar | 6 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Tempest Cloud's Speed | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Familiar Ritualist | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Golden Dragon's Bounty | 8 | 1a | B | V | regole: RollOption; solo RollOption; nessun rif. | L |
| Lightning Rings' Intervention | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Seal of the Golden Dragon | 10 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lightning Rings' Overcharge | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Vexing Tempest | 12 | 1a | D | V | regole: ItemAlteration+RollOption; ItemAlteration non letta; nessun rif. | L |
| Phoenix's Flight | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Familiar Sage Dedication** (Talento, liv 4, P, M): GrantItem concede Enhanced Familiar; conteggio abilita' del famiglio dai talenti non verificato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

