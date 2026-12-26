<!-- audit-summary: {"name":"archetype-knight-vigilant","kind":"archetype","total":20,"A":3,"B":14,"C":2,"D":1,"P":0,"V":20} -->
# Audit archetipo: archetype-knight-vigilant

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 20 · A 3 · B 14 · C 2 · D 1 · P 0. **Verificate a mano: 20/20**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (20)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Knight Vigilant Dedication | 6 | P | A | V | regole: ActiveEffectLike; Religione esperta (ActiveEffectLike); limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Divine Healing | 8 | P | A | V | senza regole; incantesimo devozionale (devotionSpellSources); rif: devotionSpellSources | M |
| Interrupt Charge | 8 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Unshakable Idealism | 8 | P | C | V | regole: FlatModifier; FlatModifier TS con predicato (opzionale); nessun rif. | L |
| Emissary of Peace | 10 | 3a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Endure Death's Touch | 10 | P | C | V | regole: RollOption+FlatModifier+Resistance; FlatModifier/Resistance con predicato: situazionale, non verificato; nessun rif. | L |
| Instant Armor | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Lead the Way | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Vigil's Walls Rise Anew | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Aegis of Arnisant | 12 | 2a | B | V | regole: GrantItem; GrantItem azione non risolta; nessun rif. | L |
| Guarded Advance (Knight Vigilant) | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Knight in Shining Armor | 12 | P | A | V | senza regole; armatura pesante esperta (subfeatures); nessun rif. | M |
| Vigilant Benediction | 12 | P | D | V | regole: ActiveEffectLike; flag/competenza di lancio senza incantesimi; nessun rif. | L |
| Instinctual Interception | 14 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Keep up the Good Fight | 14 | P | B | V | senza regole; solo detector (guardianSimpleFeats), nessun effetto; rif: guardianSimpleFeats | L |
| Preternatural Polish | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Rallying Charge (Knight Vigilant) | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Body Barrier | 18 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Empyreal Aura | 20 | P | B | V | regole: Aura; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tower Shield Mastery | 20 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

