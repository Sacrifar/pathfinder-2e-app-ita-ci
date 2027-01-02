<!-- audit-summary: {"name":"archetype-tattooed-historian","kind":"archetype","total":6,"A":0,"B":4,"C":1,"D":0,"P":1,"V":6} -->
# Audit archetipo: archetype-tattooed-historian

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 6 · A 0 · B 4 · C 1 · D 0 · P 1. **Verificate a mano: 6/6**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (6)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Agent of all Holds | 2 | P | B | V | regole: ActiveEffectLike; solo testo (reazione); flag tattooedHistorian.archetype; nessun rif. | L |
| Tattooed Historian Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem; Diplomazia/Esibizione (featSkillGrants); GrantItem tatuaggio non letto; rif: featSkillGrants | L |
| Inked Panoply | 4 | R | C | V | regole: ActiveEffectLike+RollOption+FlatModifier+Resistance; FlatModifier CA/Resistance con predicato (reazione, opzionale); nessun rif. | L |
| Infused with Belkzen's Might | 6 | 1a | B | V | regole: ActiveEffectLike; solo testo (azione); nessun rif. | L |
| Inscribed with Elders' Deeds | 6 | P | B | V | regole: ActiveEffectLike; solo testo; nessun rif. | L |
| Wrath of the Hold | 8 | 2a | B | V | regole: ActiveEffectLike; solo testo (azione); nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

