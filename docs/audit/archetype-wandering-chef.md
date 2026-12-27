<!-- audit-summary: {"name":"archetype-wandering-chef","kind":"archetype","total":8,"A":0,"B":4,"C":0,"D":2,"P":2,"V":8} -->
# Audit archetipo: archetype-wandering-chef

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 0 · B 4 · C 0 · D 2 · P 2. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Wandering Chef Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem+SpecialResource+CraftingAbility; Artigianato e CraftingAbility (craftingSlots, alchemicalCraftingFormulas); cibi alchemici e risorsa speciale senza UI dedicata; rif: alchemicalCraftingFormulas | M |
| Morning Side Dishes | 4 | P | P | V | regole: CraftingAbility; CraftingAbility letta da craftingSlots; nessuna UI dedicata; nessun rif. | L |
| Additional Servings | 6 | P | D | V | regole: ActiveEffectLike; ActiveEffectLike resources.versatileVials.max non letta: nessuna risorsa fiale per l'archetipo; nessun rif. | L |
| Food Preservation | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Feast Planner | 10 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Packed with Flavor | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cosmic Cocktail | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Regional Specialty | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Wandering Chef Dedication** (Talento, liv 2, P, M): Artigianato e CraftingAbility (craftingSlots, alchemicalCraftingFormulas); cibi alchemici e risorsa speciale senza UI dedicata

