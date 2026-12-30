<!-- audit-summary: {"name":"archetype-marine-marauder","kind":"archetype","total":14,"A":1,"B":10,"C":1,"D":1,"P":1,"V":14} -->
# Audit archetipo: archetype-marine-marauder

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 14 · A 1 · B 10 · C 1 · D 1 · P 1. **Verificate a mano: 14/14**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (14)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Marine Marauder Dedication | 2 | P | P | V | regole: GrantItem+AdjustDegreeOfSuccess; GrantItem concede Underwater Marauder; AdjustDegreeOfSuccess non letta; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | L |
| Aquatic Pirouette | 4 | R | C | V | regole: RollOption+FlatModifier; FlatModifier CA con predicato (reazione, opzionale); nessun rif. | L |
| Like a Fish in Water | 4 | P | A | V | regole: BaseSpeed+FlatModifier; BaseSpeed swim + FlatModifier swim-speed letti da recalculateSpeed; nessun rif. | L |
| Marine Combat Training | 4 | P | D | V | regole: MartialProficiency+CriticalSpecialization; MartialProficiency/CriticalSpecialization non lette; nessun rif. | L |
| Reactive Tangle | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Surface Rush | 4 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Aquatic Passage | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Concealing Currents | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Shark Attack | 6 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pressure Change | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Stay Here! | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Marine Jet | 10 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Reel 'Em In | 10 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Take in the Catch | 12 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

