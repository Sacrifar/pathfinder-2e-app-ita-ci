<!-- audit-summary: {"name":"archetype-kineticist","kind":"archetype","total":7,"A":1,"B":0,"C":1,"D":1,"P":4,"V":7} -->
# Audit archetipo: archetype-kineticist

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 7 · A 1 · B 0 · C 1 · D 1 · P 4. **Verificate a mano: 7/7**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (7)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Kineticist Dedication | 2 | P | P | V | regole: ChoiceSet+GrantItem+ActiveEffectLike; CD di classe cineticista Con (subfeatures), scelta elementi (ChoiceSet) e flag; impulsi/lancio d'elemento per l'archetipo via GrantItem non verificati; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Base Kinesis | 4 | P | P | V | regole: GrantItem; GrantItem impulso Base Kinesis; ImpulsePanel lo elenca (verifica non fatta); rif: ImpulsePanel | M |
| Through the Gate | 4 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem concede un talento cineticista 1-2; filtro livello non verificato; nessun rif. | M |
| Advanced Element Control | 6 | P | C | V | senza regole; nessun riferimento: scelta del talento cineticista (meta' livello) non offerta; nessun rif. | M |
| Improved Elemental Blast | 8 | P | D | V | regole: DamageAlteration; DamageAlteration non letta; nessun rif. | L |
| Add Element | 10 | P | P | V | regole: ChoiceSet+GrantItem; ChoiceSet+GrantItem secondo elemento; effetto non verificato; nessun rif. | M |
| Expert Kinetic Control | 12 | P | A | V | senza regole; CD di classe cineticista esperta (subfeatures); nessun rif. | M |

## Top lacune

1. **Kineticist Dedication** (Talento, liv 2, P, H): CD di classe cineticista Con (subfeatures), scelta elementi (ChoiceSet) e flag; impulsi/lancio d'elemento per l'archetipo via GrantItem non verificati; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)
2. **Base Kinesis** (Talento, liv 4, P, M): GrantItem impulso Base Kinesis; ImpulsePanel lo elenca (verifica non fatta)
3. **Through the Gate** (Talento, liv 4, P, M): ChoiceSet+GrantItem concede un talento cineticista 1-2; filtro livello non verificato
4. **Add Element** (Talento, liv 10, P, M): ChoiceSet+GrantItem secondo elemento; effetto non verificato

