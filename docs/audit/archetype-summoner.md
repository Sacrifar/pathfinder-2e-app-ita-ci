<!-- audit-summary: {"name":"archetype-summoner","kind":"archetype","total":9,"A":3,"B":3,"C":1,"D":0,"P":2,"V":9} -->
# Audit archetipo: archetype-summoner

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 9 · A 3 · B 3 · C 1 · D 0 · P 2. **Verificate a mano: 9/9**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (9)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Summoner Dedication | 2 | P | P | V | regole: GrantItem; GrantItem (eidolon, Manifest Eidolon) senza UI dedicata verificata per l'archetipo; nessun rif. | M |
| Basic Summoner Spellcasting | 4 | P | A | V | senza regole; slot rango 1/2/3 spontanei (dedicationSpellcasting); nessun rif. | M |
| Basic Synergy | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento evocatore 1-2; filtro livello non verificato; nessun rif. | M |
| Initial Eidolon Ability | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Advanced Synergy | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento evocatore (meta' livello) non offerta; nessun rif. | M |
| Expert Combat Eidolon | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Expert Summoner Spellcasting | 12 | P | A | V | senza regole; competenza esperta + slot 4-6 (dedicationSpellcasting); nessun rif. | M |
| Signature Synergy | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Summoner Spellcasting | 18 | P | A | V | senza regole; competenza maestra + slot 7-8 (dedicationSpellcasting); nessun rif. | M |

## Top lacune

1. **Summoner Dedication** (Talento, liv 2, P, M): GrantItem (eidolon, Manifest Eidolon) senza UI dedicata verificata per l'archetipo
2. **Basic Synergy** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento evocatore 1-2; filtro livello non verificato

