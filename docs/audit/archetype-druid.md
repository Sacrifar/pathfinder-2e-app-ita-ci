<!-- audit-summary: {"name":"archetype-druid","kind":"archetype","total":8,"A":6,"B":0,"C":1,"D":0,"P":1,"V":8} -->
# Audit archetipo: archetype-druid

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 6 · B 0 · C 1 · D 0 · P 1. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Druid Dedication | 2 | P | A | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; Natura (ActiveEffectLike), lingua Wildsong (subfeatures), competenza di lancio e voce primale (dedicationSpellcasting), scelta ordine (archetypeChoiceOptions); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: archetypeSpellFeats, unmetFeatPrereqs | H |
| Basic Druid Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 preparati (dedicationSpellcasting); nessun rif. | H |
| Basic Wilding | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento druido 1-2; filtro livello non verificato; nessun rif. | M |
| Order Spell | 4 | P | A | V | senza regole; incantesimo d'ordine focus (archetypeSpellFeats choice 'order', DruidModal); rif: DruidModal, archetypeChoiceOptions, archetypeSpellFeats | M |
| Advanced Wilding | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento druido (meta' livello) non offerta; nessun rif. | M |
| Primal Breadth | 8 | P | A | V | senza regole; slot aggiuntivi (ARCHETYPE_BREADTH_FEATS druid); rif: dedicationSpellcasting | M |
| Expert Druid Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Druid Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Druid Dedication** (Talento, liv 2, A, H): Natura (ActiveEffectLike), lingua Wildsong (subfeatures), competenza di lancio e voce primale (dedicationSpellcasting), scelta ordine (archetypeChoiceOptions); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Druid Spellcasting** (Talento, liv 4, A, H): slot rango 1/2/3 preparati (dedicationSpellcasting)
3. **Basic Wilding** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento druido 1-2; filtro livello non verificato

