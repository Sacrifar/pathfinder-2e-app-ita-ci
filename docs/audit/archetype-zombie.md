<!-- audit-summary: {"name":"archetype-zombie","kind":"archetype","total":11,"A":0,"B":7,"C":1,"D":3,"P":0,"V":11} -->
# Audit archetipo: archetype-zombie

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 0 · B 7 · C 1 · D 3 · P 0. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Zombie Dedication | 2 | P | D | V | regole: ActorTraits+Strike+ItemAlteration+FlatModifier+GrantItem; ActorTraits, Strike, ItemAlteration, GrantItem non letti; FlatModifier velocita' -5 senza lettura verificata; nessun rif. | L |
| Ankle Biter | 4 | P | C | V | regole: FlatModifier; FlatModifier Atletica con predicato (opzionale); nessun rif. | L |
| Feast | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Ravenous Charge | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Brains! | 6 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Numb | 6 | P | D | V | regole: FlatModifier+AdjustModifier+AdjustDegreeOfSuccess+GrantItem; AdjustModifier/AdjustDegreeOfSuccess/GrantItem non letti; nessun rif. | L |
| Out of Hand | 8 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Shamble | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unkillable | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Festering Wounds | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Seize | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

