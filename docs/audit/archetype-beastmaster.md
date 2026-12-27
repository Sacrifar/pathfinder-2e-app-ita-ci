<!-- audit-summary: {"name":"archetype-beastmaster","kind":"archetype","total":24,"A":5,"B":18,"C":0,"D":0,"P":1,"V":24} -->
# Audit archetipo: archetype-beastmaster

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 24 · A 5 · B 18 · C 0 · D 0 · P 1. **Verificate a mano: 24/24**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (24)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Beastmaster Dedication | 2 | P | P | V | regole: GrantItem; GrantItem + compagno animale giovane (pets); secondo compagno e regole di condivisione non verificati; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | H |
| Additional Companion | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Heal Animal | 4 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Mature Beastmaster Companion | 4 | P | A | V | senza regole; tutti i compagni maturi (companionStage); rif: companionStage | M |
| Spirit of the Beast | 4 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Beastmaster's Trance | 6 | P | A | V | senza regole; incantesimo focus in archetypeSpellFeats; rif: archetypeSpellFeats | M |
| Bestial Protection | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Nature's Precision | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Swift Guardian | 6 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Tenacious Endurance | 6 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Incredible Beastmaster Companion | 8 | P | A | V | senza regole; compagni agili/selvaggi (companionStage); rif: companionStage | M |
| Pack Movement | 8 | 2a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Beastmaster Bond | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Ferocious Charge | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Running Kick | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sinking Jaws | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sweeping Tail | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Vicious Rend | 10 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Beastmaster's Call | 12 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Billowing Wings | 12 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Specialized Beastmaster Companion | 14 | P | A | V | senza regole; compagni specializzati (companionStage); rif: companionStage | M |
| Lead the Pack | 16 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Heightened Instincts | 18 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Pack Takedown | 20 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |

## Top lacune

1. **Beastmaster Dedication** (Talento, liv 2, P, H): GrantItem + compagno animale giovane (pets); secondo compagno e regole di condivisione non verificati; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication)

