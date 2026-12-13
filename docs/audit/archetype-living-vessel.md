<!-- audit-summary: {"name":"archetype-living-vessel","kind":"archetype","total":7,"A":0,"B":4,"C":2,"D":1,"P":0,"V":7} -->
# Audit archetipo: archetype-living-vessel

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 0 · B 4 · C 2 · D 1 · P 0. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Living Vessel Dedication | 2 | P | D | V | regole: GrantItem; GrantItem non letto; nessun riferimento; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | L |
| Entity's Strike | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tap Vitality | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Exude Demonic Corruption | 8 | 1a | C | V | regole: RollOption+DamageDice; DamageDice con RollOption (toggle) non verificato; nessun rif. | L |
| Fey's Trickery | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Warped Constriction | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Vessel's Form | 16 | 2a | C | V | regole: RollOption+CreatureSize+FlatModifier+BaseSpeed+TempHP; CreatureSize/FlatModifier/BaseSpeed/TempHP con RollOption (forma): toggle situazionale non verificato; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

