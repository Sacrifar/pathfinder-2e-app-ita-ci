<!-- audit-summary: {"name":"archetype-firework-technician","kind":"archetype","total":6,"A":0,"B":4,"C":0,"D":1,"P":1,"V":6} -->
# Audit archetipo: archetype-firework-technician

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 4 · C 0 · D 1 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Firework Technician Dedication | 2 | P | P | V | regole: GrantItem+SpecialResource+CraftingAbility+ItemAlteration; competenza curata (featSkillGrants); SpecialResource/CraftingAbility/GrantItem azioni non letti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Coughing Dragon Display | 4 | P | B | V | regole: GrantItem; GrantItem azione: solo testo; nessun rif. | L |
| Expert Fireworks Crafter | 6 | P | D | V | regole: ActiveEffectLike; ActiveEffectLike resources.versatileVials non letta; nessun rif. | L |
| Jumping Jenny Display | 8 | P | B | V | regole: GrantItem; GrantItem azione: solo testo; nessun rif. | L |
| Goblin Jubilee Display | 10 | P | B | V | regole: GrantItem; GrantItem azione: solo testo; nessun rif. | L |
| Banshee Cry Display | 12 | P | B | V | regole: GrantItem; GrantItem azione: solo testo; nessun rif. | L |

## Top lacune

1. **Firework Technician Dedication** (Talento, liv 2, P, M): competenza curata (featSkillGrants); SpecialResource/CraftingAbility/GrantItem azioni non letti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

