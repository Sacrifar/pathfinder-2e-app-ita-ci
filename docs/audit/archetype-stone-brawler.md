<!-- audit-summary: {"name":"archetype-stone-brawler","kind":"archetype","total":6,"A":1,"B":1,"C":1,"D":3,"P":0,"V":6} -->
# Audit archetipo: archetype-stone-brawler

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 1 · B 1 · C 1 · D 3 · P 0. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Stone Brawler Dedication | 2 | P | D | V | regole: ActiveEffectLike+GrantItem; GrantItem (Stonestrike Stance) non letto; flag featCount letto da buildRuleFlags; nessun rif. | L |
| Stoney Skin | 4 | P | A | V | regole: Resistance+ActiveEffectLike; Resistance fisica pari al numero di talenti (flag featCount in activeRules, recalcDefenses); nessun rif. | M |
| Stoney Deflection | 6 | 1a | B | V | regole: ActiveEffectLike; solo testo (reazione); nessun rif. | L |
| Ore Fists | 8 | P | D | V | regole: ActiveEffectLike+AdjustStrike; AdjustStrike non letta; nessun rif. | L |
| Stonebane | 10 | P | C | V | regole: ActiveEffectLike+DamageDice; DamageDice con predicato (opzionale); nessun rif. | L |
| Adamantine Fists | 16 | P | D | V | regole: ActiveEffectLike+AdjustStrike; AdjustStrike non letta; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

