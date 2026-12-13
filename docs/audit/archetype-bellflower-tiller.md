<!-- audit-summary: {"name":"archetype-bellflower-tiller","kind":"archetype","total":13,"A":1,"B":8,"C":2,"D":1,"P":1,"V":13} -->
# Audit archetipo: archetype-bellflower-tiller

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 13 · A 1 · B 8 · C 2 · D 1 · P 1. **Verificate a mano: 13/13**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (13)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Bellflower Tiller Dedication | 2 | P | A | V | regole: FlatModifier; FlatModifier land-speed +5 (stato) letto da recalculateSpeed; 'raccolto' solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | L |
| Crop Protection | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Harvest Moon | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unassuming Laborer | 4 | P | C | V | regole: RollOption+FlatModifier; FlatModifier Inganno/CD con predicato (opzionale per tiro); nessun rif. | L |
| Quick Harvest | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Silo Crop | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Garden Path | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Practiced Guidance | 8 | P | D | V | regole: AdjustDegreeOfSuccess; AdjustDegreeOfSuccess non letta; nessun rif. | L |
| Scarecrow | 8 | P | C | V | regole: FlatModifier; FlatModifier danno arma con predicato (opzionale); nessun rif. | L |
| Swift Sower | 10 | P | P | V | regole: FlatModifier; FlatModifier land-speed (+10 sostituisce +5: non verificato il non-cumulo); bonus ai membri del raccolto solo testo; nessun rif. | L |
| Tiller's Aid | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cut the Bonds | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Fumigate | 14 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

