<!-- audit-summary: {"name":"archetype-gelid-shard","kind":"archetype","total":10,"A":0,"B":3,"C":1,"D":6,"P":0,"V":10} -->
# Audit archetipo: archetype-gelid-shard

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 0 · B 3 · C 1 · D 6 · P 0. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| First Frost | 2 | P | D | V | senza regole; dedication dell'archetipo: competenza di lancio in subfeatures ma 'gelid-shard' non e' in DEDICATION_SPELLCASTING; nessuna voce di lancio; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Snowcaster | 4 | P | D | V | senza regole; incantesimi/slot del Gelid Shard non gestiti; nessun rif. | M |
| Snow Step | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Frozen Breadth | 8 | P | D | V | senza regole; slot aggiuntivi non gestiti; nessun rif. | M |
| Winter's Embrace | 10 | P | C | V | regole: RollOption+FlatModifier; FlatModifier TS con predicato (toggle/opzionale); nessun rif. | L |
| Expert Snowcasting | 12 | P | D | V | senza regole; competenza in subfeatures ma nessuna voce di lancio; nessun rif. | M |
| Winter's Kiss | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Greater Snow Step | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Master Snowcasting | 18 | P | D | V | senza regole; competenza maestra senza voce di lancio; nessun rif. | M |
| Icy Apotheosis | 20 | P | D | V | regole: ActorTraits+Immunity+AdjustDegreeOfSuccess; ActorTraits/Immunity/AdjustDegreeOfSuccess non lette; nessun rif. | L |

## Top lacune

1. **First Frost** (Talento, liv 2, D, H): dedication dell'archetipo: competenza di lancio in subfeatures ma 'gelid-shard' non e' in DEDICATION_SPELLCASTING; nessuna voce di lancio; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Snowcaster** (Talento, liv 4, D, M): incantesimi/slot del Gelid Shard non gestiti
3. **Frozen Breadth** (Talento, liv 8, D, M): slot aggiuntivi non gestiti
4. **Expert Snowcasting** (Talento, liv 12, D, M): competenza in subfeatures ma nessuna voce di lancio
5. **Master Snowcasting** (Talento, liv 18, D, M): competenza maestra senza voce di lancio

