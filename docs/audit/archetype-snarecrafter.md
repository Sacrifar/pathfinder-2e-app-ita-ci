<!-- audit-summary: {"name":"archetype-snarecrafter","kind":"archetype","total":11,"A":2,"B":9,"C":0,"D":0,"P":0,"V":11} -->
# Audit archetipo: archetype-snarecrafter

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 2 · B 9 · C 0 · D 0 · P 0. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Snarecrafter Dedication | 2 | P | A | V | regole: CraftingAbility+GrantItem+ActiveEffectLike+AdjustModifier; CraftingAbility e slot snarecrafter (craftingSlots, sheetTabs); CD trappole e Creare rapido solo testo; rif: craftingSlots | M |
| Brastlewark Snare Engineering | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Surprise Snare | 4 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Barricade Snare | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Remote Trigger | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Remote Detonation (Snarecrafter) | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Broad Snare | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Giant Snare | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lightning Snares | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Plentiful Snares | 12 | P | A | V | regole: ActiveEffectLike; ActiveEffectLike snarecrafter.maxSlots raddoppiato letto da craftingSlots; nessun rif. | L |
| Domino Effect | 14 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

