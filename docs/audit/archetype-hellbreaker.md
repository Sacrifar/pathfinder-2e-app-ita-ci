<!-- audit-summary: {"name":"archetype-hellbreaker","kind":"archetype","total":11,"A":1,"B":9,"C":0,"D":0,"P":1,"V":10} -->
# Audit archetipo: archetype-hellbreaker

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 1 · B 9 · C 0 · D 0 · P 1. **Verificate a mano: 10/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Hellbreaker Dedication | 2 | P | P | V | regole: GrantItem+Note+ActiveEffectLike; ActiveEffectLike Lore (Devil Lore/Hellknight Lore) + GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Devil You Know | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Hellbreaker's Resolve | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| High Alert | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Opportune Trickster | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Hell's Bane | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rend Armor | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Battle Scars | 10 | P | A | E | regole: RollOption+Resistance; nessun rif. | - |
| Defy Hell | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Return to the Pit! | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Thorn in Hell's Side | 12 | P | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Hellbreaker Dedication** (Talento, liv 2, P, M): ActiveEffectLike Lore (Devil Lore/Hellknight Lore) + GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

