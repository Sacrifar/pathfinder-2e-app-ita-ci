<!-- audit-summary: {"name":"archetype-thaumaturge","kind":"archetype","total":6,"A":6,"B":0,"C":0,"D":0,"P":0,"V":6} -->
# Audit archetipo: archetype-thaumaturge

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 6 · B 0 · C 0 · D 0 · P 0. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Thaumaturge Dedication | 2 | P | A | V | regole: ChoiceSet+GrantItem+ActiveEffectLike; implemento, esoterica, CD, abilita' (thaumaturgeArchetype, ThaumaturgeArchetypeModal, featSkillGrants); rif: ClassModalHost, ThaumaturgeArchetypeModal, featSkillGrants, featChoiceMigration, featPlanChoices +1 | H |
| Basic Thaumaturgy | 4 | P | A | V | regole: ChoiceSet+GrantItem; scelta del talento taumaturgo di 1-2 livello (thaumaturgeArchetype); rif: ThaumaturgeArchetypeModal, thaumaturgeArchetype | M |
| Advanced Thaumaturgy | 6 | P | A | V | senza regole; thaumaturgeArchetype; rif: ThaumaturgeArchetypeModal, thaumaturgeArchetype | M |
| Implement Initiate | 6 | P | A | V | regole: GrantItem; beneficio dell'implemento (thaumaturgeArchetype); rif: ThaumaturgeArchetypeModal, thaumaturgeArchetype | M |
| Magical Knowledge | 8 | P | A | V | senza regole; thaumaturgeArchetype; rif: ThaumaturgeArchetypeModal, thaumaturgeArchetype | M |
| Resolute | 12 | P | A | V | senza regole; Volonta' maestra (subfeatures; thaumaturgeArchetype); rif: ThaumaturgeArchetypeModal, thaumaturgeArchetype | L |

## Top lacune

1. **Thaumaturge Dedication** (Talento, liv 2, A, H): implemento, esoterica, CD, abilita' (thaumaturgeArchetype, ThaumaturgeArchetypeModal, featSkillGrants)

