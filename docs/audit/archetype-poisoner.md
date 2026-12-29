<!-- audit-summary: {"name":"archetype-poisoner","kind":"archetype","total":6,"A":1,"B":2,"C":0,"D":2,"P":1,"V":6} -->
# Audit archetipo: archetype-poisoner

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 1 · B 2 · C 0 · D 2 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Poisoner Dedication | 2 | P | P | V | regole: CraftingAbility+GrantItem; CraftingAbility letta da craftingSlots e formule veleno (alchemicalCraftingFormulas); creazione giornaliera senza UI dedicata; rif: alchemicalCraftingFormulas | M |
| Poisoner's Twist | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Advanced Poisoncraft | 6 | P | A | V | regole: ActiveEffectLike; ActiveEffectLike advancedAlchemy.maxSlot letto da craftingSlots; nessun rif. | L |
| Poison Coat | 6 | R | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Acquired Tolerance | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Chemical Contagion | 18 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |

## Top lacune

1. **Poisoner Dedication** (Talento, liv 2, P, M): CraftingAbility letta da craftingSlots e formule veleno (alchemicalCraftingFormulas); creazione giornaliera senza UI dedicata

