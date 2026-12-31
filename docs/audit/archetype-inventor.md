<!-- audit-summary: {"name":"archetype-inventor","kind":"archetype","total":6,"A":1,"B":0,"C":1,"D":0,"P":4,"V":6} -->
# Audit archetipo: archetype-inventor

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 1 · B 0 · C 1 · D 0 · P 4. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Inventor Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem+ChoiceSet+Note+ItemAlteration; CD di classe inventore Int (subfeatures), Artigianato (ActiveEffectLike); innovazione/ChoiceSet/GrantItem e flag explode: applicazione per l'archetipo non verificata (ItemAlteration non letta); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Basic Breakthrough | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento inventore 1-2; filtro livello non verificato; nessun rif. | M |
| Brilliant Crafter | 4 | P | A | V | regole: ActiveEffectLike; Artigianato esperto/maestro con formula (featSkillEffects) + CD di classe inventore con predicato; nessun rif. | M |
| Advanced Breakthrough | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento inventore (meta' livello) non offerta; nessun rif. | M |
| Explosion | 6 | P | P | V | regole: GrantItem; GrantItem concede l'azione/talento Explode; non risolto se azione; nessun rif. | L |
| Basic Modification | 8 | P | P | V | senza regole; nessun riferimento diretto: modifica base non applicata alla scheda; nessun rif. | M |

## Top lacune

1. **Inventor Dedication** (Talento, liv 2, P, H): CD di classe inventore Int (subfeatures), Artigianato (ActiveEffectLike); innovazione/ChoiceSet/GrantItem e flag explode: applicazione per l'archetipo non verificata (ItemAlteration non letta); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Basic Breakthrough** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento inventore 1-2; filtro livello non verificato
3. **Basic Modification** (Talento, liv 8, P, M): nessun riferimento diretto: modifica base non applicata alla scheda

