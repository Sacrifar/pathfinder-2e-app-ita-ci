<!-- audit-summary: {"name":"archetype-golden-legionnaire","kind":"archetype","total":13,"A":0,"B":8,"C":1,"D":3,"P":1,"V":13} -->
# Audit archetipo: archetype-golden-legionnaire

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 13 · A 0 · B 8 · C 1 · D 3 · P 1. **Verificate a mano: 13/13**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (13)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Golden Legionnaire Dedication | 4 | P | P | V | regole: GrantItem+FlatModifier; Warfare Lore (featSkillGrants), GrantItem, FlatModifier DC Tempra con predicato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Commitment to Protection | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Legion's Aim | 6 | P | D | V | regole: MartialProficiency+RollOption; MartialProficiency non letta; nessun rif. | L |
| Polished Distraction | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Armed And Armored | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Commitment to Valor | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Crack Retort | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Hell-Lancer Shot | 10 | 2a | C | V | regole: RollOption+FlatModifier; FlatModifier danno a distanza con predicato (opzionale); nessun rif. | L |
| Lasting Protection | 10 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Commitment to Vigilance | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Watch Your Back (Golden Legionnaire) | 14 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Officer's Protection | 16 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| No Need to Fear | 18 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Golden Legionnaire Dedication** (Talento, liv 4, P, M): Warfare Lore (featSkillGrants), GrantItem, FlatModifier DC Tempra con predicato; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

