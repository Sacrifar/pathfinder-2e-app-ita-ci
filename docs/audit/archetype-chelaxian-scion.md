<!-- audit-summary: {"name":"archetype-chelaxian-scion","kind":"archetype","total":4,"A":0,"B":2,"C":0,"D":1,"P":1,"V":4} -->
# Audit archetipo: archetype-chelaxian-scion

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 4 · A 0 · B 2 · C 0 · D 1 · P 1. **Verificate a mano: 4/4**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (4)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Chelaxian Scion Dedication | 2 | P | P | V | regole: RollOption+GrantItem+FlatModifier+ChoiceSet; FlatModifier Inganno/Intimidire/TS Volonta' con predicato (opzionale), GrantItem, ChoiceSet; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | L |
| Aristocratic Arms | 4 | P | D | V | regole: MartialProficiency+CriticalSpecialization+GrantItem; MartialProficiency/CriticalSpecialization non lette; nessun rif. | L |
| Patronize the Arts | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Stoic as Hell | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

