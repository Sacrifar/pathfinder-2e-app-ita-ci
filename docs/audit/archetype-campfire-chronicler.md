<!-- audit-summary: {"name":"archetype-campfire-chronicler","kind":"archetype","total":9,"A":3,"B":2,"C":1,"D":3,"P":0,"V":7} -->
# Audit archetipo: archetype-campfire-chronicler

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 9 · A 3 · B 2 · C 1 · D 3 · P 0. **Verificate a mano: 7/9**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (9)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Campfire Chronicler Dedication | 2 | P | A | V | regole: GrantItem; Religione+Sopravvivenza (featSkillGrants); GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Listener's Boon | 4 | P | A | E | regole: ActiveEffectLike; nessun rif. | - |
| Raging Stories | 4 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| The Dead Tell Tales | 4 | P | A | E | regole: Resistance; nessun rif. | - |
| Cozy Campfire | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Illuminating Stories | 6 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Flickering Stories | 8 | P | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Tales of the Road | 10 | P | C | V | regole: FlatModifier; FlatModifier prove con predicato (opzionale); nessun rif. | L |
| Stories of Home | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

