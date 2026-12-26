<!-- audit-summary: {"name":"archetype-talisman-dabbler","kind":"archetype","total":4,"A":1,"B":1,"C":0,"D":1,"P":1,"V":4} -->
# Audit archetipo: archetype-talisman-dabbler

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 1 · B 1 · C 0 · D 1 · P 1. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Talisman Dabbler Dedication | 2 | P | P | V | regole: CraftingAbility; CraftingAbility letta da craftingSlots; nessuna UI di creazione dedicata verificata; nessun rif. | M |
| Quick Fix | 4 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Deeper Dabbler | 8 | P | A | V | regole: ActiveEffectLike; ActiveEffectLike talismanDabbler.maxSlot letto da craftingSlots; nessun rif. | L |
| Talismanic Sage | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Talisman Dabbler Dedication** (Talento, liv 2, P, M): CraftingAbility letta da craftingSlots; nessuna UI di creazione dedicata verificata

