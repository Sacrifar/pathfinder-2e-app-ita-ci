<!-- audit-summary: {"name":"archetype-cavalier","kind":"archetype","total":22,"A":3,"B":17,"C":1,"D":0,"P":1,"V":22} -->
# Audit archetipo: archetype-cavalier

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 22 · A 3 · B 17 · C 1 · D 0 · P 1. **Verificate a mano: 22/22**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (22)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Cavalier Dedication | 2 | P | P | V | senza regole; nessuna regola ne riferimento diretto: la montatura giovane dipende dalla gestione generica compagni (pets.ts, opzioni 'mount'); scelte del pledge non gestite; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Born in the Saddle | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cavalier's Banner | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cavalier's Charge | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cushion Landing | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Impressive Mount | 4 | P | A | V | senza regole; montatura matura (companionStage); rif: companionStage | M |
| Mounting Leap | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Quick Mount | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Reckless Riding Lunge | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Ride-By Recovery | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Dashing Pickup | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Defend Mount | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mounted Shield | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Vaulting Gallop | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Incredible Mount | 8 | P | A | V | senza regole; montatura agile/selvaggia (companionStage); rif: companionStage | M |
| Trampling Charge | 10 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unseat | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Abrasive Drag | 12 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rearing Display | 12 | 1a | C | V | regole: RollOption+FlatModifier+AdjustModifier; FlatModifier Intimidire con predicato (opzionale) + AdjustModifier non letta; nessun rif. | L |
| Specialized Mount | 14 | P | A | V | senza regole; montatura specializzata (companionStage); rif: companionStage | M |
| Wave the Flag | 16 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Legendary Rider | 20 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Cavalier Dedication** (Talento, liv 2, P, H): nessuna regola ne riferimento diretto: la montatura giovane dipende dalla gestione generica compagni (pets.ts, opzioni 'mount'); scelte del pledge non gestite; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

