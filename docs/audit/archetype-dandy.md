<!-- audit-summary: {"name":"archetype-dandy","kind":"archetype","total":17,"A":1,"B":12,"C":2,"D":0,"P":2,"V":17} -->
# Audit archetipo: archetype-dandy

Generato da `scripts/audit-class.mjs` (euristico: non sostituisce la lettura del testo). Voci: 17 · A 1 · B 12 · C 2 · D 0 · P 2. **Verificate a mano: 17/17**; le altre sono stime (colonna Fonte E) e possono essere sbagliate.
Legenda: A = probabile (regole lette o riferimento nel codice di calcolo), B = solo testo, C = solo UI/toggle/azione, D = assente, P = parziale (una parte calcolata, una no). Fonte: V = verificata leggendo il codice (`docs/audit/overrides/<nome>.json`), E = stima automatica. Pri: H/M/L. Tipo: CF class feature, T talento, Az azione. Rif.: file in `src` che citano voce; † = file non importato da nessuno (codice morto, non conta).

## Talenti (17)

| Voce | Liv | Az | Stato | Fonte | Note | Pri |
|---|---|---|---|---|---|---|
| Dandy Dedication | 2 | P | A | V | regole: ChoiceSet+ActiveEffectLike+GrantItem; Inganno e Societa' (ChoiceSet+ActiveEffectLike, featSkillEffects, upgrade se gia' addestrate) + GrantItem; limite dei due talenti prima di un'altra dedication gestito (archetypeDedication); nessun rif. | M |
| Ivy District Influencer | 3 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Distracting Flattery | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Gossip Lore | 4 | P | P | V | regole: ActiveEffectLike+Note; ActiveEffectLike skills.gossip-lore (Lore): lettura del Lore non verificata; nessun rif. | L |
| Ivy Playhouse Strike | 4 | 1a | C | V | regole: RollOption+FlatModifier+AdjustStrike+Note; FlatModifier danno mischia con predicato (opzionale); AdjustStrike non letta; nessun rif. | L |
| Such a Disgrace! | 4 | R | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Feeling Your Oats | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Sundown Street Posturing | 6 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Fabricated Connections | 7 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Party Crasher | 7 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Petal District Socialite | 7 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Magpie Manor Recovery | 8 | P | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Statement Strut | 8 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Bloom Cabaret Entrance | 10 | L | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Flower Street Infamy | 11 | 1a | B | V | senza regole; senza regole ne riferimenti in src (nome/slug/_id): solo testo; nessun rif. | L |
| Do You Know Who I Am? | 12 | 2a | C | V | regole: RollOption+FlatModifier+AdjustModifier; FlatModifier Intimidire con predicato (opzionale); AdjustModifier non letta; nessun rif. | L |
| Play to the Crowd (Dandy) | 12 | P | P | V | regole: GrantItem; GrantItem concede il talento Play to the Crowd; nessun rif. | L |

## Top lacune

Nessuna lacuna ad alta priorità rilevata dall'euristica.

