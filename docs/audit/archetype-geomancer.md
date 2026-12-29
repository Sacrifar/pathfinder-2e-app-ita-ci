<!-- audit-summary: {"name":"archetype-geomancer","kind":"archetype","total":10,"A":0,"B":8,"C":0,"D":2,"P":0,"V":10} -->
# Audit archetipo: archetype-geomancer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 0 · B 8 · C 0 · D 2 · P 0. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Geomancer Dedication | 2 | P | D | V | regole: RollOption+ItemAlteration; ItemAlteration/RollOption non lette; nessun riferimento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Attunement Shift | 4 | L | B | V | regole: RollOption; solo RollOption; nessun rif. | L |
| Shared Attunement | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rough Terrain Stance | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Attuned Stride | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Draw From the Land | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Read the Land | 12 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Shifting Terrain | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Terrain Shield | 14 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Quickened Attunement | 16 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Geomancer Dedication** (Talento, liv 2, D, M): ItemAlteration/RollOption non lette; nessun riferimento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

