<!-- audit-summary: {"name":"archetype-cleric","kind":"archetype","total":7,"A":5,"B":0,"C":1,"D":0,"P":1,"V":7} -->
# Audit archetipo: archetype-cleric

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 5 · B 0 · C 1 · D 0 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Cleric Dedication | 2 | P | A | V | regole: GrantItem+ActiveEffectLike; Religione (ActiveEffectLike/featSkillEffects), competenza di lancio e voce di incantesimi divini (dedicationSpellcasting, SpellsPanel, recalcSpells); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillEffects | H |
| Basic Cleric Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 preparati (dedicationSpellcasting); nessun rif. | H |
| Basic Dogma | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento chierico 1-2; filtro livello non verificato; rif: featChoiceParsing, featPlanChoices | M |
| Advanced Dogma | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento chierico (meta' livello) non offerta; nessun rif. | M |
| Divine Breadth | 8 | P | A | V | senza regole; slot aggiuntivi (ARCHETYPE_BREADTH_FEATS cleric); rif: dedicationSpellcasting | M |
| Expert Cleric Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Cleric Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Cleric Dedication** (Talento, liv 2, A, H): Religione (ActiveEffectLike/featSkillEffects), competenza di lancio e voce di incantesimi divini (dedicationSpellcasting, SpellsPanel, recalcSpells); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Cleric Spellcasting** (Talento, liv 4, A, H): slot rango 1/2/3 preparati (dedicationSpellcasting)
3. **Basic Dogma** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento chierico 1-2; filtro livello non verificato

