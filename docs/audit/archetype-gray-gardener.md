<!-- audit-summary: {"name":"archetype-gray-gardener","kind":"archetype","total":11,"A":0,"B":8,"C":2,"D":1,"P":0,"V":11} -->
# Audit archetipo: archetype-gray-gardener

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 11 · A 0 · B 8 · C 2 · D 1 · P 0. **Verificate a mano: 11/11**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (11)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Executioner Weapon Training | 4 | P | D | V | regole: ActiveEffectLike; ActiveEffectLike proficiencies.attacks.weapon-base-* scritto in weaponProficiencies da featProficiencies ma nessun lettore (solo modulo legacy); nessun rif. | M |
| Harsh Judgement | 4 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Voice of Authority | 4 | P | B | V | regole: EphemeralEffect; EphemeralEffect non letta; nessun rif. | L |
| Discerning Gaze | 6 | P | C | V | regole: FlatModifier+RollTwice; FlatModifier Percezione con predicato; RollTwice non letta; nessun rif. | L |
| Frightful Condemnation | 6 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Accurate Swing | 8 | P | C | V | regole: FlatModifier; FlatModifier danno con predicato (opzionale); nessun rif. | L |
| Gardener's Resolve | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Reminder of the Greater Fear | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Strident Command | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Execution | 14 | 2a | B | V | regole: RollOption+Note; solo RollOption; nessun rif. | L |
| Terrifying Countenance | 18 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Executioner Weapon Training** (Talento, liv 4, D, M): ActiveEffectLike proficiencies.attacks.weapon-base-* scritto in weaponProficiencies da featProficiencies ma nessun lettore (solo modulo legacy)

