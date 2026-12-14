<!-- audit-summary: {"name":"archetype-draconic-acolyte","kind":"archetype","total":12,"A":0,"B":4,"C":2,"D":4,"P":2,"V":12} -->
# Audit archetipo: archetype-draconic-acolyte

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 12 · A 0 · B 4 · C 2 · D 4 · P 2. **Verificate a mano: 12/12**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (12)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Draconic Acolyte Dedication | 2 | P | P | V | regole: GrantItem; competenza curata (featSkillGrants) e GrantItem; dono draconico/Channel Draconic Essence assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); rif: featSkillGrants | M |
| Draconic Fury | 4 | 2a | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Draconic Resilience | 4 | 1a | D | V | regole: ItemAlteration; ItemAlteration non letta; nessun rif. | L |
| Draconic Familiar | 6 | P | P | V | regole: GrantItem+ActiveEffectLike; GrantItem familiare; abilita' familiare extra (ActiveEffectLike) non verificate; nessun rif. | L |
| Essence Overflow | 6 | 2a | D | V | regole: ItemAlteration+DamageAlteration; ItemAlteration/DamageAlteration non lette; nessun rif. | L |
| Benefactor's Wings | 8 | 1a | C | V | regole: RollOption+BaseSpeed; BaseSpeed fly con predicato (toggle) non verificato; nessun rif. | L |
| Reactive Resilience | 8 | R | C | V | regole: RollOption+Resistance; Resistance con predicato: situazionale, non verificato; nessun rif. | L |
| Deepening Devotion | 10 | P | D | V | regole: AdjustModifier; AdjustModifier non letta; nessun rif. | L |
| Reflexive Devotion | 10 | L | B | V | regole: Note; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Frightening Power | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Call Draconic Ally | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Hidden Hoard | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Draconic Acolyte Dedication** (Talento, liv 2, P, M): competenza curata (featSkillGrants) e GrantItem; dono draconico/Channel Draconic Essence assenti; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

