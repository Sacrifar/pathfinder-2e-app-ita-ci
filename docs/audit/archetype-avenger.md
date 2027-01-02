<!-- audit-summary: {"name":"archetype-avenger","kind":"archetype","total":5,"A":0,"B":3,"C":0,"D":1,"P":1,"V":5} -->
# Audit archetipo: archetype-avenger

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 5 · A 0 · B 3 · C 0 · D 1 · P 1. **Verificate a mano: 5/5**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Avenger Dedication | 2 | P | P | V | regole: FlatModifier; FlatModifier +1 status ai TS vs incantesimi divini/danno spirito con predicato (opzionale); Religione per Coerce/Gather Information/Track solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Zealous Inevitability | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Silence the Profane | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Shadow of Death | 10 | P | D | V | regole: AdjustStrike; AdjustStrike non letta; nessun rif. | L |
| Slay | 12 | 2a | B | V | regole: RollOption+Note; solo RollOption; nessun rif. | L |

## Top lacune

1. **Avenger Dedication** (Talento, liv 2, P, M): FlatModifier +1 status ai TS vs incantesimi divini/danno spirito con predicato (opzionale); Religione per Coerce/Gather Information/Track solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

