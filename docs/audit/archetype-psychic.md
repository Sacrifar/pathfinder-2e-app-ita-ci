<!-- audit-summary: {"name":"archetype-psychic","kind":"archetype","total":7,"A":7,"B":0,"C":0,"D":0,"P":0,"V":7} -->
# Audit archetipo: archetype-psychic

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 7 · B 0 · C 0 · D 0 · P 0. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Psychic Dedication | 2 | P | A | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; PsychicArchetypeModal/psychicArchetype: mente cosciente, repertorio, Occultismo, competenza di lancio; rif: ClassModalHost, PsychicArchetypeModal, featChoiceMigration, featPlanChoices, psychicArchetype | H |
| Basic Psychic Spellcasting | 4 | P | A | V | senza regole; psychicArchetype; rif: PsychicArchetypeModal, psychicArchetype | M |
| Basic Thoughtform | 4 | P | A | V | regole: ChoiceSet+GrantItem; psychicArchetype: scelta del talento psichico di 1-2 livello; rif: PsychicArchetypeModal, psychicArchetype | M |
| Advanced Thoughtform | 6 | P | A | V | senza regole; psychicArchetype; rif: PsychicArchetypeModal, psychicArchetype | M |
| Psi Development | 6 | P | A | V | regole: ActiveEffectLike+ChoiceSet+ItemAlteration+RollOption; psychicArchetype/archetypeSpellFeats: secondo cantrip psi; punto focus (ActiveEffectLike focus.max); rif: PsychicArchetypeModal, archetypeSpellFeats, psychicArchetype | M |
| Expert Psychic Spellcasting | 12 | P | A | V | senza regole; competenza esperta (psychicArchetype); rif: PsychicArchetypeModal, psychicArchetype | M |
| Master Psychic Spellcasting | 18 | P | A | V | senza regole; competenza maestra (psychicArchetype); rif: PsychicArchetypeModal, psychicArchetype | M |

## Top lacune

1. **Psychic Dedication** (Talento, liv 2, A, H): PsychicArchetypeModal/psychicArchetype: mente cosciente, repertorio, Occultismo, competenza di lancio

