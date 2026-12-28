<!-- audit-summary: {"name":"archetype-acrobat","kind":"archetype","total":10,"A":2,"B":6,"C":0,"D":0,"P":2,"V":10} -->
# Audit archetipo: archetype-acrobat

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 10 · A 2 · B 6 · C 0 · D 0 · P 2. **Verificate a mano: 10/10**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (10)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Acrobat Dedication | 2 | P | A | V | regole: ActiveEffectLike+Note; Acrobatica esperto/maestro 7/leggendario 15 con ActiveEffectLike a formula (featSkillEffects, evaluateRuleNumber); crit su Tumble Through solo testo; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | L |
| Contortionist | 4 | P | P | V | regole: Note+GrantItem; GrantItem concede il talento Quick Squeeze; Squeeze a piena Velocita' e vantaggio vs immobilizzazione solo testo; nessun rif. | L |
| Dodge Away | 6 | R | A | V | regole: RollOption+FlatModifier; FlatModifier CA +1 con predicato (reazione): modificatore situazionale generico (situationalEffects); il movimento e' testo; nessun rif. | L |
| Graceful Leaper | 7 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Show-Off | 8 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tumbling Strike | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mockingbird's Disarm | 10 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tumbling Opportunist | 10 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Virtuosic Dancer | 12 | P | P | V | regole: GrantItem+FlatModifier; GrantItem (talento) + FlatModifier Esibizione +1 con predicato (opzionale per tiro); resto testo; nessun rif. | L |
| Quick Spring | 13 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

