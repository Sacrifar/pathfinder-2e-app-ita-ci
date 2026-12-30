<!-- audit-summary: {"name":"archetype-swashbuckler","kind":"archetype","total":6,"A":4,"B":0,"C":1,"D":0,"P":1,"V":6} -->
# Audit archetipo: archetype-swashbuckler

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 4 · B 0 · C 1 · D 0 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Swashbuckler Dedication | 2 | P | A | V | regole: ChoiceSet+GrantItem+ActiveEffectLike; stile, Panache, CD swashbuckler, abilita' (swashbucklerArchetype, SwashbucklerArchetypeModal); rif: ClassModalHost, SwashbucklerArchetypeModal, featChoiceMigration, featPlanChoices, swashbucklerArchetype | H |
| Basic Flair | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento spadaccino 1-2; filtro livello non verificato; nessun rif. | M |
| Finishing Precision | 4 | P | A | V | regole: ActiveEffectLike+GrantItem; Precise Strike (flag swashbuckler.preciseStrike, 789-update-precise-strike); nessun rif. | M |
| Advanced Flair | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento spadaccino (meta' livello) non offerta; nessun rif. | M |
| Swashbuckler's Riposte | 6 | P | A | V | regole: GrantItem; Opportune Riposte (swashbucklerArchetype); rif: swashbucklerArchetype | M |
| Swashbuckler's Speed | 8 | P | A | V | regole: FlatModifier; bonus di velocita' con/senza Panache (hasSwashbucklersSpeed, swashbucklerArchetype); rif: swashbucklerArchetype | M |

## Top lacune

1. **Swashbuckler Dedication** (Talento, liv 2, A, H): stile, Panache, CD swashbuckler, abilita' (swashbucklerArchetype, SwashbucklerArchetypeModal)
2. **Basic Flair** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento spadaccino 1-2; filtro livello non verificato

