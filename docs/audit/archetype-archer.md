<!-- audit-summary: {"name":"archetype-archer","kind":"archetype","total":6,"A":0,"B":3,"C":3,"D":0,"P":0,"V":6} -->
# Audit archetipo: archetype-archer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 3 · C 3 · D 0 · P 0. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Archer Dedication | 2 | P | C | V | regole: MartialProficiency+CriticalSpecialization; MartialProficiency (arco/balestra come semplici) e CriticalSpecialization non lette; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Quick Shot | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Crossbow Terror | 6 | 1a | C | V | regole: FlatModifier+RollOption; FlatModifier Intimidire con predicato; resto testo; nessun rif. | L |
| Staggering Fire | 6 | 1a | B | V | regole: RollOption+Note; solo RollOption; testo; nessun rif. | L |
| Archer's Aim | 8 | 2a | C | V | regole: RollOption+FlatModifier+Note; FlatModifier +2 al tiro (circostanza) con predicato: opzionale per tiro; nessun rif. | L |
| Unobstructed Shot | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

