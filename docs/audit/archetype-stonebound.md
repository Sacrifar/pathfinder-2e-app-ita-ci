<!-- audit-summary: {"name":"archetype-stonebound","kind":"archetype","total":8,"A":3,"B":2,"C":1,"D":2,"P":0,"V":8} -->
# Audit archetipo: archetype-stonebound

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 8 · A 3 · B 2 · C 1 · D 2 · P 0. **Verificate a mano: 8/8**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (8)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Stonebound Dedication | 2 | P | A | V | regole: FlatModifier+ActiveEffectLike; Terran (subfeatures), Plane of Earth Lore (featSkillGrants), PF + livello (FlatModifier hp); flag featCount letto; rif: featSkillGrants | M |
| Elemental Existence | 4 | P | D | V | regole: GrantItem+ChoiceSet+ActiveEffectLike; GrantItem (Adopted Ancestry) e ChoiceSet non letti; nessun rif. | L |
| Stone Guardian | 4 | P | B | V | regole: ActiveEffectLike; solo testo: incantesimo innato non registrato; nessun rif. | L |
| Stone Blood (Stonebound) | 6 | P | D | V | regole: ActiveEffectLike+ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Stonebound Magic | 6 | P | A | V | regole: ActiveEffectLike; incantesimi innati registrati in innateSpellSourcesArchetype; nessun rif. | L |
| Statue | 8 | 1a | B | V | regole: ActiveEffectLike; solo testo (azione); nessun rif. | L |
| Rocky Flesh | 10 | P | A | V | regole: Resistance+ActiveEffectLike; Resistance fisica pari al numero di talenti (flag featCount, recalcDefenses); nessun rif. | M |
| Living Stone | 12 | P | C | V | regole: ActiveEffectLike+FlatModifier+AdjustDegreeOfSuccess; FlatModifier TS con predicato (opzionale); AdjustDegreeOfSuccess non letta; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

