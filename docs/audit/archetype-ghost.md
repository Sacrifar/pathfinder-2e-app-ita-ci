<!-- audit-summary: {"name":"archetype-ghost","kind":"archetype","total":13,"A":1,"B":8,"C":0,"D":0,"P":4,"V":13} -->
# Audit archetipo: archetype-ghost

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 13 · A 1 · B 8 · C 0 · D 0 · P 4. **Verificate a mano: 13/13**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (13)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Ghost Dedication | 2 | P | P | V | regole: BaseSpeed+ActorTraits+ItemAlteration+DamageDice+GrantItem+AdjustStrike; ghostArchetype.ts + GhostModal (forma fantasma); BaseSpeed fly/ActorTraits/AdjustStrike: applicazione completa non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: ClassModalHost, GhostModal, featurePlanChoices, ghostArchetype | H |
| Frightful Moan | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Ghostly Resistance | 4 | P | A | V | regole: FlatModifier+Resistance; FlatModifier hp negativo e Resistance (recalcDefenses, commento esplicito su Ghostly Resistance); nessun rif. | M |
| Headless Haunt | 4 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Fling Head | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Ghostly Grasp | 6 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Ghost Flight | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Haunting Memories | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Klingegeist | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pass Through | 10 | 3a | P | V | senza regole; riferimento in ghostArchetype.ts; effetto non verificato; rif: ghostArchetype | L |
| Ghostly Condemnation | 12 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rejuvenation | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unlimited Ghost Flight | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Ghost Dedication** (Talento, liv 2, P, H): ghostArchetype.ts + GhostModal (forma fantasma); BaseSpeed fly/ActorTraits/AdjustStrike: applicazione completa non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

