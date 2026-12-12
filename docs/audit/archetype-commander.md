<!-- audit-summary: {"name":"archetype-commander","kind":"archetype","total":6,"A":0,"B":0,"C":1,"D":1,"P":4,"V":6} -->
# Audit archetipo: archetype-commander

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 0 · C 1 · D 1 · P 4. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Commander Dedication | 2 | P | P | V | regole: RollOption+Aura+GrantItem; Warfare Lore (featSkillGrants) e CD commander (subfeatures); tattiche, folio e stendardo senza codice per l'archetipo; rif: featSkillGrants | M |
| Basic Field Training | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento comandante 1-2; filtro livello non verificato; nessun rif. | M |
| Tactical Excellence | 4 | P | D | V | regole: RollOption+ChoiceSet+GrantItem; ChoiceSet+GrantItem non letti: nessun folio di tattiche per l'archetipo; nessun rif. | L |
| Advanced Field Training | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento comandante (meta' livello) non offerta; nessun rif. | M |
| Officer's Expertise | 12 | P | P | V | senza regole; CD commander esperta (subfeatures); Warfare Lore esperta solo testo; nessun rif. | L |
| Officer's Mastery | 18 | P | P | V | senza regole; CD commander maestra (subfeatures); Warfare Lore maestra solo testo; nessun rif. | L |

## Top lacune

1. **Commander Dedication** (Talento, liv 2, P, M): Warfare Lore (featSkillGrants) e CD commander (subfeatures); tattiche, folio e stendardo senza codice per l'archetipo
2. **Basic Field Training** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento comandante 1-2; filtro livello non verificato

