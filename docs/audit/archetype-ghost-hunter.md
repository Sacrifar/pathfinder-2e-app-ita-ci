<!-- audit-summary: {"name":"archetype-ghost-hunter","kind":"archetype","total":6,"A":1,"B":2,"C":2,"D":1,"P":0,"V":6} -->
# Audit archetipo: archetype-ghost-hunter

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 1 · B 2 · C 2 · D 1 · P 0. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Ghost Hunter Dedication | 2 | P | A | V | senza regole; Spirit Lore o Haunt Lore (featSkillGrants); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Grave's Voice | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Investigate Haunting | 4 | P | C | V | regole: FlatModifier; FlatModifier prove con predicato (opzionale); nessun rif. | L |
| Spirit Spells | 4 | P | D | V | regole: ChoiceSet; ChoiceSet senza incantesimi concessi/registrati; nessun rif. | M |
| Ghost Strike | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Peer Beyond | 8 | P | C | V | regole: FlatModifier+Note; FlatModifier TS con predicato (opzionale); nessun rif. | L |

## Top lacune

1. **Spirit Spells** (Talento, liv 4, D, M): ChoiceSet senza incantesimi concessi/registrati

