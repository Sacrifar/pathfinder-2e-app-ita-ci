<!-- audit-summary: {"name":"archetype-fan-dancer","kind":"archetype","total":14,"A":1,"B":8,"C":4,"D":0,"P":1,"V":14} -->
# Audit archetipo: archetype-fan-dancer

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 14 · A 1 · B 8 · C 4 · D 0 · P 1. **Verificate a mano: 14/14**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (14)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Fan Dancer Dedication | 2 | P | A | V | regole: ActiveEffectLike; Esibizione esperta (ActiveEffectLike a formula, featSkillEffects); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Petal Step | 4 | P | C | V | regole: FlatModifier; FlatModifier Furtivita' con predicato (opzionale); nessun rif. | L |
| Solo Dancer | 4 | P | P | V | regole: EphemeralEffect; iniziativa con Esibizione (initiativeSkill); EphemeralEffect non letta; rif: initiativeSkill | L |
| Twirl Through | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Fluttering Misdirection | 6 | P | C | V | regole: FlatModifier; FlatModifier con predicato (opzionale); nessun rif. | L |
| Sweeping Fan Block | 6 | R | C | V | regole: RollOption+FlatModifier; FlatModifier CA con predicato (reazione, opzionale); nessun rif. | L |
| Pushing Wind | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Twirling Strike | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Close Formation | 10 | P | C | V | regole: RollOption+Sense; Sense tremorsense con predicato (toggle) non verificato; nessun rif. | L |
| Dizzying Spin Dance | 10 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Fluttering Distraction | 10 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sweeping Fan Redirection | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Dragon's Journey | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Peony's Flourish | 14 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

