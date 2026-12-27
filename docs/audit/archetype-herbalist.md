<!-- audit-summary: {"name":"archetype-herbalist","kind":"archetype","total":6,"A":2,"B":3,"C":1,"D":0,"P":0,"V":6} -->
# Audit archetipo: archetype-herbalist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 2 · B 3 · C 1 · D 0 · P 0. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Fresh Ingredients | 2 | P | C | V | regole: FlatModifier; FlatModifier Natura con predicato (opzionale); nessun rif. | L |
| Herbalist Dedication | 2 | P | A | V | regole: ActiveEffectLike+CraftingAbility+GrantItem; Natura (ActiveEffectLike) + formule/slot di creazione erboristici (alchemicalCraftingFormulas, craftingSlots, sheetTabs); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: alchemicalCraftingFormulas, archetypeDedication, craftingSlots | H |
| Gravelands Herbalist | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Poultice Preparation | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Advanced Herbalism | 6 | P | A | V | regole: ActiveEffectLike; ActiveEffectLike crafting.entries.advancedAlchemy.maxSlots letta da craftingSlots; nessun rif. | M |
| Endemic Herbs | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Herbalist Dedication** (Talento, liv 2, A, H): Natura (ActiveEffectLike) + formule/slot di creazione erboristici (alchemicalCraftingFormulas, craftingSlots, sheetTabs); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

