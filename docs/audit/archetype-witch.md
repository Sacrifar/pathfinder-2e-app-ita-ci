<!-- audit-summary: {"name":"archetype-witch","kind":"archetype","total":7,"A":5,"B":0,"C":1,"D":0,"P":1,"V":7} -->
# Audit archetipo: archetype-witch

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 5 · B 0 · C 1 · D 0 · P 1. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Witch Dedication | 2 | P | A | V | regole: ChoiceSet+GrantItem; patrono, famiglio e competenza di lancio (witchPatron, dedicationSpellcasting); nessun rif. | H |
| Basic Witch Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 preparati (dedicationSpellcasting); nessun rif. | M |
| Basic Witchcraft | 4 | P | P | V | regole: ActiveEffectLike+ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento strega 1-2; ActiveEffectLike familiarAbilities non verificata; nessun rif. | M |
| Advanced Witchcraft | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento strega (meta' livello) non offerta; nessun rif. | M |
| Patron's Breadth | 8 | P | A | V | senza regole; ampiezza degli slot (dedicationSpellcasting, ARCHETYPE_BREADTH_FEATS); rif: dedicationSpellcasting | M |
| Expert Witch Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Witch Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Witch Dedication** (Talento, liv 2, A, H): patrono, famiglio e competenza di lancio (witchPatron, dedicationSpellcasting)
2. **Basic Witchcraft** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento strega 1-2; ActiveEffectLike familiarAbilities non verificata

