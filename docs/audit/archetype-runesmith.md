<!-- audit-summary: {"name":"archetype-runesmith","kind":"archetype","total":7,"A":1,"B":2,"C":1,"D":1,"P":2,"V":7} -->
# Audit archetipo: archetype-runesmith

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 1 · B 2 · C 1 · D 1 · P 2. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Runesmith Dedication | 2 | P | P | V | regole: ActiveEffectLike+GrantItem; CD runesmith e Artigianato (subfeatures/ActiveEffectLike); repertorio runico e Incidere Rune per l'archetipo non verificati; nessun rif. | M |
| Basic Rune Magic | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento runesmith 1-2; filtro livello non verificato; nessun rif. | M |
| Advanced Rune Magic | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento runesmith (meta' livello) non offerta; nessun rif. | M |
| Tracing Studies | 6 | P | D | V | regole: GrantItem; GrantItem (Trace Rune) non letto; nessun rif. | L |
| Expanded Repertoire | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Runic Expertise | 12 | P | A | V | senza regole; CD runesmith esperta (subfeatures); nessun rif. | L |
| Greater Expanded Repertoire | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Runesmith Dedication** (Talento, liv 2, P, M): CD runesmith e Artigianato (subfeatures/ActiveEffectLike); repertorio runico e Incidere Rune per l'archetipo non verificati
2. **Basic Rune Magic** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento runesmith 1-2; filtro livello non verificato

