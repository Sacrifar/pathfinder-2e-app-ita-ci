<!-- audit-summary: {"name":"archetype-jalmeri-heavenseeker","kind":"archetype","total":7,"A":3,"B":3,"C":1,"D":0,"P":0,"V":7} -->
# Audit archetipo: archetype-jalmeri-heavenseeker

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 3 · B 3 · C 1 · D 0 · P 0. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Jalmeri Heavenseeker Dedication | 4 | P | A | V | regole: ChoiceSet+GrantItem; Acrobatica/Occultismo (featSkillGrants); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Heaven's Thunder | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sky and Heaven Stance | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Skyseeker | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Steal the Sky | 10 | P | A | V | senza regole; Steal the Sky focus (archetypeSpellFeats); rif: archetypeSpellFeats | M |
| Speaking Sky | 12 | P | A | V | senza regole; Speaking Sky focus (archetypeSpellFeats); rif: archetypeSpellFeats | M |
| Cross the Final Horizon | 20 | 3a | C | V | regole: FlatModifier+RollOption; FlatModifier attacco con predicato (opzionale); nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

