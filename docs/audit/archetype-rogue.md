<!-- audit-summary: {"name":"archetype-rogue","kind":"archetype","total":5,"A":2,"B":0,"C":1,"D":1,"P":1,"V":5} -->
# Audit archetipo: archetype-rogue

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 5 · A 2 · B 0 · C 1 · D 1 · P 1. **Verificate a mano: 5/5**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (5)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Rogue Dedication | 2 | P | A | V | regole: ChoiceSet+ActiveEffectLike+GrantItem; CD rogue, armatura leggera, abilita' (subfeatures/ChoiceSet), Surprise Attack; flusso scelte in featChoices/levelSections; nessun rif. | H |
| Basic Trickery | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento ladro 1-2; filtro livello non verificato; nessun rif. | M |
| Sneak Attacker | 4 | P | A | V | regole: ActiveEffectLike+GrantItem; attacco furtivo 1d4/1d6 senza incrementi (rogueRacket, rogueSneakAttack); rif: rogueRacket | H |
| Advanced Trickery | 6 | P | C | V | regole: ChoiceSet+GrantItem; nessun riferimento: scelta del talento ladro (meta' livello) non offerta; nessun rif. | M |
| Uncanny Dodge | 10 | P | D | V | regole: GrantItem; GrantItem (Deny Advantage) non letto; nessun rif. | L |

## Top lacune

1. **Rogue Dedication** (Talento, liv 2, A, H): CD rogue, armatura leggera, abilita' (subfeatures/ChoiceSet), Surprise Attack; flusso scelte in featChoices/levelSections
2. **Sneak Attacker** (Talento, liv 4, A, H): attacco furtivo 1d4/1d6 senza incrementi (rogueRacket, rogueSneakAttack)
3. **Basic Trickery** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento ladro 1-2; filtro livello non verificato

