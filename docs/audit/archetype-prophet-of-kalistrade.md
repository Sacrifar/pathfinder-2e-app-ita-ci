<!-- audit-summary: {"name":"archetype-prophet-of-kalistrade","kind":"archetype","total":9,"A":4,"B":2,"C":2,"D":1,"P":0,"V":9} -->
# Audit archetipo: archetype-prophet-of-kalistrade

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 9 · A 4 · B 2 · C 2 · D 1 · P 0. **Verificate a mano: 9/9**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (9)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Prophet of Kalistrade Dedication | 2 | P | A | V | senza regole; Societa' esperta (featSkillGrants) e competenza di lancio (dedicationSpellcasting); rif: featSkillGrants, dedicationSpellcasting | M |
| Basic Prophet Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 spontanei (dedicationSpellcasting); nessun rif. | M |
| Smile at Failure | 4 | P | C | V | regole: RollOption+FlatModifier; FlatModifier iniziativa/prove con predicato (opzionale); nessun rif. | L |
| Fortune's Favor | 6 | L | C | V | regole: RollOption+FlatModifier; FlatModifier prove con predicato (opzionale); frequenza testo; nessun rif. | L |
| Prolific Prophet Spellcasting | 8 | P | D | V | senza regole; talento di ampiezza non registrato in ARCHETYPE_BREADTH_FEATS; nessun rif. | L |
| Prophet's Lockbox | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Prophet Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Master Merchant | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Prophet Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

