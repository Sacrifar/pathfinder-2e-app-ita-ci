<!-- audit-summary: {"name":"archetype-commander","kind":"archetype","total":6,"A":4,"B":0,"C":1,"D":0,"P":1,"V":6} -->
# Audit archetipo: archetype-commander

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 4 · B 0 · C 1 · D 0 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Commander Dedication | 2 | P | A | V | regole: RollOption+Aura+GrantItem; Warfare Lore (featSkillGrants) e CD commander (subfeatures); folio e preparate in commanderTactics, riga dello stendardo nel pannello situazionale; dadi delle tattiche e offerte agli alleati mancano (anche per la classe); rif: featSkillGrants, commanderTactics, situationalEffects | M |
| Basic Field Training | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento comandante 1-2; filtro livello non verificato; nessun rif. | M |
| Tactical Excellence | 4 | P | A | V | regole: RollOption+ChoiceSet+GrantItem; folio +2 e preparate +1, tattiche esperte alla seconda volta: si scelgono nella riga «Tattiche», i ChoiceSet di Foundry non si usano; rif: commanderTactics | L |
| Advanced Field Training | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento comandante (meta' livello) non offerta; nessun rif. | M |
| Officer's Expertise | 12 | P | A | V | senza regole; CD commander esperta (subfeatures); Warfare Lore esperta, o un'altra Conoscenza se già esperta; rif: featSkillGrants | L |
| Officer's Mastery | 18 | P | A | V | senza regole; CD commander maestra (subfeatures); Warfare Lore maestra, o un'altra Conoscenza se già maestra; rif: featSkillGrants | L |

## Top lacune

1. **Basic Field Training** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento comandante 1-2; filtro livello non verificato

