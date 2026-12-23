<!-- audit-summary: {"name":"archetype-aldori-duelist","kind":"archetype","total":14,"A":1,"B":9,"C":1,"D":1,"P":2,"V":14} -->
# Audit archetipo: archetype-aldori-duelist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 14 · A 1 · B 9 · C 1 · D 1 · P 2. **Verificate a mano: 14/14**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (14)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Aldori Duelist Dedication | 2 | P | P | V | regole: ChoiceSet+ActiveEffectLike+GrantItem+MartialProficiency; Acrobatica/Atletica (ChoiceSet+ActiveEffectLike, featSkillEffects) e GrantItem; MartialProficiency (spada da duello Aldori) non letta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Dueling Acumen | 2 | P | P | V | senza regole; riferimento a initiativeSkill: tiro iniziativa con Dueling Lore; resto testo; rif: initiativeSkill | L |
| Aldori Parry | 4 | 1a | D | V | regole: AdjustModifier+ItemAlteration; AdjustModifier/ItemAlteration (tratto parry) non letti; nessun rif. | M |
| Duelist's Edge | 4 | L | A | V | regole: RollOption+FlatModifier+Note; FlatModifier iniziativa +2 con predicato (opzionale); trigger/estrazione testo; nessun rif. | L |
| Aldori Riposte | 6 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unnerving Prowess | 6 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Saving Slash | 10 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| One-On-One | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Aldori's Retort | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Duelist's Form | 16 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tempo Duelist | 16 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Devastating Duelist | 18 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Aldori Swordlord | 20 | P | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Swordlord Exile | 20 | P | C | V | regole: RollOption+FlatModifier; FlatModifier danno spada Aldori con predicato: opzionale; resto testo; nessun rif. | L |

## Top lacune

1. **Aldori Duelist Dedication** (Talento, liv 2, P, M): Acrobatica/Atletica (ChoiceSet+ActiveEffectLike, featSkillEffects) e GrantItem; MartialProficiency (spada da duello Aldori) non letta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Aldori Parry** (Talento, liv 4, D, M): AdjustModifier/ItemAlteration (tratto parry) non letti

