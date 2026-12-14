<!-- audit-summary: {"name":"archetype-monk","kind":"archetype","total":7,"A":2,"B":0,"C":2,"D":0,"P":3,"V":7} -->
# Audit archetipo: archetype-monk

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 2 · B 0 · C 2 · D 0 · P 3. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Monk Dedication | 2 | P | A | V | regole: ActiveEffectLike+GrantItem+ChoiceSet; CD di classe monaco + pugni addestrati (subfeatures), contatore flag, ChoiceSet; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Kata | 4 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento monaco 1-2; filtro livello non verificato; nessun rif. | M |
| Monk Resiliency | 4 | P | A | V | regole: ActiveEffectLike+FlatModifier; FlatModifier hp +3 per talento archetipo (flag monkDedicationCount); nessun rif. | M |
| Advanced Kata | 6 | P | C | V | regole: ActiveEffectLike; solo contatore flag: scelta del talento monaco (meta' livello) non offerta; nessun rif. | M |
| Monk Moves | 8 | P | P | V | regole: ActiveEffectLike+FlatModifier; FlatModifier land-speed +10 (letto da recalculateSpeed) ma la condizione 'senza armatura' dipende dal predicato: verifica non fatta; nessun rif. | M |
| Monk's Flurry | 10 | P | C | V | regole: ActiveEffectLike+GrantItem; GrantItem dell'azione Flurry of Blows (non risolta); nessun rif. | M |
| Perfection's Path | 12 | P | P | V | regole: ActiveEffectLike+ChoiceSet; ChoiceSet + ActiveEffectLike saves.*: lettura del rango TS non verificata; nessun rif. | M |

## Top lacune

1. **Monk Dedication** (Talento, liv 2, A, H): CD di classe monaco + pugni addestrati (subfeatures), contatore flag, ChoiceSet; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Kata** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento monaco 1-2; filtro livello non verificato
3. **Monk Moves** (Talento, liv 8, P, M): FlatModifier land-speed +10 (letto da recalculateSpeed) ma la condizione 'senza armatura' dipende dal predicato: verifica non fatta
4. **Perfection's Path** (Talento, liv 12, P, M): ChoiceSet + ActiveEffectLike saves.*: lettura del rango TS non verificata

