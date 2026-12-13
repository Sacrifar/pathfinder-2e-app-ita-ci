<!-- audit-summary: {"name":"archetype-crossbow-infiltrator","kind":"archetype","total":9,"A":0,"B":6,"C":0,"D":3,"P":0,"V":8} -->
# Audit archetipo: archetype-crossbow-infiltrator

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 9 · A 0 · B 6 · C 0 · D 3 · P 0. **Verificate a mano: 8/9**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (9)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Crossbow Infiltrator Dedication | 2 | P | D | V | regole: GrantItem+MartialProficiency+CriticalSpecialization; MartialProficiency/CriticalSpecialization non lette; GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Crescent Cross Training | 4 | P | D | V | regole: MartialProficiency; MartialProficiency non letta; nessun rif. | L |
| Repeating Hand Crossbow Training | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Infiltrator's Reload | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Reloading Trick | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lethargy Poisoner | 8 | P | D | E | regole: CraftingAbility+AdjustModifier; chiavi non lette: CraftingAbility, AdjustModifier; nessun rif. | M |
| Infiltration Assassination | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unseen Shot | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Infiltrator's Blitz | 16 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Crossbow Infiltrator Dedication** (Talento, liv 2, D, M): MartialProficiency/CriticalSpecialization non lette; GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Lethargy Poisoner** (Talento, liv 8, D, M): chiavi non lette: CraftingAbility, AdjustModifier

