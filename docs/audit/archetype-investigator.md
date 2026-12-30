<!-- audit-summary: {"name":"archetype-investigator","kind":"archetype","total":6,"A":1,"B":0,"C":1,"D":0,"P":4,"V":6} -->
# Audit archetipo: archetype-investigator

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 1 · B 0 · C 1 · D 0 · P 4. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Investigator Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem; CD di classe investigatore Int (subfeatures), Societa' (ActiveEffectLike), GrantItem On the Case: concessione di feature di classe non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Deduction | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento investigatore 1-2; filtro livello non verificato; nessun rif. | M |
| Investigator's Stratagem | 4 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Advanced Deduction | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento investigatore (meta' livello) non offerta; nessun rif. | M |
| Keen Recollection | 6 | P | P | V | regole: GrantItem; GrantItem: concessione non verificata; nessun rif. | L |
| Master Spotter (Investigator) | 12 | P | A | V | senza regole; Percezione maestra (subfeatures); nessun rif. | M |

## Top lacune

1. **Investigator Dedication** (Talento, liv 2, P, H): CD di classe investigatore Int (subfeatures), Societa' (ActiveEffectLike), GrantItem On the Case: concessione di feature di classe non verificata; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Deduction** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento investigatore 1-2; filtro livello non verificato

