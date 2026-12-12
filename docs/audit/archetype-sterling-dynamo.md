<!-- audit-summary: {"name":"archetype-sterling-dynamo","kind":"archetype","total":7,"A":0,"B":2,"C":1,"D":3,"P":1,"V":7} -->
# Audit archetipo: archetype-sterling-dynamo

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 0 · B 2 · C 1 · D 3 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Sterling Dynamo Dedication | 2 | P | D | V | regole: ChoiceSet+RollOption+Strike+AdjustStrike; Strike/AdjustStrike/ChoiceSet della protesi non letti; nessun rif. | L |
| Modular Dynamo | 4 | P | P | V | senza regole; limite dei talenti gestito (717-take-feat-limits); resto testo; nessun rif. | L |
| Piston Punch | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Stasian Smash | 8 | 2a | C | V | regole: RollOption+DamageDice+Note; DamageDice con predicato (opzionale); nessun rif. | L |
| Beast Dynamo Howl | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Construct Dynamo | 12 | P | D | V | regole: FlatModifier+ItemAlteration; ItemAlteration non letta; FlatModifier TS con predicato; nessun rif. | L |
| Soaring Dynamo | 18 | P | D | V | regole: RollOption+BaseSpeed; BaseSpeed fly con predicato non letta; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

