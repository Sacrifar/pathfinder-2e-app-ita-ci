<!-- audit-summary: {"name":"archetype-shared-archetype-feats","kind":"archetype","total":24,"A":7,"B":10,"C":1,"D":5,"P":1,"V":24} -->
# Audit archetipo: archetype-shared-archetype-feats

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 24 · A 7 · B 10 · C 1 · D 5 · P 1. **Verificate a mano: 24/24**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (24)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Cutting Flattery | 5 | P | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Watch This! | 6 | R | C | V | regole: RollOption+FlatModifier; FlatModifier danno con predicato (opzionale); nessun rif. | L |
| Skill Mastery | 8 | P | P | V | regole: ChoiceSet+ActiveEffectLike+GrantItem+ItemAlteration; ChoiceSet+ActiveEffectLike competenze abilita' (featChoiceOptions, rogueSimpleFeats); GrantItem/ItemAlteration non letti; rif: featPlanChoices, rogueSimpleFeats | M |
| Stalwart Standard | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Evasiveness | 12 | P | A | V | senza regole; Riflessi maestro (subfeatures; swashbucklerArchetype); rif: SwashbucklerArchetypeModal, swashbucklerArchetype | L |
| Operatic Adventurer | 12 | P | A | V | regole: ActiveEffectLike+FlatModifier; Esibizione maestra con ActiveEffectLike a formula (formulaEvaluator); iniziativa con predicato opzionale; nessun rif. | L |
| Perfect Pitch | 12 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Costume Change | 14 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Fit for the Role | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| It's Not Over | 14 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tempo Shift | 16 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Fight Choreography | 18 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Tragic Lament | 18 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Cunning Trickster Mask | 20 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Emancipator's Mask | 20 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Grand Medic's Mask | 20 | P | A | V | regole: FastHealing; FastHealing letta dal motore; nessun rif. | L |
| More Real Than Real | 20 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Protective Spirit Mask | 20 | P | D | V | regole: GrantItem; GrantItem non letto; nessun rif. | L |
| Sky Master Mask | 20 | P | A | V | regole: BaseSpeed; BaseSpeed fly letta da recalcMovementSenses; nessun rif. | L |
| Stalking Feline Mask | 20 | P | A | V | senza regole; visione oscura superiore 30 ft (subfeatures); nessun rif. | L |
| Storyteller's Mask | 20 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Thick Hide Mask | 20 | P | A | V | regole: FlatModifier; FlatModifier PF +20 letto dal motore; nessun rif. | L |
| Tireless Guide's Mask | 20 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Vigilant Mask | 20 | P | A | V | senza regole; olfatto preciso 60 ft (subfeatures); nessun rif. | L |

## Top lacune

1. **Skill Mastery** (Talento, liv 8, P, M): ChoiceSet+ActiveEffectLike competenze abilita' (featChoiceOptions, rogueSimpleFeats); GrantItem/ItemAlteration non letti

