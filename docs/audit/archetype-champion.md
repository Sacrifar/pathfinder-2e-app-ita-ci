<!-- audit-summary: {"name":"archetype-champion","kind":"archetype","total":7,"A":2,"B":0,"C":1,"D":1,"P":3,"V":7} -->
# Audit archetipo: archetype-champion

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 2 · B 0 · C 1 · D 1 · P 3. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Champion Dedication | 2 | P | A | V | regole: ChoiceSet+ActiveEffectLike+GrantItem; CD di classe campione + armature leggere/medie (subfeatures), Religione (ActiveEffectLike), causa/divinita' (ChoiceSet), contatore flag; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featChoiceParsing, featPredicates, featSkillEffects | H |
| Basic Devotion | 4 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento campione 1-2; filtro livello non verificato; nessun rif. | M |
| Champion Resiliency | 4 | P | A | V | regole: ActiveEffectLike+FlatModifier; FlatModifier hp +3 per talento archetipo (flag championDedicationCount letto da recalculateHP); nessun rif. | M |
| Devout Magic | 4 | P | D | V | regole: ActiveEffectLike; incantesimo devozionale a scelta non registrato (solo contatore flag); nessun rif. | M |
| Advanced Devotion | 6 | P | P | V | regole: ActiveEffectLike; devotionSpellSources 'champion-advanced-devotion' (Lay on Hands/focus); la scelta del talento campione (meta' livello) non e' offerta; rif: devotionSpellSources, focusCalculator | M |
| Champion's Reaction | 6 | P | C | V | regole: ActiveEffectLike; reazione di causa gestita da ChampionModal/championReactionSystem solo per la classe Campione; nessun rif. | M |
| Devout Blessing | 6 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem benedizione dei devoti: concessione non verificata; nessun rif. | M |

## Top lacune

1. **Champion Dedication** (Talento, liv 2, A, H): CD di classe campione + armature leggere/medie (subfeatures), Religione (ActiveEffectLike), causa/divinita' (ChoiceSet), contatore flag; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Devotion** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento campione 1-2; filtro livello non verificato
3. **Devout Magic** (Talento, liv 4, D, M): incantesimo devozionale a scelta non registrato (solo contatore flag)
4. **Advanced Devotion** (Talento, liv 6, P, M): devotionSpellSources 'champion-advanced-devotion' (Lay on Hands/focus); la scelta del talento campione (meta' livello) non e' offerta
5. **Devout Blessing** (Talento, liv 6, P, M): ChoiceSet+GrantItem benedizione dei devoti: concessione non verificata

